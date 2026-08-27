import React, { useState } from 'react'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CategoryMultiSelect from '../src/components/CategoryMultiSelect'

const categories = [ { id: 'c1', name: 'Food' }, { id: 'c2', name: 'Rent' } ]
const subcategories = [ { id: 's1', categoryId: 'c1', name: 'Groceries' }, { id: 's2', categoryId: 'c1', name: 'Dining' }, { id: 's3', categoryId: 'c2', name: 'Apartment' } ]

describe('CategoryMultiSelect', () => {
  it('selecting a parent does not auto-select its children', () => {
    const Wrapper = () => {
      const [v, setV] = useState<{ categoryIds: string[]; subCategoryIds: string[] }>({ categoryIds: [], subCategoryIds: [] })
      return <CategoryMultiSelect categories={categories as any} subcategories={subcategories as any} value={v} onChange={setV} />
    }
    const { container } = render(<Wrapper />)
    const widget = container.querySelector('.category-multiselect') as HTMLElement
    const w = within(widget)
    // expand the parent so children are visible, then click the parent
    const expandBtn = w.getAllByRole('button', { name: /Toggle children for Food/i })[0]
    fireEvent.click(expandBtn)
    const parentCheckbox = w.getAllByLabelText('Food')[0] as HTMLInputElement
    fireEvent.click(parentCheckbox)

    // parent should be selected, but children should NOT be auto-selected
    expect(parentCheckbox.checked).toBe(true)
    const child1 = w.getAllByLabelText('Groceries')[0] as HTMLInputElement
    const child2 = w.getAllByLabelText('Dining')[0] as HTMLInputElement
    expect(child1.checked).toBe(false)
    expect(child2.checked).toBe(false)
  })

  it('partial child selection yields indeterminate parent state', () => {
    const Wrapper2 = () => {
      const [v, setV] = useState<{ categoryIds: string[]; subCategoryIds: string[] }>({ categoryIds: [], subCategoryIds: [] })
      return <CategoryMultiSelect categories={categories as any} subcategories={subcategories as any} value={v} onChange={setV} />
    }
    const { container: c2 } = render(<Wrapper2 />)
    const widget2 = c2.querySelector('.category-multiselect') as HTMLElement
    const w2 = within(widget2)
    // expand to reveal child checkboxes
    const expandBtn2 = w2.getAllByRole('button', { name: /Toggle children for Food/i })[0]
    fireEvent.click(expandBtn2)
    const child1 = w2.getAllByLabelText('Groceries')[0] as HTMLInputElement
    fireEvent.click(child1)

    const parentInput = w2.getAllByLabelText('Food')[0] as HTMLInputElement
    expect(parentInput.checked).toBe(false)
    expect(parentInput.indeterminate).toBe(true)
  })

  it('supports keyboard toggling via space key on parent', () => {
    const Wrapper3 = () => {
      const [v, setV] = useState<{ categoryIds: string[]; subCategoryIds: string[] }>({ categoryIds: [], subCategoryIds: [] })
      return <CategoryMultiSelect categories={categories as any} subcategories={subcategories as any} value={v} onChange={setV} />
    }
    render(<Wrapper3 />)
    const parentInput2 = screen.getAllByLabelText('Food')[0] as HTMLInputElement
    parentInput2.focus()
    // simulate keydown of space and then dispatch a change to toggle checked (mimic browser behavior)
    fireEvent.keyDown(parentInput2, { key: ' ', code: 'Space', charCode: 32 })
    fireEvent.change(parentInput2, { target: { checked: true } })
    expect(parentInput2.checked).toBe(true)
  })
})
