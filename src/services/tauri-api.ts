import type { Transaction, Account, Category, SubCategory, AccountCreate, AccountUpdate, CategoryCreate, CategoryUpdate, SubCategoryCreate, SubCategoryUpdate } from '../types/index'

const MOCK_KEY = 'clinchrft:mock:db_v1'

export function isTauriAvailable(): boolean {
  try {
    const winExists = typeof window !== 'undefined'
    const globalExists = typeof globalThis !== 'undefined'
    const winHas = winExists && typeof (window as any).__TAURI_INTERNALS__ !== 'undefined'
    const globalHas = globalExists && typeof (globalThis as any).__TAURI_INTERNALS__ !== 'undefined'
    return !!(winHas || globalHas)
  } catch (e) {
    return false
  }
}

function loadMockState() {
  try {
    const raw = localStorage.getItem(MOCK_KEY)
    if (!raw) return { transactions: [], accounts: [], categories: [], subcategories: [] }
    return JSON.parse(raw)
  } catch (e) {
    return { transactions: [], accounts: [], categories: [], subcategories: [] }
  }
}

function saveMockState(state: any) {
  try {
    localStorage.setItem(MOCK_KEY, JSON.stringify(state))
  } catch (e) {
    // ignore
  }
}

async function ensureMockInitialized() {
  const s = loadMockState()
  if (!Array.isArray(s.transactions)) s.transactions = []
  if (!Array.isArray(s.accounts)) s.accounts = []
  if (!Array.isArray(s.categories)) s.categories = []
  if (!Array.isArray(s.subcategories)) s.subcategories = []
  saveMockState(s)
  return s
}

// Dates: use ISO-8601 date strings (YYYY-MM-DD) for `startDate`/`endDate` in filters.
export type TransactionsFilter = {
  startDate?: string
  endDate?: string
  accountId?: string
  categoryId?: string
  subCategoryId?: string
  categoryIds?: string[]
  subCategoryIds?: string[]
  minAmountCents?: number
  maxAmountCents?: number
  q?: string
  sortBy?: 'date' | 'amount'
  sortDir?: 'asc' | 'desc'
  limit?: number
  offset?: number
}

export type PaginatedTransactions = {
  items: Transaction[]
  total: number
  limit: number
  offset: number
}

export async function getTransactionsPaged(filters?: TransactionsFilter): Promise<PaginatedTransactions> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      if (typeof filters === 'undefined') {
        return core.invoke('get_transactions') as Promise<PaginatedTransactions>
      }
      return core.invoke('get_transactions', { filter: filters }) as Promise<PaginatedTransactions>
    } catch (e) {
      // If Tauri appears available but import/invoke fails, surface the error to the UI
      throw e
    }
  }

  if (process.env.NODE_ENV === 'production') return { items: [], total: 0, limit: 0, offset: 0 }
  const s = await ensureMockInitialized()
  return { items: s.transactions as Transaction[], total: (s.transactions || []).length, limit: filters?.limit ?? (s.transactions || []).length, offset: filters?.offset ?? 0 }
}

export async function getTransactions(): Promise<Transaction[]> {
  const paged = await getTransactionsPaged()
  if (Array.isArray(paged)) return paged as Transaction[]
  return (paged as PaginatedTransactions).items
}

export async function getAccounts(): Promise<Account[]> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      return core.invoke('get_accounts') as Promise<Account[]>
    } catch (e) {
      throw e
    }
  }

  if (process.env.NODE_ENV === 'production') return []
  const s = await ensureMockInitialized()
  return s.accounts as Account[]
}

export async function getCategories(): Promise<Category[]> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      return core.invoke('get_categories') as Promise<Category[]>
    } catch (e) {
      throw e
    }
  }

  if (process.env.NODE_ENV === 'production') return []
  const s = await ensureMockInitialized()
  return s.categories as Category[]
}

export async function createCategory(payload: CategoryCreate): Promise<Category> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      return core.invoke('create_category', { name: payload.name, parent_id: payload.parentId ?? null, notes: payload.notes }) as Promise<Category>
    } catch (e) {
      throw e
    }
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const id = Date.now().toString()
  const created = { id, name: payload.name }
  s.categories.push(created)
  saveMockState(s)
  return created
}

export async function updateCategory(changes: CategoryUpdate): Promise<Category> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const payload: any = { id: changes.id }
    if (typeof changes.name !== 'undefined') payload.name = changes.name
    if (typeof changes.parentId !== 'undefined') payload.parent_id = changes.parentId
    if (typeof changes.notes !== 'undefined') payload.notes = changes.notes
    return core.invoke('update_category', payload) as Promise<Category>
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const idx = (s.categories as Category[]).findIndex(c => c.id === changes.id)
  if (idx === -1) throw new Error('not found')
  s.categories[idx] = { ...s.categories[idx], ...(changes as any) }
  saveMockState(s)
  return s.categories[idx]
}

