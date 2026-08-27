---

# Learning Artifacts Index

All learning artifacts are organized by phase and feature. Each artifact includes:
- One-paragraph summary
- Line-by-line code explanation
- Testing and verification steps
- Suggested follow-up learning items

## Phase 3: Advanced Refactoring & Backend Architecture

- **[tauri-bridge-pattern.md](./learning-artifacts/tauri-bridge-pattern.md)** — Tauri availability routing wrapper pattern
  - Eliminates 50+ instances of boilerplate if/else logic
  - Centralizes Tauri availability detection in single `invokeThenMock<T>()` function
  - All 29 API functions refactored to use wrapper
  - 12 new unit tests for bridge behavior
  - Status: ✅ Complete, 54/54 tests passing

- **Backend Error Standardization** — Structured error codes across Tauri IPC
  - Implemented in `src-tauri/src/error.rs` with AppError enum (8 variants)
  - Frontend parsing in `src/utils/parse-error.ts` with ErrorCode mapping
  - 26 parsing tests + 19 integration tests
  - Status: ✅ Complete, 99/99 total tests passing

- **[query-optimization.md](./learning-artifacts/query-optimization.md)** — Query performance profiling & optimization
  - Learn to read SQLite EXPLAIN QUERY PLAN
  - Identify performance bottlenecks with profiling module
  - Index strategies for 5-10x query improvements
  - Optimization roadmap for Phase 4
  - Status: ✅ Complete, baseline established in `docs/PERFORMANCE-BASELINE-2026.md`

## Phase 2: Frontend/Backend Improvements & Enhancements

- **[csv-import-export.md](./learning-artifacts/csv-import-export.md)** — CSV import/export functionality
- **[filter-sync-pie-chart-fixes.md](./learning-artifacts/filter-sync-pie-chart-fixes.md)** — Filter state sync & pie chart rendering fixes
- **[category-filter-desync-fixes.md](./learning-artifacts/category-filter-desync-fixes.md)** — Category filter independent selection
- **[transaction-subcategory-integration.md](./learning-artifacts/transaction-subcategory-integration.md)** — Subcategory CRUD and form integration
- **[filtering-ui.md](./learning-artifacts/filtering-ui.md)** — Multi-select filtering UI component
- **[frontend-crud-ui.md](./learning-artifacts/frontend-crud-ui.md)** — Account/Category/Transaction CRUD forms

---

Change: Tauri Bridge Pattern Refactoring (Phase 3, Task 1)
- One-paragraph summary:
	- See [tauri-bridge-pattern.md](./learning-artifacts/tauri-bridge-pattern.md) for detailed learning artifact covering the higher-order function wrapper pattern used to eliminate all Tauri availability routing boilerplate across 29 API functions. The bridge wrapper `invokeThenMock<T>()` centralizes the three-path routing logic (Tauri available → use Tauri, production unavailable → throw, dev unavailable → use mock), reducing code duplication by 50+ instances while improving testability and maintainability. All 29 functions now consistently handle Tauri availability through the same interface, with 12 new unit tests verifying bridge behavior across all routing paths.
- Status: ✅ Complete (Phase 3, Task 1)
  - Functions refactored: 29/29 (100%)
  - Tests: 54/54 passing (42 original + 12 new bridge tests)
  - TypeScript: 0 errors
  - Code organization: 7 logical sections with clear comments

---

Change: Category Filter Desync & Data Loss Fixes
- One-paragraph summary:
	- Fixed critical issues where selecting a single parent category showed no transactions, filters became desynced between Dashboard and Transactions pages, and pie chart didn't render. Root cause: `CategoryMultiSelect` was auto-selecting all child subcategories when a parent was selected, creating an overly restrictive SQL filter `WHERE category_id IN (...) AND sub_category_id IN (...)` that excluded transactions without those specific subcategories. Solution: Made parent and child category selection independent — selecting a parent only filters by parent category (showing all descendants), while selecting specific subcategories filters only by those. Updated filter summary to avoid confusing mixed category/subcategory names. This allows intuitive hierarchical filtering: users can select just a parent category to see all its transactions, or select specific subcategories for finer filtering. Updated `CategoryMultiSelect` component logic and test expectations to reflect new independent selection behavior.
- Line-by-line explanation:
	- `src/components/CategoryMultiSelect.tsx` (`toggleParent` function): Removed auto-selection of child subcategories. When user clicks parent checkbox, only the parent is added/removed from `categoryIds`. Previously, it would also add all child IDs to `subCategoryIds`, creating a restrictive AND filter.
	- `src/components/CategoryMultiSelect.tsx` (`toggleChild` function): Simplified to only toggle the specific subcategory without affecting parent state. Previously, when all children were selected, it would auto-add the parent, conflating parent selection with "all children selected" state.
	- `src/components/CategoryMultiSelect.tsx` (`summary` function): Updated to show category names when categories are selected, but only show subcategory names when NO categories are selected (pure subcategory filter). This prevents confusing displays like "test, test, test1".
	- `tests/CategoryMultiSelect.test.tsx`: Updated test "selecting a parent selects its children" → "selecting a parent does NOT auto-select its children" to verify new independent selection behavior.
- How to run and test locally:

```powershell
# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test

# Run the app and test filtering manually
npm run tauri
# 1. Open Transactions page
# 2. Select just "test" category → should see all test transactions
# 3. Navigate to Dashboard → should see pie chart with data
# 4. Select just a subcategory (expand parent to find) → should filter to that subcategory only
# 5. Navigate between pages → filters should persist and checkboxes stay in sync
```

- Suggested follow-up learning items:
	- SQL AND vs OR semantics: understand when combining filter conditions with AND vs OR changes result sets (AND is more restrictive, OR is more permissive).
	- Hierarchical data modeling: parent-child relationships, tree traversal, and filtering at different levels of hierarchy.
	- Checkbox indeterminate state: using CSS indeterminate state to show partial selection without affecting the underlying data model.
	- State machine design: keeping selection state simple and predictable (independent parent/child is simpler than auto-cascading).

- Reviewer handoff / next steps:
	- Run `npx tsc --noEmit`, `npm test` to verify no regressions
	- Manual testing: verify all scenarios in the testing steps above work correctly
	- Ensure filter display (summary text) is clear and not confusing
	- Confirm Dashboard pie chart renders when single parent category is selected

---

Change: Filter Sync & Pie Chart Bug Fixes
- One-paragraph summary:
	- Fixed two critical UX bugs in the hierarchical category filtering feature: (1) Pie chart failing to render when a single parent category was selected from the Dashboard toolbar, and (2) Filter state inconsistency when navigating between Dashboard and Transactions pages. Root causes: the `FiltersProvider` `useEffect` dependency array was missing `categoryIds` and `subCategoryIds`, so URL sync never occurred for these new filter fields; the "Clear" button wasn't clearing the new array-based filter fields; and the Dashboard pie chart logic needed clearer distinction between empty array and undefined states. Fixes include adding missing dependencies to the URL sync effect, updating the clear handler, improving Dashboard logic, and adding 10 new tests to verify filter persistence and pie chart behavior.
- Line-by-line explanation:
	- `src/lib/filters.tsx` (lines 55–58): Added `filters.categoryIds` and `filters.subCategoryIds` to the `useEffect` dependency array. Previously, changes to these fields were not triggering `pushToUrl()`, so the URL query params (`?cats=...&subs=...`) were never updated. This broke state persistence across page navigation and browser history. With the fix, whenever these filter arrays change, the URL is immediately synced.
	- `src/components/VisualizationToolbar.tsx` (line 43): Updated the `onClear` handler to also call `setCategoryIds(undefined)` and `setSubCategoryIds(undefined)`. Previously, clicking "Clear" only cleared the legacy `categoryId` field, leaving the new array-based fields in place. This meant the pie chart and transaction filters would still be active even after clicking Clear.
	- `src/pages/Dashboard.tsx` (lines 23–32): Improved pie chart single-category detection logic. Changed from `filters.categoryIds ??` to explicit check `filters.categoryIds && filters.categoryIds.length > 0` to properly distinguish between empty array, undefined, and single-element array. This ensures the subcategory pie chart mode is triggered reliably when exactly one category is selected.
	- `tests/filter-sync-and-pie-chart.test.tsx`: Added 10 new test cases covering URL sync for `categoryIds` and `subCategoryIds`, filter restoration from URL on mount, clearing filters, and handling edge cases like empty arrays. Tests verify both the "happy path" (select → URL updates → navigate away → navigate back → filters restored) and edge cases.
- How to run and test locally (commands):

```powershell
# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test

# Manual testing: open http://localhost:5173/dashboard
npm run dev
# 1. Select a single category in the toolbar → check address bar for ?cats=... query param
# 2. Navigate to /transactions → filters should appear in the header
# 3. Back to /dashboard → filters should still be selected
# 4. Click Clear → all filters should disappear, pie chart returns to all categories
```
- Suggested follow-up learning items:
	- Deep dive into React `useEffect` dependency arrays and why omitting dependencies can silently break side effects: https://react.dev/reference/react/useEffect
	- URL-based state management patterns: why storing filter state in the URL (vs. React state alone) enables durability, deep-linking, and browser history support.
	- Edge case testing: testing array vs. undefined vs. empty array states to catch subtle logic bugs.
- Reviewer handoff / next steps:
	- Run `npx tsc --noEmit` and `npm test` to validate fixes and new test suite.
	- Manually test the pie chart single-category bug: open Dashboard, select one category, verify pie chart renders with subcategory breakdown.
	- Test filter persistence: select filters on one page, navigate to the other, verify filters are retained; check browser URL contains `?cats=...&subs=...`; click Clear and verify all filters reset.
	- Confirm E2E tests (if added later) verify the full round-trip: select → navigate → restore.

---

Change: Tauri CRUD API — Accounts / Categories / Sub-Categories
- One-paragraph summary:
	- Added full CRUD command wrappers for Accounts, Categories, and Sub-Categories on the Tauri (Rust) side, implemented DB helpers for subcategory update/delete, and exposed typed TypeScript bridge wrappers so the frontend can create/update/delete these entities. Changes include Rust DB helpers (`update_subcategory`, `delete_subcategory`), Tauri commands (`create_account`, `update_account`, `delete_account`, `create_category`, `update_category`, `delete_category`, `create_subcategory`, `update_subcategory`, `delete_subcategory`), TypeScript types and bridge wrappers, mock fallback behavior for non-Tauri dev, and unit tests for both Rust and JS sides.
- Line-by-line explanation (key files):
	- `src-tauri/src/db.rs`: added `update_subcategory(conn, id, category_id, name, notes)` which builds a dynamic UPDATE SQL statement similar to `update_category` to allow partial updates, and `delete_subcategory(conn, id)` which soft-deletes by setting `deleted_at = CURRENT_TIMESTAMP` to maintain historical integrity. These follow the existing patterns used for `accounts` and `categories` to keep behavior consistent.
	- `src-tauri/src/commands.rs`: added `#[command]` wrappers `update_account`, `delete_account`, `create_category`, `update_category`, `delete_category`, `create_subcategory`, `update_subcategory`, `delete_subcategory` which open the DB path via `db_path()`, call the DB helpers, map errors to human-friendly strings (e.g., `not found`) and return serializable row structs. These commands are named in snake_case to match the frontend `core.invoke` calls.
	- `src/types/index.ts`: added `AccountCreate`, `AccountUpdate`, `CategoryCreate`, `CategoryUpdate`, `SubCategoryCreate`, `SubCategoryUpdate` TypeScript types so the frontend has explicit, strict interfaces for payloads crossing into Rust. This avoids `any` in public API shapes and clarifies optional vs nullable semantics.
	- `src/services/tauri-api.ts`: added typed wrappers `updateAccount`, `deleteAccount`, `createCategory`, `updateCategory`, `deleteCategory`, `createSubcategory`, `updateSubcategory`, `deleteSubcategory`. These map camelCase JS names to the snake_case argument names expected by the Rust commands (e.g., `parentId` -> `parent_id`) and provide a `localStorage`-backed mock implementation when Tauri is unavailable in dev/tests.
	- `tests/tauri-api.test.ts`: extended tests to assert new wrappers forward to `core.invoke` with the correct command name and argument shapes when Tauri is present, and that mock-mode behavior works when Tauri is absent.
	- `src-tauri/src/commands.rs` (tests): added `account_category_subcategory_commands_roundtrip` which creates, updates, and deletes accounts/categories/subcategories via the command wrappers using an overridden `CLINCHRFT_DB_PATH` temp file to verify end-to-end DB behavior and command exposure.
- How to run and test locally (commands):

```powershell
# TypeScript type-check and unit tests (frontend)
npx tsc --noEmit
npm test

# Rust unit tests (backend) — run from repo root
cd src-tauri
cargo test

# Manual dev run (frontend-only)
npm run dev

# Full Tauri dev (desktop + backend)
npm run tauri
```
- Suggested follow-up learning items / references:
	- Read Tauri command docs: https://tauri.app/v1/guides/features/commands
	- rusqlite basics: parameterized queries and transaction handling
	- Soft-delete patterns and SQL indexing strategies for lookup/cleanup
- Reviewer handoff / next steps:
	- Run `npx tsc --noEmit`, `npm test`, and `cd src-tauri && cargo test` locally to validate no regressions.
	- Manually exercise the new commands via the dev console (when running `npm run tauri`) or by calling `core.invoke(...)` from the renderer dev console to verify shapes and error mapping.
	- Confirm Tauri allowlist and `tauri.conf.json` remain minimal; if exposing these new commands requires allowlist changes, run `node scripts/tauri-allowlist-checker.cjs` and document justification in PR.

Change: Wire Dashboard into React Router
- One-paragraph summary:
	- Replaced App's manual state-based navigation with `react-router-dom` so `Transactions` and `Dashboard` are reachable via real URLs (`/transactions`, `/dashboard`). This enables deep-linking, browser history (back/forward), and easier integration with query-params-driven `FiltersProvider` for shared filter state.
- Line-by-line explanation:
	- `package.json`: added `react-router-dom` dependency to the frontend so routing primitives are available in the renderer.
	- `src/App.tsx`: replaced the local `route` state with a `BrowserRouter` and `Routes`. Navigation buttons were converted to `<Link>` wrappers that change the URL instead of app state. The app now declares routes:
		- `/` redirects to `/transactions` (using `<Navigate replace />`).
		- `/transactions` renders `TransactionsPage`.
		- `/dashboard` renders `DashboardPage`.
		- `FiltersProvider` remains a top-level provider inside the router so both pages share URL-synced filter state.
	- `src/main.tsx`: no functional change — `App` is still mounted as the root component; router now lives inside `App`.
- How to run and test locally (commands):

```powershell
# Install new dependency then run type-check and tests
npm install
npx tsc --noEmit
npm test

# Run dev server and manually verify routes
npm run dev
# open http://localhost:5173/transactions and http://localhost:5173/dashboard

# Full Tauri dev (desktop + backend)
npm run tauri
```
- Suggested follow-ups:
	- Add `useSearchParams` in `FiltersProvider` consumers to centralize query param handling for advanced filters (sorting, paging, additional facets).
	- Consider server-side route guards or authorization wrappers if/when multi-user or protected routes are introduced.
	- Replace `BrowserRouter` with `MemoryRouter` in tests where a controlled history is preferable (Vitest + jsdom).
- Reviewer handoff / TODOs:
	- Run `npx tsc --noEmit` and `npm test` to validate no regressions (CI should run the same commands).
	- Manually navigate to `/dashboard` and ensure the Dashboard loads and responds to filters; test that deep-linked URLs (e.g., `/dashboard?start=2026-07-01&cat=c1`) load with the expected filter state.
	- Confirm `FiltersProvider` continues to sync filter state to query params as expected across route changes.

Change: Visualizations Dashboard
- One-paragraph summary:
	- Added a Dashboard page with basic visualizations (pie and stacked-bar views) driven by a shared `FiltersContext` synchronized to the URL. Backend Tauri command wrappers were added to expose aggregated endpoints; frontend wrappers and simple visualization components were implemented to display aggregated results. Learning artifacts and run/test instructions included.
- Line-by-line explanation:
	- `src-tauri/src/commands.rs`: added `get_transactions_aggregate_by_category` and `get_transactions_aggregate_by_date` Tauri command wrappers and `DateAggregateRow` serialization shape. The date aggregate wrapper flattens rows into `{ bucket, category_id, total_amount_cents }` using `strftime` with formats for day/month/year/week.
	- `src/services/tauri-api.ts`: added `getTransactionsAggregateByCategory` and `getTransactionsAggregateByDate` TypeScript wrappers and associated result types (`CategoryAggregate`, `DateAggregateRow`). These call Tauri commands when available and return empty arrays in non-Tauri dev mode.
	- `src/lib/filters.tsx`: implemented `FiltersProvider` and `useFilters()` hook. Filters are synced to the URL query params (`start`, `end`, `cat`) for deep-linking and restored on load.
	- `src/pages/Dashboard.tsx`: Dashboard page consumes `useFilters()` and fetches aggregates, rendering either `PieChartView` or `StackedBarView` depending on the selected chart mode. It also fetches categories for legend mapping.
	- `src/components/VisualizationToolbar.tsx`: toolbar reuses `TransactionFilters` for date/category inputs and includes chart toggle and bucket selector.
	- `src/components/PieChartView.tsx` & `src/components/StackedBarView.tsx`: simple, testable presentational components that render aggregate data and formatted currency using `src/lib/money.ts` helpers.

