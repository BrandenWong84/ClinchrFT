# Transaction sub-category integration

## Summary
Added incremental support for `sub_category_id` on `transactions` across the DB, Tauri commands, CSV import/export, and frontend bridge. The DB migration adds a nullable `sub_category_id` column and index to preserve backwards compatibility. Frontend types and Tauri API wrappers were updated so UI can set, clear, filter by, import, and export sub-categories.

## Key changes (high level)
- DB migration: `db/migrations/0005_add_subcategory_to_transactions.sql` adds `sub_category_id TEXT NULL` and index `idx_transactions_sub_category_id`.
- Rust DB layer (`src-tauri/src/db.rs`): `TransactionRow`, `CreateTransaction`, `UpdateTransaction`, and `GetTransactionsFilter` now include `sub_category_id`. Queries and insert/update paths select/insert/update the new column and support filtering.
- Tauri commands (`src-tauri/src/commands.rs`): CSV preview/apply now accept `SubCategory` header variants; CSV export includes a `SubCategory` column; import previews include `subCategoryId` in per-row previews.
- Frontend (`src/types/index.ts`, `src/services/tauri-api.ts`): `Transaction` already included `subCategoryId`; `TransactionsFilter` and bridge methods now pass `subCategoryId` to Rust (empty-string -> undefined sanitation) so the Tauri command receives `subCategoryId`.

## How to run and test locally
- Type-check and frontend tests:

```powershell
npx tsc --noEmit
npm test
```

- Rust tests:

```powershell
cd src-tauri
cargo test
```

- Dev runs:

```powershell
npm run dev
npm run tauri
```

## Line-by-line explanation (selected files)
- `src-tauri/src/db.rs`:
  - `TransactionRow` now has `pub sub_category_id: Option<String>` so serialized rows include the subcategory id when present.
  - `CreateTransaction` gains `pub sub_category_id: Option<String>` so inserts can set a subcategory.
  - `UpdateTransaction` gains `pub sub_category_id: Option<Option<String>>` to allow partial updates and explicit nulling.
  - `run_migrations()` creates `transactions` with the `sub_category_id` column for new DBs and creates an index for efficient lookups.
  - `get_transactions_paginated()` and `get_transactions()` SELECT `sub_category_id` and populate `TransactionRow` mapping at the correct column index.
  - `insert_transaction()` inserts `sub_category_id` in the INSERT statement and returns it.
  - `update_transaction()` supports dynamically updating `sub_category_id` like other nullable fields.

- `src-tauri/src/commands.rs`:
  - `preview_import_csv()` recognizes `SubCategory` / `sub_category_id` style headers and includes `subCategoryId` in `ImportRowPreview` so the UI preview shows resolved ids or warnings.
  - `apply_import_csv()` resolves `SubCategory` values and sets `sub_category_id` when constructing `CreateTransaction` rows inserted inside a DB transaction.
  - `export_transactions_csv()` and `export_transactions_csv_data()` include a `SubCategory` column (human-readable name when available) to help round-tripping CSV exports/imports.

- `src/services/tauri-api.ts`:
  - `TransactionsFilter` now includes `subCategoryId?: string` to allow filtering by subcategory from the frontend.
  - `createTransaction()` and `updateTransaction()` sanitize `subCategoryId` (empty string -> undefined) and include it in the payload sent to Tauri.

## Suggested follow-ups
- Implement referential integrity (FK) for `sub_category_id` via a table-rebuild migration if strict FK enforcement is desired (not part of this incremental change).
- Update frontend transaction forms to expose a subcategory dropdown (if not already present) and add tests covering create/update/clear flows for subcategories.

## Reviewer handoff
- Run `npx tsc --noEmit`, `npm test`, and `cd src-tauri && cargo test`.
- Verify CSV import/export roundtrip for subcategory names and ids.
- Confirm Tauri allowlist remains minimal; if additional APIs are exposed, run `node scripts/tauri-allowlist-checker.cjs` and document justification.
