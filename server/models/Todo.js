const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/dateUtils');
const { MAX_FOLDER_NAME_LENGTH } = require('../utils/todoTreeUtils');

const validFolderName = (segment) =>
  typeof segment === 'string' &&
  segment.trim() !== '' &&
  segment === segment.trim() &&
  segment.length <= MAX_FOLDER_NAME_LENGTH &&
  !/[\\/\u0000-\u001f\u007f]/.test(segment);

const todoSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title must be 100 characters or fewer'],
    },
    completed: {
      type: Boolean,
      default: false,
    },
    // Kept for existing API/calendar compatibility with legacy flat-topic tasks.
    topic: {
      type: String,
      default: '',
      trim: true,
      maxlength: [50, 'Topic must be 50 characters or fewer'],
    },
    folderPath: {
      type: [String],
      default: [],
      validate: {
        validator: (value) => Array.isArray(value) && value.every(validFolderName),
        message: 'Folder path must contain only valid folder names',
      },
    },
    todoList: {
      type: String,
      default: '',
      trim: true,
      maxlength: [50, 'Todo list name must be 50 characters or fewer'],
    },
    dueDate: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (value) => value === '' || isValidDateString(value),
        message: 'Due date must be a valid date in YYYY-MM-DD format',
      },
    },
  },
  {
    timestamps: true,
    collection: 'todos',
  }
);

module.exports = mongoose.model('Todo', todoSchema);
