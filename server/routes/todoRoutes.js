const express = require('express');
const {
  getTodos,
  createTodo,
  updateTodo,
  deleteTodo,
} = require('../controllers/todoController');

const router = express.Router();

// /api/todos
router.route('/').get(getTodos).post(createTodo);

// /api/todos/:id
router.route('/:id').put(updateTodo).delete(deleteTodo);

module.exports = router;
