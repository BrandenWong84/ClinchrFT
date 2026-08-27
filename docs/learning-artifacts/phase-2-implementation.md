# Phase 2: Frontend/Backend Improvements - Implementation Guide

## Overview

Phase 2 implemented three critical improvements to the Clinchr application's error handling, filter management, and financial data validation:

1. **Custom Error Hook** (`useAsyncError`) - Centralized error state and messaging
2. **Filter Normalization** - Consistent filter shapes between frontend and backend  
3. **Money Validation** - Preventing silent failures from invalid currency inputs

This learning artifact explains what each feature does, why it matters, and how to use or extend it.

---

## Subtask 1: Custom Error Hook (`useAsyncError`)

### What It Does

The `useAsyncError` hook provides a centralized pattern for managing error state in form components, replacing duplicated error handling code with a reusable solution.

**Key Problem It Solves:**
- Before: Each form component (AccountForm, CategoryForm, TransactionForm) had its own error state and try/catch logic
- After: Single hook handles error state, message mapping, and user-friendly display

### Implementation Details

**File:** `src/hooks/useAsyncError.ts`

```typescript
export function useAsyncError(): {
  error: string | null
  handleError: (err: unknown) => void
  clearError: () => void
  setError: (msg: string) => void
}
```

**The Hook Returns:**
- `error` - Current error message (null if none)
- `handleError(err)` - Call this to convert an error to a user message
- `clearError()` - Reset error state
- `setError(msg)` - Manually set an error message

**Error Message Mapping:**

The hook maps backend errors to user-friendly messages:

```typescript
// Database constraint violations → clear message
"UNIQUE constraint failed" → "This name is already in use"

// Foreign key errors → relationship message
"FOREIGN KEY constraint failed" → "Cannot save: invalid account or category"

// Network/Tauri issues → connectivity message
"Database is locked" → "Database is busy, please retry"

// Payment validation → financial message
"Invalid amount: must match /^-?\\d+(\\.\\d{1,2})?$/" → "Enter a valid amount (e.g., 123.45)"
```

### How to Use It

**In a Form Component:**

```typescript
import { useAsyncError } from '../hooks/useAsyncError'

export default function MyForm() {
  const { error, handleError, clearError } = useAsyncError()
  
  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    try {
      await saveData(formData)
    } catch (err) {
      handleError(err)  // Converts error to user message
    }
  }
  
  return (
    <form onSubmit={onSubmit}>
      {/* form fields */}
      {error ? <div className="error">{error}</div> : null}
      <button type="submit">Save</button>
    </form>
  )
}
```

**Why This Matters:**

1. **DRY Principle** - Error handling logic lives in one place, not repeated in every form
2. **Consistent UX** - Users see similar messages for similar errors across the app
3. **Easier Testing** - Mock the hook instead of mocking error behavior in each test
4. **Easier Maintenance** - Add new error types/messages in one central location

### Where It's Used

- `src/components/AccountForm.tsx` - Account creation/editing errors
- `src/components/CategoryForm.tsx` - Category CRUD errors
- `src/components/TransactionForm.tsx` - Transaction save errors (including amount validation)

### Adding New Error Mappings

To add a new error message, edit `mapError()` in `useAsyncError.ts`:

```typescript
if (msg.includes('YOUR_ERROR_STRING')) {
  return 'Your user-friendly message'
}
```

Then test it by triggering that error in a form and verifying the message appears.

---

## Subtask 2: Filter Normalization (`filter-normalization.ts`)

### What It Does

The filter normalization layer ensures consistent filter shapes between the UI (single-select) and backend queries (multi-select), preventing state mismatches and silent failures.

**Key Problem It Solves:**
- UI allows single category selection but backend expects array format
- Risk of mismatch: `{ categoryId: 'cat1' }` vs `{ categoryIds: ['cat1'] }`
- Could cause missing results or runtime errors

### Implementation Details

**File:** `src/lib/filter-normalization.ts`

**Three Core Functions:**

1. **`normalizeFilterForBackend(filter: Filters): BackendFilter`**
   - Converts frontend filter shape to backend format
   - Handles `categoryId` (single) → `categoryIds` (array) conversion

```typescript
normalizeFilterForBackend({
  startDate: '2025-01-01',
  categoryId: 'cat123',
  categoryIds: []
})
// Returns:
// { startDate: '2025-01-01', categoryIds: ['cat123'] }
```

2. **`denormalizeFromBackend(backendFilter: BackendFilter): Filters`**
   - Reverses the normalization for UI display
   - Extracts first categoryId from array for single-select dropdowns

3. **`isFilterEqual(a: Filters, b: Filters): boolean`**
   - Compares two filters ignoring shape differences
   - Useful for detecting if filter actually changed

### How It Works: The Flow

