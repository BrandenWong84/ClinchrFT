import React, { useEffect, useState } from 'react'
import type { Transaction, SubCategory } from '../types/index'
import type { Category } from '../types/index'
import { dollarsToCents, centsToDollars } from '../lib/money'
import { getCategories, listSubcategories } from '../services/tauri-api'
import { useAsyncError } from '../hooks/useAsyncError'

type Props = {
  initial?: Partial<Transaction>
  onCancel?: () => void
  onSave: (data: Omit<Transaction, 'id'>) => void
  selectedAccountId?: string
  categories?: Category[]
  subcategories?: SubCategory[]
}

export default function TransactionForm({ initial = {}, onCancel, onSave, selectedAccountId, categories: propCategories, subcategories: propSubcategories }: Props) {
  const [categoryId, setCategoryId] = useState(initial.categoryId || '')
  const [subCategoryId, setSubCategoryId] = useState(initial.subCategoryId || '')
  const [categories, setCategories] = useState<Category[]>(propCategories ?? [])
  const [subcategories, setSubcategories] = useState<SubCategory[]>(propSubcategories ?? [])
  const [amount, setAmount] = useState(initial.amountCents !== undefined ? centsToDollars(initial.amountCents) : '')
  const [memo, setMemo] = useState(initial.memo || '')
  const [date, setDate] = useState(initial.date || '')
  const { error, handleError, clearError } = useAsyncError()

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    clearError()
    let amountCents: number
    try {
      amountCents = dollarsToCents(amount)
    } catch (err) {
      handleError(err)
      return
    }
    // accountId is provided by parent via selectedAccountId; fall back to initial.accountId if parent didn't pass one
    const resolvedAccountId = typeof selectedAccountId !== 'undefined' ? selectedAccountId : (initial.accountId ?? '')
    const payload = {
      accountId: resolvedAccountId === '' ? undefined : resolvedAccountId,
      categoryId: categoryId === '' ? undefined : categoryId,
      subCategoryId: subCategoryId === '' ? undefined : subCategoryId,
      amountCents,
      memo: memo || undefined,
      date,
    }
    onSave(payload)
  }

  useEffect(() => {
    let mounted = true
    // prefer categories passed via props from parent; otherwise fetch
    if (propCategories && Array.isArray(propCategories)) {
      setCategories(propCategories)
    } else {
      getCategories().then(cats => {
        if (mounted) setCategories(cats)
      }).catch(() => {})
    }
    // prefer subcategories passed via props from parent; otherwise fetch
    if (propSubcategories && Array.isArray(propSubcategories)) {
      setSubcategories(propSubcategories)
    } else {
      listSubcategories().then(subs => {
        if (mounted) setSubcategories(subs)
      }).catch(() => {})
    }
    return () => { mounted = false }
  }, [propCategories, propSubcategories])

  // When the selected category changes, auto-select the first matching subcategory (if any)
  useEffect(() => {
    if (!categoryId) {
      setSubCategoryId('')
      return
    }
    const match = subcategories.find(s => s.categoryId === categoryId)
    if (match) {
      setSubCategoryId(match.id)
    } else {
      setSubCategoryId('')
    }
  }, [categoryId, subcategories])

  return (
    <form onSubmit={submit} className="form-grid">
      {/* Account selection is provided by the Transactions page; no free-text account input allowed. */}
      <label>Category
        <select value={categoryId} onChange={e => setCategoryId(e.target.value)}>
          <option value="">No category</option>
          {categories.map(c => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      <label>Sub-cat
        <select value={subCategoryId} onChange={e => setSubCategoryId(e.target.value)}>
          <option value="">No sub-category</option>
          {subcategories
            .filter(s => !categoryId || s.categoryId === categoryId)
            .map(s => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
        </select>
      </label>
      <label>Amount
        <input value={amount} onChange={e => setAmount(e.target.value)} placeholder="123.45" required />
      </label>
      {error ? <div className="error">{error}</div> : null}
      <label>Date
        <input type="date" value={date} onChange={e => setDate(e.target.value)} required />
      </label>
      <label>Memo
        <input value={memo} onChange={e => setMemo(e.target.value)} />
      </label>
      <div>
        <button className="btn" type="submit">Save</button>
        {onCancel && <button className="btn ml-8" type="button" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  )
}
