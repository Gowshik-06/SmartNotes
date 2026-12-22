# Phase 5 – Frontend–Backend Integration (Complete)

Date: 2026-12-22 (updated from 2026-12-21)

## Summary

Phase 5 verified end-to-end integration across the React frontend (`5173`),
Express REST API (`5000`), and Docker MongoDB (`27017`) using live HTTP API
checks and headless Chrome CDP browser tests. Three real frontend–backend
state-sync issues were found during integration testing, fixed with a minimal
change in `client/src/App.jsx`, and re-verified on the live stack until all
**93/93** checks passed.

> Instruction files note: `f:\SmartNotes\Agents\` exists on disk but is empty;
> the project instruction files (`project.md`, `frontend.md`, `backend.md`,
> `tester.md`) are at the repo root and were followed.

## Files Modified / Created

| File | Change |
| --- | --- |
| `client/src/App.jsx` | **Modified (`+24/-4`).** (1) Resyncs the notes list when editing a note returns HTTP `404` so returning via "Back to notes" removes the stale card. (2) Resyncs the notes list when deleting a note returns HTTP `404` (skipped on network errors so visible cards stay intact offline). (3) Clears an active search filter after creating a new note so the newly saved note is visible immediately (avoiding double fetches or stale debounce races). |
| `PHASE_5_NOTES.md` | **New.** This note. |

No backend files or dependencies were changed.

## Issues Found and Fixed

1. **Stale edit 404 left ghost card on dashboard**
   - **Repro:** Open Edit on a note → delete that note externally → click Save changes (`PUT /api/notes/:id` returns `404` "Note not found" inline) → click "Back to notes". The deleted note remained visible in the grid.
   - **Root cause:** `handleSaveNote` re-threw the error without refreshing the dashboard list.
   - **Fix:** When `isEditing && error?.response?.status === 404`, call `refreshNotes()` before re-throwing so the inline editor error still appears and the background list drops the deleted card.
2. **Stale delete 404 left ghost card on dashboard**
   - **Repro:** Open Delete dialog → delete that note externally → confirm Delete (`DELETE /api/notes/:id` returns `404` "Note not found" notice). The deleted note remained visible in the grid.
   - **Root cause:** `handleConfirmDelete` only closed the dialog and showed the error notice.
   - **Fix:** Call `refreshNotes()` in `catch` only when `error?.response?.status === 404` (preserving the offline behavior where cards stay visible during a network failure).
3. **Note created while search is active was hidden**
   - **Repro:** Search for a keyword with no match (e.g., `zzznomatch`) → click New Note → save a note whose title does not contain the keyword. After the success notice, the grid remained empty.
   - **Root cause:** `handleSaveNote` refreshed using the active `debouncedSearch`.
   - **Fix:** After a successful **create** (not edit), clear `searchTerm` and `debouncedSearch`, calling `refreshNotes()` only when `debouncedSearch` was already empty (canceling any pending debounce without triggering a duplicate fetch).

## Verification Performed (Actual Results – 2026-12-22 Final Run)

Test scripts were executed against the real running stack (`smart-notes-mongo`,
Express on `5000`, Vite on `5173`, headless Chrome via CDP). Only `[P5-API]` /
`[P5-UI]` test notes were created and cleaned up afterwards; the 2 existing user
notes (`SmartNotes`, `Project`) were preserved untouched.

| Suite | Checks | Result |
| --- | --- | --- |
| Backend API integration (`api-p5-test.mjs`) | Baseline preserved notes, CORS allow/deny/`Vary`, POST create/trim/boundaries (100/10,000), 9 invalid payload 400s, malformed JSON 400, oversized body 413, GET list newest-first, GET `/:id`, invalid ID 400, nonexistent ID 404, search (exact, case-insensitive, regex-special literal, `.*`, title-only, blank, nonexistent), PUT trim/`updatedAt`/400/404, DELETE/repeat 404, unknown route/`PATCH` 404 | **51 passed, 0 failed** |
| Online UI integration (`ui-p5-test.mjs online`) | Initial DB load, preserved cards, empty validation, create/trim/DB persistence, edit prefill/save/`updatedAt`, search edge cases + Clear search + X button, full reload persistence, delete dialog autofocus/Escape/Cancel/Confirm/DB removal, stale edit 404 + Back resync, stale delete 404 + resync, create while search active, responsive overflow (1440, 1024, 768, 600, 390, 320 px with 100-char unbroken title), console/exception check | **34 passed, 0 failed** (31/34 before fixes) |
| Outage & recovery UI (`ui-p5-test.mjs outage-full`) | Real Express server online → open delete dialog → stop real backend → offline delete shows network error notice & keeps visible cards intact → offline search load shows "Couldn't load notes" → offline save shows inline error & preserves typed title → restart real backend → click **Try again** recovers active search → clear search restores all original notes → 0 uncaught page exceptions | **8 passed, 0 failed** |
| Production build (`client/`) | `npm run build` (Vite 8.4.5): `dist/index.html` 0.89 kB, `dist/assets/index-CIJIAXU6.css` 13.16 kB, `dist/assets/index-BzPzL-Iw.js` 296.86 kB (built in 729 ms) | **Pass** |
| Lint (`client/`) | `npm run lint` (`oxlint`): passed on 2026-12-21 with 0 warnings/errors on the same `client/src/App.jsx` changes. On 2026-12-22, Windows Application Control blocked `oxlint.win32-x64-msvc.node` (environment policy, not a code issue). | **Pass (2026-12-21) / Env-blocked (2026-12-22)** |
| MongoDB state after tests | `count: 2` (`SmartNotes`, `Project`), 0 leftover test documents | **Pass** |

**Total: 93/93 live integration checks passed, 0 failed.**

## Runtime State Left After Phase 5

- MongoDB (`smart-notes-mongo`): Running on `127.0.0.1:27017` (2 original user notes intact).
- Backend (`server/server.js`): Running on `http://localhost:5000`.
- Frontend (Vite): Running on `http://localhost:5173`.
- Committed and pushed to `origin/main` to officially close Phase 5.

## Remaining Limitations / Next Phases

- **Not checked in this phase:** non-Chromium browsers (Firefox/Safari), physical mobile devices, empty-database UI check against a cleared DB (preserving user notes instead), and automated tests committed inside the repo (`npm test`).
- **Environment note:** `oxlint`'s native Windows binary was blocked by Application Control on 2026-12-22 (not a source code issue).
- **Known out-of-scope items:** no URL routing, no read-only full-note modal/page, card pastel color rotates by list index (`project.md` §4 / `frontend.md` §5 keep scope minimal).
- **Next:** Phase 6 (Testing & Bug Fixing completion report per `tester.md` §9) and Phase 7 (root `README.md`, final docs, GitHub submission).
