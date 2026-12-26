const Todo = require('../models/Todo');
const TodoFolder = require('../models/TodoFolder');
const TodoList = require('../models/TodoList');
const { validateOptionalDate, buildDateRangeFilter } = require('../utils/dateUtils');
const {
  normalizeFolderPath,
  normalizeTodoListName,
  normalizeFolderName,
  pathKey,
  pathStartsWith,
  buildFolderPrefixFilter,
  buildPathPrefixFilter,
} = require('../utils/todoTreeUtils');

const MAX_TITLE_LENGTH = 100;
const MAX_TOPIC_LENGTH = 50;
const OBJECT_ID_PATTERN = /^[0-9a-fA-F]{24}$/;

const validateTitle = (title) => {
  if (typeof title !== 'string' || title.trim() === '') {
    return 'Title is required';
  }

  if (title.trim().length > MAX_TITLE_LENGTH) {
    return `Title must be ${MAX_TITLE_LENGTH} characters or fewer`;
  }

  return null;
};

const validateTopic = (topic) => {
  if (typeof topic !== 'string') {
    return 'Topic must be a string';
  }

  if (topic.trim().length > MAX_TOPIC_LENGTH) {
    return `Topic must be ${MAX_TOPIC_LENGTH} characters or fewer`;
  }

  return null;
};

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidTodoId = (id) => typeof id === 'string' && OBJECT_ID_PATTERN.test(id);

const sendError = (res, statusCode, message) =>
  res.status(statusCode).json({ success: false, message });

const findSiblingFolder = (folders, parentPath, name) =>
  folders.find(
    (folder) =>
      folder.path.length === parentPath.length + 1 &&
      pathStartsWith(folder.path, parentPath) &&
      folder.path[parentPath.length].toLowerCase() === name.toLowerCase()
  );

const findFolderByPath = (folders, path) =>
  folders.find((folder) => folder.path.length === path.length && pathKey(folder.path) === pathKey(path));

// Ensure every folder in a path exists, reusing existing casing when a sibling matches.
const ensureFolderPath = async (pathInput) => {
  const folders = await TodoFolder.find({});
  let resolved = [];

  for (const segment of pathInput) {
    const existing = findSiblingFolder(folders, resolved, segment);
    if (existing) {
      resolved = [...existing.path];
    } else {
      const created = await TodoFolder.create({ path: [...resolved, segment] });
      folders.push(created);
      resolved = [...created.path];
    }
  }

  return resolved;
};

const ensureTodoList = async (folderPath, name) => {
  if (!name) return '';

  const lists = await TodoList.find({ folderPath });
  const existing = lists.find((list) => list.name.toLowerCase() === name.toLowerCase());
  if (existing) return existing.name;

  const created = await TodoList.create({ folderPath, name });
  return created.name;
};

// Resolve canonical folder/list casing so tasks and tree registry stay consistent.
const resolvePlacement = async (folderPath, todoList) => {
  if (!folderPath.length) {
    return { folderPath: [], todoList: '' };
  }

  const canonicalPath = await ensureFolderPath(folderPath);
  const canonicalList = await ensureTodoList(canonicalPath, todoList);
  return { folderPath: canonicalPath, todoList: canonicalList };
};

const parseFolderPathQuery = (value) => {
  if (typeof value !== 'string') {
    return { error: 'folderPath filter must be a string' };
  }

  const raw = value.trim();
  if (raw === '') return { path: [], error: null };

  if (raw.startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return normalizeFolderPath(parsed);
    } catch {
      // Fall through to slash-separated parsing for names that start with "["
    }
  }

  const segments = raw.split('/').map((segment) => segment.trim());
  if (segments.some((segment) => segment === '')) {
    return { error: 'folderPath filter must contain valid folder names' };
  }

  return normalizeFolderPath(segments);
};

