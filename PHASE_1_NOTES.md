# Phase 1 – Project Setup (Complete)

Date: 2026-12-21

## Summary

Phase 1 initializes the Smart Notes project skeleton with a separated backend
(`server/`) and frontend (`client/`), ready for MongoDB integration and API
development in the next phases.

## What Was Done

### Root
- Initialized Git repository (branch `main`).
- Added root `.gitignore` (ignores `node_modules/`, `.env`, `dist/`, logs, editor files).

### Backend – `server/`
- Created `package.json` (`smart-notes-server`) with scripts:
  - `npm start` → `node server.js`
  - `npm run dev` → `node --watch server.js`
- Installed dependencies (0 audit vulnerabilities):
  - `express@5.3.0`, `mongoose@9.13.6`, `dotenv@18.0.10`, `cors@2.8.6`
- Created the MVC folder structure with `.gitkeep` placeholders:
  - `config/`, `models/`, `controllers/`, `routes/`, `middleware/`
- Created `.env` (not committed) and `.env.example` with:
  - `PORT=5000`
  - `MONGO_URI=mongodb://127.0.0.1:27017/smart_notes`
- Created minimal `server.js`: loads env, applies `cors()` and `express.json()`,
  listens on `PORT` (default 5000). No database connection, routes, or
  controllers yet (Phases 2–3).

### Frontend – `client/`
- Scaffolded with Vite 8 + React 19 (JavaScript template).
- Installed `axios` and `lucide-react` (0 audit vulnerabilities).
- Removed Vite demo boilerplate/assets.
- Set up `index.html`: title "Smart Notes", meta description, Inter font
  (Google Fonts with system fallback), custom note favicon.
- Set up `src/index.css`: CSS reset, Inter font stack, and the approved color
  system as CSS variables (`#F7F6F2`, `#FFFFFF`, `#25251F`, `#77776F`,
  `#292A25`, `#E8E6DF`, and the four pastel card colors).
- Replaced `App.jsx` / `App.css` with a minimal "Smart Notes" placeholder.
- Updated `client/README.md` with scripts.

## Issues Found and Fixed

1. **nodemon vulnerability** – `nodemon@3.1.14` pulled a `minimatch` advisory
   (2 moderate). Replaced nodemon with Node's built-in `node --watch` for the
   `dev` script and uninstalled nodemon. Result: 0 vulnerabilities and one fewer
   dependency.
2. **dotenv noisy log** – dotenv v18 printed an injection notice to stderr on
   startup. Fixed with `require('dotenv').config({ quiet: true })`.

## Verification Performed

| Check | Command | Result |
| --- | --- | --- |
| Backend starts & listens | `npm start` (in `server/`) | Listening on port 5000, clean stdout, no stderr |
| Frontend lint | `npm run lint` (in `client/`) | Passed, no warnings |
| Frontend production build | `npm run build` (in `client/`) | Success (17 modules, ~219 kB JS) |
| Frontend dev server | `npm run dev` (in `client/`) | HTTP 200 on `http://localhost:5173` |
| Ports released after stop | `Test-NetConnection` 5000 / 5173 | Both closed |
| Dependency audit | `npm audit` (both packages) | 0 vulnerabilities |
| Secrets ignored | `git check-ignore` | `server/.env`, `node_modules`, `dist` ignored |

## How to Run (Current State)

Backend:
```
cd server
npm run dev        # or: npm start
```

Frontend:
```
cd client
npm run dev        # http://localhost:5173
```

## Pending / Prerequisites for Phase 2 (MongoDB Integration)

- **MongoDB is not installed on this machine** and nothing is listening on
  `localhost:27017`. Docker is installed but the Docker daemon is not currently
  running.
- A running MongoDB instance is required before Phase 2. Options:
  1. Start Docker Desktop and run a MongoDB container (e.g. `mongo:8` with port
     `27017:27017`).
  2. Install MongoDB Community Server locally (or provide a portable `mongod`).
  3. Use a MongoDB Atlas connection string in `server/.env`.
- `MONGO_URI` in `server/.env` will be updated to match the chosen option.

## Next Phase

Phase 2 – MongoDB Integration: `config/db.js`, `models/Note.js` schema, and
database connection handling in `server.js`.
