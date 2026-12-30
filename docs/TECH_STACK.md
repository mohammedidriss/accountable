This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new. A database emptied with `npm run clear` isn't new: it stays empty when the app restarts.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well. The choices:

- Frontend: React Router for routing, TanStack Query for server data, TanStack Table for the tables, Recharts for the charts, `@hello-pangea/dnd` for the pipeline, React Hook Form with Zod for forms, Radix UI for dialogs, selects and menus, `cmdk` for the searchable organization and contact pickers, lucide-react for icons, and Tailwind CSS for styling with the brand's colors as tokens.
- Starting both servers: `concurrently`, used by `scripts/dev.mjs`.
- Backend: Pydantic (comes with FastAPI) for validation, python-multipart for file uploads, and uvicorn to serve it. CSV files are read with Python's own `csv` module.
- Fonts are installed as npm packages (`@fontsource/instrument-sans`, `@fontsource/instrument-serif`, `@fontsource/jetbrains-mono`), not loaded from Google, so the app works with no internet.

The backend is layered: routers, then services (the business rules), then repositories (all database access). Ids are UUID strings, and every table has `created_at` and `updated_at`.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm install` installs the frontend packages and also runs `uv sync` for the backend (a root `postinstall` script). Node and `uv` must already be installed.
- `npm run dev` starts the backend (port 8100) and the frontend (port 5173) together, and Vite proxies `/api` to the backend. If a port is taken, it uses another and prints the address to open
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the database to the sample data, and warns before erasing anything
- `npm run clear` empties the database, and warns before erasing anything

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data. They also use their own ports (backend 8001, frontend 5174) and a fixed "today" set through the `ACCOUNTABLE_TODAY` environment variable.

The database is `data/accountable.db`, and the `ACCOUNTABLE_DB` environment variable overrides the path. The tables are created from the SQLAlchemy table definitions when the database is new. There are no migrations yet. Alembic is the likely tool when the schema first needs to change.
