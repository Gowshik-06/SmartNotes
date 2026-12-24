import { CalendarDays, CheckSquare, NotebookPen } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'notes', label: 'Notes', icon: NotebookPen },
  { id: 'todos', label: 'Todos', icon: CheckSquare },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
];

function Header({ activeView = 'notes', onChangeView }) {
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

        {onChangeView && (
          <nav className="header__nav" aria-label="Application views">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeView === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`header__tab${isActive ? ' header__tab--active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => onChangeView(id)}
                >
                  <Icon size={15} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}

export default Header;