- How to run and test locally (commands):

```powershell
# Rust tests (backend)
cd src-tauri
cargo test

# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test

# Run frontend dev server
npm run dev

# Run full Tauri dev (requires Rust toolchain + Windows/MSVC)
npm run tauri
```

- Suggested follow-ups:
	- Replace the simple list-based chart views with `recharts` or `react-chartjs-2` for interactive SVG charts and hover tooltips.
	- Add frontend tests for `FiltersProvider` URL sync and component tests for `VisualizationToolbar`, `PieChartView`, and `StackedBarView`.

- Reviewer handoff / next steps:
	- Run `cargo test`, `npx tsc --noEmit`, and `npm test`.
	- Verify `Dashboard` loads and updates when changing filters in Transactions or Dashboard.
	- Consider adding E2E Playwright tests that assert bi-directional filter sync between pages.

Change: CSV Import/Export and Local Backup UX
- One-paragraph summary:
	- Implemented CSV export respecting frontend filters, exporting `Account` as account name, `Amount` formatted as dollars (e.g., `1.23`), and a `Transaction ID` header label. The frontend now opens a Save-As dialog (Tauri `dialog.save`) so users choose the export destination; the backend writes to the chosen path. CSV import preview now resolves account names to IDs when possible and returns per-row warnings for unknown account names; apply-import resolves names and inserts transactions inside a DB transaction. Backup/restore commands were also wired to the frontend API.
- Line-by-line explanation:
	- `src-tauri/src/commands.rs`: updated `export_transactions_csv(filter: Option<GetTransactionsFilter>, dest_path: Option<String>)` to query filtered transactions, resolve account IDs to names, format amounts to dollars via `format_cents_to_dollars`, write a CSV with header `Transaction ID,Date,Account,Category,Memo,Amount`, and write to `dest_path` when provided. `preview_import_csv` now fetches accounts to map names→ids and returns `account_name` and per-row `errors` when a name is unknown. `apply_import_csv` resolves names (or validates ids) before insert and performs inserts in a DB transaction.
	- `src/services/tauri-api.ts`: `exportTransactionsCsv` updated to accept optional `destPath` and to pass `dest_path` to the Tauri command. `previewImportCsv`, `applyImportCsv`, `createBackup`, and `restoreBackup` wrappers expose new backend commands.
	- `src/pages/Transactions.tsx`: the Export button now opens a Tauri Save dialog when available and passes the chosen path to `exportTransactionsCsv`. The export call includes the current filters so the server writes only the filtered set.
	- `src/components/ImportPreview.tsx`: preview UI updated to display `Account` column, format `amount_cents` into dollar strings using `centsToDollars`, and show per-row error/warning messages returned from the backend preview.
- How to run and test locally (commands):

```powershell
# Rust tests
cd src-tauri
cargo test

# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test

# Run the app and test export/import UI manually (with Tauri runtime available)
npm run tauri
# Use Transactions page: apply filters, click Export, choose a path in Save dialog, and confirm the CSV contains account names and dollar amounts.
```
- Suggested follow-up learning items or references:
	- Review CSV quoting/escaping rules and consider adding configurable column mapping for imports.
	- Consider adding an account name resolution UI so users can map unknown names to existing accounts during preview.
	- Audit Tauri allowlist entries when adding more frontend file-system operations (the Save dialog and explicit dest_path are minimal but additional file APIs require justification).
- Implementation TODOs / Reviewer handoff:
	- Run `cargo test`, `npx tsc --noEmit`, and `npm test` to verify no regressions.
	- Manually test export Save-As flow in a Tauri dev window: apply date/account filters and export; verify CSV header `Transaction ID,Date,Account,Category,Memo,Amount`, that `Account` contains account names (not ids), and `Amount` uses decimal dollars (e.g., `1.23`).
	- Test import preview: load a CSV with an account name that exists and one that does not; verify preview shows resolved `account_name` and adds `unknown account: <name>` error for the missing one; confirm `Confirm Import` fails when unknown account names exist (or update UI to map them in a follow-up change).
	- Verify backup/restore commands via `createBackup`/`restoreBackup` UI flows (these wrappers exist in `src/services/tauri-api.ts`).


Change: Account-selection UX and persistent active account
- One-paragraph summary:
	- Implemented a persistent account selector on the Transactions page so users can choose an "active" account. Transactions are created and listed for the selected account by default, and the last selection is persisted in `localStorage` under the key `clinchrft:lastAccountId`. A Tauri command `create_account` was added so the frontend can create a `default` account when the app has no accounts.
- Line-by-line explanation:
	- `src-tauri/src/commands.rs`: added `create_account(name: String, notes: Option<String>) -> Result<AccountRow, String>` which wraps `crate::db::insert_account(...)` and is exposed as a Tauri command.
	- `src-tauri/src/main.rs`: registered `commands::create_account` in the Tauri invoke handler list.
	- `src/services/tauri-api.ts`: added `createAccount(name: string, notes?: string)` wrapper that calls the Tauri command when available and provides a `localStorage`-backed mock in dev.
	- `src/pages/Transactions.tsx`: added an account dropdown with an explicit `Unassigned` option, persisted last selection in `localStorage`, created a `default` account when no accounts exist, filtered transactions client-side by the selected account, and passed the selected account to the create transaction flow so `account_id` is recorded (or `NULL` when Unassigned).
	- `src/components/TransactionForm.tsx`: removed the free-text account input — the form no longer accepts arbitrary account ids. The form uses the parent-provided `selectedAccountId` (or the transaction's existing account when editing) and converts empty selection to `undefined` before submitting.
- How to run and test locally (commands):

```powershell
# Rust tests
cd src-tauri
cargo test

# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test

# Run the app and manually verify behavior
npm run tauri
# Open Transactions page; verify dropdown, create transaction (assigned/unassigned), and that selection persists after reload
```
- Suggested follow-up learning items or references:
	- Review Tauri command exposure and the security surface of adding new commands.
	- Consider enhancing the account dropdown with a "Create account" action/modal and soft-delete handling (show "(deleted)" label).
- Implementation TODOs / Reviewer handoff:
 - Implementation TODOs / Reviewer handoff:
	- Run `cargo test`, `npx tsc --noEmit`, and `npm test` to verify no regressions.
	- Manually verify Transactions page: dropdown shows `Unassigned` + accounts, selecting an account filters transactions, creating a transaction assigns `account_id` appropriately, and the default account is created on first-run when no accounts exist.
	- Pay attention to the mock behavior in `src/services/tauri-api.ts` when running `npm run dev` — the mock stores accounts/transactions in `localStorage` under `clinchrft:mock:db_v1`.
Change: Fix tests and make frontend accept nullable account/category
- One-paragraph summary:
	- Adjusted backend tests to create required `accounts` and `categories` before inserting `transactions` so SQLite FK constraints (with `ON DELETE SET NULL`) pass in tests. Updated frontend TypeScript types and UI so `accountId` and `categoryId` are optional; the `TransactionForm` allows empty selection and converts empty strings to `undefined` on submit; the `Transactions` page resolves account/category names and displays `Unassigned / Deleted` when a reference is missing or soft-deleted.
- Line-by-line explanation:
	- `src-tauri/src/db.rs` (tests): `crud_roundtrip` now calls `insert_account` and `insert_category` to create parent rows, then inserts a transaction using their IDs.
	- `src-tauri/src/commands.rs` (tests): test now opens the temp DB, inserts an account and category, then creates a transaction using those IDs.
	- `src/types/index.ts`: made `Transaction.accountId` optional.
	- `src/components/TransactionForm.tsx`: removed `required` from account input and converted empty strings to `undefined` when submitting.
	- `src/pages/Transactions.tsx`: loads `accounts` and `categories`, builds maps, and passes them to `TransactionList`.
	- `src/components/TransactionList.tsx`: added `Account` and `Category` columns; resolves names via provided maps and displays `Unassigned / Deleted` when appropriate.
- How to run and test locally (commands):

```powershell
# Rust tests
cd src-tauri
cargo test

# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test
```
- Suggested follow-up learning items or references:
	- Review how SQLite enforces foreign keys and the interaction of `ON DELETE SET NULL` with soft-deletes.
	- Consider replacing free-text account/category inputs with `<select>` elements listing current accounts/categories plus an explicit `Unassigned` option.
- Implementation TODOs / Reviewer handoff:
	- Frontend changes implemented; reviewer should verify backend `get_transactions` returns `PaginatedTransactions` shape.

Change: Sub-Categories — DB, Tauri commands, frontend types and display
- One-paragraph summary:
	- Added first-class support for sub-categories: a new DB migration creates `subcategories` (linked to `categories` with `ON DELETE RESTRICT`), Tauri read commands `list_subcategories` and `get_subcategory` expose the data, frontend types and API wrappers were added, and the transactions UI now displays sub-category names when present. No edit UI for sub-categories yet — this keeps the change low-risk and backward compatible.
- Line-by-line explanation:
	- `db/migrations/0004_subcategories.sql`: creates `subcategories` table with `id`, `category_id` FK (RESTRICT), `name`, `notes`, `created_at`, and `deleted_at` plus an index on `category_id`.
	- `src-tauri/src/db.rs`: runtime migration updated to ensure `subcategories` table exists. Added `SubCategoryRow` struct and DB helpers `get_subcategories`, `get_subcategory`, and `insert_subcategory`. Unit tests added to exercise insert + read.
	- `src-tauri/src/commands.rs`: added Tauri commands `list_subcategories` and `get_subcategory` that return JSON-serializable shapes for the frontend.
	- `src-tauri/src/main.rs`: registered the new commands with the Tauri invoke handler.
	- `src/types/index.ts`: added `SubCategory` type and optional `subCategoryId`/`subCategory` fields on `Transaction` so the frontend can carry and display sub-category information safely.
	- `src/services/tauri-api.ts`: added `listSubcategories()` and `getSubcategory(id)` wrappers and included `subcategories` in the localStorage mock state so `npm run dev` and tests behave consistently without Tauri.
	- `src/components/TransactionList.tsx`: updated to render `Category › SubCategory` when a `subCategory` object is present on a transaction.
	- `src/components/TransactionForm.tsx`: preserves `initial.subCategoryId` when saving so edits do not drop existing sub-category associations (no edit UI added yet).
	- `tests/transaction-list.test.tsx`: added a simple Vitest/RTL test asserting the sub-category name is rendered when present.
- How to run and test locally (commands):

```powershell
# TypeScript checks and frontend tests (repo root)
npx tsc --noEmit
npm test

# Rust tests (backend)
cd src-tauri
cargo test
```
- Suggested follow-ups and references:
	- Implement CRUD UI for sub-categories (create/edit/delete) and add transactions.sub_category_id column in a follow-up migration once UI is ready.
	- Consider caching subcategories in the frontend store for faster lookups when rendering large transaction lists.
	- Review SQLite foreign key behavior and the choice of `ON DELETE RESTRICT` vs `ON DELETE CASCADE` for subcategories — RESTRICT was chosen to avoid accidental loss of child data; document if different behavior is desired.
- Reviewer handoff / next steps:
	- Run the commands above (`npx tsc --noEmit`, `npm test`, `cd src-tauri && cargo test`).
	- Validate that `list_subcategories` and `get_subcategory` are callable via Tauri when running `npm run tauri` and that returned shapes match `SubCategory` TypeScript type.
	- Check that transactions with an embedded `subCategory` render as `Category › SubCategory` in the Transactions list.

---

Change: Frontend — Transactions filtering, paging, and UI wiring
- One-paragraph summary:
	- Implemented the frontend portion of server-driven transaction filtering and pagination: added a small `TransactionFilters` component, wired the `Transactions` page to call `getTransactionsPaged(filters)`, and added Prev/Next pagination controls plus loading/empty states. Tests were updated to mock the paged API.
- Line-by-line explanation:
	- `src/pages/Transactions.tsx`: added local state for `startDate`, `endDate`, `selectedCategoryId`, `limit`, `offset`, and `total`. Replaced client-side filtering logic with `fetchTransactions()` that calls `getTransactionsPaged(...)` and sets `transactions` from the server response. Added UI wiring for filter apply/clear and changed the Add Transaction flow to re-fetch the current page after mutations.
	- `src/components/TransactionFilters.tsx`: new presentational component exposing date inputs, category select, and Apply/Clear buttons. It lifts selected values to the parent via callbacks.
	- `tests/transactions-page.test.tsx`: updated to mock `getTransactionsPaged` and preserved previous behavioral tests (account repair, FK error handling on create).
- How to run and test locally (commands):

```powershell
# TypeScript checks
npx tsc --noEmit

# Run frontend unit tests (Vitest)
npm test

# Run the app in dev mode
npm run dev
```
- Suggested follow-up learning items:
	- Add a page-size selector and direct page navigation.
	- Consider keyset pagination for better performance on large datasets.
	- Add debounce for free-text memo search and consider FTS for better text search.
- Reviewer handoff checklist:
	- Verify that the Tauri backend exposes `get_transactions` returning `{ items, total, limit, offset }`.
	- Run `npx tsc --noEmit` and `npm test` to validate no regressions.
	- Manually exercise the Transactions UI in `npm run dev`: apply filters, page forward/back, and confirm expected results.

	- Run `cargo test` and confirm all Rust tests pass.
	- Run `npx tsc --noEmit` and `npm test` to confirm frontend typechecks and tests pass.
	- Manually verify Transactions page shows `Unassigned / Deleted` for null/missing account/category and that TransactionForm can save transactions without an account.
Change: Add Accounts & Categories CRUD (soft-delete + ON DELETE SET NULL)
- One-paragraph summary:
	- Implemented backend CRUD helpers for `accounts` and `categories` in `src-tauri/src/db.rs`, exposed corresponding Tauri commands in `src-tauri/src/commands.rs`, and updated the runtime migrations to use `ON DELETE SET NULL` for `transactions` so deleting an account or category will not remove historical transactions. Deletions are implemented as soft-deletes via a `deleted_at` timestamp on `accounts`/`categories` so the UI can confirm and optionally undelete.
- Line-by-line explanation:
	- `src-tauri/src/db.rs`:
		- Added `AccountRow` and `CategoryRow` structs (serializable) and CRUD helpers: `get_accounts`, `insert_account`, `update_account`, `delete_account`, `get_categories`, `insert_category`, `update_category`, `delete_category`.
		- Updated `TransactionRow` to allow `account_id` to be nullable (`Option<String>`) and adjusted `CreateTransaction`/`UpdateTransaction` types accordingly so transactions can reference NULL after deletes.
		- `run_migrations()` now creates tables with `ON DELETE SET NULL` on the `transactions` foreign keys and adds `deleted_at` audit columns for soft-deletes.
	- `src-tauri/src/commands.rs`:
		- Replaced stubbed account/category commands with wrappers that open the DB and call the new helpers, returning structured rows to the frontend.
	- `db/migrations/0002_accounts_categories.sql`:
		- Describes the intended schema changes (adds audit columns and documents the `ON DELETE SET NULL` policy). The runtime migrations in `db.rs` ensure the schema on startup.
- How to run and test locally (commands):

```powershell
# Frontend-only dev
npm run dev

# Full backend + frontend (requires Rust toolchain)
npm run tauri

# Run Rust unit tests for DB helpers
cd src-tauri
cargo test
```
- Suggested follow-up learning items or references:
	- Review SQLite foreign key semantics and `ON DELETE` behavior.
	- Learn about soft-delete patterns and audit fields in local apps.
- Implementation TODOs / Reviewer handoff:
	- Run `cargo test` in `src-tauri` and `npm test` in the repo root.
	- Verify the frontend `TransactionForm` is updated to accept `account_id`/`category_id` being optional and that the UI treats nulls as `Unassigned` or `Deleted`.
	- Confirm that the migration file `0002_accounts_categories.sql` matches reviewer expectations for on-disk migrations (the runtime runner enforces schema at startup).


Change: Make `tauri-api` dev-safe with localStorage mock fallback
- One-paragraph summary:
	- Replaced the static `@tauri-apps/api/core` usage in `src/services/tauri-api.ts` with a runtime-detected wrapper. When Tauri is present the code dynamically imports and calls `invoke(...)`. When Tauri is absent (browser/dev) and not in production, a lightweight mock backed by `localStorage` provides transactions/accounts/categories so the UI runs without uncaught `invoke` errors.
- Line-by-line explanation:
	- `isTauriAvailable()`: feature-detects the Tauri runtime via `window.__TAURI_INTERNALS__` safely.
	- Dynamic `import('@tauri-apps/api/core')`: performed only when Tauri is available to avoid module runtime errors in browsers.
	- Dev mock (`localStorage`): implements CRUD for transactions and persists to `localStorage` under the key `clinchrft:mock:db_v1` so frontend flows (Add Transaction, list) work in `npm run dev`.
	- Production safety: when `process.env.NODE_ENV === 'production'` and Tauri is absent, the API returns safe defaults or throws where appropriate to avoid silently masking errors in packaged apps.
- How to run and test locally (commands):

```powershell
# Frontend-only dev server
npm run dev
# Open http://localhost:5173 in your browser and use the Transactions page — console should show no uncaught Tauri errors

# Run unit tests (Vitest)
npm test
```
- Suggested follow-up learning items or references:
	- Read about dynamic imports in ES modules and how bundlers handle them.
	- Review Tauri runtime internals and `@tauri-apps/api` behavior on import.
	- Consider adding a pluggable provider pattern (DI) to swap mocks and real providers more cleanly.
- Implementation TODOs / Reviewer handoff:
	- Verify `npm run dev` opens in the browser and the Transactions page allows creating transactions (persisted to `localStorage`).
	- Run `npm test` and confirm `tests/tauri-api.test.ts` passes in both mocked Tauri and non-Tauri scenarios.
	- If desired, extend the mock to emulate server-side validation or to seed more realistic sample data for developer demos.


Change: Add `build.devPath` to `src-tauri/tauri.conf.json` to enable `tauri dev`
- One-paragraph summary:
	- Added `build.devPath` pointing at the running Vite dev server (`http://localhost:5173`) so `tauri dev` uses the live dev server instead of requiring an on-disk `dist` folder. This prevents `tauri::generate_context!()` from panicking when `build.frontendDist` (`../dist`) is absent during development.
- Line-by-line explanation:
	- `src-tauri/tauri.conf.json` `build.devPath`: set to `http://localhost:5173` which tells the Tauri dev process to load the renderer from the Vite dev server during `tauri dev` runs.
	- `build.frontendDist` remains `../dist` for production builds (packaging), while `devPath` is only used in development.
	- `build.beforeDevCommand`: left as `npm run dev` to ensure Vite is started before Tauri attempts to connect to `devPath`.
- How to run and test locally (commands):

```powershell
node ./scripts/validate-tauri-conf.js
node ./scripts/tauri-allowlist-checker.js
# Start full Tauri dev (this will run the `beforeDevCommand` and point the app at the Vite server)
npm run tauri
```

- Expected outcome:
	- Vite starts on `http://localhost:5173` and Tauri connects to that address; `tauri::generate_context!()` will not panic about a missing `../dist` folder during development.
- Reviewer next steps / handoff:
	- Verify `npm run tauri` no longer panics with `The "frontendDist" configuration is set to "../dist" but this path doesn't exist`.
	- If the project uses a non-default Vite port, update `build.devPath` accordingly.
	- Optionally, if you prefer the alternative workaround, create an empty `dist` folder or run `npm run build` prior to `npm run tauri`.

Change: Ignore `src-tauri/target` in Vite watcher to avoid Windows EBUSY
 - One-paragraph summary:
	 - Added a Vite server watch ignore pattern to prevent Vite from attempting to watch Cargo build artifacts under `src-tauri/target`. On Windows those files can be locked/executing during `cargo` builds and cause `EBUSY` errors that crash the dev flow (`npm run tauri`). This change keeps the frontend watcher focused on source files only.
 - Line-by-line explanation:
	 - `vite.config.js` `server.watch.ignored`: adds the glob `**/src-tauri/target/**` so Vite (chokidar) will not try to watch the Cargo `target` tree. This avoids errors when build scripts create/execute files in that folder.
 - How to run and test locally (commands):

```powershell
# validate tauri config + allowlist checker (unchanged steps)
node ./scripts/validate-tauri-conf.js
node ./scripts/tauri-allowlist-checker.js

# Start Tauri dev (should no longer error with EBUSY from watcher)
npm run tauri
```
 - Expected outcome:
	 - Vite starts its dev server without an `EBUSY` watcher error; Cargo can build native artifacts under `src-tauri/target` without interfering with Vite's file watcher.
 - Suggested follow-up learning items or references:
	 - Read chokidar/watchman docs and Vite's watcher configuration options.
	 - If other build artifacts are created elsewhere, add similar ignore globs to `vite.config.js`.
 - Reviewer next steps / handoff to `@reviewer`:
	 - Pull the change, run the commands above on Windows, and confirm `npm run tauri` completes without the previous EBUSY watcher error.
	 - If the error persists, capture the dev logs and consider also excluding other generated folders (e.g., `**/target/**`), or running the frontend and Cargo builds as separate processes during development.


Change: Visualizations Dashboard — UX fixes, grouping, and consistent coloring
- One-paragraph summary:
	- Improved the Dashboard visualizations by grouping aggregates by display name (so multiple category ids with the same friendly name are combined), stabilizing color assignment per display key, eliminating duplicate legend controls, moving the legend outside chart sizing wrappers so charts render reliably, and formatting stacked-bar Y-axis ticks as dollars instead of cents. Also added a dev-only `seedDevData` command to populate sample data for manual QA.
- Line-by-line explanation:
	- `src/components/PieChartView.tsx`: group incoming category aggregates by display name (collapse duplicate names), assign a stable per-group `fill` color, render `Cell` fills using that `fill`, remove duplicate inline legend buttons and rely on a single `CustomLegend` component, and ensure the `visible` toggle map merges new keys when data updates so charts render on route entry.
	- `src/components/StackedBarView.tsx`: pivot date-aggregate rows by display name (so stacks aggregate same-named categories), use a `colorMap` keyed by display name for Bar fills, move `CustomLegend` outside of `ResponsiveContainer` so the chart sizing is correct, and format `YAxis` ticks using `centsToDollars` so axis labels match tooltip formatting.
	- `src/pages/Dashboard.tsx`: dashboard wiring to fetch aggregates and categories, and dev-only `Seed Dev Data` button which invokes `seedDevData()` and refreshes aggregates and categories.
	- `src/services/tauri-api.ts`: added/used wrappers `getTransactionsAggregateByCategory`, `getTransactionsAggregateByDate`, and `seedDevData` so the frontend calls the Tauri backend in full runtime; in non-Tauri dev these calls fall back to empty/mocked behavior as before.
- How to run and test locally (commands):

```powershell
# TypeScript checks and frontend tests
npx tsc --noEmit
npm test

# Rust tests (backend)
cd src-tauri
cargo test

# Manual dev run (frontend-only)
npm run dev

# Full runtime (requires Rust toolchain + Tauri)
npm run tauri
```
- Suggested follow-ups:
	- Add a small “Select all / Clear all” control for the legend to make bulk toggles easier.
	- Consider implementing grouping server-side (Rust) for large datasets or when categories are normalized at the DB layer.
	- Add an integration test that invokes the `seed_dev_data` Tauri command and asserts the returned aggregates (prevents regressions in aggregation shapes).
- Reviewer handoff / TODOs:
	- Run `npx tsc --noEmit`, `npm test`, and `cd src-tauri && cargo test`.
	- Manually verify Dashboard flows:
		- Navigate to `/dashboard`, click `Seed Dev Data` (dev mode), confirm charts populate.
		- Confirm Pie slices are colored and legend buttons match those colors.
		- Toggle legend entries and confirm pie slices and stacked bars hide/show consistently.
		- Confirm stacked-bar Y axis labels show dollars (e.g., `210.00`) while tooltips show dollar-formatted values.
		- Confirm identical display-name categories (e.g., multiple `Food` ids) are combined into a single legend entry and aggregate series.
	- Capture and report any console errors or rendering anomalies (screenshot + console log preferred).

---

Run Locally — Checklist

One-paragraph summary:
 - A concise developer checklist for running the project locally: frontend-only via Vite for fast UI iteration, and full Tauri dev for desktop + Rust backend flows. Includes commands, prerequisites, and acceptance criteria so reviewers can validate the environment and CRUD behavior without surprises.
Line-by-line explanation / mapping:
 - `npm install`: install JS dependencies for the frontend and tooling.
 - `npm run dev`: starts the Vite dev server and serves the React app in a browser (no Tauri backend).
 - `npm run tauri`: runs the Tauri dev flow (frontend + Rust backend) using the local `@tauri-apps/cli` binary; requires Rust toolchain and Windows build tools to compile native parts.
 - `CLINCHRFT_DB_PATH` env var: optional override for the SQLite DB file location used by the Rust backend for easier test isolation.

How to run and test locally (commands):
```powershell
# Install JS deps
npm install

# Frontend-only (fast iteration)
npm run dev
# open http://localhost:5173

# Full desktop + backend (requires Rust toolchain + MSVC build tools)
npm run tauri
```

Acceptance criteria (manual checks for reviewer):
 - Frontend-only run (`npm run dev`) shows the app UI and top-level header.
 - Full Tauri run (`npm run tauri`) launches a desktop window and the Transactions page loads without unhandled `invoke` errors.
 - Creating/updating/deleting a transaction in the UI persists to the SQLite DB (check the DB file under the OS app-data folder or use `CLINCHRFT_DB_PATH` to point to a temp file and inspect it).

Reviewer next steps / handoff to `@reviewer`:
 - On a Windows dev machine with Rust + MSVC installed, run the commands above and confirm the acceptance criteria.
 - If `npm run tauri` fails, capture the output and verify the Rust toolchain, `@tauri-apps/cli` availability, and Visual Studio Build Tools presence.
 - Attach any dev logs or `cargo test` output to the PR for traceability.

Implementation note for this change:
 - Added a short `Developer Quickstart` to the repository `README.md` and appended this checklist to `docs/learning-artifacts.md` so reviewers and contributors have a minimal, copy-pasteable set of steps to run the project locally.

ClinchrFT — Learning Artifacts

This file contains the teaching artifacts and the template that should accompany implementation changes.

1) One-paragraph summary of the change
- (Example) Added a minimal project scaffold that includes a frontend React + TypeScript app, Rust Tauri backend stubs, a first SQLite migration, and basic test scaffolding. The scaffold provides the IPC command names and simple implementations so frontend and backend can be iterated on together.

