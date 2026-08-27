import React from 'react'
import type { Account, Category, SubCategory } from '../types'
import CategoryMultiSelect from './CategoryMultiSelect'

type Props = {
  startDate?: string | undefined
  endDate?: string | undefined
  onStartDateChange: (d?: string) => void
  onEndDateChange: (d?: string) => void
  accounts: {id:string,name:string}[]
  categories: Category[]
  subcategories: SubCategory[]
  accountId?: string
  categoryIds?: string[]
  subCategoryIds?: string[]
  onAccountChange: (id?: string) => void
  onCategoryFilterChange: (v: { categoryIds: string[]; subCategoryIds: string[] }) => void
  onApply: () => void
  onClear: () => void
}

export default function TransactionFilters({ startDate, endDate, onStartDateChange, onEndDateChange, accounts, categories, subcategories, accountId, categoryIds, subCategoryIds, onAccountChange, onCategoryFilterChange, onApply, onClear }: Props) {
  return (
    <div className="row filters-row">
      <div className="filters-left">
        <label>
          Start:{' '}
          <input type="date" value={startDate ?? ''} onChange={e => onStartDateChange(e.target.value || undefined)} />
        </label>
        <label>
          End:{' '}
          <input type="date" value={endDate ?? ''} onChange={e => onEndDateChange(e.target.value || undefined)} />
        </label>
        <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
          <button className="btn" onClick={onApply}>Apply filters</button>
          <button className="btn ml-8" onClick={onClear}>Clear</button>
        </div>
      </div>
      <label style={{ display: 'block', flex: 1 }}>
        Category:
        <CategoryMultiSelect categories={categories} subcategories={subcategories} value={{ categoryIds: categoryIds ?? [], subCategoryIds: subCategoryIds ?? [] }} onChange={onCategoryFilterChange} />
      </label>
    </div>
  )
}
