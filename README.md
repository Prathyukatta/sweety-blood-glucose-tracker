# 🍬 Sweety — Blood Glucose Tracker

Take-home assignment for the **Junior Full Stack Developer – JavaScript & AI** role at Kenpath.
A diabetes patient records up to 4 blood glucose readings a day (Morning/fasting, After breakfast,
After lunch, After dinner) and views daily, month-to-date and monthly reports.

**Stack:** React (Vite) · Node.js + Express · PostgreSQL · JWT auth · bcrypt password hashing.

## Features
- Sign up / log in (bcrypt-hashed passwords, JWT); users only ever see their own readings.
- Add, view, edit and delete readings with clear validation errors:
  value required, whole number 40–600 mg/dl, one reading per slot per day,
  maximum 4 readings per day, no future dates.
- Reports for a selected date: **Daily**, **Month-to-date** (1st → selected date) and
  **Monthly** (whole previous month) — each with count, highest, lowest and average
  (rounded to 1 decimal), plus a friendly empty state. The daily report lists each slot.
- Bonus: pagination on `GET /readings?page=1&limit=20`, an SVG line chart of the
  month-to-date trend, and `docker-compose.yml` for PostgreSQL + server + client.

## Screenshots
Add screenshots of the login page and dashboard (reports + chart) to `screenshots/` before submitting — or open `http://localhost:5173/?demo=1` after seeding for an instant demo login.

## Setup

### Option A — Docker (easiest)
```bash
docker compose up --build
# client: http://localhost:5173   API: http://localhost:5000/api/health
docker compose exec server npm run seed   # demo user + sample readings
```

### Option B — Local
Prerequisites: Node.js 18+ and PostgreSQL 14+.
```bash
# 1. Create the database
createdb sweety            # or: psql -c "CREATE DATABASE sweety;"

# 2. Configure environment
cp .env.example .env       # set DATABASE_URL and JWT_SECRET

# 3. Install dependencies
npm run install:all

# 4. Seed a demo user with sample readings (creates tables automatically)
npm run seed               # demo@sweety.app / Demo@123

# 5. Run the API and the client (two terminals)
npm run dev:server         # http://localhost:5000
npm run dev:client         # http://localhost:5173
```
The server creates its tables from `server/src/db/schema.sql` on startup.
If `DATABASE_URL` is not set, the API falls back to an in-memory demo store so the
app and tests can run without PostgreSQL — data then resets on restart. For the real
setup, always set `DATABASE_URL`.

## Tests
```bash
npm test    # validation messages, report ranges/summary, and an API flow test
```

## API
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` → `{token, user}` |
| POST | `/api/auth/login` | `{email, password}` → `{token, user}` |
| GET | `/api/readings?page=1&limit=20` | Own readings, newest first (paginated) |
| POST | `/api/readings` | `{date, slot, value}` |
| PUT | `/api/readings/:id` | Update own reading |
| DELETE | `/api/readings/:id` | Delete own reading |
| GET | `/api/reports?date=YYYY-MM-DD` | Daily + month-to-date + monthly reports |

All reading/report routes need `Authorization: Bearer <token>`.

## Project structure
```
client/   React + Vite frontend (src/App.jsx, src/api.js)
server/   Express API (src/routes, src/middleware, src/db, src/utils, test/)
```

## Notes
Assumptions:
- "Monthly" means the whole previous calendar month relative to the selected date,
  as in the assignment example (15 Oct → 1–30 Sep).
- Dates are plain calendar dates (`YYYY-MM-DD`) in the user's local day; "today"
  is taken from the server date for the future-date check.
- Editing a reading re-checks the one-per-slot and 4-per-day rules for the new date/slot.
- Password minimum is 6 characters; email is the unique login id.

With more time I would add: React Testing Library tests for the reading form,
Redis caching of reports (invalidated on reading changes), a BullMQ daily-reminder
job, a doctor role that can view assigned patients' reports, and deployment
(Render/Railway for the API + database, Vercel/Netlify for the client).

— Katta Prathyusha
