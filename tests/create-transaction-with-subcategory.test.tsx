import React from 'react'
import { screen, fireEvent, waitFor, within } from '@testing-library/react'
import { renderWithRouter } from './test-utils'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import TransactionsPage from '../src/pages/Transactions'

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

describe('Transactions integration - create with subcategory', () => {
  beforeEach(() => {
    vi.resetModules()
    // provide a fake localStorage for node environment
    ;(globalThis as any).localStorage = makeLocalStorage()

    // seed mock state: one account, one category, one subcategory
    const seed = {
      transactions: [],
      accounts: [{ id: 'a1', name: 'Account 1' }],
      categories: [{ id: 'c1', name: 'Food' }],
      subcategories: [{ id: 's1', categoryId: 'c1', name: 'Lunch' }]
    }
    localStorage.setItem('clinchrft:mock:db_v1', JSON.stringify(seed))
  })

  afterEach(() => { document.body.innerHTML = '' })

  it('creates a transaction with selected category and subcategory', async () => {
    renderWithRouter(<TransactionsPage />)

    // click Add Transaction to open form
    // wait for initial load to populate accounts/categories/subcategories
    await screen.findByRole('option', { name: 'Account 1' })
    const addBtn = screen.getByRole('button', { name: /Add Transaction/i })
    fireEvent.click(addBtn)

    // ensure form is visible (heading)
    await screen.findByRole('heading', { name: /Add Transaction/i })

    // select category within the opened form
    const heading = screen.getByRole('heading', { name: /Add Transaction/i })
    const card = heading.closest('.card') as HTMLElement
    const formWithin = within(card)
    const catSelect = formWithin.getByLabelText(/Category/i) as HTMLSelectElement
    fireEvent.change(catSelect, { target: { value: 'c1' } })

    // subcategory should be available and auto-selected to first matching
    const subSelect = formWithin.getByLabelText(/Sub-cat/i) as HTMLSelectElement
    // wait for the option to appear
    await waitFor(() => expect(subSelect.querySelector('option[value="s1"]')).toBeTruthy())
    fireEvent.change(subSelect, { target: { value: 's1' } })

    // fill amount and date
    const amount = screen.getByLabelText(/Amount/i) as HTMLInputElement
    const date = screen.getByLabelText(/Date/i) as HTMLInputElement
    fireEvent.change(amount, { target: { value: '12.34' } })
    fireEvent.change(date, { target: { value: '2026-07-01' } })

    // submit
    const saveBtn = screen.getByText(/Save/i)
    fireEvent.click(saveBtn)

    // after saving, the mock localStorage transactions should contain the created tx
    await waitFor(() => {
      const raw = localStorage.getItem('clinchrft:mock:db_v1')
      expect(raw).toBeTruthy()
      const state = JSON.parse(raw as string)
      expect(Array.isArray(state.transactions)).toBe(true)
      expect(state.transactions.length).toBeGreaterThan(0)
      const tx = state.transactions[0]
      expect(tx.categoryId).toBe('c1')
      expect(tx.subCategoryId).toBe('s1')
      expect(tx.amountCents).toBe(1234)
    })
  })
})
