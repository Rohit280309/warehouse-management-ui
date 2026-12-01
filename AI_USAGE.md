# AI Usage Documentation

This document records where and how AI coding assistance was used across the design, implementation, stabilization, testing, and documentation of the Warehouse Management System (`warehouse-management-api` and `warehouse-management-ui`), along with human review checks and observed verification results.

---

## 1. AI Tools Used

- **Antigravity AI Coding Assistant**: Used interactively for codebase exploration, architectural alignment, TypeScript/React UI development, authentication edge-case auditing, polling strategy implementation, Playwright E2E test authoring, verification execution, and documentation drafting.

---

## 2. Areas Where AI Assistance Was Used

1. **Authentication & Session Hardening (`warehouse-management-ui`)**
   - Diagnosing and resolving edge cases in [`apiClient.ts`](warehouse-management-ui/src/services/apiClient.ts), [`tokenStorage.ts`](warehouse-management-ui/src/services/tokenStorage.ts), and [`AuthProvider.tsx`](warehouse-management-ui/src/context/AuthProvider.tsx).
   - Aligning HTTP status handling, cross-tab token refresh synchronization, `FormData` upload compatibility, and logout race protection.

2. **Six Frontend Operational Modules (`warehouse-management-ui`)**
   - Implementing consistent Shadcn UI + Tailwind CSS screens from inspected Django serializers and views across:
     - Dashboard (`DashboardPage` + KPI/shuttle/utilization/movements/history cards)
     - Warehouse (`WarehousePage` + 5×5 `WarehouseGrid`, `LocationDetailPanel`, `LoadPalletDialog`, `UnloadPalletDialog`)
     - Pallets (`PalletsPage` + TanStack Table inventory, filters, `PalletDetailSheet`)
     - Shuttle (`ShuttlePage` + fleet summary, `ShuttleTable`, status/battery dialogs, detail sheet)
     - Movement History (`MovementHistoryPage` + read-only audit table, multi-field filters, detail sheet)
     - User Management (`UsersPage` + `UsersTable`, create/edit/reset-password/status dialogs, admin safety guards)

3. **Data Refresh & Polling Strategy**
   - Designing and integrating the shared [`useVisibilityPolling.ts`](warehouse-management-ui/src/hooks/useVisibilityPolling.ts) hook into `useWarehouseData`, `useDashboardData`, and `usePalletsData` while keeping Shuttle, Movement History, and Users manual-refresh only.

4. **End-to-End & Automated Verification**
   - Configuring [`playwright.config.ts`](warehouse-management-ui/playwright.config.ts), `npm test`, stable `data-testid` attributes, and E2E test suites in [`e2e/`](warehouse-management-ui/e2e/) including two-context cross-session warehouse sync testing.
   - Writing Node verification harnesses (`node --test`) for auth, UI components, and hook polling timers.

5. **Technical Documentation**
   - Drafting [`README.md`](README.md), [`warehouse-management-api/DESIGN.md`](warehouse-management-api/DESIGN.md), and this `AI_USAGE.md` strictly from inspected source files and executed command outputs.

---

## 3. Examples of Generated Suggestions

- **Cross-Tab Refresh Synchronization & Logout Race Prevention**: AI suggested serializing refresh requests across browser tabs via the Web Locks API (`navigator.locks.request('wms_token_refresh_lock', ...)`), re-reading the latest refresh token from `localStorage` inside the lock, and tracking a monotonic `sessionEpoch` counter so any in-flight refresh or `/me/` request that settles after `logout()` cannot restore stale credentials.
- **Status Classification & Same-Origin Guard**: AI proposed distinguishing invalid token responses (`400`/`401`) from permission errors (`403`) and server/network failures (`5xx`/TypeError) so temporary outages preserve tokens and allow retry, plus checking URL origins (`isTrustedOrigin`) before attaching `Authorization` headers.
- **Reusable Visibility-Aware Polling Hook**: AI extracted a shared `useVisibilityPolling` hook built on a resettable `setTimeout` (`resetKey`), `document.visibilityState === 'hidden'` pause + immediate `'visible'` refresh, `isFetchingRef` overlap guard, and `AbortController` unmount cleanup instead of duplicating intervals across hooks.
- **Deterministic Dual-Context Playwright E2E Workflow**: AI proposed isolating Playwright data by dynamically selecting/clearing empty storage bays (`E4`, `E5`), generating timestamped unique `pallet_number`/`barcode` values and usernames, and racing login alerts against dashboard navigation for immediate failure diagnostics.

