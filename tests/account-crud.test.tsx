import React from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderWithRouter, screen, fireEvent } from './test-utils'

const mockGetAccounts = vi.fn()
const mockCreateAccount = vi.fn()
const mockUpdateAccount = vi.fn()
const mockDeleteAccount = vi.fn()

vi.mock('../src/services/tauri-api', () => ({
  getAccounts: (...args: any[]) => mockGetAccounts(...args),
  createAccount: (...args: any[]) => mockCreateAccount(...args),
  updateAccount: (...args: any[]) => mockUpdateAccount(...args),
  deleteAccount: (...args: any[]) => mockDeleteAccount(...args)
  ,listSubcategories: async () => []
}))

describe('AccountList UI', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    mockGetAccounts.mockResolvedValue([{ id: 'a1', name: 'Checking' }])
  })

  it('renders accounts list', async () => {
    const { findByText } = renderWithRouter(<div />)
    // lazy-import the component to ensure mocks are applied
    const AccountList = (await import('../src/components/AccountList')).default
    renderWithRouter(<AccountList />)
    expect(await screen.findByText('Checking')).toBeTruthy()
  })

  it('creates a new account via form', async () => {
    mockCreateAccount.mockResolvedValue({ id: 'a2', name: 'Savings' })
    const AccountList = (await import('../src/components/AccountList')).default
    renderWithRouter(<AccountList />)

    // open create (pick the first matching button if duplicates exist)
    const [newBtn] = screen.getAllByText('New Account')
    fireEvent.click(newBtn)
    const input = screen.getByLabelText('account-name') as HTMLInputElement
    fireEvent.change(input, { target: { value: 'Savings' } })
    fireEvent.click(screen.getByText('Save'))

    expect(mockCreateAccount).toHaveBeenCalledWith('Savings')
  })
})
