# Phase 3 – Backend REST APIs (Complete)

Date: 2026-12-21

## Summary

Phase 3 implements the complete Smart Notes REST API for notes using the
controller / route / error-middleware structure defined in `backend.md`, with
server-side validation, consistent JSON responses and correct HTTP status codes.
All endpoints were tested against the running Express server and the Docker
MongoDB container.

> Note: The request to jump straight to the frontend was paused because
> `project.md` §8 orders Phase 3 (Backend REST APIs) before Phase 4 (React
> Frontend). The approved choice was to complete the backend APIs first. The
> React UI is the next phase (Phase 4).

## Files Created / Modified

| File | Change |
| --- | --- |
| `server/controllers/noteController.js` | **New.** `createNote`, `getNotes` (list + `?search=`), `getNoteById`, `updateNote`, `deleteNote`. Input validation (string type, required, whitespace-only, 100 / 10000 limits), 24-hex ObjectId validation, regex-escaped case-insensitive title search via MongoDB `$regex`, newest-first sorting. |
| `server/routes/noteRoutes.js` | **New.** `GET/POST /` and `GET/PUT/DELETE /:id`, mounted at `/api/notes`. |
| `server/middleware/errorMiddleware.js` | **New.** `notFound` (JSON 404 for unknown routes/methods) and `errorHandler` (Mongoose `ValidationError` → 400, `CastError` → 400, malformed JSON → 400, payload too large → 413, unexpected errors → logged server-side, generic 500 "Internal server error" with no stack trace). |
| `server/server.js` | **Modified.** Mounts `/api/notes`; CORS now uses an origin allowlist callback (`CLIENT_URL` only; no-Origin clients like curl/Postman still work); attaches `notFound` and `errorHandler` after routes. |
| `server/.env`, `server/.env.example` | **Modified.** Added `CLIENT_URL=http://localhost:5173`. |
| `server/controllers/.gitkeep`, `server/routes/.gitkeep`, `server/middleware/.gitkeep` | **Deleted** (folders now hold real files). |
| `PHASE_3_NOTES.md` | **New.** This note. |

No frontend files were touched.

## API Reference (as implemented)

| Method | Endpoint | Success | Success message |
| --- | --- | --- | --- |
| POST | `/api/notes` | 201 | `Note created successfully` |
| GET | `/api/notes` | 200 | `Notes retrieved successfully` |
| GET | `/api/notes?search=keyword` | 200 | `Notes retrieved successfully` |
| GET | `/api/notes/:id` | 200 | `Note retrieved successfully` |
| PUT | `/api/notes/:id` | 200 | `Note updated successfully` |
| DELETE | `/api/notes/:id` | 200 | `Note deleted successfully` |

- Success body: `{ "success": true, "message": "...", "data": ... }`
- Error body: `{ "success": false, "message": "..." }`
- `data` is an array of notes for `GET /api/notes`, a single note otherwise.
- Notes are sorted newest first (`createdAt` desc, then `_id` desc).
- `PUT` requires both `title` and `content` (full update; both validated).
- Search is a partial, case-insensitive match **on title only**; regex special
  characters in the keyword are escaped and matched literally; blank/whitespace
  search returns all notes.
- Validation messages (used for 400 responses):
  - `Title is required`
  - `Title must be 100 characters or fewer`
  - `Content is required`
  - `Content must be 10000 characters or fewer`
  - `Invalid note ID` (any ID that is not 24 hex characters)
  - `Note not found` (valid ID, no matching document)
  - `Invalid JSON in request body`
  - `Route not found: <METHOD> <URL>`

## Verification Performed (Actual Results)

Started the real server against Docker MongoDB (`smart-notes-mongo`) and ran a
93-check API suite over HTTP:

**RESULT: 93 passed, 0 failed** — test data cleaned up afterwards (DB count 0).

Coverage:
- **Create:** 201 shape/message, trims title and content, 24-hex `_id`,
  `createdAt`/`updatedAt` present; boundary values accepted (100-char title,
  10000-char content).
