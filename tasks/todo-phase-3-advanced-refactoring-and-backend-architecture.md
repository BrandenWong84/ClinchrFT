# Phase 3 — Advanced Refactoring & Backend Architecture

**Date:** August 26, 2026  
**Status:** Specification (Ready for Engineer)  
**Priority:** Medium-High (Technical debt reduction; improves maintainability)  
**Effort Estimate:** 7–10 days
**Risk Level:** Medium (Invasive changes; requires careful refactoring and comprehensive testing)

---

## Summary

Phase 3 tackles three higher-lift architectural improvements: refactoring ~500 lines of duplicated Tauri availability routing logic into a centralized bridge pattern, standardizing backend error handling with a structured error enum, and optimizing query patterns to prevent N+1 issues. These changes improve code maintainability, error consistency, and performance without affecting user-facing features.

---

## Why This Task Exists

The efficiency audit identified three architectural inefficiencies:

1. **Tauri Availability Duplication (Finding 2, Domain 1):**
   - Every one of 29 functions in `tauri-api.ts` repeats the same pattern:
     ```typescript
     if (isTauriAvailable()) {
       // Tauri path
     } else if (process.env.NODE_ENV === 'production') {
       return [] // or throw
     }
     // Mock fallback
     ```
   - ~500 lines of if/else branching; violates DRY principle
   - Centralizing into a higher-order wrapper reduces duplication and improves consistency

2. **Backend Error Inconsistency (Finding 5, Domain 1):**
   - `src-tauri/src/commands.rs` returns informal error strings: `"DB open error: ..."` vs. `"Foreign key error: ..."`
   - No structured error code; frontend has no standard way to map errors to user messages
   - Implementing a Rust error enum enables typed error handling and better frontend UX

3. **Query Pattern Monitoring (Phase 3 future work):**
   - As dataset grows (10k+ transactions), unoptimized queries (especially aggregations for charts) become bottlenecks
   - Current implementation lacks query profiling; recommend establishing baselines before optimization

---

## Scope & Non-Scope

### ✅ In Scope
1. Create `src/services/tauri-bridge.ts` — higher-order wrapper for Tauri availability routing
2. Refactor all 29 `tauri-api.ts` functions to use the new bridge wrapper
3. Create `src-tauri/src/error.rs` — structured error enum with typed variants
4. Update `src-tauri/src/commands.rs` to return typed errors (maps to String for Tauri serialization)
5. Create `src-tauri/src/error/mapping.rs` — convert database/system errors to typed `AppError`
6. Update frontend error hook and form components to parse structured error codes
7. Add comprehensive error mapping tests (both Rust unit tests and TypeScript integration tests)
8. Document query optimization baseline: measure chart/transactions queries at current scale
9. Add query profiling hooks (optional; may defer to v1.1 if time constrained)

### ❌ Non-Scope
- Implementing actual database optimizations (e.g., adding indexes, denormalization) — defer to Phase 4
- Refactoring query logic itself (still using same SELECT statements) — defer to Phase 4
- Major API signature changes — stay backward-compatible
- Implementing caching layer — defer to v1.1 performance optimization
- New features or user-facing changes
- Database schema migrations beyond error code additions (if needed)

---

## Files of Interest

### Frontend
- `src/services/tauri-api.ts` — will be significantly refactored to use bridge wrapper
- `src/services/tauri-bridge.ts` — **NEW** — centralized availability routing
- `src/hooks/useAsyncError.ts` — from Phase 2; will be enhanced to parse structured errors
- `src/components/AccountForm.tsx`, `CategoryForm.tsx`, `TransactionForm.tsx` — error handling integration
- `tests/tauri-api.test.ts` — comprehensive tests for bridge wrapper and all 29 functions
- `tests/` — integration tests verifying error flow (Rust error → Tauri → frontend)

### Backend
- `src-tauri/src/error.rs` — **NEW** — typed error enum
- `src-tauri/src/error/mapping.rs` — **NEW** — error conversions
- `src-tauri/src/commands.rs` — refactored to use typed errors
- `src-tauri/src/db.rs` or database module — error handling updated
- `src-tauri/src/lib.rs` — error module exported
- `src-tauri/tests/` — comprehensive error conversion tests

