# Phase 7 - Hierarchical Folders & Todo Lists (Complete)

Date: 2026-12-26

## Scope

Approved by the user: redesign the existing Todo List into a hierarchical
workspace:

`Folder -> Subfolder -> ... -> Todo List -> Tasks`

- Unlimited folder nesting (limited only by Mongo document/practical UI use).
- Multiple independent todo lists inside the same folder; each list owns its tasks.
- Create, rename, and delete folders and todo lists, with recursive folder delete.
- Preserve due dates, calendar integration, legacy flat-topic tasks, and the
  existing `/api/todos` task CRUD/filter contract.
- Use only the approved stack: React + Vite + JavaScript + CSS + Axios + Lucide
  React, Node/Express/Mongoose/MongoDB. No new dependencies, TypeScript, Tailwind,
  router, auth, etc.

The two original user notes (`SmartNotes`, `Project`) and the existing user task
(`Frigga`, topic `sample`, due `2026-12-28`) were preserved throughout. Only
additive collections and fields were introduced.

## Data Model

- `Todo` gained `folderPath: [String]` (default `[]`) and `todoList: String`
  (default `''`), while keeping `topic` and `dueDate`. Legacy tasks with empty
  `folderPath`/`todoList` remain readable and are displayed under **General**.
- `TodoFolder` (`todoFolders`) stores each folder's full `path` array. This keeps
  empty folders and unlimited nesting persistent independently of tasks.
- `TodoList` (`todoLists`) stores `{ folderPath, name }`. This keeps empty and
  independent lists persistent inside a folder.
- Tasks remain the source of membership by matching `folderPath` + `todoList`
  name, so no extra membership collection was needed.
- Folder and list names are validated server-side: required, trimmed, max 50
  chars, no slashes or control characters. Sibling names are unique
  case-insensitively, and canonical casing is reused when creating tasks/lists.

## API Additions

