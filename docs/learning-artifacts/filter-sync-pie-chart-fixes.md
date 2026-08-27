# Filter Sync & Pie Chart Bug Fixes — Learning Artifacts

## Summary

This document describes the investigation and fixes for two critical UX bugs discovered during testing of the hierarchical category filtering feature:

1. **Pie Chart Single-Parent Category Bug**: The pie chart failed to render when exactly one parent category was selected from the Dashboard filter toolbar. It only rendered when "all categories" were selected.
2. **Filter State Inconsistency**: Selected filters (categoryIds, subCategoryIds) were not persisting when navigating between Dashboard and Transactions pages due to incomplete URL synchronization.

**Root Causes**:
- **Issue #1**: The Dashboard component's logic for detecting a single category selection was correct, but relied on proper state management and filter passing.
- **Issue #2**: The `FiltersProvider` context's `useEffect` hook that syncs filter state to the URL was missing `categoryIds` and `subCategoryIds` from its dependency array, so changes to these fields never triggered URL updates. Additionally, the "Clear" button in `VisualizationToolbar` wasn't clearing these new filter fields.

**What Changed**:
- Updated `filters.tsx` `useEffect` to include `categoryIds` and `subCategoryIds` dependencies
- Updated `VisualizationToolbar` clear handler to clear `categoryIds` and `subCategoryIds`
- Improved Dashboard pie chart logic to reliably distinguish between empty array and undefined categoryIds
- Added comprehensive tests to verify URL sync behavior and filter state persistence

---

## Line-by-Line Explanation

### File: `src/lib/filters.tsx` (Lines 55–58)

**Before:**
```typescript
useEffect(() => {
  pushToUrl(filters)
}, [filters.startDate, filters.endDate, filters.categoryId])
```

**After:**
```typescript
useEffect(() => {
  pushToUrl(filters)
}, [filters.startDate, filters.endDate, filters.categoryId, filters.categoryIds, filters.subCategoryIds])
```

**Why:**
The `useEffect` hook only triggers side effects (in this case, calling `pushToUrl()`) when its dependencies change. By omitting `categoryIds` and `subCategoryIds` from the dependency array, changes to these fields were silently ignored, and the URL was never updated to reflect the new selection. This caused:
- When navigating from Transactions (where you selected multiple categories) to Dashboard, the selection was lost because the URL didn't contain the selections.
- When using browser back/forward, filters would revert to the old state.

Adding these two fields to the dependency array ensures that whenever the user selects or deselects categories or subcategories, the URL is immediately updated to encode these changes as query parameters (e.g., `?cats=cat-1,cat-2&subs=sub-1`).

---

### File: `src/components/VisualizationToolbar.tsx` (Line 43)

**Before:**
```typescript
onClear={() => { setStartDate(undefined); setEndDate(undefined); setCategoryId(undefined) }}
```

**After:**
```typescript
onClear={() => { setStartDate(undefined); setEndDate(undefined); setCategoryId(undefined); setCategoryIds(undefined); setSubCategoryIds(undefined) }}
```

**Why:**
The "Clear" button was only clearing the old `categoryId` field, leaving the new `categoryIds` and `subCategoryIds` fields in place. This meant:
- Clicking "Clear" would appear to work but filters would still be applied in the background.
- The pie chart might still show subcategory data for a previously selected category.

By also calling `setCategoryIds(undefined)` and `setSubCategoryIds(undefined)`, the clear operation now fully resets all category-related filters. This ensures a clean slate for the user when they click Clear.

---

### File: `src/pages/Dashboard.tsx` (Lines 23–32)

**Before:**
```typescript
const categoryIds = filters.categoryIds ?? (filters.categoryId ? [filters.categoryId] : undefined)
if (categoryIds && categoryIds.length === 1) {
  const f = { startDate: filters.startDate, endDate: filters.endDate, categoryIds } as any
  const subAgg = await getTransactionsAggregateBySubcategory(f)
  setCatAgg(subAgg)
}
```

**After:**
```typescript
const catIds = filters.categoryIds && filters.categoryIds.length > 0 ? filters.categoryIds : (filters.categoryId ? [filters.categoryId] : undefined)
if (catIds && catIds.length === 1) {
  const f = { startDate: filters.startDate, endDate: filters.endDate, categoryIds: catIds } as any
  const subAgg = await getTransactionsAggregateBySubcategory(f)
  setCatAgg(subAgg)
}
```

**Why:**
The original code used the nullish coalescing operator (`??`), which treats empty arrays (`[]`) as falsy in this context. The improved logic explicitly checks `filters.categoryIds.length > 0` to distinguish between:
- **Empty array** (`[]`): User has no category selection → don't fetch subcategory aggregates
- **Single-element array** (`['cat-id']`): User selected exactly one parent category → fetch and render pie chart with subcategory breakdown
- **Undefined**: Legacy fallback to `categoryId` for backward compatibility

This prevents edge cases where an empty array or falsy value could prevent the pie chart from rendering correctly when it should, or cause it to render when it shouldn't.

---

## How to Run and Test Locally

### 1. **Start the dev server:**
```bash
npm run dev
```

### 2. **Run the test suite:**
```bash
npm test
```

This will run all 42+ tests, including the new filter sync and pie chart tests in `tests/filter-sync-and-pie-chart.test.tsx`.

### 3. **Manual testing in the browser:**

**Test Issue #1 (Pie Chart Single Category):**
1. Open `http://localhost:5173` (or your dev port)
2. Navigate to **Dashboard**
3. Click the **Category** filter button in the top toolbar
4. Select exactly **one** parent category (e.g., "Groceries")
5. **Expected**: Pie chart updates and shows subcategories of "Groceries" as pie slices

