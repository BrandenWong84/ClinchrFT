# Phase 2 — Frontend Improvements & Package Updates

**Date:** August 26, 2026  
**Status:** Specification (Ready for Engineer)  
**Priority:** Medium (Code quality and dependency maintenance)  
**Effort Estimate:** 4–6 days

---

## Summary

Phase 2 improves frontend code maintainability and security by extracting a custom error-handling hook, implementing a filter normalization utility, adding money validation, and updating all outdated frontend and backend packages to current stable versions. All changes maintain backward compatibility and include comprehensive tests and teaching artifacts.

---

## Why This Task Exists

The efficiency audit identified three code-level improvements:
1. **Error handling duplication** — `AccountForm.tsx`, `CategoryForm.tsx`, and other forms repeat the same error state/catch pattern (~60 lines duplicated)
2. **Filter normalization inconsistency** — Components manually convert between single-select and multi-select filters, risking state mismatches
3. **Money validation gap** — `dollarsToCents()` lacks input validation, potentially producing `NaN` silently

Additionally, Phase 1 established package update discipline. Phase 2 completes the package update cycle for both frontend (npm) and backend (Cargo) to current stable versions.

---

## Scope & Non-Scope

### ✅ In Scope
1. Create `src/hooks/useAsyncError.ts` — custom hook for centralized error handling
2. Update 3–4 form components to use the new hook (`AccountForm.tsx`, `CategoryForm.tsx`, `TransactionForm.tsx`, and 1 additional)
3. Create `src/lib/filter-normalization.ts` — centralized filter shape converter
4. Update Transactions page and visualization toolbar to use normalized filters
5. Add input validation to `src/lib/money.ts:dollarsToCents()`
6. Update form components to catch and display money validation errors
7. Update all outdated npm packages to latest stable (minor/patch updates; no breaking changes)
8. Update all outdated Cargo crates to latest stable (patch updates; investigate any minor version bumps)
9. Run security audits (`npm audit`, `cargo audit`) and resolve any findings

### ❌ Non-Scope
- Major version upgrades (e.g., React 18 → 19) unless critical security fixes required
- Refactoring Tauri availability routing (deferred to Phase 3)
- Standardizing backend error handling (deferred to Phase 3)
- New features or user-facing changes
- Database schema migrations

---

## Files of Interest

### Frontend Components & Services
- `src/components/AccountForm.tsx` — form component; needs error hook integration
- `src/components/CategoryForm.tsx` — form component; needs error hook integration
- `src/components/TransactionForm.tsx` — form component; needs error hook integration
- `src/components/ImportPreview.tsx` — potential error hook integration candidate
- `src/lib/filters.tsx` — filter context; needs review for normalization points
- `src/pages/TransactionsPage.tsx` — uses filters; needs normalization integration
- `src/components/StackedBarView.tsx` and `src/components/PieChartView.tsx` — visualization; uses filters; needs normalization
- `src/lib/money.ts` — currency utilities; needs validation enhancement

### Tests
- `tests/money.test.ts` — expand for validation edge cases
- `tests/account-crud.test.tsx` — verify error hook works in context
- `tests/filters.test.tsx` — add normalization tests
- `tests/transaction-form.test.tsx` — verify money validation error display

### Configuration & Dependencies
- `package.json` — update all npm packages
- `package-lock.json` — generated; will be updated by npm
- `src-tauri/Cargo.toml` — update Rust crates
- `src-tauri/Cargo.lock` — generated; will be updated by cargo

---

## High-Level Design

### Task 1: Extract useAsyncError Hook

**What:** Create a custom React hook that encapsulates error state management, error message mapping, and reset logic.

**Why:** Reduces duplication across form components. Centralizes error handling strategy.

**Approach:**
1. Analyze error patterns in existing form components:
   - `useState<string | null>` for error state
   - try/catch blocks with error message mapping
   - Clear/reset on form submission or component unmount

2. Design hook interface:
   ```typescript
   interface useAsyncError {
     error: string | null
     setError: (msg: string | null) => void
     handleError: (err: unknown) => void
     clearError: () => void
   }
   ```

