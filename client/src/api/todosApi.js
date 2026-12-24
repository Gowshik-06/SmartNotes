import { api } from './notesApi';

// Fetch all todos, optionally filtered by completion status, topic, and/or due date range
export const getTodos = async ({ completed, topic, startDate, endDate, signal } = {}) => {
  const params = {};
  if (completed !== undefined) params.completed = completed;
  if (topic) params.topic = topic;
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const { data } = await api.get('/todos', { params, signal });
  return data;
};

// Create a new todo
export const createTodo = async ({ title, completed, topic, dueDate }) => {
  const { data } = await api.post('/todos', {
    title,
    ...(completed !== undefined ? { completed } : {}),
    ...(topic !== undefined ? { topic } : {}),
    ...(dueDate !== undefined ? { dueDate } : {}),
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
