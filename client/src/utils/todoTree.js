export const GENERAL_KEY = 'general';
export const GENERAL_LIST_KEY = '__unfiled__';

export const pathKey = (path) =>
  JSON.stringify((Array.isArray(path) ? path : []).map((segment) => String(segment).toLowerCase()));

export const pathsEqual = (first = [], second = []) =>
  first.length === second.length && first.every((segment, index) => segment === second[index]);

export const pathStartsWith = (path = [], prefix = []) =>
  path.length >= prefix.length && prefix.every((segment, index) => path[index] === segment);

export const getTodoFolderPath = (todo) =>
  Array.isArray(todo?.folderPath)
    ? todo.folderPath.filter((segment) => typeof segment === 'string' && segment.trim() !== '')
    : [];

export const getTodoListName = (todo) =>
  typeof todo?.todoList === 'string' ? todo.todoList.trim() : '';

export const getFolderDisplayPath = (path = []) => path.join(' / ');

const listKey = (folderPath, name) => `${pathKey(folderPath)}::${name.toLowerCase()}`;

const createFolderNode = (path) => ({
  key: pathKey(path),
  path: [...path],
  name: path[path.length - 1],
  children: [],
  childMap: new Map(),
  lists: [],
  listMap: new Map(),
  taskCount: 0,
});

const ensureFolderNode = (root, path) => {
  let current = root;
  const built = [];

  for (const segment of path) {
    built.push(segment);
    const key = pathKey(built);
    if (!current.childMap.has(key)) {
      const child = createFolderNode(built);
      current.childMap.set(key, child);
      current.children.push(child);
    }
    current = current.childMap.get(key);
  }

  return current;
};

const addListNode = (folderNode, name, extra = {}) => {
  const key = listKey(folderNode.path, name);
  if (folderNode.listMap.has(key)) {
    Object.assign(folderNode.listMap.get(key), extra);
    return folderNode.listMap.get(key);
  }

  const list = {
    key,
    folderPath: [...folderNode.path],
    name,
    label: name || 'Unfiled',
    implicit: name === '',
    taskCount: 0,
    ...extra,
  };
  folderNode.listMap.set(key, list);
  folderNode.lists.push(list);
  return list;
};

const sortTree = (node) => {
  node.children.sort((a, b) => a.name.localeCompare(b.name));
  node.lists.sort((a, b) => {
    if (a.implicit) return 1;
    if (b.implicit) return -1;
    return a.label.localeCompare(b.label);
  });
  node.children.forEach(sortTree);
};

// Combine registry folders/lists with the current (possibly filtered) todos for counts.
export const buildTodoTree = ({
  folders = [],
  lists = [],
  todos = [],
  unfiledTaskCount = 0,
} = {}) => {
  const root = { ...createFolderNode([]), key: 'root' };

  for (const folder of folders) {
    if (Array.isArray(folder.path) && folder.path.length > 0) {
      ensureFolderNode(root, folder.path);
    }
  }

  for (const list of lists) {
    if (Array.isArray(list.folderPath) && list.folderPath.length > 0 && list.name) {
      const folderNode = ensureFolderNode(root, list.folderPath);
      addListNode(folderNode, list.name);
    }
  }

  const counts = new Map();
  let currentGeneralCount = 0;

  for (const todo of todos) {
    const folderPath = getTodoFolderPath(todo);
    const todoList = getTodoListName(todo);

    if (folderPath.length === 0) {
      currentGeneralCount += 1;
      continue;
    }

    const folderNode = ensureFolderNode(root, folderPath);
    addListNode(folderNode, todoList);
    const key = listKey(folderPath, todoList);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  for (const folder of folders) {
    const path = Array.isArray(folder.path) ? folder.path : [];
    if (path.length > 0) ensureFolderNode(root, path);
  }

  const applyCounts = (node) => {
    let total = 0;
    for (const list of node.lists) {
      list.taskCount = counts.get(list.key) ?? 0;
      total += list.taskCount;
    }
    for (const child of node.children) {
      total += applyCounts(child);
    }
    node.taskCount = total;
    return total;
  };

  sortTree(root);
  const folderTaskCount = applyCounts(root);
  const totalCount = folderTaskCount + currentGeneralCount;

  return {
    folders: root.children,
    totalCount,
    general: {
      key: GENERAL_KEY,
      label: 'General',
      taskCount: currentGeneralCount,
      exists: currentGeneralCount > 0 || unfiledTaskCount > 0,
    },
  };
};

export const findFolderNode = (folders, path) => {
  if (!Array.isArray(path) || path.length === 0) return null;

  for (const folder of folders) {
    if (pathsEqual(folder.path, path)) return folder;
    const nested = findFolderNode(folder.children, path);
    if (nested) return nested;
  }

  return null;
};

export const isPlacementInSelection = (selection, folderPath, todoList) => {
  if (!selection || selection.type === 'all') return true;
  if (selection.type === 'general') return folderPath.length === 0;
  if (selection.type === 'folder') return pathStartsWith(folderPath, selection.path ?? []);
  if (selection.type === 'list') {
    return pathsEqual(folderPath, selection.path ?? []) && todoList === (selection.name ?? '');
  }
  return true;
};

// Build task sections for the currently selected workspace scope.
export const groupTodosForSelection = (todos = [], selection = { type: 'all' }) => {
  const map = new Map();

  for (const todo of todos) {
    const folderPath = getTodoFolderPath(todo);
    const todoList = getTodoListName(todo);

    if (!isPlacementInSelection(selection, folderPath, todoList)) continue;

    const isGeneral = folderPath.length === 0;
    const key = isGeneral ? GENERAL_KEY : listKey(folderPath, todoList);
    const label = isGeneral ? 'General' : todoList || 'Unfiled';
    const pathLabel = isGeneral ? '' : getFolderDisplayPath(folderPath);

    if (!map.has(key)) {
      map.set(key, {
        key,
        label,
        pathLabel,
        folderPath,
        todoList,
        isGeneral,
        items: [],
      });
    }

    map.get(key).items.push(todo);
  }

  return [...map.values()].sort((a, b) => {
    if (a.isGeneral) return 1;
    if (b.isGeneral) return -1;
    const pathCompare = a.pathLabel.localeCompare(b.pathLabel);
    if (pathCompare !== 0) return pathCompare;
    return a.label.localeCompare(b.label);
  });
};

export const replacePathPrefix = (path, oldPrefix, newName) => {
  if (!pathStartsWith(path, oldPrefix)) return path;
  return [
    ...path.slice(0, oldPrefix.length - 1),
    newName,
    ...path.slice(oldPrefix.length),
  ];
};
