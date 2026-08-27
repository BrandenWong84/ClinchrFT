# Learning Artifact: Query Performance Profiling & Optimization

**Topic:** How to measure database query performance, identify bottlenecks, and plan optimizations  
**Level:** Intermediate (assumes SQL and database fundamentals)  
**Time to Learn:** 30-45 minutes

---

## One-Paragraph Summary

This artifact teaches how to establish performance baselines for database queries, measure execution times, and plan optimizations systematically. Query performance is critical for user experience; slow queries make the app feel sluggish even if everything else is optimized. The approach is: (1) **profile** queries to measure baseline performance, (2) **analyze** query plans to identify inefficiencies, (3) **plan** optimizations (indexes, caching, schema changes), (4) **verify** improvements with re-measurement. We'll cover SQLite's EXPLAIN QUERY PLAN, how to read query execution strategies, common optimization techniques, and how to avoid premature optimization while still measuring what matters.

---

## Context: Why Query Performance Matters

### The User Experience Problem

**Scenario:** User opens the Dashboard to view spending by category. Three things happen:

1. Frontend calls `get_transactions_aggregate_by_category()` to get total by category
2. Rust backend executes SQL query against SQLite database
3. Result returned to frontend, pie chart rendered

If the database query takes 100ms, the user waits 100ms+ before seeing the chart. This doesn't sound long, but repeated over many interactions, it compounds:
- User selects a different date range → wait 100ms
- User clicks on a category to filter → wait 100ms
- These waits add up, making the app feel sluggish

**Multiply this** across all users, all features, and large datasets, and query performance becomes the difference between a responsive app and a frustrating one.

### Why This Matters for Clinchr FT

Clinchr FT is a desktop financial app where users frequently:
- **View charts** (requires aggregations: SUM, COUNT, GROUP BY)
- **Browse transactions** with pagination (requires ordered queries)
- **Import/export data** in bulk (requires batch inserts)

Each of these operations hits the database. If queries are slow, the user experience suffers.

---

## Part 1: Understanding Query Plans with EXPLAIN QUERY PLAN

### What's a Query Plan?

A **query plan** is SQLite's step-by-step strategy for executing a query. Instead of running the query, SQLite shows you the plan, helping you understand:
- Whether an index is used (SEARCH) or full table scan (SCAN)
- How many rows are processed
- Whether temporary B-trees are created for sorting/grouping

### How to Run EXPLAIN QUERY PLAN

```sql
EXPLAIN QUERY PLAN
SELECT category_id, SUM(amount_cents) as total 
FROM transactions
WHERE deleted_at IS NULL
GROUP BY category_id
ORDER BY category_id;
```

**Output:**
```
0│0│0│SCAN TABLE transactions
1│0│0│EXECUTE FILTER (deleted_at IS NULL)
2│0│0│USE TEMP B-TREE FOR GROUP BY
3│0│0│USE TEMP B-TREE FOR ORDER BY
```

### Reading Query Plans

**Key Terms:**

| Term | Meaning | Good or Bad |
|------|---------|-------------|
| SCAN TABLE | Full table scan (read every row) | ❌ Bad if table is large |
| SEARCH TABLE USING INDEX | Uses index to find rows | ✅ Good |
| EXECUTE FILTER | Applies WHERE clause | Depends on selectivity |
| USE TEMP B-TREE | Creates temporary sorting/grouping structure | ⚠️ Acceptable but slower |
| EXECUTE SCALAR FUNCTION | Calls function on every row (e.g., strftime) | ⚠️ Expensive if done N times |

### Example: Index Usage

**Query WITHOUT index:**
```sql
SELECT * FROM transactions WHERE category_id = 'abc123';
```
Plan:
```
SCAN TABLE transactions
EXECUTE FILTER (category_id = 'abc123')  ← scans EVERY row, filters after
```

**Query WITH index:**
```sql
CREATE INDEX idx_category_id ON transactions(category_id);
SELECT * FROM transactions WHERE category_id = 'abc123';
```
Plan:
```
SEARCH TABLE transactions USING INDEX idx_category_id (category_id = ?)  ← jumps directly to rows
```

**Difference:** Index allows SQLite to jump directly to matching rows instead of scanning the entire table.

---

## Part 2: Common Query Performance Antipatterns

### 1. Full Table Scan on Large Tables ❌

**Problem:**
```sql
SELECT * FROM transactions WHERE category_id = '123';
```
Without index on category_id, SQLite scans all 10,000 transactions to find ~100 matching rows.

**Cost:** O(N) where N = table size

