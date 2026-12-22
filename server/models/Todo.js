const mongoose = require('mongoose');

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
  },
  {
    timestamps: true,
    collection: 'todos',
  }
);

module.exports = mongoose.model('Todo', todoSchema);