export async function deleteCategory(id: string): Promise<void> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('delete_category', { id }) as Promise<void>
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  s.categories = (s.categories as Category[]).filter(c => c.id !== id)
  saveMockState(s)
}

export async function listSubcategories(): Promise<SubCategory[]> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      return core.invoke('list_subcategories') as Promise<SubCategory[]>
    } catch (e) {
      throw e
    }
  }

  if (process.env.NODE_ENV === 'production') return []
  const s = await ensureMockInitialized()
  return s.subcategories as SubCategory[]
}

export async function getSubcategory(id: string): Promise<SubCategory | null> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('get_subcategory', { id }) as Promise<SubCategory>
  }

  if (process.env.NODE_ENV === 'production') return null
  const s = await ensureMockInitialized()
  return (s.subcategories as SubCategory[]).find(sc => sc.id === id) ?? null
}

export async function createSubcategory(payload: SubCategoryCreate): Promise<SubCategory> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      // Provide both snake_case and camelCase keys to be compatible with
      // different Tauri argument naming conventions across runtimes.
      return core.invoke('create_subcategory', { category_id: payload.categoryId, categoryId: payload.categoryId, name: payload.name, notes: payload.notes }) as Promise<SubCategory>
    } catch (e) {
      throw e
    }
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const id = Date.now().toString()
  const created = { id, categoryId: payload.categoryId, name: payload.name }
  s.subcategories.push(created)
  saveMockState(s)
  return created
}

export async function updateSubcategory(changes: SubCategoryUpdate): Promise<SubCategory> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const payload: any = { id: changes.id }
    if (typeof changes.categoryId !== 'undefined') payload.category_id = changes.categoryId
    if (typeof changes.name !== 'undefined') payload.name = changes.name
    if (typeof changes.notes !== 'undefined') payload.notes = changes.notes
    return core.invoke('update_subcategory', payload) as Promise<SubCategory>
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const idx = (s.subcategories as SubCategory[]).findIndex(sc => sc.id === changes.id)
  if (idx === -1) throw new Error('not found')
  s.subcategories[idx] = { ...s.subcategories[idx], ...(changes as any) }
  saveMockState(s)
  return s.subcategories[idx]
}

export async function deleteSubcategory(id: string): Promise<void> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('delete_subcategory', { id }) as Promise<void>
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  s.subcategories = (s.subcategories as SubCategory[]).filter(sc => sc.id !== id)
  saveMockState(s)
}

export type CategoryAggregate = { categoryId?: string; totalAmountCents: number }
export type DateAggregateRow = { bucket: string; categoryId?: string; totalAmountCents: number }

export async function getTransactionsAggregateByCategory(filter?: TransactionsFilter): Promise<CategoryAggregate[]> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const args: any = {}
    if (typeof filter !== 'undefined') args.filter = filter
    return core.invoke('get_transactions_aggregate_by_category', args) as Promise<CategoryAggregate[]>
  }
  // non-Tauri: return empty
  return []
}

export async function getTransactionsAggregateBySubcategory(filter?: TransactionsFilter): Promise<CategoryAggregate[]> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const args: any = {}
    if (typeof filter !== 'undefined') args.filter = filter
    return core.invoke('get_transactions_aggregate_by_subcategory', args) as Promise<CategoryAggregate[]>
  }
  return []
}

export async function getTransactionsAggregateByDate(filter: TransactionsFilter | undefined, interval: 'day'|'week'|'month'|'year') : Promise<DateAggregateRow[]> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const args: any = { interval }
    if (typeof filter !== 'undefined') args.filter = filter
    return core.invoke('get_transactions_aggregate_by_date', args) as Promise<DateAggregateRow[]>
  }
  return []
}

export async function seedDevData(): Promise<string> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('seed_dev_data') as Promise<string>
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  // In non-tauri dev, optionally seed mock state
  const s = await ensureMockInitialized()
  // no-op for now (mock seeding not implemented)
  return 'mock-seeded'
}

export async function createAccount(name: string, notes?: string): Promise<Account> {
  if (isTauriAvailable()) {
    try {
      const core = await import('@tauri-apps/api/core')
      return core.invoke('create_account', { name, notes }) as Promise<Account>
    } catch (e) {
      throw e
    }
  }

  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const id = Date.now().toString()
  const created = { id, name }
  s.accounts.push(created)
  saveMockState(s)
  return created
}

