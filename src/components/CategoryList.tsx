import React, { useEffect, useState } from 'react'
import { getCategories, createCategory, updateCategory, deleteCategory, listSubcategories, createSubcategory, updateSubcategory, deleteSubcategory, getTransactions } from '../services/tauri-api'
import type { Category, SubCategory } from '../types/index'
import CategoryForm from './CategoryForm'

export default function CategoryList() {
  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<SubCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<Category> | null>(null)
  const [creating, setCreating] = useState(false)
  const [editingSubId, setEditingSubId] = useState<string | null>(null)
  const [addingSubFor, setAddingSubFor] = useState<string | null>(null)
  const [newSubName, setNewSubName] = useState<string>('')
  const [editingSubName, setEditingSubName] = useState<string>('')
  const [groupTransactionCounts, setGroupTransactionCounts] = useState<Record<string, number>>({})

  useEffect(() => { refresh() }, [])

  async function refresh() {
    setLoading(true)
    try {
      const [cats, subs, txs] = await Promise.all([getCategories(), listSubcategories(), getTransactions()])
      // Filter out soft-deleted rows (backend uses deleted_at -> serialized as deletedAt)
      const visibleCats = (cats as any[]).filter(c => !c.deletedAt)
      const visibleSubs = (subs as any[]).filter(s => !s.deletedAt)
      const allCats = Array.from(new Map(visibleCats.map(c => [c.id, c])).values())
      // group categories by name so Manage shows a single entry per name, and lists duplicate ids beneath
      const groups = new Map<string, typeof allCats>()
      for (const c of allCats) {
        const arr = groups.get(c.name) ?? []
        arr.push(c)
        groups.set(c.name, arr)
      }
      // flatten into group headers (store original arrays in state via a simple transform)
      const groupedList: any[] = []
      groups.forEach((arr, name) => groupedList.push({ name, items: arr }))
      // compute transaction counts per category id and sum per group
      const txCountByCatId: Record<string, number> = {}
      for (const t of txs) {
        if (t.categoryId) txCountByCatId[t.categoryId] = (txCountByCatId[t.categoryId] || 0) + 1
      }
      const groupCounts: Record<string, number> = {}
      for (const g of groupedList) {
        let sum = 0
        for (const c of g.items) {
          sum += txCountByCatId[c.id] || 0
        }
        groupCounts[g.name] = sum
      }
      setCategories(groupedList as any)
      setSubcategories(Array.from(new Map(visibleSubs.map(s => [s.id, s])).values()))
      setGroupTransactionCounts(groupCounts)
    } finally { setLoading(false) }
  }

  async function handleCreate(payload: { name: string }) {
    await createCategory({ name: payload.name })
    setCreating(false)
    await refresh()
  }

  async function handleUpdate(payload: { id?: string; name: string }) {
    if (!payload.id) return
    await updateCategory({ id: payload.id, name: payload.name })
    setEditing(null)
    await refresh()
  }

  async function handleDelete(id?: string) {
    if (!id) return
    if (!confirm('Delete category?')) return
    try {
      await deleteCategory(id)
      await refresh()
    } catch (e: any) {
      alert('Could not delete category: ' + String(e))
    }
  }

  return (
    <div>
      <h2>Categories</h2>
      <div className="mb-4">
        <button onClick={() => setCreating(true)}>New Category</button>
      </div>
      {creating ? <CategoryForm onSave={handleCreate} onCancel={() => setCreating(false)} /> : null}
      {loading ? <div>Loading...</div> : null}
      <ul>
        {categories.map((grp: any) => (
          <li key={grp.name} style={{ marginBottom: 8 }}>
            <div>
              <strong>{grp.name}</strong>
              <button className="ml-2" onClick={() => setEditing({ id: grp.items[0].id, name: grp.name })}>Edit</button>
              <button className="ml-2" onClick={() => handleDelete(grp.items[0].id)}>Delete</button>
              <div style={{ marginLeft: 12, marginTop: 4 }}>
                <div>{groupTransactionCounts[grp.name] ?? 0} transaction{(groupTransactionCounts[grp.name] ?? 0) !== 1 ? 's' : ''}</div>
                <div>
                  {grp.items.map((c: any) => (
                    <div key={c.id}>
                      {subcategories.filter((s: SubCategory) => s.categoryId === c.id).map(s => (
                        <div key={s.id}>- {s.name}</div>
                      ))}
                    </div>
                  ))}
                </div>
                {addingSubFor ? null : <div><button onClick={() => setAddingSubFor(grp.items[0].id)}>Add sub-category</button></div>}
                {addingSubFor && (
                  <div>
                    <input value={newSubName} onChange={e => setNewSubName(e.target.value)} />
                    <button onClick={async () => { if (!newSubName.trim()) return; await createSubcategory({ categoryId: addingSubFor, name: newSubName.trim() }); setNewSubName(''); setAddingSubFor(null); await refresh() }}>Add</button>
                    <button onClick={() => { setAddingSubFor(null); setNewSubName('') }}>Cancel</button>
                  </div>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
