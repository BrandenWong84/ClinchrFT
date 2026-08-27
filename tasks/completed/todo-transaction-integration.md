# Task: Transaction Integration + Migration

Summary
- Add `sub_category_id` handling for transactions across DB, Tauri commands, and frontend types/services.
- Migration strategy: add a nullable `sub_category_id` column first (non-FK), wire through backend + frontend, update CSV import/export, add tests, and include teaching artifacts.

Scope & Goals
- Make transactions aware of sub-categories so the UI can create/update/filter by `subCategoryId` and CSV import/export and visualizations include sub-category.
- Keep migration incremental and reversible: step 1 adds a nullable column and index; step 2 (future) may enforce referential integrity with a table rebuild if desired.

Files/areas the @engineer will modify
- Tauri (Rust): `src-tauri/src/db.rs`, `src-tauri/src/commands.rs`, `src-tauri/db` migrations (new SQL file), and Rust unit tests in `src-tauri/src`.
- Frontend (TSX/TS): `src/types/index.ts`, `src/services/tauri-api.ts`, and any transaction UI components that rely on the `Transaction` shape if not yet updated.
- Tests: update/add Rust tests (commands/db) and frontend Vitest tests referencing transactions.

Detailed Work Items (step-by-step)
1. Database migration (safe, incremental)
   - Create migration file: `db/migrations/0005_add_subcategory_to_transactions.sql`.
   - Migration contents (high level):
     - BEGIN;
     - ALTER TABLE transactions ADD COLUMN sub_category_id TEXT NULL; -- nullable only, do NOT add FK in this step
     - CREATE INDEX IF NOT EXISTS idx_transactions_sub_category_id ON transactions(sub_category_id);
     - COMMIT;
   - Rationale: SQLite does not reliably support adding FK constraints via ALTER; adding a nullable column first avoids rebuilds and preserves compatibility for older DBs.
   - Optional follow-up (not part of this task): if a strict FK is desired later, provide a migration that recreates `transactions` with a proper REFERENCES clause and copies data.

2. Tauri / Rust changes (required)
   - Update `src-tauri/src/db.rs`:
     - Add `pub sub_category_id: Option<String>,` to `TransactionRow` and `CreateTransaction` (as `pub sub_category_id: Option<String>`).
     - Add `pub sub_category_id: Option<Option<String>>` to `UpdateTransaction` to permit explicit nulling.
     - Update `run_migrations()` initial DDL so new DBs include `sub_category_id` in the `CREATE TABLE transactions` statement.
     - Update SQL in `get_transactions_paginated`, `get_transactions`, `insert_transaction`, `update_transaction` to SELECT/INSERT/UPDATE the new column and preserve column ordering where appropriate.
     - Add filtering support: extend `GetTransactionsFilter` with `pub sub_category_id: Option<String>` and apply it in WHERE clause handling.
   - Update `src-tauri/src/commands.rs` structures are already imported from `db.rs`; ensure the command wrappers continue to work (no signature change to the command names, but payload types change):
     - `create_transaction(tx: CreateTransaction)` — payload includes `sub_category_id`.
     - `update_transaction(id: String, tx: UpdateTransaction)` — `UpdateTransaction` may contain `sub_category_id`.
     - `get_transactions(filter: Option<GetTransactionsFilter>)` — filter may include `sub_category_id`.
   - CSV import/export on Rust side:
     - `preview_import_csv` / `apply_import_csv`: accept `subcategory` header variants (e.g., `sub_category`, `sub_category_id`, `subcategory`) and resolve to a subcategory id (same way categories are handled). Update `ImportRowPreview` to include `sub_category_id` (Optional<String>). In `apply_import_csv`, when creating `CreateTransaction`, set `sub_category_id` accordingly.
     - `export_transactions_csv` / `export_transactions_csv_data`: include a `SubCategory` or `SubCategory ID` column in exported CSV rows.
   - Tests (Rust):
     - Update existing command tests to create a `SubCategoryRow` and exercise create/update/delete transaction flow including `sub_category_id` present and nulling it.
     - Add a migration unit test (in-memory DB) asserting `run_migrations` creates `transactions` with `sub_category_id` present for new DBs.

