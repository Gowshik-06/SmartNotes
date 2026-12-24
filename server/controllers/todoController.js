const Todo = require('../models/Todo');
const { validateOptionalDate, buildDateRangeFilter } = require('../utils/dateUtils');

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

// Escape regex special characters so topic filter matches literally
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isValidTodoId = (id) => typeof id === 'string' && OBJECT_ID_PATTERN.test(id);

const sendError = (res, statusCode, message) =>
  res.status(statusCode).json({ success: false, message });

// @desc    Get all todos, optionally filtered by ?completed=true|false and ?topic=name
// @route   GET /api/todos
const getTodos = async (req, res, next) => {
  try {
    const { completed, topic, startDate, endDate } = req.query;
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

// @desc    Create a new todo
// @route   POST /api/todos
const createTodo = async (req, res, next) => {
  try {
    const { title, completed, topic, dueDate } = req.body || {};
    const validationError = validateTitle(title);

    if (validationError) {
      return sendError(res, 400, validationError);
    }

    if (completed !== undefined && typeof completed !== 'boolean') {
      return sendError(res, 400, 'completed must be a boolean');
    }

    if (topic !== undefined) {
      const topicError = validateTopic(topic);
      if (topicError) {
        return sendError(res, 400, topicError);
      }
    }

    if (dueDate !== undefined) {
      const dateError = validateOptionalDate(dueDate, 'Due date');
      if (dateError) {
        return sendError(res, 400, dateError);
      }
    }

    const todo = await Todo.create({
      title: title.trim(),
      ...(completed !== undefined ? { completed } : {}),
      topic: topic !== undefined ? topic.trim() : '',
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

// @desc    Update a todo (toggle completed and/or change title)
// @route   PUT /api/todos/:id
const updateTodo = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidTodoId(id)) {
      return sendError(res, 400, 'Invalid todo ID');
    }

    const { title, completed, topic, dueDate } = req.body || {};
    const updates = {};

    if (title !== undefined) {
      const validationError = validateTitle(title);
      if (validationError) {
        return sendError(res, 400, validationError);
      }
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
      if (topicError) {
        return sendError(res, 400, topicError);
      }
      updates.topic = topic.trim();
    }

    if (dueDate !== undefined) {
      const dateError = validateOptionalDate(dueDate, 'Due date');
      if (dateError) {
        return sendError(res, 400, dateError);
      }
      updates.dueDate = dueDate.trim();
    }

    if (Object.keys(updates).length === 0) {
      return sendError(res, 400, 'Provide title, completed, topic, or dueDate to update');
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

module.exports = {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
};
