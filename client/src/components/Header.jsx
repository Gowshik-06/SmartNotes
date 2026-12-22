import { CheckSquare, NotebookPen } from 'lucide-react';

function Header({ showTodos = false, onToggleTodos }) {
  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__brand">
          <span className="header__mark" aria-hidden="true">
            <NotebookPen size={20} />
          </span>
          <span className="header__text">
            <span className="header__name">Smart Notes</span>
            <span className="header__tagline">Personal notes, clearly organized</span>
          </span>
        </div>

        {onToggleTodos && (
          <button
            type="button"
            className="btn btn--secondary header__toggle"
            onClick={onToggleTodos}
          >
            {showTodos ? (
              <>
                <NotebookPen size={16} aria-hidden="true" />
                Notes
              </>
            ) : (
              <>
                <CheckSquare size={16} aria-hidden="true" />
                Todos
              </>
            )}
          </button>
        )}
      </div>
    </header>
  );
}

export default Header;