### Documentation
- `docs/learning-artifacts/tauri-bridge-pattern.md` — **NEW** — explain bridge wrapper pattern
- `docs/learning-artifacts/backend-error-architecture.md` — **NEW** — explain error enum + mapping
- `docs/ERROR-HANDLING.md` — **NEW** or updated — canonical error handling guide

### Performance Baseline
- `docs/PERFORMANCE-BASELINE-2026.md` — **NEW** — measure chart/transaction queries at scale

---

## High-Level Design

### Task 1: Refactor Tauri Availability Routing

**What:** Create a higher-order wrapper function to handle Tauri availability + mock fallback logic centrally.

**Why:** Eliminates ~500 lines of if/else duplication across 29 functions; improves consistency and makes future Tauri changes easier.

**Current Pattern (in every function):**
```typescript
export async function getTransactions(): Promise<Transaction[]> {
  if (isTauriAvailable()) {
    return await core.invoke('get_transactions')
  } else if (process.env.NODE_ENV === 'production') {
    throw new Error('Tauri not available')
  }
  // Mock fallback
  await ensureMockInitialized()
  return mockState.transactions
}
```

**Desired Pattern:**
```typescript
export async function getTransactions(): Promise<Transaction[]> {
  return invokeThenMock(
    () => core.invoke('get_transactions'),
    () => ensureMockInitialized().then(() => mockState.transactions)
  )
}
```

**Approach:**

1. Analyze current pattern in `tauri-api.ts`:
   - All 29 functions follow the same availability check + mock fallback
   - Variants: some throw on unavailable (production), some return empty array, some return mock data

2. Design wrapper function signature:
   ```typescript
   export async function invokeThenMock<T>(
     tauriCall: () => Promise<T>,
     mockCall: () => Promise<T>,
     options?: { throwOnUnavailable?: boolean }
   ): Promise<T>
   ```

3. Implement logic:
   ```typescript
   export async function invokeThenMock<T>(
     tauriCall: () => Promise<T>,
     mockCall: () => Promise<T>,
     options?: { throwOnUnavailable?: boolean }
   ): Promise<T> {
     if (isTauriAvailable()) {
       return await tauriCall()
     }
     if (process.env.NODE_ENV === 'production') {
       if (options?.throwOnUnavailable) {
         throw new Error('Tauri not available')
       }
       return [] as any // Caller provides appropriate empty value
     }
     return await mockCall()
   }
   ```

4. Refactor `tauri-api.ts`:
   - Extract logic into `tauri-bridge.ts`
   - Import `invokeThenMock` in `tauri-api.ts`
   - Update all 29 functions to use wrapper
   - Reduce file from ~800 lines to ~300 lines (eliminate duplication)

5. Add comprehensive tests:
   - Unit tests for `invokeThenMock`: Tauri available, unavailable (dev), unavailable (prod), errors propagate
   - Integration test: all 29 functions still work correctly with wrapper
   - Mock fallback test: dev mode uses mock when Tauri unavailable

**Example refactored function:**
```typescript
export async function createTransaction(data: CreateTransactionPayload): Promise<Transaction> {
  return invokeThenMock(
    () => core.invoke('create_transaction', { payload: data }),
    () => mockCreateTransaction(data)
  )
}
```

### Task 2: Standardize Backend Error Handling

**What:** Replace informal error strings with a typed Rust error enum; map all database/system errors to structured variants.

**Why:** Enables frontend to reliably identify error types and display appropriate user messages; improves debuggability.

**Current State:**
```rust
// commands.rs returns String errors
pub async fn get_accounts() -> Result<Vec<Account>, String> {
  database.get_accounts()
    .map_err(|e| format!("DB query error: {}", e))
}
```

**Desired State:**
```rust
// commands.rs returns AppError (serialized as String)
pub async fn get_accounts() -> Result<Vec<Account>, String> {
  database.get_accounts()
    .map_err(AppError::from)
    .map_err(|e| e.to_string())
}
```

**Approach:**