**Solution:** Add index
```sql
CREATE INDEX idx_transactions_category_id ON transactions(category_id);
```

**New Cost:** O(log N) — much faster!

### 2. Sorting Without Index ⚠️

**Problem:**
```sql
SELECT * FROM transactions ORDER BY date DESC LIMIT 25;
```
SQLite scans all transactions, creates temp B-tree to sort, then returns first 25.

**Cost:** O(N log N) for sort, even though we only need 25 rows

**Solution:** Add index
```sql
CREATE INDEX idx_transactions_date ON transactions(date DESC);
```

**New Cost:** O(log N) for index lookup, O(1) to fetch first 25 rows

### 3. Function Calls on Every Row ⚠️

**Problem:**
```sql
SELECT strftime('%Y-%m', date) as month, SUM(amount_cents)
FROM transactions
GROUP BY strftime('%Y-%m', date);
```

SQLite calls `strftime()` on every row (10,000 times!) to group by month.

**Cost:** O(N) function calls

**Solution:** Pre-compute or index-based approach
```sql
-- Add computed column (if schema supports)
ALTER TABLE transactions ADD COLUMN month_bucket TEXT;

-- Or use materialized view
CREATE VIEW monthly_totals AS
SELECT strftime('%Y-%m', date) as month, SUM(amount_cents) as total
FROM transactions
GROUP BY month;
```

### 4. LIMIT/OFFSET on Large Offsets ⚠️

**Problem:**
```sql
SELECT * FROM transactions ORDER BY date DESC LIMIT 25 OFFSET 10000;
```

SQLite still sorts all transactions, then skips 10,000 rows to get the requested 25. Wasteful!

**Cost:** O(N log N) sort + skip overhead

**Solution:** Cursor-based pagination
```sql
-- Store last_date from previous query
SELECT * FROM transactions 
WHERE date < ? 
ORDER BY date DESC 
LIMIT 25;
```

Cost: O(log N) index lookup + O(25) rows — much better!

### 5. GROUP BY Without Index ⚠️

**Problem:**
```sql
SELECT category_id, SUM(amount_cents)
FROM transactions
GROUP BY category_id;
```

Without index on category_id, SQLite scans all rows and groups them using a temp B-tree.

**Cost:** O(N) scan + O(N log N) temp B-tree

**Solution:** Add index on grouped column
```sql
CREATE INDEX idx_transactions_category_id ON transactions(category_id);
```

**New Cost:** O(N) scan + O(N) grouping (faster grouping with index)

---

## Part 3: Performance Profiling in Clinchr FT

### Using the Profiling Module

Clinchr FT includes a query profiling module in `src-tauri/src/profiling.rs` that measures query execution times.

**Enable profiling:**
```bash
# Windows PowerShell
$env:CLINCHRFT_PROFILE_QUERIES="1"
npm run tauri

# Linux/macOS
CLINCHRFT_PROFILE_QUERIES=1 npm run tauri
```

**Output (stderr):**
```
[PROFILE] Starting query: get_transactions
[PROFILE] Query 'get_transactions' completed in 15.42ms, returned 25 rows
[SLOW_QUERY] 'get_transactions_aggregate_by_category' took 125.67ms (threshold: 100ms)
```

### What to Look For

1. **Slow queries** (red flags: >100ms)
   - Chart queries on large datasets
   - Bulk import operations
   - Filtered searches

2. **Queries called frequently** (N+1 detection)
   - Same query repeated in a loop
   - Example: Loading categories for each transaction (instead of batch loading)

3. **Trends** (performance degradation)
   - Chart query: 20ms with 100 tx → 500ms with 5k tx → 5s with 50k tx
   - Suggests missing index

### How to Profile Systematically

```bash
# 1. Start app with profiling
CLINCHRFT_PROFILE_QUERIES=1 npm run tauri

# 2. Interact with features and note timings:
#    - View Dashboard → check chart query times
#    - View Transactions → check paginated query times
#    - Create/Update records → check insert times
#    - Import CSV → check bulk insert time

# 3. Document findings in spreadsheet:
#    Query Name | Dataset Size | Time (ms) | Notes
#    get_transactions | 100 tx | 12ms | ✅ Fast
#    get_agg_by_category | 100 tx | 18ms | ✅ Fast
#    get_agg_by_category | 10k tx | 500ms | ⚠️ Slow, needs index

# 4. Identify optimization candidates (time > 100ms)

# 5. Run EXPLAIN QUERY PLAN to understand why
```

---

## Part 4: Planning Optimizations