3. Implement common error message mappings:
   - "Foreign key constraint failed" → "Referenced account or category not found"
   - "UNIQUE constraint failed" → "This item already exists"
   - "DB open error" → "Database connection failed"
   - "Network error" → "Unable to reach backend"
   - Generic fallback for unmapped errors

4. Update form components:
   - Remove local error state management
   - Replace try/catch with hook's `handleError()`
   - Use hook's `clearError()` on form reset
   - Keep error UI pattern unchanged (existing `{error && <ErrorDisplay />}`)

5. Add unit tests:
   - Test error message mapping for common cases
   - Test error clearing on reset
   - Test hook behavior with async operations

### Task 2: Implement Filter Normalization Utility

**What:** Create a centralized converter that normalizes filters between UI shape (single/multi) and backend shape.

**Why:** Prevents filter state mismatches where different components pass different shapes for the same logical filter.

**Approach:**
1. Analyze current filter shapes:
   - UI context (`filters.tsx`): `categoryId?: string` (legacy single-select)
   - Backend expectations: `categoryIds?: string[]` (multi-select)
   - Same inconsistency for subcategories

2. Design `filter-normalization.ts`:
   ```typescript
   export function normalizeFilterForBackend(filter: Filters): BackendFilter
   export function denormalizeFromBackend(backendFilter: BackendFilter): Filters
   export function isFilterEqual(a: Filters, b: Filters): boolean
   ```

3. Normalization rules:
   - Single `categoryId` (if present) → `categoryIds: [categoryId]`
   - Empty/null → `categoryIds: []`
   - Multi `categoryIds` → pass through
   - Same logic for `subCategoryIds`
   - All other filter properties pass through unchanged

4. Update components:
   - Transactions page: wrap filter before invoking `tauri-api.getTransactions()`
   - StackedBarView / PieChartView: wrap filter before chart queries
   - Ensure all filter→backend calls use normalizer

5. Add unit tests:
   - Single → multi conversion
   - Multi → single (denormalize)
   - Empty/null handling
   - Preserve non-category filters (date range, etc.)
   - Round-trip consistency (normalize → denormalize → equal)

### Task 3: Add Money Validation

**What:** Add regex-based input validation to `dollarsToCents()` and integrate error display in forms.

**Why:** Prevents silent `NaN` results and improves user experience with clear validation messages.

**Approach:**
1. Update `src/lib/money.ts:dollarsToCents()`:
   ```typescript
   export function dollarsToCents(amount: string): number {
     const normalized = amount.trim()
     if (!normalized || !/^-?\d+(\.\d{1,2})?$/.test(normalized)) {
       throw new Error(`Invalid amount: "${amount}"`)
     }
     // ... existing logic
   }
   ```

2. Valid patterns (regex explanation):
   - `-?` → optional leading negative sign
   - `\d+` → one or more digits (whole part)
   - `(\.\d{1,2})?` → optional decimal with 1–2 digits (cents)
   - Examples: `"100"`, `"-50.25"`, `"0.01"`, `"1000000"`
   - Invalid: `"100.999"` (too many decimals), `"abc.12"`, `".50"` (no leading digit)

3. Create error handling in form components:
   - Wrap `dollarsToCents()` call in try/catch
   - Pass error to `useAsyncError()` hook
   - Display inline validation message in form

4. Add unit tests to `money.test.ts`:
   - Valid inputs: `"100"`, `"-50.25"`, `"0.01"`
   - Invalid inputs: `"abc.12"`, `"100.999"`, `".50"`, `""`, `"$100"`
   - Edge cases: leading zeros, negative amounts, very large amounts

5. Integration test in `TransactionForm.test.tsx`:
   - User enters invalid amount
   - Form displays validation error message
   - User corrects amount
   - Error clears

### Task 4: Update Frontend Packages (npm)

**What:** Update all outdated npm packages to latest stable versions.

**Why:** Includes bug fixes, security patches, and performance improvements.

**Approach:**
1. Check for outdated packages:
   ```bash
   npm outdated
   ```

