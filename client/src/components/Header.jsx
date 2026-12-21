import { NotebookPen } from 'lucide-react';

function Header() {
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
      </div>
    </header>
  );
}

export default Header;