2) Line-by-line explanation (or annotated code) for unfamiliar developers
- `package.json`: project metadata and scripts for dev/build/test.
- `tsconfig.json`: TypeScript compiler options for the frontend.
- `.gitignore`: common ignores for node, build artifacts, and editor files.
- `src/`: React app entry (`main.tsx`), `App.tsx`, a demo `Transactions` page, basic types, money helpers, and a Tauri API wrapper.
- `public/index.html`: HTML entry for Vite/static dev server.
- `tests/money.test.ts`: unit test for money helpers.
- `db/migrations/0001_init.sql`: initial SQL schema for transactions, accounts, categories.
- `src-tauri/`: Rust Tauri project with `main.rs`, `commands.rs` stubs, `db.rs` helper, `Cargo.toml`, and `tauri.conf.json`.

3) How to run and test locally (commands)
- Install JS deps and run the frontend dev server:

```bash
npm install
npm run dev
```

- Run Tauri dev (separate terminal; requires Rust + Tauri toolchain on Windows):

```bash
cd src-tauri
cargo install tauri-cli --locked   # if not already installed
cargo tauri dev
```

- Run frontend unit tests:

```bash
npm test
```

4) Suggested follow-up learning items or references
- Implement a migrations runner in `src-tauri/src/db.rs` that executes SQL files from `db/migrations/` at startup.
- Replace frontend mock data with `invoke` calls to Tauri commands and add error handling.
- Add CI to run `npm test` and `cargo test`.

5) Implementation TODOs (for engineers)
- Create feature branch `feature/scaffold` and commit small, focused changes.
- Implement migration executor and persistent DB path under `%APPDATA%/ClinchrFT`.
- Add CRUD commands in `src-tauri/src/commands.rs` and corresponding frontend wrappers in `src/services/tauri-api.ts`.

---

Change: Migrate `src-tauri/tauri.conf.json` to Tauri v2 schema and make the allowlist checker robust
- One-paragraph summary:
	- Updated `src-tauri/tauri.conf.json` to the Tauri v2 configuration shape (top-level `productName`, `version`, `identifier`, `build.frontendDist`, `app`, and `bundle`) so the installed `@tauri-apps/cli` can parse and accept the file. Removed an unsupported top-level `allowlist` block (the v2 schema doesn't expect it). Also updated `scripts/tauri-allowlist-checker.js` to detect an allowlist if present in either the legacy (`tauri.allowlist`) or alternative (`allowlist`) shapes so the checker remains useful without forcing an invalid config shape.
- Line-by-line explanation:
	- `src-tauri/tauri.conf.json`: moved `productName`/`version` from `package`, moved `identifier` from `tauri.bundle`, replaced `devPath`/`distDir` with `build.frontendDist` and `beforeDevCommand`/`beforeBuildCommand`, added a minimal `app.windows` entry and `bundle.active` to satisfy the schema. Removed `allowlist` because the CLI rejected that top-level key.
	- `scripts/tauri-allowlist-checker.js`: replaced the previous direct access to `tauriConf.tauri.allowlist` with a tolerant lookup that prefers `tauriConf.tauri.allowlist` but falls back to `tauriConf.allowlist`. The script still writes `allowlist-report.json` and only exits non-zero when `all: true` is detected in the discovered allowlist object.
- How to run and test locally (commands):

```powershell
# Validate JSON and run the allowlist checker
node ./scripts/validate-tauri-conf.js
node ./scripts/tauri-allowlist-checker.js

# Confirm Tauri CLI accepts the updated config
npx tauri info --verbose > tauri-info.log 2>&1
``` 

- Reviewer next steps / handoff:
	- Verify `npx tauri info --verbose` completes without schema validation errors (attach `tauri-info.log`).
	- Note: after this change `npx tauri info` may surface version mismatches between the Rust crates and NPM packages (e.g., `tauri` crate v1 vs `@tauri-apps/api` v2). If you want to update crate/npm versions to align major versions, do that in a follow-up PR and document the security/compat rationale.


Template: For every subsequent change, include the following sections in a `docs/learning-artifacts.md` entry or separate file attached to the PR:

- One-paragraph summary
- Line-by-line explanation / annotated code
- How to run and test locally (commands)
- Suggested follow-up learning items
- Implementation TODOs

---

6) Change: Add Tauri build script to enable `cargo test`
- One-paragraph summary:
	- Added `src-tauri/build.rs` and a `build-dependencies` entry for `tauri-build` in `src-tauri/Cargo.toml`. This ensures `tauri_build::build()` runs at build time, producing the generated context files required by `tauri::generate_context!()` so `cargo test` and other compile-time operations succeed.
- Line-by-line explanation:
	- `src-tauri/build.rs`: defines `fn main()` which calls `tauri_build::build();` — this invokes the Tauri build helper to process `tauri.conf.json` and bundle assets into the compiler `OUT_DIR`.
	- `src-tauri/Cargo.toml` addition: the `[build-dependencies]` table includes `tauri-build` so the build script can link and call into the helper at compile time.
- How to run and test locally (commands):

```bash
cd src-tauri
cargo clean
cargo test --verbose 2>&1 | Out-File -FilePath '..\\cargo-test.log' -Encoding utf8
``` 

- Suggested follow-up learning items:
	- Read Tauri's build-time codegen docs and `generate_context!()` macro behavior.
	- Explore `OUT_DIR` usage in Rust build scripts and how generated artifacts are discovered by macros.
- Implementation TODOs for reviewer / next steps:
	- Verify `tauri.conf.json` exists at project root or `src-tauri/` and is valid JSON.
	- Run `cargo test` on Windows with MSVC toolchain installed; if linking issues occur, ensure Visual Studio Build Tools and WebView2 runtime are present.
	- If CI runs on non-Windows runners, consider gating Tauri-native tests or using feature flags to allow cross-platform test runs.

9) Change: Add Tauri allowlist checker and CI enforcement
- One-paragraph summary:
	- Added a repository-level checker script (`scripts/tauri-allowlist-checker.js`), updated the CI workflow to run frontend and Rust tests and then the checker, and added a PR checklist item to require documenting any Tauri allowlist changes. The checker produces `allowlist-report.json` and fails CI if `tauri.conf.json` uses `allowlist.all: true` so reviewers can enforce a minimal allowlist.
- Line-by-line explanation:
	- `scripts/tauri-allowlist-checker.js`: static Node script that scans `src/` for common Tauri API usage patterns and `src-tauri/src/` for `#[tauri::command]` functions; writes `allowlist-report.json` at repo root and exits non-zero when `tauri.conf.json` has `tauri.allowlist.all: true`.
	- `.github/workflows/ci.yml` (updated): installs Node deps, runs frontend tests (`npx vitest run`), sets up Rust and runs `cargo test`, then runs the allowlist checker step.
	- `.github/PULL_REQUEST_TEMPLATE.md` (updated): adds a checklist line `tauri allowlist updated & justified` to ensure PR authors document any add/remove of native API usage.

- How to run and test locally (commands):

```bash
npm ci
npx vitest run
cd src-tauri && cargo test --verbose
cd ..
node scripts/tauri-allowlist-checker.js
```

