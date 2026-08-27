import React, { useEffect, useState } from 'react'
import TransactionFilters from './TransactionFilters'
import { useFilters } from '../lib/filters'
import { getCategories, listSubcategories } from '../services/tauri-api'

export default function VisualizationToolbar({ onToggleChart, onBucketChange }: { onToggleChart: (mode: 'pie'|'stacked') => void, onBucketChange: (b: string) => void }) {
  const { filters, setStartDate, setEndDate, setCategoryId, setCategoryIds, setSubCategoryIds } = useFilters()
  const [categories, setCategories] = useState<{id:string,name:string}[]>([])
  const [subcategories, setSubcategories] = useState<{id:string,categoryId:string,name:string}[]>([])

  useEffect(() => {
    getCategories().then(c => setCategories(c.map((x:any)=>({ id: x.id, name: x.name }))));
    // listSubcategories may be undefined in some test mocks; guard it
    if (typeof listSubcategories === 'function') {
      try { listSubcategories().then(s => setSubcategories(s.map((x:any)=>({ id: x.id, categoryId: x.categoryId, name: x.name })))).catch(()=>setSubcategories([])) } catch (e) { setSubcategories([]) }
    } else {
      setSubcategories([])
    }
  }, [])

  return (
    <div className="mb-12">
      <TransactionFilters
        startDate={filters.startDate}
        endDate={filters.endDate}
        onStartDateChange={d => setStartDate(d)}
        onEndDateChange={d => setEndDate(d)}
        accounts={[]}
        categories={categories}
        subcategories={subcategories}
          onAccountChange={() => {}}
          accountId={undefined}
          categoryIds={filters.categoryIds ?? (filters.categoryId ? [filters.categoryId] : [])}
          subCategoryIds={filters.subCategoryIds ?? []}
          onCategoryFilterChange={(v) => {
            // update global filters with arrays so dashboard and other pages can read full selection
            setCategoryIds(v.categoryIds.length > 0 ? v.categoryIds : undefined)
            setSubCategoryIds(v.subCategoryIds.length > 0 ? v.subCategoryIds : undefined)
            if (v.categoryIds.length === 1) setCategoryId(v.categoryIds[0]); else setCategoryId(undefined)
          }}
        onApply={() => { /* already updating live */ }}
        onClear={() => { setStartDate(undefined); setEndDate(undefined); setCategoryId(undefined); setCategoryIds(undefined); setSubCategoryIds(undefined) }}
      />
      <div className="row mt-8">
        <label>Chart: </label>
        <button className="btn" onClick={() => onToggleChart('pie')}>Pie</button>
        <button className="btn" onClick={() => onToggleChart('stacked')}>Stacked</button>
        <label className="ml-8">Bucket:</label>
        <select onChange={e => onBucketChange(e.target.value)} defaultValue="month">
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="year">Year</option>
        </select>
      </div>
    </div>
  )
}
