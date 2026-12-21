const express = require('express');
const {
  createNote,
  getNotes,
  getNoteById,
  updateNote,
  deleteNote,
} = require('../controllers/noteController');

const router = express.Router();

// /api/notes
router.route('/').get(getNotes).post(createNote);

// /api/notes/:id
router.route('/:id').get(getNoteById).put(updateNote).delete(deleteNote);

module.exports = router;
