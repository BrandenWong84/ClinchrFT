**Filtering UI (Hierarchical Multi-Select) — Engineer Spec

**Summary**
- **Goal:** Add a hierarchical multi-select filtering UI for categories and sub-categories so users can select multiple parents and children with parent/child selection semantics and apply filters to transactions and visualizations.

**Why this task exists**
- Completes the planned item “Filtering UI (hierarchical multi-select)” listed in `tasks/todo-all-features.md`.

**Scope & Non-Goals**
- Scope: frontend UI components, wiring to existing `tauri-api.ts` and the Transactions page/filters and visualization toolbar. Optionally: minimal Tauri signature changes if backend-side filtering by arrays is required (recommended for performance).
- Non-goals: DB schema changes (already done for subcategories), new exports/imports, or changes to transaction CRUD behavior.

**Files of interest**
- Frontend filter component (current): [src/components/TransactionFilters.tsx](src/components/TransactionFilters.tsx)
- Frontend service bridge: [src/services/tauri-api.ts](src/services/tauri-api.ts)
- Tauri command implementations: [src-tauri/src/commands.rs](src-tauri/src/commands.rs)
- Visualization components that consume filters: [src/components/StackedBarView.tsx](src/components/StackedBarView.tsx) and [src/components/PieChartView.tsx](src/components/PieChartView.tsx)

**High-level design**
1. Replace the single-select Category dropdown in `TransactionFilters` with a hierarchical multi-select component (`CategoryMultiSelect`).
2. Component behavior:
   - Display top-level categories as parents; sub-categories are nested under their parent.
   - Checkbox semantics:
     - Selecting a parent selects all its children.
     - Selecting all children should mark parent as selected.
     - Partial selection of children yields a parent in an indeterminate state.
   - Support keyboard accessibility (tab/space/arrow operability) and screen-reader labels.
   - Provide a compact summary when collapsed (e.g., “3 categories, 2 sub-categories” or list of top 3 names).
   - Support clearing all selections and a quick “Select all visible” action.
3. State shape exposed to the rest of the app: an object { categoryIds: string[], subCategoryIds: string[] }.
4. Wiring:
   - On Apply: pass the multi-select state into the page-level transactions filter and the visualization filter hooks.
   - When persisting filters in URL or local state, encode selected ids as arrays (e.g., `?cat=id1,id2&sub=id3,id4`).

**API / Backend decision (two options)**
- Option A (recommended): Add backend support for array filters (server-side filtering)
  - Change `GetTransactionsFilter` to accept `category_ids: Option<Vec<String>>` and `sub_category_ids: Option<Vec<String>>`.
  - Update `get_transactions` and aggregate commands to apply `IN (...)` clauses for arrays.
  - Update `src/services/tauri-api.ts` types and invocation to pass `categoryIds`/`subCategoryIds` arrays.
  - Pros: efficient, minimal frontend query work, correct pagination/aggregation.
  - Cons: requires Rust changes & tests.
- Option B (frontend-only): Keep backend unchanged and apply multi-select filtering client-side
  - Fetch transactions without category filters (or fetch multiple times per selected parent) and filter in the frontend by matching `categoryId`/`subCategoryId` fields against selected arrays.
  - Pros: faster to implement, frontend-only.
  - Cons: inefficient for large datasets, breaks server-side pagination/aggregation correctness.

Recommendation: implement Option A for correctness and performance. The rest of this spec assumes Option A unless the engineer requests otherwise.

**Commands Touched**
- `get_transactions` — Signature: CHANGED (accept `filter` containing `category_ids?: string[]` and `sub_category_ids?: string[]`).
- `get_transactions_aggregate_by_category` — Signature: CHANGED (accept filter with `category_ids` and `sub_category_ids` to allow aggregation scoped to selections).
- `get_transactions_aggregate_by_date` — Signature: MAY CHANGE (if aggregation by date needs to respect multi-select; prefer extending filter same as above).
- `get_categories` — NO SIGNATURE CHANGE (return categories as before).
- `list_subcategories` — NO SIGNATURE CHANGE (return subcategories as before).

(If choosing Option B, mark above `get_transactions*` commands as NO CHANGE.)

**Acceptance Criteria**
- UI: Users can multi-select categories + sub-categories using parent/child selection rules in the `TransactionFilters` area.
- Accessibility: Component supports keyboard navigation and exposes ARIA roles for checkboxes and tree semantics.
- Data: Applying the filter updates the Transactions list and visualizations to reflect selected categories/sub-categories.
- Performance: Server-side filtering used (Option A) so requests include arrays and results are correctly paginated/aggregated.
- Tests: Unit tests for selection logic, integration tests for Transactions page filtering, and an E2E that covers selection -> apply -> results.

