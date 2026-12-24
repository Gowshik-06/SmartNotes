const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/dateUtils');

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
    topic: {
      type: String,
      default: '',
      trim: true,
      maxlength: [50, 'Topic must be 50 characters or fewer'],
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
