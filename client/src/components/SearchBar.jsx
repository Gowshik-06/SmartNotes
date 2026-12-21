import { Search, X } from 'lucide-react';

function SearchBar({ value, onChange }) {
  return (
    <div className="search-bar" role="search">
      <Search className="search-bar__icon" size={18} aria-hidden="true" />
      <label className="sr-only" htmlFor="note-search">
        Search notes by title
      </label>
      <input
        id="note-search"
        className="search-bar__input"
        type="search"
        placeholder="Search notes by title..."
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="search-bar__clear"
          aria-label="Clear search"
          title="Clear search"
          onClick={() => onChange('')}
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default SearchBar;
