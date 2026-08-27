# Task Specification Template — ClinchrFT

**Use this template for all feature and improvement task specs.** Copy this file to `tasks/todo-[feature-name].md`, fill in each section, and ensure completeness before handing off to the @engineer.

---

## Header

```
# [Feature Name] — [Phase/Type] ([Component affected])

**Date:** [YYYY-MM-DD]  
**Status:** Specification (Ready for Engineer)  
**Priority:** [High|Medium|Low] (context)  
**Effort Estimate:** [X days]
```

---

## Summary

One paragraph (3–5 sentences) answering:
- What is the feature/fix?
- Why does it matter?
- Who benefits?
- What's the expected outcome?

**Example:**
> Add CSV export functionality to the Transactions page. Users can download their entire transaction history as a CSV file for external analysis. This is a top user request from the feedback survey. Enables data portability and reduces support burden for manual export requests.

---

## Why This Task Exists

Provide context and motivation:
- Link to product roadmap, user feedback, or audit findings
- Reference GitHub issues or internal discussions
- Explain the constraint or blocker this addresses

**Example:**
> Efficiency audit identified 47 requests for CSV export on the support channel. Currently, users manually screenshot transactions or ask for custom exports. This task implements self-service export, reducing support load by ~30%. Prerequisite for Phase 2 (data analysis integrations).

---

## Scope & Non-Scope

### ✅ In Scope
- Numbered list of what *is* included in this task
- Be specific: file names, API changes, UI elements

### ❌ Non-Scope
- Numbered list of what is *not* included
- Clarifies boundaries to prevent scope creep

**Example:**

✅ In Scope:
1. Add "Export as CSV" button on Transactions page
2. Support filtering: export only visible transactions (by date range, category)
3. CSV columns: Date, Description, Category, Subcategory, Amount, Account
4. File naming: `clinchr-export-[timestamp].csv`

❌ Non-Scope:
1. Export of charts or visualizations (Phase 3)
2. Scheduled/automatic exports (future work)
3. Multi-format support (JSON, Excel)
4. Cloud storage integration

---

## Files of Interest

List 3–6 key files the engineer should read/modify:

```
Frontend:
- src/pages/TransactionsPage.tsx — where button will live
- src/components/TransactionList.tsx — data source
- src/types/Transaction.ts — shape validation
- src/services/tauri-api.ts — Tauri command invocation

Backend:
- src-tauri/src/commands.rs — new export_csv command
- src-tauri/src/db.rs — fetch_transactions_for_export query (if needed)

Tests:
- tests/export-flow.test.tsx — E2E validation
- src-tauri/src/commands.rs — unit tests for export logic
```

---

## High-Level Design

2–3 paragraphs describing the approach:
- Frontend flow (UI interaction, state management)
- Tauri command invocation (IPC boundary)
- Backend logic (DB query, file generation)
- Data transformations or validations

**Be specific about trade-offs and decisions.**

**Example:**

**Frontend:** User clicks "Export as CSV" button on Transactions page. A modal appears with checkboxes for date range (default: last 30 days) and categories to include (default: all). On submit, the `export_transactions_csv` Tauri command is invoked with the filter parameters. The modal shows a spinner while the backend generates the file. On success, the browser's `download()` API saves the file to the user's Downloads folder.

**Tauri IPC:** New command `export_transactions_csv(filters: ExportFilters) -> Result<String>` is added to `commands.rs`. The command accepts a struct containing date range and category IDs. It returns the file path (not the file contents) to avoid large payload transfers.

**Backend:** `db.rs` includes a new `fetch_transactions_for_export()` method that applies filters and returns transactions. `commands.rs::export_transactions_csv()` converts the query result to CSV format (using the `csv` crate), writes to a temp file in `%APPDATA%/ClinchrFT/`, and returns the path. The frontend then downloads the file using Tauri's file download capability.

**Data Safety:** CSV generation happens server-side (backend) to ensure large exports don't timeout in the browser. Temp files are cleaned up after 24 hours via a scheduled task (future Phase 2 work).

---

## Acceptance Criteria

A bulleted checklist of verifiable, testable outcomes. Each should be binary (pass/fail).

**Example:**

- [ ] "Export as CSV" button is visible on Transactions page (top-right of toolbar)
- [ ] Clicking button opens a modal with date-range and category filters
- [ ] Default filters are: date range = last 30 days, categories = all
- [ ] Submitting the modal triggers the Tauri `export_transactions_csv` command
- [ ] A CSV file is downloaded to the user's Downloads folder
- [ ] CSV file has correct headers: Date, Description, Category, Subcategory, Amount, Account
- [ ] CSV data matches the currently displayed/filtered transactions
- [ ] Large exports (> 10,000 transactions) complete without timeout or out-of-memory errors
- [ ] The CSV file is a valid RFC 4180 CSV (parseable by Excel, Google Sheets, etc.)
- [ ] Special characters (commas, quotes, newlines) are properly escaped
- [ ] Date format in CSV is ISO 8601 (YYYY-MM-DD)
- [ ] Amount values use positive integers (cents), no currency symbols
- [ ] Unit tests for backend CSV generation pass
- [ ] E2E test verifies the export flow end-to-end
- [ ] `npm test` passes with no regressions
- [ ] `cargo test` passes (if Rust changes)
- [ ] `npx tsc --noEmit` shows no TypeScript errors

---

## Commands Touched

**Table format:** If adding or modifying Tauri commands, list each command with signature and whether it's new or changed.

If **no commands are touched**, state: "No Tauri commands are modified in this task."

**Example:**