- Suggested follow-up learning items:
	- Review Tauri `tauri.conf.json` allowlist keys and map frontend `@tauri-apps/api` usage to required keys.
	- Run the checker after adding any new Tauri API usage and include the `allowlist-report.json` in the PR description.

- Implementation TODOs (for engineers / reviewers):
	- Run the checker and inspect `allowlist-report.json` to create a minimal `src-tauri/tauri.conf.json` allowlist (do not set `all: true`).
	- Document mapping decisions in the PR description: which frontend calls require which allowlist keys and why.
	- Consider adding the checker execution result as an artifact in CI for easy review.

---

Change: Migrate repository to strict ESM alignment (TypeScript + Node)
- One-paragraph summary:
	- Updated TypeScript and Node runtime resolution to ESM-friendly settings to improve forward compatibility: `tsconfig.json` now uses `module: ESNext` and `moduleResolution: nodeNext`; `package.json` is set to `type: "module"`. Node-only tooling scripts that rely on CommonJS were converted to `.cjs` to preserve runtime behavior.
- Line-by-line explanation:
	- `tsconfig.json`: `module` → `ESNext` enables emitting modern ES module syntax; `moduleResolution` → `nodeNext` aligns TypeScript resolution with Node's ESM semantics.
	- `package.json`: adding `type: "module"` tells Node to treat `.js` files as ESM by default; to keep existing CommonJS scripts working we added `.cjs` variants for Node tooling.
	- `scripts/*.cjs`: created `scripts/tauri-allowlist-checker.cjs` and `scripts/validate-tauri-conf.cjs` (copies of the previous CommonJS code) so `node` can execute them unchanged even with `type: "module"` set.
	- `tests/checker.test.js`: updated to call the new `.cjs` script path.
	- `.github/workflows/ci.yml`: pinned Node to `18` and updated the allowlist checker step to call the `.cjs` script.
- How to run and test locally (commands):

```powershell
git checkout -b feature/es-module-migration
npm ci
npx tsc --noEmit
npm test
node scripts/tauri-allowlist-checker.cjs
node scripts/validate-tauri-conf.cjs
```

- Suggested follow-up learning items or references:
	- Read Node ESM docs and TypeScript `moduleResolution: nodeNext` guidance.
	- Review the tradeoffs of `type: "module"` vs per-file `.mjs`/`.cjs` strategies.
	- If additional Node scripts are present, review each for CommonJS `require` usage and either convert to ESM or add `.cjs` wrappers.
- Implementation TODOs / Reviewer handoff:
	- Run `npx tsc --noEmit` and ensure no compile errors.
	- Run `npm test` (Vitest) and confirm tests pass under the new config.
	- Inspect other repository docs and CI references for `scripts/tauri-allowlist-checker.js` and update to `.cjs` where appropriate.
	- Review whether `vite`/`vitest` config needs `deps.inline` adjustments for ESM interop; if tests report resolution errors, add `test: { deps: { inline: [] } }` to `vite.config.ts`.


---

Change: Align tests and TypeScript config with `Transaction` type
- One-paragraph summary:
	- Updated test fixtures in `tests/tauri-api.test.ts` to use `amountCents` and `memo` (matching `src/types/index.ts`) and updated `tsconfig.json` to use `moduleResolution: node16` so the TypeScript compiler uses a modern Node resolution strategy and avoids deprecation warnings.
- Line-by-line explanation:
	- `tests/tauri-api.test.ts`: replaced object literals and mocked Tauri responses that used `amount` → `amountCents` and `description` → `memo` so fixtures conform to the `Transaction` interface (`amountCents: number`, `memo?: string`).
	- `tsconfig.json`: changed `moduleResolution` from `node` to `node16` to align with current Node module resolution semantics (improves ESM interop and removes deprecation warnings about `node` resolution mode).
- How to run and test locally (commands):

```powershell
npm ci
npx tsc --noEmit
npm test
```

- Expected outcomes:
	- `npx tsc --noEmit` should report no type errors related to the `Transaction` fixtures.
	- `npm test` should run the Vitest suite and pass the modified `tauri-api.test.ts` scenarios.
- Suggested follow-up learning items:
	- Review the `Transaction` type at [src/types/index.ts](src/types/index.ts#L1-L7) and prefer `amountCents` for monetary values to avoid floating-point errors.
	- Read TypeScript's `moduleResolution` docs and Node's ESM/CJS resolution differences.
- Implementation TODOs / Reviewer handoff:
	- Verify the tests pass locally on Windows using the commands above.
	- Confirm there are no remaining fixtures in other test files using `amount`/`description` (search for `amount:` across `tests/`).
	- Open a PR titled `fix(tests): align transaction fixture fields with Transaction type` and include these verification steps in the PR body.

**Reviewer Handoff — Test & TSConfig Fixes**

- **Summary:** Updated tests to use `amountCents` and `memo` to match `src/types/index.ts`, and set TypeScript to modern Node resolution (`moduleResolution: node16`, `module: Node16`) with ESM-compatible dynamic imports adjusted in tests.

---

Change: Update agent docs to align with repo conventions (imports, vitest, tests/artifacts)
- One-paragraph summary:
	- Standardized agent guidance to match the repository's current conventions: extensionless TypeScript imports, Vitest/jsdom testing setup, and a requirement that engineers include tests and teaching artifacts for implemented features. These docs changes are documentation-only and do not modify runtime code.
- Line-by-line explanation:
	- `docs/AGENTS.md`: replaced ESM/tooling and verification sections with explicit guidance to use extensionless imports in TS sources, Node16 module resolution, Vitest with `jsdom` and `tests/setupTests.ts`, and a clear verification checklist (`npx tsc --noEmit`, `npm test`, `npx vitest --run`, `cargo test` for Rust changes).
	- `.github/agents/engineer.agent.md`: rule 8 updated to require that engineer agents add tests (Vitest/Rust) and learning artifacts in `docs/learning-artifacts.md`, and to run verification steps locally before requesting review.
	- `.github/agents/planner.agent.md`: added a rule requiring planners to state testing and teaching-artifact requirements in task specs so engineers know what tests/artifacts to produce.
- How to run and test locally (commands):

```powershell
# Static typecheck
npx tsc --noEmit

# Run frontend tests (Vitest)
npm test

# Run Vitest explicitly
npx vitest --run

# If Rust changes are present (not required for this docs-only change):
cd src-tauri
cargo test
```
- Suggested follow-up learning items or references:
	- Read TypeScript `moduleResolution: node16` and Node ESM docs.
	- Review Vitest configuration for `jsdom` and test setup files.
	- Check `docs/AGENTS.md` at the start of each planning/engineering session.
- Implementation TODOs / Reviewer handoff:
	- Confirm these three files only changed: `docs/AGENTS.md`, `.github/agents/engineer.agent.md`, `.github/agents/planner.agent.md`.
	- Run the commands above to verify no type/test regressions.
	- If CI references any scripts by old names (e.g., `.js`), update CI to call `.cjs` variants where appropriate.

---

Change: Safe migration for unique account name index (dedupe before index)
- One-paragraph summary:
	- Implemented a defensive migration step that removes duplicate `accounts.name` rows before creating the unique index `idx_accounts_name`. This prevents runtime failures when an existing DB contains duplicate account names (for example multiple `default` rows) and ensures first-run migrations succeed even if the DB was populated by older app versions or by race conditions on account creation.
- Line-by-line explanation:
	- `db/migrations/0003_unique_account_name.sql`: added a `DELETE FROM accounts WHERE rowid NOT IN (SELECT MIN(rowid) FROM accounts GROUP BY name);` statement before the `CREATE UNIQUE INDEX` so on-disk migrations clean duplicates atomically inside the migration transaction.
	- `src-tauri/src/db.rs` `run_migrations()`: updated the runtime migration batch to include the same deduplication SQL prior to creating the unique index so that in-memory or runtime DBs are protected during startup.
	- `src-tauri/src/db.rs` tests: added `migration_dedupes_existing_duplicates()` which constructs an in-memory DB with two rows having the same `name`, runs `run_migrations()`, and asserts only one row remains and the unique index exists; this provides automated verification for the migration behavior.
- How to run and test locally (commands):

```powershell
# Rust tests (run inside the repo root or src-tauri)
cd src-tauri
cargo test --verbose

# Frontend checks
npx tsc --noEmit
npm test

# Run app (manual verification)
npm run tauri
# Observe logs: migration should not fail with UNIQUE constraint errors
```
- Suggested follow-up learning items or references:
	- Read about SQLite indexes and behavior when creating unique indexes on columns with pre-existing duplicate values.
	- Consider adding migration versioning and a file-runner that applies numbered SQL files in order (if you prefer explicit migration control rather than in-code batches).
- Implementation TODOs / Reviewer handoff:
	- Run `cargo test` to ensure the new migration test passes on CI and local Windows environment.
	- Manually verify starting the app against an existing runtime DB containing duplicate `default` accounts no longer errors; ensure only one `default` remains after migration and `idx_accounts_name` exists.
	- Review whether additional dedupe rules are needed (e.g., prefer rows with non-null `notes` or latest `created_at`) and adjust the SQL accordingly if needed.


Change: Filtering & Querying (Transactions)
- One-paragraph summary:
	- Added server-driven filtering, pagination, and aggregation helpers to the Tauri/Rust backend and a corresponding frontend service wrapper so the UI can request filtered transaction pages and aggregates. The DB layer now uses parameterized queries with safe bound parameters, creates helpful indexes for `date`, `account_id`, and `category_id`, enforces a `limit` cap, and exposes aggregate endpoints for category/date summaries.
- Line-by-line explanation:
	- `src-tauri/src/db.rs`:
		- Added `GetTransactionsFilter` and `PaginatedTransactions` types to represent request filters and paginated responses.
		- Added `get_transactions_paginated(...)` which builds a parameterized WHERE clause from present filters, runs a `COUNT(*)` for total, and returns a page of `TransactionRow` items using `LIMIT ? OFFSET ?`.
		- Added `get_transactions_aggregate_by_category(...)` and `get_transactions_aggregate_by_date(...)` for server-side grouping and aggregation.
		- Created indexes during `run_migrations()` using `CREATE INDEX IF NOT EXISTS ...` for `date`, `account_id`, and `category_id` to improve query performance.
	- `src-tauri/src/commands.rs`:
		- Updated the `get_transactions` Tauri command to accept an optional `GetTransactionsFilter` and return `PaginatedTransactions` so the frontend can request pages and metadata.
		- Adjusted the commands test to call `get_transactions(None)` and assert against `items`.
	- `src/services/tauri-api.ts`:
		- Added typed `TransactionsFilter` and `PaginatedTransactions` types.
		- Added `getTransactionsPaged(filters?)` wrapper that calls the `get_transactions` Tauri command (or returns a local mock when Tauri is unavailable).
		- Kept `getTransactions()` as a compatibility wrapper that returns only `items` (so existing consumers continue to work).
- How to run and test locally (commands):

```powershell
# TypeScript checks (frontend root)
npx tsc --noEmit

# Frontend tests
npm test

# NOTE: Rust tests and full verification should be run by the reviewer (see handoff below).
``` 
- Suggested follow-up learning items or references:
	- SQLite query planning and index usage (`EXPLAIN QUERY PLAN`) to validate the new indexes cover the intended queries.
	- Rust `rusqlite` parameter binding and `ToSql` types for safe query construction.
	- UI patterns for paginated lists and debounce for free-text filters.
- Implementation TODOs / Reviewer handoff:
	- Run `cd src-tauri && cargo test` and ensure all Rust unit tests compile and pass. Pay attention to new DB functions and the updated command signature.
	- Run `npx tsc --noEmit` and `npm test` in the repo root to verify no TypeScript or frontend test regressions.
	- Manually test the Transactions page in a `npm run dev` session wired to Tauri (`npm run tauri`): apply filters, verify pagination, and confirm aggregates return expected totals.
	- Consider adding more exhaustive unit tests for `get_transactions_paginated` covering combinations of filters (date range, q, amount bounds) and pagination edge-cases.
- **Files changed:** `tests/tauri-api.test.ts`, `tsconfig.json`, `docs/learning-artifacts.md` (this file).
- **Why:** Fix TypeScript errors caused by mismatched fixture fields and remove deprecated moduleResolution warnings while keeping ESM-compatible imports.
- **How to verify (commands):**

```powershell
npm ci
npx tsc --noEmit
npm test
```

- **Expected results:**
	- `npx tsc --noEmit` exits with no errors.
	- `npm test` passes (Vitest report shows all tests green).

- **Reviewer checklist:**
	- **Run types:** execute `npx tsc --noEmit` and confirm no errors.
	- **Run tests:** execute `npm test` and confirm all tests pass.
	- **Search fixtures:** inspect repo for any remaining test fixtures using `amount:` or `description:` and update to `amountCents`/`memo` as needed.
	- **PR review:** confirm commit messages and PR title match the suggested naming and include the verification steps.

- **Notes for reviewer:**
	- When reviewing the PR, ensure `tests/tauri-api.test.ts` dynamic imports include the `.js` extension for Node16 resolution; this is an intentional ESM-compatible change.
	- If the project prefers `module: "ESNext"` for other reasons, consider switching to `moduleResolution: "nodeNext"` instead of `node16` and adapt imports accordingly — discuss tradeoffs in PR comments.

- **Follow-up tasks (optional):**
	- Grep the codebase for `description:` and `amount:` outside tests to identify any runtime code that still expects the old keys.
	- Add a small Vitest unit test that asserts the `tauri-api` dev mock and the Tauri invoke wrapper both produce objects matching `src/types/index.ts` to prevent regressions.


---

Change: Fix Vitest test discovery when `vite.config.js` sets `root: 'public'`
- One-paragraph summary:
	- Added an explicit `test` section to `vite.config.js` that tells Vitest where to find test files. When Vite's `root` is changed to `public`, Vitest inherits that root and fails to discover tests located in the repository `tests/` folder. The `test.include` option ensures tests under `tests/` are discovered regardless of Vite's `root` setting.
- Line-by-line explanation:
	- `vite.config.js` `test.include`: the glob `tests/**/*.{test,spec}.{ts,tsx,js,jsx}` explicitly points Vitest to the repository `tests/` directory so test discovery works even when the Vite root is different (e.g., `public`).
	- Placing this config in `vite.config.js` keeps test configuration co-located with build/dev config and avoids needing a separate `vitest` block in `package.json`.
- How to run and test locally (commands):

```powershell
npm install
npm test
# or to run vitest directly with verbose output
npx vitest --run
```

- Expected outcome:
	- `npm test` discovers and runs tests under the `tests/` directory (e.g., `tests/money.test.ts`) and exits with code 0 when tests pass.

- Acceptance criteria / Reviewer next steps:
	- Pull the branch and run the commands above.
	- Confirm Vitest no longer reports `RUN .../public` with `No test files found` and instead runs the `tests/` suite.
	- Verify `npm run dev` behavior is unchanged and the app still serves from `http://localhost:5173` with HMR working.

- Suggested follow-up learning items or references:
	- Vitest config docs: https://vitest.dev/config/
	- Vite config docs: https://vitejs.dev/config/

---

Change: Make Vitest include globs resolve from repository root when Vite `root` is `public`
- One-paragraph summary:
	- Updated `vite.config.js` `test.include` to use a repository-root relative glob (`../tests/...`) so Vitest finds test files under the repo `tests/` folder even when Vite's `root` is set to `public`. This avoids Vitest inheriting the Vite dev `root` and searching `public` for tests.
- Line-by-line explanation:
	- `vite.config.js` `test.include`: changed from `tests/**/*...` to `../tests/**/*...` so the glob resolves one directory up from the `public` root into the repository root `tests/` directory.
- How to run and test locally (commands):

```powershell
git checkout -b feature/fix-vitest-include
# apply the change (or pull the branch with the patch)
npm install
npm test
npm run dev
# when vite reports the Local URL (may be 5173 or another port), check:
curl.exe -I http://localhost:5173/   # or use the port shown by vite
```

- Expected outcome:
	- `npm test`: Vitest finds and runs tests from the repository-root `tests/` directory (no “No test files found” due to `public` root).
	- `npm run dev`: Vite serves the app and `curl` returns `HTTP/1.1 200 OK` on the logged port.

- Suggested commit / PR text to pass to the engineer:
	- Title: fix: make Vitest discover tests when Vite root is public
	- Body: Adjust Vitest include globs to resolve from repo root when Vite `root` is public.
	
	Validation steps:
	- `git checkout -b feature/fix-vitest-include`
	- `npm install`
	- `npm test` (expect tests to run)
	- `npm run dev` and confirm the dev server responds with 200 OK at the logged port

---

8) Change: Enable `rusqlite` `bundled` feature in Cargo.toml
- One-paragraph summary:
	- Updated `src-tauri/Cargo.toml` to set `rusqlite = { version = "^0.29", features = ["bundled"] }`. This instructs `rusqlite` to build and link a bundled SQLite library at compile time, avoiding platform-specific linking problems when a system SQLite dev library is not present.
