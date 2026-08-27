import React from 'react'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, afterEach } from 'vitest'
import TransactionList from '../src/components/TransactionList'

describe('TransactionList', () => {
  afterEach(() => { document.body.innerHTML = '' })

  it('shows sub-category name when present', () => {
    const tx = [{
      id: 't1',
      accountId: undefined,
      categoryId: 'c1',
      subCategoryId: 's1',
      subCategory: { id: 's1', categoryId: 'c1', name: 'SubA' },
      amountCents: 100,
      memo: 'm',
      date: '2026-07-01'
    }]
    const categoriesMap: Record<string,string> = { c1: 'Cat1' }
    render(<TransactionList transactions={tx as any} categoriesMap={categoriesMap} onEdit={() => {}} onDelete={() => {}} />)
    expect(screen.getByText(/Cat1/)).toBeTruthy()
    expect(screen.getByText(/SubA/)).toBeTruthy()
  })
})
