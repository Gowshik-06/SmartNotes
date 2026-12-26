import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleAlert,
  FilePlus2,
  NotebookPen,
  Plus,
  RefreshCw,
} from 'lucide-react';
import LoadingState from './LoadingState';
import EmptyState from './EmptyState';
import { getErrorMessage, getNotes, isRequestCanceled } from '../api/notesApi';
import { getTodos } from '../api/todosApi';
import { formatDateOnly, getTodayKey, toDateKey } from '../utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const getMonthRange = (year, month) => {
  const startDate = toDateKey(new Date(year, month, 1));
  const endDate = toDateKey(new Date(year, month + 1, 0));
  return { startDate, endDate };
};

const getMonthDays = (year, month) => {
  const firstDayOffset = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < firstDayOffset; i += 1) {
    cells.push(null);
  }

  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push({
      day,
      key: toDateKey(new Date(year, month, day)),
    });
  }

  return cells;
};

const getPreview = (content) => content.replace(/\s+/g, ' ').trim();

const getTodoLocation = (todo) => {
  const folderPath = Array.isArray(todo.folderPath)
    ? todo.folderPath.filter((segment) => typeof segment === 'string' && segment.trim() !== '')
    : [];
  if (folderPath.length > 0) {
    const listName = typeof todo.todoList === 'string' && todo.todoList.trim()
      ? todo.todoList.trim()
      : 'Unfiled';
    return [...folderPath, listName].join(' / ');
  }

  const topic = typeof todo.topic === 'string' ? todo.topic.trim() : '';
  return topic ? `Topic: ${topic}` : 'General';
};

