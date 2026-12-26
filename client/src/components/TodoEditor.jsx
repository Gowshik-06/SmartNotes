import { useState } from 'react';
import { ArrowLeft, Check, CircleAlert, LoaderCircle, X } from 'lucide-react';
import { getErrorMessage } from '../api/notesApi';
import { getTodoFolderPath, getTodoListName, pathsEqual } from '../utils/todoTree';

const MAX_TITLE_LENGTH = 100;
const GENERAL_VALUE = '__general__';

const mergeFolderPaths = (folders, lists, currentPath) => {
  const map = new Map();

  for (const folder of folders) {
    if (Array.isArray(folder.path) && folder.path.length > 0) {
      map.set(JSON.stringify(folder.path), [...folder.path]);
    }
  }

  for (const list of lists) {
    if (Array.isArray(list.folderPath) && list.folderPath.length > 0) {
      map.set(JSON.stringify(list.folderPath), [...list.folderPath]);
    }
  }

  if (Array.isArray(currentPath) && currentPath.length > 0) {
    map.set(JSON.stringify(currentPath), [...currentPath]);
  }

  return [...map.values()].sort((a, b) => a.join(' / ').localeCompare(b.join(' / ')));
};

const mergeTodoLists = (lists, currentPath, currentList) => {
  const map = new Map();

  for (const list of lists) {
    if (Array.isArray(list.folderPath) && list.folderPath.length > 0 && list.name) {
      map.set(`${JSON.stringify(list.folderPath)}::${list.name}`, {
        folderPath: [...list.folderPath],
        name: list.name,
      });
    }
  }

  if (Array.isArray(currentPath) && currentPath.length > 0 && currentList) {
    map.set(`${JSON.stringify(currentPath)}::${currentList}`, {
      folderPath: [...currentPath],
      name: currentList,
    });
  }

  return [...map.values()];
};

const getListNamesForFolder = (folderPath, lists) =>
  lists
    .filter((list) => pathsEqual(list.folderPath, folderPath))
    .map((list) => list.name)
    .sort((a, b) => a.localeCompare(b));

