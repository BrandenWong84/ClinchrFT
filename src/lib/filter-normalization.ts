import type { Filters } from './filters'

/**
 * Backend filter shape expected by Tauri queries.
 * Always uses array-based categories and subcategories.
 */
export type BackendFilter = {
  startDate?: string
  endDate?: string
  categoryIds?: string[]
  subCategoryIds?: string[]
}

/**
 * Normalizes frontend filter shape to backend shape.
 * 
 * Handles conversion from:
 * - Single categoryId (legacy) → categoryIds array
 * - Single categoryIds (if empty or single item) → consistent array
 * 
 * This ensures all backend queries receive consistent filter shapes.
 * 
 * @example
 * normalizeFilterForBackend({ categoryId: 'cat1' })
 * // → { categoryIds: ['cat1'] }
 * 
 * normalizeFilterForBackend({ categoryIds: ['cat1', 'cat2'] })
 * // → { categoryIds: ['cat1', 'cat2'] }
 */
export function normalizeFilterForBackend(filter: Filters): BackendFilter {
  const normalized: BackendFilter = {}

  // Always preserve date filters
  if (filter.startDate) {
    normalized.startDate = filter.startDate
  }
  if (filter.endDate) {
    normalized.endDate = filter.endDate
  }

  // Normalize categories: prefer multi-select, fall back to single-select
  if (filter.categoryIds && filter.categoryIds.length > 0) {
    normalized.categoryIds = filter.categoryIds
  } else if (filter.categoryId) {
    normalized.categoryIds = [filter.categoryId]
  }

  // Normalize subcategories (always multi-select)
  if (filter.subCategoryIds && filter.subCategoryIds.length > 0) {
    normalized.subCategoryIds = filter.subCategoryIds
  }

  return normalized
}

/**
 * Denormalizes backend filter shape back to frontend shape.
 * Converts categoryIds array to single categoryId if exactly one item.
 * 
 * Useful for round-trip consistency and debugging.
 * 
 * @example
 * denormalizeFromBackend({ categoryIds: ['cat1'] })
 * // → { categoryId: 'cat1' }
 * 
 * denormalizeFromBackend({ categoryIds: ['cat1', 'cat2'] })
 * // → { categoryIds: ['cat1', 'cat2'] }
 */
export function denormalizeFromBackend(backendFilter: BackendFilter): Filters {
  const denormalized: Filters = {}

  if (backendFilter.startDate) {
    denormalized.startDate = backendFilter.startDate
  }
  if (backendFilter.endDate) {
    denormalized.endDate = backendFilter.endDate
  }

  // Convert array back to single if exactly one item
  if (backendFilter.categoryIds && backendFilter.categoryIds.length === 1) {
    denormalized.categoryId = backendFilter.categoryIds[0]
  } else if (backendFilter.categoryIds && backendFilter.categoryIds.length > 1) {
    denormalized.categoryIds = backendFilter.categoryIds
  }

  if (backendFilter.subCategoryIds && backendFilter.subCategoryIds.length > 0) {
    denormalized.subCategoryIds = backendFilter.subCategoryIds
  }

  return denormalized
}

/**
 * Compares two filter objects for equality.
 * Handles both single and multi-select category formats.
 * 
 * Useful for detecting when filters have changed in effects.
 * 
 * @example
 * isFilterEqual({ categoryId: 'cat1' }, { categoryIds: ['cat1'] })
 * // → true (normalized forms are equal)
 * 
 * isFilterEqual({ categoryId: 'cat1' }, { categoryId: 'cat2' })
 * // → false
 */
export function isFilterEqual(a: Filters, b: Filters): boolean {
  // Normalize both to backend shape and compare
  const aNorm = normalizeFilterForBackend(a)
  const bNorm = normalizeFilterForBackend(b)

  // Compare date filters
  if (aNorm.startDate !== bNorm.startDate || aNorm.endDate !== bNorm.endDate) {
    return false
  }

  // Compare category IDs as arrays
  const aCats = aNorm.categoryIds ?? []
  const bCats = bNorm.categoryIds ?? []
  if (aCats.length !== bCats.length) {
    return false
  }
  if (!aCats.every((id, i) => id === bCats[i])) {
    return false
  }

  // Compare subcategory IDs as arrays
  const aSubs = aNorm.subCategoryIds ?? []
  const bSubs = bNorm.subCategoryIds ?? []
  if (aSubs.length !== bSubs.length) {
    return false
  }
  if (!aSubs.every((id, i) => id === bSubs[i])) {
    return false
  }

  return true
}
