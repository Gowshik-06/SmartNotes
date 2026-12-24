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
import CalendarView from './components/CalendarView';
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
import { getTodayKey } from './utils/dateUtils';
import './App.css';

const SEARCH_DEBOUNCE_MS = 300;
const SUCCESS_NOTICE_MS = 4000;
const GENERAL_TOPIC_KEY = '__general__';
const TODO_STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

// Group todos by topic (case-insensitive) while keeping first seen display casing
const groupTodosByTopic = (todos) => {
  const map = new Map();

  for (const todo of todos) {
    const rawTopic = typeof todo.topic === 'string' ? todo.topic.trim() : '';
    const key = rawTopic ? rawTopic.toLowerCase() : GENERAL_TOPIC_KEY;

    if (!map.has(key)) {
      map.set(key, {
        key,
        label: rawTopic || 'General',
        topicValue: rawTopic,
        items: [],
      });
    }

    map.get(key).items.push(todo);
  }

  return [...map.values()].sort((a, b) => {
    if (a.key === GENERAL_TOPIC_KEY) return 1;
    if (b.key === GENERAL_TOPIC_KEY) return -1;
    return a.label.localeCompare(b.label);
  });
};

function App() {
  // Notes data
  const [notes, setNotes] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  // Search
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // null = dashboard, { note: null, initialDate } = new note, { note } = edit note
  const [editor, setEditor] = useState(null);

  // Delete confirmation
  const [noteToDelete, setNoteToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Success / error feedback
  const [notice, setNotice] = useState(null);

  // Active top-level view: 'notes' | 'todos' | 'calendar'
  const [activeView, setActiveView] = useState('notes');
  const [todos, setTodos] = useState([]);
  const [todosLoading, setTodosLoading] = useState(false);
  const [todosError, setTodosError] = useState('');
  const [todosRefreshKey, setTodosRefreshKey] = useState(0);
  // null = todo list, { todo: null, initialTopic, initialDueDate } = new todo, { todo } = edit todo
  const [todoEditor, setTodoEditor] = useState(null);
  const [busyTodoId, setBusyTodoId] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState('');
  const [selectedTopicLabel, setSelectedTopicLabel] = useState('');
  const [todoStatusFilter, setTodoStatusFilter] = useState('all');
  const [todoToDelete, setTodoToDelete] = useState(null);
  const [isDeletingTodo, setIsDeletingTodo] = useState(false);

  // Calendar view state (persists selected month/day across editor opens)
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedDate, setSelectedDate] = useState(() => getTodayKey());
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);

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

  // Load todos whenever the Todos view is opened, refreshed, or the status filter changes
  useEffect(() => {
    if (activeView !== 'todos') return undefined;

    const controller = new AbortController();
    let active = true;

    const loadTodos = async () => {
      setTodosLoading(true);
      setTodosError('');

      try {
        const completed =
          todoStatusFilter === 'all' ? undefined : todoStatusFilter === 'completed';
        const response = await getTodos({ completed, signal: controller.signal });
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
  }, [activeView, todosRefreshKey, todoStatusFilter]);

  const refreshNotes = () => setRefreshKey((key) => key + 1);
  const refreshTodos = () => setTodosRefreshKey((key) => key + 1);
  const refreshCalendar = () => setCalendarRefreshKey((key) => key + 1);

  const changeView = (view) => {
    setNotice(null);
    setEditor(null);
    setTodoEditor(null);
    setTodoToDelete(null);
    if (view !== 'todos') {
      setSelectedTopic('');
      setSelectedTopicLabel('');
      setTodoStatusFilter('all');
    }
    setActiveView(view);
  };

  const isSearchActive = debouncedSearch.length > 0;
  const editingNote = editor?.note ?? null;

  const openCreateNote = (initialDate = '') => {
    setNotice(null);
    setEditor({ note: null, initialDate });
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
    refreshCalendar();
  };

  const handleConfirmDelete = async () => {
    if (!noteToDelete || isDeleting) return;

    setIsDeleting(true);

    try {
      const response = await deleteNote(noteToDelete._id);
      setNoteToDelete(null);
      setNotice({ type: 'success', message: response.message || 'Note deleted successfully' });
      refreshNotes();
      refreshCalendar();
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
            <button type="button" className="btn btn--primary" onClick={() => openCreateNote()}>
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
  const todoGroups = groupTodosByTopic(todos);
  const existingTopics = todoGroups
    .filter((group) => group.key !== GENERAL_TOPIC_KEY)
    .map((group) => group.label);
  const visibleTodoGroups = selectedTopic
    ? todoGroups.filter((group) => group.key === selectedTopic)
    : todoGroups;
  const visibleTodoCount = visibleTodoGroups.reduce((sum, group) => sum + group.items.length, 0);
  const isTodoStatusFiltered = todoStatusFilter !== 'all';
  const todoStatusLabel = todoStatusFilter === 'completed' ? 'completed' : 'active';

  const selectTopicFilter = (key, label = '') => {
    setSelectedTopic(key);
    setSelectedTopicLabel(label);
  };

  const openCreateTodo = (initialTopic = '', initialDueDate = '') => {
    setNotice(null);
    setTodoEditor({ todo: null, initialTopic, initialDueDate });
  };

  const openEditTodo = (todo) => {
    setNotice(null);
    setTodoEditor({ todo, initialTopic: '', initialDueDate: '' });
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

    // When creating under a topic while another filter is active, switch so the new task is visible
    if (!isEditing && selectedTopic) {
      const savedTopic = (values.topic || '').trim();
      const savedKey = savedTopic ? savedTopic.toLowerCase() : GENERAL_TOPIC_KEY;
      if (savedKey !== selectedTopic) {
        selectTopicFilter(savedKey, savedTopic || 'General');
      }
    }

    // Keep a newly created task visible when the status filter would otherwise hide it
    if (!isEditing) {
      const savedCompleted = Boolean(values.completed);
      if (
        (todoStatusFilter === 'active' && savedCompleted) ||
        (todoStatusFilter === 'completed' && !savedCompleted)
      ) {
        setTodoStatusFilter('all');
      }
    }

    setNotice({
      type: 'success',
      message:
        response.message || (isEditing ? 'Task updated successfully' : 'Task created successfully'),
    });
    refreshTodos();
    refreshCalendar();
  };

  const handleToggleTodo = async (todo) => {
    if (busyTodoId) return;
    setBusyTodoId(todo._id);

    try {
      await updateTodo(todo._id, { completed: !todo.completed });
      refreshTodos();
      refreshCalendar();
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

  const requestDeleteTodo = (todo) => {
    setNotice(null);
    setTodoToDelete(todo);
  };

  const handleConfirmDeleteTodo = async () => {
    if (!todoToDelete || isDeletingTodo) return;

    setIsDeletingTodo(true);

    try {
      const response = await deleteTodo(todoToDelete._id);
      setTodoToDelete(null);
      setNotice({ type: 'success', message: response.message || 'Todo deleted successfully' });
      refreshTodos();
      refreshCalendar();
    } catch (error) {
      setTodoToDelete(null);
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not delete the todo. Please try again.'),
      });
      if (error?.response?.status === 404) {
        refreshTodos();
      }
    } finally {
      setIsDeletingTodo(false);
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

    if (isTodoStatusFiltered && visibleTodoGroups.length === 0) {
      return (
        <EmptyState
          icon={CheckSquare}
          title={`No ${todoStatusLabel} tasks`}
          description={
            selectedTopic
              ? `There are no ${todoStatusLabel} tasks in ${selectedTopicLabel || 'this topic'}.`
              : `You have no ${todoStatusLabel} tasks right now.`
          }
          action={
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setTodoStatusFilter('all')}
            >
              Show all tasks
            </button>
          }
        />
      );
    }

    if (todos.length === 0 && !selectedTopic) {
      return (
        <EmptyState
          icon={CheckSquare}
          title="No todos yet"
          description="Organize tasks into topics like College Work, Personal, or Project Development."
          action={
            <button type="button" className="btn btn--primary" onClick={() => openCreateTodo('')}>
              <Plus size={16} aria-hidden="true" />
              Add your first task
            </button>
          }
        />
      );
    }

    if (visibleTodoGroups.length === 0) {
      const label = selectedTopicLabel || 'this topic';
      const topicPrefill = selectedTopic === GENERAL_TOPIC_KEY ? '' : selectedTopicLabel;

      return (
        <EmptyState
          icon={CheckSquare}
          title={`No tasks in ${label}`}
          description="Add a new task under this topic or return to All Tasks."
          action={
            <div className="todo-empty-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openCreateTodo(topicPrefill)}
              >
                <Plus size={16} aria-hidden="true" />
                Add task
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => selectTopicFilter('')}
              >
                All Tasks
              </button>
            </div>
          }
        />
      );
    }

    return (
      <TodoList
        groups={visibleTodoGroups}
        onToggle={handleToggleTodo}
        onEdit={openEditTodo}
        onDelete={requestDeleteTodo}
        onAddToTopic={openCreateTodo}
        busyId={busyTodoId}
      />
    );
  };

  return (
    <div className="app">
      <Header activeView={activeView} onChangeView={changeView} />

      {editor ? (
        <main className="main">
          <NoteEditor
            initialNote={editingNote}
            initialDate={editor.initialDate || ''}
            onSave={handleSaveNote}
            onCancel={closeEditor}
          />
        </main>
      ) : todoEditor ? (
        <main className="main">
          <TodoEditor
            initialTodo={editingTodo}
            initialTopic={todoEditor.initialTopic || ''}
            initialDueDate={todoEditor.initialDueDate || ''}
            existingTopics={existingTopics}
            onSave={handleSaveTodo}
            onCancel={() => setTodoEditor(null)}
          />
        </main>
      ) : activeView === 'calendar' ? (
        <main className="main">
          {notice && (
            <Notice
              type={notice.type}
              message={notice.message}
              onDismiss={() => setNotice(null)}
            />
          )}

          <CalendarView
            month={calendarMonth}
            selectedDate={selectedDate}
            refreshKey={calendarRefreshKey}
            onChangeMonth={setCalendarMonth}
            onSelectDate={setSelectedDate}
            onOpenNote={openEditNote}
            onOpenTodo={openEditTodo}
            onCreateNote={openCreateNote}
            onCreateTodo={(date) => openCreateTodo('', date)}
          />
        </main>
      ) : activeView === 'todos' ? (
        <main className="main">
          {notice && (
            <Notice
              type={notice.type}
              message={notice.message}
              onDismiss={() => setNotice(null)}
            />
          )}

          <div className="notes-heading todo-header">
            <h1 className="notes-heading__title">Todos</h1>
            <div className="todo-header__right">
              {!todosLoading && !todosError && (
                <span className="notes-heading__count" aria-live="polite">
                  {visibleTodoCount} {visibleTodoCount === 1 ? 'task' : 'tasks'}
                </span>
              )}
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  openCreateTodo(
                    selectedTopic && selectedTopic !== GENERAL_TOPIC_KEY
                      ? selectedTopicLabel
                      : ''
                  )
                }
              >
                <Plus size={18} aria-hidden="true" />
                New Task
              </button>
            </div>
          </div>

          {!todosLoading && !todosError && (todos.length > 0 || isTodoStatusFiltered) && (
            <div className="todo-status-bar">
              <span className="todo-status-bar__label" id="todo-status-label">
                Status
              </span>
              <div className="todo-status" role="group" aria-labelledby="todo-status-label">
                {TODO_STATUS_FILTERS.map((option) => {
                  const isActive = todoStatusFilter === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      className={`todo-filter todo-status__option${isActive ? ' todo-filter--active' : ''}`}
                      aria-pressed={isActive}
                      onClick={() => setTodoStatusFilter(option.value)}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {!todosLoading && !todosError && todoGroups.length > 0 && (
            <nav className="todo-filters" aria-label="Filter tasks by topic">
              <button
                type="button"
                className={`todo-filter${selectedTopic === '' ? ' todo-filter--active' : ''}`}
                aria-pressed={selectedTopic === ''}
                onClick={() => selectTopicFilter('')}
              >
                All Tasks
                <span className="todo-filter__count">{todos.length}</span>
              </button>
              {todoGroups.map((group) => {
                const isActive = selectedTopic === group.key;
                return (
                  <button
                    key={group.key}
                    type="button"
                    className={`todo-filter${isActive ? ' todo-filter--active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => selectTopicFilter(group.key, group.label)}
                  >
                    {group.label}
                    <span className="todo-filter__count">{group.items.length}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {renderTodosArea()}
        </main>
      ) : (
        <main className="main">
          {notice && (
            <Notice
              type={notice.type}
              message={notice.message}
              onDismiss={() => setNotice(null)}
            />
          )}

          <section className="toolbar" aria-label="Search and create notes">
            <SearchBar value={searchTerm} onChange={setSearchTerm} />
            <button
              type="button"
              className="btn btn--primary toolbar__new"
              onClick={() => openCreateNote()}
            >
              <Plus size={18} aria-hidden="true" />
              New Note
            </button>
          </section>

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
          title="Delete this note?"
          description={
            <>
              &ldquo;{noteToDelete.title}&rdquo; will be permanently removed. This action cannot be
              undone.
            </>
          }
          confirmLabel="Delete note"
          deletingLabel="Deleting..."
          isDeleting={isDeleting}
          onCancel={() => {
            if (!isDeleting) setNoteToDelete(null);
          }}
          onConfirm={handleConfirmDelete}
        />
      )}

      {todoToDelete && (
        <ConfirmDialog
          title="Delete this task?"
          description={
            <>
              &ldquo;{todoToDelete.title}&rdquo; will be permanently removed. This action cannot be
              undone.
            </>
          }
          confirmLabel="Delete task"
          deletingLabel="Deleting..."
          isDeleting={isDeletingTodo}
          onCancel={() => {
            if (!isDeletingTodo) setTodoToDelete(null);
          }}
          onConfirm={handleConfirmDeleteTodo}
        />
      )}
    </div>
  );
}

export default App;
