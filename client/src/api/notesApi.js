import axios from 'axios';

// All backend communication shares this Axios instance
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: { 'Content-Type': 'application/json' },
});

// Fetch all notes, optionally filtered by title search and/or scheduled date range
export const getNotes = async ({ search = '', startDate, endDate, signal } = {}) => {
  const params = {};
  if (search) params.search = search;
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;
  const { data } = await api.get('/notes', { params, signal });
  return data;
};

// Create a new note
export const createNote = async ({ title, content, scheduledDate }) => {
  const { data } = await api.post('/notes', {
    title,
    content,
    ...(scheduledDate !== undefined ? { scheduledDate } : {}),
  });
  return data;
};

// Update an existing note
export const updateNote = async (id, { title, content, scheduledDate }) => {
  const { data } = await api.put(`/notes/${id}`, {
    title,
    content,
    ...(scheduledDate !== undefined ? { scheduledDate } : {}),
  });
  return data;
};

// Delete a note
export const deleteNote = async (id) => {
  const { data } = await api.delete(`/notes/${id}`);
  return data;
};

// True when an in-flight request was canceled (for example, a newer search started)
export const isRequestCanceled = (error) =>
  axios.isCancel(error) || error?.code === 'ERR_CANCELED';

// Turn any API or network error into a friendly, readable message
export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (axios.isAxiosError(error)) {
    const serverMessage = error.response?.data?.message;
    if (serverMessage) return serverMessage;

    if (error.code === 'ERR_NETWORK') {
      return 'Unable to reach the server. Please make sure the backend is running and try again.';
    }

    if (error.code === 'ECONNABORTED') {
      return 'The request took too long. Please try again.';
    }
  }

  return fallback;
};