const validateFields = (title, folderValue, todoList, folderLists) => {
  const errors = {};
  const trimmedTitle = title.trim();

  if (!trimmedTitle) {
    errors.title = 'Title is required';
  } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer`;
  }

  if (!folderValue) {
    errors.folder = 'Select a folder or choose General (unfiled)';
  } else if (folderValue !== GENERAL_VALUE) {
    let folderPath = [];
    try {
      folderPath = JSON.parse(folderValue);
    } catch {
      errors.folder = 'Select a valid folder';
      return errors;
    }

    const listNames = getListNamesForFolder(folderPath, folderLists);
    if (!todoList.trim()) {
      errors.todoList = 'Select a todo list for this folder';
    } else if (!listNames.includes(todoList)) {
      errors.todoList = 'Select a valid todo list';
    }
  }

  return errors;
};

function TodoEditor({
  initialTodo,
  initialFolderPath = [],
  initialTodoList = '',
  initialGeneral = false,
  initialDueDate = '',
  folders = [],
  todoLists = [],
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(initialTodo);
  const editingPath = initialTodo ? getTodoFolderPath(initialTodo) : [];
  const editingList = initialTodo ? getTodoListName(initialTodo) : '';

  const startingPath = isEditing
    ? editingPath
    : (Array.isArray(initialFolderPath) ? initialFolderPath : []);
  const startingList = isEditing ? editingList : (initialTodoList ?? '');
  const startingGeneral = isEditing
    ? startingPath.length === 0
    : Boolean(initialGeneral);

  const mergedFolders = mergeFolderPaths(folders, todoLists, startingPath);
  // Include the requested starting list even if the workspace tree is still refreshing
  const mergedLists = mergeTodoLists(todoLists, startingPath, startingList);

  const initialFolderValue = startingPath.length > 0
    ? JSON.stringify(startingPath)
    : startingGeneral
      ? GENERAL_VALUE
      : '';

  let initialListValue = '';
  if (startingPath.length > 0) {
    const names = getListNamesForFolder(startingPath, mergedLists);
    if (isEditing) {
      initialListValue = startingList;
    } else {
      initialListValue = startingList && names.includes(startingList)
        ? startingList
        : (names[0] ?? '');
    }
  }

  const [title, setTitle] = useState(initialTodo?.title ?? '');
  const [folderValue, setFolderValue] = useState(initialFolderValue);
  const [todoList, setTodoList] = useState(initialListValue);
  const [dueDate, setDueDate] = useState(initialTodo?.dueDate ?? initialDueDate);
  const [completed, setCompleted] = useState(Boolean(initialTodo?.completed));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const selectedFolderPath =
    folderValue && folderValue !== GENERAL_VALUE ? JSON.parse(folderValue) : null;
  const isGeneralSelected = folderValue === GENERAL_VALUE;
  const availableLists = selectedFolderPath
    ? getListNamesForFolder(selectedFolderPath, mergedLists)
    : [];

  const clearFieldError = (field) => {
    if (errors[field]) setErrors((previous) => ({ ...previous, [field]: undefined }));
    if (formError) setFormError('');
  };

  const handleTitleChange = (event) => {
    setTitle(event.target.value);
    clearFieldError('title');
  };

  const handleFolderChange = (event) => {
    const nextValue = event.target.value;
    setFolderValue(nextValue);
    clearFieldError('folder');
    clearFieldError('todoList');

    if (!nextValue || nextValue === GENERAL_VALUE) {
      setTodoList('');
      return;
    }

    const nextPath = JSON.parse(nextValue);
    const names = getListNamesForFolder(nextPath, mergedLists);
    setTodoList((current) => (names.includes(current) ? current : (names[0] ?? '')));
  };

  const handleListChange = (event) => {
    setTodoList(event.target.value);
    clearFieldError('todoList');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = validateFields(title, folderValue, todoList, mergedLists);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const folderPath = folderValue === GENERAL_VALUE ? [] : JSON.parse(folderValue);
    const nextList = folderValue === GENERAL_VALUE ? '' : todoList.trim();

    setIsSaving(true);
    setFormError('');

    try {
      await onSave({
        title: title.trim(),
        completed,
        dueDate,
        folderPath,
        todoList: nextList,
      });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not save the todo. Please try again.'));
      setIsSaving(false);
    }
  };

  return (
    <section className="editor" aria-labelledby="todo-editor-heading">
      <button
        type="button"
        className="editor__back"
        onClick={onCancel}
        disabled={isSaving}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to todos
      </button>

      <div className="editor__header">
        <p className="editor__eyebrow">{isEditing ? 'Edit task' : 'New task'}</p>
        <h1 className="editor__heading" id="todo-editor-heading">
          {isEditing ? 'Update your task' : 'Add a new task'}
        </h1>
        <p className="editor__subtitle">
          {isEditing
            ? 'Edit the task title, folder, todo list, due date, or completion status.'
            : 'Place the task inside a folder and one of its todo lists, then optionally add a due date for the calendar.'}
        </p>
      </div>

      <form className="editor__form" onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="editor__error" role="alert">
            <CircleAlert size={18} aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        <div className="field">
          <div className="field__meta">
            <label className="field__label" htmlFor="todo-title">
              Title
            </label>
            <span className="field__counter" aria-hidden="true">
              {title.length}/{MAX_TITLE_LENGTH}
            </span>
          </div>
          <input
            id="todo-title"
            className={`field__input${errors.title ? ' field__input--invalid' : ''}`}
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="e.g. Complete DBMS assignment"
            maxLength={MAX_TITLE_LENGTH}
            disabled={isSaving}
            aria-invalid={errors.title ? 'true' : 'false'}
            aria-describedby={errors.title ? 'todo-title-error' : undefined}
            autoFocus
          />
          {errors.title && (
            <p className="field__error" id="todo-title-error" role="alert">
              {errors.title}
            </p>
          )}
        </div>

        <div className="todo-editor__hierarchy">
          <div className="field">
            <label className="field__label" htmlFor="todo-folder">
              Folder
            </label>
            <select
              id="todo-folder"
              className={`field__input field__select${errors.folder ? ' field__input--invalid' : ''}`}
              value={folderValue}
              onChange={handleFolderChange}
              disabled={isSaving}
              aria-invalid={errors.folder ? 'true' : 'false'}
              aria-describedby={errors.folder ? 'todo-folder-error' : undefined}
            >
              <option value="" disabled>
                Select a folder
              </option>
              {mergedFolders.map((path) => (
                <option key={JSON.stringify(path)} value={JSON.stringify(path)}>
                  {path.join(' / ')}
                </option>
              ))}
              <option value={GENERAL_VALUE}>General (unfiled tasks)</option>
            </select>
            {errors.folder && (
              <p className="field__error" id="todo-folder-error" role="alert">
                {errors.folder}
              </p>
            )}
          </div>

          <div className="field">
            <label className="field__label" htmlFor="todo-list">
              Todo list
            </label>
            <select
              id="todo-list"
              className={`field__input field__select${errors.todoList ? ' field__input--invalid' : ''}`}
              value={isGeneralSelected || !selectedFolderPath ? '' : todoList}
              onChange={handleListChange}
              disabled={
                isSaving ||
                !selectedFolderPath ||
                availableLists.length === 0
              }
              aria-invalid={errors.todoList ? 'true' : 'false'}
              aria-describedby={
                errors.todoList
                  ? 'todo-list-error'
                  : selectedFolderPath && availableLists.length === 0
                    ? 'todo-list-hint'
                    : undefined
              }
            >
              {isGeneralSelected ? (
                <option value="">No list needed</option>
              ) : !selectedFolderPath ? (
                <option value="">Choose a folder first</option>
              ) : availableLists.length === 0 ? (
                <option value="">No lists in this folder</option>
              ) : (
                <>
                  {!todoList && (
                    <option value="" disabled>
                      Select a todo list
                    </option>
                  )}
                  {availableLists.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </>
              )}
            </select>
            {errors.todoList ? (
              <p className="field__error" id="todo-list-error" role="alert">
                {errors.todoList}
              </p>
            ) : selectedFolderPath && availableLists.length === 0 ? (
              <p className="field__hint" id="todo-list-hint">
                No todo lists in this folder yet. Create one from the folder panel first.
              </p>
            ) : null}
          </div>
        </div>

        <div className="field">
          <label className="field__label" htmlFor="todo-due-date">
            Due date (optional)
          </label>
          <div className="date-field">
            <input
              id="todo-due-date"
              className="field__input date-field__input"
              type="date"
              value={dueDate}
              onChange={(event) => {
                setDueDate(event.target.value);
                if (formError) setFormError('');
              }}
              disabled={isSaving}
            />
            {dueDate && (
              <button
                type="button"
                className="btn btn--secondary date-field__clear"
                onClick={() => setDueDate('')}
                disabled={isSaving}
                aria-label="Clear due date"
              >
                <X size={15} aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>

        <label className="todo-editor__checkbox">
          <input
            type="checkbox"
            checked={completed}
            onChange={(event) => setCompleted(event.target.checked)}
            disabled={isSaving}
          />
          <span>Mark as completed</span>
        </label>

        <div className="editor__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={onCancel}
            disabled={isSaving}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn--primary" disabled={isSaving}>
            {isSaving ? (
              <LoaderCircle className="spin" size={17} aria-hidden="true" />
            ) : (
              <Check size={17} aria-hidden="true" />
            )}
            {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Save task'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default TodoEditor;