1. Create `src-tauri/src/error.rs`:
   ```rust
   #[derive(Debug)]
   pub enum AppError {
       DbOpen(String),
       DbQuery(String),
       NotFound(String),
       ForeignKeyViolation,
       ValidationError(String),
       InvalidAmount(String),
       DuplicateEntry,
       IoError(String),
   }

   impl std::fmt::Display for AppError {
     fn fmt(&self, f: &mut std::fmt::Formatter) -> std::fmt::Result {
       match self {
         AppError::DbOpen(msg) => write!(f, "ERR_DB_OPEN:{}", msg),
         AppError::DbQuery(msg) => write!(f, "ERR_DB_QUERY:{}", msg),
         AppError::NotFound(msg) => write!(f, "ERR_NOT_FOUND:{}", msg),
         AppError::ForeignKeyViolation => write!(f, "ERR_FOREIGN_KEY"),
         AppError::ValidationError(msg) => write!(f, "ERR_VALIDATION:{}", msg),
         AppError::InvalidAmount(msg) => write!(f, "ERR_INVALID_AMOUNT:{}", msg),
         AppError::DuplicateEntry => write!(f, "ERR_DUPLICATE"),
         AppError::IoError(msg) => write!(f, "ERR_IO:{}", msg),
       }
     }
   }

   impl From<rusqlite::Error> for AppError {
     fn from(err: rusqlite::Error) -> Self {
       match err {
         rusqlite::Error::QueryReturnedNoRows => {
           AppError::NotFound("Query returned no results".to_string())
         }
         rusqlite::Error::SqliteFailure(code, msg) => {
           if code.extended_code == 787 { // FOREIGN_KEY_CONSTRAINT
             AppError::ForeignKeyViolation
           } else if code.extended_code == 2067 { // UNIQUE_CONSTRAINT
             AppError::DuplicateEntry
           } else {
             AppError::DbQuery(msg.unwrap_or_default())
           }
         }
         _ => AppError::DbQuery(err.to_string()),
       }
     }
   }
   ```

2. Create error mapping module `src-tauri/src/error/mapping.rs`:
   - Convert `rusqlite::Error` → `AppError`
   - Convert `std::io::Error` → `AppError`
   - Handle specific constraint violations (foreign key, unique, check)

3. Update all command functions in `commands.rs`:
   - Replace `.map_err(|e| format!(...))` with `.map_err(AppError::from).map_err(|e| e.to_string())`
   - Example:
     ```rust
     pub async fn create_account(name: String, initial_balance: i32) -> Result<Account, String> {
       database.create_account(name, initial_balance)
         .map_err(|e| AppError::from(e).to_string())
     }
     ```

4. Frontend error parsing:
   - Update error hook to parse error codes from `"ERR_*"` prefix
   - Map codes to user-friendly messages
   - Example: `"ERR_FOREIGN_KEY"` → `"Account or category not found"`

5. Add comprehensive Rust tests:
   - Test error conversions: `rusqlite::Error::QueryReturnedNoRows` → `AppError::NotFound`
   - Test foreign key detection, unique constraint detection
   - Test error string formatting: `"ERR_*:..."` format

6. Add integration tests (TypeScript):
   - Create account with invalid reference (trigger foreign key error)
   - Verify error code received by frontend
   - Verify error hook maps to user message

### Task 3: Query Optimization Baseline & Monitoring

**What:** Document current query performance; identify bottlenecks; establish measurement strategy for future optimization.

**Why:** As dataset grows, chart aggregations and transaction queries become slow. Baseline measurements guide future optimization priorities.

**Current State:**
- No query profiling; unclear which operations are slow
- Chart views query all transactions then filter client-side (potential N+1)
- Transactions page uses pagination; unclear if query is optimized

**Approach:**

1. Identify performance-critical queries:
   - `get_transactions()` — used by Transactions page with pagination
   - `get_chart_data()` — used by pie/bar chart views; runs aggregations (SUM, COUNT, GROUP BY)
   - `get_categories()`, `get_subcategories()`, `get_accounts()` — used on page load

2. Create baseline measurements:
   - Run each query with test data (100 transactions, 20 categories, 10 accounts)
   - Measure execution time and result size
   - Document in `docs/PERFORMANCE-BASELINE-2026.md`

