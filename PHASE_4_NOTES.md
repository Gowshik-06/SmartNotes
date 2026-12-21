# Phase 4 – React Frontend (Complete)

Date: 2026-12-21

## Summary

Phase 4 implements the complete Smart Notes user interface as specified in
`frontend.md`: a Dashboard (branding, title search, New Note button, responsive
pastel notes grid with Edit/Delete actions), a dedicated Note Editor view for
creating and editing notes, a delete confirmation dialog, loading/empty/error
states, form validation and friendly success/error feedback.

The UI is built only with React + Vite + JavaScript + plain CSS + Axios +
Lucide React (no TypeScript, Tailwind, Bootstrap, MUI or other UI libraries).
Every operation calls the real Express/MongoDB backend through one Axios
service module — there is no mock data. All five core features were exercised
in a real browser against the running backend and Docker MongoDB, and every UI
state was verified. Test data was removed afterwards (database back to
0 documents).

## Files Created / Modified

| File | Change |
| --- | --- |
| `client/src/api/notesApi.js` | **New.** Single Axios service module: `getNotes({ search, signal })`, `createNote`, `updateNote`, `deleteNote`, `isRequestCanceled`, `getErrorMessage`. Base URL from `VITE_API_URL` (default `http://localhost:5000/api`), 10 s timeout, friendly network/timeout/server messages. |
| `client/src/components/Header.jsx` | **New.** Smart Notes brand mark (Lucide `NotebookPen`), name and tagline. |
| `client/src/components/SearchBar.jsx` | **New.** Accessible search input with icon, hidden label, custom clear (X) button shown only when there is text; hides the inconsistent native `type="search"` cancel control. |
| `client/src/components/NotesGrid.jsx` | **New.** Responsive CSS Grid of note cards. |
| `client/src/components/NoteCard.jsx` | **New.** Pastel card (yellow → green → purple → rose rotation) with title, whitespace-collapsed content preview, formatted creation date (`<time>`), and accessible Edit/Delete icon buttons (`aria-label` includes the note title). |
| `client/src/components/NoteEditor.jsx` | **New.** Dedicated editor view with back link, title input, content textarea, live character counters, inline client validation (mirrors server rules), inline server error alert, disabled controls while saving, Save + Cancel. |
| `client/src/components/ConfirmDialog.jsx` | **New.** Accessible delete confirmation (`role="alertdialog"`, `aria-modal`, labelled/described). Focus starts on Cancel, Tab is trapped, Escape / backdrop / Cancel close it (unless deleting), focus returns to the trigger on close, buttons disabled while deleting. |
| `client/src/components/EmptyState.jsx` | **New.** Reusable empty/error state (icon, title, description, optional action). |
| `client/src/components/LoadingState.jsx` | **New.** Spinner + "Loading notes..." with `role="status"`. |
| `client/src/components/Notice.jsx` | **New.** Success (`role="status"`) and error (`role="alert"`) banner with dismiss button. |
| `client/src/App.jsx` | **Replaced placeholder.** Page-level state and logic only: initial fetch, debounced title search with abort of stale requests, create/edit/delete handlers, delete confirmation state, notice state, view switching (dashboard ↔ editor), conditional rendering of loading/error/empty/search-empty states. |
| `client/src/index.css` | **Modified.** Design tokens (palette, typography, radii, shadows, transition, focus ring), reset, base typography, visually-hidden helper. |
| `client/src/App.css` | **Replaced placeholder.** Organized component styles (layout, header, buttons, search, toolbar, notice, heading, grid, card, empty/loading states, editor, dialog, animations, responsive breakpoints, reduced-motion). |
| `client/.env.example` | **New.** Documents `VITE_API_URL=http://localhost:5000/api`. |
| `client/.env` | **New (local only, git-ignored).** Same value for local development. |
| `PHASE_4_NOTES.md` | **New.** This note. |

No backend files were changed in this phase.

## Frontend Architecture