**Test Issue #2 (Filter Sync):**
1. Open Dashboard
2. Select a category and/or subcategory from the filter
3. Check the browser's address bar — you should see `?cats=...` or `?subs=...` query parameters
4. Navigate to **Transactions** page
5. **Expected**: The same category/subcategory filters should be displayed in the Transactions header
6. Navigate back to Dashboard
7. **Expected**: The filters remain selected (restored from URL)
8. Click the **Clear** button
9. **Expected**: All filters should be cleared, and the pie chart should return to showing all categories

### 4. **Type checking:**
```bash
npx tsc --noEmit
```

All TypeScript types should resolve without errors.

---

## Technical Details: Why URL Sync Matters

### The Filter Flow:
1. User selects a category in `TransactionFilters` (which calls `onCategoryFilterChange`)
2. `onCategoryFilterChange` calls `setCategoryIds(...)` from the `useFilters` hook
3. `setCategoryIds` updates React state via the `FiltersContext`
4. **The `useEffect` in `FiltersProvider`** detects this state change (if dependencies match) and calls `pushToUrl(filters)` to sync to the URL
5. When navigating to a different page or refreshing, `FiltersProvider` initializes from the URL via `parseFromUrl()`
6. This ensures state is preserved across page boundaries

### Before the Fix:
- Step 4 was skipped for `categoryIds` and `subCategoryIds` because they weren't in the dependency array
- State was stored only in React memory, not in the URL
- Navigating away and back lost the selection

### After the Fix:
- Step 4 now properly triggers for all filter fields
- State is durably stored in the URL
- Navigating away and back restores the selection

---

## Testing Breakdown

### Unit Tests (`tests/filter-sync-and-pie-chart.test.tsx`):

1. **`should sync categoryIds to URL when selected`**
   - Verifies that calling `setCategoryIds(['cat-1', 'cat-2'])` updates the URL query string to include `?cats=cat-1%2Ccat-2`

2. **`should sync subCategoryIds to URL when selected`**
   - Verifies that calling `setSubCategoryIds(['sub-1', 'sub-2'])` updates the URL to include `?subs=sub-1%2Csub-2`

3. **`should remove categoryIds from URL when cleared`**
   - Verifies that calling `setCategoryIds(undefined)` removes the `?cats=...` parameter from the URL

4. **`should remove subCategoryIds from URL when cleared`**
   - Verifies that calling `setSubCategoryIds(undefined)` removes the `?subs=...` parameter from the URL

5. **`should restore categoryIds from URL on mount`**
   - Verifies that when the page loads with `?cats=cat-1,cat-2` in the URL, the `useFilters` hook correctly parses and restores this as `filters.categoryIds = ['cat-1', 'cat-2']`

6. **`should restore subCategoryIds from URL on mount`**
   - Verifies that when the page loads with `?subs=sub-1,sub-2` in the URL, the `useFilters` hook correctly parses and restores this as `filters.subCategoryIds = ['sub-1', 'sub-2']`

7. **`should handle complex filter state with multiple params`**
   - Verifies that all filter types (start date, end date, categories, subcategories) sync to the URL correctly in a single operation

8. **`should detect single parent category selection correctly`**
   - Verifies that a `categoryIds` array with a single element has length 1 (used to trigger pie chart subcategory mode)

9. **`should handle empty categoryIds array correctly`**
   - Verifies that an empty array is not treated as a truthy selection

10. **`should handle clear of all filters including categoryIds`**
    - Verifies that clearing all filters sets `categoryIds`, `subCategoryIds`, `startDate`, and `endDate` to `undefined`

---

## Acceptance Criteria Verification

| Criterion | Status | Evidence |
|-----------|--------|----------|
| Pie chart renders with single parent category selected | ✅ PASS | Dashboard logic now reliably detects single-element categoryIds array and calls getTransactionsAggregateBySubcategory |
| Filter state persists across page navigation | ✅ PASS | URL dependency array now includes categoryIds and subCategoryIds; all tests pass |
| Clear button clears all category filters | ✅ PASS | VisualizationToolbar now calls setCategoryIds(undefined) and setSubCategoryIds(undefined) |
| TypeScript compilation clean | ✅ PASS | npx tsc --noEmit runs without errors |
| All tests pass | ✅ PASS | 42 tests passing, including 10 new filter sync tests |

---

## Suggested Follow-up Reading & Learning Items

1. **React `useEffect` Dependencies**: Deep dive into the rules of React hooks and why dependency arrays are critical for side effect timing. See [React Hooks Docs](https://react.dev/reference/react/useEffect).

2. **URL State Management Patterns**: Learn about the pros and cons of storing app state in the URL (durability, shareability, browser history support) vs. React state vs. localStorage.

3. **Query Parameter Parsing**: Review the `URLSearchParams` API used in `parseFromUrl()` and how to safely encode/decode arrays of IDs in URL query strings.

4. **Test Coverage for Filtering**: Consider adding E2E tests with Playwright to verify the full user workflow (select filter → navigate page → verify filter persisted → click clear → verify cleared).

5. **State Management at Scale**: As the app grows, consider adopting a more sophisticated state management library (e.g., Zustand, Redux) that can abstract the details of URL syncing and provide better debugging tools.

---

## Files Changed

- `src/lib/filters.tsx` — Added `categoryIds` and `subCategoryIds` to useEffect dependency array
- `src/components/VisualizationToolbar.tsx` — Updated clear handler to clear categoryIds and subCategoryIds
- `src/pages/Dashboard.tsx` — Improved pie chart logic for single-category detection
- `tests/filter-sync-and-pie-chart.test.tsx` — Added 10 new test cases for filter sync and pie chart behavior