3. Identify potential bottlenecks:
   - Chart queries: do they use database aggregation or client-side filtering?
   - Transactions queries: is pagination implemented? Are indexes used?
   - Category/account queries: any N+1 issues?

4. Add query logging (optional; time-permitting):
   - Implement simple query timer in Rust
   - Log slow queries (>100ms) to stderr or file
   - Can be toggled via environment variable

5. Document optimization roadmap:
   - Recommend adding database indexes (e.g., on `transaction.category_id`)
   - Suggest client-side caching strategy (e.g., cache categories on app load)
   - Note any schema changes needed for better performance

**Note:** Actual optimization (adding indexes, denormalization) deferred to Phase 4; Phase 3 focuses on measurement and planning.

---

## Commands Touched

**Tauri commands are NOT renamed or signature-changed.** Error handling is backward-compatible (still returns `Result<T, String>`).

| Command | Signature Changed | Notes |
|---------|-------------------|-------|
| All 29 commands | No | Error format changes (now structured "ERR_*" codes); message parsing still works |
| N/A | N/A | Routing changes are internal to frontend (bridge wrapper) |

**Frontend API remains unchanged:** `tauri-api.ts` exports same 29 functions with same signatures. Only internal implementation changes.

---

## Acceptance Criteria

### Task 1: Tauri Availability Routing Refactor
- [ ] `src/services/tauri-bridge.ts` created with `invokeThenMock<T>()` function
- [ ] Function handles three paths: Tauri available, unavailable (dev), unavailable (prod)
- [ ] `tauri-api.ts` refactored to use wrapper; ~500 lines eliminated (reduce from ~800 to ~300)
- [ ] All 29 functions updated and tested individually
- [ ] Unit tests added for bridge wrapper (Tauri available, unavailable, error propagation)
- [ ] Integration test: all 29 functions still work with wrapper
- [ ] Mock fallback test: dev mode uses mock when Tauri unavailable
- [ ] `npm test` passes with zero new warnings
- [ ] `npm run e2e` passes (smoke test; no regressions)
- [ ] File size reduction verified: `wc -l src/services/tauri-api.ts` shows ~50% reduction

### Task 2: Backend Error Handling Standardization
- [ ] `src-tauri/src/error.rs` created with `AppError` enum (≥8 variants)
- [ ] Error enum implements `Display` trait with structured format: `"ERR_*:..."`
- [ ] `src-tauri/src/error/mapping.rs` created with `From<rusqlite::Error>` impl
- [ ] Mapping handles foreign key, unique constraint, query-returned-no-rows
- [ ] All command functions in `commands.rs` updated to use `AppError::from()`
- [ ] Error format verified: `"ERR_FOREIGN_KEY"`, `"ERR_DUPLICATE"`, `"ERR_NOT_FOUND:..."` etc.
- [ ] Frontend error hook updated to parse error codes
- [ ] Form components map error codes to user-friendly messages
- [ ] Rust unit tests cover error conversions (≥10 test cases)
- [ ] Integration tests verify error flow (Rust error → Tauri → frontend parsing)
- [ ] `cargo build` succeeds with zero errors
- [ ] `cargo test` passes
- [ ] `npm test` integration tests pass (error code parsing)

### Task 3: Query Optimization Baseline
- [ ] Performance baseline document created: `docs/PERFORMANCE-BASELINE-2026.md`
- [ ] Baseline includes queries identified, execution times measured, result sizes documented
- [ ] Test data setup documented (100 transactions, 20 categories, etc.)
- [ ] Bottlenecks identified and prioritized (e.g., "chart aggregation slow with >1000 transactions")
- [ ] Optimization roadmap created with Phase 4 recommendations (indexes, caching, schema)
- [ ] (Optional) Query logging added to Rust code with environment variable toggle
- [ ] Baseline measurements repeatable: documented steps to regenerate baseline

---

## Testing Requirements

### Unit Tests
- **Tauri Bridge:** Test all three paths (Tauri available, dev unavailable, prod unavailable); error propagation
- **Error Enum:** Test `Display` impl formatting; test `From<rusqlite::Error>` conversions
- **Error Mapping:** Test foreign key detection, unique constraint, no-rows scenarios
- **Frontend Error Hook:** Test error code parsing (e.g., extract "ERR_FOREIGN_KEY" from string)

