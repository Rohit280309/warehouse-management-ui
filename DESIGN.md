# Warehouse Management System — Frontend Technical Design (`warehouse-management-ui`)

## 1. Application Architecture

`warehouse-management-ui` is a React `19.3.1` + TypeScript `~6.0.3` single-page application bundled with Vite `7.3.8`. It consumes the companion Django REST backend ([`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api)) and separates routing, authentication state, screen data hooks, typed API services, and UI presentation into clear layers under `src/`.

### Entry Point & Provider Hierarchy

1. [`src/main.tsx`](src/main.tsx) imports global design tokens from [`src/index.css`](src/index.css) and mounts `<StrictMode><App /></StrictMode>`.
2. [`src/App.tsx`](src/App.tsx) composes the root tree:
   - `BrowserRouter` (`react-router-dom`) for client-side routing.
   - [`AuthProvider`](src/context/AuthProvider.tsx) for JWT session restoration, login/logout, and role evaluation.
   - `AppRoutes` containing [`PublicOnlyRoute`](src/components/auth/RouteGuards.tsx), [`RequireAuth`](src/components/auth/RouteGuards.tsx), `AuthenticatedShell`, and per-route [`RoleGuard`](src/components/auth/RouteGuards.tsx) wrappers.
   - `Toaster` (`sonner`, `position="top-right"`) for mutation feedback notifications.
   - `TooltipProvider` inside [`AppLayout`](src/components/layout/AppLayout.tsx) for collapsed sidebar tooltips.

### Directory & Component Structure

- [`src/pages/`](src/pages/): Route-level pages (`LoginPage`, `DashboardPage`, `WarehousePage`, `PalletsPage`, `ShuttlePage`, `MovementHistoryPage`, `UsersPage`, `AccessDeniedPage`).
- [`src/hooks/`](src/hooks/): Domain state hooks (`useWarehouseData`, `useDashboardData`, `usePalletsData`, `useShuttlesData`, `useMovementHistoryData`, `useUsersData`), `useAuth`, and [`useVisibilityPolling`](src/hooks/useVisibilityPolling.ts).
- [`src/services/`](src/services/): [`apiClient.ts`](src/services/apiClient.ts), [`tokenStorage.ts`](src/services/tokenStorage.ts), and resource-scoped services (`authService`, `dashboardService`, `warehouseService`, `palletService`, `shuttleService`, `userService`).
- [`src/components/layout/`](src/components/layout/): Application shell (`AppLayout`, `Sidebar`, `Header`, `PageHeader`).
- [`src/components/common/`](src/components/common/) & [`src/components/ui/`](src/components/ui/): Shared domain widgets (`KpiCard`, `StatusBadge`) and Radix/Shadcn UI primitives.
- Domain component folders (`dashboard/`, `warehouse/`, `pallets/`, `shuttle/`, `movements/`, `users/`): Feature-specific tables, filter bars, KPI cards, dialogs, detail sheets, and loading skeletons.
- [`src/config/navigation.ts`](src/config/navigation.ts), [`src/types/`](src/types/), [`src/lib/formatters.ts`](src/lib/formatters.ts): Centralized route metadata, strict TypeScript interfaces matching API contracts, and shared date/percentage/reference formatters.

```mermaid
flowchart TD
    Main["src/main.tsx"] --> App["App.tsx (BrowserRouter + AuthProvider + Toaster)"]
    App --> Guards["RouteGuards (PublicOnlyRoute / RequireAuth / RoleGuard)"]
    Guards --> Shell["AppLayout (Sidebar + Header + PageHeader)"]
    Shell --> Pages["Domain Pages (src/pages/*)"]
    Pages --> Hooks["Data & Polling Hooks (src/hooks/*)"]
    Hooks --> Services["Typed API Services (src/services/*)"]
    Services --> Client["apiClient.ts + tokenStorage.ts"]
    Client --> API["warehouse-management-api (/api/v1/*)"]
```

---

## 2. Authentication and Session Management

Authentication is coordinated across [`src/services/tokenStorage.ts`](src/services/tokenStorage.ts), [`src/services/apiClient.ts`](src/services/apiClient.ts), [`src/services/authService.ts`](src/services/authService.ts), and [`src/context/AuthProvider.tsx`](src/context/AuthProvider.tsx).

### Token Storage Model

- **Access Token (In-Memory Only)**: Stored in a module-scoped variable (`inMemoryAccessToken`) in [`tokenStorage.ts`](src/services/tokenStorage.ts). Because it is never persisted to `localStorage` or `sessionStorage`, page reloads require re-acquiring a fresh access token via the refresh flow.
- **Refresh Token (`localStorage`)**: Persisted under key `wms_refresh_token` (`REFRESH_STORAGE_EVENT_KEY`), enabling session restoration across reloads and cross-tab session coordination.
- **Session Epoch (`sessionEpoch`)**: A monotonic counter incremented on `startAuthenticatedSession()` and `clearInMemorySession()`. Async refresh and sign-in handlers capture `startEpoch` before awaiting network I/O and abort if `getSessionEpoch() !== startEpoch`.

### Startup Restoration, Automatic Refresh & Cross-Tab Synchronization

1. **Login**: `AuthProvider.login()` calls `POST /api/v1/auth/login/` (`skipAuth: true`), writes tokens via `startAuthenticatedSession(access, refresh)`, then fetches `GET /api/v1/auth/me/`. If `logout()` interrupts login before `/me/` resolves (`sessionEpoch` changes), tokens are not left active.
2. **Startup Restoration**: If `getRefreshToken()` exists at mount, `AuthProvider` sets `isInitializing = true`, runs `refreshSessionAccessToken()`, and loads `/api/v1/auth/me/`.
3. **Concurrent `401` Deduplication & Web Locks**:
   - In [`apiClient.ts`](src/services/apiClient.ts), `refreshSessionAccessToken()` deduplicates concurrent refreshes in the same tab via `activeRefresh` (keyed by `epoch`).
   - Cross-tab refresh calls are serialized through `navigator.locks.request('wms_token_refresh_lock', ...)` when the Web Locks API is available.
   - Inside the lock, `refreshSessionAccessToken()` re-reads `getRefreshToken()` from `localStorage` so if another tab already rotated the refresh token, the waiting tab uses the newest token rather than replaying a stale one.
   - Before initiating a refresh on a `401` response, `apiRequest` also compares `getAccessToken()` against `sentAccessToken`; if another request already updated the in-memory access token while the request was in flight, it retries once immediately with the newer token.
4. **Cross-Tab Storage Sync**: `AuthProvider` listens for `window` `storage` events on `wms_refresh_token` to sign out open tabs when another tab clears the refresh token or restore the user session when another tab logs in.
5. **Invalid Tokens vs. Transient Outages**:
   - `400` or `401` from `/api/v1/auth/refresh/` triggers `clearTokens()` and invokes `unauthorizedHandler` (`logout()`), redirecting to `/login`.
   - `403`, `5xx`, or network failures return `status: 'transient_error'` without wiping `localStorage`. During startup restoration, `RequireAuth` displays `SessionRecoveryScreen` (`Retry connection` / `Sign in again`); during active requests, `apiRequest` throws an `ApiError` (`503`) so transient backend restarts or cold starts do not force premature sign-out.

```mermaid
sequenceDiagram
    participant UI as Page / Hook
    participant Client as apiClient.ts
    participant Store as tokenStorage.ts
    participant Lock as navigator.locks
    participant API as Django Auth API

    UI->>Client: apiRequest("/api/v1/...")
    Client->>Store: getAccessToken()
    Client->>API: fetch with Bearer access token
    API-->>Client: 401 Unauthorized
    Client->>Client: Check if access token rotated while in flight
    Client->>Lock: Request "wms_token_refresh_lock"
    Lock->>Store: Re-read latest refresh token + capture sessionEpoch
    Lock->>API: POST /api/v1/auth/refresh/
    alt 200 OK & sessionEpoch unchanged
        API-->>Lock: new access (+ rotated refresh)
        Lock->>Store: setTokens(...)
        Lock-->>Client: status: "success"
        Client->>API: Retry original request once
    else 400 / 401 Invalid token
        API-->>Lock: 401 / 400
        Lock->>Store: clearTokens() + unauthorizedHandler()
        Lock-->>Client: status: "invalid"
    else 5xx / Network error
        Lock-->>Client: status: "transient_error" (preserve refresh token)
    end
```

### Security Limitations

- Storing refresh tokens in `localStorage` leaves them accessible to JavaScript under an XSS vulnerability (unlike `HttpOnly` cookies).
- `logout()` clears client memory and `localStorage` locally; because the backend does not expose a token-blacklisting logout endpoint, an unexpired JWT remains valid until natural expiration.

---

## 3. Routing and Role-Based Access Control

Routes and navigation metadata are declared centrally in [`src/config/navigation.ts`](src/config/navigation.ts) (`SIDEBAR_NAV_ITEMS`) and mounted in [`src/App.tsx`](src/App.tsx):

| Route | Component | Allowed Roles | Read-Only Role(s) |
| --- | --- | --- | --- |
| `/login` | [`LoginPage`](src/pages/LoginPage.tsx) (`PublicOnlyRoute`) | Unauthenticated | — |
| `/` | [`DashboardPage`](src/pages/DashboardPage.tsx) | `ADMIN`, `TECHNICIAN`, `AUDITOR` | — |
| `/warehouse` | [`WarehousePage`](src/pages/WarehousePage.tsx) | `ADMIN`, `TECHNICIAN`, `AUDITOR` | UI disables Load/Unload for `AUDITOR` |
| `/pallets` | [`PalletsPage`](src/pages/PalletsPage.tsx) | `ADMIN`, `TECHNICIAN`, `AUDITOR` | `AUDITOR` |
| `/shuttle` | [`ShuttlePage`](src/pages/ShuttlePage.tsx) | `ADMIN`, `TECHNICIAN`, `AUDITOR` | `AUDITOR` (also `TECHNICIAN` cannot mutate shuttle) |
| `/movement-history` | [`MovementHistoryPage`](src/pages/MovementHistoryPage.tsx) | `ADMIN`, `TECHNICIAN`, `AUDITOR` | `AUDITOR` |
| `/users` | [`UsersPage`](src/pages/UsersPage.tsx) | `ADMIN` | — |
| `*` | `<Navigate to="/" replace />` | Authenticated | — |

### Guard & Capability Enforcement

- **Public & Auth Wrappers**: [`PublicOnlyRoute`](src/components/auth/RouteGuards.tsx) redirects signed-in users away from `/login` back to their attempted route (`location.state.from`) or `/`. [`RequireAuth`](src/components/auth/RouteGuards.tsx) renders `SessionLoadingScreen` while `isInitializing` is true, `SessionRecoveryScreen` if startup refresh failed transiently, or redirects unauthenticated visitors to `/login`.
- **Route Role Guard**: Every app route inside `AuthenticatedShell` is wrapped with `<RoleGuard allowedRoles={item.allowedRoles}>`, rendering [`AccessDeniedPage`](src/pages/AccessDeniedPage.tsx) when an unauthorized user visits `/users` directly.
- **Navigation & Action Visibility**: `getNavItemsForRole(user.role)` omits `/users` for non-Admins, while `isNavItemReadOnlyForRole` displays a subtle eye indicator in [`Sidebar.tsx`](src/components/layout/Sidebar.tsx) for `AUDITOR` across `Pallets`, `Shuttle`, and `Movement History`. Pages derive capabilities via `hasRole(...)`:
  - `ADMIN` & `TECHNICIAN`: `canOperate` enabled on Warehouse and Pallets (`Load Pallet`, `Unload`).
  - `AUDITOR`: `Read-only access` badge displayed; load/unload and shuttle controls are hidden or omitted.
  - `ADMIN` only: Shuttle status/battery edits (`ShuttlePage`) and `/users` management (`UsersPage` + UX guards blocking self-deactivation, last-active-admin deactivation, and last-active-admin role demotion in [`useUsersData.ts`](src/hooks/useUsersData.ts)).

> **Security Boundary Note**: Frontend guards, disabled controls, and `useUsersData` safety checks govern UI presentation and accidental operator mistakes only. Backend DRF permission classes (`IsAuthenticated`, `IsAdminOrTechnician`, `IsAdmin` in [`warehouse-management-api`](https://github.com/Rohit280309/warehouse-management-api)) are the actual authorization boundary. As noted in the backend `DESIGN.md`, `UserDetailView` currently inherits `RetrieveUpdateDestroyAPIView` and does not block `DELETE` or last-active-admin mutations server-side.

---

## 4. API Integration Architecture

All HTTP communication flows through [`apiRequest`](src/services/apiClient.ts) rather than direct `fetch()` calls inside components:

- **Base URL Configuration**: Reads `import.meta.env.VITE_API_BASE_URL` (trailing slashes stripped; falls back to same-origin relative paths when unset).
- **Origin Guard**: `resolveRequestTarget()` validates resolved URLs against `getTrustedApiOrigin()`. Authenticated requests (`!skipAuth`) targeting external origins throw `ApiError('Refusing to send authentication credentials to an external URL.', 0)` and strip `Authorization` headers.
- **Serialization & Headers**: Automatically sets `Content-Type: application/json` and stringifies object bodies while leaving raw `FormData`, `Blob`, `URLSearchParams`, `ArrayBuffer`, and string payloads untouched. Attaches `Authorization: Bearer <token>` when authenticated.
- **Response & Error Normalization**: `parseErrorPayload()` parses DRF `non_field_errors`, `detail`, and per-field error maps into structured `ApiError(message, status, { code, fieldErrors })` instances so dialogs and banners can display clear messages.
- **Resource Services**:
  - [`authService.ts`](src/services/authService.ts): `login`, `refreshToken`, `getCurrentUser`.
  - [`dashboardService.ts`](src/services/dashboardService.ts): `getOverview`, `getShuttleSummary`, `getRecentMovements`, `getOccupancy`, `getWarehouseHistorySummary`.
  - [`warehouseService.ts`](src/services/warehouseService.ts): `getLocations`, `getAvailableLocations`, `getLocationDetail`.
  - [`palletService.ts`](src/services/palletService.ts): `getPallets` (paginated + `summary`), `getPalletDetail`, `getMovements` (paginated + `summary`), `loadPallet`, `unloadPallet`.
  - [`shuttleService.ts`](src/services/shuttleService.ts): `getShuttles`, `getShuttleDetail`, `updateShuttleStatus`, `updateShuttleBattery`.
  - [`userService.ts`](src/services/userService.ts): `getUsers`, `createUser`, `updateUser` (`PATCH` only).

---

## 5. State Management and Data Fetching

Application state is organized around per-screen custom hooks in [`src/hooks/`](src/hooks/) backed by React `useState`, `useEffect`, `useMemo`, `useCallback`, and `useRef` (no external global store library is used):

- **Initial Load vs. Background Refresh**: Hooks maintain separate `isLoading` (first load / skeleton trigger) and `isRefreshing` (manual Refresh button spinner) flags, while keeping `lastUpdatedAt` for header timestamps and preserving previously fetched data when `error` occurs after initial data is loaded.
- **In-Flight Cancellation**: Every fetch `useEffect` creates an `AbortController` passed through the service layer to `fetch(..., { signal })` and aborts on unmount or parameter change.
- **Pagination, Filtering & Ordering**:
  - [`usePalletsData.ts`](src/hooks/usePalletsData.ts): Debounces search text (`250 ms`), tracks `statusFilter`, `page`, `pageSize` (default `10`), and `ordering` (default `-created_at`), passes query parameters to `GET /api/v1/pallets/`, reads `count`, `results`, and global `summary`, and resets out-of-range `404` page requests back to page `1`.
  - [`useMovementHistoryData.ts`](src/hooks/useMovementHistoryData.ts): Debounces `palletNumber` (`250 ms`), tracks `operation`, `shuttleIdentifier`, `operator`, `dateFrom`, `dateTo`, `page`, `pageSize` (default `10`), and `ordering` (default `-created_at`), forwards filters to `GET /api/v1/pallets/movements/`, consumes backend `summary` (`total`, `load_count`, `unload_count`, `today_count`, `shuttle_options`, `operator_options`), and resets `404` out-of-range pages to `1`.
  - [`useUsersData.ts`](src/hooks/useUsersData.ts): Fetches full user list and performs summary computation, search, role filtering, sorting, and table pagination client-side.

### Polling & Refresh Strategy

| Screen / Hook | Refresh Strategy | Interval / Details |
| --- | --- | --- |
| Warehouse ([`useWarehouseData.ts`](src/hooks/useWarehouseData.ts)) | Visibility-aware polling + mutation/manual refresh | **3,000 ms** via `useVisibilityPolling` |
| Dashboard ([`useDashboardData.ts`](src/hooks/useDashboardData.ts)) | Visibility-aware polling + mutation/manual refresh | **5,000 ms** via `useVisibilityPolling` |
| Pallets ([`usePalletsData.ts`](src/hooks/usePalletsData.ts)) | Manual & post-mutation refresh | No polling (`reloadCounter` on mutation/filter/page/manual refresh) |
| Shuttle ([`useShuttlesData.ts`](src/hooks/useShuttlesData.ts)) | Manual & post-mutation refresh | No polling |
| Movement History ([`useMovementHistoryData.ts`](src/hooks/useMovementHistoryData.ts)) | Manual refresh | No polling |
| Users ([`useUsersData.ts`](src/hooks/useUsersData.ts)) | Manual & post-mutation refresh | No polling |

Key guarantees implemented by [`useVisibilityPolling.ts`](src/hooks/useVisibilityPolling.ts) and the polling hooks:

- **Visibility Pausing & Instant Resume**: Uses `setTimeout` chaining rather than `setInterval`. Timers are cleared when `document.visibilityState === 'hidden'`; returning to `'visible'` triggers an immediate refresh (unless `isFetchingRef.current` is already `true`) and restarts the interval.
- **No Overlapping Requests**: Polling hooks track `isFetchingRef` plus a monotonic `activeRequestRef` ID (`finally` clears `isFetchingRef` only if `activeRequestRef.current === requestId`, preventing aborted fetches from clearing a newer request's lock).
- **No Skeleton Flicker on Refresh**: Background polls increment `reloadCounter` silently without flipping `isLoading` or `isRefreshing`. In `usePalletsData`, `hasCurrentDetailState` checks `detailAttempt` (excluding `reloadCounter`) so refreshing an open detail sheet updates its values without flashing loading skeletons.
- **Transient Error Preservation**: Background poll failures surface a non-blocking alert banner (`error` + existing data check) while retaining the previously rendered grid, KPIs, and selection state until a subsequent poll succeeds.

---

## 6. Feature Module Architecture

| Module | Page | Hook & Service(s) | Key Components & Flow |
| --- | --- | --- | --- |
| **Dashboard** | [`DashboardPage.tsx`](src/pages/DashboardPage.tsx) | `useDashboardData` -> `dashboardService` (`Promise.allSettled` for overview, shuttles, history) | Role-adapted subtitle, 4 `KpiCard` tiles, `WarehouseUtilizationCard`, `ShuttleStatusCard`, `HistoricalOccupancyCard` (Recharts bar chart), `RecentMovementsCard`, `RoleShortcutsCard`. |
| **Warehouse** | [`WarehousePage.tsx`](src/pages/WarehousePage.tsx) | `useWarehouseData` -> `warehouseService`, `dashboardService`, `palletService` | `WarehouseFiltersBar`, `WarehouseGrid` (5×5 grid highlighting `A1` transfer point vs `A2`–`E5`), `LocationDetailPanel` (sticky desktop side column + mobile `Sheet`), `LoadPalletDialog`, `UnloadPalletDialog`. Mutations force immediate `reloadCounter` refresh and update open pallet detail. |
| **Pallets** | [`PalletsPage.tsx`](src/pages/PalletsPage.tsx) | `usePalletsData` -> `palletService`, `warehouseService`, `dashboardService` | `PalletSummaryCards`, `PalletFiltersBar`, `PalletInventoryTable` (`@tanstack/react-table` v9 configured for server pagination/sorting when handlers are passed), `PalletDetailSheet` (movement timeline), `LoadPalletDialog`, `UnloadPalletDialog`. |
| **Shuttle** | [`ShuttlePage.tsx`](src/pages/ShuttlePage.tsx) | `useShuttlesData` -> `shuttleService`, `palletService` (`page_size: 15`) | `ShuttleSummaryCards`, `ShuttleTable`, `ShuttleDetailSheet` (recent movements for selected shuttle), Admin-only `UpdateShuttleStatusDialog` & `UpdateShuttleBatteryDialog`. |
| **Movement History** | [`MovementHistoryPage.tsx`](src/pages/MovementHistoryPage.tsx) | `useMovementHistoryData` -> `palletService` | `MovementSummaryCards`, `MovementFiltersBar`, `MovementHistoryTable` (TanStack Table v9 wired to server pagination & sorting), `MovementDetailSheet` (linked pallet detail loader). |
| **User Management** | [`UsersPage.tsx`](src/pages/UsersPage.tsx) | `useUsersData` -> `userService` | `UserSummaryCards`, `UsersTable` (search, role filter, TanStack pagination), `CreateUserDialog`, `EditUserDialog`, `ResetPasswordDialog`, `UserStatusDialog` (confirmation before activation/deactivation). |

---

## 7. UI and Design System

- **Tailwind CSS v4 & Design Tokens**: Configured via `@tailwindcss/vite` and `@import "shadcn/tailwind.css"` in [`src/index.css`](src/index.css) with OKLCH CSS variables (`--background`, `--foreground`, `--primary`, `--destructive`, `--border`, `--sidebar-*`, `--chart-1..5`) mapped into `@theme inline` alongside `@fontsource-variable/geist`.
- **Shadcn UI / Radix Primitives & Icons**: Built on `radix-ui` primitives wrapped under [`src/components/ui/`](src/components/ui/) (`Button`, `Card`, `Badge`, `Dialog`, `Sheet`, `DropdownMenu`, `Tooltip`, `Progress`, `Table`, `Breadcrumb`, `Skeleton`, `Input`, `Label`, `Avatar`), styled via `cn` (`clsx`/`tailwind-merge`) and `class-variance-authority`, with crisp `lucide-react` icons.
- **Data Tables & Charts**: `@tanstack/react-table` v9 (`createColumnHelper`, `createSortedRowModel`, `createPaginatedRowModel`, `useTable`) powers inventory, movement, and user tables. Server-paginated tables (`PalletInventoryTable`, `MovementHistoryTable`) render `getCoreRowModel().rows` when `onPageChange` is passed so 25/50-row pages are not clipped by TanStack's default 10-row client pagination state. `HistoricalOccupancyCard` uses `recharts` (`ResponsiveContainer`, `BarChart`).
- **Responsive Patterns**:
  - Desktop uses a sticky sidebar (`md:sticky md:top-0 md:h-screen`) collapsible between `w-60` and `w-16`; mobile (`< md`) hides the rail and opens `SidebarNavContent` inside a left-side `Sheet`.
  - `WarehousePage` pairs an 8-column map and 4-column sticky detail panel on `lg` screens, switching detail inspection to a right-side `Sheet` on smaller viewports via `window.matchMedia('(max-width: 1023px)')`.
- **Validation & Feedback**: Dialog forms validate required fields, positive quantities, and matching/minimum passwords locally before submission, render inline `role="alert"` banners for `ApiError` failures, disable submit buttons while requests are in flight, and confirm mutations with `sonner` toasts.

---

## 8. Testing Architecture

End-to-end tests use `@playwright/test` (`1.65.1`) configured in [`playwright.config.ts`](playwright.config.ts):

- **Configuration**:
  - Single Chromium desktop project (`projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]`).
  - Sequential single-worker execution (`fullyParallel: false`, `workers: 1`) to avoid concurrent cross-test DB/bay collisions (`30_000 ms` test timeout, `10_000 ms` assertion timeout, failure traces/screenshots/videos retained).
  - Resolves `baseURL` from `UI_BASE_URL` or `BASE_URL` (default `http://localhost:5173`).
  - Does **not** configure `webServer`, assuming the target API and UI servers are started externally.
  - Emits both `list` console output and JSON report output to `PLAYWRIGHT_JSON_OUTPUT_FILE` or `test-results/playwright-report.json`.
- **Helpers ([`e2e/helpers/`](e2e/helpers/))**:
  - [`env.ts`](e2e/helpers/env.ts): Strictly reads the six `EVAL_ADMIN_*`, `EVAL_TECHNICIAN_*`, and `EVAL_AUDITOR_*` variables without hardcoded fallback credentials.
  - [`auth.ts`](e2e/helpers/auth.ts): Reusable UI sign-in (`signInViaUi`) and sign-out (`signOutViaUi`).
  - [`warehouse.ts`](e2e/helpers/warehouse.ts): Deterministic empty-bay discovery (`ensureEmptyStorageBay`), UI pallet load/unload helpers, and `finally`-block cleanup (`cleanupOccupiedBayViaUi`).
- **E2E Spec Coverage ([`e2e/`](e2e/))**:
  - [`e2e/auth-rbac.spec.ts`](e2e/auth-rbac.spec.ts): Role logins (`ADMIN`, `TECHNICIAN`, `AUDITOR`), unauthenticated redirects, invalid credentials alert, `/users` denial, and Auditor read-only verification.
  - [`e2e/user-management.spec.ts`](e2e/user-management.spec.ts): Admin user creation, role update to Auditor, password reset, self-deactivation disabled check, and account deactivation (plus status toggle cleanup).
  - [`e2e/warehouse-pallet-ops.spec.ts`](e2e/warehouse-pallet-ops.spec.ts): Desktop fixed-sidebar scroll check, Technician UI pallet load into an initially empty bay, and unload back to `A1`.
  - [`e2e/cross-session-sync.spec.ts`](e2e/cross-session-sync.spec.ts): Spawns two independent Playwright `browser.newContext()` sessions (Admin and Technician) and verifies Admin observes Technician load and unload updates in both grid cell attributes and location details within 5 seconds via live polling.
  - [`e2e/pagination.spec.ts`](e2e/pagination.spec.ts): Signs in via UI against the live backend and uses `page.route` interception on `/api/v1/pallets/` (25 pallets) and `/api/v1/pallets/movements/` (24 movements) to deterministically test multi-page traversal, `Rows per page` (`10` vs `25`), server `ordering` parameters, and filter-triggered reset to `page=1` regardless of DB seed volume.
- **Configured Commands ([`package.json`](package.json))**:
  - `npm run lint` — ESLint (`eslint .`)
  - `npm run build` — TypeScript check + Vite bundle (`tsc -b && vite build`)
  - `npm test` — Noninteractive Playwright suite (`playwright test`)

---

## 9. Engineering Decisions and Trade-offs

| Decision | Trade-off & Rationale |
| --- | --- |
| **Centralized [`apiClient.ts`](src/services/apiClient.ts)** | Avoids duplicated `fetch` boilerplate across 6 services, enforces trusted-origin checks before attaching Bearer headers, and normalizes DRF validation errors into `ApiError`. |
| **In-memory Access JWT + `localStorage` Refresh JWT** | Keeps short-lived access tokens out of persistent storage while supporting reloads and multi-tab sessions without cross-domain cookie/CORS coupling; trades off vulnerability of `localStorage` refresh tokens to XSS. |
| **Web Locks + `sessionEpoch` on Refresh** | Eliminates duplicate refresh races across tabs when refresh token rotation is active and prevents slow network refreshes from resurrecting a logged-out session; falls back safely when `navigator.locks` is unavailable. |
| **Visibility-Aware Polling (3s / 5s) vs. WebSockets** | Meets the `< 5s` cross-session warehouse synchronization requirement without ASGI, Redis, or WebSocket infrastructure, while pausing timers on hidden tabs and keeping non-live screens manual-refresh to reduce unnecessary traffic. |
| **Page -> Hook -> Service Layering** | Keeps page JSX focused on layout and dialog state while isolating fetch lifecycles, `AbortController` cleanup, and request serialization inside hooks and typed service modules. |
| **Server Pagination on Pallets & Movements; Client-Side on Users** | Bounds payload size and returns global `summary` aggregates for growing pallet and audit movement logs (`StandardResultsPagination`), while keeping small user rosters responsive without extra API pagination complexity until user volume warrants it. |
| **UI RBAC Guards Paired with Backend DRF Permissions** | Improves operator safety and UX (hiding inaccessible actions, preventing accidental self/last-admin lockouts in `UsersPage`) while relying on backend API enforcement as the security boundary. |

### Known Limitations & Future Improvements

- **Vercel Deep-Link Routing**: Client-side routing via `BrowserRouter` requires SPA fallback rewrites (`/(.*) -> /index.html` via `vercel.json`) in static hosting so page reloads on nested routes do not 404.
- **No Dedicated Frontend Unit Test Runner in `package.json`**: Automated repository tests target Chromium E2E workflows (`npm test`) plus static `tsc -b` and `eslint .`; adding Vitest/Testing Library scripts inside `package.json` would allow in-repo hook unit tests without external harnesses.
- **Bundle Chunk Size & Token Blacklisting**: Production builds currently emit a single large JS bundle (`> 500 kB` Vite chunking notice) that could be code-split with lazy route imports; adding a backend logout blacklist endpoint would allow `AuthProvider.logout()` to revoke refresh tokens server-side.
