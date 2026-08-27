import React, { useState } from 'react'
import type { Category } from '../types/index'
import { useAsyncError } from '../hooks/useAsyncError'

type Props = {
  initial?: Partial<Category>
  onCancel?: () => void
  onSave: (payload: { id?: string; name: string }) => Promise<void>
}

export default function CategoryForm({ initial, onCancel, onSave }: Props) {
  const [name, setName] = useState(initial?.name ?? '')
  const [saving, setSaving] = useState(false)
  const { error, handleError, clearError } = useAsyncError()

  async function submit(e?: React.FormEvent) {
    e?.preventDefault()
    if (!name.trim()) {
      handleError('Name is required')
      return
    }
    clearError()
    setSaving(true)
    try {
      await onSave({ id: initial?.id, name: name.trim() })
    } catch (err: any) {
      handleError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="category-form">
      <div>
        <label>Name</label>
        <input aria-label="category-name" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      {error ? <div className="error">{error}</div> : null}
      <div className="mt-4">
        <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
        {onCancel ? <button type="button" onClick={onCancel} className="ml-2">Cancel</button> : null}
      </div>
    </form>
  )
}