### Integration Tests
- **E2E Error Flow:** Create account with invalid reference; verify error code received; verify frontend message
- **All 29 API Functions:** Verify each function still works with bridge wrapper; error handling still works
- **Chart Queries:** Verify queries execute and return data (performance secondary)
- **Transaction Queries:** Verify pagination works; queries complete in reasonable time (<1s for 1000 records)

### E2E Tests (Playwright)
- Run existing E2E suite: `npm run e2e`
- Smoke test: Create transaction with valid data (verify success flow)
- Smoke test: Create account with invalid reference (verify error message displays)
- Smoke test: Chart views load and render (verify aggregation queries work)

### Performance Verification (Manual)
**Frontend:**
```bash
npm run dev                    # App launches; Tauri bridge works
npm test                       # All tests pass
npm run e2e                    # Playwright suite passes
npx tsc --noEmit              # TypeScript check
```

**Backend:**
```bash
cd src-tauri
cargo build                    # Builds successfully
cargo test                     # All tests pass
cargo audit                    # Zero vulnerabilities
# Optional: run perf baseline
cargo run --release            # Verify release build works
```

---

## Teaching Artifacts (required)

The engineer **must** create three comprehensive markdown files:

### 1. `docs/learning-artifacts/tauri-bridge-pattern.md`

**Content:**
- **Problem:** Duplication across 29 functions (all repeat same if/else pattern)
- **Solution:** Higher-order wrapper (functional composition pattern)
- **Pattern explanation:**
  - What is a "higher-order function"? (function that takes/returns functions)
  - How does `invokeThenMock()` work? (lazy evaluation; deferred execution)
  - Benefits: DRY, single point of change, easier to add new behaviors
- **Before/after code:** Show 2–3 examples of function refactoring
- **Error handling:** How errors propagate through wrapper
- **Testing strategy:** How to test wrapper independently and with all 29 functions
- **When to use:** Recommend this pattern for future similar situations

### 2. `docs/learning-artifacts/backend-error-architecture.md`

**Content:**
- **Problem:** Informal error strings; frontend guessing at error types
- **Solution:** Typed error enum + structured formatting
- **Error enum design:**
  - Why variants? (each variant represents a distinct error condition)
  - Rust pattern matching for type-safe error handling
  - Serialization: `Display` trait for Tauri transport
- **Error mapping layer:**
  - Convert low-level (`rusqlite::Error`) to domain-level (`AppError`)
  - Map constraint violations to specific error codes
  - Benefit: database changes don't break frontend
- **Frontend integration:**
  - Parse error codes (e.g., `"ERR_FOREIGN_KEY"`)
  - Map to user-friendly messages
  - Display in forms consistently
- **Example workflow:** User tries to create transaction; invalid reference; error travels Rust → Tauri → frontend → user sees message
- **Testing strategy:** Unit tests for conversions; integration tests for end-to-end flow
- **Future improvements:** Localization (error messages in multiple languages), client-side error tracking

### 3. `docs/PERFORMANCE-BASELINE-2026.md`

**Content:**
- **Purpose:** Establish performance baseline for future optimization decisions
- **Test environment:** Dataset size (100 transactions, 20 categories, etc.), hardware, runtime
- **Queries measured:**
  - `get_transactions(limit=50, offset=0)` — execution time, memory
  - `get_chart_data(filters)` — execution time, result size
  - `get_categories()` — execution time
  - `get_accounts()` — execution time
  - Others as relevant
- **Baseline numbers:** Table with query, test data, execution time, result size
- **Bottlenecks identified:**
  - Which queries are slowest?
  - Which operations have highest memory usage?
  - Any N+1 patterns observed?
- **Optimization roadmap:**
  - Recommended indexes (e.g., `CREATE INDEX idx_transaction_category_id ON transactions(category_id)`)
  - Recommended schema changes (e.g., denormalization for aggregations)
  - Recommended caching strategy
- **How to regenerate baseline:**
  - Step-by-step instructions to run baseline tests
  - Commands and expected output
  - How to compare new results against baseline

---

## Implementation Checklist