- **Create validation (400):** missing/empty/whitespace-only/non-string title
  and content, 101-char title, 10001-char content, empty body, `text/plain`
  body, malformed JSON (`Invalid JSON in request body`). All error shapes
  `{ success: false, message }` with no `data`.
- **List:** 200, array, newest-first ordering.
- **Single:** 200 shape/message; nonexistent valid ID → 404; five invalid ID
  formats (`abc`, `123`, `123456789012`, `zzz…`, `…g`) → 400 `Invalid note ID`.
- **Search:** exact title, partial (`plan`), case-insensitive (`PROJECT` and
  `project` → same 2 matches), multi-word, newest-first results, title-only
  (content-only word returns 0), nonexistent → 200 `[]`, regex characters
  `plan(` and `.*` handled literally without errors, whitespace-only → all notes.
- **Update:** 200, same `_id`, trimmed values persisted, `updatedAt` advanced;
  7 invalid-body cases → 400 and note unchanged; nonexistent valid ID → 404;
  invalid ID → 400.
- **Delete:** 200 with deleted note data; subsequent GET → 404; repeat delete →
  404; nonexistent → 404; invalid ID → 400.
- **Routing errors:** unknown API route, `/`, and unsupported method `PATCH` →
  404 JSON `Route not found: ...`.
- **CORS:** preflight from `http://localhost:5173` → 204 with
  `Access-Control-Allow-Origin: http://localhost:5173`; unknown origin receives
  no allow-origin header; no-Origin request works; `Vary: Origin` present.
- **Server logs:** stdout only the two expected startup lines, stderr empty.
- **Database:** left with `notes` collection and 0 documents.

**Persistence check:** created a note through the API → stopped the server
(port 5000 released) → started it again → `GET /api/notes` returned the note →
deleted it → DB count back to 0. Server stderr empty.

## Issues Found and Fixed

1. **CORS header advertised to every origin** – Using
   `cors({ origin: CLIENT_URL })` (static string) makes the `cors` package send
   `Access-Control-Allow-Origin: http://localhost:5173` on responses even when
   the request comes from another origin (my CORS hardening test failed:
   `acao=http://localhost:5173` for `Origin: http://evil.example`).
   **Fix:** switched to an origin callback in `server.js`:
   `callback(null, !origin || origin === CLIENT_URL)`.
   Re-tested: allowed origin gets the header; unknown origin gets none;
   no-Origin requests (curl/Postman) work; `Vary: Origin` present. All 93 checks pass.
2. **Search with regex characters (preventive)** – raw user input inside
   `$regex` would throw a MongoDB regex error (500) for input like `(`.
   Handled with `escapeRegex()`; verified with `plan(` and `.*`.
3. **Mongoose 9 deprecation (from Phase 2 note)** – `updateNote` uses
   `{ returnDocument: 'after', runValidators: true }`; no deprecation warnings
   appeared in any test run.

## How to Verify Manually

1. `docker compose up -d` (from project root)
2. `cd server` then `npm run dev`
3. Try the API (curl or Postman):
   ```
   curl -X POST http://localhost:5000/api/notes -H "Content-Type: application/json" -d "{\"title\":\"Hello\",\"content\":\"World\"}"
   curl http://localhost:5000/api/notes
   curl "http://localhost:5000/api/notes?search=hello"
   curl http://localhost:5000/api/notes/<id>
   curl -X PUT http://localhost:5000/api/notes/<id> -H "Content-Type: application/json" -d "{\"title\":\"Updated\",\"content\":\"New content\"}"
   curl -X DELETE http://localhost:5000/api/notes/<id>
   ```

## Handoff to Phase 4 – React Frontend

- API base URL for the client: `http://localhost:5000/api` (frontend dev origin
  `http://localhost:5173` is allowed by CORS).
- Use the actual `message` from error responses for friendly UI errors.
- `PUT` needs both `title` and `content`.
- Search: `GET /api/notes?search=<encoded keyword>` (returns all notes when the
  keyword is blank; the server already matches title only, case-insensitively).
- List is already sorted newest first by the backend.
