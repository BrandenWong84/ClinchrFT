import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useFilters, FiltersProvider } from '../src/lib/filters'

/**
 * Test suite for filter sync and pie chart bug fixes
 * Issue #1: Pie chart fails to render when single parent category selected
 * Issue #2: Filter state inconsistency between Dashboard and Transactions pages
 */

describe('Filter Sync and URL Persistence', () => {
  beforeEach(() => {
    // Clear URL before each test
    window.history.replaceState({}, '', '/')
  })

  it('should sync categoryIds to URL when selected', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setCategoryIds(['cat-1', 'cat-2'])
    })

    expect(window.location.search).toContain('cats=cat-1%2Ccat-2')
  })

  it('should sync subCategoryIds to URL when selected', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setSubCategoryIds(['sub-1', 'sub-2'])
    })

    expect(window.location.search).toContain('subs=sub-1%2Csub-2')
  })

  it('should remove categoryIds from URL when cleared', () => {
    window.history.replaceState({}, '', '/?cats=cat-1,cat-2')
    
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setCategoryIds(undefined)
    })

    expect(window.location.search).not.toContain('cats=')
  })

  it('should remove subCategoryIds from URL when cleared', () => {
    window.history.replaceState({}, '', '/?subs=sub-1,sub-2')
    
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setSubCategoryIds(undefined)
    })

    expect(window.location.search).not.toContain('subs=')
  })

  it('should restore categoryIds from URL on mount', () => {
    window.history.replaceState({}, '', '/?cats=cat-1,cat-2')
    
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    expect(result.current.filters.categoryIds).toEqual(['cat-1', 'cat-2'])
  })

  it('should restore subCategoryIds from URL on mount', () => {
    window.history.replaceState({}, '', '/?subs=sub-1,sub-2')
    
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    expect(result.current.filters.subCategoryIds).toEqual(['sub-1', 'sub-2'])
  })

  it('should handle complex filter state with multiple params', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setStartDate('2024-01-01')
      result.current.setEndDate('2024-12-31')
      result.current.setCategoryIds(['cat-1'])
      result.current.setSubCategoryIds(['sub-1', 'sub-2'])
    })

    expect(window.location.search).toContain('start=2024-01-01')
    expect(window.location.search).toContain('end=2024-12-31')
    expect(window.location.search).toContain('cats=cat-1')
    expect(window.location.search).toContain('subs=sub-1%2Csub-2')
  })
})

describe('Pie Chart Single Category Selection', () => {
  it('should detect single parent category selection correctly', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setCategoryIds(['single-category-id'])
    })

    // Verify that categoryIds is set to a single element array
    expect(result.current.filters.categoryIds).toEqual(['single-category-id'])
    expect(result.current.filters.categoryIds?.length).toBe(1)
  })

  it('should handle empty categoryIds array correctly', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setCategoryIds([])
    })

    // Empty array should not pass categoryIds to backend
    expect(result.current.filters.categoryIds?.length).toBe(0)
  })

  it('should handle clear of all filters including categoryIds', () => {
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <FiltersProvider>{children}</FiltersProvider>
    )
    
    const { result } = renderHook(() => useFilters(), { wrapper })

    act(() => {
      result.current.setCategoryIds(['cat-1'])
      result.current.setSubCategoryIds(['sub-1'])
      result.current.setStartDate('2024-01-01')
    })

    act(() => {
      // Simulate clearing all filters
      result.current.setCategoryIds(undefined)
      result.current.setSubCategoryIds(undefined)
      result.current.setStartDate(undefined)
      result.current.setEndDate(undefined)
    })

    expect(result.current.filters.categoryIds).toBeUndefined()
    expect(result.current.filters.subCategoryIds).toBeUndefined()
    expect(result.current.filters.startDate).toBeUndefined()
    expect(result.current.filters.endDate).toBeUndefined()
  })
})
