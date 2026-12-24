# Phase 6 – Notes + Todos + Calendar Integration & Bug Fixing (Complete)

Date: 2026-12-24

## Scope Amendment

Explicitly approved by the user: **Todo List** and **Calendar** are now part of
Smart Notes, together with optional scheduled dates on notes, beyond the original
`project.md` §4 five-feature notes scope. `project.md` itself is left unchanged;
this note records the approved scope expansion. The implementation still uses
only the approved stack: React + Vite + JavaScript + CSS + Axios + Lucide React,
Node/Express/Mongoose/MongoDB. No TypeScript, Tailwind, Bootstrap, MUI, router,
auth, AI, uploads, rich text, or new UI dependencies were added.

The two original user notes in MongoDB (`Project`, `SmartNotes`) were preserved
throughout and verified unchanged at the end.

## Summary of Work

- **Notes on the calendar:** optional `scheduledDate` (`YYYY-MM-DD`) added to the
  note model, create/update validation, and UI (date picker + clear button);
  cards display a scheduled-date badge; the API supports
  `?startDate=&endDate=` range filtering combined with title search.
- **Calendar view:** monthly grid with previous/next/Today navigation, note and
  task activity dots, legend, and a selected-day agenda. Agenda items open the
  note/task editor, and **New Note / New Task** buttons create items prefilled
  with the selected date. Fetches notes and todos for the visible month range.
- **Todos:** due dates on tasks, topic grouping/filtering, a completion status
  filter (**All / Active / Completed**), and a proper delete confirmation dialog.
- **Cross-view sync:** notes/todos created, edited, toggled, or deleted refresh
  both the list views and the calendar month data.
- **UI consistency:** shared `ConfirmDialog` reused for notes and tasks, notice
  placement unified at the top of each view, consistent view headings and filter
  patterns, mobile responsive fixes, and non-palette blues/greens replaced with
  approved pastel-derived tokens.

## Bugs Fixed

1. **Notes could not be scheduled or filtered by date:** `Note` had no
   `scheduledDate`, the controller ignored `startDate`/`endDate`, and
   `notesApi.getNotes` dropped those params. Added schema/validation/controller
   range filter and client forwarding (including `AbortSignal`).
2. **Calendar never indexed notes correctly:** wiring and safe date-only
   formatting (`YYYY-MM-DD` strings, no UTC shift) now work end to end for both
   notes (`scheduledDate`) and tasks (`dueDate`).
3. **Todo delete had no confirmation:** reused the accessible `ConfirmDialog`
   (cancel/Escape/backdrop, focus trap/return, disabled spinner state) with
   task-specific copy.
4. **No way to create items from the calendar:** added `New Note` / `New Task`
   agenda actions with prefilled date support in `NoteEditor` / `TodoEditor`.
5. **Event object passed as initial date:** toolbar/empty-state `New Note`
   buttons used `onClick={openCreateNote}`, which passed the click event as the
   date; wrapped in arrow handlers so the date field stays empty.
6. **Inconsistent empty states and filters:** added status-filter empty states
   ("No active/completed tasks", "Show all tasks") and kept the status bar
   visible so users can switch back; topic + status filters work together.
7. **Non-palette colors:** replaced `#2563eb`, `#16a34a`, `#dbeafe`, `#dcfce7`,
   etc. in calendar dots, date badges, agenda icons/kinds, and today border with
   `--color-note-*` / `--color-task-*` tokens derived from the approved pastel
   palette.

## Files Created / Modified

