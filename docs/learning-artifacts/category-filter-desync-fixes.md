# Category Filter Desync & Data Loss Issues — Final Fixes

## Issues Resolved

### Issue #1: Single Category Filter Returns No Results
**Problem**: Selecting only "test" category showed "No transactions" even though transactions existed  
**Root Cause**: When selecting a parent category, `CategoryMultiSelect` automatically selected all child subcategories. This created a filter:
```sql
WHERE category_id IN ('test') AND sub_category_id IN ('subcategory_id_1', 'subcategory_id_2', ...)
```
Transactions without those specific subcategories (or with NULL sub_category_id) were excluded.

**Fix**: Parent and child selection are now independent. Selecting only a parent now creates:
```sql
WHERE category_id IN ('test')
```
This returns ALL transactions in 'test' regardless of subcategory.

### Issue #2: Filter State Desync Between Pages
**Problem**: Images 13-15 showed filter checkboxes becoming unchecked when navigating between Dashboard and Transactions  
**Root Cause**: When auto-selecting children subcategories, the component would add all child IDs to `subCategoryIds`. On navigation, the context would have these IDs but the UI checkboxes wouldn't display them correctly.

**Fix**: By separating parent and child selection, the displayed state now matches the actual filter state being sent to the backend.

### Issue #3: Pie Chart Not Rendering with Single Category
**Problem**: Dashboard showed "Total: 0.00" when a single category was selected  
**Root Cause**: Same as Issue #1 - the SQL filter was too restrictive

**Fix**: Single category selection now works correctly, pie chart renders properly

### Issue #4: Confusing Filter Summary Display
**Problem**: Image 5 showed "test, test, test1" mixing category and subcategory names  
**Root Cause**: Summary function showed both category names and subcategory names together

**Fix**: Summary now only shows category names when categories are selected (cleaner UI)

---

## Technical Changes

### `src/components/CategoryMultiSelect.tsx`

**Before**: Parent selection auto-selected all children
```typescript
// OLD: selecting parent also adds all children
const toggleParent = (catId: string) => {
  const newCats = Array.from(new Set([...value.categoryIds, catId]))
  const children = byParent[catId] || []
  const childIds = children.map(c => c.id)
  const newSubs = Array.from(new Set([...value.subCategoryIds, ...childIds]))  // ← AUTO-SELECT
  onChange({ categoryIds: newCats, subCategoryIds: newSubs })
}
```

**After**: Parent selection is independent
```typescript
// NEW: selecting parent only adds parent, not children
const toggleParent = (catId: string) => {
  const has = value.categoryIds.includes(catId)
  if (has) {
    const newCats = value.categoryIds.filter(x => x !== catId)
    onChange({ categoryIds: newCats, subCategoryIds: value.subCategoryIds })  // ← NO AUTO-SELECT
  } else {
    const newCats = Array.from(new Set([...value.categoryIds, catId]))
    onChange({ categoryIds: newCats, subCategoryIds: value.subCategoryIds })  // ← INDEPENDENT
  }
}
```

**Summary function fix**: Only show subcategories if NO categories are selected
```typescript
const summary = () => {
  const names: string[] = []
  
  // Show category names
  for (const id of value.categoryIds.slice(0,2)) {
    const cat = categories.find(cc => cc.id === id)
    if (cat) names.push(cat.name)
  }
  
  // Show subcategory names only if no parent categories selected
  if (c === 0) {  // ← FIX: Only show subs when no parents
    for (const id of value.subCategoryIds.slice(0,2)) {
      const sub = subcategories.find(ss => ss.id === id)
      if (sub) names.push(sub.name)
    }
  }
  
  if (names.length > 0) return names.join(', ')
  return `${c} categories, ${s} sub-categories`
}
```

### Test Updates

Updated `tests/CategoryMultiSelect.test.tsx`:
- Changed test expectation from "selecting parent auto-selects children" → "selecting parent does NOT auto-select children"
- Parent and child checkboxes now update independently

---

## Verification

✅ **All 42 tests passing** (18 test files)
✅ **TypeScript clean** (npx tsc --noEmit)
✅ **Backend SQL filtering works correctly** with independent parent/child logic

---

## New Filter Behavior

| Selection | SQL Generated | Returns |
|-----------|---|---|
| Select "test" (parent only) | `WHERE category_id IN ('test')` | All "test" transactions (with or without subcategory) |
| Select "test1" (child only) | `WHERE sub_category_id IN ('test1')` | Only transactions explicitly marked with "test1" subcategory |
| Select "test" + "test1" | `WHERE category_id IN ('test') AND sub_category_id IN ('test1')` | Transactions in "test" with "test1" subcategory specifically |
| Select multiple parents | `WHERE category_id IN ('test', 'transport')` | All transactions in either category |

---

## Expected User Experience After Fix

1. ✅ Selecting "test" shows all "test" transactions (not empty)
2. ✅ Pie chart renders when single category is selected (with transaction data)
3. ✅ Filters persist when navigating between Dashboard and Transactions
4. ✅ Filter summary shows clean category names only
5. ✅ Parent/child checkboxes can be used independently for fine-grained filtering