**Testing Requirements**
- Unit tests (frontend):
  - `CategoryMultiSelect.test.tsx` — selection toggling, parent indeterminate state, keyboard interactions.
  - `TransactionFilters.test.tsx` — component integration with `CategoryMultiSelect` and correct callback payload shape.
- Integration tests:
  - `transactions-filter.integration.test.tsx` — verify applying filters updates displayed transactions (mock Tauri responses).
- E2E test (Playwright):
  - `e2e/filtering-apply.spec.ts` — seed dev data, open Transactions page, open filter, select parent and child combinations, Apply, then assert visible transactions and visualizations update.
- Backend tests (if Option A):
  - Rust unit tests covering `get_transactions` filter handling for `category_ids` and `sub_category_ids`, and aggregate commands.
- CI: Ensure `npx tsc --noEmit`, `npm test`, and when Rust changed `cargo test` pass before PR is merge-ready.

**Teaching Artifacts (required)**
Per repo rules, the engineer must add in `docs/learning-artifacts/` or update `docs/learning-artifacts.md` with:
1. One-paragraph summary: what changed and why.
2. Annotated explanation: line-by-line for new frontend component and brief walkthrough of Rust filter changes (if any).
3. How to run and test locally (commands to run dev servers, tests, and E2E).
4. Suggested follow-ups or reading (ARIA tree patterns, large-result pagination strategies).

**Implementation steps (Engineer checklist)**
1. Create feature branch: `feature/filtering-hierarchical-multiselect`.
2. Frontend: implement `src/components/CategoryMultiSelect.tsx` and tests.
   - Reuse existing CSS patterns; keep component headless-friendly so it can be used in other pages.
   - Add snapshot/unit tests under `tests/`.
3. Update `src/components/TransactionFilters.tsx` to import and use `CategoryMultiSelect` instead of the single `<select>`.
4. Update `src/pages/Transactions.tsx` and any visualization pages to accept the new filter shape ({ categoryIds, subCategoryIds }).
5. API bridge: update `src/services/tauri-api.ts` types and the `TransactionsFilter` type to include `categoryIds?: string[]` and `subCategoryIds?: string[]`.
6. Backend (Option A):
   - Update `crate::db::GetTransactionsFilter` to include vectors for `category_ids`/`sub_category_ids`.
   - Update SQL query construction to add `category_id IN (...)` and `sub_category_id IN (...)` clauses when arrays are present.
   - Update `src-tauri/src/commands.rs` where `get_transactions` and aggregate commands read the filter, ensuring proper mapping from JS camelCase (`categoryIds`) to Rust snake_case (`category_ids`).
   - Add Rust unit tests for filtering logic.
7. Update tests: add frontend and Rust tests described above.
8. Update `src/services/tauri-api.ts` usages where filters are built (Transactions page, Visualization toolbar) and ensure proper serialization when calling Tauri (arrays are passed as-is).
9. Add learning-artifact docs in `docs/learning-artifacts/filtering-ui.md` that satisfy repo teaching requirements.
10. Run verification: `npx tsc --noEmit`, `npm test`, `npx vitest --run`, and if Rust changed `cd src-tauri && cargo test`.
11. Open PR, include a concise PR body and the required teaching artifacts.

**Developer notes & edge cases**
- Decide how to persist filter state in URL: recommend `cat=id1,id2` and `sub=id3,id4` (comma-separated) and decode/encode in page router.
- If using server-side arrays, watch SQL parameterization: handle empty arrays (treat as no filter) and large arrays (if user selects many, query still needs `IN (...)`).
- Ensure `get_transactions` pagination remains correct when filtering server-side.
- If client runs in non-Tauri mode (mock), extend `ensureMockInitialized()` mock data shape so tests can simulate multi-select filtering.

**Estimated effort**
- Option A (full backend): 1–2 days (frontend component + API + Rust changes + tests).
- Option B (frontend-only): 0.5–1 day (frontend component + client filtering + tests).

**PR Checklist (to include in PR description)**
- [ ] Branch: `feature/filtering-hierarchical-multiselect`.
- [ ] Tests added: frontend unit, integration, E2E; Rust unit tests if backend changed.
- [ ] Teaching artifacts added/updated in `docs/learning-artifacts/`.
- [ ] `npx tsc --noEmit` clean.
- [ ] `npm test` passing.
- [ ] `cargo test` passing (if Rust changed).

Transition to @engineer
- When you're ready for implementation, open a fresh session with the `@engineer` persona and hand this checklist to them. They should follow the step-by-step checklist above and run the verification steps before opening the PR.


