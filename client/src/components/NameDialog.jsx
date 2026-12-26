import { useEffect, useRef, useState } from 'react';
import { Check, CircleAlert, FolderPlus, List, LoaderCircle } from 'lucide-react';

const MAX_NAME_LENGTH = 50;

const hasInvalidNameCharacter = (value) =>
  [...value].some((character) => {
    const code = character.charCodeAt(0);
    return character === '/' || character === '\\' || code <= 31 || code === 127;
  });

function NameDialog({
  kind = 'folder',
  title,
  description,
  label = 'Name',
  initialValue = '',
  placeholder = '',
  confirmLabel = 'Save',
  busyLabel = 'Saving...',
  isSubmitting = false,
  error = '',
  onClearError,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const [value, setValue] = useState(initialValue);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    inputRef.current?.focus();
    inputRef.current?.select();

    return () => {
      if (previouslyFocused instanceof HTMLElement && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, []);

  const handleChange = (event) => {
    setValue(event.target.value);
    if (localError) setLocalError('');
    if (error && onClearError) onClearError();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!isSubmitting) onCancel();
      return;
    }

    if (event.key === 'Tab') {
      const focusable = dialogRef.current?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled)'
      );
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };

  const handleBackdropClick = (event) => {
    if (event.target === event.currentTarget && !isSubmitting) {
      onCancel();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (isSubmitting) return;

    const trimmed = value.trim();
    if (!trimmed) {
      setLocalError(`${label} is required`);
      return;
    }
    if (trimmed.length > MAX_NAME_LENGTH) {
      setLocalError(`${label} must be ${MAX_NAME_LENGTH} characters or fewer`);
      return;
    }
    if (hasInvalidNameCharacter(trimmed)) {
      setLocalError(`${label} cannot contain slashes or control characters`);
      return;
    }

    setLocalError('');
    onConfirm(trimmed);
  };

  const shownError = localError || error;
  const Icon = kind === 'list' ? List : FolderPlus;

  return (
    <div className="dialog-backdrop" onMouseDown={handleBackdropClick}>
      <div
        className="dialog name-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="name-dialog-title"
        aria-describedby="name-dialog-description"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <span className="dialog__icon dialog__icon--neutral" aria-hidden="true">
          <Icon size={22} />
        </span>
        <h2 className="dialog__title" id="name-dialog-title">
          {title}
        </h2>
        <p className="dialog__description" id="name-dialog-description">
          {description}
        </p>

        <form className="name-dialog__form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label className="field__label" htmlFor="name-dialog-input">
              {label}
            </label>
            <input
              id="name-dialog-input"
              ref={inputRef}
              className={`field__input${shownError ? ' field__input--invalid' : ''}`}
              type="text"
              value={value}
              onChange={handleChange}
              placeholder={placeholder}
              maxLength={MAX_NAME_LENGTH}
              disabled={isSubmitting}
              aria-invalid={shownError ? 'true' : 'false'}
              aria-describedby={shownError ? 'name-dialog-error' : undefined}
              autoComplete="off"
            />
            {shownError && (
              <p className="field__error" id="name-dialog-error" role="alert">
                <CircleAlert size={14} aria-hidden="true" />
                {shownError}
              </p>
            )}
          </div>

          <div className="dialog__actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
              {isSubmitting ? (
                <LoaderCircle className="spin" size={17} aria-hidden="true" />
              ) : (
                <Check size={17} aria-hidden="true" />
              )}
              {isSubmitting ? busyLabel : confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default NameDialog;