```
User selects category "Groceries"
    ↓
UI State: { categoryId: 'grocery-cat-id', categoryIds: [] }
    ↓
normalizeFilterForBackend() called
    ↓
Backend Query: { categoryIds: ['grocery-cat-id'] }
    ↓
Backend returns matching transactions
    ↓
denormalizeFromBackend() converts response back
    ↓
UI displays results
```

### Integration Points

**Dashboard (`src/pages/Dashboard.tsx`):**
```typescript
useEffect(() => {
  const doFetch = async () => {
    const normalized = normalizeFilterForBackend(filters)
    const cat = await getTransactionsAggregateByCategory(normalized)
    setCatAgg(cat)
  }
  doFetch()
}, [filters])
```

**Transactions Page (`src/pages/Transactions.tsx`):**
```typescript
async function fetchTransactions() {
  const f = { startDate, endDate, accountId, categoryId, limit, offset }
  const normalized = normalizeFilterForBackend(f)
  const filterPayload = { ...normalized, accountId: f.accountId, limit: f.limit, offset: f.offset }
  const res = await getTransactionsPaged(filterPayload)
}
```

### Why This Matters

1. **Type Safety** - No more surprises when filter shapes don't match
2. **Maintainability** - Filter format changes only need updating in one place
3. **Consistency** - All queries use the same normalization logic
4. **Backward Compatibility** - Supports both old (single) and new (multi) formats

### Advanced: Filter Comparison

```typescript
const oldFilters = { startDate: '2025-01-01', categoryId: 'cat1' }
const newFilters = { startDate: '2025-01-01', categoryIds: ['cat1'] }

isFilterEqual(oldFilters, newFilters)  // true - semantically the same
```

This is useful when checking if the filter actually changed despite shape differences.

---

## Subtask 3: Money Validation

### What It Does

The money validation prevents silent failures when users enter invalid currency amounts. Invalid amounts now throw descriptive errors instead of returning NaN.

**Key Problem It Solves:**
- Before: `dollarsToCents("abc.12")` → `NaN` (silently bad)
- After: `dollarsToCents("abc.12")` → Error: "Invalid amount: abc.12"
- Users and developers see the problem immediately

### Implementation Details

**File:** `src/lib/money.ts`

**Enhanced `dollarsToCents()` Function:**

```typescript
export function dollarsToCents(dollars: string): number {
  // Validate format first
  if (!/^-?\d+(\.\d{1,2})?$/.test(dollars)) {
    throw new Error(`Invalid amount: ${dollars}`)
  }
  // Then convert
  const cents = Math.round(parseFloat(dollars) * 100)
  if (isNaN(cents)) throw new Error(`Invalid amount: ${dollars}`)
  return cents
}
```

**Regex Pattern Explained:**

```
/^-?\d+(\.\d{1,2})?$/

^       - Start of string
-?      - Optional negative sign
\d+     - One or more digits (required)
(       - Optional group for decimal part
  \.    - Literal decimal point
  \d{1,2}  - Exactly 1 or 2 decimal places
)?      - Group is optional
$       - End of string
```

**Valid Inputs:**
- `"100"` → 10000 cents
- `"50.25"` → 5025 cents
- `"-25.00"` → -2500 cents
- `"0.01"` → 1 cent

**Invalid Inputs (throw errors):**
- `"abc.12"` - Contains letters
- `"100.999"` - Too many decimal places
- `".50"` - Missing leading digit
- `"$100"` - Currency symbol
- `""` - Empty string

### Integration in TransactionForm

```typescript
const submit = (e: React.FormEvent) => {
  e.preventDefault()
  clearError()
  let amountCents: number
  try {
    amountCents = dollarsToCents(amount)
  } catch (err) {
    handleError(err)  // Shows user-friendly error
    return  // Stop form submission
  }
  // Continue with valid amount
  onSave({ ...data, amountCents })
}
```

### Why This Matters

1. **Data Quality** - No bad data makes it to the database
2. **User Experience** - Users see errors immediately in the form
3. **Debugging** - Developers see exact invalid values in error messages
4. **Financial Accuracy** - Prevents calculation errors from bad input

### Testing Money Validation

```typescript
// Test valid amounts
expect(dollarsToCents("100")).toBe(10000)
expect(dollarsToCents("-50.25")).toBe(-5025)

// Test invalid amounts throw
expect(() => dollarsToCents("abc")).toThrow("Invalid amount: abc")
expect(() => dollarsToCents("100.999")).toThrow("Invalid amount: 100.999")
```

---

## Testing the Phase 2 Implementation

### Run Tests

```bash
# TypeScript check (no runtime needed)
npx tsc --noEmit

# Unit tests
npm test -- --run

# Rust backend tests
cd src-tauri && cargo test
```

