const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [100, 'Title must be 100 characters or fewer'],
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      trim: true,
      maxlength: [10000, 'Content must be 10000 characters or fewer'],
    },
  },
  {
    timestamps: true,
    collection: 'notes',
  }
);

module.exports = mongoose.model('Note', noteSchema);
