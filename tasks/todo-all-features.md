**All Planned Tasks — Priority & Scope**

Summary
- This file lists the planned features and recommended implementation order so the @engineer can pick tasks one-by-one.

Planned work (ordered)
- **Sub-categories (DB + API + types)** — foundational: add `subcategories` table, Tauri commands, and types.
- **Tauri CRUD API for Accounts/Categories/Sub-Categories** — implement create/read/update/delete commands.
- **Frontend CRUD UIs** — add create/edit/delete UIs for Accounts, Categories, Sub-Categories; reuse modal/forms.
- **Transaction integration + migration** — add `sub_category_id` handling in transactions; migration strategy (nullable column first).
- **Filtering UI (hierarchical multi-select)** — multi-select for categories + sub-categories with parent/child selection rules.
- **Wire visualizations & CSV import/export** — include sub-category in exports/imports and visualizations.
- **Polish, edge cases, docs** — deletion cascades, orphan handling, accessibility, docs updates, and teaching artifacts.

Cross-cutting requirements
- Follow docs/AGENTS.md runtime boundaries: DB + schema changes in `src-tauri`, UI in `src`.
- Update `services/tauri-api.ts` whenever Tauri command shapes change.
- All tasks require the standard verification steps before PR: `npx tsc --noEmit`, `npm test`, and when Rust changes are present `cargo test` in `src-tauri`.
- Every implemented task must include teaching artifacts per repo rules (summary, annotated explanation, run/test steps).

Branching convention
- Create a feature branch for each task: `feature/<short-name>` (e.g., `feature/subcategories`).

How to use this list
- Pick the top-most undone item and open a fresh session with the `@engineer` persona to implement the detailed spec.