- **Screens (only the two required):**
  - `/` → **Dashboard** (`App` dashboard branch).
  - In-app **Note Editor** view (`App` editor branch, `NoteEditor`) for both
    create (`initialNote = null`) and edit (`initialNote = note`). A dedicated
    view was chosen over a modal as the simplest reliable option, as
    `frontend.md` §5 allows.
- **Component tree:**
  `App` → `Header`, `SearchBar`, `NotesGrid` → `NoteCard`, `NoteEditor`,
  `EmptyState`, `LoadingState`, `Notice`, `ConfirmDialog`.
- **Separation of concerns:** `App.jsx` owns data fetching and page state;
  components are presentational and receive props/callbacks. All HTTP lives in
  `api/notesApi.js`.
- **Search:** input is debounced 300 ms; the trimmed keyword is sent as
  `GET /api/notes?search=...`; an `AbortController` cancels superseded requests
  and canceled requests are ignored. Blank/whitespace input requests all notes.
- **Create / Edit:** `NoteEditor` trims and validates title (required, ≤ 100)
  and content (required, ≤ 10000) before calling `onSave`; save errors are
  re-thrown to the editor and shown inline; success closes the editor, shows
  the server message and refreshes the list. `PUT` sends both fields as the
  backend requires.
- **Delete:** card action opens `ConfirmDialog`; confirming calls
  `DELETE /api/notes/:id`; success closes the dialog, shows the notice and
  refreshes the list; failure keeps the note and shows an error notice.
- **Feedback:** success notices auto-dismiss after 4 s (timer cleaned up);
  error notices stay until dismissed. Only one banner is shown at a time to
  avoid notification clutter.

## Design Implementation

- **Palette:** `#F7F6F2` background, `#FFFFFF` surfaces, `#25251F` text,
  `#292A25` primary buttons, `#E8E6DF` borders, pastel cards `#F7E9C9` /
  `#E5EDE2` / `#E9E4F2` / `#F3E4E1`. Feedback tones are derived from the soft
  green/rose pastels (`#2C5237` on `#E5EDE2`; `#8A3A30` on `#F3E4E1`).
- **Contrast:** body-safe muted tone `#67675F` is used for previews, dates,
  descriptions and counters — measured **4.57–5.70:1** on all card/page
  surfaces (AA). The palette's `#77776F` (4.17:1 on the page background,
  3.62–3.77:1 on pastels) is used only for decorative icons and placeholders,
  where it is not subject to the normal-text threshold. Primary text is
  ≥ 12.36:1; error/success text is ≥ 6.17:1.
- **Typography:** Inter (Google Fonts in `index.html`), weights 400–700,
  restrained heading sizes (22–28 px), clear hierarchy.
- **Visuals:** rounded corners (8–20 px), two-level subtle shadows, minimal
  Lucide icons, 2 px card lift on hover, 150 ms transitions, `prefers-reduced-motion`
  fallbacks, visible `:focus-visible` rings.
- **Responsive:** page max-width 1160 px; grid `repeat(auto-fill, minmax(260px, 1fr))`;
  toolbar stacks and New Note becomes full-width at ≤ 600 px; editor/dialog
  buttons stack full-width at ≤ 600 px; editor reflows and textarea shrinks at
  ≤ 768 px.

## Verification Performed (Actual Results)

Setup: Docker MongoDB (`smart-notes-mongo`), Express backend
(`node server.js` → `MongoDB connected: 127.0.0.1:27017/smart_notes`,
`Smart Notes server running on http://localhost:5000`) and Vite dev server
(`http://localhost:5173`). The app was driven in the real OpenCode Chromium
browser against the live API and database; responsive checks were additionally
run in headless Chrome over CDP; the database was inspected with `mongosh`.

### 1. Static checks

| Check | Result |
| --- | --- |
| `npm run lint` (oxlint) | **Pass** — exit 0, no findings |
| `npm run build` (Vite production) | **Pass** — exit 0; `dist/index.html` 0.89 kB, CSS 13.16 kB (gzip 3.05 kB), JS 296.74 kB (gzip 95.90 kB) |