2. Safe updates (minor/patch, no breaking changes):
   - Update all packages with `^` semver constraint (allows minor/patch)
   - Focus on packages flagged by `npm audit` if any

3. Run update:
   ```bash
   npm update --save
   ```

4. Verify:
   - `npm audit` — check for vulnerabilities
   - `npm run dev` — app launches without warnings
   - `npm test` — all tests pass
   - `npm run e2e` — Playwright suite passes (smoke test)

5. Review `package-lock.json` diff; verify no unexpected major version bumps

6. Commit: `chore: update npm packages to latest stable`

### Task 5: Update Backend Packages (Cargo)

**What:** Update all outdated Cargo crates to latest stable versions.

**Why:** Security patches, performance improvements, and API stability.

**Approach:**
1. Check for outdated crates:
   ```bash
   cd src-tauri
   cargo outdated
   ```

2. Safe updates:
   - Patch updates (x.y.Z → x.y.Z+1) — safe, always apply
   - Minor updates (x.Y.z → x.Y+1.0) — review breaking changes in changelogs
   - Do NOT attempt major updates (X.y.z → X+1.0.0) without explicit approval

3. Update strategy:
   - Create a list of outdated crates from `cargo outdated`
   - Update one crate at a time; run `cargo build` after each
   - If build fails, investigate breaking changes and either:
     - Adapt code to new API
     - Pin to previous version with explanation
     - Document for Phase 3 refactoring

4. Run full verification:
   ```bash
   cd src-tauri
   cargo build
   cargo test
   cargo audit
   ```

5. Commit: `chore: update Cargo crates to latest stable`

---

## Commands Touched

**No Tauri commands are modified in this phase.** Filter normalization is internal to the frontend; error handling is internal to components. All changes are backward-compatible.

| Command | Signature Changed | Notes |
|---------|-------------------|-------|
| `get_transactions` | No | Frontend normalizes filters before calling; command unchanged |
| `get_chart_data` | No | Frontend normalizes filters before calling; command unchanged |
| All other commands | No | No backend changes in Phase 2 |

---

## Acceptance Criteria

### Task 1: useAsyncError Hook
- [ ] `src/hooks/useAsyncError.ts` created with `useAsyncError()` function
- [ ] Hook exports: `error`, `setError`, `handleError`, `clearError`
- [ ] Includes error message mapping for ≥4 common cases
- [ ] `AccountForm.tsx`, `CategoryForm.tsx`, `TransactionForm.tsx` updated to use hook
- [ ] 4th form component identified and updated (or documented why not possible)
- [ ] Error UI behavior unchanged (still displays inline error message)
- [ ] Unit tests added to `tests/` or component test files
- [ ] All form component tests pass

### Task 2: Filter Normalization
- [ ] `src/lib/filter-normalization.ts` created with `normalizeFilterForBackend()`, `denormalizeFromBackend()`, `isFilterEqual()`
- [ ] Handles single→multi and multi→single conversions for `categoryId(s)` and `subCategoryId(s)`
- [ ] Transactions page imports and uses `normalizeFilterForBackend()` before API calls
- [ ] StackedBarView and PieChartView updated to normalize filters
- [ ] Unit tests cover: single→multi, multi→single, empty/null, round-trip consistency
- [ ] All existing filter tests pass; no regressions in filter state
- [ ] `npm run e2e` passes (filter-based queries work correctly)

### Task 3: Money Validation
- [ ] `dollarsToCents()` in `src/lib/money.ts` now validates regex: `/^-?\d+(\.\d{1,2})?$/`
- [ ] Invalid input throws `Error` with clear message
- [ ] TransactionForm wraps `dollarsToCents()` in try/catch and displays error
- [ ] Unit tests in `money.test.ts` cover: valid inputs, invalid inputs, edge cases
- [ ] Integration test in `TransactionForm.test.tsx` verifies error display
- [ ] All money-related tests pass

