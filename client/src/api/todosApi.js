import { api } from './notesApi';

// Fetch all todos, optionally filtered by completion, folder/list, topic, and/or due date range
export const getTodos = async ({
  completed,
  topic,
  folderPath,
  todoList,
  startDate,
  endDate,
  signal,
} = {}) => {
  const params = {};
  if (completed !== undefined) params.completed = completed;
  if (topic) params.topic = topic;
  if (folderPath !== undefined) params.folderPath = folderPath;
  if (todoList !== undefined) params.todoList = todoList;
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const { data } = await api.get('/todos', { params, signal });
  return data;
};

// Fetch folders, independent todo lists, and task counts for the workspace tree
export const getTodoTree = async ({ signal } = {}) => {
  const { data } = await api.get('/todos/tree', { signal });
  return data;
};

// Create a new todo
export const createTodo = async ({ title, completed, topic, dueDate, folderPath, todoList }) => {
  const { data } = await api.post('/todos', {
    title,
    ...(completed !== undefined ? { completed } : {}),
    ...(topic !== undefined ? { topic } : {}),
    ...(dueDate !== undefined ? { dueDate } : {}),
    ...(folderPath !== undefined ? { folderPath } : {}),
    ...(todoList !== undefined ? { todoList } : {}),
  });
  return data;
};

// Update an existing todo
export const updateTodo = async (id, updates) => {
  const { data } = await api.put(`/todos/${id}`, updates);
  return data;
};

// Delete a todo
export const deleteTodo = async (id) => {
  const { data } = await api.delete(`/todos/${id}`);
  return data;
};

// Create, rename, and delete folders (path = full folder path segments)
export const createFolder = async (folderPath) => {
  const { data } = await api.post('/todos/folders', { folderPath });
  return data;
};

export const renameFolder = async (folderPath, newName) => {
  const { data } = await api.put('/todos/folders', { folderPath, newName });
  return data;
};

export const deleteFolder = async (folderPath) => {
  const { data } = await api.delete('/todos/folders', { data: { folderPath } });
  return data;
};

// Create, rename, and delete independent todo lists inside a folder
export const createTodoList = async (folderPath, name) => {
  const { data } = await api.post('/todos/lists', { folderPath, name });
  return data;
};

export const renameTodoList = async (folderPath, name, newName) => {
  const { data } = await api.put('/todos/lists', { folderPath, name, newName });
  return data;
};

export const deleteTodoList = async (folderPath, name) => {
  const { data } = await api.delete('/todos/lists', { data: { folderPath, name } });
  return data;
};