### Subtask 1: Tauri Availability Routing Refactor

**Analysis Phase:**
- [ ] Read all 29 functions in `src/services/tauri-api.ts`
- [ ] Identify common patterns (all have if/else, all call `isTauriAvailable()`)
- [ ] Note exceptions: any functions with unique error handling? Document
- [ ] Count lines: measure current file size (`wc -l`)

**Implementation Phase:**
- [ ] Create `src/services/tauri-bridge.ts`
- [ ] Define `invokeThenMock<T>()` function with proper TypeScript typing
- [ ] Implement three paths: Tauri available, dev unavailable, prod unavailable
- [ ] Add JSDoc comments explaining function behavior
- [ ] Refactor `getTransactions()` as reference implementation
- [ ] Refactor remaining 28 functions using bridge wrapper
- [ ] Verify syntax: `npx tsc --noEmit` passes
- [ ] Verify file size reduction: new `tauri-api.ts` should be ~50% smaller

**Testing Phase:**
- [ ] Create unit tests for `invokeThenMock()` (≥5 test cases)
- [ ] Test: Tauri available → calls tauriCall()
- [ ] Test: Unavailable (dev) → calls mockCall()
- [ ] Test: Unavailable (prod) with throwOnUnavailable → throws error
- [ ] Test: Errors propagate through wrapper
- [ ] Create integration test: all 29 functions work with wrapper
- [ ] Run `npm test tauri-api.test.ts`; all pass
- [ ] Run `npm run e2e`; smoke test passes

**Verification Phase:**
- [ ] Manual test: `npm run dev`; app launches without Tauri warnings
- [ ] Manual test: Create/read/update/delete operations work
- [ ] Manual test: Mock mode works (set `NODE_ENV=development` and disable Tauri)

### Subtask 2: Backend Error Handling Standardization

**Design Phase:**
- [ ] Review current error strings in `commands.rs`
- [ ] Identify error categories: DB open, query, not found, foreign key, validation, etc.
- [ ] Design `AppError` enum with ≥8 variants
- [ ] Design error string format: `"ERR_*:..."` (e.g., `"ERR_FOREIGN_KEY"`, `"ERR_NOT_FOUND:account 123"`)

**Implementation Phase — Rust:**
- [ ] Create `src-tauri/src/error.rs` with `AppError` enum
- [ ] Implement `Display` trait for `AppError`; verify format is `"ERR_*:..."`
- [ ] Create `src-tauri/src/error/mapping.rs` with `From<rusqlite::Error>`
- [ ] Implement `From<std::io::Error>` (if needed)
- [ ] Update `src-tauri/src/lib.rs` to export error module
- [ ] Update all command functions in `commands.rs`:
  - Change `.map_err(|e| format!(...))` to `.map_err(AppError::from).map_err(|e| e.to_string())`
  - ~25–30 functions to update
- [ ] Verify syntax: `cd src-tauri && cargo check` passes
- [ ] Run `cargo build`; zero errors

**Implementation Phase — Frontend:**
- [ ] Update `useAsyncError()` hook from Phase 2
- [ ] Add function to parse error codes: `parseErrorCode(errStr: string): ErrorCode`
- [ ] Add function to map error codes to user messages: `getErrorMessage(code: ErrorCode): string`
- [ ] Update form components to use error parsing
- [ ] Example: `CategoryForm.tsx` catches error, parses code, displays message

**Testing Phase:**
- [ ] Rust unit tests for error conversions:
  - [ ] `rusqlite::Error::QueryReturnedNoRows` → `AppError::NotFound`
  - [ ] Foreign key constraint → `AppError::ForeignKeyViolation`
  - [ ] Unique constraint → `AppError::DuplicateEntry`
  - [ ] Generic DB error → `AppError::DbQuery`
  - [ ] (≥10 test cases total)
- [ ] Run `cd src-tauri && cargo test`; all pass
- [ ] Frontend integration tests:
  - [ ] Create account with invalid reference (foreign key)
  - [ ] Verify error message received and parsed correctly
  - [ ] Create account with duplicate name (unique constraint)
  - [ ] Verify error message received and parsed correctly
- [ ] Manual test: `npm run dev`; try operations that trigger errors; verify user messages

