const mongoose = require('mongoose');

// Independent todo lists live inside a folder path; tasks reference the list by name.
const todoListSchema = new mongoose.Schema(
  {
    folderPath: {
      type: [String],
      required: [true, 'Folder path is required'],
      validate: {
        validator: (value) =>
          Array.isArray(value) &&
          value.length > 0 &&
          value.every((segment) => typeof segment === 'string' && segment.trim() !== ''),
        message: 'Todo list must belong to a folder',
      },
    },
    name: {
      type: String,
      required: [true, 'Todo list name is required'],
      trim: true,
      maxlength: [50, 'Todo list name must be 50 characters or fewer'],
    },
  },
  {
    timestamps: true,
    collection: 'todoLists',
  }
);

todoListSchema.index({ folderPath: 1, name: 1 });

module.exports = mongoose.model('TodoList', todoListSchema);