export async function updateAccount(id: string, changes: Partial<AccountUpdate>): Promise<Account> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const payload: any = { id }
    if (typeof changes.name !== 'undefined') payload.name = changes.name
    if (typeof changes.notes !== 'undefined') payload.notes = changes.notes
    return core.invoke('update_account', payload) as Promise<Account>
  }

  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const idx = (s.accounts as Account[]).findIndex((a: Account) => a.id === id)
  if (idx === -1) throw new Error('not found')
  s.accounts[idx] = { ...s.accounts[idx], ...(changes as any) }
  saveMockState(s)
  return s.accounts[idx]
}

export async function deleteAccount(id: string): Promise<void> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('delete_account', { id }) as Promise<void>
  }
  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  s.accounts = (s.accounts as Account[]).filter(a => a.id !== id)
  saveMockState(s)
}

export async function createTransaction(tx: Omit<Transaction, 'id'>): Promise<Transaction> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const sanitized: any = { ...tx }
    if ((tx as any).categoryId === '') sanitized.categoryId = undefined
    if ((tx as any).subCategoryId === '') sanitized.subCategoryId = undefined
    return core.invoke('create_transaction', { tx: sanitized }) as Promise<Transaction>
  }

  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const id = Date.now().toString()
  const sanitized: any = { ...tx }
  if ((tx as any).categoryId === '') sanitized.categoryId = undefined
  if ((tx as any).subCategoryId === '') sanitized.subCategoryId = undefined
  const created = { ...sanitized, id }
  s.transactions.push(created)
  saveMockState(s)
  return created
}

export async function updateTransaction(id: string, tx: Partial<Omit<Transaction, 'id'>>): Promise<Transaction> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const sanitized = { ...tx } as any
    if (sanitized.categoryId === '') sanitized.categoryId = undefined
    if (sanitized.subCategoryId === '') sanitized.subCategoryId = undefined
    return core.invoke('update_transaction', { id, tx: sanitized }) as Promise<Transaction>
  }

  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  const idx = s.transactions.findIndex((t: any) => t.id === id)
  if (idx === -1) throw new Error('not found')
  const sanitized = { ...tx } as any
  if (sanitized.categoryId === '') sanitized.categoryId = undefined
  if (sanitized.subCategoryId === '') sanitized.subCategoryId = undefined
  s.transactions[idx] = { ...s.transactions[idx], ...sanitized }
  saveMockState(s)
  return s.transactions[idx]
}

export async function deleteTransaction(id: string): Promise<void> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('delete_transaction', { id }) as Promise<void>
  }

  if (process.env.NODE_ENV === 'production') throw new Error('Tauri bridge not available')
  const s = await ensureMockInitialized()
  s.transactions = s.transactions.filter((t: any) => t.id !== id)
  saveMockState(s)
}

export async function exportTransactionsCsv(filter?: TransactionsFilter, destPath?: string): Promise<string> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const args: any = {}
    if (typeof filter !== 'undefined') args.filter = filter
    if (typeof destPath !== 'undefined') args.dest_path = destPath
    return core.invoke('export_transactions_csv', args) as Promise<string>
  }
  throw new Error('Tauri bridge not available')
}

export async function exportTransactionsCsvData(filter?: TransactionsFilter): Promise<string> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    const args: any = {}
    if (typeof filter !== 'undefined') args.filter = filter
    return core.invoke('export_transactions_csv_data', args) as Promise<string>
  }
  // In non-Tauri (browser/dev) environments, allow tests or dev harness
  // to provide a mock implementation via `window.__mockExportData`.
  try {
    if (typeof window !== 'undefined' && typeof (window as any).__mockExportData === 'function') {
      return (window as any).__mockExportData(filter)
    }
  } catch (e) {
    // ignore and fall through to throw below
  }
  throw new Error('Tauri bridge not available')
}

export async function previewImportCsv(csvText: string): Promise<any> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('preview_import_csv', { csvText: csvText }) as Promise<any>
  }
  throw new Error('Tauri bridge not available')
}

export async function applyImportCsv(csvText: string): Promise<number> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('apply_import_csv', { csvText: csvText }) as Promise<number>
  }
  throw new Error('Tauri bridge not available')
}

export async function createBackup(destPath: string): Promise<string> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('create_backup', { dest_path: destPath }) as Promise<string>
  }
  throw new Error('Tauri bridge not available')
}

export async function restoreBackup(srcPath: string): Promise<void> {
  if (isTauriAvailable()) {
    const core = await import('@tauri-apps/api/core')
    return core.invoke('restore_backup', { src_path: srcPath }) as Promise<void>
  }
  throw new Error('Tauri bridge not available')
}
