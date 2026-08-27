# Phase 1 — Efficiency Improvements & Documentation Consolidation

**Date:** August 26, 2025  
**Status:** Specification (Ready for Engineer)  
**Priority:** Medium (Quality-of-life and architectural clarity)  
**Effort Estimate:** 2–3 days

---

## Summary

Phase 1 consolidates quick wins from the efficiency audit: create a teaching-artifacts checklist, remove unused dependencies, update safe packages, and consolidate documentation to establish a single source-of-truth. This phase has zero impact on user-facing features and is purely maintenance/process improvement.

---

## Why This Task Exists

The efficiency audit identified:
- **Documentation redundancy:** Agent roles and runtime boundaries defined in both `copilot-instructions.md` and `docs/AGENTS.md`
- **Unclear engineer requirements:** Teaching artifact expectations scattered across multiple files
- **Unused dependencies:** `anyhow` in Cargo.toml has zero usages; minor package versions can be safely updated
- **Process consistency:** No formal checklist template for future task specs

This Phase consolidates guidance into a single source-of-truth, removes friction, and sets a clear pattern for future phases.

---

## Scope & Non-Scope

### ✅ In Scope
1. Create `docs/TEACHING-ARTIFACTS-CHECKLIST.md` — define when/how teaching artifacts are required
2. Remove unused Rust dependencies (`anyhow`); investigate `tempfile`
3. Update safe frontend packages (`playwright`, `react-router-dom`)
4. Consolidate documentation: move role definitions to `docs/AGENTS.md`, clean up `copilot-instructions.md`
5. Remove redundant Rule 1 from `.agent.md` files (planner, engineer, reviewer)
6. Create `docs/TASK-TEMPLATE.md` — standardized task spec format for future planning