| File | Change |
| --- | --- |
| `server/models/Note.js` | **Modified.** Optional validated `scheduledDate` (default `''`). |
| `server/models/Todo.js` | **Modified.** Optional validated `dueDate` and trimmed `topic`. |
| `server/utils/dateUtils.js` | **New.** Shared `isValidDateString`, `validateOptionalDate`, `buildDateRangeFilter`. |
| `server/controllers/noteController.js` | **Modified.** Validates/persists `scheduledDate`; `getNotes` filters by `scheduledDate` range plus search. |
| `server/controllers/todoController.js` | **Modified.** Validates/persists `topic` + `dueDate`; `getTodos` supports `completed`, `topic`, and date range. |
| `client/src/api/notesApi.js` | **Modified.** Forwards `startDate`/`endDate`/`signal`; sends `scheduledDate` on create/update. |
| `client/src/api/todosApi.js` | **Modified.** Forwards `completed`/`topic`/date range params and sends `dueDate`/`topic`. |
| `client/src/utils/dateUtils.js` | **New.** Local date-key formatting helpers (`toDateKey`, `getTodayKey`, `formatDateOnly`). |
| `client/src/components/NoteEditor.jsx` | **Modified.** Optional scheduled date field with clear button and `initialDate` prefill. |
| `client/src/components/NoteCard.jsx` | **Modified.** Scheduled date badge. |
| `client/src/components/TodoEditor.jsx` | **Modified.** Due date field with clear button and `initialDueDate` prefill. |
| `client/src/components/TodoList.jsx` | **Modified.** Due date badge and delete handler wiring. |
| `client/src/components/CalendarView.jsx` | **New.** Month grid, agenda, month-range fetching, create actions, retry/error states. |
| `client/src/components/ConfirmDialog.jsx` | **Modified.** Reusable title/description/label props for notes and tasks. |
| `client/src/components/Header.jsx` | **Modified.** Notes / Todos / Calendar view navigation. |
| `client/src/App.jsx` | **Modified.** Calendar view state, todo status filter, calendar prefilled creation, todo delete confirmation, unified notice placement and refresh sync. |
| `client/src/App.css` | **Modified.** Calendar, todo filters, date fields/badges, responsive rules, reduced-motion entries, palette fixes. |
| `client/src/index.css` | **Modified.** Added note/task pastel-derived color tokens. |
| `PHASE_6_NOTES.md` | **New.** This note. |

## Verification Performed (Actual Results)

| Suite | Result |
| --- | --- |
| `npm run lint --prefix client` (`oxlint`) | **Pass** (no warnings/errors) |
| `npm run build --prefix client` (Vite 8.4.5) | **Pass** (`dist/index.html` 0.89 kB, CSS 23.74 kB, JS 319.79 kB) |
| Phase 6 API suite (`sn-p6-api.mjs`) | **37/37 passed** — note/todo date validation, invalid ranges, inclusive ranges, start/end-only filters, search + range, scheduled date update/clear, todo `completed` + range, CORS allow/reject, final DB cleanup |
| Phase 6 browser E2E (`sn-p6-ui.mjs`, headless Chrome via CDP) | **60/60 passed** — calendar month fetch/navigation, create note + task from selected date, dots + agenda, notes/todos date badges, view-state persistence, status filters + empty states, toggle completion reflected in calendar, todo delete confirmation (cancel/Escape/confirm/spinner), notes editor date create/edit, search unaffected, reload persistence, 320–1440 px overflow checks, 0 console errors/exceptions/failed API calls, final DB clean |
| Phase 5 API regression (`sn-p5-api.mjs`) | **34/34 passed** |
| MongoDB state after cleanup | `notes: 2` (`SmartNotes`, `Project` — unchanged), `todos: 0` |

**Total: 131/131 automated checks passed, 0 failed.** All test scripts and
temporary data were cleaned up; only the two original user notes remain.

## Remaining Limitations

- The calendar is a month grid with a selected-day agenda; week/day views,
  drag-and-drop rescheduling, and time-of-day slots are intentionally out of scope.
- Dates are stored as calendar-day strings (`YYYY-MM-DD`) with no time or
  timezone component, by design.
- Todo topic counts reflect the currently selected completion status because
  filtering is server-side.
- Responsive behavior was verified in headless Chromium across 320–1440 px
  viewports; other browsers and physical mobile devices were not tested.
- Backend response messages for todos still read "Todo created/updated/deleted
  successfully" (existing API contract) while the UI labels the section "Todos"
  and buttons "task".