**Verification Phase:**
- [ ] Smoke test: All existing operations still work
- [ ] Error message quality: verify messages are helpful to users
- [ ] Run `npm test` and `cargo test`; all pass

### Subtask 3: Query Optimization Baseline

**Measurement Phase:**
- [ ] Set up test database with controlled data:
  - 100 transactions across 20 categories
  - 10 accounts
  - Various date ranges, amounts
- [ ] Measure query times:
  - `get_transactions(limit=50, offset=0)` — 5 runs, average time
  - `get_chart_data(categoryIds=[], dateRange=[...])` — 5 runs, average time
  - Other performance-critical queries — 5 runs, average time
- [ ] Document measurement environment: hardware, runtime, build type (debug vs. release)

**Analysis Phase:**
- [ ] Identify slow queries (target: <100ms for interactive queries, <500ms for chart aggregations)
- [ ] Check query implementations: are indexes used? Is pagination used?
- [ ] Identify any N+1 patterns (e.g., fetching accounts then fetching transactions per account)
- [ ] Identify schema limitations (e.g., aggregation queries require in-memory GROUP BY)

**Documentation Phase:**
- [ ] Create `docs/PERFORMANCE-BASELINE-2026.md`
- [ ] Document baseline numbers in table format
- [ ] List bottlenecks with severity (critical, moderate, minor)
- [ ] Create optimization roadmap:
  - Recommended database indexes
  - Recommended schema changes
  - Recommended caching strategies
  - Estimated effort for each optimization
- [ ] Document steps to regenerate baseline (for future comparisons)

**Optional: Query Logging:**
- [ ] (If time permits) Add query timer to Rust commands
- [ ] Log execution time to stderr or file (only in debug mode or with env var toggle)
- [ ] Example: `[QUERY] get_transactions took 42ms`
- [ ] This enables tracking performance over time without full measurements

### Subtask 4: Teaching Artifacts

- [ ] Draft `docs/learning-artifacts/tauri-bridge-pattern.md`
  - Explain higher-order functions and functional composition
  - Show before/after code examples
  - Document testing strategy
- [ ] Draft `docs/learning-artifacts/backend-error-architecture.md`
  - Explain error enum design and pattern matching
  - Show error conversion examples
  - Document frontend integration
- [ ] Draft `docs/PERFORMANCE-BASELINE-2026.md`
  - Document baseline measurements
  - Identify bottlenecks
  - Create optimization roadmap

### Final Verification

- [ ] Run `npm run dev` — app launches without errors; Tauri bridge works
- [ ] Run `npm test` — all tests pass (including new bridge and error tests)
- [ ] Run `npm run e2e` — E2E suite passes
- [ ] Run `cd src-tauri && cargo build && cargo test` — all pass
- [ ] Run `cargo audit` — zero vulnerabilities
- [ ] Verify file size reduction: `wc -l src/services/tauri-api.ts` (should be ~50% of original)
- [ ] Read teaching artifacts for clarity and completeness
- [ ] All commits have clear messages (feat: / refactor: / docs: prefixes)

---

## Summary of Changes (Commit Plan)

The engineer should produce **6–8 commits**:

1. `refactor: extract tauri availability routing to bridge wrapper`
   - Creates: `src/services/tauri-bridge.ts`
   - Modifies: `src/services/tauri-api.ts` (refactors all 29 functions)
   - Modifies: `tests/tauri-api.test.ts` (add bridge tests)
   - Reduces lines: ~800 → ~300 (50% reduction)

2. `feat: implement structured backend error handling with error enum`
   - Creates: `src-tauri/src/error.rs`
   - Creates: `src-tauri/src/error/mapping.rs`
   - Modifies: `src-tauri/src/commands.rs` (all 25–30 commands use `AppError`)
   - Modifies: `src-tauri/src/lib.rs` (export error module)

3. `feat: integrate backend errors into frontend error hook and forms`
   - Modifies: `src/hooks/useAsyncError.ts` (add error code parsing)
   - Modifies: `src/components/AccountForm.tsx`, `CategoryForm.tsx`, `TransactionForm.tsx` (use error parsing)
   - Creates: `tests/error-integration.test.tsx` (test error flow)

