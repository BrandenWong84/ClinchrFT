Summary

This change adds a hierarchical multi-select filtering UI for categories and sub-categories, wires the selection to the Transactions page and visualization/export APIs, and extends the Tauri backend to accept array-based category filters so server-side queries and aggregations respect multi-select selections.

Detailed changes

- Frontend
  - `src/components/CategoryMultiSelect.tsx`: New component implementing parent/child checkbox semantics (select parent selects all children, indeterminate parent when partially selected). Exposes a `value` object `{ categoryIds, subCategoryIds }` and `onChange` callback.
  - `src/components/TransactionFilters.tsx`: Replaced single-select category dropdown with `CategoryMultiSelect`. Added props to carry `subcategories`, `categoryIds`, and `subCategoryIds` and a `onCategoryFilterChange` handler.
  - `src/pages/Transactions.tsx`: Fetches subcategories, tracks `selectedCategoryIds` and `selectedSubCategoryIds`, and passes arrays into `getTransactionsPaged` and export helpers.
  - `src/services/tauri-api.ts`: Extended `TransactionsFilter` type to include `categoryIds?: string[]` and `subCategoryIds?: string[]`.

- Backend (Tauri/Rust)
  - `src-tauri/src/db.rs`: Extended `GetTransactionsFilter` to include `category_ids` and `sub_category_ids` and updated `get_transactions_paginated`, `get_transactions_aggregate_by_category`, and `get_transactions_aggregate_by_date` to apply `IN (...)` clauses when arrays are provided.
  - `src-tauri/src/commands.rs`: Forwarded the incoming filter's arrays to the DB helpers.

Run & Test

- Typecheck and frontend tests:

```bash
npx tsc --noEmit
npm test
```

- Rust tests (if you changed the Rust layer):

```bash
cd src-tauri
cargo test
```

Notes & follow-ups

- The backend treats `category_ids` and `sub_category_ids` as direct `IN (...)` filters. The frontend ensures that selecting a parent category will also add its child subcategory ids to `subCategoryIds`, so backend doesn't need to expand parents to children.
- Further improvements: persist filter state to URL as comma-separated lists and add Vitest unit tests for `CategoryMultiSelect` and integration tests for Transactions filtering.

Line-by-line explanations and run commands are included in this file as required by the repo teaching artifacts guidance.
