# Phase 2 – MongoDB Integration (Complete)

Date: 2026-12-21

## Summary

Phase 2 connects the Smart Notes backend to MongoDB through Mongoose and adds
the `Note` model with the schema and validation rules defined in `backend.md`.
The server now refuses to start if the database connection cannot be
established.

## Prerequisite Resolved: Docker MongoDB + GitHub Remote

- Added `docker-compose.yml` at the project root:
  - Image: `mongo:8`
  - Container: `smart-notes-mongo`
  - Port: `127.0.0.1:27017:27017` (localhost only)
  - Persistent named volume: `smartnotes_smart-notes-mongo-data` → `/data/db`
  - Restart policy: `unless-stopped`
- Started with `docker compose up -d`; image was pulled and container is running
  (`Up`, `127.0.0.1:27017->27017/tcp`). MongoDB ping returns `{"ok":1}`.
- `server/.env` and `server/.env.example` already match:
  `MONGO_URI=mongodb://127.0.0.1:27017/smart_notes`.
- Git remote `origin` set to `https://github.com/Gowshik-06/SmartNotes.git`.
  Repo-local Git identity set (`Gowshik-06` / `Gowshik-06@users.noreply.github.com`).
  Initial Phase 1 commit `6abf343` pushed to `origin/main` (`.env` excluded).

## Files Created / Modified

| File | Change |
| --- | --- |
| `server/config/db.js` | **New.** `connectDB()` reads `MONGO_URI`, throws a clear error if missing, connects with `serverSelectionTimeoutMS: 10000`, logs host/port/db on success. Registers a `mongoose.connection` `error` listener for post-connect errors. |
| `server/models/Note.js` | **New.** Mongoose schema: `title` (String, required "Title is required", trimmed, maxlength 100), `content` (String, required "Content is required", trimmed, maxlength 10000), `timestamps: true` (`createdAt`/`updatedAt`), explicit `collection: 'notes'`. Exports model `Note`. |
| `server/server.js` | **Modified.** Loads dotenv before other imports, calls `await connectDB()` before `app.listen`. On connection failure logs `Failed to connect to MongoDB: <message>` and exits with code 1 (no stack trace, no listener started). Added a clean listener `error` handler. |
| `server/config/.gitkeep`, `server/models/.gitkeep` | **Deleted** (folders now hold real files). |
| `PHASE_2_NOTES.md` | **New.** This note. |

No routes, controllers, or frontend files were touched (those belong to Phases 3–5).

## Verification Performed (Actual Results)

### 1. Syntax
`node --check` on `config/db.js`, `models/Note.js`, `server.js` → all exit 0.

### 2. Schema validation (no DB required) – 13/13 passed
- Trims whitespace: `"  Hello  "` → `"Hello"`, `"  World  "` → `"World"`.
- Valid title/content passes; boundary values of exactly 100-char title and
  10,000-char content pass.
- Rejections with exact messages:
  - missing / empty / whitespace-only title → `Title is required`
  - title > 100 chars → `Title must be 100 characters or fewer`
  - missing / empty / whitespace-only content → `Content is required`
  - content > 10,000 chars → `Content must be 10000 characters or fewer`

### 3. Connection-failure path
Ran `server.js` with `MONGO_URI=mongodb://127.0.0.1:27999/smart_notes`:
- exit code `1`
- stderr: `Failed to connect to MongoDB: connect ECONNREFUSED 127.0.0.1:27999`
- no stack trace printed, port 5000 not opened.

### 4. Real MongoDB round-trip through the `Note` model – 20/20 passed
Connected via `connectDB()` to `smart_notes`:
- `readyState === 1`, database `smart_notes`, collection `notes`, `_id` is an ObjectId.
- Create: title/content trimmed on save; `createdAt`/`updatedAt` are `Date`s.
- Read back from MongoDB via `findById` (title and `createdAt` persisted correctly).
- `notes` collection exists in MongoDB.
- Update via `findByIdAndUpdate`: title changed, content unchanged, `updatedAt` advanced.
- Invalid update (`title: '   '`) rejected when `runValidators: true`.
- Delete: `findByIdAndDelete` removes it; `findById` returns `null`.
- Document count before == after (0 → 0): no test data left behind.
- Clean disconnect (`readyState === 0`).

### 5. Server startup with live MongoDB
- stdout:
  - `MongoDB connected: 127.0.0.1:27017/smart_notes`
  - `Smart Notes server running on http://localhost:5000`
- stderr: empty.
- `GET http://127.0.0.1:5000/` → `404` (expected: no routes are registered yet).
- Port 5000 released cleanly after stopping the process.
- Database state after tests: `collections: ["notes"]`, `notesCount: 0`, only `_id_` index.

### 6. Dependency audit
`server` and `client`: 0 vulnerabilities (unchanged).

## Issues Found and Fixed

1. **`new: true` deprecated in Mongoose 9** – During the round-trip test,
   `findOneAndUpdate(..., { new: true })` produced:
   `[MONGOOSE] Warning: the new option for findOneAndUpdate() is deprecated. Use returnDocument: 'after' instead.`
   **Action for Phase 3:** controllers will use `{ returnDocument: 'after', runValidators: true }`
   instead of `new: true` so no deprecation warnings are emitted.
2. **Temp test script module resolution** – the throwaway verification script
   placed in the temp directory could not resolve bare `dotenv`; fixed by
   requiring it via absolute path. (Test-script-only issue; application code
   unaffected. Scripts deleted after use.)
3. **Background `docker compose up` reported exit code 1** – PowerShell 5.1
   marks native commands that write to stderr as failed (`docker compose`
   writes progress to stderr). The pull, volume, network and container all
   succeeded; confirmed with `docker ps` and a `mongosh` ping (`ok: 1`).
   Not an application error.

## How to Run

1. Start MongoDB (from project root):
   ```
   docker compose up -d
   ```
2. Start the backend:
   ```
   cd server
   npm run dev
   ```
   Expected output:
   ```
   MongoDB connected: 127.0.0.1:27017/smart_notes
   Smart Notes server running on http://localhost:5000
   ```

## Next Phase

Phase 3 – Backend REST APIs: `controllers/noteController.js`,
`routes/noteRoutes.js`, `middleware/errorMiddleware.js`, mounting
`/api/notes` in `server.js`, input/ObjectId validation, consistent JSON
responses and status codes, followed by endpoint testing.
