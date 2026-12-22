import { useEffect, useState } from 'react';
import {
  CheckSquare,
  CircleAlert,
  FilePlus2,
  Plus,
  RefreshCw,
  SearchX,
  X,
} from 'lucide-react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import NotesGrid from './components/NotesGrid';
import NoteEditor from './components/NoteEditor';
import TodoList from './components/TodoList';
import TodoEditor from './components/TodoEditor';
import EmptyState from './components/EmptyState';
import LoadingState from './components/LoadingState';
import Notice from './components/Notice';
import ConfirmDialog from './components/ConfirmDialog';
import {
  createNote,
  deleteNote,
  getErrorMessage,
  getNotes,
  isRequestCanceled,
  updateNote,
} from './api/notesApi';
import { createTodo, deleteTodo, getTodos, updateTodo } from './api/todosApi';
import './App.css';

const SEARCH_DEBOUNCE_MS = 300;
const SUCCESS_NOTICE_MS = 4000;

function App() {
  // Notes data
  const [notes, setNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Search
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // null = dashboard, { note: null } = new note, { note } = edit note
  const [editor, setEditor] = useState(null);

  // Delete confirmation
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Success / error feedback
  const [notice, setNotice] = useState(null);

  // Todos view (minimal toggle alongside Notes)
  const [showTodos, setShowTodos] = useState(false);
  const [todos, setTodos] = useState([]);
  const [todosLoading, setTodosLoading] = useState(false);
  const [todosError, setTodosError] = useState('');
  const [todosRefreshKey, setTodosRefreshKey] = useState(0);
  // null = todo list, { todo: null } = new todo, { todo } = edit todo
  const [todoEditor, setTodoEditor] = useState(null);
  const [busyTodoId, setBusyTodoId] = useState(null);

  // Debounce the search input so the API is not called on every keystroke
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Load notes whenever the debounced search or refresh key changes
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadNotes = async () => {
      setIsLoading(true);
      setLoadError('');

      try {
        const response = await getNotes({ search: debouncedSearch, signal: controller.signal });
        if (!active) return;
        setNotes(response.data);
      } catch (error) {
        if (!active || isRequestCanceled(error)) return;
        setLoadError(getErrorMessage(error, 'Could not load notes. Please try again.'));
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadNotes();

    return () => {
      active = false;
      controller.abort();
    };
  }, [debouncedSearch, refreshKey]);

  // Success messages fade away on their own; error messages stay until dismissed
  useEffect(() => {
    if (!notice || notice.type !== 'success') return undefined;

    const timer = setTimeout(() => setNotice(null), SUCCESS_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  // Load todos whenever the Todos view is opened or refreshed
  useEffect(() => {
    if (!showTodos) return undefined;

    const controller = new AbortController();
    let active = true;

    const loadTodos = async () => {
      setTodosLoading(true);
      setTodosError('');

      try {
        const response = await getTodos({ signal: controller.signal });
        if (!active) return;
        setTodos(response.data);
      } catch (error) {
        if (!active || isRequestCanceled(error)) return;
        setTodosError(getErrorMessage(error, 'Could not load todos. Please try again.'));
      } finally {
        if (active) setTodosLoading(false);
      }
    };

    loadTodos();

    return () => {
      active = false;
      controller.abort();
    };
  }, [showTodos, todosRefreshKey]);

  const refreshNotes = () => setRefreshKey((key) => key + 1);
  const refreshTodos = () => setTodosRefreshKey((key) => key + 1);

  const toggleTodosView = () => {
    setNotice(null);
    setEditor(null);
    setTodoEditor(null);
    setShowTodos((current) => !current);
  };

  const isSearchActive = debouncedSearch.length > 0;
  const editingNote = editor?.note ?? null;

  const openCreateNote = () => {
    setNotice(null);
    setEditor({ note: null });
  };

  const openEditNote = (note) => {
    setNotice(null);
    setEditor({ note });
  };

  const closeEditor = () => setEditor(null);

  const handleSaveNote = async (values) => {
    const isEditing = Boolean(editingNote);

    // Errors are thrown to NoteEditor, which shows them inside the form
    let response;
    try {
      response = isEditing
        ? await updateNote(editingNote._id, values)
        : await createNote(values);
    } catch (error) {
      if (isEditing && error?.response?.status === 404) {
        refreshNotes();
      }
      throw error;
    }

    setEditor(null);
    setNotice({
      type: 'success',
      message:
        response.message || (isEditing ? 'Note updated successfully' : 'Note created successfully'),
    });

    // Clear any active search after creating a note so the new note is visible immediately
    if (!isEditing && (searchTerm || debouncedSearch)) {
      setSearchTerm('');
      setDebouncedSearch('');
    }
    if (isEditing || !debouncedSearch) {
      refreshNotes();
    }
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete || isDeleting) return;

    setIsDeleting(true);

    try {
      const response = await deleteNote(noteToDelete._id);
      setNoteToDelete(null);
      setNotice({ type: 'success', message: response.message || 'Note deleted successfully' });
      refreshNotes();
    } catch (error) {
      setNoteToDelete(null);
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not delete the note. Please try again.'),
      });
      // Resync the grid when the note was already removed elsewhere
      if (error?.response?.status === 404) {
        refreshNotes();
      }
    } finally {
      setIsDeleting(false);
    }
  };

  const renderNotesArea = () => {
    if (isLoading) {
      return <LoadingState />;
    }

    if (loadError) {
      return (
        <EmptyState
          icon={CircleAlert}
          title="Couldn't load notes"
          description={loadError}
          action={
            <button type="button" className="btn btn--primary" onClick={refreshNotes}>
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </button>
          }
        />
      );
    }

    if (notes.length === 0) {
      if (isSearchActive) {
        return (
          <EmptyState
            icon={SearchX}
            title="No matching notes"
            description={`No notes match \u201c${debouncedSearch}\u201d. Try a different keyword or clear the search.`}
            action={
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setSearchTerm('')}
              >
                <X size={16} aria-hidden="true" />
                Clear search
              </button>
            }
          />
        );
      }

      return (
        <EmptyState
          icon={FilePlus2}
          title="No notes yet"
          description="Capture your first idea, plan, or reminder. Once you save a note, it will appear here."
          action={
            <button type="button" className="btn btn--primary" onClick={openCreateNote}>
              <Plus size={16} aria-hidden="true" />
              Create your first note
            </button>
          }
        />
      );
    }

    return <NotesGrid notes={notes} onEdit={openEditNote} onDelete={setNoteToDelete} />;
  };

  const editingTodo = todoEditor?.todo ?? null;

  const openCreateTodo = () => {
    setNotice(null);
    setTodoEditor({ todo: null });
  };

  const openEditTodo = (todo) => {
    setNotice(null);
    setTodoEditor({ todo });
  };

  const handleSaveTodo = async (values) => {
    const isEditing = Boolean(editingTodo);

    let response;
    try {
      response = isEditing
        ? await updateTodo(editingTodo._id, values)
        : await createTodo(values);
    } catch (error) {
      if (isEditing && error?.response?.status === 404) {
        refreshTodos();
      }
      throw error;
    }

    setTodoEditor(null);
    setNotice({
      type: 'success',
      message:
        response.message || (isEditing ? 'Todo updated successfully' : 'Todo created successfully'),
    });
    refreshTodos();
  };

  const handleToggleTodo = async (todo) => {
    if (busyTodoId) return;
    setBusyTodoId(todo._id);

    try {
      await updateTodo(todo._id, { completed: !todo.completed });
      refreshTodos();
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not update the todo. Please try again.'),
      });
      if (error?.response?.status === 404) {
        refreshTodos();
      }
    } finally {
      setBusyTodoId(null);
    }
  };

  const handleDeleteTodo = async (todo) => {
    if (busyTodoId) return;
    setBusyTodoId(todo._id);

    try {
      const response = await deleteTodo(todo._id);
      setNotice({ type: 'success', message: response.message || 'Todo deleted successfully' });
      refreshTodos();
    } catch (error) {
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not delete the todo. Please try again.'),
      });
      if (error?.response?.status === 404) {
        refreshTodos();
      }
    } finally {
      setBusyTodoId(null);
    }
  };

  const renderTodosArea = () => {
    if (todosLoading) {
      return <LoadingState message="Loading todos..." />;
    }

    if (todosError) {
      return (
        <EmptyState
          icon={CircleAlert}
          title="Couldn't load todos"
          description={todosError}
          action={
            <button type="button" className="btn btn--primary" onClick={refreshTodos}>
              <RefreshCw size={16} aria-hidden="true" />
              Try again
            </button>
          }
        />
      );
    }

    if (todos.length === 0) {
      return (
        <EmptyState
          icon={CheckSquare}
          title="No todos yet"
          description="Keep track of quick tasks alongside your notes. Add your first todo to get started."
          action={
            <button type="button" className="btn btn--primary" onClick={openCreateTodo}>
              <Plus size={16} aria-hidden="true" />
              Add your first todo
            </button>
          }
        />
      );
    }

    return (
      <TodoList
        todos={todos}
        onToggle={handleToggleTodo}
        onEdit={openEditTodo}
        onDelete={handleDeleteTodo}
        busyId={busyTodoId}
      />
    );
  };

  return (
    <div className="app">
      <Header showTodos={showTodos} onToggleTodos={toggleTodosView} />

      {showTodos ? (
        todoEditor ? (
          <main className="main">
            <TodoEditor
              initialTodo={editingTodo}
              onSave={handleSaveTodo}
              onCancel={() => setTodoEditor(null)}
            />
          </main>
        ) : (
          <main className="main">
            <div className="notes-heading todo-header">
              <h1 className="notes-heading__title">Todos</h1>
              <div className="todo-header__right">
                {!todosLoading && !todosError && (
                  <span className="notes-heading__count" aria-live="polite">
                    {todos.length} {todos.length === 1 ? 'todo' : 'todos'}
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={openCreateTodo}
                >
                  <Plus size={18} aria-hidden="true" />
                  New Todo
                </button>
              </div>
            </div>

            {notice && (
              <Notice
                type={notice.type}
                message={notice.message}
                onDismiss={() => setNotice(null)}
              />
            )}

            {renderTodosArea()}
          </main>
        )
      ) : editor ? (
        <main className="main">
          <NoteEditor initialNote={editingNote} onSave={handleSaveNote} onCancel={closeEditor} />
        </main>
      ) : (
        <main className="main">
          <section className="toolbar" aria-label="Search and create notes">
            <SearchBar value={searchTerm} onChange={setSearchTerm} />
            <button
              type="button"
              className="btn btn--primary toolbar__new"
              onClick={openCreateNote}
            >
              <Plus size={18} aria-hidden="true" />
              New Note
            </button>
          </section>

          {notice && (
            <Notice
              type={notice.type}
              message={notice.message}
              onDismiss={() => setNotice(null)}
            />
          )}

          <div className="notes-heading">
            <h1 className="notes-heading__title">
              {isSearchActive ? 'Search results' : 'All notes'}
            </h1>
            {!isLoading && !loadError && (
              <span className="notes-heading__count" aria-live="polite">
                {notes.length} {notes.length === 1 ? 'note' : 'notes'}
              </span>
            )}
          </div>

          {renderNotesArea()}
        </main>
      )}

      {noteToDelete && (
        <ConfirmDialog
          note={noteToDelete}
          isDeleting={isDeleting}
          onCancel={() => {
            if (!isDeleting) setNoteToDelete(null);
          }}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}

export default App;
