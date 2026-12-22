import { Check, Pencil, Trash2 } from 'lucide-react';

function TodoList({ todos, onToggle, onEdit, onDelete, busyId }) {
  return (
    <ul className="todo-list" aria-label="Todo items">
      {todos.map((todo) => {
        const isBusy = busyId === todo._id;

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

            <span className="todo-item__title">{todo.title}</span>

            <div className="todo-item__actions">
              <button
                type="button"
                className="icon-button"
                onClick={() => onEdit(todo)}
                disabled={isBusy}
                aria-label={`Edit todo: ${todo.title}`}
                title="Edit todo"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="icon-button icon-button--danger"
                onClick={() => onDelete(todo)}
                disabled={isBusy}
                aria-label={`Delete todo: ${todo.title}`}
                title="Delete todo"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default TodoList;
