# Warehouse Management System — Frontend (`warehouse-management-ui`)

React + TypeScript operational console for the Warehouse Management System (WMS). Together with the companion Django REST API repository ([`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api)), it models a 5×5 automated shuttle warehouse with one inbound/outbound transfer point (`A1`), 24 storage bays (`A2`–`E5`), pallet lifecycle tracking, server-paginated immutable movement history, shuttle telemetry, and role-based access control.

---

## Table of Contents

- [Features and Roles](#features-and-roles)
- [Technology Stack](#technology-stack)
- [Architecture Overview](#architecture-overview)
- [Repository Structure](#repository-structure)
- [Backend Setup (`warehouse-management-api`)](#backend-setup-warehouse-management-api)
- [Frontend Setup (`warehouse-management-ui`)](#frontend-setup-warehouse-management-ui)
- [Environment Variables](#environment-variables)
- [Database Migrations & Snapshots](#database-migrations--snapshots)
- [Demo Data & Accounts](#demo-data--accounts)
- [Running Tests](#running-tests)
- [API Overview](#api-overview)
- [Deployment Instructions (Vercel + Render + Neon)](#deployment-instructions-vercel--render--neon)

---

## Features and Roles

### Implemented Capabilities

- **Authentication & Session Management**: JWT authentication (`/api/v1/auth/login/`, `/refresh/`, `/me/`) with in-memory access tokens, `localStorage` refresh persistence, cross-tab Web Locks synchronization (`navigator.locks`), session-epoch invalidation on logout, and graceful handling of transient network/server errors.
- **Dashboard (`/`)**: Facility KPIs (total pallets, occupied slots, available slots, occupancy percentage), shuttle status/battery card, storage utilization progress and chart, recent pallet movements table, 7-day historical occupancy comparison (when snapshots exist), and quick-operation shortcuts. Auto-refreshes every **5 seconds** while the browser tab is visible.
- **5×5 Warehouse Floor Map (`/warehouse`)**: Interactive grid distinguishing transfer point `A1` from storage locations `A2`–`E5`, occupancy filters (`All`, `Occupied`, `Available`, `Transfer Point`), search by code/pallet/barcode/product, bay detail inspector, and UI dialogs for **Load Pallet** and **Unload Pallet to A1**. Polls every **3 seconds** while the tab is visible so changes from another session appear within 5 seconds.
- **Pallet Inventory (`/pallets`)**: Inventory summary cards, server-side paginated, sortable, and filterable TanStack Table (`All`, `In Warehouse`, `Unloaded`, plus text search), pallet detail drawer with movement history, and load/unload modals for authorized roles (**manual and post-mutation refresh only**).
- **Shuttle Fleet (`/shuttle`)**: Shuttle summary cards (`Total`, `Idle`, `Busy`, `Offline`), fleet table, detail sheet with associated pallet movements, and Admin-only dialogs to update operational status or battery percentage (**manual and post-mutation refresh only**).
- **Movement History (`/movement-history`)**: Read-only audit trail of `LOAD` and `UNLOAD` operations with server-side pagination, filtering (operation type, pallet number, shuttle, operator, and date range), server-side column sorting, and a detail inspector sheet (**manual refresh only**).
- **User Management (`/users`)**: Admin-only interface for listing, searching, filtering, creating, editing roles/details, resetting passwords, and activating/deactivating accounts without deleting audit-referenced user records (**manual and post-mutation refresh only**).

### Role-Based Access Control (RBAC)

| Module / Capability | `ADMIN` | `TECHNICIAN` | `AUDITOR` |
| --- | :---: | :---: | :---: |
| Dashboard, Warehouse, Pallets, Shuttle, Movement History (Read) | Yes | Yes | Yes |
| Load Pallet into empty storage bay / Unload Pallet to `A1` | Yes | Yes | Read-only |
| Update Shuttle Status & Battery (`PATCH /shuttle/...`) | Yes | No | No |
| User Management (`/users`, `/api/v1/auth/users/*`) | Yes | No | No |

---

## Technology Stack

### Frontend (`warehouse-management-ui`)

- **Core**: `react@19.3.1`, `react-dom@19.3.1`, `typescript@~6.0.3`, `vite@7.3.8`
- **Routing & State**: `react-router-dom@7.18.7`, custom React hooks (`useVisibilityPolling`, `useWarehouseData`, `useDashboardData`, `usePalletsData`, `useShuttlesData`, `useMovementHistoryData`, `useUsersData`)
- **UI & Visualization**: `tailwindcss@4.3.5`, Shadcn UI / `radix-ui@1.8.1`, `lucide-react@1.84.0`, `@tanstack/react-table@9.3.1`, `recharts@3.11.3`, `sonner@2.0.8`
- **Linting & E2E Testing**: `eslint@10.15.0`, `@playwright/test@1.65.1` (Chromium)

### Backend ([`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api))

- **Python / Django**: `Django==6.1.3`
- **API & Auth**: `djangorestframework==3.18.3`, `djangorestframework_simplejwt==5.5.1`, `PyJWT==2.15.1`
- **CORS & Config**: `django-cors-headers==4.9.0`, `python-dotenv==1.2.4`
- **Database & URL Parsing**: SQLite (local/evaluation default via `SQLITE_PATH`), PostgreSQL in production via `DATABASE_URL` with `dj-database-url==3.1.2`, `psycopg==3.3.9`, and `psycopg-binary==3.3.9`

---

## Architecture Overview

1. **Backend ([`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api))** exposes REST endpoints under `/api/v1/*` with `JWTAuthentication` and `IsAuthenticated` enabled globally in `REST_FRAMEWORK`. Domain state mutations (`load_pallet`, `unload_pallet`) live in [`apps/pallets/services.py`](https://github.com/Rohit280309/warehouse-management-api/blob/main/apps/pallets/services.py) inside `transaction.atomic()` blocks.
2. **Frontend (`warehouse-management-ui`)** shapes route and action visibility using `RequireAuth`, `PublicOnlyRoute`, `RoleGuard`, and `hasRole(...)`, backed by [`src/services/apiClient.ts`](src/services/apiClient.ts) which automatically retries stale `401` responses with a single shared refresh lock across browser tabs.
3. **Refresh & Synchronization**:
   - **Warehouse** ([`src/hooks/useWarehouseData.ts`](src/hooks/useWarehouseData.ts)): Polls every **3,000 ms** via [`src/hooks/useVisibilityPolling.ts`](src/hooks/useVisibilityPolling.ts) so updates from another session appear within 5 seconds.
   - **Dashboard** ([`src/hooks/useDashboardData.ts`](src/hooks/useDashboardData.ts)): Polls every **5,000 ms** via `useVisibilityPolling`.
   - **Pallets, Shuttle, Movement History, and Users**: Use manual refresh and post-mutation reload only (no background polling).
   - Both polling screens pause timers when `document.visibilityState === 'hidden'`, trigger an immediate background refresh upon returning to `'visible'`, prevent overlapping requests, and abort in-flight fetches on unmount.

See [`DESIGN.md`](https://github.com/Rohit280309/warehouse-management-api/blob/main/DESIGN.md) in the backend repository for database schema, transaction locking, and engineering trade-offs.

---

## Repository Structure

This system is maintained across **two separate public GitHub repositories** (not a monorepo):

- **Frontend repository (`warehouse-management-ui`)**: `https://github.com/Rohit280309/warehouse-management-ui`
- **Backend repository (`warehouse-management-api`)**: `https://github.com/Rohit280309/warehouse-management-api`

### Frontend Repository Layout (`warehouse-management-ui`)

```text
warehouse-management-ui/
├── e2e/                        # Playwright E2E test specs and helpers
│   ├── helpers/
│   ├── auth-rbac.spec.ts
│   ├── cross-session-sync.spec.ts
│   ├── pagination.spec.ts
│   ├── user-management.spec.ts
│   └── warehouse-pallet-ops.spec.ts
├── public/
├── src/
│   ├── components/             # Layout, UI primitives, and domain dialogs/tables
│   ├── config/                 # Navigation and RBAC metadata
│   ├── context/                # AuthProvider session lifecycle
│   ├── hooks/                  # Visibility polling & screen data hooks
│   ├── pages/                  # Login, Dashboard, Warehouse, Pallets, Shuttle, Movements, Users
│   ├── services/               # apiClient, tokenStorage, and API service modules
│   └── types/                  # Shared TypeScript interfaces
├── eslint.config.js
├── index.html
├── package.json
├── playwright.config.ts
├── tsconfig.json
└── vite.config.ts
```

For the backend layout, see the [`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api) repository (`apps/accounts`, `apps/warehouse`, `apps/pallets`, `apps/shuttle`, `apps/dashboard`, `config/`, `manage.py`, `requirements.txt`, `.env.example`, `DESIGN.md`).

---

## Backend Setup (`warehouse-management-api`)

Clone and run the backend repository separately:

```powershell
git clone https://github.com/Rohit280309/warehouse-management-api.git
cd warehouse-management-api

# Create and activate virtual environment (Windows PowerShell)
python -m venv venv
.\venv\Scripts\Activate.ps1

# Install Python dependencies
pip install -r requirements.txt

# Copy environment template and configure values
Copy-Item .env.example .env

# Apply database migrations and seed warehouse topology + shuttle SH-001
python manage.py migrate --noinput
python manage.py seed_warehouse

# Start the development API server on http://127.0.0.1:8000
python manage.py runserver 127.0.0.1:8000 --noreload
```

Verify the API health check at `GET http://127.0.0.1:8000/health/` (`{"status": "ok", "message": "Warehouse API is running"}`).

---

## Frontend Setup (`warehouse-management-ui`)

Run from the root of this repository (`warehouse-management-ui`):

```powershell
git clone https://github.com/Rohit280309/warehouse-management-ui.git
cd warehouse-management-ui

# Install Node dependencies
npm install
```

Create `.env.local` in the `warehouse-management-ui` root pointing to your running backend API:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the local Vite development server on `http://localhost:5173`:

```powershell
npm run dev
```

For a local production build and preview:

```powershell
npm run build
npm run preview -- --host localhost --port 5173
```

---

## Environment Variables

### Frontend (`warehouse-management-ui/.env.local`)

| Variable | Description | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | Base URL for backend API requests in [`src/services/apiClient.ts`](src/services/apiClient.ts) | `http://localhost:8000` (local) / `https://<api-service>.onrender.com` (Vercel) |

### Backend ([`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api/blob/main/.env.example))

| Variable | Description | Default / Notes |
| --- | --- | --- |
| `SECRET_KEY` | Django cryptographic signing key | `"development-only-secret"` locally; use strong random secret in production |
| `DEBUG` | Enable Django debug mode (`True` / `False`) | `"False"` |
| `DJANGO_ALLOWED_HOSTS` | Comma-separated list of allowed hostnames | `127.0.0.1,localhost` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173` (set to Vercel `https://...` URL in production) |
| `DATABASE_URL` | PostgreSQL connection URL (takes precedence over `SQLITE_PATH` when set) | Unset locally; Neon `postgresql://...` URL in production |
| `DB_SSL_REQUIRE` | Enforce `sslmode=require` on PostgreSQL connections when not in `DATABASE_URL` | `False` (`True` recommended on hosted PostgreSQL) |
| `DB_CONN_MAX_AGE` | Persistent PostgreSQL connection age in seconds (`>= 0`) | `600` |
| `SQLITE_PATH` | SQLite file path used when `DATABASE_URL` is absent (relative paths resolve against `BASE_DIR`) | `./db.sqlite3` (`BASE_DIR / "db.sqlite3"`) |
| `BOOTSTRAP_ADMIN_USERNAME` | Username for idempotent initial `ADMIN` creation (`bootstrap_admin`) | Required only when running `bootstrap_admin` |
| `BOOTSTRAP_ADMIN_EMAIL` | Email for initial `ADMIN` account (`bootstrap_admin`) | Required only when running `bootstrap_admin` |
| `BOOTSTRAP_ADMIN_PASSWORD` | Password for initial `ADMIN` account (never logged or overwritten) | Required only when running `bootstrap_admin` |

### Playwright E2E Runner

| Variable | Description | Required |
| --- | --- | --- |
| `EVAL_ADMIN_USERNAME` / `EVAL_ADMIN_PASSWORD` | Credentials for an active `ADMIN` account | Yes |
| `EVAL_TECHNICIAN_USERNAME` / `EVAL_TECHNICIAN_PASSWORD` | Credentials for an active `TECHNICIAN` account | Yes |
| `EVAL_AUDITOR_USERNAME` / `EVAL_AUDITOR_PASSWORD` | Credentials for an active `AUDITOR` account | Yes |
| `UI_BASE_URL` / `BASE_URL` | Target frontend URL for Playwright `baseURL` | No (defaults to `http://localhost:5173`) |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Destination path for Playwright JSON report | No (defaults to `test-results/playwright-report.json`) |

---

## Database Migrations & Snapshots

Run from the `warehouse-management-api` repository root:

```powershell
# SQLite (default when DATABASE_URL is unset; custom path supported via $env:SQLITE_PATH)
python manage.py migrate --noinput
```

To record or update the daily `WarehouseHistory` occupancy snapshot (used by `/api/v1/warehouse/history/summary/` and the 7-day trend panel):

```powershell
# Snapshot for today
python manage.py create_warehouse_snapshot

# Or backfill/update a specific ISO date
python manage.py create_warehouse_snapshot --date 2026-12-01
```

---

## Demo Data & Accounts

1. **Warehouse Locations & Shuttle (`seed_warehouse`)**:
   Run `python manage.py seed_warehouse` in `warehouse-management-api` to idempotently create/update:
   - `25` `WarehouseLocation` records: `A1` (`TRANSFER`) and `A2`–`E5` (`24` `STORAGE` locations).
   - Default `Shuttle` record `SH-001` (`status="IDLE"`, `battery_percentage=100`).

2. **Initial Admin Account (`bootstrap_admin`)**:
   Public self-registration is intentionally not implemented. To bootstrap the initial administrator without interactive shell access:
   ```powershell
   $env:BOOTSTRAP_ADMIN_USERNAME = "<admin-username>"
   $env:BOOTSTRAP_ADMIN_EMAIL = "<admin-email>"
   $env:BOOTSTRAP_ADMIN_PASSWORD = "<strong-password>"
   python manage.py bootstrap_admin
   ```
   `bootstrap_admin` validates that all three `BOOTSTRAP_ADMIN_*` variables are set, creates the user with `role="ADMIN"`, `is_staff=True`, and `is_superuser=True` using Django password hashing, skips safely if the username already exists without overwriting existing passwords, and never prints secrets to logs.

3. **Evaluator Role Accounts (`ADMIN`, `TECHNICIAN`, `AUDITOR`)**:
   - No default passwords are stored in documentation or source code.
   - Sign in with the provisioned `ADMIN` account to create or manage `TECHNICIAN` and `AUDITOR` accounts via **Users (`/users`)**, or supply pre-provisioned active accounts for all three roles through the six `EVAL_*` environment variables when running Playwright evaluation suites.

---

## Running Tests

### Backend Tests (`warehouse-management-api`)

Run from the `warehouse-management-api` root:

```powershell
python manage.py check
python manage.py test
```

Backend test suites reside in `apps/accounts/tests.py`, `apps/warehouse/tests.py`, `apps/pallets/tests.py`, `apps/shuttle/tests.py`, and `apps/dashboard/tests.py`.

### Frontend Lint, Type-Check & Build (`warehouse-management-ui`)

Run from the `warehouse-management-ui` root:

```powershell
npm run lint
npm run build
```

(`package.json` defines `dev`, `build`, `lint`, `preview`, and `test`; use `npm run dev` or `npm run preview` to serve locally.)

### Frontend E2E Tests (Playwright + Chromium)

[`playwright.config.ts`](playwright.config.ts) does not configure `webServer`, so ensure the backend API and frontend server (`npm run dev` or `npm run preview -- --host localhost --port 5173`) are running, set the six `EVAL_*` environment variables (and optionally `UI_BASE_URL` / `PLAYWRIGHT_JSON_OUTPUT_FILE`), and run from the `warehouse-management-ui` root:

```powershell
# One-time Chromium browser install (if not already installed)
npx playwright install chromium

# Run noninteractive E2E test suite
npm test
```

Playwright writes its JSON report to `test-results/playwright-report.json` (or the path in `PLAYWRIGHT_JSON_OUTPUT_FILE`).

E2E specs in [`e2e/`](e2e/):
- [`e2e/auth-rbac.spec.ts`](e2e/auth-rbac.spec.ts): Admin/Technician/Auditor logins, unauthenticated redirects, invalid login alerts, `/users` access denial, and Auditor read-only controls.
- [`e2e/user-management.spec.ts`](e2e/user-management.spec.ts): Admin user creation, role update, password reset, self-deactivation guard, and account deactivation.
- [`e2e/warehouse-pallet-ops.spec.ts`](e2e/warehouse-pallet-ops.spec.ts): Technician pallet load into an empty bay and unload back to `A1`.
- [`e2e/cross-session-sync.spec.ts`](e2e/cross-session-sync.spec.ts): Dual independent browser contexts verifying Admin observes Technician load and unload within 5 seconds via live polling.
- [`e2e/pagination.spec.ts`](e2e/pagination.spec.ts): Pallets and Movement History multi-page navigation, page-size changes, server sorting triggers, and page reset on filter changes.

---

## API Overview

All endpoints except `/health/`, `/api/v1/auth/login/`, and `/api/v1/auth/refresh/` require `Authorization: Bearer <access_token>`.

| Endpoint | Methods | Access | Purpose |
| --- | --- | --- | --- |
| `/health/` | `GET` | Public | API health check |
| `/api/v1/auth/login/` | `POST` | Public | Exchange credentials for `access`, `refresh`, and `user` |
| `/api/v1/auth/refresh/` | `POST` | Public | Refresh expired `access` JWT |
| `/api/v1/auth/me/` | `GET` | Authenticated | Return current user profile |
| `/api/v1/auth/users/` | `GET`, `POST` | `ADMIN` | List or create operator accounts (unpaginated) |
| `/api/v1/auth/users/<uuid:pk>/` | `GET`, `PATCH`, `PUT`, `DELETE` | `ADMIN` | Retrieve/update user details, role, password, or `is_active` *(UI uses `PATCH` only; `DELETE` is not restricted server-side)* |
| `/api/v1/warehouse/locations/` | `GET` | Authenticated | List all 25 locations (`A1`–`E5`) with nested occupied pallet |
| `/api/v1/warehouse/locations/available/` | `GET` | Authenticated | List empty `STORAGE` locations |
| `/api/v1/warehouse/locations/occupied/` | `GET` | Authenticated | List occupied `STORAGE` locations |
| `/api/v1/warehouse/locations/<code>/` | `GET` | Authenticated | Retrieve single bay by code (case-insensitive) |
| `/api/v1/warehouse/history/` | `GET` | Authenticated | Latest 7 daily `WarehouseHistory` snapshots |
| `/api/v1/warehouse/history/summary/` | `GET` | Authenticated | Live occupancy + 7-day snapshots and comparison metrics |
| `/api/v1/pallets/` | `GET` | Authenticated | Paginated pallets (`?q=`, `?in_warehouse=`, `?ordering=`, `?page=`, `?page_size=1..100`) + `summary` |
| `/api/v1/pallets/<uuid:id>/` | `GET` | Authenticated | Pallet details and movement history |
| `/api/v1/pallets/load/` | `POST` | `ADMIN`, `TECHNICIAN` | Load new pallet from `A1` into an available bay |
| `/api/v1/pallets/unload/` | `POST` | `ADMIN`, `TECHNICIAN` | Unload stored pallet back to `A1` |
| `/api/v1/pallets/movements/` | `GET` | Authenticated | Paginated movement history (`?pallet_id=`, `?shuttle_id=`, `?operation=`, `?pallet_number=`, `?shuttle_identifier=`, `?operator=`, `?date_from=`, `?date_to=`, `?ordering=`, `?page=`, `?page_size=1..100`) + `summary` |
| `/api/v1/shuttle/` | `GET` | Authenticated | List shuttles |
| `/api/v1/shuttle/<uuid:id>/` | `GET` | Authenticated | Retrieve shuttle details |
| `/api/v1/shuttle/<uuid:id>/status/` | `PATCH` | `ADMIN` | Update shuttle `status` (`IDLE`, `BUSY`, `OFFLINE`) |
| `/api/v1/shuttle/<uuid:id>/battery/` | `PATCH` | `ADMIN` | Update `battery_percentage` (`0`–`100`) |
| `/api/v1/dashboard/` | `GET` | Authenticated | Overview KPIs, primary shuttle summary, and recent movements (`?limit=1..50`) |
| `/api/v1/dashboard/recent-movements/` | `GET` | Authenticated | Recent movement entries (`?limit=1..50`) |
| `/api/v1/dashboard/occupancy/` | `GET` | Authenticated | Storage occupancy metrics (excludes `A1`) |
| `/api/v1/dashboard/shuttle/` | `GET` | Authenticated | Primary shuttle and full `shuttles` list |

---

## Deployment Instructions (Vercel + Render + Neon)

Production separates the static SPA, Django REST API, and PostgreSQL database:

### 1. Database — Neon PostgreSQL

1. Create a Neon project and database, then copy the pooled/direct `postgresql://` connection string (with `?sslmode=require`).
2. `DATABASE_URL` takes precedence over `SQLITE_PATH` in [`config/settings.py`](https://github.com/Rohit280309/warehouse-management-api/blob/main/config/settings.py). Setting `DB_SSL_REQUIRE=True` additionally ensures SSL is required if the query parameter is omitted.

### 2. Backend — Render Web Service (Gunicorn)

1. Deploy the [`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api) repository as a Python Web Service on Render.
2. **Build Command**:
   ```bash
   pip install -r requirements.txt && pip install gunicorn
   ```
   *(If you add `gunicorn` to `requirements.txt`, `pip install -r requirements.txt` alone is sufficient.)*
3. **Start Command** *(chains idempotent migrations, warehouse seeding, and initial admin bootstrap before Gunicorn—useful on Render Free where Shell access is unavailable)*:
   ```bash
   python manage.py migrate --noinput && python manage.py seed_warehouse && python manage.py bootstrap_admin && gunicorn config.wsgi:application
   ```
4. **Render Environment Variables**:
   - `SECRET_KEY`: strong random secret
   - `DEBUG`: `False`
   - `DJANGO_ALLOWED_HOSTS`: `<your-render-service>.onrender.com`
   - `CORS_ALLOWED_ORIGINS`: `https://<your-vercel-app>.vercel.app`
   - `DATABASE_URL`: Neon PostgreSQL connection URL
   - `DB_SSL_REQUIRE`: `True`
   - `DB_CONN_MAX_AGE`: `600`
   - `BOOTSTRAP_ADMIN_USERNAME`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_PASSWORD`

### 3. Frontend — Vercel

1. Import the [`warehouse-management-ui`](https://github.com/Rohit280309/warehouse-management-ui) repository in Vercel (Vite framework preset, output directory `dist`).
2. Set the Vercel Environment Variable:
   - `VITE_API_BASE_URL`: `https://<your-render-service>.onrender.com`
3. Configure SPA route fallback so direct browser loads or refreshes on client routes (`/login`, `/warehouse`, `/pallets`, `/shuttle`, `/movement-history`, `/users`) serve `/index.html` via a `vercel.json` at the UI repository root:
   ```json
   {
     "rewrites": [
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```

### 4. Free-Tier Hosting Considerations

- **Render Free Tier**: Spins down web services after inactivity, causing an initial **cold-start delay** (tens of seconds) on the first request after idle periods, and does not provide an interactive Shell tab.
- **Neon Free Tier**: Suspends compute after inactivity, adding brief wake-up latency on the first query after idle periods.
- **Snapshots & Token Revocation**: Daily `WarehouseHistory` snapshots rely on scheduled execution of `python manage.py create_warehouse_snapshot` (via an external scheduler or cron job); JWT sign-out clears client tokens locally without server-side refresh-token blacklisting.
