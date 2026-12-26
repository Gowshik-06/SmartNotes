const express = require('express');
const {
  getTodos,
  getTodoTree,
  createTodo,
  updateTodo,
  deleteTodo,
  createFolder,
  renameFolder,
  deleteFolder,
  createTodoList,
  renameTodoList,
  deleteTodoList,
} = require('../controllers/todoController');

const router = express.Router();

// Todo workspace tree and folder/list management
router.get('/tree', getTodoTree);
router.route('/folders').post(createFolder).put(renameFolder).delete(deleteFolder);
router.route('/lists').post(createTodoList).put(renameTodoList).delete(deleteTodoList);

// /api/todos
router.route('/').get(getTodos).post(createTodo);

// /api/todos/:id
router.route('/:id').put(updateTodo).delete(deleteTodo);

module.exports = router;
