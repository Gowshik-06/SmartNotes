import { useEffect, useRef } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';

function ConfirmDialog({
  title = 'Delete this note?',
  description,
  confirmLabel = 'Delete note',
  deletingLabel = 'Deleting...',
  isDeleting = false,
  onCancel,
  onConfirm,
}) {
  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement;
    cancelButtonRef.current?.focus();

    // Return focus to the element that opened the dialog when it closes
    return () => {
      if (previouslyFocused instanceof HTMLElement && document.contains(previouslyFocused)) {
        previouslyFocused.focus();
      }
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!isDeleting) onCancel();
      return;
    }

    if (event.key === 'Tab') {
      // Keep keyboard focus inside the dialog while it is open
      const focusable = dialogRef.current?.querySelectorAll('button:not(:disabled)');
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
    if (event.target === event.currentTarget && !isDeleting) {
      onCancel();
    }
  };

  return (
    <div className="dialog-backdrop" onMouseDown={handleBackdropClick}>
      <div
        className="dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-dialog-title"
        aria-describedby="delete-dialog-description"
        ref={dialogRef}
        onKeyDown={handleKeyDown}
      >
        <span className="dialog__icon" aria-hidden="true">
          <Trash2 size={22} />
        </span>
        <h2 className="dialog__title" id="delete-dialog-title">
          {title}
        </h2>
        <p className="dialog__description" id="delete-dialog-description">
          {description}
        </p>

        <div className="dialog__actions">
          <button
            type="button"
            className="btn btn--secondary"
            ref={cancelButtonRef}
            onClick={onCancel}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn--danger"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <LoaderCircle className="spin" size={17} aria-hidden="true" />
            ) : (
              <Trash2 size={16} aria-hidden="true" />
            )}
            {isDeleting ? deletingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