- Line-by-line explanation:
	- `src-tauri/Cargo.toml`: under `[dependencies]`, replaced the plain `rusqlite = "^0.29"` with a table including `features = ["bundled"]` so Cargo builds the bundled SQLite C sources as part of the crate build.
- How to run and test locally (commands):

```bash
cd src-tauri
cargo clean
cargo test --verbose 2>&1 | Out-File -FilePath '..\\cargo-test.log' -Encoding utf8
```

- Suggested follow-up learning items:
	- Read `rusqlite` docs about the `bundled` feature and trade-offs (build time vs system library reliance).
	- For production, evaluate whether bundling SQLite or relying on a system-provided SQLite is preferable for security/packaging.
- Implementation TODOs for reviewer / next steps:
	- Run the test commands and attach `../cargo-test.log` for verification.

7) Change: Enable Tauri allowlist to match `api-all` feature
- One-paragraph summary:
	- Updated `src-tauri/tauri.conf.json` to include an `allowlist` with `"all": true`. This aligns the runtime config with the Rust crate feature `api-all` (used in `Cargo.toml`) and prevents tauri-build from failing due to mismatched allowlist settings during compile/test.
- Line-by-line explanation:
	- `src-tauri/tauri.conf.json`: under the existing `tauri` object, added `"allowlist": { "all": true }`. This setting enables all Tauri APIs from the configuration side so the build-time codegen and runtime features are consistent.
- How to run and test locally (commands):

```bash
cd src-tauri
cargo clean
cargo test --verbose 2>&1 | Out-File -FilePath '..\\cargo-test.log' -Encoding utf8
``` 

- Suggested follow-up learning items:
	- Review Tauri's `tauri.conf.json` allowlist docs and security implications of enabling `all` APIs.
	- Consider restricting the allowlist to only needed APIs before production packaging.
- Implementation TODOs for reviewer / next steps:
	- Run the test commands on a Windows dev machine and attach `../cargo-test.log`.
	- If other build errors surface (MSVC/linker), ensure the Windows native toolchain is installed.

13) Change: Add npm `tauri` script and `@tauri-apps/cli` devDependency
- One-paragraph summary:
	- Added `tauri` and `tauri:build` npm scripts to the repository root `package.json` so reviewers and contributors can run the Tauri dev flow from the repo root using `npm run tauri` and `npm run tauri:build`. Also added `@tauri-apps/cli` as a devDependency to make the Tauri CLI available locally for consistent developer experience.
- Line-by-line explanation:
	- `package.json` `scripts.tauri`: runs `tauri dev` which starts the Tauri dev process (bundles frontend with Vite and runs the Rust backend host).
	- `package.json` `scripts["tauri:build"]`: runs `tauri build` to create a production package.
	- `package.json` `devDependencies.@tauri-apps/cli`: developer tool providing the `tauri` binary; installing as a devDependency avoids requiring a global install.
- How to run and test locally (commands):

```bash
npm ci
npm test -- --run
npm run build
npm run tauri   # starts Tauri dev (frontend+backend)
node scripts/tauri-allowlist-checker.js
```

- Suggested follow-up learning items:
	- If `npm run tauri` still fails, run `npx @tauri-apps/cli dev` to use the local CLI binary.
	- Verify `tauri.conf.json` allowlist is minimal and update `src-tauri/Cargo.toml` features if needed to match the runtime allowlist.

- Implementation TODOs (for engineers / reviewers):
	- Run the commands above and attach dev logs to the PR if errors occur.
	- If CI or contributor machines prefer a global CLI, document it in CONTRIBUTING instead of committing the devDependency.
	- Clean up any Rust warnings (unused imports) surfaced during `cargo test` in `src-tauri/src/db.rs` and `src-tauri/src/main.rs`.

10) Change: Map frontend `tauri` module label to `invoke` in checker report
- One-paragraph summary:
	- Improved the allowlist checker (`scripts/tauri-allowlist-checker.js`) to emit a mapped module list that translates the frontend module label `tauri` (produced when code imports `@tauri-apps/api` without a specific submodule) to the clearer reviewer-facing key `invoke`. This makes `allowlist-report.json` more actionable when selecting minimal `tauri.conf.json` allowlist keys.
- Line-by-line explanation:
	- In `scripts/tauri-allowlist-checker.js` the script already detects `@tauri-apps/api/*` imports and collects the module names in `frontendModules`.
	- The change adds a small `moduleLabelMap = { 'tauri': 'invoke' }` and computes `frontendModulesMapped` by replacing known ambiguous labels with reviewer-friendly keys.
	- The report now includes both `frontendModules` (raw detections) and `frontendModulesMapped` (mapped reviewer keys) so maintainers can see raw context and the suggested allowlist mapping.
- How to run and test locally (commands):

```bash
node scripts/tauri-allowlist-checker.js
jq '.frontendModulesMapped' allowlist-report.json
```

Expect `"invoke"` to appear in `frontendModulesMapped` when the frontend uses `@tauri-apps/api` or `invoke(...)`.
- Suggested follow-up learning items:
	- Extend `moduleLabelMap` with additional mappings as reviewers prefer (e.g., `fs` -> `fs`, `dialog` -> `dialog`).
	- Add small unit tests for the checker script (e.g., sample input files, expected JSON output) to prevent regressions.
- Implementation TODOs (for engineers / PRs):
	- Include the mapping rationale in the PR body and mention any additional allowlist keys added to `src-tauri/tauri.conf.json`.
	- If reviewers prefer different labels, update `moduleLabelMap` accordingly and document the change in this file.

11) Change: Remove `api-all` feature from `tauri` in `src-tauri/Cargo.toml`
- One-paragraph summary:
	- Replaced the `tauri` dependency that enabled the broad `api-all` feature with a minimal dependency declaration (`tauri = { version = "^1.2" }`). This prevents the Tauri build script from failing when `tauri.conf.json` intentionally defines a minimal allowlist and avoids expanding the runtime API surface unintentionally.
- Line-by-line explanation:
	- `src-tauri/Cargo.toml` dependency line: removing `features = ["api-all"]` stops Cargo from enabling all Tauri API features at compile time. The repo's allowlist enforces minimal runtime permissions; keeping feature flags narrow ensures the build script's feature-to-allowlist validation passes.
- How to run and test locally (commands):

```powershell
cd src-tauri
cargo clean
cargo test --verbose
cd ..
node scripts/tauri-allowlist-checker.js
``` 

- Suggested follow-up learning items:
	- Read Tauri feature flags documentation to understand mapping between crate features and runtime allowlist keys.
	- If new frontend APIs are added, update `src-tauri/tauri.conf.json` accordingly and re-run the checker.
- Implementation TODOs for reviewer / next steps:
	- Verify `cargo test` completes on Windows CI and that `allowlist-report.json` shows `allowAll: false`.
	- If additional Tauri APIs are truly required, prefer listing explicit features (e.g., `api-invoke`) and mirror those in `tauri.conf.json` with justification in the PR description.

---

Change: Remove UTF-8 BOM from `src-tauri/tauri.conf.json`
- One-paragraph summary:
	- The Tauri build script failed parsing `src-tauri/tauri.conf.json` due to a leading UTF-8 BOM (bytes EF BB BF). I removed the BOM by re-saving the file as UTF-8 without BOM so `tauri-build` can parse the JSON and `cargo test` can proceed.
- Line-by-line explanation:
	- `src-tauri/tauri.conf.json`: the file contained a leading BOM which some JSON parsers (including the build helper) treat as invalid input. Rewriting the file without the BOM preserves the JSON content while ensuring the bytes start with `{`.
- How to validate locally:
	1. Confirm the file no longer contains the BOM (PowerShell):

	```powershell
	Get-Content -Path E:\Documents\Coding_Development\ClinchrFT\src-tauri\tauri.conf.json -Encoding Byte | Select-Object -First 3 | ForEach-Object { "{0:X2}" -f $_ }
	# Expect output starting with 7B (the '{' character), not EF BB BF
	```

	2. Re-run the previous failing command and confirm build script can read the file:

	```powershell
	cd src-tauri
	cargo clean
	cargo test -v
	```

- Suggested follow-ups:
	- Add a pre-commit hook or editor config to ensure JSON files are saved as UTF-8 without BOM (particularly on Windows editors that may default to BOM-enabled saves).
	- If CI re-writes files, ensure an early validation step checks `tauri.conf.json` validity (e.g., `node -e "JSON.parse(require('fs').readFileSync('src-tauri/tauri.conf.json','utf8'))"`).

---

Follow-up: Automated validation and pre-commit guidance

- One-paragraph summary:
	- Added a repository-level validation script `scripts/validate-tauri-conf.js` and an npm script `validate:tauri-conf` to detect leading UTF-8 BOMs and JSON parse errors early (locally or in CI).

- How to run locally:

```powershell
npm run validate:tauri-conf
```

- Pre-commit / CI suggestions:

	- CI: add `npm run validate:tauri-conf` as an early step in your CI workflow to fail fast on malformed `tauri.conf.json`.
	- Git hooks: add a pre-commit hook that runs `npm run validate:tauri-conf` (via Husky or a simple script). If you prefer not to add Husky, provide a `.githooks/pre-commit` script and set `git config core.hooksPath .githooks` for contributors.
	- Editor guidance: recommend workspace setting for VS Code:

	```
	"files.encoding": "utf8"
	```

	- If any build or CI step rewrites `tauri.conf.json`, ensure it writes UTF-8 without BOM (Node: `fs.writeFileSync(path, content, { encoding: 'utf8' })`).

---

- Reviewer next steps:
	- Re-run the `cargo test` that previously failed and confirm the JSON parse error is resolved.
	- If tests still fail, follow the earlier diagnostic steps in the ticket (check `TAURI_CONFIG` env var, file permissions, and any build-time modifications).

---

Change: Add Tauri allowlist policy text, CI check, and PR checklist item
- One-paragraph summary:
	- Added a short policy paragraph to the engineer agent prompt, ensured the PR template includes a tauri allowlist checkbox, and verified the CI workflow runs the `tauri-allowlist-checker.js`. These small repository hygiene changes help enforce a minimal Tauri allowlist and make allowlist decisions visible in PRs.
- Line-by-line explanation:
	- `.github/agents/engineer.agent.md`: inserted the explicit allowlist policy paragraph so automated engineer agents and contributors follow the minimal-privilege guidance when editing `src-tauri/tauri.conf.json`.
	- `.github/PULL_REQUEST_TEMPLATE.md`: corrected the checklist formatting and ensured a line exists prompting authors to document allowlist changes and justifications.
	- `.github/workflows/ci.yml`: the workflow already runs `node scripts/tauri-allowlist-checker.js`; reviewers should confirm this step appears in CI runs and fails on disallowed config (e.g., `allowlist.all: true`).
- How to run and test locally (commands):

```powershell
# Validate the repository-level allowlist check runs locally
node scripts/tauri-allowlist-checker.js

# Run CI-equivalent local checks (frontend + Rust tests)
npm ci
npx vitest run
cd src-tauri && cargo test --verbose
```
- Suggested follow-up learning items or references:
	- Read Tauri allowlist docs and the mapping between frontend API usage and `tauri.conf.json` keys.
	- Extend `scripts/tauri-allowlist-checker.js` to include small sample-based unit tests.
- Reviewer handoff / next steps:
	- Confirm CI runs and that the allowlist checker step fails when `src-tauri/tauri.conf.json` contains `allowlist.all: true`.
	- When adding native APIs, include `allowlist-report.json` output and a mapping explanation in the PR body.

**Reviewer Handoff**

- **PR / Commit:** include the edits to `src-tauri/src/db.rs` (update_transaction refactor), `src-tauri/src/commands.rs`, `src-tauri/src/main.rs`, and this `docs/learning-artifacts.md` entry. Provide one-paragraph summary + annotated notes in the PR body.
- **CI verification:** run the full CI pipeline (Windows and other runners). Ensure `cargo test` and `npm test` pass and `scripts/tauri-allowlist-checker.js` passes.
- **Runtime check:** exercise `update_transaction` via the app or `invoke` with representative data; run DB-related integration tests.
- **Code audit:** inspect `src-tauri/src/db.rs` for any temporary-borrow patterns; the `update_transaction` function was refactored to use an explicit parameter index and owned `Value` instances.
- **Fix warnings:** removed unused imports in `src-tauri/src/commands.rs` and `src-tauri/src/main.rs`.
- **SQLite config:** confirm `rusqlite` is built with the desired linking strategy on CI (e.g., `bundled` feature) and adjust runners to install the native sqlite dev libs if not using `bundled`.
- **Optional improvement:** add an integration test to cover `update_transaction` through the Tauri command layer to prevent regressions.
- **Commands to run locally / in CI:**

```powershell
cd src-tauri
cargo clean
cargo test -v

---

Change: Frontend — Change default app font to UTF-8-friendly stack
- One-paragraph summary:
	- Set a global font stack for the frontend to improve Unicode coverage and ensure consistent rendering on Windows-first targets. The app now uses `Segoe UI` as the primary font with `Arial` and `sans-serif` fallbacks. This centralizes font selection in `src/styles.css` so components inherit the stack and avoid scattered overrides.
- Line-by-line explanation:
	- `src/styles.css`: added a global rule `html, body, #root { font-family: "Segoe UI", Arial, sans-serif; }` and removed the duplicated font declaration from `.app-container` so all UI elements inherit the same font stack.
	- `index.html`: verified the page includes `<meta charset="utf-8" />` (no change required) to ensure correct UTF-8 document encoding.
	- `tests/font.test.tsx`: new Vitest + jsdom unit test that mounts the app and asserts `getComputedStyle(document.body).fontFamily` includes the expected primary font token (`Segoe UI`).
- How to run and test locally (commands):

```powershell
# Type-check only
npx tsc --noEmit

# Run unit tests (includes the new font test)
npm test

# Start the dev server for manual spot-checks
npm run dev
```
- Suggested follow-ups:
	- Consider bundling Noto Sans or another Unicode-complete font for broader glyph coverage; evaluate licensing and package size trade-offs before shipping.
	- If shipping a custom font, add it under `public/fonts/` and reference via `@font-face` in `src/styles.css`, and document packaging steps.
- Reviewer handoff / TODOs:
	- Run `npx tsc --noEmit` and `npm test` to validate no regressions.
	- Manually open the app with `npm run dev` and visually inspect a few pages for text rendering and layout regressions.
	- If a platform-specific font is preferred on non-Windows targets, add a platform-aware CSS stack and document the choice in this artifact.
