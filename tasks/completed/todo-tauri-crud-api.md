# Task: Tauri CRUD API — Accounts / Categories / Sub-Categories

Summary
- Implement robust Tauri (Rust) CRUD commands for Accounts, Categories, and Sub-Categories, and update the TypeScript bridge and types. This task is backend-first (Tauri/Rust) with small frontend artifacts (types and `src/services/tauri-api.ts` wrappers). Follow runtime boundaries in docs/AGENTS.md.

Scope (in-scope)
- Add/finish Tauri commands to create/read/update/delete Accounts, Categories, Sub-Categories.
- Ensure DB layer (`src-tauri/src/db.rs`) exposes safe operations and constraints (uniqueness, foreign keys, transactional integrity).
- Add Rust unit tests covering DB ops and command behavior (`src-tauri` crate tests / modules).
- Update `src/services/tauri-api.ts` to match command shapes and add typed wrappers where missing.
- Update frontend TypeScript types in `src/types/index.ts` as needed.
- Update docs, migrations, and the allowlist if new commands are introduced.

Out-of-scope
- UI components for CRUD (forms/modals) — handled in a later frontend task.
- Transaction business logic changes (except ensuring deletion constraints are safe).

Runtime split (explicit)
- Tauri (required): database mutations and queries, migrations (if needed), commands in `src-tauri/src/commands.rs` and DB helpers in `src-tauri/src/db.rs`, Rust tests, tauri allowlist updates.
- Frontend (required, small): update `src/types/index.ts`, update `src/services/tauri-api.ts` to add wrappers and typings, add/adjust frontend tests that exercise the TS bridge.

Acceptance criteria
- `npx tsc --noEmit` → no type errors.
- `npm test` → all tests pass (including tauri-api wrapper tests).
- `cargo test` (inside `src-tauri`) → Rust unit tests pass.
- `src/services/tauri-api.ts` exposes typed wrappers for the new/changed commands.
- Commands are documented in code and in DEV-DB.md or tauri-runtime-notes.md.

Detailed checklist (developer tasks)
1. DB verification / migration
   - Confirm `subcategories` table exists and has: `id (PK)`, `category_id (FK)`, `name`, `notes?`, `created_at`.
   - If missing, add a new SQL migration under `db/migrations/` (follow existing migration numbering and style).
   - Ensure foreign keys: `subcategories.category_id -> categories.id`; add indexes on `category_id`.
   - Add uniqueness rules where appropriate (e.g., per-account unique names if desired).
   - Tests: add DB-level tests ensuring constraints (unique name, FK enforcement).
   - Label: Tauri

2. Tauri commands & command shapes
   - Implement/ensure the following commands in `src-tauri/src/commands.rs` (and delegate to `db.rs` helpers):
     - `get_accounts` (Existing) — returns `Vec<Account>`
     - `create_account` (Added) — args: `{ name: String, notes: Option<String> }` -> returns `Account`
     - `update_account` (Added) — args: `{ id: String, changes: AccountUpdate }` -> returns `Account`
     - `delete_account` (Added) — args: `{ id: String }` -> returns `()` or confirmation

     - `get_categories` (Existing) — returns `Vec<Category>`
     - `create_category` (Added) — args: `{ name: String, notes: Option<String>, color: Option<String> }` -> returns `Category`
     - `update_category` (Added) — args: `{ id: String, changes: CategoryUpdate }` -> returns `Category`
     - `delete_category` (Added) — args: `{ id: String }` -> returns `()`

     - `list_subcategories` (Existing) — returns `Vec<SubCategory>`
     - `get_subcategory` (Existing) — args: `{ id: String }` -> returns `SubCategory` or `Option`
     - `create_subcategory` (Added) — args: `{ category_id: String, name: String, notes: Option<String> }` -> returns `SubCategory`
     - `update_subcategory` (Added) — args: `{ id: String, changes: SubCategoryUpdate }` -> returns `SubCategory`
     - `delete_subcategory` (Added) — args: `{ id: String }` -> returns `()`

   - Behavior notes:
     - Mutations must validate input and return clear error codes/messages for common failures (not found, unique constraint, FK violation).
     - Deletion should protect data integrity: either prevent deletion while referenced by transactions or perform soft-delete/cascade depending on product decisions. If preventing deletion, return a descriptive error.
   - Tests: Add unit tests for each command verifying happy path and error paths (duplicate names, missing FK, not-found updates/deletes).
   - Label: Tauri

3. Type definitions (frontend)
   - Update `src/types/index.ts` to include/adjust interfaces:
     - `Account` fields: `id`, `name`, `notes?`, `createdAt?`, `balanceCents?` (if applicable)
     - `Category` fields: `id`, `name`, `notes?`, `color?`, `createdAt?`
     - `SubCategory` fields: `id`, `categoryId`, `name`, `notes?`, `createdAt?`
     - Add `AccountCreate`, `AccountUpdate`, `CategoryCreate`, `CategoryUpdate`, `SubCategoryCreate`, `SubCategoryUpdate` types if helpful for typing the bridge.
   - Label: Frontend

