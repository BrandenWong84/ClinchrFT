import React, { useMemo, useState, useEffect } from 'react'
import type { Category, SubCategory } from '../types'

type Value = { categoryIds: string[]; subCategoryIds: string[] }

type Props = {
  categories: Category[]
  subcategories: SubCategory[]
  value: Value
  onChange: (v: Value) => void
}

export default function CategoryMultiSelect({ categories, subcategories, value, onChange }: Props) {
  const [expanded, setExpanded] = useState(true)
  const [expandedChildren, setExpandedChildren] = useState<Record<string, boolean>>({})
  const byParent = useMemo(() => {
    const m: Record<string, SubCategory[]> = {}
    subcategories.forEach(s => {
      if (!m[s.categoryId]) m[s.categoryId] = []
      m[s.categoryId].push(s)
    })
    return m
  }, [subcategories])

  useEffect(() => {
    // ensure external value shape is normalized
  }, [value])

  const toggleParent = (catId: string) => {
    const has = value.categoryIds.includes(catId)
    if (has) {
      // remove parent only (don't touch subcategories)
      const newCats = value.categoryIds.filter(x => x !== catId)
      onChange({ categoryIds: newCats, subCategoryIds: value.subCategoryIds })
    } else {
      // add parent only (don't automatically select children)
      const newCats = Array.from(new Set([...value.categoryIds, catId]))
      onChange({ categoryIds: newCats, subCategoryIds: value.subCategoryIds })
    }
  }

  const toggleChild = (catId: string, subId: string) => {
    const has = value.subCategoryIds.includes(subId)
    if (has) {
      // just remove the subcategory
      const newSubs = value.subCategoryIds.filter(x => x !== subId)
      onChange({ categoryIds: value.categoryIds, subCategoryIds: newSubs })
    } else {
      // just add the subcategory
      const newSubs = Array.from(new Set([...value.subCategoryIds, subId]))
      onChange({ categoryIds: value.categoryIds, subCategoryIds: newSubs })
    }
  }

  const clearAll = () => onChange({ categoryIds: [], subCategoryIds: [] })
  const selectAll = () => {
    const allCats = categories.map(c => c.id)
    const allSubs = subcategories.map(s => s.id)
    onChange({ categoryIds: allCats, subCategoryIds: allSubs })
  }

  const summary = () => {
    const c = value.categoryIds.length
    const s = value.subCategoryIds.length
    if (c === 0 && s === 0) return 'All'
    const names: string[] = []
    
    // Show category names
    for (const id of value.categoryIds.slice(0,2)) {
      const cat = categories.find(cc => cc.id === id)
      if (cat) names.push(cat.name)
    }
    
    // Show subcategory names only if no parent categories selected (pure subcategory filter)
    if (c === 0) {
      for (const id of value.subCategoryIds.slice(0,2)) {
        const sub = subcategories.find(ss => ss.id === id)
        if (sub) names.push(sub.name)
      }
    }
    
    if (names.length > 0) return names.join(', ')
    return `${c} categories, ${s} sub-categories`
  }

  return (
    <div className="category-multiselect">
      <div className="row">
        <button className="btn" onClick={() => setExpanded(e => !e)}>{expanded ? 'Hide' : 'Show'} categories</button>
        <button className="btn ml-8" onClick={selectAll}>Select all visible</button>
        <button className="btn ml-8" onClick={clearAll}>Clear</button>
        <div className="ml-8">{summary()}</div>
      </div>
      {expanded && (
        <div className="category-tree mt-4">
          {categories.map(cat => {
            const children = byParent[cat.id] || []
            const totalChildren = children.length
            const selectedChildren = children.filter(c => value.subCategoryIds.includes(c.id)).length
            const parentSelected = value.categoryIds.includes(cat.id)
            const indeterminate = !parentSelected && selectedChildren > 0 && selectedChildren < totalChildren
            return (
              <div key={cat.id} className="ml-0 mb-2">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {children.length > 0 && (
                      <button
                        type="button"
                        className="btn btn--toggle"
                        aria-expanded={!!expandedChildren[cat.id]}
                        aria-label={`Toggle children for ${cat.name}`}
                        onClick={() => setExpandedChildren(s => ({ ...s, [cat.id]: !s[cat.id] }))}
                      >
                        {expandedChildren[cat.id] ? '▾' : '▸'}
                      </button>
                    )}
                    <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <input
                        type="checkbox"
                        checked={parentSelected}
                        ref={el => { if (el) (el as HTMLInputElement).indeterminate = indeterminate }}
                        onChange={() => toggleParent(cat.id)}
                      />
                      {cat.name}
                    </label>
                  </div>
                  {children.length > 0 && expandedChildren[cat.id] && (
                    <div className="ml-8 mt-2">
                      {children.map(ch => (
                        <div key={ch.id}>
                          <label>
                            <input type="checkbox" checked={value.subCategoryIds.includes(ch.id)} onChange={() => toggleChild(cat.id, ch.id)} />{' '}
                            {ch.name}
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