### ❌ Non-Scope
- Code refactoring (that's Phase 2–3)
- Implementing architectural changes
- User-facing feature work
- Rust error handling redesign (Phase 3)

---

## Files of Interest

**Frontend:**
- `package.json` — update playwright, react-router-dom versions
- `.github/copilot-instructions.md` — consolidate docs; remove redundancy
- `docs/AGENTS.md` — new single source-of-truth for agent roles & runtime boundaries
- `docs/api-contracts.md` — reference; should remain unchanged

**Backend:**
- `src-tauri/Cargo.toml` — remove `anyhow`; check `tempfile`
- `src-tauri/src/**/*.rs` — verify no imports of removed deps

**Documentation (new/updated):**
- `docs/TEACHING-ARTIFACTS-CHECKLIST.md` — **NEW**
- `docs/TASK-TEMPLATE.md` — **NEW**
- `.github/agents/planner.agent.md` — update Rule 7, remove redundant Rule 1
- `.github/agents/engineer.agent.md` — update Rule 8, remove redundant Rule 1, remove Rule 12
- `.github/agents/reviewer.agent.md` — remove redundant Rule 1

---

## High-Level Design

### Task 1: Create Teaching Artifacts Checklist

**What:** Document when teaching artifacts are required, what they must include, and where to store them.

**Why:** Currently, guidance on teaching artifacts is scattered. Consolidating into one checklist makes expectations clear for engineers and reduces ambiguity.

**Approach:**
1. Review current usage in `docs/learning-artifacts.md` and task specs
2. Define three categories:
   - ✅ **Always Required:** Feature work, new Tauri commands, architectural changes
   - 🟡 **Conditional:** Large refactors, new components, API signature changes
   - ❌ **Exempt:** Lint fixes, trivial doc tweaks, if task marked `trivial: true`
3. Specify the four required sections:
   - One-paragraph summary (what changed, why)
   - Line-by-line explanation or annotated code
   - Run/test commands (how to verify locally)
   - Follow-up learning items (links, references)
4. Provide storage guidelines:
   - General changes → `docs/learning-artifacts.md` (inline section)
   - Large topics → `docs/learning-artifacts/[feature-name].md` (separate file)

### Task 2: Remove Unused Dependencies

**What:** Remove `anyhow` from Cargo.toml; investigate and remove `tempfile` if unused.

**Why:** Unused dependencies increase build time, audit surface, and cognitive load. Keep Cargo.toml lean.

**Approach:**
1. **anyhow:**
   - Remove from `src-tauri/Cargo.toml`
   - Grep entire `src-tauri/src/` for any imports
   - Run `cargo build` to verify no hidden dependencies
   - Commit: "chore: remove unused anyhow dependency"

2. **tempfile:**
   - Grep `src-tauri/src/` for `tempfile` usage
   - If zero results, remove from Cargo.toml
   - If found, document usage and defer removal
   - Commit or defer as appropriate

### Task 3: Update Frontend Packages

**What:** Update safe npm packages to latest minor/patch versions.

**Why:** Includes bug fixes, performance improvements, and security patches with zero breaking changes.

**Packages:**
- `playwright`: ^1.43.0 → ^1.latest (currently ~1.48; no breaking changes)
- `react-router-dom`: ^6.14.1 → ^6.latest (patch-only updates within v6 are safe)

**Approach:**
1. Run `npm update playwright react-router-dom --save`
2. Run `npm audit` to check for new vulnerabilities
3. Run `npm test` and `npm run e2e` to verify no regressions
4. Commit: "chore: update playwright and react-router-dom to latest"

### Task 4: Consolidate Documentation

**What:** Move role definitions to `docs/AGENTS.md` as single source-of-truth. Update `copilot-instructions.md` to link outbound. Remove redundant Rule 1 from agent files.

**Why:** Single source-of-truth reduces maintenance burden and confusion. Current duplication violates DRY principle.

**Current State:**
- `copilot-instructions.md` → defines Planner/Generator/Evaluator roles (50 lines)
- `docs/AGENTS.md` → also defines roles + runtime boundaries (80 lines)
- `.github/agents/*.agent.md` → all start with "Read AGENTS.md first" (3 files × 3 lines = 9 lines duplication)

**Approach:**
1. **In `docs/AGENTS.md`:**
   - Already the canonical source; no changes needed
   - Verify it includes: runtime boundaries (Tauri vs. frontend), verification checklist, role expectations

2. **In `copilot-instructions.md`:**
   - Remove "Agent roles (short prompts)" section (currently 10 lines)
   - Replace with brief link: "See `docs/AGENTS.md` for agent roles and runtime verification checklist."
   - Keep: Project goals, user profile, learning expectations, files-of-interest, workflow diagram (if any)
   - Result: One page of project context + links to canonical docs

3. **In `.github/agents/planner.agent.md`:**
   - Remove Rule 1 entirely (redundant "Read AGENTS.md first")
   - Update Rule 7 (task spec requirement) to add: "Use `docs/TASK-TEMPLATE.md` as your format guide."
   - Ensure Rule 2 (Tauri vs. frontend) is clear and complete

4. **In `.github/agents/engineer.agent.md`:**
   - Remove Rule 1 (redundant)
   - Update Rule 8 to cross-reference `docs/TEACHING-ARTIFACTS-CHECKLIST.md`
   - Consolidate Rule 8 (teaching artifacts required) and Rule 12 (trivial exemption) into one clear statement:
     - "Teaching artifacts are required for feature work, new commands, and architectural changes. See `docs/TEACHING-ARTIFACTS-CHECKLIST.md`. Exempt if task is marked `trivial: true`."
   - Result: Clearer, more concise rules

5. **In `.github/agents/reviewer.agent.md`:**
   - Remove Rule 1 (redundant)
   - Add one line at top: "⚠️ See `docs/AGENTS.md` for runtime boundaries and verification checklist before proceeding."

### Task 5: Create Task Template

**What:** Create `docs/TASK-TEMPLATE.md` with standardized markdown format for future task specs.

**Why:** Current task specs vary in structure. A template ensures consistency and reminds planners of required sections (e.g., "Commands Touched", "Testing Requirements").

**Approach:**
1. Create template with sections:
   - **Summary** — One-line goal
   - **Why This Task Exists** — Reference to product roadmap or audit
   - **Scope & Non-Scope** — Clear boundaries
   - **Files of Interest** — 3–5 key files
   - **High-Level Design** — 2–3 paragraphs of approach
   - **Acceptance Criteria** — Bulleted list
   - **Commands Touched** — Table of Tauri commands (if applicable)
   - **Testing Requirements** — Unit, integration, E2E breakdown
   - **Teaching Artifacts (required)** — Summary of what engineer must document
   - **Implementation Checklist** — Numbered steps

2. Provide example for a small feature (e.g., "Add export button" or "Fix filter sync")

3. Reference in `planner.agent.md` Rule 7: "Use `docs/TASK-TEMPLATE.md` for format consistency."

---

## Commands Touched

**No Tauri commands are modified in this phase.** All changes are documentation, dependency updates, and process improvements.

| Command | Signature Changed | Notes |
|---------|-------------------|-------|
| — | — | N/A — Phase 1 is maintenance only |

---

## Acceptance Criteria

### Task 1: Teaching Artifacts Checklist
- [ ] `docs/TEACHING-ARTIFACTS-CHECKLIST.md` created with ≥3 sections (When Required, Exemptions, Format)
- [ ] Includes 4 required artifact components: summary, line-by-line, run/test commands, learning items
- [ ] Includes storage guidelines (inline vs. separate file)
- [ ] Referenced in `engineer.agent.md` Rule 8

### Task 2: Remove Dependencies
- [ ] `anyhow` removed from `src-tauri/Cargo.toml`
- [ ] `cargo build` succeeds with zero errors
- [ ] `cargo test` passes
- [ ] `tempfile` investigated; documented decision (remove or keep)
- [ ] Commit message: "chore: remove unused [dep] dependency"

### Task 3: Update Frontend Packages
- [ ] `npm update playwright react-router-dom --save` executed
- [ ] `package-lock.json` updated
- [ ] `npm test` passes with zero regressions
- [ ] `npm run e2e` passes (smoke test; no data-flow regressions)
- [ ] `npm audit` shows no new vulnerabilities
- [ ] Commit message: "chore: update playwright and react-router-dom to latest"

### Task 4: Consolidate Documentation
- [ ] `copilot-instructions.md` reduced by ≥40 lines (remove "Agent roles" section)
- [ ] `copilot-instructions.md` contains link to `docs/AGENTS.md`
- [ ] `docs/AGENTS.md` unchanged (canonical source confirmed)
- [ ] `.github/agents/planner.agent.md` Rule 1 removed; Rule 7 updated with TASK-TEMPLATE reference
- [ ] `.github/agents/engineer.agent.md` Rule 1 removed; Rule 8 + 12 consolidated; cross-references TEACHING-ARTIFACTS-CHECKLIST
- [ ] `.github/agents/reviewer.agent.md` Rule 1 removed; added setup line linking to AGENTS.md

### Task 5: Create Task Template
- [ ] `docs/TASK-TEMPLATE.md` created with ≥9 sections (Summary through Implementation Checklist)
- [ ] Example task spec included (optional small example)
- [ ] Referenced in `planner.agent.md` Rule 7
- [ ] Placeholder "Commands Touched" table included even if N/A for some tasks

---

## Testing Requirements

### Unit/Integration Tests
- ✅ **No code logic changes** → no new unit tests needed for this phase
- ✅ **Dependency removal** → verify with `cargo build` and `cargo test`
- ✅ **Package updates** → verify with `npm test` and `npm run e2e`

### Verification Steps (Manual)

**Backend (Rust):**
```bash
cd src-tauri
cargo build                    # Verify no errors
cargo test                     # Verify all tests pass
cargo audit                    # Verify no CVEs
grep -r "use anyhow" src/      # Verify anyhow removed (should be empty)
grep -r "tempfile" src/        # Verify tempfile decision documented
```

**Frontend (npm):**
```bash
npm install                    # Install updated packages
npm run dev                    # Smoke test: app launches
npm test                       # Run Vitest suite
npm run e2e                    # Run Playwright (if changes touch data flow)
npm audit                      # Check for vulnerabilities
```

**Documentation:**
- [ ] Read `copilot-instructions.md` end-to-end; verify all guidance is clear and links are valid
- [ ] Read `docs/AGENTS.md`; confirm it's the single source-of-truth
- [ ] Check each `.agent.md` file; confirm Rule 1 removed and cross-references added
- [ ] Review `docs/TEACHING-ARTIFACTS-CHECKLIST.md` for clarity and completeness

---

## Teaching Artifacts (required)

The engineer **must** create one markdown file documenting the rationale and impact of Phase 1:

**File:** `docs/learning-artifacts/phase-1-efficiency-foundation.md`

**Content:**
1. **Why consolidation matters:** Explain single source-of-truth principle; how duplication leads to maintenance debt
2. **What changed and why:**
   - Teaching artifacts checklist → clarifies engineer expectations
   - Removed dependencies → smaller build footprint, easier auditing
   - Updated packages → security + performance
   - Consolidated docs → reduced confusion, clearer workflows
3. **How to use the new artifacts:**
   - When to consult `TEACHING-ARTIFACTS-CHECKLIST.md`
   - When to consult `TASK-TEMPLATE.md`
   - How `docs/AGENTS.md` becomes the canonical reference
4. **Follow-up learning:** Link to Phase 2 specifications and how Phase 1 enables Phase 2 work

---

## Implementation Checklist

### Subtask 1: Teaching Artifacts Checklist
- [ ] Read existing teaching artifacts in `docs/learning-artifacts.md` and `docs/learning-artifacts/`
- [ ] Draft three categories: Always Required, Conditional, Exempt
- [ ] Define four required components with examples
- [ ] Create `docs/TEACHING-ARTIFACTS-CHECKLIST.md` (target: 3–4 pages)
- [ ] Add link in `engineer.agent.md` Rule 8
- [ ] Run spell-check and review for clarity

### Subtask 2: Remove Unused Dependencies

**Backend:**
- [ ] Edit `src-tauri/Cargo.toml`: remove `anyhow = ...` line
- [ ] Grep `src-tauri/src/` for any `use anyhow`, `use anyhow::`, or `anyhow::`; report findings
- [ ] Run `cargo build` in `src-tauri/`; verify success
- [ ] Run `cargo test` in `src-tauri/`; verify all pass
- [ ] If `tempfile` is unused: remove it; if used: document usage and defer
- [ ] Commit: `chore: remove unused anyhow dependency` (or add tempfile note if needed)

### Subtask 3: Update Frontend Packages
- [ ] Read current versions in `package.json` (playwright, react-router-dom)
- [ ] Run `npm update playwright react-router-dom --save`
- [ ] Run `npm install` to ensure lock file is consistent
- [ ] Run `npm test` — verify all tests pass
- [ ] Run `npm run e2e` — verify E2E suite passes (≥smoke test)
- [ ] Run `npm audit` — check for new vulnerabilities; report any findings
- [ ] Commit: `chore: update playwright and react-router-dom to latest`

### Subtask 4: Consolidate Documentation

**4a. Update `copilot-instructions.md`:**
- [ ] Open file; locate "Agent roles (short prompts)" section
- [ ] Delete entire section (lines starting with "- Planner:" through "- Reviewer:")
- [ ] Add in its place: "For agent roles and runtime boundaries, see `docs/AGENTS.md` (canonical source)."
- [ ] Verify file still documents: project goals, user profile, learning expectations, files-of-interest
- [ ] Commit

**4b. Update `.github/agents/planner.agent.md`:**
- [ ] Remove Rule 1 entirely (the "Read AGENTS.md first" rule)
- [ ] Renumber remaining rules
- [ ] In Rule 7 (now Rule 6 or similar), append: "Use `docs/TASK-TEMPLATE.md` as your format guide."
- [ ] Verify Rule 2 (Tauri vs. frontend) is clear
- [ ] Commit

**4c. Update `.github/agents/engineer.agent.md`:**
- [ ] Remove Rule 1
- [ ] Consolidate Rule 8 (Teaching artifacts required) and Rule 12 (trivial exemption):
  ```
  Rule 8 (or new number): Teaching artifacts are required for feature work, new Tauri commands, 
  and architectural changes. See `docs/TEACHING-ARTIFACTS-CHECKLIST.md` for format and 
  exemptions. Tasks marked `trivial: true` are exempt.
  ```
- [ ] Delete old Rule 12 (redundant)
- [ ] Renumber remaining rules
- [ ] Commit

**4d. Update `.github/agents/reviewer.agent.md`:**
- [ ] Remove Rule 1
- [ ] Add at top (before first rule): "⚠️ See `docs/AGENTS.md` for runtime boundaries and verification checklist."
- [ ] Renumber remaining rules
- [ ] Commit

**4e. Verify `docs/AGENTS.md`:**
- [ ] Read end-to-end; confirm it's complete and clear
- [ ] No changes needed; this is now the canonical reference

### Subtask 5: Create Task Template
- [ ] Create `docs/TASK-TEMPLATE.md`
- [ ] Include 9+ sections (see High-Level Design, Task 5)
- [ ] Provide brief example (e.g., how to fill in "Commands Touched" table)
- [ ] Add note: "Use this template for all future task specs."
- [ ] Reference in `planner.agent.md` Rule 7 (or similar, after renumbering)
- [ ] Commit

### Final Verification
- [ ] Run `npm run dev` — app launches without errors
- [ ] Read all updated `.md` files for typos and clarity
- [ ] Verify all links in documents are valid (use VS Code "Find All References" or manual check)
- [ ] All commits have clear messages following format: `chore: [description]` or `docs: [description]`

---

## Summary of Changes (Commit Plan)

The engineer should produce **4–5 commits** (one per subtask, roughly):

1. `docs: create teaching-artifacts checklist and task template`
   - Creates: `docs/TEACHING-ARTIFACTS-CHECKLIST.md`, `docs/TASK-TEMPLATE.md`
   - Adds: links in agent files

2. `chore: remove unused anyhow dependency`
   - Modifies: `src-tauri/Cargo.toml`
   - Verifies: cargo build/test pass

3. `chore: update playwright and react-router-dom to latest`
   - Modifies: `package.json`, `package-lock.json`
   - Verifies: npm test and npm run e2e pass

4. `docs: consolidate agent guidance and copilot instructions`
   - Modifies: `copilot-instructions.md`, `.github/agents/*.agent.md`
   - Reduces redundancy; links to canonical sources

5. `docs: add phase-1-efficiency-foundation learning artifact`
   - Creates: `docs/learning-artifacts/phase-1-efficiency-foundation.md`
   - Explains rationale and impact of Phase 1

---

## Rollback Plan

If any step fails or introduces regressions:

1. **Dependency removal fails:** Re-add line to `Cargo.toml` or `package.json`; defer to Phase 3 investigation
2. **Package update fails:** Revert with `git revert [commit]`; keep pinned version for now
3. **Documentation consolidation has errors:** Revert `.md` changes; re-read originals and retry

No user-facing features are affected, so rollback is low-risk.

---

## Success Metrics

After Phase 1 completes:

- ✅ `npm run dev` and `cargo build` work without warnings
- ✅ All tests pass (`npm test`, `cargo test`)
- ✅ Documentation is consolidated and non-redundant
- ✅ Future planners have a clear template to follow
- ✅ Future engineers know exactly when and how to write teaching artifacts
- ✅ Unused dependencies are removed; safe updates applied

---

## Notes for Engineer

- **Dependency removal:** The audit confirms `anyhow` is unused and safe to remove. `tempfile` requires a grep check.
- **Package updates:** Both `playwright` and `react-router-dom` updates are patch-level safe; no API changes expected.
- **Documentation:** This is the first application of the new roles/processes. Take time to ensure clarity; this sets the tone for future phases.
- **Teaching artifact:** The artifact for Phase 1 should explain the "why" of consolidation, not just summarize the changes. Think about future maintainers.
- **Next phase:** After Phase 1 is merged, Phase 2 specs will reference these new templates and checklists.

---

## Phase 1 → Phase 2 Transition

Once Phase 1 is complete and merged, Phase 2 will tackle:
- Extract `useAsyncError` hook (Frontend)
- Implement filter normalization (Frontend)
- Add money validation (Frontend)

All Phase 2 tasks will follow the `TASK-TEMPLATE.md` format and include teaching artifacts per the new `TEACHING-ARTIFACTS-CHECKLIST.md`.

---

**Document Version:** 1.0  
**Created:** August 26, 2025  
**For:** Engineer Agent  
**Status:** Ready for Implementation  
**Approval:** Planner
