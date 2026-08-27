import { describe, it, expect, beforeEach, vi } from 'vitest'

let mockInvoke = vi.fn()
vi.mock('@tauri-apps/api/core', () => ({ invoke: mockInvoke }))

function makeLocalStorage() {
  let store: Record<string, string> = {}
  return {
    getItem(key: string) {
      return store[key] ?? null
    },
    setItem(key: string, value: string) {
      store[key] = String(value)
    },
    removeItem(key: string) {
      delete store[key]
    },
    clear() {
      store = {}
    }
  }
}

describe('tauri-api (dev-safe wrapper)', () => {
  beforeEach(() => {
    // reset module cache between tests
    vi.resetModules()
    mockInvoke.mockReset()
    // provide a fake window + localStorage for node environment
    ;(globalThis as any).window = {}
    ;(globalThis as any).localStorage = makeLocalStorage()
  })

  it('works in browser when Tauri is absent (uses mock)', async () => {
    delete (globalThis as any).__TAURI_INTERNALS__
    const api = await import('../src/services/tauri-api.js')
    const txs = await api.getTransactions()
    expect(Array.isArray(txs)).toBe(true)

    const created = await api.createTransaction({
      amountCents: 100,
      date: '2026-01-01',
      memo: 'test',
      accountId: 'a',
      categoryId: 'c'
    })
    expect(created).toHaveProperty('id')

    const txs2 = await api.getTransactions()
    expect(txs2.length).toBe(1)
  })

  it('forwards to Tauri invoke when available', async () => {
    ;(globalThis as any).__TAURI_INTERNALS__ = {}
    mockInvoke.mockImplementation(async (cmd: string, args?: any) => {
      if (cmd === 'get_transactions') return [{ id: '1', amountCents: 50, date: '2026-01-02', memo: 'x', accountId: 'a', categoryId: 'c' }]
      if (cmd === 'create_transaction') return { ...args.tx, id: '2' }
      return null
    })

    const api = await import('../src/services/tauri-api.js')

    const txs = await api.getTransactions()
    expect(mockInvoke).toHaveBeenCalledWith('get_transactions')
    expect(txs.length).toBe(1)

    const created = await api.createTransaction({ amountCents: 1, date: '2026-01-03', memo: 'y', accountId: 'a', categoryId: 'c' })
    expect(mockInvoke).toHaveBeenCalledWith('create_transaction', { tx: expect.any(Object) })
    expect(created.id).toBe('2')
  })

  it('forwards account/category/subcategory wrappers to Tauri invoke', async () => {
    ;(globalThis as any).__TAURI_INTERNALS__ = {}
    mockInvoke.mockImplementation(async (cmd: string, args?: any) => {
      if (cmd === 'create_account') return { id: 'a1', name: args.name }
      if (cmd === 'update_account') return { id: args.id, name: args.name ?? 'x' }
      if (cmd === 'create_category') return { id: 'c1', name: args.name }
      if (cmd === 'update_category') return { id: args.id, name: args.name ?? 'cx' }
      if (cmd === 'create_subcategory') return { id: 's1', categoryId: args.category_id, name: args.name }
      if (cmd === 'update_subcategory') return { id: args.id, categoryId: args.category_id ?? 'c1', name: args.name ?? 'sx' }
      return null
    })

    const api = await import('../src/services/tauri-api.js')
    const ca = await api.createAccount('Acct', 'n')
    expect(mockInvoke).toHaveBeenCalledWith('create_account', { name: 'Acct', notes: 'n' })
    expect(ca.id).toBe('a1')

    const ua = await api.updateAccount('a1', { name: 'Acct2' })
    expect(mockInvoke).toHaveBeenCalledWith('update_account', { id: 'a1', name: 'Acct2' })
    expect(ua.name).toBe('Acct2')

    const cc = await api.createCategory({ name: 'Cat', parentId: null })
    expect(mockInvoke).toHaveBeenCalledWith('create_category', { name: 'Cat', parent_id: null, notes: undefined })
    expect(cc.id).toBe('c1')

    const uc = await api.updateCategory({ id: 'c1', name: 'Cat2' })
    expect(mockInvoke).toHaveBeenCalledWith('update_category', { id: 'c1', name: 'Cat2' })
    expect(uc.name).toBe('Cat2')

    const sc = await api.createSubcategory({ categoryId: 'c1', name: 'Sub' })
    expect(mockInvoke).toHaveBeenCalledWith('create_subcategory', expect.objectContaining({ category_id: 'c1', name: 'Sub', notes: undefined }))
    expect(sc.id).toBe('s1')

    const us = await api.updateSubcategory({ id: 's1', name: 'Sub2' })
    expect(mockInvoke).toHaveBeenCalledWith('update_subcategory', { id: 's1', name: 'Sub2' })
    expect(us.name).toBe('Sub2')
  })

  it('detects Tauri when only globalThis.__TAURI_INTERNALS__ is present', async () => {
    delete (globalThis as any).window
    ;(globalThis as any).__TAURI_INTERNALS__ = {}
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === 'get_transactions') return [{ id: 'g', amountCents: 1, date: '2026-01-01', memo: 'g', accountId: 'a', categoryId: 'c' }]
      return null
    })

    const api = await import('../src/services/tauri-api.js')
    const txs = await api.getTransactions()
    expect(mockInvoke).toHaveBeenCalledWith('get_transactions')
    expect(txs.length).toBe(1)
  })

  it('detects Tauri when only window.__TAURI_INTERNALS__ is present', async () => {
    ;(globalThis as any).window = { __TAURI_INTERNALS__: {} }
    delete (globalThis as any).__TAURI_INTERNALS__
    mockInvoke.mockImplementation(async (cmd: string) => {
      if (cmd === 'get_transactions') return [{ id: 'w', amountCents: 2, date: '2026-01-02', memo: 'w', accountId: 'a', categoryId: 'c' }]
      return null
    })

    const api = await import('../src/services/tauri-api.js')
    const txs = await api.getTransactions()
    expect(mockInvoke).toHaveBeenCalledWith('get_transactions')
    expect(txs.length).toBe(1)
  })

  it('isTauriAvailable returns true when only globalThis.__TAURI_INTERNALS__ is present', async () => {
    delete (globalThis as any).window
    ;(globalThis as any).__TAURI_INTERNALS__ = {}
    const api = await import('../src/services/tauri-api.js')
    expect(api.isTauriAvailable()).toBe(true)
  })

  it('isTauriAvailable returns true when only window.__TAURI_INTERNALS__ is present', async () => {
    ;(globalThis as any).window = { __TAURI_INTERNALS__: {} }
    delete (globalThis as any).__TAURI_INTERNALS__
    const api = await import('../src/services/tauri-api.js')
    expect(api.isTauriAvailable()).toBe(true)
  })

  it('isTauriAvailable returns false when neither marker is present', async () => {
    delete (globalThis as any).window
    delete (globalThis as any).__TAURI_INTERNALS__
    const api = await import('../src/services/tauri-api.js')
    expect(api.isTauriAvailable()).toBe(false)
  })
})