### 2. Functional end-to-end (real browser + real backend + real MongoDB)

| Area | Checks performed | Result |
| --- | --- | --- |
| Initial load & empty state | Dashboard renders branding, search with icon, New Note, "All notes", "0 notes", "No notes yet" state with CTA; 0 console errors | **Pass** |
| Create note — validation | Submitting empty form shows "Title is required" and "Content is required" (`role="alert"`, `aria-invalid="true"`), nothing sent | **Pass** |
| Create note — save | Four notes created through the UI ("Project Plan", "Grocery List", "Book Ideas", "Weekend Reflections"); each showed "Note created successfully", the new card with title/preview/date, and updated count; pastel rotation yellow/green/purple/rose confirmed visually | **Pass** |
| Edit note | Opening Edit prefilled title/content, counters (`10/100`, `99/10000`), heading "Refine your note", title autofocused; saving updated the card title/preview and showed "Note updated successfully" | **Pass** |
| Editor Cancel / Back | Cancel and Back return to the dashboard without saving and without a notice | **Pass** |
| Delete — dialog safety | `role="alertdialog"`, `aria-modal="true"`, descriptive title/body; focus starts on Cancel; Escape closes; focus returns to the trigger (`Delete note: Grocery List`); Cancel keeps the note (4 cards remain) | **Pass** |
| Delete — confirm | Confirming removed "Grocery List", showed "Note deleted successfully", count changed to "3 notes" | **Pass** |
| Search | "book" → 1 note ("Book Ideas — Revised"); "BOOK" → same (case-insensitive); "week" → "Weekend Reflections" (partial); "plan" → "Project Plan"; content-only "lighthouse" → 0 notes (title-only, matching backend contract); "zzzz" → "No matching notes" + note text + Clear search; Clear search button and search-bar X restore all notes; whitespace-only "   " → all notes; heading switches between "Search results" and "All notes"; counts accurate; Enter in search does not reload the page | **Pass** |
| Notice feedback | Success notice visible at 2 s, auto-dismissed by 4.4 s; close (X) button dismisses immediately; error notices persist until dismissed | **Pass** |
| Loading state | With a test-only 1.5 s XHR delay (injected in the page and restored afterwards): `.loading-state` with spinner, "Loading notes...", `role="status"` shown; count hidden while loading; results replace it | **Pass** |
| Saving state | Same test-only delay: while POST in flight, Save button shows spinner + "Saving...", and Save, Cancel, Back, title and content are all disabled; after completion the editor closes with success notice and new card | **Pass** |
| Deleting state | Same test-only delay: while DELETE in flight, dialog stays open with both buttons disabled and button text "Deleting..."; after completion dialog closes, card removed, success notice shown | **Pass** |

### 3. Failure paths (real backend stopped, port 5000 closed)

| Scenario | Observed behavior | Result |
| --- | --- | --- |
| Delete while offline | Opened the delete dialog for "Project Plan" while online, stopped backend, confirmed: dialog closed, error notice (`role="alert"`, `.notice--error`) showed "Unable to reach the server. Please make sure the backend is running and try again."; "Project Plan" stayed in the list, count still "3 notes" | **Pass** |
| Load / search while offline | Searching "week" showed loading, then error state "Couldn't load notes" with the same friendly message and a "Try again" button; count hidden | **Pass** |
| Save while offline | New Note save showed inline editor alert (`role="alert"`) with the same message; Save/Cancel/inputs re-enabled, entered title/content preserved; editing the title cleared the stale error | **Pass** |
| Recovery | Restarted backend (startup logs clean, port 5000 open) → "Try again" reloaded the active search ("week" → "Weekend Reflections"); clearing search showed all 3 notes intact; 0 new console errors | **Pass** |