function CalendarView({
  month,
  selectedDate,
  refreshKey,
  onChangeMonth,
  onSelectDate,
  onOpenNote,
  onOpenTodo,
  onCreateNote,
  onCreateTodo,
}) {
  const [notes, setNotes] = useState([]);
  const [todos, setTodos] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [localRetry, setLocalRetry] = useState(0);

  const todayKey = getTodayKey();
  const { year, month: monthIndex } = month;
  const { startDate, endDate } = getMonthRange(year, monthIndex);
  const monthLabel = new Date(year, monthIndex, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    const loadMonth = async () => {
      setIsLoading(true);
      setLoadError('');

      try {
        const [notesRes, todosRes] = await Promise.all([
          getNotes({ startDate, endDate, signal: controller.signal }),
          getTodos({ startDate, endDate, signal: controller.signal }),
        ]);
        if (!active) return;
        setNotes(notesRes.data);
        setTodos(todosRes.data);
      } catch (error) {
        if (!active || isRequestCanceled(error)) return;
        setLoadError(
          getErrorMessage(error, 'Could not load calendar activities. Please try again.')
        );
      } finally {
        if (active) setIsLoading(false);
      }
    };

    loadMonth();

    return () => {
      active = false;
      controller.abort();
    };
  }, [startDate, endDate, refreshKey, localRetry]);

  // Index scheduled notes and due tasks by YYYY-MM-DD
  const byDate = new Map();
  for (const note of notes) {
    if (!note.scheduledDate) continue;
    if (!byDate.has(note.scheduledDate)) {
      byDate.set(note.scheduledDate, { notes: [], todos: [] });
    }
    byDate.get(note.scheduledDate).notes.push(note);
  }
  for (const todo of todos) {
    if (!todo.dueDate) continue;
    if (!byDate.has(todo.dueDate)) {
      byDate.set(todo.dueDate, { notes: [], todos: [] });
    }
    byDate.get(todo.dueDate).todos.push(todo);
  }

  const cells = getMonthDays(year, monthIndex);
  const selectedActivities = byDate.get(selectedDate) ?? { notes: [], todos: [] };
  const selectedCount = selectedActivities.notes.length + selectedActivities.todos.length;

  const goToMonth = (offset) => {
    const next = new Date(year, monthIndex + offset, 1);
    const nextMonth = { year: next.getFullYear(), month: next.getMonth() };
    onChangeMonth(nextMonth);

    const isCurrentMonth =
      nextMonth.year === new Date().getFullYear() && nextMonth.month === new Date().getMonth();
    onSelectDate(isCurrentMonth ? todayKey : toDateKey(next));
  };

  const goToToday = () => {
    const now = new Date();
    onChangeMonth({ year: now.getFullYear(), month: now.getMonth() });
    onSelectDate(todayKey);
  };

  return (
    <section className="calendar-page" aria-label="Monthly calendar">
      <div className="notes-heading calendar-heading">
        <h1 className="notes-heading__title">Calendar</h1>
        <div className="calendar-legend" aria-label="Calendar legend">
          <span className="calendar-legend__item">
            <span className="calendar-dot calendar-dot--note" aria-hidden="true" />
            Notes
          </span>
          <span className="calendar-legend__item">
            <span className="calendar-dot calendar-dot--task" aria-hidden="true" />
            Tasks
          </span>
        </div>
      </div>

      <div className="calendar-card">
        <div className="calendar-nav">
          <button
            type="button"
            className="icon-button calendar-nav__btn"
            onClick={() => goToMonth(-1)}
            aria-label="Previous month"
            title="Previous month"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>

          <div className="calendar-nav__center">
            <h2 className="calendar-nav__title">{monthLabel}</h2>
            <button
              type="button"
              className="btn btn--secondary calendar-nav__today"
              onClick={goToToday}
            >
              Today
            </button>
          </div>

          <button
            type="button"
            className="icon-button calendar-nav__btn"
            onClick={() => goToMonth(1)}
            aria-label="Next month"
            title="Next month"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="calendar-weekdays" aria-hidden="true">
          {WEEKDAYS.map((day) => (
            <span key={day} className="calendar-weekday">
              {day}
            </span>
          ))}
        </div>

        {isLoading ? (
          <LoadingState message="Loading calendar..." />
        ) : loadError ? (
          <EmptyState
            icon={CircleAlert}
            title="Couldn't load calendar"
            description={loadError}
            action={
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => setLocalRetry((n) => n + 1)}
              >
                <RefreshCw size={16} aria-hidden="true" />
                Try again
              </button>
            }
          />
        ) : (
          <div className="calendar-grid" role="grid" aria-label={monthLabel}>
            {cells.map((cell, idx) => {
              if (!cell) {
                return <div key={`empty-${idx}`} className="calendar-day calendar-day--empty" />;
              }

              const entry = byDate.get(cell.key);
              const hasNotes = Boolean(entry?.notes.length);
              const hasTodos = Boolean(entry?.todos.length);
              const isSelected = cell.key === selectedDate;
              const isToday = cell.key === todayKey;
              const labelParts = [formatDateOnly(cell.key)];
              if (hasNotes) {
                labelParts.push(
                  `${entry.notes.length} ${entry.notes.length === 1 ? 'note' : 'notes'}`
                );
              }
              if (hasTodos) {
                labelParts.push(
                  `${entry.todos.length} ${entry.todos.length === 1 ? 'task' : 'tasks'}`
                );
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  data-date={cell.key}
                  className={`calendar-day${isSelected ? ' calendar-day--selected' : ''}${isToday ? ' calendar-day--today' : ''}`}
                  aria-pressed={isSelected}
                  aria-label={labelParts.join(', ')}
                  onClick={() => onSelectDate(cell.key)}
                >
                  <span className="calendar-day__number">{cell.day}</span>
                  {(hasNotes || hasTodos) && (
                    <span className="calendar-day__dots" aria-hidden="true">
                      {hasNotes && (
                        <span className="calendar-dot calendar-dot--note" />
                      )}
                      {hasTodos && (
                        <span className="calendar-dot calendar-dot--task" />
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {!isLoading && !loadError && (
        <section
          className="calendar-agenda"
          aria-label={`Scheduled activities for ${formatDateOnly(selectedDate)}`}
        >
          <div className="calendar-agenda__header">
            <h2 className="calendar-agenda__title">
              <CalendarDays size={18} aria-hidden="true" />
              {formatDateOnly(selectedDate)}
            </h2>
            <div className="calendar-agenda__meta">
              <span className="notes-heading__count" aria-live="polite">
                {selectedCount} {selectedCount === 1 ? 'item' : 'items'}
              </span>
              <div className="calendar-agenda__actions">
                <button
                  type="button"
                  className="btn btn--primary calendar-agenda__action"
                  onClick={() => onCreateNote(selectedDate)}
                  aria-label={`Add note on ${formatDateOnly(selectedDate)}`}
                >
                  <FilePlus2 size={15} aria-hidden="true" />
                  New Note
                </button>
                <button
                  type="button"
                  className="btn btn--secondary calendar-agenda__action"
                  onClick={() => onCreateTodo(selectedDate)}
                  aria-label={`Add task on ${formatDateOnly(selectedDate)}`}
                >
                  <Plus size={15} aria-hidden="true" />
                  New Task
                </button>
              </div>
            </div>
          </div>

          {selectedCount === 0 ? (
            <p className="calendar-agenda__empty">
              No notes or tasks scheduled for this date. Use the buttons above to add one.
            </p>
          ) : (
            <ul className="calendar-agenda__list">
              {selectedActivities.notes.map((note) => (
                <li key={`note-${note._id}`}>
                  <button
                    type="button"
                    className="agenda-item agenda-item--note"
                    onClick={() => onOpenNote(note)}
                  >
                    <span className="agenda-item__icon agenda-item__icon--note" aria-hidden="true">
                      <NotebookPen size={16} />
                    </span>
                    <span className="agenda-item__body">
                      <span className="agenda-item__title">{note.title}</span>
                      <span className="agenda-item__meta">{getPreview(note.content)}</span>
                    </span>
                    <span className="agenda-item__kind agenda-item__kind--note">Note</span>
                  </button>
                </li>
              ))}

              {selectedActivities.todos.map((todo) => (
                <li key={`todo-${todo._id}`}>
                  <button
                    type="button"
                    className={`agenda-item agenda-item--task${todo.completed ? ' agenda-item--completed' : ''}`}
                    onClick={() => onOpenTodo(todo)}
                  >
                    <span className="agenda-item__icon agenda-item__icon--task" aria-hidden="true">
                      {todo.completed ? <CheckCircle2 size={16} /> : <Circle size={16} />}
                    </span>
                    <span className="agenda-item__body">
                      <span className="agenda-item__title">{todo.title}</span>
                      <span className="agenda-item__meta">
                        {getTodoLocation(todo)}
                        {todo.completed ? ' · Completed' : ''}
                      </span>
                    </span>
                    <span className="agenda-item__kind agenda-item__kind--task">Task</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </section>
  );
}

export default CalendarView;
