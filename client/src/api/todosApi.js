import { api } from './notesApi';

// Fetch all todos, optionally filtered by completion status
export const getTodos = async ({ completed, signal } = {}) => {
  const params = completed !== undefined ? { completed } : {};
  const { data } = await api.get('/todos', { params, signal });
  return data;
};

// Create a new todo
export const createTodo = async ({ title, completed }) => {
  const { data } = await api.post('/todos', {
    title,
    ...(completed !== undefined ? { completed } : {}),
  });
  return data;
};

// Update an existing todo (title and/or completed)
export const updateTodo = async (id, updates) => {
  const { data } = await api.put(`/todos/${id}`, updates);
  return data;
};

// Delete a todo
export const deleteTodo = async (id) => {
  const { data } = await api.delete(`/todos/${id}`);
  return data;
};
