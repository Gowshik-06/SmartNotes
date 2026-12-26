import { useEffect, useState } from 'react';
import {
  CheckSquare,
  CircleAlert,
  FilePlus2,
  FolderOpen,
  FolderPlus,
  Layers,
  List,
  ListPlus,
  Pencil,
  Plus,
  RefreshCw,
  SearchX,
  Trash2,
  X,
} from 'lucide-react';
import Header from './components/Header';
import SearchBar from './components/SearchBar';
import NotesGrid from './components/NotesGrid';
import NoteEditor from './components/NoteEditor';
import TodoList from './components/TodoList';
import TodoEditor from './components/TodoEditor';
import TodoTree from './components/TodoTree';
import NameDialog from './components/NameDialog';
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
import {
  createFolder,
  createTodo,
  createTodoList,
  deleteFolder,
  deleteTodo,
  deleteTodoList,
  getTodos,
  getTodoTree,
  renameFolder,
  renameTodoList,
  updateTodo,
} from './api/todosApi';
import { getTodayKey } from './utils/dateUtils';
import {
  buildTodoTree,
  findFolderNode,
  getFolderDisplayPath,
  groupTodosForSelection,
  isPlacementInSelection,
  pathKey,
  pathStartsWith,
  pathsEqual,
  replacePathPrefix,
} from './utils/todoTree';
import './App.css';