**Console during the whole browser session:** exactly 3 entries, all
`Failed to load resource: net::ERR_CONNECTION_REFUSED`, produced only by the
three deliberately failed requests while the backend was stopped. Normal
operation produced **0** console errors/warnings.

### 4. Database verification (`mongosh`)

- After UI create/edit/delete operations: `COUNT: 3` — "Weekend Reflections",
  "Book Ideas — Revised" (content includes the revised outline text, proving
  the UI edit reached MongoDB), "Project Plan". UI-deleted "Grocery List" and
  "Loading Test Note" were absent.
- After deleting the 3 test notes via the API and reloading the app: DB
  `COUNT: 0`; the dashboard showed the empty state ("No notes yet", 0 cards,
  "0 notes") and 0 console errors after reload.

### 5. Responsive & overflow (headless Chrome via CDP, live page + live API)

| Viewport | Grid columns | `scrollWidth > clientWidth` | Interactive elements outside viewport |
| --- | --- | --- | --- |
| 1440 × 900 | 4 | No (1440 = 1440) | 0 |
| 1280 × 800 | 4 | No | 0 |
| 1024 × 768 | 3 | No | 0 |
| 768 × 1024 | 2 | No | 0 |
| 600 × 900 | 1 | No | 0 |
| 414 × 896 | 1 | No | 0 |
| 390 × 844 | 1 | No | 0 |
| 360 × 780 | 1 | No | 0 |
| 320 × 720 | 1 | No | 0 |

- **Toolbar:** single row at ≥ 601 px; stacked (full-width search, then
  full-width New Note) at ≤ 600 px.
- **Mobile editor (390 px):** no overflow; inputs 316 px wide inside the form
  (x = 37–353); Save/Cancel stacked full-width (316 × 44, Save on top);
  `#note-title` autofocused; submitting empty shows both validation errors
  with no overflow.
- **Mobile delete dialog (390 px):** fits viewport (x = 20–370, width 350);
  buttons stacked full-width (306 × 44); focus on Cancel; no overflow.
- **Long-text stress note** (100-character single-word title + long unbroken
  URL in content, created via the real API and deleted afterwards): no page or
  card overflow at 1440, 768, 390 or 320 px; title/preview wrap and clamp
  inside the card.
- **Headless Chrome logs:** 0 console errors, 0 log errors, 0 exceptions.
- **Visual inspection:** screenshots reviewed for desktop dashboard (1440),
  mobile dashboard (390), mobile editor validation errors (390), and the
  320 px long-text stress case, plus in-app screenshots of the create/edit
  editor, delete dialog, loading state, load/delete/save error states and the
  empty state. Layout, spacing, pastel colors and typography match the design
  direction.

### 6. Lighthouse (in-app browser, dashboard)

| Category | Score | Notes |
| --- | --- | --- |
| Accessibility | **100** | No failures |
| Best Practices | **100** | No failures |
| SEO | 80 | Only failure: "robots.txt is not valid" — the Vite dev server returns `index.html` for `/robots.txt`. This is a dev-server artifact, not an application bug; no `robots.txt` was added (outside scope). |

### Result

**26 test groups executed, all passed; 0 failed checks.** No functional UI bug
remained in the final code after verification.

## Issues Found and Fixed

Browser verification did not uncover any remaining functional bugs. The
following UI/UX issues were caught and handled during implementation (smallest
necessary change each):

1. **Secondary text contrast on pastel cards** – the palette's `#77776F` is
   only 3.62–3.77:1 on the pastel card colors, below AA for small body text.
   **Fix:** introduced `--color-text-muted: #67675F` (4.57–5.70:1 on all
   surfaces) for previews, dates, descriptions and counters; `#77776F` is kept
   only for decorative icons and placeholders. Confirmed by computed contrast
   ratios and Lighthouse Accessibility 100.
2. **Inconsistent native search clear control** – `type="search"` renders a
   browser-specific cancel button. **Fix:** suppressed the WebKit cancel
   decoration in CSS and added an accessible custom Clear button rendered only
   when the input has text. Verified the X clears input and restores all notes.