// @desc    Get all todos, optionally filtered by completion, topic, folder, list, and due date
// @route   GET /api/todos
const getTodos = async (req, res, next) => {
  try {
    const { completed, topic, folderPath, todoList, startDate, endDate } = req.query;
    const filter = {};

    if (completed !== undefined) {
      if (completed !== 'true' && completed !== 'false') {
        return sendError(res, 400, 'completed filter must be true or false');
      }
      filter.completed = completed === 'true';
    }

    if (typeof topic === 'string' && topic.trim() !== '') {
      filter.topic = { $regex: `^${escapeRegex(topic.trim())}$`, $options: 'i' };
    }

    if (folderPath !== undefined) {
      const parsed = parseFolderPathQuery(folderPath);
      if (parsed.error) return sendError(res, 400, parsed.error);
      if (parsed.path.length === 0) {
        filter.$and = [
          {
            $or: [
              { folderPath: { $size: 0 } },
              { folderPath: { $exists: false } },
            ],
          },
        ];
      } else {
        const pathConditions = parsed.path.map((segment, index) => ({
          [`folderPath.${index}`]: {
            $regex: `^${escapeRegex(segment)}$`,
            $options: 'i',
          },
        }));
        pathConditions.push({ folderPath: { $size: parsed.path.length } });
        filter.$and = [...(filter.$and || []), ...pathConditions];
      }
    }

    if (todoList !== undefined) {
      if (typeof todoList !== 'string') {
        return sendError(res, 400, 'todoList filter must be a string');
      }
      const trimmedList = todoList.trim();
      if (trimmedList.length > 50) {
        return sendError(res, 400, 'todoList filter must be 50 characters or fewer');
      }
      filter.todoList = trimmedList === ''
        ? ''
        : { $regex: `^${escapeRegex(trimmedList)}$`, $options: 'i' };
    }

    const { filter: dateFilter, error: dateError } = buildDateRangeFilter(
      'dueDate',
      startDate,
      endDate
    );

    if (dateError) {
      return sendError(res, 400, dateError);
    }

    if (dateFilter) {
      Object.assign(filter, dateFilter);
    }

    const todos = await Todo.find(filter).sort({ completed: 1, createdAt: -1, _id: -1 });

    return res.status(200).json({
      success: true,
      message: 'Todos retrieved successfully',
      data: todos,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Get folders, todo lists, and task counts for the todo workspace tree
// @route   GET /api/todos/tree
const getTodoTree = async (req, res, next) => {
  try {
    const [storedFolders, storedLists, todos] = await Promise.all([
      TodoFolder.find({}),
      TodoList.find({}),
      Todo.find({}, { folderPath: 1, todoList: 1 }).lean(),
    ]);

    const folderMap = new Map();
    const listMap = new Map();

    for (const folder of storedFolders) {
      if (Array.isArray(folder.path) && folder.path.length > 0) {
        folderMap.set(pathKey(folder.path), folder.path);
      }
    }

    for (const list of storedLists) {
      if (Array.isArray(list.folderPath) && list.folderPath.length > 0) {
        listMap.set(`${pathKey(list.folderPath)}::${list.name.toLowerCase()}`, {
          folderPath: list.folderPath,
          name: list.name,
        });
      }
    }

    const folderCounts = new Map();
    const listCounts = new Map();
    let unfiledTaskCount = 0;

    for (const todo of todos) {
      const path = Array.isArray(todo.folderPath) ? todo.folderPath : [];
      const listName = typeof todo.todoList === 'string' ? todo.todoList : '';

      if (path.length === 0) {
        unfiledTaskCount += 1;
        continue;
      }

      for (let depth = 1; depth <= path.length; depth += 1) {
        const prefix = path.slice(0, depth);
        const key = pathKey(prefix);
        folderCounts.set(key, (folderCounts.get(key) ?? 0) + 1);
        if (!folderMap.has(key)) folderMap.set(key, prefix);
      }

      const listKey = `${pathKey(path)}::${listName.toLowerCase()}`;
      listCounts.set(listKey, (listCounts.get(listKey) ?? 0) + 1);
      if (listName && !listMap.has(listKey)) {
        listMap.set(listKey, { folderPath: path, name: listName });
      }
    }

    const folders = [...folderMap.entries()]
      .map(([key, path]) => ({ path, taskCount: folderCounts.get(key) ?? 0 }))
      .sort((a, b) => a.path.join(' / ').localeCompare(b.path.join(' / ')));

    const lists = [...listMap.entries()]
      .map(([key, list]) => ({
        folderPath: list.folderPath,
        name: list.name,
        taskCount: listCounts.get(key) ?? 0,
      }))
      .sort((a, b) => {
        const folderCompare = a.folderPath.join(' / ').localeCompare(b.folderPath.join(' / '));
        return folderCompare !== 0 ? folderCompare : a.name.localeCompare(b.name);
      });

    return res.status(200).json({
      success: true,
      message: 'Todo tree retrieved successfully',
      data: { folders, lists, unfiledTaskCount },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Create a new todo
// @route   POST /api/todos
const createTodo = async (req, res, next) => {
  try {
    const { title, completed, topic, dueDate, folderPath, todoList } = req.body || {};
    const validationError = validateTitle(title);

    if (validationError) return sendError(res, 400, validationError);

    if (completed !== undefined && typeof completed !== 'boolean') {
      return sendError(res, 400, 'completed must be a boolean');
    }

    if (topic !== undefined) {
      const topicError = validateTopic(topic);
      if (topicError) return sendError(res, 400, topicError);
    }

    if (dueDate !== undefined) {
      const dateError = validateOptionalDate(dueDate, 'Due date');
      if (dateError) return sendError(res, 400, dateError);
    }

    const pathResult = normalizeFolderPath(folderPath);
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const listResult = normalizeTodoListName(todoList);
    if (listResult.error) return sendError(res, 400, listResult.error);

    if (listResult.name && pathResult.path.length === 0) {
      return sendError(res, 400, 'A todo list must belong to a folder');
    }

    const placement = await resolvePlacement(pathResult.path, listResult.name);

    const todo = await Todo.create({
      title: title.trim(),
      ...(completed !== undefined ? { completed } : {}),
      topic: topic !== undefined ? topic.trim() : '',
      folderPath: placement.folderPath,
      todoList: placement.todoList,
      dueDate: dueDate !== undefined ? dueDate.trim() : '',
    });

    return res.status(201).json({
      success: true,
      message: 'Todo created successfully',
      data: todo,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Update a todo (title, completion, legacy topic, due date, folder, and/or list)
// @route   PUT /api/todos/:id
const updateTodo = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidTodoId(id)) {
      return sendError(res, 400, 'Invalid todo ID');
    }

    const { title, completed, topic, dueDate, folderPath, todoList } = req.body || {};
    const updates = {};

    if (title !== undefined) {
      const validationError = validateTitle(title);
      if (validationError) return sendError(res, 400, validationError);
      updates.title = title.trim();
    }

    if (completed !== undefined) {
      if (typeof completed !== 'boolean') {
        return sendError(res, 400, 'completed must be a boolean');
      }
      updates.completed = completed;
    }

    if (topic !== undefined) {
      const topicError = validateTopic(topic);
      if (topicError) return sendError(res, 400, topicError);
      updates.topic = topic.trim();
    }

    if (dueDate !== undefined) {
      const dateError = validateOptionalDate(dueDate, 'Due date');
      if (dateError) return sendError(res, 400, dateError);
      updates.dueDate = dueDate.trim();
    }

    let nextPath;
    let nextList;

    if (folderPath !== undefined) {
      const pathResult = normalizeFolderPath(folderPath);
      if (pathResult.error) return sendError(res, 400, pathResult.error);
      nextPath = pathResult.path;
    }

    if (todoList !== undefined) {
      const listResult = normalizeTodoListName(todoList);
      if (listResult.error) return sendError(res, 400, listResult.error);
      nextList = listResult.name;
    }

    if (folderPath !== undefined || todoList !== undefined) {
      const existing = await Todo.findById(id);
      if (!existing) return sendError(res, 404, 'Todo not found');

      const combinedPath = folderPath !== undefined
        ? nextPath
        : (Array.isArray(existing.folderPath) ? existing.folderPath : []);
      const combinedList = todoList !== undefined
        ? nextList
        : (typeof existing.todoList === 'string' ? existing.todoList : '');

      if (combinedList && combinedPath.length === 0) {
        return sendError(res, 400, 'A todo list must belong to a folder');
      }

      const placement = await resolvePlacement(combinedPath, combinedList);
      updates.folderPath = placement.folderPath;
      updates.todoList = placement.todoList;
    }

    if (Object.keys(updates).length === 0) {
      return sendError(
        res,
        400,
        'Provide title, completed, topic, dueDate, folderPath, or todoList to update'
      );
    }

    const todo = await Todo.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!todo) {
      return sendError(res, 404, 'Todo not found');
    }

    return res.status(200).json({
      success: true,
      message: 'Todo updated successfully',
      data: todo,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a todo
// @route   DELETE /api/todos/:id
const deleteTodo = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidTodoId(id)) {
      return sendError(res, 400, 'Invalid todo ID');
    }

    const todo = await Todo.findByIdAndDelete(id);

    if (!todo) {
      return sendError(res, 404, 'Todo not found');
    }

    return res.status(200).json({
      success: true,
      message: 'Todo deleted successfully',
      data: todo,
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Create a folder (and any missing parent folders)
// @route   POST /api/todos/folders
const createFolder = async (req, res, next) => {
  try {
    const { folderPath } = req.body || {};
    const pathResult = normalizeFolderPath(folderPath, { required: true });
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const folders = await TodoFolder.find({});
    let resolved = [];

    for (let index = 0; index < pathResult.path.length; index += 1) {
      const segment = pathResult.path[index];
      const isLast = index === pathResult.path.length - 1;
      const existing = findSiblingFolder(folders, resolved, segment);

      if (existing) {
        if (isLast) return sendError(res, 409, 'Folder already exists');
        resolved = [...existing.path];
      } else {
        const created = await TodoFolder.create({ path: [...resolved, segment] });
        folders.push(created);
        resolved = [...created.path];
      }
    }

    return res.status(201).json({
      success: true,
      message: 'Folder created successfully',
      data: { folder: { path: resolved } },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Rename a folder without touching unrelated tasks
// @route   PUT /api/todos/folders
const renameFolder = async (req, res, next) => {
  try {
    const { folderPath, newName } = req.body || {};
    const pathResult = normalizeFolderPath(folderPath, { required: true });
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const nameResult = normalizeFolderName(newName);
    if (nameResult.error) return sendError(res, 400, nameResult.error);

    const folders = await TodoFolder.find({});
    const oldKey = pathKey(pathResult.path);
    const folderDoc = folders.find((folder) => pathKey(folder.path) === oldKey);
    if (!folderDoc) return sendError(res, 404, 'Folder not found');

    const oldPath = folderDoc.path;
    const depth = oldPath.length - 1;
    const nextName = nameResult.name;

    if (oldPath[depth] === nextName) {
      return res.status(200).json({
        success: true,
        message: 'Folder renamed successfully',
        data: { folder: { path: oldPath }, modifiedTasks: 0, modifiedLists: 0 },
      });
    }

    const newPath = [...oldPath.slice(0, depth), nextName];
    const conflict = folders.some(
      (folder) =>
        String(folder._id) !== String(folderDoc._id) &&
        pathKey(folder.path) === pathKey(newPath)
    );
    if (conflict) {
      return sendError(res, 409, 'A folder with this name already exists here');
    }

    const [destTasks, destLists] = await Promise.all([
      Todo.exists(buildFolderPrefixFilter(newPath)),
      TodoList.exists({ folderPath: newPath }),
    ]);
    if (destTasks || destLists) {
      return sendError(res, 409, 'A folder with this name already exists here');
    }

    const [taskResult, listResult] = await Promise.all([
      Todo.updateMany(
        buildFolderPrefixFilter(oldPath),
        { $set: { [`folderPath.${depth}`]: nextName } }
      ),
      TodoList.updateMany(
        buildFolderPrefixFilter(oldPath),
        { $set: { [`folderPath.${depth}`]: nextName } }
      ),
      TodoFolder.updateMany(
        buildPathPrefixFilter('path', oldPath),
        { $set: { [`path.${depth}`]: nextName } }
      ),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Folder renamed successfully',
      data: {
        folder: { path: newPath },
        modifiedTasks: taskResult.modifiedCount ?? 0,
        modifiedLists: listResult.modifiedCount ?? 0,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a folder and everything inside it (subfolders, lists, tasks)
// @route   DELETE /api/todos/folders
const deleteFolder = async (req, res, next) => {
  try {
    const { folderPath } = req.body || {};
    const pathResult = normalizeFolderPath(folderPath, { required: true });
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const folders = await TodoFolder.find({});
    const folderDoc = folders.find((folder) => pathKey(folder.path) === pathKey(pathResult.path));

    if (!folderDoc) {
      const [taskExists, listExists] = await Promise.all([
        Todo.exists(buildFolderPrefixFilter(pathResult.path)),
        TodoList.exists({ folderPath: pathResult.path }),
      ]);
      if (!taskExists && !listExists) return sendError(res, 404, 'Folder not found');
    }

    const targetPath = folderDoc ? folderDoc.path : pathResult.path;
    const [taskResult, listResult, folderResult] = await Promise.all([
      Todo.deleteMany(buildFolderPrefixFilter(targetPath)),
      TodoList.deleteMany(buildFolderPrefixFilter(targetPath)),
      TodoFolder.deleteMany(buildPathPrefixFilter('path', targetPath)),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Folder deleted successfully',
      data: {
        deletedFolders: folderResult.deletedCount ?? 0,
        deletedLists: listResult.deletedCount ?? 0,
        deletedTasks: taskResult.deletedCount ?? 0,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Create an independent todo list inside a folder
// @route   POST /api/todos/lists
const createTodoList = async (req, res, next) => {
  try {
    const { folderPath, name } = req.body || {};
    const pathResult = normalizeFolderPath(folderPath, { required: true });
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const nameResult = normalizeTodoListName(name, { required: true });
    if (nameResult.error) return sendError(res, 400, nameResult.error);

    const folders = await TodoFolder.find({});
    const folderDoc = findFolderByPath(folders, pathResult.path);
    if (!folderDoc) return sendError(res, 404, 'Folder not found');

    const existing = await TodoList.findOne({
      folderPath: folderDoc.path,
      name: { $regex: `^${escapeRegex(nameResult.name)}$`, $options: 'i' },
    });
    if (existing) {
      return sendError(res, 409, 'A todo list with this name already exists in this folder');
    }

    const list = await TodoList.create({
      folderPath: folderDoc.path,
      name: nameResult.name,
    });

    return res.status(201).json({
      success: true,
      message: 'Todo list created successfully',
      data: { list: { folderPath: list.folderPath, name: list.name } },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Rename a todo list inside one folder without touching other lists
// @route   PUT /api/todos/lists
const renameTodoList = async (req, res, next) => {
  try {
    const { folderPath, name, newName } = req.body || {};
    const pathResult = normalizeFolderPath(folderPath, { required: true });
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const nameResult = normalizeTodoListName(name, { required: true });
    if (nameResult.error) return sendError(res, 400, nameResult.error);

    const newNameResult = normalizeTodoListName(newName, { required: true });
    if (newNameResult.error) return sendError(res, 400, newNameResult.error);

    const folders = await TodoFolder.find({});
    const folderDoc = findFolderByPath(folders, pathResult.path);
    if (!folderDoc) return sendError(res, 404, 'Folder not found');
    const canonicalFolderPath = folderDoc.path;

    const listDoc = await TodoList.findOne({
      folderPath: canonicalFolderPath,
      name: { $regex: `^${escapeRegex(nameResult.name)}$`, $options: 'i' },
    });
    if (!listDoc) return sendError(res, 404, 'Todo list not found');

    const oldName = listDoc.name;
    const nextName = newNameResult.name;
    if (oldName === nextName) {
      return res.status(200).json({
        success: true,
        message: 'Todo list renamed successfully',
        data: {
          list: { folderPath: canonicalFolderPath, name: oldName },
          modifiedTasks: 0,
        },
      });
    }

    const conflict = await TodoList.findOne({
      folderPath: canonicalFolderPath,
      name: { $regex: `^${escapeRegex(nextName)}$`, $options: 'i' },
      _id: { $ne: listDoc._id },
    });
    if (conflict) {
      return sendError(res, 409, 'A todo list with this name already exists in this folder');
    }

    await listDoc.updateOne({ name: nextName });
    const taskResult = await Todo.updateMany(
      { folderPath: canonicalFolderPath, todoList: oldName },
      { $set: { todoList: nextName } }
    );

    return res.status(200).json({
      success: true,
      message: 'Todo list renamed successfully',
      data: {
        list: { folderPath: canonicalFolderPath, name: nextName },
        modifiedTasks: taskResult.modifiedCount ?? 0,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// @desc    Delete a todo list and its tasks without touching other lists
// @route   DELETE /api/todos/lists
const deleteTodoList = async (req, res, next) => {
  try {
    const { folderPath, name } = req.body || {};
    const pathResult = normalizeFolderPath(folderPath, { required: true });
    if (pathResult.error) return sendError(res, 400, pathResult.error);

    const nameResult = normalizeTodoListName(name, { required: true });
    if (nameResult.error) return sendError(res, 400, nameResult.error);

    const folders = await TodoFolder.find({});
    const folderDoc = findFolderByPath(folders, pathResult.path);
    if (!folderDoc) return sendError(res, 404, 'Folder not found');
    const canonicalFolderPath = folderDoc.path;

    const listDoc = await TodoList.findOne({
      folderPath: canonicalFolderPath,
      name: { $regex: `^${escapeRegex(nameResult.name)}$`, $options: 'i' },
    });
    if (!listDoc) return sendError(res, 404, 'Todo list not found');

    const [taskResult] = await Promise.all([
      Todo.deleteMany({ folderPath: canonicalFolderPath, todoList: listDoc.name }),
      listDoc.deleteOne(),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Todo list deleted successfully',
      data: { deletedLists: 1, deletedTasks: taskResult.deletedCount ?? 0 },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getTodos,
  getTodoTree,
  createTodo,
  updateTodo,
  deleteTodo,
  createFolder,
  renameFolder,
  deleteFolder,
  createTodoList,
  renameTodoList,
  deleteTodoList,
};
