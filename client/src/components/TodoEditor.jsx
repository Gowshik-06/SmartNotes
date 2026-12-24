import { useState } from 'react';
import { ArrowLeft, Check, CircleAlert, LoaderCircle, X } from 'lucide-react';
import { getErrorMessage } from '../api/notesApi';

const MAX_TITLE_LENGTH = 100;
const MAX_TOPIC_LENGTH = 50;

const validateFields = (title, topic) => {
  const errors = {};
  const trimmedTitle = title.trim();
  const trimmedTopic = topic.trim();

  if (!trimmedTitle) {
    errors.title = 'Title is required';
  } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer`;
  }

  if (trimmedTopic.length > MAX_TOPIC_LENGTH) {
    errors.topic = `Topic must be ${MAX_TOPIC_LENGTH} characters or fewer`;
  }

  return errors;
};

function TodoEditor({
  initialTodo,
  initialTopic = '',
  initialDueDate = '',
  existingTopics = [],
  onSave,
  onCancel,
}) {
  const isEditing = Boolean(initialTodo);
  const [title, setTitle] = useState(initialTodo?.title ?? '');
  const [topic, setTopic] = useState(initialTodo ? (initialTodo.topic ?? '') : initialTopic);
  const [dueDate, setDueDate] = useState(initialTodo?.dueDate ?? initialDueDate);
  const [completed, setCompleted] = useState(Boolean(initialTodo?.completed));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleTitleChange = (event) => {
    setTitle(event.target.value);
    if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
    if (formError) setFormError('');
  };

  const handleTopicChange = (event) => {
    setTopic(event.target.value);
    if (errors.topic) setErrors((prev) => ({ ...prev, topic: undefined }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = validateFields(title, topic);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    setFormError('');

    try {
      await onSave({ title: title.trim(), topic: topic.trim(), completed, dueDate });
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
            ? 'Edit the task title, topic, due date, or completion status.'
            : 'Assign a topic to group related tasks, optionally add a due date for the calendar, or leave the topic blank for General.'}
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
            placeholder="e.g. Finish database assignment"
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

        <div className="field">
          <div className="field__meta">
            <label className="field__label" htmlFor="todo-topic">
              Topic (optional)
            </label>
            <span className="field__counter" aria-hidden="true">
              {topic.length}/{MAX_TOPIC_LENGTH}
            </span>
          </div>
          <input
            id="todo-topic"
            className={`field__input${errors.topic ? ' field__input--invalid' : ''}`}
            type="text"
            list="todo-topic-options"
            value={topic}
            onChange={handleTopicChange}
            placeholder="e.g. College Work, Personal, Project Development"
            maxLength={MAX_TOPIC_LENGTH}
            disabled={isSaving}
            aria-invalid={errors.topic ? 'true' : 'false'}
            aria-describedby={errors.topic ? 'todo-topic-error' : undefined}
          />
          {existingTopics.length > 0 && (
            <datalist id="todo-topic-options">
              {existingTopics.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
          )}
          {errors.topic && (
            <p className="field__error" id="todo-topic-error" role="alert">
              {errors.topic}
            </p>
          )}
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
