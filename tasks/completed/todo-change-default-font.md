# TODO: Change default app font (UTF-8 compatible / Arial fallback)

Summary
- Make the app use a UTF-8-friendly default font family across the frontend. If a universally UTF-8-capable font cannot be reliably bundled or guaranteed on target Windows systems, set the default to `Arial` with sensible system fallbacks.

Motivation
- Ensure wide Unicode coverage and consistent rendering across platforms, avoiding missing-glyph fallbacks that break UI text.

Scope and runtime separation
- Frontend-only: update global styles and any components that override the base font.
- Tauri/Rust: NONE — no changes to `src-tauri` or command signatures are required.

Acceptance criteria
- The app's global/default font is set to a UTF-8-friendly stack (or `Arial` fallback) and visually applies to all pages.
- Existing visual styles/layouts are preserved (no unexpected wrapping/overflow regressions).
- A new unit test verifies the document/body font-family includes the chosen font name.
- All existing tests pass (`npx tsc --noEmit` and `npm test`).
- A short teaching artifact describing the change is added to `docs/learning-artifacts.md`.

Files the @engineer should modify
- Frontend global stylesheet: `src/styles.css` — change the base selector (e.g., `html, body, #root`) to set `font-family` to the new stack.
- Optional: `index.html` (root) — verify meta charset is `utf-8` and add comment if missing.
- Components that hardcode fonts: search `src/components` for `font-family` declarations and update or remove redundant overrides so they inherit the global font.
- Tests: add `tests/font.test.tsx` (Vitest + jsdom) asserting the computed `font-family` contains the expected font token (e.g., `Arial` or primary font name).
- Docs: update `docs/learning-artifacts.md` with the required teaching artifacts (see below).

Testing requirements
- Unit test: `tests/font.test.tsx` that mounts the app (or renders a minimal component) and checks `getComputedStyle(document.body).fontFamily` contains the primary font name.
- Run the verification checklist from `docs/AGENTS.md` locally: `npx tsc --noEmit`, `npm test`, and `npm run dev` for manual spot-check.
- Optional visual regression: add a Playwright or screenshot test if available to guard against layout shifts.

Teaching artifacts (required)
1. One-paragraph summary: what changed and why.
2. Line-by-line explanation: describe which files changed and why (suitable for a non-developer to follow).
3. How to run and test locally: copyable commands for the verification checklist and the new test.
4. Suggested follow-ups: notes about bundling a Unicode font (e.g., Noto families) and trade-offs for shipping fonts vs using system fonts.

Commands touched
- Tauri command table (explicit; required by planner):

| Command name | Touched? | Signature changed? |
|--------------|:--------:|:------------------:|
| (none)       | No       | No                 |

Branch & PR
- Branch name: `feature/change-default-font`
- Single PR that contains: CSS changes, tests, docs/learning-artifacts entry, and a concise PR body referencing this task file.

Implementation notes for @engineer (do not implement here)
- Prefer changing a single global rule so components inherit the font; avoid scattering changes across many components.
- If choosing a non-system font (e.g., Noto Sans), document packaging and licensing implications and include instructions for adding local assets or CDN fallbacks.
- Keep changes minimal; run the repo verification steps in `docs/AGENTS.md` before opening a PR.

Checklist (mark when done)
- [ ] Create `feature/change-default-font` branch
- [ ] Update `src/styles.css` global font-family
- [ ] Search & update component overrides in `src/components`
- [ ] Add `tests/font.test.tsx` and pass tests
- [ ] Update `docs/learning-artifacts.md` with required teaching artifacts
- [ ] Run `npx tsc --noEmit` and `npm test` locally
- [ ] Open PR with description and link to this task

Next step
- Transition to a fresh session with the `@engineer` persona to implement these changes.
