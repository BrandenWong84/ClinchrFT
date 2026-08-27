import React, { useEffect, useState } from 'react'
import { getAccounts, createAccount, updateAccount, deleteAccount } from '../services/tauri-api'
import type { Account } from '../types/index'
import AccountForm from './AccountForm'

export default function AccountList() {
  const [accounts, setAccounts] = useState<Account[]>([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<Partial<Account> | null>(null)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    refresh()
  }, [])

  async function refresh() {
    setLoading(true)
    try {
      const list = await getAccounts()
      setAccounts(list)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(payload: { name: string }) {
    await createAccount(payload.name)
    setCreating(false)
    await refresh()
  }

  async function handleUpdate(payload: { id?: string; name: string }) {
    if (!payload.id) return
    await updateAccount(payload.id, { name: payload.name })
    setEditing(null)
    await refresh()
  }

  async function handleDelete(id?: string) {
    if (!id) return
    if (!confirm('Delete account?')) return
    await deleteAccount(id)
    await refresh()
  }

  return (
    <div>
      <h2>Accounts</h2>
      <div className="mb-4">
        <button onClick={() => setCreating(true)}>New Account</button>
      </div>
      {creating ? <AccountForm onSave={handleCreate} onCancel={() => setCreating(false)} /> : null}
      {loading ? <div>Loading...</div> : null}
      <ul>
        {accounts.map(a => (
          <li key={a.id} style={{ marginBottom: 8 }}>
            {editing?.id === a.id ? (
              <AccountForm initial={a} onSave={handleUpdate} onCancel={() => setEditing(null)} />
            ) : (
              <div>
                <strong>{a.name}</strong>
                <button className="ml-2" onClick={() => setEditing(a)}>Edit</button>
                <button className="ml-2" onClick={() => handleDelete(a.id)}>Delete</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