const SEARCH_DEBOUNCE_MS = 300;
const SUCCESS_NOTICE_MS = 4000;
const TODO_STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Completed' },
];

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
  // null = todo list, { todo: null, initialFolderPath, initialTodoList, ... } = new todo, { todo } = edit todo
  const [todoEditor, setTodoEditor] = useState(null);
  const [busyTodoId, setBusyTodoId] = useState(null);
  const [todoStatusFilter, setTodoStatusFilter] = useState('all');
  const [todoTreeData, setTodoTreeData] = useState({
    folders: [],
    lists: [],
    unfiledTaskCount: 0,
  });
  const [todoTreeLoading, setTodoTreeLoading] = useState(true);
  const [todoTreeError, setTodoTreeError] = useState('');
  // { type: 'all' } | { type: 'folder', path } | { type: 'list', path, name } | { type: 'general' }
  const [todoSelection, setTodoSelection] = useState({ type: 'all' });
  const [nameDialog, setNameDialog] = useState(null);
  const [treeItemToDelete, setTreeItemToDelete] = useState(null);
  const [isDeletingTreeItem, setIsDeletingTreeItem] = useState(false);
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

  // Load the folder/list workspace tree on mount and after any todo mutation
  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadTree = async () => {
      setTodoTreeLoading(true);
      setTodoTreeError('');

      try {
        const response = await getTodoTree({ signal: controller.signal });
        if (!active) return;
        setTodoTreeData(response.data);
      } catch (error) {
        if (!active || isRequestCanceled(error)) return;
        setTodoTreeError(getErrorMessage(error, 'Could not load folders. Please try again.'));
      } finally {
        if (active) setTodoTreeLoading(false);
      }
    };

    loadTree();

    return () => {
      active = false;
      controller.abort();
    };
  }, [todosRefreshKey]);

  const refreshNotes = () => setRefreshKey((key) => key + 1);
  const refreshTodos = () => setTodosRefreshKey((key) => key + 1);
  const refreshCalendar = () => setCalendarRefreshKey((key) => key + 1);

  const changeView = (view) => {
    setNotice(null);
    setEditor(null);
    setTodoEditor(null);
    setTodoToDelete(null);
    setNameDialog(null);
    setTreeItemToDelete(null);
    if (view !== 'todos') {
      setTodoSelection({ type: 'all' });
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
  const todoTree = buildTodoTree({
    folders: todoTreeData.folders,
    lists: todoTreeData.lists,
    todos,
    unfiledTaskCount: todoTreeData.unfiledTaskCount,
  });
  const visibleTodoGroups = groupTodosForSelection(todos, todoSelection);
  const visibleTodoCount = visibleTodoGroups.reduce((sum, group) => sum + group.items.length, 0);
  const isTodoStatusFiltered = todoStatusFilter !== 'all';
  const todoStatusLabel = todoStatusFilter === 'completed' ? 'completed' : 'active';

  const selectedFolder =
    todoSelection.type === 'folder' ? findFolderNode(todoTree.folders, todoSelection.path) : null;
  const hasSelectedFolderLists = Boolean(
    selectedFolder?.lists.some((list) => !list.implicit)
  );
  const isNewTaskDisabled = todoSelection.type === 'folder' && !hasSelectedFolderLists;

  const getNewTaskDefaults = () => {
    if (todoSelection.type === 'list') {
      return {
        folderPath: todoSelection.path,
        todoList: todoSelection.name ?? '',
        general: false,
      };
    }
    if (todoSelection.type === 'folder') {
      const firstList = selectedFolder?.lists.find((list) => !list.implicit)?.name ?? '';
      return { folderPath: todoSelection.path, todoList: firstList, general: false };
    }
    if (todoSelection.type === 'general') {
      return { folderPath: [], todoList: '', general: true };
    }
    return { folderPath: [], todoList: '', general: false };
  };

  const getSelectionLabel = () => {
    if (todoSelection.type === 'folder') {
      return todoSelection.path[todoSelection.path.length - 1] ?? 'this folder';
    }
    if (todoSelection.type === 'list') return todoSelection.name || 'Unfiled';
    if (todoSelection.type === 'general') return 'General';
    return 'all tasks';
  };

  const findTreeTaskCount = ({ type, path, name }) => {
    if (type === 'folder') {
      const folder = todoTreeData.folders.find((item) => pathKey(item.path) === pathKey(path));
      return folder?.taskCount ?? 0;
    }
    if (type === 'list') {
      const list = todoTreeData.lists.find(
        (item) =>
          pathKey(item.folderPath) === pathKey(path) &&
          item.name.toLowerCase() === name.toLowerCase()
      );
      return list?.taskCount ?? 0;
    }
    return 0;
  };

  const openCreateTodo = ({
    folderPath = [],
    todoList = '',
    dueDate = '',
    general = false,
  } = {}) => {
    setNotice(null);
    setTodoEditor({
      todo: null,
      initialFolderPath: folderPath,
      initialTodoList: todoList,
      initialDueDate: dueDate,
      initialGeneral: general,
    });
  };

  const openEditTodo = (todo) => {
    setNotice(null);
    setTodoEditor({
      todo,
      initialFolderPath: [],
      initialTodoList: '',
      initialDueDate: '',
      initialGeneral: false,
    });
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

    // If the task was moved outside the current scope, switch to its list so it stays visible
    const savedPath = Array.isArray(values.folderPath) ? values.folderPath : [];
    const savedList = typeof values.todoList === 'string' ? values.todoList.trim() : '';
    if (!isPlacementInSelection(todoSelection, savedPath, savedList)) {
      setTodoSelection(
        savedPath.length > 0
          ? { type: 'list', path: savedPath, name: savedList }
          : { type: 'general' }
      );
    }

    // Keep the saved task visible when the status filter would otherwise hide it
    const savedCompleted = Boolean(values.completed);
    if (
      (todoStatusFilter === 'active' && savedCompleted) ||
      (todoStatusFilter === 'completed' && !savedCompleted)
    ) {
      setTodoStatusFilter('all');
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

  const openNewFolderDialog = (parentPath = []) => {
    setNotice(null);
    const parentName = parentPath[parentPath.length - 1];
    setNameDialog({
      type: 'folder-create',
      parentPath,
      title: parentPath.length > 0 ? 'New subfolder' : 'New folder',
      description:
        parentPath.length > 0
          ? `Create a subfolder inside "${parentName}".`
          : 'Create a top-level folder for a topic, course, or project.',
      label: 'Folder name',
      initialValue: '',
      placeholder: 'e.g. College',
      confirmLabel: 'Create folder',
      busyLabel: 'Creating...',
      error: '',
      isSubmitting: false,
    });
  };

  const openNewListDialog = (folderPath) => {
    setNotice(null);
    setNameDialog({
      type: 'list-create',
      folderPath,
      title: 'New todo list',
      description: `Create an independent todo list inside "${getFolderDisplayPath(folderPath)}".`,
      label: 'Todo list name',
      initialValue: '',
      placeholder: 'e.g. Assignments',
      confirmLabel: 'Create list',
      busyLabel: 'Creating...',
      error: '',
      isSubmitting: false,
    });
  };

  const openRenameFolderDialog = (folderPath) => {
    setNotice(null);
    setNameDialog({
      type: 'folder-rename',
      folderPath,
      title: 'Rename folder',
      description:
        'Subfolders, todo lists, and tasks inside it are updated automatically. Unrelated tasks are not changed.',
      label: 'Folder name',
      initialValue: folderPath[folderPath.length - 1] ?? '',
      placeholder: 'Folder name',
      confirmLabel: 'Rename folder',
      busyLabel: 'Renaming...',
      error: '',
      isSubmitting: false,
    });
  };

  const openRenameListDialog = (folderPath, name) => {
    setNotice(null);
    setNameDialog({
      type: 'list-rename',
      folderPath,
      name,
      title: 'Rename todo list',
      description:
        'Tasks in this list move with it. Other todo lists and tasks in the folder are not changed.',
      label: 'Todo list name',
      initialValue: name,
      placeholder: 'Todo list name',
      confirmLabel: 'Rename list',
      busyLabel: 'Renaming...',
      error: '',
      isSubmitting: false,
    });
  };

  const requestDeleteFolder = (path) => {
    setNotice(null);
    setTreeItemToDelete({
      type: 'folder',
      path,
      label: path[path.length - 1] ?? 'Folder',
      taskCount: findTreeTaskCount({ type: 'folder', path }),
    });
  };

  const requestDeleteList = (folderPath, name) => {
    setNotice(null);
    setTreeItemToDelete({
      type: 'list',
      folderPath,
      name,
      label: name || 'Unfiled',
      taskCount: findTreeTaskCount({ type: 'list', path: folderPath, name }),
    });
  };

  const handleNameDialogConfirm = async (value) => {
    if (!nameDialog || nameDialog.isSubmitting) return;
    const current = nameDialog;
    setNameDialog({ ...current, isSubmitting: true, error: '' });

    try {
      let response;

      if (current.type === 'folder-create') {
        response = await createFolder([...current.parentPath, value]);
        const createdPath = response.data?.folder?.path ?? [...current.parentPath, value];
        setTodoSelection({ type: 'folder', path: createdPath });
      } else if (current.type === 'folder-rename') {
        response = await renameFolder(current.folderPath, value);
        const renamedPath = response.data?.folder?.path ?? [
          ...current.folderPath.slice(0, -1),
          value,
        ];
        const renamedName = renamedPath[renamedPath.length - 1];
        setTodoSelection((previous) => {
          if (
            (previous.type === 'folder' || previous.type === 'list') &&
            pathStartsWith(previous.path ?? [], current.folderPath)
          ) {
            const nextPath = replacePathPrefix(previous.path, current.folderPath, renamedName);
            return previous.type === 'folder'
              ? { type: 'folder', path: nextPath }
              : { ...previous, path: nextPath };
          }
          return previous;
        });
      } else if (current.type === 'list-create') {
        response = await createTodoList(current.folderPath, value);
        setTodoSelection({
          type: 'list',
          path: response.data?.list?.folderPath ?? current.folderPath,
          name: response.data?.list?.name ?? value,
        });
      } else if (current.type === 'list-rename') {
        response = await renameTodoList(current.folderPath, current.name, value);
        const nextName = response.data?.list?.name ?? value;
        setTodoSelection((previous) =>
          previous.type === 'list' &&
          pathsEqual(previous.path, current.folderPath) &&
          (previous.name ?? '') === current.name
            ? { ...previous, name: nextName }
            : previous
        );
      }

      setNameDialog(null);
      setNotice({ type: 'success', message: response?.message || 'Saved successfully' });
      refreshTodos();
      refreshCalendar();
    } catch (error) {
      setNameDialog((previous) =>
        previous
          ? {
              ...previous,
              isSubmitting: false,
              error: getErrorMessage(error, 'Could not save. Please try again.'),
            }
          : previous
      );
    }
  };

  const handleConfirmDeleteTreeItem = async () => {
    if (!treeItemToDelete || isDeletingTreeItem) return;
    const item = treeItemToDelete;
    setIsDeletingTreeItem(true);

    try {
      let response;

      if (item.type === 'folder') {
        response = await deleteFolder(item.path);
        if (
          (todoSelection.type === 'folder' || todoSelection.type === 'list') &&
          pathStartsWith(todoSelection.path ?? [], item.path)
        ) {
          const parentPath = item.path.slice(0, -1);
          setTodoSelection(
            parentPath.length > 0 ? { type: 'folder', path: parentPath } : { type: 'all' }
          );
        }
      } else {
        response = await deleteTodoList(item.folderPath, item.name);
        if (
          todoSelection.type === 'list' &&
          pathsEqual(todoSelection.path, item.folderPath) &&
          (todoSelection.name ?? '') === item.name
        ) {
          setTodoSelection({ type: 'folder', path: item.folderPath });
        }
      }

      setTreeItemToDelete(null);
      setNotice({ type: 'success', message: response.message || 'Deleted successfully' });
      refreshTodos();
      refreshCalendar();
    } catch (error) {
      setTreeItemToDelete(null);
      setNotice({
        type: 'error',
        message: getErrorMessage(error, 'Could not delete. Please try again.'),
      });
      if (error?.response?.status === 404) refreshTodos();
    } finally {
      setIsDeletingTreeItem(false);
    }
  };

  const renderTodoScopeHeader = () => {
    let icon = <Layers size={18} aria-hidden="true" />;
    let eyebrow = 'Workspace';
    let title = 'All tasks';
    let description = 'Browse folders and lists, or view every task in one place.';
    let actions = null;

    if (todoSelection.type === 'folder') {
      const path = todoSelection.path;
      icon = <FolderOpen size={18} aria-hidden="true" />;
      eyebrow = path.length > 1 ? getFolderDisplayPath(path.slice(0, -1)) : 'Folder';
      title = path[path.length - 1] ?? 'Folder';
      description = 'Tasks from this folder and its nested subfolders and todo lists.';
      actions = (
        <>
          <button
            type="button"
            className="btn btn--primary todo-scope__action"
            onClick={() => openNewListDialog(path)}
          >
            <ListPlus size={15} aria-hidden="true" />
            New list
          </button>
          <button
            type="button"
            className="btn btn--secondary todo-scope__action"
            onClick={() => openNewFolderDialog(path)}
          >
            <FolderPlus size={15} aria-hidden="true" />
            New subfolder
          </button>
          <button
            type="button"
            className="icon-button todo-scope__icon-button"
            onClick={() => openRenameFolderDialog(path)}
            aria-label={`Rename folder: ${title}`}
            title="Rename folder"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button icon-button--danger todo-scope__icon-button"
            onClick={() => requestDeleteFolder(path)}
            aria-label={`Delete folder: ${title}`}
            title="Delete folder"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </>
      );
    } else if (todoSelection.type === 'list') {
      const path = todoSelection.path;
      const name = todoSelection.name ?? '';
      icon = <List size={18} aria-hidden="true" />;
      eyebrow = `Todo list · ${getFolderDisplayPath(path)}`;
      title = name || 'Unfiled';
      description = name
        ? 'An independent todo list inside this folder.'
        : 'Tasks in this folder that are not assigned to a named list.';
      actions = name ? (
        <>
          <button
            type="button"
            className="icon-button todo-scope__icon-button"
            onClick={() => openRenameListDialog(path, name)}
            aria-label={`Rename todo list: ${name}`}
            title="Rename todo list"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button icon-button--danger todo-scope__icon-button"
            onClick={() => requestDeleteList(path, name)}
            aria-label={`Delete todo list: ${name}`}
            title="Delete todo list"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </>
      ) : null;
    } else if (todoSelection.type === 'general') {
      icon = <List size={18} aria-hidden="true" />;
      eyebrow = 'Todo list';
      title = 'General';
      description = 'Tasks without a folder. Existing topic labels are kept as badges.';
    }

    return (
      <div className="todo-scope">
        <div className="todo-scope__main">
          <span className="todo-scope__icon" aria-hidden="true">
            {icon}
          </span>
          <div className="todo-scope__text">
            <p className="todo-scope__eyebrow">{eyebrow}</p>
            <h2 className="todo-scope__title">{title}</h2>
            <p className="todo-scope__description">{description}</p>
          </div>
        </div>
        {actions && <div className="todo-scope__actions">{actions}</div>}
      </div>
    );
  };

  const renderTodosArea = () => {
    if (todosLoading || (todoTreeLoading && todos.length === 0)) {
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

    let content;

    if (isTodoStatusFiltered && visibleTodoGroups.length === 0) {
      const scopeLabel = getSelectionLabel();
      content = (
        <EmptyState
          icon={CheckSquare}
          title={`No ${todoStatusLabel} tasks`}
          description={
            todoSelection.type === 'all'
              ? `You have no ${todoStatusLabel} tasks right now.`
              : `There are no ${todoStatusLabel} tasks in ${scopeLabel}.`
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
    } else if (
      todos.length === 0 &&
      !isTodoStatusFiltered &&
      !todoTreeError &&
      todoTreeData.folders.length === 0 &&
      !todoTreeData.unfiledTaskCount
    ) {
      content = (
        <EmptyState
          icon={CheckSquare}
          title="No todos yet"
          description="Create a folder, add a todo list inside it, then add your tasks. You can nest subfolders as deeply as you need."
          action={
            <div className="todo-empty-actions">
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openNewFolderDialog([])}
              >
                <FolderPlus size={16} aria-hidden="true" />
                New folder
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => openCreateTodo({ general: true })}
              >
                <Plus size={16} aria-hidden="true" />
                Quick add to General
              </button>
            </div>
          }
        />
      );
    } else if (visibleTodoGroups.length === 0) {
      if (todoSelection.type === 'folder') {
        content = (
          <EmptyState
            icon={FolderOpen}
            title="No tasks in this folder yet"
            description="Create a todo list in this folder, add a subfolder, or add tasks to one of its lists."
            action={
              <div className="todo-empty-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openNewListDialog(todoSelection.path)}
                >
                  <ListPlus size={16} aria-hidden="true" />
                  New list
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => openNewFolderDialog(todoSelection.path)}
                >
                  <FolderPlus size={16} aria-hidden="true" />
                  New subfolder
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setTodoSelection({ type: 'all' })}
                >
                  All tasks
                </button>
              </div>
            }
          />
        );
      } else if (todoSelection.type === 'list') {
        const listName = todoSelection.name ?? '';
        const isUnfiled = !listName;
        content = (
          <EmptyState
            icon={List}
            title={`No tasks in ${getSelectionLabel()}`}
            description={
              isUnfiled
                ? 'Move a task into a named list from the task editor.'
                : 'Add the first task to this independent todo list.'
            }
            action={
              <div className="todo-empty-actions">
                {!isUnfiled && (
                  <button
                    type="button"
                    className="btn btn--primary"
                    onClick={() =>
                      openCreateTodo({
                        folderPath: todoSelection.path,
                        todoList: listName,
                      })
                    }
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add task
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setTodoSelection({ type: 'folder', path: todoSelection.path })}
                >
                  Back to folder
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setTodoSelection({ type: 'all' })}
                >
                  All tasks
                </button>
              </div>
            }
          />
        );
      } else if (todoSelection.type === 'general') {
        content = (
          <EmptyState
            icon={CheckSquare}
            title="No tasks in General"
            description="Unfiled tasks appear here. Choose General (unfiled) in the task editor, or create a folder for structured lists."
            action={
              <div className="todo-empty-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openCreateTodo({ general: true })}
                >
                  <Plus size={16} aria-hidden="true" />
                  Add task
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setTodoSelection({ type: 'all' })}
                >
                  All tasks
                </button>
              </div>
            }
          />
        );
      } else {
        content = (
          <EmptyState
            icon={CheckSquare}
            title="No tasks yet"
            description="Create a folder and a todo list, then add tasks. You can also use New Task to pick a folder or General."
            action={
              <div className="todo-empty-actions">
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => openCreateTodo()}
                >
                  <Plus size={16} aria-hidden="true" />
                  New task
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => openNewFolderDialog([])}
                >
                  <FolderPlus size={16} aria-hidden="true" />
                  New folder
                </button>
              </div>
            }
          />
        );
      }
    } else {
      content = (
        <TodoList
          groups={visibleTodoGroups}
          onToggle={handleToggleTodo}
          onEdit={openEditTodo}
          onDelete={requestDeleteTodo}
          onAddTask={openCreateTodo}
          busyId={busyTodoId}
          showGroupHeader={!(todoSelection.type === 'list' || todoSelection.type === 'general')}
        />
      );
    }

    return (
      <>
        {renderTodoScopeHeader()}
        {content}
      </>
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
            initialFolderPath={todoEditor.initialFolderPath || []}
            initialTodoList={todoEditor.initialTodoList || ''}
            initialGeneral={Boolean(todoEditor.initialGeneral)}
            initialDueDate={todoEditor.initialDueDate || ''}
            folders={todoTreeData.folders}
            todoLists={todoTreeData.lists}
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
            onCreateTodo={(date) => openCreateTodo({ dueDate: date })}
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
                onClick={() => openCreateTodo(getNewTaskDefaults())}
                disabled={isNewTaskDisabled}
                title={
                  isNewTaskDisabled
                    ? 'Create a todo list in this folder first'
                    : 'Add a new task'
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

          <div className="todo-workspace">
            <TodoTree
              tree={todoTree}
              selection={todoSelection}
              onSelect={setTodoSelection}
              onNewFolder={() => openNewFolderDialog([])}
              loading={todoTreeLoading}
              error={todoTreeError}
              onRetry={refreshTodos}
            />
            <div className="todo-content">{renderTodosArea()}</div>
          </div>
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

      {nameDialog && (
        <NameDialog
          kind={nameDialog.type.startsWith('list') ? 'list' : 'folder'}
          title={nameDialog.title}
          description={nameDialog.description}
          label={nameDialog.label}
          initialValue={nameDialog.initialValue}
          placeholder={nameDialog.placeholder}
          confirmLabel={nameDialog.confirmLabel}
          busyLabel={nameDialog.busyLabel}
          isSubmitting={nameDialog.isSubmitting}
          error={nameDialog.error}
          onClearError={() =>
            setNameDialog((previous) =>
              previous && previous.error ? { ...previous, error: '' } : previous
            )
          }
          onCancel={() => {
            if (!nameDialog.isSubmitting) setNameDialog(null);
          }}
          onConfirm={handleNameDialogConfirm}
        />
      )}

      {treeItemToDelete && (
        <ConfirmDialog
          title={
            treeItemToDelete.type === 'folder'
              ? 'Delete this folder?'
              : 'Delete this todo list?'
          }
          description={
            treeItemToDelete.type === 'folder' ? (
              <>
                &ldquo;{treeItemToDelete.label}&rdquo; and all subfolders, todo lists, and{' '}
                {treeItemToDelete.taskCount}{' '}
                {treeItemToDelete.taskCount === 1 ? 'task' : 'tasks'} inside it will be
                permanently removed. Unrelated folders and tasks are not affected. This action
                cannot be undone.
              </>
            ) : (
              <>
                &ldquo;{treeItemToDelete.label}&rdquo; and{' '}
                {treeItemToDelete.taskCount}{' '}
                {treeItemToDelete.taskCount === 1 ? 'task' : 'tasks'} in it will be permanently
                removed. Other todo lists and tasks are not affected. This action cannot be undone.
              </>
            )
          }
          confirmLabel={treeItemToDelete.type === 'folder' ? 'Delete folder' : 'Delete list'}
          deletingLabel="Deleting..."
          isDeleting={isDeletingTreeItem}
          onCancel={() => {
            if (!isDeletingTreeItem) setTreeItemToDelete(null);
          }}
          onConfirm={handleConfirmDeleteTreeItem}
        />
      )}
    </div>
  );
}

export default App;
