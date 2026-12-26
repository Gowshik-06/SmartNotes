import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  Layers,
  List,
  LoaderCircle,
  RefreshCw,
} from 'lucide-react';
import { pathsEqual } from '../utils/todoTree';

function TodoTree({
  tree,
  selection,
  onSelect,
  onNewFolder,
  loading = false,
  error = '',
  onRetry,
}) {
  const [collapsed, setCollapsed] = useState(() => new Set());

  const toggleFolder = (key) => {
    setCollapsed((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const isAllSelected = selection.type === 'all';
  const isGeneralSelected = selection.type === 'general';

  const renderList = (folderNode, list, depth) => {
    const isSelected =
      selection.type === 'list' &&
      pathsEqual(selection.path, folderNode.path) &&
      (selection.name ?? '') === list.name;

    return (
      <li key={list.key}>
        <button
          type="button"
          className={`todo-tree__row todo-tree__row--list${isSelected ? ' todo-tree__row--active' : ''}`}
          style={{ '--todo-depth': depth }}
          onClick={() =>
            onSelect({
              type: 'list',
              path: folderNode.path,
              name: list.name,
            })
          }
          aria-current={isSelected ? 'true' : undefined}
          title={`${folderNode.path.join(' / ')} / ${list.label}`}
        >
          <span className="todo-tree__icon" aria-hidden="true">
            <List size={15} />
          </span>
          <span className="todo-tree__name">{list.label}</span>
          <span className="todo-tree__count">{list.taskCount}</span>
        </button>
      </li>
    );
  };

  const renderFolder = (folderNode, depth) => {
    const isSelected =
      selection.type === 'folder' && pathsEqual(selection.path, folderNode.path);
    const hasChildren = folderNode.children.length > 0 || folderNode.lists.length > 0;
    const isCollapsed = collapsed.has(folderNode.key);

    return (
      <li key={folderNode.key}>
        <div
          className={`todo-tree__row todo-tree__row--folder${isSelected ? ' todo-tree__row--active' : ''}`}
          style={{ '--todo-depth': depth }}
        >
          {hasChildren ? (
            <button
              type="button"
              className="todo-tree__toggle"
              onClick={() => toggleFolder(folderNode.key)}
              aria-label={`${isCollapsed ? 'Expand' : 'Collapse'} ${folderNode.name}`}
              aria-expanded={!isCollapsed}
            >
              {isCollapsed ? (
                <ChevronRight size={14} aria-hidden="true" />
              ) : (
                <ChevronDown size={14} aria-hidden="true" />
              )}
            </button>
          ) : (
            <span className="todo-tree__toggle todo-tree__toggle--spacer" aria-hidden="true" />
          )}

          <button
            type="button"
            className="todo-tree__label"
            onClick={() => onSelect({ type: 'folder', path: folderNode.path })}
            aria-current={isSelected ? 'true' : undefined}
            title={folderNode.path.join(' / ')}
          >
            <span className="todo-tree__icon" aria-hidden="true">
              {isCollapsed ? <Folder size={16} /> : <FolderOpen size={16} />}
            </span>
            <span className="todo-tree__name">{folderNode.name}</span>
            <span className="todo-tree__count">{folderNode.taskCount}</span>
          </button>
        </div>

        {hasChildren && !isCollapsed && (
          <ul className="todo-tree__children">
            {folderNode.children.map((child) => renderFolder(child, depth + 1))}
            {folderNode.lists.map((list) => renderList(folderNode, list, depth + 1))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <aside className="todo-sidebar" aria-label="Todo folders and lists">
      <div className="todo-sidebar__header">
        <div>
          <p className="todo-sidebar__eyebrow">Workspace</p>
          <h2 className="todo-sidebar__title">Folders</h2>
        </div>
        <button
          type="button"
          className="btn btn--secondary todo-sidebar__new"
          onClick={onNewFolder}
          title="Create a new top-level folder"
        >
          <FolderPlus size={15} aria-hidden="true" />
          New folder
        </button>
      </div>

      {loading ? (
        <div className="todo-sidebar__status" role="status">
          <LoaderCircle className="spin" size={17} aria-hidden="true" />
          <span>Loading folders...</span>
        </div>
      ) : error ? (
        <div className="todo-sidebar__status todo-sidebar__status--error" role="alert">
          <span>{error}</span>
          <button type="button" className="btn btn--secondary todo-sidebar__retry" onClick={onRetry}>
            <RefreshCw size={14} aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : (
        <nav className="todo-tree" aria-label="Folders and todo lists">
          <button
            type="button"
            className={`todo-tree__row todo-tree__row--root${isAllSelected ? ' todo-tree__row--active' : ''}`}
            onClick={() => onSelect({ type: 'all' })}
            aria-current={isAllSelected ? 'true' : undefined}
          >
            <span className="todo-tree__icon" aria-hidden="true">
              <Layers size={16} />
            </span>
            <span className="todo-tree__name">All tasks</span>
            <span className="todo-tree__count">{tree.totalCount}</span>
          </button>

          {tree.folders.length === 0 && !tree.general.exists ? (
            <p className="todo-tree__empty">
              No folders yet. Create a folder, then add nested subfolders and todo lists inside it.
            </p>
          ) : (
            <ul className="todo-tree__list">
              {tree.folders.map((folderNode) => renderFolder(folderNode, 0))}
            </ul>
          )}

          {tree.general.exists && (
            <button
              type="button"
              className={`todo-tree__row todo-tree__row--general${isGeneralSelected ? ' todo-tree__row--active' : ''}`}
              onClick={() => onSelect({ type: 'general' })}
              aria-current={isGeneralSelected ? 'true' : undefined}
              title="Tasks without a folder (legacy tasks)"
            >
              <span className="todo-tree__icon" aria-hidden="true">
                <FileText size={16} />
              </span>
              <span className="todo-tree__name">General</span>
              <span className="todo-tree__count">{tree.general.taskCount}</span>
            </button>
          )}
        </nav>
      )}
    </aside>
  );
}

export default TodoTree;