| Command | Signature | Status | Notes |
|---------|-----------|--------|-------|
| `export_transactions_csv` | `(filters: ExportFilters) -> Result<String>` | New | Returns file path; frontend downloads via Tauri file API |
| N/A | N/A | N/A | No other commands modified |

**Reference:** After implementing, ensure `docs/api-contracts.md` is updated with the new command signature.

---

## Testing Requirements

Break down by category. Be explicit about *what* to test and *why*.

### Unit Tests
- Backend CSV formatting logic (escaping, headers, row counts)
  - Where: `src-tauri/src/commands.rs` + unit test module
  - Why: Ensures data integrity in exported files
  
### Integration Tests
- Tauri command invocation with various filter combinations
  - Where: `tests/export-flow.test.tsx`
  - Why: Validates IPC communication and filter application

### E2E Tests (Playwright)
- Full export flow: click button → set filters → submit → file downloads
  - Where: `tests/e2e/export.spec.ts`
  - Why: Catches UI/UX issues and real-world browser download behavior

### Manual Verification
- Export a transaction set, open in Excel, verify formatting
- Test edge cases: empty export, single transaction, > 10,000 rows
- Verify special characters (e.g., commas in description) are escaped
- Verify file names and timestamps are correct

---

## Teaching Artifacts (Required)

Specify what the engineer must document for team learning. See `docs/TEACHING-ARTIFACTS-CHECKLIST.md` for format requirements.

**Example:**

Create `docs/learning-artifacts/csv-export-implementation.md` (or add to `docs/learning-artifacts.md` if < 1 page) with:
1. **Summary:** One paragraph on CSV generation approach and Tauri file handling
2. **Line-by-line:** Annotated code for CSV formatting, filter logic, and Tauri invocation
3. **Run/test commands:** Steps to export, verify in Excel, and run tests
4. **Follow-up items:** Links to Tauri file API, RFC 4180 CSV spec, phase 2 cleanup tasks

---

## Implementation Checklist

Break the task into numbered sub-steps for the engineer. Each should be testable.

**Example:**

1. Add filter modal component to Transactions page
   - [ ] New file: `src/components/ExportFilterModal.tsx`
   - [ ] Modal shows date range (from/to) and category multiselect
   - [ ] Default: last 30 days, all categories
   - [ ] Test: modal renders and accepts user input

2. Create TypeScript interfaces for export data
   - [ ] New interface: `ExportFilters { dateFrom: Date, dateTo: Date, categoryIds: string[] }`
   - [ ] Update `tauri-api.ts` with `export_transactions_csv(filters): Promise<string>`
   - [ ] Test: no TypeScript errors

3. Implement backend CSV export command
   - [ ] Add `export_transactions_csv()` in `src-tauri/src/commands.rs`
   - [ ] Add DB query in `db.rs` (if needed)
   - [ ] Test: `cargo test` passes; CSV output is valid

4. Connect frontend button to Tauri command
   - [ ] Add click handler on "Export as CSV" button
   - [ ] Invoke `export_transactions_csv` with modal filters
   - [ ] Handle success (trigger download) and errors (show toast)
   - [ ] Test: `npm test` passes

5. Add E2E test for export flow
   - [ ] New test: `tests/e2e/export.spec.ts`
   - [ ] Test: click button, fill form, submit, verify file downloads
   - [ ] Test: `npm run e2e` passes

6. Update documentation
   - [ ] Update `docs/api-contracts.md` with new command
   - [ ] Add teaching artifact (see section above)
   - [ ] Test: all links in docs are valid

---

## Verification Steps (Engineer Runs Before Review)

Exact commands the engineer should run locally to validate the implementation:

```bash
# Backend
cd src-tauri
cargo build                    # No compilation errors
cargo test                     # All Rust tests pass
cargo audit                    # No security vulnerabilities

# Frontend
npm install                    # Dependencies resolve
npm run dev                    # App launches at http://localhost:5173
npm test                       # Vitest suite passes
npm run e2e                    # Playwright smoke test passes
npx tsc --noEmit              # No TypeScript errors

# Manual
# 1. Open http://localhost:5173
# 2. Navigate to Transactions page
# 3. Click "Export as CSV" button
# 4. Select filters (e.g., last 7 days, 2 categories)
# 5. Click submit
# 6. Verify file downloads to ~/Downloads/clinchr-export-[timestamp].csv
# 7. Open in Excel/Google Sheets; verify data matches UI
```

---

## Notes & Gotchas

Optional: Call out non-obvious design decisions, known risks, or items to watch out for.

**Example:**

- **File Path vs. Content:** We return a file path from Tauri, not the raw CSV bytes, to avoid payload size limits on large exports. The frontend downloads via Tauri's native APIs.
- **Temp File Cleanup:** Exported files are written to `%APPDATA%/ClinchrFT/exports/`. No automatic cleanup is implemented; document this as Phase 2 work (scheduled task).
- **Date Format:** CSV uses ISO 8601 (YYYY-MM-DD) for sorting/compatibility, but the UI displays localized format (e.g., "Aug 26, 2025"). This is intentional.
- **Currency:** Amount columns use positive integers (cents). No currency symbol or decimal point. Users must apply Excel formatting if needed.

---

## References

- Task template: [docs/TASK-TEMPLATE.md](./docs/TASK-TEMPLATE.md)
- Agent roles & runtime boundaries: [docs/AGENTS.md](./docs/AGENTS.md)
- Teaching artifacts guide: [docs/TEACHING-ARTIFACTS-CHECKLIST.md](./docs/TEACHING-ARTIFACTS-CHECKLIST.md)
- API contracts reference: [docs/api-contracts.md](./docs/api-contracts.md)
- Product roadmap: [README.md](./README.md#roadmap) (if applicable)