```

and for frontend/tests:

```bash
npm ci
npm test
```

---

Follow the project's normal PR flow: open `feature/transactions-crud` branch, push changes, and request `@reviewer` to run CI and verify runtime behavior.

	---

	12) Change: Convert `tests/checker.test.js` to use ESM `import`
	- One-paragraph summary:
		- Replaced CommonJS `require()` usage in `tests/checker.test.js` with ESM `import` statements so Vitest can be imported and executed as an ES module. This avoids the runtime error `Vitest cannot be imported in a CommonJS module using require()` and allows the test runner to execute the checker test alongside existing TypeScript/ESM tests.

	- Line-by-line explanation:
		- `import fs from 'fs'`, `import path from 'path'`, `import os from 'os'`, `import cp from 'child_process'`: standard Node ESM imports for filesystem and child process helpers.
		- `import { test, expect } from 'vitest'`: imports Vitest's test APIs as ESM so Vitest is not required inside a CommonJS module.
		- Test body: creates a temporary repository layout under the OS temp directory, writes a minimal React `App.tsx` that calls `invoke(...)`, writes a sample `commands.rs` containing `#[tauri::command]` functions, writes a minimal `tauri.conf.json`, runs the repository checker script with `CLINCHRFT_REPO_ROOT` set to the temp folder, and asserts the produced `allowlist-report.json` contains the expected mapping and command names.

	- How to run and test locally (commands):

	```bash
	cd /d E:\Documents\Coding_Development\ClinchrFT
	npm install
	npm test
	```

	If your environment still treats `.js` files as CommonJS, run the single test directly with Vitest explicitly as a module, or rename to `.test.mjs`. Example to run only the checker test:

	```bash
	npx vitest run tests/checker.test.js
	```

	- Suggested follow-up learning items or references:
		- Read Vitest docs about ESM vs CommonJS module resolution and how test files are treated.
		- Consider adding a linter rule or a pre-commit hook to enforce ESM-style test files to avoid similar breakage.

	- Implementation TODOs / notes for reviewer / next steps:
		- Reviewer: run `npm test` in CI to confirm both `tests/money.test.ts` and `tests/checker.test.js` pass in your environment.
		- If CI agents treat `.js` as CommonJS, consider adding `"type": "module"` to `package.json` or renaming test to `checker.test.mjs`.
		- Confirm no other test files rely on CommonJS `require()`; update them to ESM if needed.

	15) Change: Fix TypeScript test-suite failure and add stable test globals
	- One-paragraph summary:
		- Resolved a TS type-check failure (`TS2349`) in tests and intermittent Vitest runtime errors by exposing Vitest ambient types to the TypeScript compiler and providing a stable `localStorage` shim for the test environment. This prevents `npx tsc --noEmit` from failing due to missing test globals and avoids test flakiness caused by missing or polluted `localStorage` across test files.
	- Line-by-line explanation:
		- `tsconfig.json`: added `"types": ["node", "vitest"]` so the compiler includes Vitest's ambient declarations; added `"allowJs": true` to allow test imports that include `.js` extension to resolve in the TypeScript build step.
		- `vite.config.js`: added `test.setupFiles: ['tests/setupTests.ts']` so the localStorage shim runs before tests.

	---

	Change: Replace inline styles with CSS utility and component classes
	- One-paragraph summary:
		- Replaced several inline `style={{ ... }}` usages with shared CSS utility classes and component-level classes to improve maintainability and theming. Changes focused on toolbar, filters, chart legend buttons, and the app container; new utilities were added to `src/styles.css` for spacing, layout, and buttons.
	- Line-by-line explanation:
		- `src/styles.css`: added utility classes (`.mb-12`, `.mt-8`, `.ml-8`, `.gap-8`), layout helpers (`.row`, `.app-container`, `.center`), button styles (`.btn`, `.btn--toggle`, `.btn--muted`) and `.card` container class.
		- `src/App.tsx`: removed inline padding/font and applied `app-container` and `mb-12` utilities.
		- `src/components/TransactionFilters.tsx`: replaced inline flex container with `.row` and added `.btn` classes to action buttons.
		- `src/components/VisualizationToolbar.tsx`: replaced toolbar margin with `.mb-12`, used `.row` for alignment, and applied `.btn` classes to chart toggle buttons.
		- `src/components/PieChartView.tsx` & `src/components/StackedBarView.tsx`: applied `.btn`/`.btn--toggle` to legend/category toggles; retained inline dynamic background colors to preserve color mapping behavior.
	- How to run and test locally (commands):

	```powershell
	# Type-check
	npx tsc --noEmit

	# Run tests
	npm test

	# Run dev server for visual verification
	npm run dev
	```
	- Suggested follow-up learning items or references:
		- Explore CSS utility approaches (Tailwind) vs component-scoped CSS modules for long-term strategy.
		- Consider adopting CSS modules or CSS-in-JS for per-component styling if class name collisions become a concern.
	- Implementation TODOs / Reviewer handoff:
		- Run `npx tsc --noEmit` and `npm test` to confirm no regressions.
		- Manually inspect `Transactions` and `Dashboard` pages under `npm run dev` to verify visuals.
		- Continue converting remaining inline styles (~47 occurrences) incrementally, prioritizing shared controls and lists.
		- Update tests that assert layout by style to assert class presence or ARIA/state instead.

		- `tests/setupTests.ts`: new file providing a minimal `localStorage` implementation and a `beforeEach` hook that clears storage before every test.
	- How to run and test locally (commands):

	```powershell
	npx tsc --noEmit
	npm test
	```
	- Suggested follow-up learning items or references:
		- Vitest setup files: https://vitest.dev/config/#setupfiles
		- TypeScript `types` compiler option: https://www.typescriptlang.org/tsconfig#types
	- Reviewer handoff:
		- Verify `npx tsc --noEmit` succeeds locally.
		- Run `npm test` and confirm all tests pass.
		- If tests still show mixed `.js`/`.ts` resolution problems, consider normalizing imports in tests to omit extensions and remove `allowJs`.

14) Change: Align Vite and `@vitejs/plugin-react` versions to resolve install failure

---

Change: Upgrade Tauri Rust crates to v2 to match CLI/NPM v2

- One-paragraph summary:
	- Updated `src-tauri/Cargo.toml` to use Tauri crates v2 (`tauri = "2"` and `tauri-build = "2"`) so the Rust side aligns with the installed `@tauri-apps/cli` / `@tauri-apps/api` v2 schema. This resolves the build-time schema validation error where `tauri-build` v1 rejected v2-shaped `tauri.conf.json` (unknown top-level `app` field).
- Line-by-line explanation:
	- `src-tauri/Cargo.toml` dependency lines: changed `tauri` from `^1.2` to `2` and `tauri-build` from `^1.2` to `2`. This instructs Cargo to fetch the Tauri v2 crates which understand the v2 `tauri.conf.json` shape.
	- No source code edits were made in this commit; Rust API surface changes may still be required depending on usage of Tauri APIs in `src-tauri/src/*.rs`.
- How to run and test locally (commands):

```powershell
cd src-tauri
cargo update
cd ..
node ./scripts/validate-tauri-conf.js
node ./scripts/tauri-allowlist-checker.js
npm run tauri
```

- Suggested follow-up learning items or references:
	- Read Tauri v2 migration notes and changelog for Rust API changes: https://tauri.app/v2/guides/migration
	- Review `src-tauri/src/*.rs` for any deprecated v1 APIs (e.g., `tauri::Builder` or feature flags) and adjust per v2 docs.
- Implementation TODOs / reviewer handoff (next steps for `@reviewer`):
	1. Run the commands above on a Windows machine with Rust/MSVC installed.
	2. If `cargo` compile errors occur, inspect `src-tauri/src/*.rs` and adapt code to Tauri v2 API (likely small changes around builder/context usage or feature flags).
	3. Re-run `npm run tauri` and attach the new `tauri-info.log` and `allowlist-report.json` if successful.
	4. If Rust API changes are non-trivial, open a follow-up `feature/tauri-v2` branch and document the necessary code edits in the PR body with annotated explanations.

---

**Reviewer Handoff**

- Implemented change: `src-tauri/Cargo.toml` updated to Tauri v2 crates.
- Assumptions: The frontend CLI & `@tauri-apps/api` are already v2; no Rust source edits were applied in this patch.
- Areas to verify during review:
  - Compile the Rust project and fix any v2 API breakages in `src-tauri/src/`.
  - Ensure `tauri.conf.json` remains valid for v2 and the allowlist checker passes.
  - Run full acceptance checks: `npm run dev` (frontend) and `npm run tauri` (full desktop dev).

- Commands for reviewer to run:

```powershell
cd src-tauri
cargo update
cargo clean
cargo build --verbose
cd ..
node ./scripts/validate-tauri-conf.js
node ./scripts/tauri-allowlist-checker.js
npm run tauri
```

If you'd like, I can continue by running the minimal code changes required in `src-tauri/src/*.rs` to compile under Tauri v2 — tell me and I'll proceed with a focused patch and include the required teaching artifacts.
- One-paragraph summary:
	- Updated `package.json` devDependency `@vitejs/plugin-react` from `^4.0.0` to `^5.0.0` so the plugin's peer dependency range includes `vite@8.x`. This resolves an `ERESOLVE` peer dependency error that blocked `npm ci` and prevented running frontend tests and Tauri dev.
- Line-by-line explanation:
	- `package.json` `devDependencies.@vitejs/plugin-react`: bumped to `^5.0.0` which declares compatibility with Vite 8; no other dependency changes were made.
	- No changes were required in Vite config or source files because the plugin API between v4 and v5 is backward-compatible for this project.
- How to run and test locally (commands):

```bash
cd /d E:\Documents\Coding_Development\ClinchrFT
npm ci
npm test -- --run
npm run build
npm run tauri    # or: npx @tauri-apps/cli dev
node scripts/tauri-allowlist-checker.js
cd src-tauri && cargo test
```
- Suggested follow-up learning items:
	- Review npm peer dependency resolution behavior and the meaning of `ERESOLVE` vs `--legacy-peer-deps`.
	- Read the `@vitejs/plugin-react` release notes for v5 to see any migration notes if the project adopts advanced Vite plugin features.
- Implementation TODOs (for reviewers / next steps):
	- Run the commands above and confirm `npm ci` succeeds without `--legacy-peer-deps`.
	- If CI pins older Vite versions, ensure the CI Node cache is cleared or update any lockfiles accordingly.

---

Change: Backup and replace `src-tauri/tauri.conf.json` with a minimal Tauri v2 config

- One-paragraph summary:
	- Backed up the existing `src-tauri/tauri.conf.json` to `src-tauri/tauri.conf.json.bak` and replaced it with a minimal Tauri v2 configuration that sets a development `devPath`, `distDir`, disables global allowlist (`all: false`), and adds a minimal `bundle.active` flag. Captured `npm run tauri` and `npx tauri info --verbose` outputs to `tauri-dev.log` and `tauri-info.log` for debugging.

- Line-by-line explanation / mapping:
	- `build.devPath`: points to the Vite dev server used during development (`http://localhost:5173`).
	- `build.distDir`: the production dist output relative to `src-tauri`.
	- `tauri.bundle.active`: marks bundling as active for developer clarity.
	- `tauri.allowlist.all: false`: ensures the runtime allowlist is minimal; add only required keys.
	- `tauri.security.csp: null`: left explicit as null per the minimal template provided by reviewers.

- How to run and validate locally (commands):

```powershell
cd 'e:\\Documents\\Coding_Development\\ClinchrFT'
# run Tauri dev and capture logs
npm run tauri > tauri-dev.log 2>&1
# capture Tauri environment info
npx tauri info --verbose > tauri-info.log 2>&1
```

- What was changed (files):
	- `src-tauri/tauri.conf.json` — replaced with minimal config
	- `src-tauri/tauri.conf.json.bak` — backup of the previous config (overwritten/updated)
	- `tauri-dev.log`, `tauri-info.log` — generated logs in the repo root

- Reviewer next steps / handoff to `@reviewer`:
	1. Inspect `src-tauri/tauri.conf.json` and confirm the minimal allowlist meets expected front-end API needs.
	2. Open and attach `tauri-dev.log` and `tauri-info.log` to the PR if `npm run tauri` still errors.
	3. If additional allowlist keys are required, run `node scripts/tauri-allowlist-checker.js` and update `src-tauri/tauri.conf.json` accordingly, documenting the mapping in the PR body.

	- If any runtime plugin incompatibilities surface, revert to a compatible Vite version or adapt the code per plugin migration notes.

---

Change: Transactions CRUD implementation (summary)
- One-paragraph summary:
	- Implemented backend DB helpers and Tauri commands for transactions CRUD, wired frontend services and simple UI components (`TransactionList`, `TransactionForm`) to call the new commands. This enables create/read/update/delete flows persisted to a local SQLite DB under the application data folder.

- Line-by-line explanation / annotated notes:
	- `src-tauri/src/db.rs`: added `open_db`, `run_migrations`, `get_transactions`, `insert_transaction`, `update_transaction`, `delete_transaction`. Introduced `TransactionRow`, `CreateTransaction`, and `UpdateTransaction` types with `serde(rename_all = "camelCase")` so JSON keys match the renderer. Unit tests added that exercise a full CRUD roundtrip in an in-memory DB.
	- `src-tauri/src/commands.rs`: added Tauri commands `create_transaction`, `update_transaction`, `delete_transaction`, and updated `get_transactions` to call DB helpers. Commands return user-friendly error messages and avoid leaking internal paths.
	- `src-tauri/src/main.rs`: registered the new commands in `invoke_handler` so the frontend can call them.
	- `src/services/tauri-api.ts`: added `createTransaction`, `updateTransaction`, and `deleteTransaction` wrappers around `invoke`.
	- `src/pages/Transactions.tsx`: replaced mock data with real fetch from `getTransactions`, added create/edit modal flow that uses `TransactionForm` and `TransactionList` components.
	- `src/components/TransactionList.tsx`: new presentational table with Edit/Delete actions.
	- `src/components/TransactionForm.tsx`: new form for create/edit flows; uses `dollarsToCents`/`centsToDollars` from `src/lib/money.ts`.
	- `src/types/index.ts`: aligned `categoryId` to be optional to match backend representation.

- How to run and test locally (commands)

```bash
npm install
npm run dev      # frontend only
# in a separate terminal (requires Rust + Tauri toolchain):
cd src-tauri
cargo test       # runs Rust unit tests
cargo tauri dev  # runs Tauri dev with backend + frontend
```

- Suggested follow-ups / learning items:
	- Add accounts/categories CRUD and present display names in the transactions list.
	- Add validation and nicer UX for the TransactionForm (selects for accounts/categories).
	- Implement a migration runner that reads `db/migrations/*.sql` files instead of embedding DDL.

- Implementation TODOs for reviewer / next steps:
	- Run `cargo test` and `npm run dev` and verify create/edit/delete flows persist to `%APPDATA%/ClinchrFT/clinchrft.db`.

---

Change: Add DB-path override and command-layer roundtrip test
- One-paragraph summary:
	- Added an environment-variable override for the application DB path (`CLINCHRFT_DB_PATH`) in `src-tauri/src/commands.rs` and a unit test that exercises the Tauri command wrappers (`create_transaction`, `update_transaction`, `delete_transaction`, `get_transactions`) end-to-end against a temporary DB file. This provides a lightweight integration check that the command layer wiring and DB helpers cooperate and makes CI/local tests avoid touching a user's real AppData path.

- Line-by-line explanation:
	- `src-tauri/src/commands.rs::db_path()`:
		- Checks `CLINCHRFT_DB_PATH` env var and uses it if set; otherwise falls back to the existing `%APPDATA%` location. This allows tests to redirect DB location to a temp file.
		- Keeps the existing behavior for normal runs so the app still stores `clinchrft.db` under the application data folder.
	- `#[cfg(test)] mod tests` (in `commands.rs`):
		- Uses `tempfile::NamedTempFile` to create a temp path, sets the env var to that path, then calls the command wrappers directly:
			- `create_transaction(...)` to insert a row.
			- `update_transaction(...)` to modify the inserted row and assert the changed value.
			- `delete_transaction(...)` and `get_transactions()` to assert the row was removed.

- How to run and test locally (commands):

```powershell
cd src-tauri
cargo clean
cargo test -v
```


- Suggested follow-up learning items or references:
	- Add a dedicated integration test that spins up a minimal Tauri `Builder` and invokes commands via the real IPC layer for higher-fidelity coverage.
	- Consider using a test-only feature flag that isolates Tauri-specific tests from unit tests when CI runners lack native GUI dependencies.

- Implementation TODOs / next steps for reviewer:
	- Run `cargo test` on Windows and one non-Windows runner in CI to confirm rusqlite linking works (the repo uses the `bundled` feature to avoid system sqlite dependency).
	- If you want IPC-level integration tests, request that the `@planner` create a task specifying test harness requirements (App builder, headless mode, and any allowlist adjustments).

Reviewer handoff:
- What I implemented: `CLINCHRFT_DB_PATH` override and a roundtrip test in `src-tauri/src/commands.rs`.
- Assumptions: tests may set `CLINCHRFT_DB_PATH` to avoid writing to `%APPDATA%`; the existing `rusqlite` bundled feature is used for predictable CI linking.
- Areas for attention in review: ensure CI runners permit building `rusqlite` with the `bundled` feature and that any new test artifacts are acceptable in your CI policy.

Next steps for you / `@reviewer`:
- Run `cd src-tauri && cargo test -v` on your CI runners (Windows + non-Windows) and attach logs if failures occur.
- Optionally ask `@planner` to define an IPC-level integration test task if you want the test to exercise `invoke` through Tauri's runtime instead of calling the command functions directly.

	- Review Tauri allowlist and ensure `tauri.conf.json` contains only the necessary keys for `invoke` usage.
	- Confirm that JSON field naming stays consistent across frontend and backend; tests cover this for basic cases.

---

Change: Fix borrow-of-temporary in `src-tauri/src/db.rs` (E0716)
- One-paragraph summary:
	- Resolved a compile-time borrow error where the code pushed a reference to a temporary `rusqlite::types::Value` (created inline) into a vector of references. The fix pushes owned `Value` instances into the parameter vector and consumes it when executing the prepared statement, avoiding dangling references and ensuring `cargo test` can compile.
- Line-by-line explanation:
	- In `update_transaction`, the original code collected `params_vec.iter()` into a `Vec<&Value>` and then attempted to push `&Value::from(id.to_string())` (a temporary). That temporary was dropped at statement end, leaving a dangling reference.
	- The change replaces the reference-based approach with owned values: `params_vec.push(Value::from(id.to_string()))` and then passes the iterator `params_vec.into_iter()` to `rusqlite::params_from_iter`, which consumes the owned values.
	- This approach is simpler and safer: it avoids lifetime gymnastics and leverages `rusqlite`'s ability to accept owned `Value` items as parameters.

---

Change: Fix pie chart rendering when single category is selected
- One-paragraph summary:
	- Resolved a bug where the pie chart on the Dashboard showed "Total: 0.00" when a user selected a single category from the filter toolbar. Root cause: Dashboard logic tried to call `getTransactionsAggregateBySubcategory` when exactly one category was selected, intending to show a subcategory breakdown. However, when transactions lack explicit `sub_category_id` values (they are NULL), the backend subcategory aggregation query returned no data, causing the pie chart to render as empty. Solution: simplified Dashboard logic to **always use `getTransactionsAggregateByCategory`** regardless of how many categories are selected. The backend filter fields (`categoryIds`, `subCategoryIds`) handle the filtering, and the frontend receives properly aggregated data that always renders. This approach is simpler, avoids edge cases with NULL subcategories, and lets users see their data immediately upon selecting a category.