4. `test: add comprehensive error conversion tests (Rust unit tests)`
   - Creates: `src-tauri/tests/error_conversions.rs` (or updates existing test module)
   - Tests: `rusqlite::Error` → `AppError` mappings
   - Tests: ≥10 error conversion scenarios

5. `docs: add performance baseline and query analysis`
   - Creates: `docs/PERFORMANCE-BASELINE-2026.md`
   - Documents: baseline measurements, bottlenecks, optimization roadmap
   - (Optional) modifies Rust code to add query logging

6. `docs: add teaching artifacts for phase 3 improvements`
   - Creates: `docs/learning-artifacts/tauri-bridge-pattern.md`
   - Creates: `docs/learning-artifacts/backend-error-architecture.md`
   - Explains: higher-order functions, error enum design, optimization strategy

---

## Rollback Plan

If critical issues arise during Phase 3:

1. **Bridge wrapper breaks functions:** Revert commits 1–2; restore original `tauri-api.ts`
2. **Error enum breaks commands:** Revert commits 2–3; restore original error handling
3. **Error parsing breaks forms:** Revert commit 3; restore Phase 2 error hook
4. **Performance baseline reveals major bottleneck:** Document in baseline; escalate to Phase 4; proceed with other tasks

**Risk Mitigation:**
- Refactor in small chunks; test each function after bridge integration
- Update commands one-by-one; verify `cargo build` after each
- Comprehensive test coverage before merging commits

**Contingency:**
- If issues cannot be resolved within timeline, defer error standardization to v1.1; keep bridge wrapper (higher value)
- If performance baseline reveals critical bottleneck, escalate to emergency Phase 4 task

---

## Success Metrics

After Phase 3 completes:

- ✅ `tauri-api.ts` reduced by ~50% (eliminate duplication)
- ✅ Backend error handling is typed and consistent
- ✅ Frontend error messages map reliably to backend errors
- ✅ Error flow (Rust → Tauri → frontend) is well-tested
- ✅ Performance baseline established; optimization roadmap created
- ✅ All tests pass (`npm test`, `cargo test`, `npm run e2e`)
- ✅ Teaching artifacts document architectural patterns and performance strategy
- ✅ Codebase is more maintainable; future changes easier to implement

---

## Notes for Engineer

### Tauri Bridge Refactoring
- This is a large refactoring; approach methodically
- Test each function refactoring to ensure no regressions
- Consider creating a separate branch for this work; merge only after comprehensive testing
- The wrapper can be enhanced later (add logging, metrics, caching) without changing function signatures

### Error Handling
- Error enum design is important; take time to identify all error cases
- Consider future i18n (localization); error messages should be separate from error codes
- Document error mapping rules for future maintainers
- Consider adding error context (e.g., which table caused foreign key violation) for debugging

### Performance Baseline
- Baseline is a snapshot; it will change as data grows
- Document environment carefully so baseline can be repeated
- Consider automating baseline measurements (part of CI/CD for future)
- Bottlenecks identified now guide Phase 4 optimization work

### Teaching Artifacts
- Focus on explaining "why" each pattern is valuable
- Use analogies to explain higher-order functions ("function that returns a function is like a recipe for recipes")
- Include performance considerations in architecture artifact
- Link to relevant Rust patterns, functional programming concepts, database optimization resources

### Next Phase
- Phase 4 will implement actual performance optimizations: database indexes, query rewrites, caching
- Phase 3 foundation (error handling, bridge pattern) enables Phase 4 work to be cleaner and easier

---

## Phase 3 → Phase 4 Transition

Once Phase 3 is complete and merged, Phase 4 can tackle performance optimizations:
- Add database indexes (based on Phase 3 baseline analysis)
- Rewrite slow queries (aggregations, joins, filters)
- Implement client-side caching for categories/accounts
- Monitor performance with query logging
- Measure improvement against Phase 3 baseline

All Phase 4 tasks will reference Phase 3 baseline and optimization roadmap for prioritization.

---

**Document Version:** 1.0  
**Created:** August 26, 2026  
**For:** Engineer Agent  
**Status:** Ready for Implementation  
**Approval:** Planner
