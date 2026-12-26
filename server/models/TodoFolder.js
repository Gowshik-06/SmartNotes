const mongoose = require('mongoose');

// Folders are stored by their full path so empty folders and unlimited nesting persist.
const todoFolderSchema = new mongoose.Schema(
  {
    path: {
      type: [String],
      required: [true, 'Folder path is required'],
      validate: {
        validator: (value) =>
          Array.isArray(value) &&
          value.length > 0 &&
          value.every((segment) => typeof segment === 'string' && segment.trim() !== ''),
        message: 'Folder path must contain at least one valid folder name',
      },
    },
  },
  {
    timestamps: true,
    collection: 'todoFolders',
  }
);

todoFolderSchema.index({ path: 1 });

module.exports = mongoose.model('TodoFolder', todoFolderSchema);
