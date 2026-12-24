const mongoose = require('mongoose');
const { isValidDateString } = require('../utils/dateUtils');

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
    scheduledDate: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (value) => value === '' || isValidDateString(value),
        message: 'Scheduled date must be a valid date in YYYY-MM-DD format',
      },
    },
  },
  {
    timestamps: true,
    collection: 'notes',
  }
);

module.exports = mongoose.model('Note', noteSchema);