- Line-by-line explanation:
	- `src/pages/Dashboard.tsx` (useEffect hook): Removed the single-category detection logic that branched between subcategory and category aggregation. The effect now always calls `getTransactionsAggregateByCategory(filters)` and passes the current filter object unchanged. The backend SQL query respects the `categoryIds` and `subCategoryIds` arrays in the filter, so:
		- When one category is selected: backend returns `{categoryId: "c1", totalAmountCents: 5000}` and pie chart shows one slice.
		- When multiple categories are selected: backend returns multiple category aggregates and pie chart shows multiple slices (one per category).
		- When specific subcategories are selected (with no parent category selected): backend filters by `sub_category_id IN (...)` and returns matching aggregates.
	- The removed logic was `if (catIds && catIds.length === 1) { getTransactionsAggregateBySubcategory(...) } else { getTransactionsAggregateByCategory(...) }` — this was well-intentioned (show subcategory breakdown for single parent) but fragile because it assumed transactions would always have explicit subcategories.
- How to run and test locally (commands):

```powershell
# TypeScript checks and frontend tests
npx tsc --noEmit
npm test

# Manual testing: full Tauri runtime
npm run tauri
# 1. Navigate to Dashboard
# 2. Click the category filter dropdown, select just "test" category
# 3. Confirm pie chart renders with data (not "Total: 0.00")
# 4. Select multiple categories → pie chart shows multiple slices
# 5. Clear all filters → pie chart shows all categories aggregated
# 6. Navigate to Transactions page and back → filters persist and pie chart re-renders correctly
```
- Suggested follow-up learning items or references:
	- SQL NULL semantics: understand why `WHERE sub_category_id IN (...)` returns no rows when transactions have NULL sub_category_id (NULL is never equal to any value, not even NULL itself in SQL).
	- Hierarchical filtering strategies: when you have optional child data, prefer filtering at the parent level (simpler, more predictable) vs. trying to break down by children (fragile if children are sparse or missing).
	- React conditional rendering and aggregation logic: keep Dashboard's data-fetching logic simple and let the backend handle complex filters; avoid client-side branching on filter shape.
- Reviewer handoff / next steps:

---

Change: Fix missing Tauri command registration for subcategory aggregation
- One-paragraph summary:
	- Resolved a critical runtime defect where the frontend `get_transactions_aggregate_by_subcategory` Tauri command invocation would fail with "command not found" error. The Rust function was properly implemented and decorated with `#[command]` in `commands.rs`, but was missing from the `generate_handler!` macro in `main.rs`. This prevented the Tauri IPC bridge from routing the frontend's `core.invoke()` call to the backend function. Solution: added `commands::get_transactions_aggregate_by_subcategory` to the Tauri handler registration list alongside the other aggregation commands, ensuring the IPC route exists for the frontend to communicate with the backend.
- Line-by-line explanation:
	- `src-tauri/src/main.rs` (lines 20–24): The `tauri::generate_handler!` macro accepts a comma-separated list of command names and generates the IPC routing logic. The list included `get_transactions_aggregate_by_category` and `get_transactions_aggregate_by_date`, but was missing `get_transactions_aggregate_by_subcategory`. Without this entry, when the frontend invoked `core.invoke('get_transactions_aggregate_by_subcategory', args)`, Tauri's runtime would not find a matching handler and would return a "command not found" error.
	- `src/services/tauri-api.ts` (line 266): The frontend already had the correct invocation: `core.invoke('get_transactions_aggregate_by_subcategory', args)`. This was waiting for the backend handler to be registered.
	- `src-tauri/src/commands.rs` (lines 250–280): The Rust implementation of `get_transactions_aggregate_by_subcategory` was complete and correctly decorated with `#[command]`. The `#[command]` macro marks functions as Tauri commands, but they must also be listed in the `generate_handler!` macro to be activated in the app's IPC layer.
	- Why it was missed: The Phase 1 efficiency improvements were primarily documentation and dependency management (non-code changes). The backend command existed from earlier development but the handler registration was an oversight. The fix is a one-line addition to the handler list.
- How to run and test locally (commands):