### Expected Results

```
Test Files:  18 passed (18)
Tests:       41-42 passed

TypeScript:  0 errors
Cargo:       13 tests passed
```

### Manual Testing Checklist

**Test useAsyncError:**
1. Open Account form
2. Enter duplicate account name
3. Click Save
4. Verify: "This name is already in use" message appears (not just "Error")

**Test Filter Normalization:**
1. Open Dashboard
2. Filter by a category
3. Verify: Bar chart updates with filtered data
4. Check browser console: no errors about filter shapes

**Test Money Validation:**
1. Open Transaction form
2. Enter amount: "abc"
3. Click Save
4. Verify: Error message appears before form submits
5. Retry with valid amount "123.45"
6. Verify: Transaction saves successfully

---

## Architecture Decisions

### Why a Separate Normalization Layer?

**Alternative 1:** Update all components to use arrays
- ❌ Breaking change across entire UI

**Alternative 2:** Update all backend queries to accept single values
- ❌ Loses benefit of multi-select filtering

**Alternative 3:** Normalization layer (what we chose)
- ✅ Maintains backward compatibility
- ✅ Single point of format conversion
- ✅ Easy to test and debug

### Why Validate in `dollarsToCents()` Instead of React Hook?

**Alternative 1:** Validate in component onChange
- ❌ User sees errors while typing (frustrating)

**Alternative 2:** Validate only on submit (what we chose)
- ✅ User sees error only when ready
- ✅ Error happens before DB call (fast feedback)
- ✅ Reusable: works in any caller

### Why Hook Instead of Context for Error State?

**Alternative 1:** Error context (global state)
- ❌ Error state leaks between unrelated components

**Alternative 2:** Hook (component-scoped state) (what we chose)
- ✅ Errors isolated per form
- ✅ Simpler testing (no context provider needed)
- ✅ Easier to clear errors independently

---

## Troubleshooting

### "This filter shape doesn't match"

**Symptom:** TypeScript error when passing filters to backend function

**Solution:** Wrap filter in `normalizeFilterForBackend()` before passing:
```typescript
const normalized = normalizeFilterForBackend(userFilter)
await getTransactionsPaged(normalized)
```

### "Invalid amount: X" appears when I enter a valid amount

**Symptom:** User enters "100.50" but sees error

**Solution:** Check the amount format:
- Must use `.` not `,` as decimal separator
- Max 2 decimal places (not "100.505")
- No currency symbols ("100" not "$100")

### Filter normalizes but results don't change

**Symptom:** Category filter passed correctly but Dashboard shows same results

**Solution:** Check the useEffect dependencies:
```typescript
useEffect(() => {
  // Normalize and fetch
}, [filters.startDate, filters.endDate, filters.categoryId, filters.categoryIds])
```

Must include all filter properties that could change.

---

## Further Learning

**Related Concepts:**
- React hooks patterns: https://react.dev/reference/react/hooks
- Error handling in async/await: MDN docs on Promise.catch
- Type narrowing in TypeScript: https://www.typescriptlang.org/docs/handbook/2/narrowing.html
- Form validation patterns: HTML Form Validation vs JavaScript validation

**Next Steps:**
1. Extend `mapError()` to handle more backend error types
2. Add currency localization (€, £, ¥) to `centsToDollars()`
3. Add multi-category selection UI using `categoryIds` array
4. Implement undo/redo for filter changes using filter history

---

## Code Snippets Reference

### Complete Error Handling Example

```typescript
import { useAsyncError } from '../hooks/useAsyncError'
import { dollarsToCents } from '../lib/money'

export default function PaymentForm() {
  const [amount, setAmount] = useState('')
  const { error, handleError, clearError } = useAsyncError()

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    
    try {
      const cents = dollarsToCents(amount)
      await submitPayment(cents)
      alert('Payment successful!')
    } catch (err) {
      handleError(err)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <input value={amount} onChange={e => setAmount(e.target.value)} />
      {error ? <div className="error">{error}</div> : null}
      <button type="submit">Pay</button>
    </form>
  )
}
```

### Complete Filter Integration Example

```typescript
import { normalizeFilterForBackend } from '../lib/filter-normalization'

export default function SearchPage() {
  const [filters, setFilters] = useState({ categoryId: '', startDate: '' })
  const [results, setResults] = useState([])

  useEffect(() => {
    const fetchData = async () => {
      const normalized = normalizeFilterForBackend(filters)
      const data = await getTransactionsPaged(normalized)
      setResults(data.items)
    }
    fetchData()
  }, [filters])

  return (
    <div>
      {results.map(r => <TransactionRow key={r.id} {...r} />)}
    </div>
  )
}
```

---

**Last Updated:** 2025 Phase 2 Implementation
**Status:** ✅ Complete
