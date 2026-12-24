import { CalendarDays, Pencil, Trash2 } from 'lucide-react';
import { formatDateOnly } from '../utils/dateUtils';

const PASTEL_THEMES = ['yellow', 'green', 'purple', 'rose'];

const formatDate = (isoDate) => {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getPreview = (content) => content.replace(/\s+/g, ' ').trim();

function NoteCard({ note, colorIndex = 0, onEdit, onDelete }) {
  const theme = PASTEL_THEMES[colorIndex % PASTEL_THEMES.length];

  return (
    <article className={`note-card note-card--${theme}`}>
      <h2 className="note-card__title" title={note.title}>
        {note.title}
      </h2>
      <p className="note-card__preview">{getPreview(note.content)}</p>

      {note.scheduledDate && (
        <div className="date-badge date-badge--note">
          <CalendarDays size={12} aria-hidden="true" />
          <span>{formatDateOnly(note.scheduledDate)}</span>
        </div>
      )}

      <footer className="note-card__footer">
        <time className="note-card__date" dateTime={note.createdAt}>
          <CalendarDays size={14} aria-hidden="true" />
          {formatDate(note.createdAt)}
        </time>

        <div className="note-card__actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => onEdit(note)}
            aria-label={`Edit note: ${note.title}`}
            title="Edit note"
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-button icon-button--danger"
            onClick={() => onDelete(note)}
            aria-label={`Delete note: ${note.title}`}
            title="Delete note"
          >
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </div>
      </footer>
    </article>
  );
}

export default NoteCard;
