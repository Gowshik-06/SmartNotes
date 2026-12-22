# Phase 5-plus – Minimal Todo-List (Complete)

Date: 2026-12-22

## Summary

Added a minimal Todo-List module alongside Smart Notes using the existing MERN
stack (Node/Express/MongoDB/Mongoose + React/Vite/Axios/Lucide React, no router,
no auth, no new UI libraries). Explicitly approved by user request (note: adds
one `todos` collection and `/api/todos` endpoints beyond the original
`project.md` §4 five-feature scope).

The provided starter snippets had several bugs (listed below); all were fixed
before verification so the implementation matches the repo's existing validation,
error-handling, Axios-instance, and design-token conventions.

## Files Created / Modified

| File | Change |
| --- | --- |
| `server/models/Todo.js` | **New.** Mongoose `Todo` schema (`title` required/trimmed/max 100, `completed` Boolean default `false`, `timestamps: true`, collection `todos`). |
| `server/controllers/todoController.js` | **New.** `getTodos` (optional `?completed=true|false`, validated), `createTodo`, `updateTodo` (`ObjectId` check, field validation, `{ returnDocument: 'after', runValidators: true }`), `deleteTodo`. Delegates unexpected errors to `errorMiddleware` via `next(error)`. |
| `server/routes/todoRoutes.js` | **New.** `GET/POST /` and `PUT/DELETE /:id` mounted at `/api/todos`. |
| `server/server.js` | **Modified (`+2`).** Mounted `app.use('/api/todos', todoRoutes)`. |
| `client/src/api/notesApi.js` | **Modified (`+2/-2`).** Exported shared `api` Axios instance to avoid duplication. |
| `client/src/api/todosApi.js` | **New.** `getTodos`, `createTodo`, `updateTodo`, `deleteTodo` reusing `api`. |
| `client/src/components/TodoList.jsx` | **New.** Accessible todo list with toggle checkbox (`aria-pressed`), Edit, and Delete buttons. |
| `client/src/components/TodoEditor.jsx` | **New.** Create/edit todo form reusing `.editor`/`.field`/`.btn` classes, live `title.length/100` counter, inline validation, completed toggle, and `getErrorMessage` error alert. |
| `client/src/components/Header.jsx` | **Modified.** Added compact **Todos / Notes** toggle button. |
| `client/src/App.jsx` | **Modified.** Added `showTodos` toggle, `todos` state/fetch with `AbortController`, create/edit/toggle/delete handlers with `Notice` feedback and `404` resync, and `EmptyState`/`LoadingState` reuse. Notes functionality unchanged. |
| `client/src/App.css` | **Modified.** Added `.header__toggle` and `.todo-*` styles using existing CSS variables only (plus reduced-motion rule). |
| `PHASE_5_PLUS_NOTES.md` | **New.** This note. |

## Boilerplate Issues Caught and Fixed

1. **Invalid Lucide icon imports:** `Xmark` does not exist in `lucide-react` (replaced with `X`/`ArrowLeft`); `CircleAlert` was used without import; `CheckSquare`/`Plus` were missing in `Header.jsx`.
2. **Broken JSX & undefined identifiers:** Missing Fragment around adjacent JSX in `TodoList.jsx`, undefined `setShowEditor` / `setEditor`, unused `onSave` prop in `TodoEditor.jsx`.
3. **Stale-state validation bug:** `TodoEditor` checked `Object.keys(errors)` right after `setErrors(...)`, allowing empty submits through.
4. **Double `.data` bug:** Snippet called `setTodos(data.data)` after `const { data } = await getTodos()` (which already unwraps Axios response data).
5. **Broken `GET /:id` route & missing backend validation:** Snippet mapped `GET /:id` to `getTodos`, skipped `ObjectId` validation (causing 500s on invalid IDs), skipped `completed` boolean/query validation, bypassed `errorMiddleware`, and omitted `req.body || {}`.
6. **Duplicated Axios setup & inline styles:** Reused shared `api` instance from `notesApi.js` and existing design tokens in `App.css`.

## Verification Performed (Actual Results)

| Suite | Result |
| --- | --- |
| `node --check` on all 4 server files | **Pass** (exit 0) |
| `npm run build` (`client/`) | **Pass** (927 ms, `dist/assets/index-BKMnoGqs.js` 304.17 kB, `index-BkXFxZQ1.css` 14.84 kB) |
| Todos API + UI (`todos-p5p-test.mjs`) | **37 passed, 0 failed** (CRUD, trim, invalid payloads/IDs/filter 400s, 404s, `?completed=true|false`, UI empty/validation/create/toggle/edit/delete/empty-state restore, zero horizontal overflow at 1440/768/390/320 px with 100-char unbroken title, Notes preserved on toggle, 0 console errors/exceptions) |
| Notes API regression (`api-p5-test.mjs`) | **51 passed, 0 failed** |
| Notes UI regression (`ui-p5-test.mjs online`) | **34 passed, 0 failed** |
| MongoDB state after cleanup | `notes: 2` (`SmartNotes`, `Project`), `todos: 0` |
| Backend runtime log | Clean startup lines only, no errors |

**Total: 122/122 checks passed, 0 failed.**

## Remaining Limitations

- `oxlint` could not run on this machine due to the Windows Application Control block on `oxlint.win32-x64-msvc.node` (environment policy, not a code issue).
- Todos delete immediately on click (no confirmation modal), keeping the module minimal.
- No UI filter buttons for `?completed=true|false` (API filter is implemented and tested).
- Non-Chromium browsers and physical mobile devices were not checked.
