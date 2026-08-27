## Frontend CRUD UI — Accounts / Categories / Sub-Categories

Summary
- Implement the frontend Create / Read / Update / Delete user interfaces for Accounts, Categories, and Sub-Categories.
- This is a frontend-focused task: Tauri commands already exist (backend CRUD implemented and tested). The engineer must wire the UI to `services/tauri-api.ts` and add component tests and user-facing flows.

Scope
- New/updated components:
  - `src/components/AccountList.tsx` (new)
  - `src/components/AccountForm.tsx` (modal/new or inline form)
  - `src/components/CategoryList.tsx` (new)
  - `src/components/CategoryForm.tsx` (modal; includes Sub-Category management)
  - small helper components: `ConfirmDelete.tsx`, `InlineSpinner.tsx` (if not present)
- Service updates:
  - `src/services/tauri-api.ts` — ensure functions for accounts/categories/subcategories are exported and typed.
- Pages:
  - Add or extend an admin/manage page under `src/pages/` (e.g., `Manage.tsx`) that links to the lists or embed the lists in `Settings` if a settings page exists.

Runtime separation (required)
- Tauri/Rust: None (backend CRUD already implemented). If any Tauri command signature changes are required, stop and follow the "Changing the runtime surface" steps in docs/AGENTS.md.
- Frontend: All UI, state management, validation, optimistic update UX, and tests.

UX flows & behaviors
- Accounts
  - List: show name, balance (in cents using existing money helpers), and actions (Edit, Delete).
  - Create/Edit: modal with `name`, `type` (if applicable), `opening_balance` (integer cents or Decimal), validation and submit.
  - Delete: confirmation dialog; on delete, show toast and refresh list.
- Categories + Sub-Categories
  - Categories list: show category name, color/icon, and expandable row for sub-categories.
  - Create Category: modal with `name`, `color`, default `type` (optional), and ability to add initial sub-categories inline.
  - Edit Category: allow renaming and managing sub-categories (add/edit/delete sub-cats). Sub-categories are displayed with parent link.
  - Delete Category: if category has sub-categories or transactions, define deletion policy (soft block or require prior deletion). The default acceptance criteria below requires safe deletion with warning.

Acceptance criteria
- UI components implemented and accessible from app navigation.
- All CRUD operations call `services/tauri-api.ts` and handle success/error states (toasts or inline messages).
- No direct DB or Rust changes are made by the engineer in this task.
- Type-check: `npx tsc --noEmit` passes.
- Tests: `npm test` passes locally (component/unit tests + integration tests added below).
- Visual: forms use existing styles and components consistent with project look-and-feel.

Files to change (suggested)
- Add: `src/components/AccountList.tsx`, `src/components/AccountForm.tsx`, `src/components/CategoryList.tsx`, `src/components/CategoryForm.tsx`, `src/pages/Manage.tsx` (or update existing settings page).
- Update: `src/services/tauri-api.ts` (export typed wrappers), `src/types/index.ts` (add/update `Account`, `Category`, `SubCategory` types if missing), `src/lib/money.ts` (use existing money helpers for inputs/displays).
- Tests: add `tests/account-crud.test.tsx`, `tests/category-crud.test.tsx`, update `tests/setupTests.ts` if needed.

API / Commands touched
| Command name | Signature changed? | Notes |
|---|---:|---|
| `list_accounts` | No | Backend already exposes listing. Call via `tauri-api` wrapper.
| `create_account` | No | Ensure `tauri-api` passes integer cents or Decimal as agreed.
| `update_account` | No | |
| `delete_account` | No | Confirm delete returns success boolean or deleted id.
| `list_categories` | No | |
| `create_category` | No | |
| `update_category` | No | |
| `delete_category` | No | If backend enforces deletion constraints, surface message to user.
| `list_subcategories` | No | May be returned as part of `list_categories` payload; handle both shapes.
| `create_subcategory` | No | |
| `update_subcategory` | No | |
| `delete_subcategory` | No | |

Testing requirements (must be added by @engineer)
- Unit tests (Vitest + React Testing Library):
  - `tests/account-crud.test.tsx`: test render, create flow (mock `tauri-api`), edit flow, delete flow, validation errors.
  - `tests/category-crud.test.tsx`: test category+sub-category flows, including adding/removing sub-cats.
- Integration / E2E: add an end-to-end flow under `tests/e2e/` or extend existing e2e tests to cover:
  - Create account → create transaction (smoke check) → delete account.
  - Create category with sub-categories → use in transaction import preview.
- Mocks: Use `vi.mock('../src/services/tauri-api')` to simulate Tauri responses; include success and error cases.

Teaching artifacts (required)
- A single `learning-artifacts/` markdown file for this task (e.g., `learning-artifacts/frontend-crud-ui.md`) containing:
  1. One-paragraph summary of what changed and why.
  2. Line-by-line explanation for newly created components and key hooks/state flows.
  3. How to run and test locally (commands and expected outcomes).
  4. Suggested follow-up learning items or references.

Branching and PR checklist
- Branch name: `feature/frontend-crud-ui` (create from `main` or the current working branch).
- Before opening PR run locally:
```
npx tsc --noEmit
npm test
npm run dev
```
- PR must include: component tests, the `learning-artifacts` file, and the checklist items below.

PR acceptance checklist (required in PR body)
- **Types:** `npx tsc --noEmit` → no errors.
- **Tests:** `npm test` → all tests including new tests pass.
- **UI:** Manual smoke of flows in browser at `http://localhost:5173`.
- **Docs:** `learning-artifacts/frontend-crud-ui.md` added.
- **tauri-api:** `src/services/tauri-api.ts` exports typed wrappers for commands used.

Notes & edge cases
- Deleting categories with existing transactions: prefer safe-guarding — if backend rejects deletes due to FK constraints, show explanatory message and link to transactions filter for user to reassign or delete transactions.
- Internationalization: reuse existing project patterns (none required for this task unless present).

Estimated effort
- 2–4 days for one engineer (component dev + tests + teaching artifacts), depending on UX polish required.

Next step for the team
- Open a fresh session with the `@engineer` persona and run this spec. The `@engineer` should implement components, wire `tauri-api.ts`, add tests, and include the required learning artifacts.
