import { useState } from 'react';
import { ArrowLeft, Check, CircleAlert, LoaderCircle, X } from 'lucide-react';
import { getErrorMessage } from '../api/notesApi';

const MAX_TITLE_LENGTH = 100;
const MAX_CONTENT_LENGTH = 10000;

const validateFields = (title, content) => {
  const errors = {};
  const trimmedTitle = title.trim();
  const trimmedContent = content.trim();

  if (!trimmedTitle) {
    errors.title = 'Title is required';
  } else if (trimmedTitle.length > MAX_TITLE_LENGTH) {
    errors.title = `Title must be ${MAX_TITLE_LENGTH} characters or fewer`;
  }

  if (!trimmedContent) {
    errors.content = 'Content is required';
  } else if (trimmedContent.length > MAX_CONTENT_LENGTH) {
    errors.content = `Content must be ${MAX_CONTENT_LENGTH} characters or fewer`;
  }

  return errors;
};

function NoteEditor({ initialNote, initialDate = '', onSave, onCancel }) {
  const isEditing = Boolean(initialNote);
  const [title, setTitle] = useState(initialNote?.title ?? '');
  const [content, setContent] = useState(initialNote?.content ?? '');
  const [scheduledDate, setScheduledDate] = useState(
    initialNote?.scheduledDate ?? initialDate
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleTitleChange = (event) => {
    setTitle(event.target.value);
    if (errors.title) setErrors((previous) => ({ ...previous, title: undefined }));
    if (formError) setFormError('');
  };

  const handleContentChange = (event) => {
    setContent(event.target.value);
    if (errors.content) setErrors((previous) => ({ ...previous, content: undefined }));
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const nextErrors = validateFields(title, content);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setIsSaving(true);
    setFormError('');

    try {
      await onSave({ title: title.trim(), content: content.trim(), scheduledDate });
      // On success the parent closes the editor and returns to the dashboard
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not save the note. Please try again.'));
      setIsSaving(false);
    }
  };

  return (
    <section className="editor" aria-labelledby="editor-heading">
      <button
        type="button"
        className="editor__back"
        onClick={onCancel}
        disabled={isSaving}
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to notes
      </button>

      <div className="editor__header">
        <p className="editor__eyebrow">{isEditing ? 'Edit note' : 'New note'}</p>
        <h1 className="editor__heading" id="editor-heading">
          {isEditing ? 'Refine your note' : 'Capture a new note'}
        </h1>
        <p className="editor__subtitle">
          {isEditing
            ? 'Update the title, content, or scheduled date, then save your changes.'
            : 'Give it a clear title, write what is on your mind, and optionally schedule it on the calendar.'}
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
            <label className="field__label" htmlFor="note-title">
              Title
            </label>
            <span className="field__counter" aria-hidden="true">
              {title.length}/{MAX_TITLE_LENGTH}
            </span>
          </div>
          <input
            id="note-title"
            className={`field__input${errors.title ? ' field__input--invalid' : ''}`}
            type="text"
            value={title}
            onChange={handleTitleChange}
            placeholder="e.g. Ideas for the weekend"
            maxLength={MAX_TITLE_LENGTH}
            disabled={isSaving}
            aria-invalid={errors.title ? 'true' : 'false'}
            aria-describedby={errors.title ? 'note-title-error' : undefined}
            autoFocus
          />
          {errors.title && (
            <p className="field__error" id="note-title-error" role="alert">
              {errors.title}
            </p>
          )}
        </div>

        <div className="field">
          <div className="field__meta">
            <label className="field__label" htmlFor="note-content">
              Content
            </label>
            <span className="field__counter" aria-hidden="true">
              {content.length}/{MAX_CONTENT_LENGTH}
            </span>
          </div>
          <textarea
            id="note-content"
            className={`field__textarea${errors.content ? ' field__input--invalid' : ''}`}
            value={content}
            onChange={handleContentChange}
            placeholder="Start writing..."
            rows={14}
            maxLength={MAX_CONTENT_LENGTH}
            disabled={isSaving}
            aria-invalid={errors.content ? 'true' : 'false'}
            aria-describedby={errors.content ? 'note-content-error' : undefined}
          />
          {errors.content && (
            <p className="field__error" id="note-content-error" role="alert">
              {errors.content}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="note-scheduled-date">
            Scheduled date (optional)
          </label>
          <div className="date-field">
            <input
              id="note-scheduled-date"
              className="field__input date-field__input"
              type="date"
              value={scheduledDate}
              onChange={(event) => {
                setScheduledDate(event.target.value);
                if (formError) setFormError('');
              }}
              disabled={isSaving}
            />
            {scheduledDate && (
              <button
                type="button"
                className="btn btn--secondary date-field__clear"
                onClick={() => setScheduledDate('')}
                disabled={isSaving}
                aria-label="Clear scheduled date"
              >
                <X size={15} aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        </div>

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
            {isSaving ? 'Saving...' : isEditing ? 'Save changes' : 'Save note'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default NoteEditor;