### Optimization Priority Matrix

```
Impact (improvement magnitude)
      ^
High  │  ADD INDEXES        │  CACHING (computed values)
      │                     │  SCHEMA CHANGES
      │─────────────────────┼──────────────
Med   │  PAGINATION FIX     │  (none typical)
      │                     │
Low   │  (none typical)     │  (don't optimize)
      └─────────────────────┴──────────────
        Low               High
        Effort (development time)
```

### Quick Wins (High Impact, Low Effort)

**1. Add Missing Indexes** (1-2 hours)
- Highest ROI
- Typically 5-10x improvement
- Example: `CREATE INDEX idx_transactions_date ON transactions(date)`

**2. Fix LIMIT/OFFSET Pagination** (2-3 hours)
- Convert to cursor-based
- Avoid performance cliff at large offsets

### Medium-Effort Optimizations

**3. Query Caching** (2-4 hours)
- Cache rarely-changing data (categories, accounts)
- Cache chart aggregations (5-minute TTL)
- Typically 10-100x improvement for repeated queries

**4. Denormalization** (3-5 hours)
- Add category name directly to transactions table
- Eliminates JOIN for queries
- Trade-off: storage for query speed

### Don't Do (Premature Optimization)

- ❌ Microoptimize parsing or memory allocation before measuring impact
- ❌ Use complex caching strategies without baseline
- ❌ Refactor schema before identifying actual bottleneck queries
- ❌ Optimize for 100k transactions when current usage is 5k

---

## Part 5: Implementation Checklist for Optimizations

### Step 1: Measure Baseline

```markdown
- [ ] Enable profiling
- [ ] Run all features normally
- [ ] Document slow queries (>100ms)
- [ ] Record timings for each query
- [ ] Save results in performance-baseline.md
```

### Step 2: Analyze Query Plans

```sql
EXPLAIN QUERY PLAN
SELECT ... FROM transactions WHERE ...;
```

```markdown
- [ ] Run EXPLAIN QUERY PLAN for each slow query
- [ ] Identify: full scans, missing indexes, expensive functions
- [ ] Rank optimization candidates by potential impact
```

### Step 3: Add Indexes

```sql
-- In db/migrations/0006_add_indexes.sql
CREATE INDEX idx_transactions_date ON transactions(date DESC);
CREATE INDEX idx_transactions_category_id ON transactions(category_id);
CREATE INDEX idx_transactions_account_id ON transactions(account_id);
```

```markdown
- [ ] Create migration file with indexes
- [ ] Apply migration to test database
- [ ] Verify indexes created: SELECT * FROM sqlite_master WHERE type='index';
```

### Step 4: Re-measure

```bash
CLINCHRFT_PROFILE_QUERIES=1 npm run tauri
# Run same features as Step 1
# Compare timings
```

```markdown
- [ ] Re-run profiling with indexes
- [ ] Compare timings: before vs. after
- [ ] Calculate improvement: (before - after) / before × 100%
- [ ] Document results
```

### Step 5: Verify No Regressions

```bash
npm test
cargo test
```

```markdown
- [ ] All tests still pass
- [ ] No new warnings
- [ ] App functionality unchanged
```

---

## Example: Optimizing Chart Queries

### Baseline Measurement

Run profiling, observe:
```
[SLOW_QUERY] 'get_agg_by_category' took 250ms (10k transactions, threshold: 100ms)
```

### Analyze Query Plan

```sql
EXPLAIN QUERY PLAN
SELECT category_id, SUM(amount_cents) as total
FROM transactions
WHERE deleted_at IS NULL
GROUP BY category_id;
```

Output:
```
SCAN TABLE transactions          ← full scan! (bad)
EXECUTE FILTER                   ← filter after scan
USE TEMP B-TREE FOR GROUP BY     ← temp structure (slow)
```

### Root Cause

- No index on category_id
- No index on deleted_at
- SQLite scans ALL 10,000 rows, then groups

### Optimization

Add indexes:
```sql
CREATE INDEX idx_transactions_category_id ON transactions(category_id);
CREATE INDEX idx_transactions_deleted_at ON transactions(deleted_at);
```

### New Query Plan

```
SEARCH TABLE transactions USING INDEX idx_transactions_deleted_at
USE TEMP B-TREE FOR GROUP BY     ← much fewer rows now!
```

### Re-measure

```
[PROFILE] Query 'get_agg_by_category' completed in 25ms (10k transactions)
```

**Result:** 250ms → 25ms = **10x faster!** ✅

---

## Real-World Advice