### Task 4: npm Package Updates
- [ ] `npm outdated` shows no outdated packages (or only those intentionally pinned)
- [ ] `npm update --save` executed; `package-lock.json` updated
- [ ] `npm audit` passes with zero vulnerabilities
- [ ] `npm test` passes with zero new warnings
- [ ] `npm run e2e` passes (smoke test)
- [ ] Commit: `chore: update npm packages to latest stable`

### Task 5: Cargo Package Updates
- [ ] `cargo outdated` output reviewed and documented
- [ ] All patch updates applied
- [ ] Any minor updates reviewed for breaking changes
- [ ] `cargo build` succeeds with zero errors
- [ ] `cargo test` passes
- [ ] `cargo audit` passes with zero vulnerabilities
- [ ] Commit: `chore: update Cargo crates to latest stable`

---

## Testing Requirements

### Unit Tests
- **useAsyncError hook:** Test error message mapping, state clearing, async error handling
- **filter-normalization:** Test conversions, edge cases, round-trip consistency
- **money.ts:** Expand for validation edge cases (invalid format, leading zeros, negative, decimals)

### Integration Tests
- **TransactionForm:** User enters invalid amount → error displays → corrects → error clears
- **AccountForm + error hook:** Verify hook integrates correctly with component state
- **Filters + normalization:** Ensure filters work correctly when normalized

### E2E Tests (Playwright)
- Run existing E2E suite: `npm run e2e`
- Smoke test: Transactions page loads, filters work, chart views render
- Smoke test: Create transaction with valid amount
- Smoke test: Attempt to create transaction with invalid amount; error displays

### Verification Steps (Manual)

**Frontend:**
```bash
npm run dev                    # App launches; no TS errors
npm test                       # All tests pass
npm run e2e                    # Playwright suite passes
npm audit                      # Zero vulnerabilities
npx tsc --noEmit              # TypeScript check
```

**Backend:**
```bash
cd src-tauri
cargo build                    # Builds successfully
cargo test                     # All tests pass
cargo audit                    # Zero vulnerabilities
```

---

## Teaching Artifacts (required)

The engineer **must** create two markdown files documenting the improvements:

### 1. `docs/learning-artifacts/custom-error-hook-pattern.md`

**Content:**
- Why custom hooks reduce duplication and improve consistency
- How `useAsyncError()` works: state management + error mapping
- Examples of error message mapping logic
- How to integrate hook into existing form components
- Common error patterns and their user-friendly messages
- When to use centralized error handling vs. component-specific logic

### 2. `docs/learning-artifacts/filter-normalization-strategy.md`

**Content:**
- Why filter shape consistency matters (data integrity + reduced bugs)
- Current state: UI single-select vs. backend multi-select
- How normalization layer solves the mismatch
- Step-by-step walkthrough: normalization flow (UI → normalized → backend)
- How to add new filter types to normalization
- Testing strategy for round-trip conversions
- Money validation: why input boundary validation prevents data corruption

---

## Implementation Checklist

### Subtask 1: useAsyncError Hook
- [ ] Review existing error handling in `AccountForm.tsx`, `CategoryForm.tsx`, `TransactionForm.tsx`
- [ ] Identify common error message patterns
- [ ] Create `src/hooks/useAsyncError.ts` with hook definition
- [ ] Implement error message mapping function (≥4 common cases)
- [ ] Add hook tests (unit test or included in component tests)
- [ ] Update `AccountForm.tsx` to use hook
- [ ] Update `CategoryForm.tsx` to use hook
- [ ] Update `TransactionForm.tsx` to use hook
- [ ] Identify 4th form component; update or document decision
- [ ] Verify all form component tests pass
- [ ] Manual test: submit form with error condition; verify error displays

