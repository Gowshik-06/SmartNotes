import { CalendarDays, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { formatDateOnly } from '../utils/dateUtils';

function TodoList({
  groups,
  onToggle,
  onEdit,
  onDelete,
  onAddTask,
  busyId,
  showGroupHeader = true,
}) {
  return (
    <div className="todo-groups">
      {groups.map((group) => (
        <section
          key={group.key}
          className="todo-group"
          aria-label={`${group.label} tasks`}
        >
          {showGroupHeader && (
            <div className="todo-group__header">
              <div className="todo-group__heading">
                {group.pathLabel && (
                  <span className="todo-group__path">{group.pathLabel}</span>
                )}
                <div className="todo-group__title-row">
                  <h2 className="todo-group__title">{group.label}</h2>
                  <span className="todo-group__count">
                    {group.items.length} {group.items.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn--secondary todo-group__add"
                onClick={() =>
                  onAddTask({
                    folderPath: group.folderPath,
                    todoList: group.todoList,
                    general: group.isGeneral,
                  })
                }
                aria-label={`Add task to ${group.label}`}
              >
                <Plus size={15} aria-hidden="true" />
                Add task
              </button>
            </div>
          )}

          <ul className="todo-list" aria-label={`${group.label} list`}>
            {group.items.map((todo) => {
              const isBusy = busyId === todo._id;
              const legacyTopic = typeof todo.topic === 'string' ? todo.topic.trim() : '';

              return (
                <li
                  key={todo._id}
                  className={`todo-item${todo.completed ? ' todo-item--completed' : ''}`}
                >
                  <button
                    type="button"
                    className="todo-item__check"
                    onClick={() => onToggle(todo)}
                    disabled={isBusy}
                    aria-pressed={todo.completed}
                    aria-label={
                      todo.completed
                        ? `Mark incomplete: ${todo.title}`
                        : `Mark complete: ${todo.title}`
                    }
                    title={todo.completed ? 'Mark incomplete' : 'Mark complete'}
                  >
                    {todo.completed && <Check size={14} strokeWidth={2.75} aria-hidden="true" />}
                  </button>

                  <div className="todo-item__content">
                    <span className="todo-item__title">{todo.title}</span>
                    {(todo.dueDate || legacyTopic) && (
                      <span className="todo-item__meta">
                        {todo.dueDate && (
                          <span className="date-badge date-badge--task">
                            <CalendarDays size={12} aria-hidden="true" />
                            {formatDateOnly(todo.dueDate)}
                          </span>
                        )}
                        {legacyTopic && (
                          <span className="todo-topic-badge">Topic: {legacyTopic}</span>
                        )}
                      </span>
                    )}
                  </div>

                  <div className="todo-item__actions">
                    <button
                      type="button"
                      className="icon-button"
                      onClick={() => onEdit(todo)}
                      disabled={isBusy}
                      aria-label={`Edit todo: ${todo.title}`}
                      title="Edit task"
                    >
                      <Pencil size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="icon-button icon-button--danger"
                      onClick={() => onDelete(todo)}
                      disabled={isBusy}
                      aria-label={`Delete todo: ${todo.title}`}
                      title="Delete task"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default TodoList;