3. Frontend changes (required)
   - Update `src/types/index.ts`:
     - Add `subCategoryId?: string | null` to the `Transaction` type and corresponding Create/Update types used by the UI.
   - Update `src/services/tauri-api.ts`:
     - Ensure `TransactionsFilter` includes `subCategoryId?: string`.
     - In `createTransaction` and `updateTransaction`, sanitize `subCategoryId` same as `categoryId` (convert empty string -> undefined, include in payload as `sub_category_id` when invoking Tauri commands).
     - Update CSV preview/import wrapper calls if frontend preprocesses CSV (match header names for subcategory resolution).
   - Update any components/forms that collect or display subcategory to send `subCategoryId` to `createTransaction` and `updateTransaction`.
   - Frontend tests (Vitest):
     - Update `transaction-form.test.tsx`, `transaction-list.test.tsx`, and `import-preview.test.tsx` to include sub-category cases (selected subcategory, no subcategory, clearing subcategory).

4. CSV & Import/Export
   - Define canonical CSV header names: `SubCategory` and `SubCategory ID` (accept common aliases for import).
   - Update export to write `SubCategory` column (prefer human-readable name if available, with ID optionally present in an adjacent column).
   - Update preview parser to detect subcategory header variants and show preview warnings for unknown subcategory names.

5. Documentation & Teaching artifacts (required per repo rules)
   - Create `learning-artifacts/transaction-subcategory-integration.md` (or add to `learning-artifacts.md`) with:
     1. One-paragraph summary of what changed and why.
     2. Line-by-line explanation of the key code changes in `db.rs`, `commands.rs`, and `tauri-api.ts` (targeted at a non-developer learner).
     3. How to run and test locally (commands):
        - `npx tsc --noEmit`
        - `npm test`
        - `cargo test --manifest-path src-tauri/Cargo.toml`
        - `npm run dev` and exercise UI flows (import/export, create transaction with subcategory).
     4. Suggested follow-ups and references (SQLite ALTER TABLE note, FK table-rebuild pattern).

Acceptance Criteria (what to verify)
- New migration file `db/migrations/0005_add_subcategory_to_transactions.sql` exists and is idempotent.
- `cargo test` passes in `src-tauri` (including new tests exercising subcategory flows).
- `npx tsc --noEmit` passes; `npm test` passes (frontend tests updated).
- `create_transaction` and `update_transaction` accept/return transactions including `sub_category_id` (frontend `Transaction` contains `subCategoryId`).
- CSV export includes sub-category column; CSV import/preview accepts sub-category input and resolves names to ids or errors with friendly messages.
- No runtime type mismatches between `src-tauri` and `src/services/tauri-api.ts` (update the latter where necessary).

Commands touched
- create_transaction: Changed (payload `CreateTransaction` now includes `sub_category_id`).
- update_transaction: Changed (payload `UpdateTransaction` now may include `sub_category_id`).
- get_transactions: Unchanged name, but `GetTransactionsFilter` expanded to include `sub_category_id` (changed).
- preview_import_csv: Changed (accept `subcategory` headers and include `sub_category_id` in previews).
- apply_import_csv: Changed (create transactions with `sub_category_id`).
- export_transactions_csv / export_transactions_csv_data: Changed (include `SubCategory` column in CSV output).
- list_subcategories / get_subcategory / create_subcategory / update_subcategory / delete_subcategory: Unchanged (already implemented); verify they return the data needed for frontend name→id resolution.

Testing requirements (explicit)
- Rust unit tests in `src-tauri/src`:
  - Update existing command tests (see `commands_roundtrip_via_override_path` and `account_category_subcategory_commands_roundtrip`) to include a subcategory and assert `sub_category_id` is preserved on insert/update and can be nulled.
  - Add an in-memory migration test to assert `run_migrations` creates the column for new DBs.
- Frontend Vitest tests:
  - `transaction-form.test.tsx`: test creating/updating transactions with `subCategoryId` set and cleared.
  - `import-preview.test.tsx` / `import` flow: include rows with `SubCategory` and ensure preview shows resolved ids or warnings.
  - `tauri-api.test.ts` may need updates to account for serialization keys (`sub_category_id`) when invoking core.invoke in mocked environment.
- Manual verification steps included in teaching artifact (see above).

Notes, constraints, and rationale
- SQLite ALTER limitations: adding a column with a foreign key or REFERENCES may not enforce referential integrity across older SQLite versions; the safer incremental approach is to add the nullable column first and later perform a table rebuild to add a true FK if desired.
- Backwards compatibility: keep the new column nullable so older frontends (if any) remain functional.
- CSV UX: prefer writing both human-readable subcategory name and id in export to aid roundtrips.

Estimated Effort (approx)
- Planner estimate: 1 engineer, 1–2 days (including tests and teaching artifacts).

Next step
- Open a fresh session with the `@engineer` persona and implement this specification.

---

Please transition to a fresh `@engineer` session to implement these changes.