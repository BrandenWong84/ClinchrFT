# Teaching Artifacts Checklist — ClinchrFT

**Purpose:** Define when, how, and where engineers document code changes for learning purposes.

This checklist ensures consistency across the repository and clarifies expectations for engineers when implementing features or fixes.

---

## When Are Teaching Artifacts Required?

### ✅ Always Required
Teaching artifacts are **mandatory** for:
- ✨ **Feature work** (new capabilities, user-facing changes)
- 🔧 **New Tauri commands** (backend ↔ frontend communication)
- 🏗️ **Architectural changes** (restructuring, new patterns)
- 🔄 **Significant refactors** (affecting behavior or API surface)
- 🛢️ **Database schema changes** (migrations, new tables/fields)

### 🟡 Conditional
Teaching artifacts are **recommended** (engineer's judgment) for:
- Large component additions (10+ lines with new logic)
- Complex filtering or calculation logic
- Performance optimizations with non-obvious benefits
- Third-party library integrations

### ❌ Exempt
Teaching artifacts **may be omitted** if ALL conditions hold:
- The task file is marked `trivial: true` **AND**
- The change is one of:
  - Lint/formatting fixes
  - Single-line documentation corrections
  - Typo fixes
  - Comment clarifications
  - One-line dependency updates (patch-only, no functional change)

**Note:** When in doubt, include teaching artifacts. They're easier to ignore than to recreate later.

---

## Four Required Components

Every teaching artifact must include these four sections:

### 1. One-Paragraph Summary
**What:** A single, clear paragraph (2–3 sentences) stating:
- **What changed** (specific file, function, or component)
- **Why it changed** (product need, performance gain, bug fix, or architectural improvement)
- **Impact** (who benefits, what's improved, or risk mitigated)

**Example:**
> Modified `ImportPreview.tsx` to prevent duplicate category selections during CSV import. Previously, the UI allowed selecting the same category multiple times in the category multiselect dropdown, causing data corruption during bulk imports. This fix adds client-side validation to enforce single-selection per category, eliminating 95% of import support tickets.

---

### 2. Line-by-Line Explanation (or Annotated Code)
**What:** A detailed walkthrough showing:
- Key code changes with line numbers
- **Why** each change was necessary
- How pieces fit together (especially for multi-file changes)
- Non-obvious decisions or trade-offs

**Format options:**

**Option A: Annotated Code Blocks**
```typescript
// 🎯 Added state hook to track selected categories (not previously tracked)
const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());

// 🎯 New validation: check if category already selected before adding
const handleCategorySelect = (catId: string) => {
  if (selectedCategories.has(catId)) {
    console.warn(`Category ${catId} already selected`);
    return; // Silently reject duplicate
  }
  setSelectedCategories(new Set([...selectedCategories, catId]));
};
```

**Option B: Narrative Explanation**
```
db.rs (lines 45–60): 
  - Added `is_valid_subcategory()` helper to enforce FK constraint
  - Why: Rust's type system doesn't catch category ID mismatches at compile time; 
    this provides runtime validation before DB insert
  
commands.rs (lines 120–135):
  - Updated `create_transaction()` to call is_valid_subcategory() 
  - Why: Prevents silent failures when a transaction references a non-existent category
```

**Guidance:** Include 5–15 key changes. If the change is >50 lines, group by responsibility (e.g., "Frontend State Logic", "Validation Layer", "Database Persistence").

---

### 3. Run/Test Commands (Verification Steps)
**What:** Exact terminal commands the reader can copy-paste to verify the change locally.

**Must include:**
- Environment setup (if needed): e.g., "npm install"
- Build/compile steps: `npm run dev` or `cargo build`
- Test invocation: `npm test` or `cargo test`
- Manual testing steps: e.g., "Open the app at http://localhost:5173 and navigate to..."
- Expected output or behavior

**Example:**
```bash
# Install dependencies (if updating packages)
npm install

# Run frontend tests
npm test

# Optional: Run E2E if feature touches data flow
npm run e2e

# Manual verification
npm run dev
# Open http://localhost:5173
# Click "Import CSV"
# Try selecting the same category twice in the dropdown
# Expected: second selection is ignored, no error thrown
```

---

### 4. Follow-Up Learning Items
**What:** Curated references to deepen understanding of concepts used in the change.

**Include:**
- Links to related documentation in the repo (e.g., `docs/ARCHITECTURE.md`)
- External references (e.g., Tauri IPC patterns, React hooks best practices)
- Suggested next-steps or extensions
- Common pitfalls or gotchas to watch for

**Example:**
```markdown
## Follow-Up Learning

- **Tauri IPC pattern:** Why we use `invoke()` instead of direct Rust calls — 
  see [docs/ARCHITECTURE.md](./ARCHITECTURE.md#tauri-ipc-boundary)
  
- **React State Management:** This change uses local `useState` to track selections. 
  For app-wide state needs, see `src/lib/useAppStore.ts` (Zustand).
  
- **Set vs Array:** Why we chose `Set<string>` (O(1) lookup) vs `string[]` (O(n)).
  Trade-off docs: [frontend-performance-notes.md](./learning-artifacts/frontend-performance-notes.md)
  
- **CSV Import Edge Cases:** Future work should handle Excel files with BOM markers. 
  See GitHub issue #42.
  
- **Database Constraints:** ClinchrFT uses foreign keys in SQLite; learn how 
  migrations work at [db/migrations/README.md](../db/migrations/README.md)
```

---

## Storage Guidelines

### Inline vs. Separate File

**Store in `docs/learning-artifacts.md` (inline section)** when:
- Change is ≤ 100 lines
- Affects a single component or module
- Learning artifact is < 1 page (< 50 lines)
- Concept is adjacent to existing artifacts in the file

**Create new file in `docs/learning-artifacts/` (separate file)** when:
- Change is > 100 lines or touches multiple components
- Learning artifact is > 1 page
- Topic is substantial enough to warrant its own reference (e.g., architecture pattern, major refactor)
- Likely to be referenced repeatedly in future PRs

**Naming:** Use kebab-case, descriptive: `docs/learning-artifacts/csv-import-validation-fix.md`

---

## Checklist for Engineers

Before submitting a PR with code changes, verify:

- [ ] Task spec marks the work as `trivial: true` OR change is listed in "Exempt" section above?
  - If YES to both: teaching artifacts may be omitted.
  - If NO: proceed with checklist below.

- [ ] Four required components present?
  - [ ] One-paragraph summary (what, why, impact)
  - [ ] Line-by-line explanation with 5–15 key changes
  - [ ] Run/test commands (copy-pasteable)
  - [ ] Follow-up learning items (5–8 items, links to docs)

- [ ] Stored in correct location?
  - [ ] Inline in `docs/learning-artifacts.md` (< 1 page) OR
  - [ ] Separate file in `docs/learning-artifacts/` (> 1 page)

- [ ] Checked for clarity?
  - [ ] Readable to non-expert developers (explain jargon)
  - [ ] No typos or formatting errors
  - [ ] All links are valid (use relative paths)

- [ ] Tests pass?
  - [ ] `npm test` ✅
  - [ ] `cargo test` ✅ (if Rust changes)
  - [ ] `npm run dev` runs without errors ✅

---

## Examples from the Repository

### ✅ Good: Inline Artifact (Small Change)
File: `docs/learning-artifacts.md`, section "Category Filter Desync Fix"
- 25 lines of explanation
- 3 code blocks with annotations
- Covers a single component state issue

### ✅ Good: Separate Artifact (Large Change)
File: `docs/learning-artifacts/csv-import-export.md`
- 120 lines covering CSV parsing, validation, and Tauri invocation
- Multiple sections (frontend, backend, integration)
- Referenced in multiple PRs and task specs

---

## FAQ

**Q: Do I need to explain every line of code?**  
A: No. Explain key decisions and non-obvious logic. Skip boilerplate or standard patterns (e.g., basic state initialization).

**Q: What if the code is self-documenting?**  
A: Most code isn't. "Self-documenting" often means clear variable names but hides *why* the design exists. Always explain the trade-off or constraint that led to the design.

**Q: How detailed should "Run/Test Commands" be?**  
A: Detailed enough for someone unfamiliar with the codebase to verify. Include pre-conditions, exact CLI commands, and expected output.

**Q: Can I link to external docs (e.g., Tauri, React)?**  
A: Yes. Prefer official docs but also link to in-repo documentation and learning artifacts.

**Q: What if the change is a dependency update?**  
A: If it's patch-only with no code changes, it's exempt (marked `trivial: true`). If it requires code changes to use a new API, teaching artifacts are required.

---

## References

- **Writing guide:** [copilot-instructions.md](../.github/copilot-instructions.md) — Project goals and learning persona
- **Agent roles:** [docs/AGENTS.md](./AGENTS.md) — Engineer responsibilities and verification checklist
- **Example artifacts:** [docs/learning-artifacts.md](./learning-artifacts.md)
- **Task template:** [docs/TASK-TEMPLATE.md](./TASK-TEMPLATE.md)
