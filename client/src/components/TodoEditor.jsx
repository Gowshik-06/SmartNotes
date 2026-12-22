import { useState } from 'react';
import { ArrowLeft, Check, CircleAlert, LoaderCircle } from 'lucide-react';
import { getErrorMessage } from '../api/notesApi';

const MAX_TITLE_LENGTH = 100;

const validateTitle = (title) => {
  const trimmed = title.trim();
  if (!trimmed) return 'Title is required';
  if (trimmed.length > MAX_TITLE_LENGTH) {
    return `Title must be ${MAX_TITLE_LENGTH} characters or fewer`;
  }
  return '';
};

function TodoEditor({ initialTodo, onSave, onCancel }) {
  const isEditing = Boolean(initialTodo);
  const [title, setTitle] = useState(initialTodo?.title ?? '');
  const [completed, setCompleted] = useState(Boolean(initialTodo?.completed));
  const [titleError, setTitleError] = useState('');
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleTitleChange = (event) => {
    setTitle(event.target.value);
    if (titleError) setTitleError('');
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextError = validateTitle(title);
    setTitleError(nextError);
    if (nextError) return;

    setIsSaving(true);
    setFormError('');

    try {
      await onSave({ title: title.trim(), completed });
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
        <p className="editor__eyebrow">{isEditing ? 'Edit todo' : 'New todo'}</p>
        <h1 className="editor__heading" id="todo-editor-heading">
          {isEditing ? 'Update your todo' : 'Add a new todo'}
        </h1>
        <p className="editor__subtitle">
          {isEditing
            ? 'Edit the title or update its completion status.'
            : 'Write a short task title and save it to your list.'}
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
            className={`field__input${titleError ? ' field__input--invalid' : ''}`}
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="e.g. Call the electrician"
            maxLength={MAX_TITLE_LENGTH}
            disabled={isSaving}
            aria-invalid={titleError ? 'true' : 'false'}
            aria-describedby={titleError ? 'todo-title-error' : undefined}
            autoFocus
          />
          {titleError && (
            <p className="field__error" id="todo-title-error" role="alert">
              {titleError}
            </p>
          )}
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
            {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Save todo'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default TodoEditor;