### When to Optimize

✅ **DO optimize when:**
- Feature is used frequently by users
- Query takes >100ms
- Dataset is growing (and query performance degrades)
- User feedback indicates slowness

❌ **DON'T optimize when:**
- Query is <50ms (user won't notice)
- Feature is rarely used
- No baseline measurement yet (optimization is guessing)
- Optimization requires schema change (breaking change)

### The 80/20 Rule

- **80% of optimization comes from indexes** (easy, high ROI)
- **20% comes from everything else** (caching, pagination fixes, denormalization)

Focus on indexes first!

### When to Use Advanced Techniques

| Technique | When | Trade-off |
|-----------|------|-----------|
| Indexes | Always first | Storage (minimal) |
| Caching | Frequently-queried data | Complexity (cache invalidation) |
| Pagination Fix | Large offsets used | Code change (cursor-based) |
| Denormalization | Joins on hot path | Data consistency (duplicate data) |
| Materialized Views | Complex aggregations | Manual refresh needed |

---

## Quick Reference: Common Index Patterns

```sql
-- Sorted queries
CREATE INDEX idx_transactions_date ON transactions(date DESC);

-- Filtered queries
CREATE INDEX idx_transactions_category_id ON transactions(category_id);

-- Both (composite index)
CREATE INDEX idx_transactions_date_category ON transactions(date DESC, category_id);

-- Soft-delete filtering
CREATE INDEX idx_transactions_deleted_at ON transactions(deleted_at);

-- Unique constraint (prevent duplicates)
CREATE UNIQUE INDEX idx_accounts_name ON accounts(name);
```

---

## Monitoring Going Forward

### After Phase 3 Optimization

1. **Keep profiling enabled in development** (use environment variable)
2. **Review slow query logs** weekly
3. **Measure after code changes** that touch queries
4. **Re-baseline** when dataset grows significantly (10x growth)

### Phase 4+ Roadmap

As Clinchr FT grows:
- Monitor performance trends
- Add caching layer when chart queries become bottleneck
- Consider migration to PostgreSQL if single-user limit reached
- Implement read replicas if sync across devices needed

---

## Key Takeaways

1. **Measure before optimizing** — profiling reveals actual bottlenecks
2. **Use EXPLAIN QUERY PLAN** — understand why a query is slow
3. **Index first** — solves 80% of performance problems
4. **Avoid N+1** — watch for repeated queries in loops
5. **Profile in production-like conditions** — large datasets reveal issues
6. **Don't premature optimize** — focus on measurable impact
7. **Document baselines** — track performance over time

---

## Further Reading

- [SQLite Query Planner](https://www.sqlite.org/queryplanner.html) — how SQLite chooses execution strategies
- [Use The Index, Luke](https://use-the-index-luke.com/) — comprehensive indexing guide
- [EXPLAIN Output Documentation](https://www.sqlite.org/eqp.html) — detailed query plan reference
- [rusqlite Performance](https://github.com/rusqlite/rusqlite/blob/master/README.md) — Rust SQLite driver notes

---

## Exercises for Practice

### Exercise 1: Analyze a Query Plan

```sql
EXPLAIN QUERY PLAN
SELECT * FROM accounts WHERE name = 'My Account';
```

**Q:** Is this query optimal?  
**A:** No — full table scan without index on `name`. Add:
```sql
CREATE INDEX idx_accounts_name ON accounts(name);
```

### Exercise 2: Spot the Performance Bug

```typescript
// Load transactions and their categories
const transactions = await getTransactions();
for (const tx of transactions) {
  const category = await getCategory(tx.categoryId);  // ← BUG!
  process.results.push({ ...tx, category });
}
```

**Q:** What's wrong?  
**A:** N+1 query problem! For 1000 transactions, this makes 1000 queries instead of 1. 

**Fix:** Load all categories once
```typescript
const categories = await getCategories();
const categoryMap = new Map(categories.map(c => [c.id, c]));
const transactions = await getTransactions();
for (const tx of transactions) {
  const category = categoryMap.get(tx.categoryId);  // ← O(1) lookup
  process.results.push({ ...tx, category });
}
```

### Exercise 3: Index or Cache?

**Scenario:** User views Dashboard frequently (5 times/day). Chart query takes 50ms.

**Q:** Should you add index or caching?  
**A:** Cache first! (50ms is acceptable, but 50ms × 5 queries = 250ms daily). Caching 5-minute results eliminates repeated queries.

---

**Learning Complete!** You now understand query performance profiling, can read query plans, and know when/how to optimize.