Existing `GET/POST /api/todos` and `PUT/DELETE /api/todos/:id` remain compatible.
`GET /api/todos` additionally supports `folderPath` (slash-separated or JSON array
string, case-insensitive path segments) and `todoList` filters, combinable with
`completed`, `topic`, and due-date range filters.

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/todos/tree` | Folders with recursive task counts, flat lists with counts, and `unfiledTaskCount` |
| `POST` | `/api/todos/folders` | Create a folder path (missing ancestors are created) |
| `PUT` | `/api/todos/folders` | Rename one folder and update only its exact subtree prefix |
| `DELETE` | `/api/todos/folders` | Recursively delete a folder, its subfolders, lists, and tasks |
| `POST` | `/api/todos/lists` | Create an independent list inside a folder |
| `PUT` | `/api/todos/lists` | Rename a list and update only tasks in that list |
| `DELETE` | `/api/todos/lists` | Delete a list and only its tasks |

Errors use the existing centralized error format: `400` validation,
`404` missing target, `409` sibling name conflict.

## Frontend

- **Sidebar tree (`TodoTree.jsx`):** All tasks, General, nested folders, and
  lists with task counts, expand/collapse, folder/list action menus
  (new subfolder, new list, rename, delete), and responsive layout.
- **Workspace (`App.jsx`):** folder/list selection, scope header, grouped task
  display (path labels when viewing All tasks / a parent folder), loading,
  refresh, and error handling.
- **Dialogs (`NameDialog.jsx`, `ConfirmDialog.jsx`):** accessible create/rename
  modal with inline validation and conflict errors; delete confirmations show
  exact task/subtree counts and mention isolation of unrelated items.
- **Task editor (`TodoEditor.jsx`):** folder select and dependent list select,
  prefilled from the selected scope; requires a list for folder tasks and
  supports General/legacy tasks. Creating a task into a newly created list works
  immediately while the tree refresh settles.
- **Task list (`TodoList.jsx`):** grouped hierarchy labels while preserving
  topic badges for legacy tasks, due-date badges, completion toggle, edit, and
  delete confirmation.
- **Calendar (`CalendarView.jsx`):** agenda items show `folder / list` metadata
  when hierarchical, falling back to legacy `topic`; due dates continue to work.
- **CSS (`App.css`):** tree, workspace, dialogs, selects, responsive and
  reduced-motion styles using existing palette tokens.

## Files Created / Modified

| File | Change |
| --- | --- |
| `server/models/Todo.js` | **Modified.** Added validated `folderPath` and `todoList`; kept `topic`/`dueDate`. |
| `server/models/TodoFolder.js` | **New.** Folder path registry collection. |
| `server/models/TodoList.js` | **New.** List registry collection. |
| `server/utils/todoTreeUtils.js` | **New.** Name/path validation, case keys, exact prefix filter helpers. |
| `server/controllers/todoController.js` | **Modified.** Tree/folder/list handlers, placement canonicalization, case-insensitive folder filter, legacy compatibility. |
| `server/routes/todoRoutes.js` | **Modified.** Registered `/tree`, `/folders`, `/lists` before `/:id`. |
| `client/src/api/todosApi.js` | **Modified.** Tree and folder/list API methods. |
| `client/src/utils/todoTree.js` | **New.** Tree building, selection grouping, path helpers. |
| `client/src/components/TodoTree.jsx` | **New.** Hierarchical sidebar tree and actions. |
| `client/src/components/NameDialog.jsx` | **New.** Accessible create/rename modal. |
| `client/src/components/TodoList.jsx` | **Modified.** Grouped hierarchical rendering plus legacy topic badges. |
| `client/src/components/TodoEditor.jsx` | **Modified.** Folder/list selectors and validation. |
| `client/src/components/CalendarView.jsx` | **Modified.** Agenda path metadata with legacy fallback. |
| `client/src/App.jsx` | **Modified.** Hierarchical workspace state, selection, dialogs, and handlers. |
| `client/src/App.css` | **Modified.** Tree/workspace/modal/editor styles and responsive rules. |
| `PHASE_7_NOTES.md` | **New.** This note. |

## Verification Performed (Actual Results)

| Suite | Result |
| --- | --- |
| `node --check` on server files | **Pass** |
| `npm run lint --prefix client` (`oxlint`) | **Pass** (0 warnings/errors) |
| `npm run build --prefix client` (Vite 8.4.5) | **Pass** (`dist/assets/index-h-oVNiL1.css` 29.78 kB, `index-B8T2ZBGz.js` 345.48 kB) |
| Phase 7 API suite (`sn-p7-api.mjs`) | **30/30 passed** - nesting, independent lists, recursive counts, rename/delete isolation, legacy topic, validation, cleanup |
| Phase 7 extra API suite (`sn-p7-api-extra.mjs`) | **44/44 passed** - case-canonical handling, combined filters, prefix-neighbor isolation (`Alpha` vs `Alpha 2`), regex-metacharacter names, validation, moving tasks to/from General, cleanup |
| Phase 7 browser E2E (`sn-p7-ui.mjs`, headless Chrome via CDP) | **87/87 passed** - folder dialog/validation/conflicts, 3-level nesting, independent lists, task creation/move, renames, reload persistence, responsive overflow/dialog/editor, list deletion isolation, status filters, calendar path/due-date metadata, General legacy flow, recursive folder delete, 0 unexpected console errors/exceptions |
| MongoDB state after cleanup | `notes: 2` (`SmartNotes`, `Project` unchanged), `todos: 1` (`Frigga` unchanged), `todoFolders: 0`, `todoLists: 0` |

**Total: 161/161 Phase 7 checks passed, 0 failed.** Test scripts and temporary
data were removed/cleaned; only the original user data remains.

## Design Notes & Limitations

- Empty folders and empty lists persist through the registry collections; task
  counts are derived from tasks matching the folder/list.
- Folder delete is intentionally recursive and confirmed in the UI with the
  number of descendant tasks; list delete removes only that list's tasks.
- Renames use exact path-prefix matching, so similarly named siblings (for
  example `Alpha` and `Alpha 2`) are not affected.
- Dragging tasks between folders, reordering, search inside the todo tree, and
  sharing/collaboration are out of scope.
- Task filtering remains server-side; like Phase 6 topic counts, tree and scope
  task counts reflect the currently selected completion status filter.