### Subtask 2: Filter Normalization
- [ ] Analyze current filter shapes in `filters.tsx`, `TransactionsPage.tsx`, chart views
- [ ] Review backend command signatures (e.g., `get_transactions`)
- [ ] Create `src/lib/filter-normalization.ts` with converter functions
- [ ] Implement `normalizeFilterForBackend()` for categoryId(s) and subCategoryId(s)
- [ ] Implement `denormalizeFromBackend()` for reverse conversion
- [ ] Implement `isFilterEqual()` for comparison
- [ ] Update TransactionsPage to use `normalizeFilterForBackend()` before API calls
- [ ] Update StackedBarView to use `normalizeFilterForBackend()`
- [ ] Update PieChartView to use `normalizeFilterForBackend()`
- [ ] Create unit tests for normalization (single→multi, multi→single, edge cases)
- [ ] Run `npm test filters.test.tsx` — verify existing tests pass
- [ ] Run `npm run e2e` — verify queries work correctly with normalized filters
- [ ] Manual test: Filter by single category, verify results match filter by multi-category

### Subtask 3: Money Validation
- [ ] Review current `dollarsToCents()` implementation
- [ ] Create regex pattern: `/^-?\d+(\.\d{1,2})?$/`
- [ ] Update `dollarsToCents()` to validate and throw on invalid input
- [ ] Add regex explanation comment in code
- [ ] Update TransactionForm to wrap `dollarsToCents()` in try/catch
- [ ] Integrate error with `useAsyncError()` hook (from Task 1)
- [ ] Add unit tests to `money.test.ts` for valid/invalid inputs
- [ ] Add edge case tests: `"100.999"`, `".50"`, `"abc.12"`, `"$100"`, `"100 USD"`
- [ ] Add integration test to `TransactionForm.test.tsx`
- [ ] Manual test: Enter invalid amount in form; verify error displays; correct amount; verify error clears
- [ ] Run `npm test money.test.ts` — all tests pass

### Subtask 4: npm Package Updates
- [ ] Run `npm outdated` and save output
- [ ] Run `npm update --save`
- [ ] Run `npm install` to ensure lock file consistency
- [ ] Run `npm test` — all tests pass
- [ ] Run `npm run dev` — app launches without warnings
- [ ] Run `npm run e2e` — Playwright suite passes (≥smoke test)
- [ ] Run `npm audit` — check for vulnerabilities
- [ ] Review `package.json` and `package-lock.json` diffs
- [ ] Commit: `chore: update npm packages to latest stable`

### Subtask 5: Cargo Package Updates
- [ ] Run `cd src-tauri && cargo outdated` and save output
- [ ] For each patch update (Z → Z+1): update in `Cargo.toml` or run `cargo update [crate]`
- [ ] For each minor update (Y → Y+1): review changelog for breaking changes
- [ ] After each update, run `cargo build`; verify success
- [ ] Run `cargo test` — all tests pass
- [ ] Run `cargo audit` — check for vulnerabilities
- [ ] Document any pinned/skipped versions and reason why
- [ ] Commit: `chore: update Cargo crates to latest stable`

### Subtask 6: Teaching Artifacts
- [ ] Draft `docs/learning-artifacts/custom-error-hook-pattern.md`
  - Explain why duplication is problematic
  - Walkthrough hook implementation
  - Document error mapping strategy
- [ ] Draft `docs/learning-artifacts/filter-normalization-strategy.md`
  - Explain filter shape mismatch problem
  - Show normalized flow (UI → backend)
  - Include money validation rationale

### Final Verification
- [ ] Run `npm run dev` — app launches without errors
- [ ] Run `npm test` — full test suite passes
- [ ] Run `npm run e2e` — E2E suite passes
- [ ] Run `cargo build && cargo test` — backend builds and tests pass
- [ ] Read teaching artifacts for clarity and completeness
- [ ] All commits have clear messages (chore: / docs: / feat: prefixes)

---

## Summary of Changes (Commit Plan)

The engineer should produce **5–7 commits**:

1. `feat: create useAsyncError hook and integrate into form components`
   - Creates: `src/hooks/useAsyncError.ts`
   - Modifies: `AccountForm.tsx`, `CategoryForm.tsx`, `TransactionForm.tsx`, +1 other component
   - Modifies: Component tests to verify hook integration

2. `feat: implement filter normalization utility and integrate into queries`
   - Creates: `src/lib/filter-normalization.ts`
   - Modifies: `TransactionsPage.tsx`, `StackedBarView.tsx`, `PieChartView.tsx`
   - Modifies: `filters.test.tsx` (add normalization tests)

