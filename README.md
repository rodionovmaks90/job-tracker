# Job Tracker

A small full-stack app for tracking a daily job-hunt routine: a board of tasks
for today (planned time, done checkbox, notes), plus a history of past days.

Built to refresh full-stack skills: **Angular** (standalone components, signals,
RxJS), **FastAPI**, **PostgreSQL**, **Docker Compose**, tested and built in CI.

## Quick start

Requires Docker with Compose v2.

```bash
cp .env.example .env
docker compose up --build
```

Open <http://localhost:8080>.

On first start the API applies the database migrations and seeds six default
tasks. API docs are at <http://localhost:8000/docs>.

```bash
docker compose down        # stop, keep data
docker compose down -v     # stop and delete the database volume
```

## Project structure

```
job-tracker/
├── backend/               FastAPI app
│   ├── app/               routers, models, schemas, database setup
│   ├── alembic/           database migrations
│   ├── scripts/           dev-only helpers (sample history data)
│   └── tests/             pytest suite
├── frontend/              Angular app (served by nginx in Docker)
│   └── src/app/
│       ├── core/          models, API service, store, mappers
│       ├── board/         Today page and task card
│       └── history/       History page
├── docker-compose.yml     db + api + web
└── .github/workflows/     CI
```

## Development workflow

Run the database in Docker and the apps on your machine for fast reloads.

**Prerequisites:** Python 3.12, Node 22 (`nvm use` reads `.nvmrc`).

```bash
docker compose up -d db
```

If you run the API locally, stop the containerized one first
(`docker compose stop api web`), because both use port 8000.

### Backend

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
alembic upgrade head
python -m app.seed
uvicorn app.main:app --reload
```

The local database URL comes from `DATABASE_URL`, with a fallback in
`app/database.py`. Make the port match `DB_PORT` in `.env`.

### Frontend

```bash
cd frontend
npm ci
npm start
```

Open <http://localhost:4200>. The dev server proxies `/api` to
`localhost:8000` (`proxy.conf.json`), so no CORS setup is needed.

### Sample data for the History page

```bash
cd backend
python -m scripts.seed_history --days 14
# options: --skip-chance 0.3, --seed 42, --reset
```

### Database migrations

```bash
cd backend
alembic revision --autogenerate -m "describe the change"   # then READ the file
alembic upgrade head
alembic downgrade -1
```

Always review generated migrations. Never edit one that has already been
applied on a shared database; write a new one instead.

## Tests

```bash
# backend (needs the db container; creates its own test databases)
cd backend && pytest -v

# frontend
cd frontend && npm test -- --no-watch
```

CI (GitHub Actions) runs both suites, builds the frontend, and builds the
Docker images on every pull request and push to `main`.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/days/{date}` | Board for a day. Creates missing entries for active tasks. |
| PUT | `/api/days/{date}/entries/{task_id}` | Partial update: minutes, completed, notes. |
| GET | `/api/history?before={date}&days=14` | Summaries and entries for past days. |
| POST | `/api/tasks` | Create a task. |
| DELETE | `/api/tasks/{id}` | Soft-delete a task. |
| GET | `/api/health` | Liveness check. |

## Design decisions

- **Tasks and daily entries are separate tables.** A task is a recurring
  template and an entry is "that task on one day". Deleting a task sets
  `is_active = false`, so past days keep their history.
- **The client decides what "today" is.** The browser sends its local date.
  The server never reads its own clock, which avoids UTC/local-day bugs.
- **Rules are enforced twice**: planned time is a multiple of 30 in Pydantic
  (friendly 422) and as a database check constraint (last line of defense).
- **Same-origin API.** The frontend calls relative `/api/...` URLs. Vite-style
  dev proxy locally, nginx in Docker. No CORS anywhere.
- **Frontend state uses signals; RxJS handles events over time.** The store
  holds state in a signal. `switchMap` cancels stale loads, and notes
  autosave uses `debounceTime` plus a per-task `switchMap`.
- **Optimistic updates with rollback** for minutes, checkbox, and delete.
  Notes never roll back, so typed text is not lost. Adding a task waits for
  the server, which generates the id.
- **Models are mapped at the boundary.** The API is `snake_case`, the app is
  `camelCase`. DTOs and mappers live in `core/` and nothing else sees the
  wire format.
- **Migrations run on API startup.** Fine for a single instance. With several
  replicas, run migrations as a separate one-off job.

## Known limitations

- Single user, no authentication.
- `GET /api/days/{date}` writes to the database (idempotently) when a day has
  no entries yet. A strict REST design would separate that.
- Two simultaneous first requests for a new day could hit the unique
  constraint. Unlikely for one user. The fix is `INSERT ... ON CONFLICT DO NOTHING`.
- A note typed in the last 600 ms before closing the tab can be lost.
- The board loads once. A tab left open past midnight keeps showing the
  previous day until reloaded.
- The API uses the synchronous SQLAlchemy session with plain `def` endpoints.
- Planned-minutes limits (30-minute steps, max 720) are duplicated in
  frontend and backend.
- No component tests, linting, or deployment pipeline yet.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `port is already allocated` | Something else uses that port. Change the left side of the mapping or set `DB_PORT` in `.env`. |
| `password authentication failed` | `.env` credentials changed after the volume was created. `docker compose down -v`. |
| UI shows old behavior after code changes | Rebuild: `docker compose up -d --build`, then hard-refresh. |
| `502` on `/api` in Docker | The API crashed. `docker compose logs api`. |