4. TypeScript bridge updates
   - Update `src/services/tauri-api.ts` to ensure typed wrappers match command names and arg shapes. Use existing naming conventions (snake_case invoke names seen in file).
   - Add wrappers for `create/update/delete` for accounts, categories, subcategories similar to `createAccount` implementation style.
   - Ensure mock fallback (non-tauri) behavior is implemented for tests/dev (update `MOCK_KEY` mock state format and save/load helpers if needed).
   - Tests: update `tests/tauri-api.test.ts` or add new tests to validate wrapper behavior (mocking `@tauri-apps/api/core` or running in non-tauri mode). Use existing test harness patterns.
   - Label: Frontend

5. Documentation & allowlist
   - Update `docs/tauri-runtime-notes.md` or `DEV-DB.md` describing the new commands and DB shape.
   - If the project uses an allowlist for Tauri commands, add new names (e.g., `create_account`) to allowlist configs and run allowlist checker scripts.
   - Label: Tauri + Docs

6. CI & verification
   - Ensure local verification steps are documented in the PR checklist and that `npx tsc --noEmit`, `npm test`, and `cargo test` are run before opening PR.
   - Label: General

Testing requirements (explicit)
- Rust (src-tauri):
  - Unit tests for `db.rs` CRUD helpers covering insert/select/update/delete and constraint behavior.
  - Unit tests for `commands.rs` verifying argument parsing, validation, and error mapping.
  - If `diesel` or `rusqlite` is used, consider ephemeral in-memory DB tests for speed and determinism.

- Frontend (Vitest / jsdom):
  - Update `tests/tauri-api.test.ts` to assert that wrappers call `core.invoke` with correct names and args in Tauri mode (mock `@tauri-apps/api/core`).
  - Add tests for mock-mode behavior (non-tauri) ensuring `createAccount` and similar functions update mock state correctly.

Teaching artifacts (required for PR — follow repository rules)
- For this task the `@engineer` must include a `learning-artifacts/<feature>-tauri-crud.md` (or update `docs/learning-artifacts.md`) containing:
  1. One-paragraph summary of what changed and why.
  2. Line-by-line explanation/annotation of the key Rust command implementations and the TypeScript bridge changes (focus on unfamiliar developers).
  3. How to run and test locally (commands):
     - `npx tsc --noEmit`
     - `npm test`
     - `cd src-tauri && cargo test`
     - How to run the app for manual checks: `npm run dev` and open the UI.
  4. Suggested follow-up learning items (link to Tauri commands docs, rusqlite/diesel intro, TypeScript bridging patterns).

Commands touched (explicit table)
- Command name | Status
- get_accounts | Existing (no signature change)
- create_account | Added
- update_account | Added
- delete_account | Added
- get_categories | Existing (no signature change)
- create_category | Added
- update_category | Added
- delete_category | Added
- list_subcategories | Existing (no signature change)
- get_subcategory | Existing (no signature change)
- create_subcategory | Added
- update_subcategory | Added
- delete_subcategory | Added

Notes about signatures
- Use the `core.invoke` snake_case naming scheme used across `src/services/tauri-api.ts`.
- Return full typed entities (e.g., `Account`) on create/update; return void/confirmation on delete.
- Keep argument containers consistent (wrap arguments in single plain object for `core.invoke`, e.g., `core.invoke('create_account', { name, notes })`).

Security & Data Integrity
- Do not introduce network or telemetry code.
- Use integer cents (or Decimal in Rust) for any monetary fields. Do not use floating point for currency.
- Consider SQL injection protection (use prepared statements / parameterized queries).

Branching & PR
- Create branch: `feature/tauri-crud-api`
- PR should include: Rust changes, Rust tests, `src/services/tauri-api.ts` updates, TypeScript type changes, updated docs, and the required teaching artifact.
- PR checklist: run `npx tsc --noEmit`, `npm test`, `cargo test` locally before requesting review.

Acceptance tests (manual + automated)
- Automated: unit tests described above.
- Manual: run `npm run dev`, use console or a small debug UI to call create/update/delete commands through the app or dev console; inspect DB file under `%APPDATA%/ClinchrFT` or project `data/` folder.

Estimated effort
- 1–2 days for a single engineer familiar with Tauri/Rust and the repo patterns (including tests and artifacts).

Deliverables
- Rust command implementations and tests
- SQL migration (if needed)
- Updated `src/services/tauri-api.ts` and `src/types/index.ts`
- Frontend tests validating the TS bridge
- Learning artifact file under `learning-artifacts/` or `docs/` as specified above
- PR branch `feature/tauri-crud-api`

Next step
- Transition to the `@engineer` persona in a fresh session to implement the spec above.

---

Note: Read `docs/AGENTS.md` at the start of the implementation session and follow the runtime boundaries precisely.