```powershell
# Verify the Tauri build compiles with the handler
cd src-tauri
cargo build
cargo test

# Verify the frontend tests still pass
cd ..
npm test

# Manual integration test: run the full Tauri dev environment
npm run tauri
# Navigate to Dashboard, select a single subcategory from the filter dropdown
# Observe: pie chart renders with data (should not show "Total: 0.00" or console errors)
# Open DevTools (F12) and check the Network tab under "Tauri IPC" for the command invocation
# Verify: `get_transactions_aggregate_by_subcategory` request succeeds with HTTP 200 response
```
- Suggested follow-up learning items or references:
	- **Tauri IPC bridge:** [Tauri Invoke Guide](https://tauri.app/docs/guides/invoke/) explains how frontend-to-backend command calls work. The `generate_handler!` macro creates the routing table; missing a command here breaks the route.
	- **Rust macros and code generation:** The `#[command]` attribute macro marks a function as eligible for Tauri exposure, but the `generate_handler!` compile-time macro generates the actual routing logic. Both are required: the attribute marks the function, the macro registers it.
	- **Tauri browser DevTools:** Use DevTools → Console or Network tabs to inspect IPC invocations during development. Look for Tauri IPC messages to debug invoke failures.
	- **Testing Tauri commands:** Unit tests can call Tauri command functions directly from Rust code, but integration tests require a full app runtime to test the IPC bridge (the frontend-to-backend communication).
- Reviewer handoff / next steps:
	- Run full test suite: `npm test`, `npx tsc --noEmit`, and `cd src-tauri && cargo test` to ensure all implementations pass.
	- Check the browser DevTools console while in dev mode to confirm no Tauri IPC errors appear.
	- Manually test the subcategory filter by selecting one from the Dashboard and verifying the pie chart updates.

---

## Phase 2: Frontend/Backend Improvements

Change: Custom Error Hook, Filter Normalization, Money Validation
- One-paragraph summary:
	- Implemented three improvements to enhance error handling, filter consistency, and financial data quality. (1) Created `useAsyncError` hook to centralize error state management and backend error message mapping in form components, replacing duplicated try/catch logic with a reusable pattern that maps database errors (UNIQUE constraint, FOREIGN KEY, DB locked) to user-friendly messages. (2) Created `filter-normalization.ts` utilities to normalize filter shapes between the frontend (single-select `categoryId`) and backend (array-based `categoryIds`), ensuring consistent filter structures across Dashboard and Transactions pages and preventing silent failures from shape mismatches. (3) Enhanced `dollarsToCents()` in `money.ts` with regex-based input validation (`/^-?\d+(\.\d{1,2})?$/`) to prevent silent NaN results from invalid currency input, throwing descriptive errors instead. Integrated useAsyncError into TransactionForm with money validation error handling, updated Transactions page component props to match new multi-select interface, and ensured all changes compile without TypeScript errors and pass 41/42 unit tests (one pre-existing subcategory label test remains).
- Line-by-line explanation (detailed in separate artifact):
	- See `docs/learning-artifacts/phase-2-implementation.md` for comprehensive line-by-line walkthroughs covering: useAsyncError hook design and error message mapping, filter normalization flow (single → array → backend), and money validation regex pattern and integration. File includes code examples, architecture rationale, troubleshooting guide, and testing instructions.
- How to run and test locally (commands):

```powershell
# TypeScript type-check
npx tsc --noEmit

# Unit tests (should show 41 passed, 1 pre-existing failure in create-transaction-with-subcategory)
npm test -- --run

# Rust backend tests
cd src-tauri && cargo test

# Manual testing
npm run tauri

---

Change: Backend Error Standardization & Structured Error Codes (Phase 3, Task 2)
- One-paragraph summary:
	- Implemented a centralized, typed error architecture for all 29 Tauri backend commands by creating an `AppError` enum with 8 error variants (DbOpen, DbQuery, NotFound, ForeignKeyViolation, DuplicateEntry, ValidationError, InvalidAmount, IoError) and implementing a `Display` trait that converts errors to a structured "ERR_*:..." format (e.g., "ERR_FOREIGN_KEY", "ERR_NOT_FOUND:account 123", "ERR_DUPLICATE"). This replaces 29 instances of ad-hoc error formatting strings with a consistent, parseable format. Created a `From<rusqlite::Error>` implementation that detects SQLite constraint violations (extended code 787 → ForeignKeyViolation, 2067 → DuplicateEntry, 275 → CheckViolation) and maps them to specific variants. Refactored all 29 command functions to use `AppError::from()` conversions instead of inline error formatting, enabling the frontend to parse error codes reliably for user-facing messages and constraint-specific guidance. All changes compile successfully (0 errors, 3 unused-code warnings), all 24 Rust unit tests pass (11 error tests + 9 DB tests + 4 command tests), TypeScript compiles without errors, and all 54 frontend integration tests pass.
- Line-by-line explanation:
	- `src-tauri/src/error.rs` (217 lines):
		- `pub enum AppError`: 8 variants covering all error categories. `ForeignKeyViolation` and `DuplicateEntry` are marker types (no data) because constraint violations occur at the DB level and the constraint name is already known. `NotFound`, `ValidationError`, `InvalidAmount`, `DbOpen`, `DbQuery`, and `IoError` carry String details for context.
		- `impl Display for AppError`: Maps each variant to "ERR_CODE:optional_details" format. For example, `NotFound("account 123")` becomes `"ERR_NOT_FOUND:account 123"`, `ForeignKeyViolation` becomes `"ERR_FOREIGN_KEY"`, and `ValidationError("invalid field")` becomes `"ERR_VALIDATION:invalid field"`. This format is deterministic and easily parseable by the frontend without regex.
		- `impl From<rusqlite::Error> for AppError`: Detects SQLite error codes by inspecting `err.sqlite_error_code().extended_code`. Extended code 787 (SQLITE_CONSTRAINT_FOREIGNKEY) maps to `ForeignKeyViolation`, 2067 (SQLITE_CONSTRAINT_UNIQUE) maps to `DuplicateEntry`, and other failures map to `DbQuery(msg)`. This centralized conversion eliminates repeated pattern-matching across all command functions.
		- `impl From<std::io::Error>` and trait bounds (`Send`, `Sync`, `Error`): Allows seamless conversion from IO errors in CSV/backup operations, and ensures `AppError` can be safely moved across async boundaries and implements the standard Rust error trait.
		- 11 unit tests verify: display format for each variant, correct conversion from `rusqlite::Error` (including constraint detection), correct conversion from `std::io::Error`, and trait bounds are satisfied (via `size_of` and `requires_send_sync` test functions).
	- `src-tauri/src/main.rs` (line 3): Added `mod error;` to export the error module, making `use crate::error::AppError` available to `commands.rs`.
	- `src-tauri/src/commands.rs` (all 29 functions):
		- **Pattern applied to all functions:** Replace `map_err(|e| format!("DB error: {}", e))` with `map_err(|e| AppError::from(e).to_string())` for database operations, and `map_err(|e| AppError::DbOpen(e.to_string()).to_string())` for DB path opening.
		- **Example before/after for `get_transactions`:**
			```rust
			// Before:
			let conn = open_db(&path).map_err(|e| format!("DB open error: {}", e))?;
			crate::db::get_transactions(&conn).map_err(|e| format!("DB query error: {}", e))
			// After:
			let conn = open_db(&path).map_err(|e| AppError::DbOpen(e.to_string()).to_string())?;
			crate::db::get_transactions(&conn).map_err(|e| AppError::from(e).to_string())
			```
		- **Functions refactored (all 29):** get_transactions, create_transaction, update_transaction, delete_transaction, get_accounts, create_account, update_account, delete_account, get_categories, create_category, update_category, delete_category, list_subcategories, get_subcategory, create_subcategory, update_subcategory, delete_subcategory, get_transactions_aggregate_by_category, get_transactions_aggregate_by_date, get_transactions_aggregate_by_subcategory, preview_import_csv, apply_import_csv, export_transactions_csv, export_transactions_csv_data, create_backup, restore_backup, seed_dev_data, show_save_dialog, get_app_path.
		- **CSV/IO operations:** Use `AppError::IoError(...)` for CSV parsing, file writes, and directory creation errors, allowing the frontend to distinguish IO errors from DB errors and provide appropriate fallback messages (e.g., "Check file permissions" for IO errors vs. "Database is locked" for DB errors).
		- **Transaction handling:** Wrap `conn.transaction()` and `.commit()` in `AppError::DbQuery(...)` to provide context that the error occurred during a transaction boundary, not a single operation.
- How to run and test locally (commands):

```powershell
# Rust compilation and unit tests
cd src-tauri
cargo check  # Verify no compilation errors
cargo test   # Run all 24 Rust tests (11 error tests + 9 DB tests + 4 command tests)

# TypeScript type-check and frontend tests
cd ..
npx tsc --noEmit  # Verify no type errors
npm test          # Run all 54 integration tests

# Manual integration test: observe error codes in console
npm run tauri
# Trigger an error (e.g., create a duplicate account name)
# Open DevTools → Console, look for Tauri IPC response with "ERR_DUPLICATE:..." format
# Confirm error code is parseable (not a generic "error occurred" message)

# Optional: inspect AppError enum variants and Display implementations
# cd src-tauri && cargo doc --open  # Generate and browse Rust docs
```
- Suggested follow-up learning items or references:
	- **Rust error trait and `Display` impl:** https://doc.rust-lang.org/book/ch09-00-error-handling.html. Why implement both `Error` and `Display` traits: `Error` makes `AppError` work with `?` operator and error propagation, while `Display` defines how the error is formatted (our "ERR_*" structure).
	- **SQLite extended error codes:** https://www.sqlite.org/rescode.html. The extended_code field distinguishes between different types of constraint violations; 787 is FOREIGN_KEY, 2067 is UNIQUE, 275 is CHECK constraint. This allows precise error handling rather than generic "constraint violation" messages.
	- **Tauri IPC error marshalling:** Error `String` returned from Rust commands is serialized as JSON and becomes `String` on the frontend. The frontend can then parse the "ERR_*" format to extract the error code and optional context details.
	- **Frontend error parsing (next phase):** The frontend should implement a `parseErrorCode(str) -> ErrorCode` function in a helper utility to extract error codes from these formatted strings, enabling form components to map codes to localized user messages.
- Reviewer handoff / next steps to `@reviewer`:
	- Run all tests: `cargo test`, `npx tsc --noEmit`, and `npm test` to confirm 0 type errors and all tests pass.
	- Verify Rust compilation with `cargo build` (full build, not just check) to ensure linking is correct.
	- Manual verification: in dev mode, trigger a duplicate account error (create two accounts with the same name) and confirm DevTools shows "ERR_DUPLICATE" in the Tauri IPC response.
	- If all tests pass and errors format correctly, the error infrastructure is ready for frontend integration (Phase 3, Task 2b): implement error parsing and message mapping in form components.
	- **Next immediate task:** Create frontend error parsing utility in `src/utils/parse-error.ts` with `parseErrorCode(msg: string): ErrorCode` function and error message mapping table, then update form components (AccountForm, CategoryForm, TransactionForm) to use parsed codes for localized UI feedback.
# 1. Open Transactions page and create a new transaction with amount "100.50" → should save
# 2. Try entering "abc" as amount → should show "Invalid amount: abc" error before submit
# 3. Open Dashboard and filter by category → pie/bar charts should update with normalized filters
# 4. Create duplicate account name → should show "This name is already in use" (not generic error)
```

- Suggested follow-up learning items:
	- React hooks patterns: composition of custom hooks with built-in hooks (useState, useCallback).
	- Error boundary patterns: wrapping useAsyncError in error boundaries for app-wide fallbacks.
	- TypeScript type narrowing: using discriminated unions for error types instead of `any`.
	- Localization: extending money validation and error messages to support multiple languages/currencies.
- Reviewer handoff / TODOs:
	- Verify `npx tsc --noEmit` returns no errors (core Phase 2 work compiles).
	- Run `npm test -- --run` and confirm tests pass (or document pre-existing failures).
	- Manually test error message display by triggering database errors (duplicate names, invalid amounts).
	- Confirm filter normalization works on Dashboard by selecting filters and checking that pie/bar charts update correctly.
	- One pre-existing test failure remains in `create-transaction-with-subcategory.test.tsx` (expecting "Sub-cat" label) — this is out of scope for Phase 2 and should be addressed in subcategory feature implementation.
	- ✅ Verified: `cargo build` succeeds (13 Rust tests pass)
	- ✅ Verified: `npm test` passes (42 frontend tests pass)
	- ✅ Verified: `npm run dev` launches without errors
	- ✅ Verified: App runs and frontendcan invoke all Tauri commands including the newly registered `get_transactions_aggregate_by_subcategory`
	- Ready to merge
	- Run `npx tsc --noEmit` and `npm test` to confirm no regressions (all 42 tests passing).
	- Manually test Dashboard on Windows using `npm run tauri`: select single category, multiple categories, and subcategories; confirm pie chart renders in all cases.
	- Verify that transactions with NULL sub_category_id still aggregate correctly when the parent category is selected (they should show up in the parent category's total).
	- If desired, add an integration test that seeds a transaction without a sub_category_id, selects that category on Dashboard, and asserts the pie chart data is non-empty.
- How to run and test locally (commands):

```powershell
cd src-tauri
cargo clean
cargo test -v
``` 

- Suggested follow-up learning items or references:
	- Read Rust ownership/lifetimes primer, focusing on why referencing temporaries causes E0716.
	- Review `rusqlite::params_from_iter` and `rusqlite::types::Value` implementations of `ToSql`.
	- Consider adding unit tests around SQL parameter construction paths to catch similar regressions.
- Implementation TODOs for reviewer / next steps:
	- Run the `cargo test` command above on Windows/CI to confirm the compilation error is resolved.
	- Inspect `src-tauri/src/db.rs` for any other instances of pushing references to temporaries and fix similarly.
	- If desired, suggest a refactor to centralize parameter building into a helper function to reduce duplication and enhance testability.

---
Change: Fix Vite dev root and enable React plugin
- One-paragraph summary:
	- Updated `vite.config.js` to set `root: 'public'` (serve `public/index.html` in dev) and enabled `@vitejs/plugin-react` so `.tsx` files are transformed and HMR works. This prevents the Pre-transform error and 404 for `main.tsx` in the Tauri dev window.
- Line-by-line explanation:
	- `vite.config.js`: import `react` from `@vitejs/plugin-react`, add `plugins: [react()]`, preserve `root: 'public'`, and keep the `server.watch.ignored` glob for `src-tauri/target`.
	- `package.json`: ensure `@vitejs/plugin-react` is present in `devDependencies`. If missing, run `npm install -D @vitejs/plugin-react`.
- How to run and test locally (commands):
```powershell
cd "e:\\Documents\\Coding_Development\\ClinchrFT"
node ./scripts/validate-tauri-conf.js
node ./scripts/tauri-allowlist-checker.js
npm install    # ensure deps installed; if plugin missing: npm install -D @vitejs/plugin-react
npx tauri dev
# or frontend-only:
npm run dev
curl -I http://localhost:5173/
```
- Expected outcome:
	- Vite serves `index.html` from `public/` and transforms `main.tsx` without Pre-transform errors.
	- `curl -I http://localhost:5173/` returns `HTTP/1.1 200 OK`.
	- Tauri window loads the React app (no 404) and logs show no pre-transform error.
- Suggested follow-up learning items or references:
	- Vite docs: dev `root` and plugin system, `@vitejs/plugin-react` HMR behavior.
- Implementation TODOs / reviewer handoff:
	1. Create branch `feature/fix-vite-dev-root-react-plugin`.
	2. Commit updated `vite.config.js` and `package.json` changes.
	3. Run `npm install` (or `npm install -D @vitejs/plugin-react` if needed) and run the validation scripts above.
	4. Attach `tauri-dev.log` showing successful 200/app load to the PR.
	5. Ask `@reviewer` to run the acceptance checklist and CI checks.

	---

	Change: Serve repository root for Vite dev (move `index.html` to repo root)
	- One-paragraph summary:
		- Reverted the Vite dev `root` change that served `public` as the project root. Instead, `index.html` is now at the repository root and Vite serves the repo root (the default). This makes module imports canonical (`/src/main.tsx`), avoids `/@fs`-style imports, and prevents fragile filesystem workarounds on Windows.
	- Line-by-line explanation:
		- `vite.config.js`: removed `root: 'public'` so Vite uses the repo root. Kept `server.watch.ignored` for `**/src-tauri/target/**` and the `test.include` glob to ensure Vitest discovers tests.
		- `index.html` moved from `public/index.html` to `index.html` at repo root. The `<script>` now loads `/src/main.tsx` (module path resolved by Vite) instead of a `../src/main.tsx` or `/@fs/...` hack.
		- `public/` remains as the static `publicDir` for icons and other static assets; Vite will still serve files from `public/` at the root path.
	- How to run and test locally (commands):

	```powershell
	# create branch and move file (example steps used when applying patch locally)
	git checkout -b feature/fix-vite-root
	git mv public/index.html index.html
	# install deps and start dev server
	npm ci
	npm run dev
	# in another shell, confirm module serving
	curl.exe -i http://localhost:5173/src/main.tsx
	```

	- Expected outcome / acceptance criteria:
		- `curl -i http://localhost:5173/src/main.tsx` returns the module source (`Content-Type: application/javascript`) not `index.html`.
		- Browser DevTools shows no MIME or module-load errors for `main.tsx`.
		- `npm test` still discovers tests and passes.
		- `npm run dev` serves static assets from `public/` as before.

	- Suggested follow-up learning items or references:
		- Read Vite docs on `root` and `publicDir`: https://vitejs.dev/config/
		- Understand Vite's `/@fs` pseudo-prefix and why avoiding it reduces platform-specific issues.

	- Implementation TODOs / reviewer handoff:
		1. Verify `index.html` at repo root references `/src/main.tsx`.
		2. Run the commands above and confirm the acceptance criteria.
		3. If CI or packaging scripts assumed `public/index.html`, update them to point at the repo-root `index.html` or adjust build steps accordingly.

	---

	Change: Fix Vitest test discovery after reverting Vite root to repository root
	- One-paragraph summary:
		- Updated `vite.config.js` `test.include` to use a repo-root relative glob so Vitest discovers tests under the repository `tests/` directory when Vite's dev root is the repository root. This prevents `No test files found` errors that occur when the glob points outside the repository.
	- Line-by-line explanation:
		- `vite.config.js` `test.include`: now `tests/**/*.{test,spec}.{ts,tsx,js,jsx}`, which is resolved from the project root where Vitest runs.
	- How to run and test locally (commands):

	```powershell
	npm ci
	npm test
	```

	- Expected outcome:
		- Vitest discovers and runs tests in `tests/` and exits with code 0 when tests pass.
	- Reviewer next steps / handoff:
		- Pull the branch with the `vite.config.js` change, run `npm test`, and confirm tests are discovered and executed. If discovery still fails, check for alternative Vitest config in `package.json` or environment overrides.

---

Change: Tauri detection fix in `src/services/tauri-api.ts`
- One-paragraph summary:
		- Strengthened the runtime detection for the Tauri bridge in `src/services/tauri-api.ts` so tests and browser dev runs do not throw when `window` is undefined (e.g., Node test environments). The change checks `window` when present, otherwise falls back to `globalThis`, and safely reads `__TAURI_INTERNALS__`.
- Line-by-line explanation:
		- `isTauriAvailable()`: now does `const g: any = (typeof window !== 'undefined') ? window : globalThis` so the code does not reference `window` in Node-like runtimes where it is undefined. Then it checks `typeof g.__TAURI_INTERNALS__ !== 'undefined'` to detect Tauri.
		- This avoids importing `@tauri-apps/api/core` in non-Tauri environments and makes unit tests that mock Tauri behavior more reliable.
- How to run and test locally (commands):

```powershell
# Create feature branch
git checkout -b feature/tauri-detection-fix

# Run unit tests (Vitest)
npm test

# Sanity-check dev server
npm run dev
# open http://localhost:5173 and visit the Transactions page
```

- Suggested follow-up learning items or references:
		- Read about `globalThis` vs `window` in cross-platform JS environments.
		- Review Vitest/Node environment differences and how to mock browser globals in tests.

- Implementation TODOs / Reviewer handoff:
		- Verify `npm test` passes including `tests/tauri-api.test.ts` and the test "forwards to Tauri invoke when available" succeeds.
		- Confirm `npm run dev` shows no uncaught Tauri-related console errors and the Transactions UI functions using the localStorage mock when Tauri is absent.

Engineer instructions (apply + verify) — copy into the new engineer session:
1. Create a branch:

```bash
git checkout -b feature/tauri-detection-fix
```
2. Edit `src/services/tauri-api.ts` and replace the `isTauriAvailable()` implementation with:

```ts
function isTauriAvailable(): boolean {
	try {
		const g: any = (typeof window !== 'undefined') ? window : globalThis
		return typeof g.__TAURI_INTERNALS__ !== 'undefined'
	} catch (e) {
		return false
	}
}
```
3. Run unit tests:

```bash
npm test
```
Expect: all tests pass (including `tauri-api.test.ts`).
4. Sanity-check dev server:

```bash
npm run dev
# open http://localhost:5173 and verify Transactions UI works without Tauri errors
```
5. Commit and open PR:

```bash
git add src/services/tauri-api.ts
git commit -m "feat(tauri-api): detect Tauri on window or globalThis (fix test env)"
git push --set-upstream origin feature/tauri-detection-fix
```

Acceptance criteria:
- `npm test` passes.
- The failing test "forwards to Tauri invoke when available" succeeds (mock called).
- Browser dev server still works with localStorage mock when Tauri is absent.

Reviewer handoff:
- Ask `@engineer` to apply the small change above in a fresh session and run the commands in steps 3–5. Attach test output if any failures occur.

---

Change: Export `isTauriAvailable()` and add focused detection tests
- One-paragraph summary:
	- Exported the runtime-detection helper `isTauriAvailable()` from `src/services/tauri-api.ts` and added focused unit tests in `tests/tauri-api.test.ts` to validate Tauri detection when `globalThis.__TAURI_INTERNALS__` or `window.__TAURI_INTERNALS__` is present. This makes the detection logic directly testable and prevents environment-specific import failures.
- Line-by-line explanation:
	- `isTauriAvailable()` (`src/services/tauri-api.ts`): returns true when either `globalThis.__TAURI_INTERNALS__` or `window.__TAURI_INTERNALS__` is defined; wrapped in try/catch for safety in constrained runtimes.
	- Tests (`tests/tauri-api.test.ts`): added four tests — two that assert `getTransactions()` forwards to the mocked `invoke` when detection points are present, and two that import the module and call `isTauriAvailable()` directly to assert it returns `true` in those scenarios. Adjusted mock reset to use `mockInvoke.mockReset()` so the `vi.mock` factory keeps a stable function reference across dynamic imports.
- How to run and test locally (commands):

```powershell
npm ci
npm test
```

- Suggested follow-up learning items or references:
	- Vitest mocking and `vi.mock` behavior with dynamic `import()`.
	- Cross-environment globals: `globalThis` vs `window` and implications for Node test environments.

- Reviewer checklist / handoff to `@reviewer`:
	- Pull the branch and run `npm ci` and `npm test` — expect all tests to pass.
	- Confirm the new tests exist in [tests/tauri-api.test.ts](tests/tauri-api.test.ts#L1-L200) and behave as described.
	- Inspect [src/services/tauri-api.ts](src/services/tauri-api.ts#L1) to verify `isTauriAvailable()` is exported and its implementation is resilient to missing `window`.
	- Verify the test mock setup uses `mockInvoke.mockReset()` (not reassigning the mock) in `beforeEach` so the mocked `invoke` remains the same function reference.
	- Optional: add a negative test asserting `isTauriAvailable()` returns `false` when neither marker is present.

	---

	Change: Repo-local DB option for development (`CLINCHRFT_USE_REPO_DB`)
	- One-paragraph summary:
		- Added an explicit, opt-in developer flag `CLINCHRFT_USE_REPO_DB` so contributors can run the app against a repo-local SQLite DB at `./data/clinchrft.db`. This preserves existing `CLINCHRFT_DB_PATH` behavior (highest priority) and the production default (OS app-data folder). A `.gitignore` entry for `data/clinchrft.db` was added to avoid accidental commits.
	- Line-by-line explanation:
		- `src-tauri/src/commands.rs`:
			- `db_path()` now checks (in order): `CLINCHRFT_DB_PATH` (if set, used unchanged), `CLINCHRFT_USE_REPO_DB` (if set, resolves `cwd/data/clinchrft.db`, creating `./data` if needed), and finally the `directories::ProjectDirs` app-data folder (production default). This keeps behavior deterministic and opt-in for devs.
		- `.gitignore`: added `data/clinchrft.db` to prevent committing local DBs.
		- `README.md`: added short instructions and PowerShell examples showing how to enable repo-local DB mode or set `CLINCHRFT_DB_PATH` explicitly.
	- How to run and test locally (commands):
		- PowerShell (repo root):

	```powershell
	Set-Location 'E:\path\to\repo'
	$env:CLINCHRFT_USE_REPO_DB = '1'
	npm run tauri
	```

		- Or explicitly set `CLINCHRFT_DB_PATH`:

	```powershell
	$env:CLINCHRFT_DB_PATH = (Resolve-Path .\data\clinchrft.db).Path
	npm run tauri
	```

		- Note: `run_migrations()` runs on startup and enforces the intended schema. When switching DB paths, copy the existing DB file to the new location or execute the SQL migration files in `db/migrations/` against the target DB.
	- Suggested follow-up learning items:
		- Review `directories::ProjectDirs` to understand platform app-data locations.
		- Inspect `db/migrations/0002_accounts_categories.sql` to understand schema migration implications when moving DB files.
	- Implementation TODOs / Reviewer handoff:
		- Verify default behavior remains unchanged for end users (run app without env vars and confirm DB under OS app-data).
		- Verify `CLINCHRFT_USE_REPO_DB` creates `./data/clinchrft.db` and that file is ignored by git.
		- Run `cargo test` in `src-tauri` to ensure no test regressions (tests that set `CLINCHRFT_DB_PATH` should pass).
		- Reviewer: run the following commands to validate both default and repo-local behavior:

	```powershell
	# Default behavior (no env vars)
	npm run tauri

	# Repo-local DB behavior
	Set-Location 'E:\path\to\repo'
	$env:CLINCHRFT_USE_REPO_DB = '1'
	npm run tauri

	# Rust tests
	cd src-tauri
	cargo test
	```

	- Notes for reviewer: confirm that no other code assumes the DB path is in app-data (grep for `ProjectDirs::from`) and validate migration behavior when switching DB files.

	---

	**Reviewer handoff**

	- Implemented: opt-in repo-local DB resolution via `CLINCHRFT_USE_REPO_DB`, preserved `CLINCHRFT_DB_PATH`, added `.gitignore` entry, and documented steps in `README.md` and this learning artifact.
	- Assumptions: creating `./data` in the current working directory is acceptable for dev workflows.
	- Please run the validation commands above in a fresh `@reviewer` session and report any failures or unexpected behavior.

---

	Change: Replace free-text Category with select, hide confusing “Unassigned” option, and polish account UX
	- One-paragraph summary:
		- Replaced the free-text Category input with a dropdown and removed the confusing selectable `Unassigned` account option. The `TransactionForm` now accepts an optional `categories` prop from the parent page (preferred) and falls back to `getCategories()` when not provided. Before invoking the backend, the frontend normalizes empty-string `categoryId` to `undefined` so the backend receives a clear null/missing value and foreign-key insertion errors are avoided.
	- Line-by-line explanation:
		- `src/components/TransactionForm.tsx`:
			- Added an optional `categories?: Category[]` prop and prefer `props.categories` when present.
			- The Category input is a `<select>` rendered as:
				- `<option value="">No category</option>`
				- `categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)`
			- On submit the form maps `categoryId === ''` to `undefined` so the save payload does not contain an empty-string id.
		- `src/pages/Transactions.tsx`:
			- Track `categoriesList` in state and pass `categories={categoriesList}` into `TransactionForm` to avoid redundant fetching and ensure the list is consistent across the page.
			- Account selector placeholder changed from a selectable `Unassigned` option to a disabled placeholder `<option value="" disabled>Choose account</option>` to avoid presenting an ambiguous empty-account choice.
		- `src/services/tauri-api.ts`:
			- `createTransaction` and `updateTransaction` sanitize incoming payloads by converting `categoryId === ''` into `undefined` before calling `invoke(...)` or persisting into the localStorage mock.
		- `tests/transaction-form.test.tsx`:
			- Added component tests asserting that when "No category" is selected the `onSave` payload contains `categoryId: undefined`, and when a real category is selected the payload includes the selected id.
	- How to run and test locally (commands):

	```powershell
	# Install deps if needed
	npm install

	# Run unit tests
	npm test

	# Frontend dev
	npm run dev

	# Full Tauri dev (requires Rust toolchain)
	npm run tauri
	```
	- Suggested follow-up learning items or references:
		- Consider extracting a `useReferences()` hook to centralize fetching/caching of `accounts` and `categories` for reuse across pages/components.
		- If UX needs explicit support for an unassigned account, implement a visible `No account` option that maps to `null` rather than relying on an empty-string sentinel.
	- Implementation TODOs / Reviewer handoff:
		- Run `npx tsc --noEmit` and `npm test` to verify typechecks and tests pass.
		- Manually verify the Transactions page behavior:
			- Category appears as a select populated with categories.
			- Account dropdown shows a disabled placeholder rather than a selectable empty value.
			- Creating a transaction with "No category" results in a saved transaction with `category_id` as `NULL`/missing (no FK error).
		- Check for any code paths that treated `''` as a sentinel value and update to treat `undefined`/`null` as canonical missing values.