---

## 4. Human Review and Modifications

Every AI-suggested change was reviewed against actual backend contracts, `.agents/rules/frontend-code-quality.md`, strict ESLint/TypeScript rules, and live runtime test runs:

- **Backend Endpoint & Serializer Alignment**: Frontend TypeScript types and service paths were checked directly against `apps/*/urls.py`, `serializers.py`, and `views.py` (for example, respecting read-only movement endpoints, `PATCH`-only user deactivation without `DELETE`, and shuttle endpoints under `/api/v1/shuttle/` vs `/api/v1/dashboard/shuttle/`).
- **Eliminating Background Detail-Sheet Skeleton Flicker**: Review of `usePalletsData.ts` caught that `targetAttempt = detailAttempt + reloadCounter` caused open `PalletDetailSheet` modals to flash loading skeletons every 5 seconds during background polling. This was corrected by decoupling `detailAttempt` from `reloadCounter` and preserving loaded pallet details on transient fetch errors.
- **Fixing `isFetchingRef` Abort Race**: Review of `useWarehouseData.ts`, `useDashboardData.ts`, and `usePalletsData.ts` identified that an aborted request's `finally` block could overwrite `isFetchingRef.current = false` for a newer in-flight request; adding `activeRequestRef` request ID checks resolved the race.
- **Fixing TypeScript `NodeNext` Imports & Playwright Locator Strictness**: Running `npm run build` (`tsc -b`) caught missing `.ts` extensions in `e2e/` imports under `tsconfig.node.json` (`nodenext`), and running `npm test` caught two real issues fixed during review:
  1. Browser same-origin `history.state` preservation redirecting a subsequent login back to `/users` when testing unauthenticated redirects immediately prior to Technician login (`auth-rbac.spec.ts` updated to reset at `/` before Technician sign-in).
  2. Strict-mode locator collision between header role label (`Technician`) and `AccessDeniedPage` (`TECHNICIAN`), resolved by scoping assertions to `getByTestId('access-denied-page')`.

---

## 5. Testing and Validation Performed

All checks below were executed against the actual repositories:

| Check | Command | Outcome | Notes |
| --- | --- | --- | --- |
| **Backend Test Suite** | `python manage.py test` (inside `warehouse-management-api`) | **29 passed** (`OK`, `73.105s`) | Covers `warehouse`, `pallets`, `shuttle`, and `dashboard` (`apps/accounts/tests.py` has 0 tests) |
| **Frontend ESLint** | `npm run lint` (`eslint .`) | **Passed** (`0` errors) | Run after all UI, hook, and Playwright edits |
| **Frontend Build & Type-Check** | `npm run build` (`tsc -b && vite build`) | **Passed** (`0` errors) | Type-checks `src/`, `playwright.config.ts`, and `e2e/` |
| **Frontend Node Unit/Hook Tests** | `node --test --test-force-exit` across 8 scratch bundles | **25 passed** (`0` failed) | Verified auth/RBAC, services/components, and 3s/5s polling timers + visibility pause with mocked `fetch` |
| **Playwright E2E Suite (Chromium)** | `npm test` (against isolated local SQLite DB via `SQLITE_PATH`, Django `runserver`, and Vite `preview`) | **7 passed** (`0` failed, `44.6s`) | Produced valid [`playwright-report.json`](warehouse-management-ui/test-results/playwright-report.json); includes dual-context `<5s` sync verification |

---