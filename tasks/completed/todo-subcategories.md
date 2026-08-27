---
title: Sub-Categories — Detailed Task Spec
owner: @engineer
status: open
---

**Goal**
- Add first-class support for sub-categories in the app: DB table, Tauri commands, frontend types, and initial read-only UI plumbing so the engineer can iterate safely.

Why this task is first
- Sub-categories are foundational for filtering, transaction data, and exports. Implementing them first keeps future UI work simpler and backwards-compatible.

Scope (high-level)
- DB migration: add `subcategories` table with `id`, `category_id`, `name`, `created_at`, `updated_at`.
- Rust (Tauri): update `src-tauri/src/db.rs` and `src-tauri/src/commands.rs` to support reading/writing subcategories. Provide read-only commands initially: `list_subcategories`, `get_subcategory`.
- Frontend types: add `SubCategory` type in `src/types/index.ts` and update `services/tauri-api.ts` with new invoke wrappers.
- Frontend: minimal UI changes — ensure `TransactionForm.tsx` and `TransactionList.tsx` can accept and display an optional `subCategory` field (no edit UI yet).
- Tests: DB migration test, Rust unit tests for DB CRUD (read-only until full CRUD implemented), frontend unit tests for types and display.
- Teaching artifacts: per repo rules (summary, annotated explanation, run/test steps).

Acceptance criteria
- DB migration file exists in `db/migrations/` (new migration number) and runs without error.
- Tauri commands `list_subcategories` and `get_subcategory` compile and return correct shaped JSON.
- `services/tauri-api.ts` exposes `listSubcategories()` and `getSubcategory(id)` typed wrappers.
- `SubCategory` type added to `src/types/index.ts`.
- `TransactionForm.tsx` and `TransactionList.tsx` show sub-category where present (null-safe).
- Tests added and passing locally: `npx tsc --noEmit`, `npm test`, and `cargo test` in `src-tauri`.

Commands touched
| Command | Signature Change? |
|---|---|
| list_subcategories | New (no existing signature changes) |
| get_subcategory | New |

Implementation notes
- Make `subcategories.category_id` reference `categories.id` with ON DELETE CASCADE or RESTRICT — prefer RESTRICT for safety; document decision.
- Keep `transactions.sub_category_id` nullable in the initial migration sequence — add column later in the transactions migration step.
- Add SQL migration file `0004_subcategories.sql` in `db/migrations/`.

Testing
- Rust: add unit tests for reading subcategories from DB.
- Frontend: add a simple test asserting `TransactionList` renders sub-category text when provided.

Teaching artifacts required (for engineer to include in PR)
1. One-paragraph summary of changes and rationale.
2. Annotated explanation of code changes (line-by-line highlights) covering DB migration, Tauri commands, and frontend type usage.
3. How to run and test locally:

```bash
npx tsc --noEmit
npm test
cd src-tauri && cargo test
```

4. Suggested follow-ups and learning references.

Risks & mitigation
- Risk: schema change may break older builds — mitigate by keeping fields nullable and adding read-only commands first.

Next steps for @engineer
- Implement the migration, add the Tauri read commands, wire `services/tauri-api.ts`, and add minimal frontend display changes and tests.