3. **Search race conditions (preventive)** – rapid typing could let an older
   response overwrite newer results. **Fix:** 300 ms debounce +
   `AbortController` per request + `active` flag; canceled requests are ignored
   by `isRequestCanceled`. Verified across multiple consecutive searches with
   no errors.
4. **Long unbroken strings could overflow cards** – a 100-character word or
   long URL would otherwise widen cards on small screens. **Fix:**
   `min-width: 0` on grid/card, `overflow-wrap: anywhere` on titles, previews,
   descriptions and notices. Verified with a real API-created stress note at
   320–1440 px (no overflow).
5. **Delete dialog keyboard/focus handling** – without explicit management,
   keyboard users could tab behind the dialog or lose focus on close.
   **Fix:** focus moves to Cancel on open, Tab cycles inside the dialog,
   Escape/backdrop/Cancel close it (ignored while deleting), and focus returns
   to the triggering button on close. Verified in the browser.
6. **Notice lifetime** – persistent error banners or vanishing success banners
   would hurt feedback clarity. **Fix:** success notices auto-dismiss after
   4 s with timer cleanup; error notices remain until dismissed. Verified.

**Test-harness note (not an application issue):** one `browser.snapshot` call
timed out during automation; direct DOM evaluation confirmed the tab was
healthy, and the remaining checks ran normally. No app change was needed and
no test failure was hidden.

## Remaining Limitations

- **No URL routing:** dashboard ↔ editor is component state, so refreshing
  returns to the dashboard and the browser Back button does not close the
  editor. This matches the two-screen scope in `frontend.md`; deep links can be
  added later if desired.
- **Card colors shift with the list:** pastel colors are assigned by current
  position, so filtering or deleting can recolor remaining cards (decorative
  only; content and data are unaffected).
- **Browser coverage:** responsive/layout checks were performed in Chromium
  (in-app browser and headless Chrome device metrics), not on physical devices
  or in Firefox/Safari.
- **Lighthouse SEO 0.8:** only because the Vite dev server does not serve a
  real `robots.txt`; all accessibility and best-practices audits pass.
- **Phases 5–7** (Frontend-Backend Integration, Testing & Bug Fixing,
  Documentation & GitHub Submission) still follow per `project.md` §8; this
  phase already exercised the integrated flow end-to-end because real API
  operations were required for every feature.

## How to Run / Verify Manually

1. From the project root: `docker compose up -d` (MongoDB on
   `127.0.0.1:27017`).
2. Backend: `cd server` then `npm run dev`
   (expect `MongoDB connected: ...` and `Smart Notes server running on http://localhost:5000`).
3. Frontend: `cd client` then `npm run dev` → open `http://localhost:5173`.
   (`client/.env` is optional; without it the API base defaults to
   `http://localhost:5000/api`, matching `client/.env.example`.)
4. Manual checklist:
   - Empty database → "No notes yet" state → "Create your first note".
   - Create a note (try submitting empty first to see validation) → card
     appears with notice.
   - Edit a note → fields are prefilled → save → card updates.
   - Delete a note → confirmation dialog (test Cancel/Escape, then confirm).
   - Search by full title, partial title, different case, and a nonexistent
     keyword ("Clear search" appears).
   - Stop the backend and try loading/saving/deleting → friendly error
     messages; restart the backend and use "Try again".
   - Resize the window down to mobile width → grid collapses to one column,
     no horizontal scrollbar.

## Handoff to Phase 5 / 6

- API communication is centralized in `client/src/api/notesApi.js`; base URL
  comes from `VITE_API_URL` (10 s timeout).
- All five core features are wired to the real backend; no mock data exists in
  the client.
- Database left at **0 notes**; backend and Vite dev servers stopped; ports
  5000 and 5173 free; Docker container `smart-notes-mongo` left running.
- `client/.env` is local-only (git-ignored); `client/.env.example` is committed
  for reference.