3. `feat: add money validation to dollarsToCents and integrate error display`
   - Modifies: `src/lib/money.ts` (add regex validation + throw)
   - Modifies: `TransactionForm.tsx` (wrap in try/catch, use error hook)
   - Modifies: `money.test.ts` (add validation tests)
   - Modifies: `TransactionForm.test.tsx` (add integration test)

4. `chore: update npm packages to latest stable`
   - Modifies: `package.json`, `package-lock.json`
   - Runs: `npm test`, `npm run e2e` to verify

5. `chore: update Cargo crates to latest stable`
   - Modifies: `src-tauri/Cargo.toml`, `src-tauri/Cargo.lock`
   - Runs: `cargo build`, `cargo test`, `cargo audit` to verify

6. `docs: add phase-2-improvements teaching artifacts`
   - Creates: `docs/learning-artifacts/custom-error-hook-pattern.md`
   - Creates: `docs/learning-artifacts/filter-normalization-strategy.md`

---

## Rollback Plan

If any step fails or introduces regressions:

1. **Hook integration fails:** Revert hook-related commits; restore original component error handling
2. **Normalization breaks queries:** Revert normalization commits; verify filter shape matches backend expectations
3. **Money validation breaks forms:** Revert validation; ensure `dollarsToCents()` still accepts valid input
4. **Package update causes regression:** Revert with `npm update --save [package]@[old-version]`; document incompatibility
5. **Cargo update causes compilation error:** Revert with `cargo update --aggressive` to downgrade, or pin version

All changes are non-user-facing (internal refactoring), so rollback is low-risk and quick.

---

## Success Metrics

After Phase 2 completes:

- ✅ `npm run dev` and `cargo build` work without warnings
- ✅ All tests pass (`npm test`, `npm run e2e`, `cargo test`)
- ✅ Form error handling is centralized; code duplication reduced
- ✅ Filter normalization prevents state mismatches; queries are consistent
- ✅ Money validation prevents silent `NaN` errors; users see clear error messages
- ✅ All frontend and backend packages are at latest stable versions
- ✅ `npm audit` and `cargo audit` report zero vulnerabilities
- ✅ Teaching artifacts explain the "why" behind each improvement

---

## Notes for Engineer

### useAsyncError Hook
- Focus on reducing duplication, not adding complexity
- Keep error mapping simple; add cases as needed
- Consider component-level customization (e.g., form-specific error messages)

### Filter Normalization
- Test round-trip consistency thoroughly (normalize → denormalize → equal)
- Verify that chart queries return same results with normalized filters
- Document the normalization rules for future maintainers

### Money Validation
- Regex `/^-?\d+(\.\d{1,2})?$/` allows negative amounts and cents
- Consider future: Should app support negative transactions? If not, adjust regex: `/^\d+(\.\d{1,2})?$/`
- Throw clear error messages with examples of valid input formats

### Package Updates
- Check release notes for each package; note any deprecations or new features
- If `npm audit` flags vulnerabilities, investigate and escalate if needed
- Cargo updates may require code changes if APIs changed; document any breaking changes

### Teaching Artifacts
- Explain not just "what changed" but "why this pattern is better"
- Include before/after code snippets
- Link to relevant design patterns or React best practices

### Next Phase
- Phase 3 will tackle Tauri availability routing refactoring and backend error standardization
- Phase 2 improvements set the foundation for cleaner, more maintainable Phase 3 work

---

## Phase 2 → Phase 3 Transition

Once Phase 2 is complete and merged, Phase 3 will tackle higher-lift refactoring:
- Refactor Tauri availability routing (reduce ~500 lines of duplication in tauri-api.ts)
- Standardize backend error handling (Rust error enum + structured error codes)
- Optimize query patterns (monitor for N+1 issues)

All Phase 3 tasks will follow established patterns from Phase 1–2 and include comprehensive tests and teaching artifacts.

---

**Document Version:** 1.0  
**Created:** August 26, 2026  
**For:** Engineer Agent  
**Status:** Ready for Implementation  
**Approval:** Planner
