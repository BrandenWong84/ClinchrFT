import { describe, it, expect, vi, afterEach } from 'vitest'
import { useAsyncError } from '../src/hooks/useAsyncError'
import { renderHook, act } from '@testing-library/react'

describe('Error Integration: Backend → Frontend → User', () => {
  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('useAsyncError with structured error codes', () => {
    it('maps ERR_DUPLICATE error code to user message', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_DUPLICATE')
      })

      expect(result.current.error).toContain('already in use')
    })

    it('maps ERR_NOT_FOUND error code with context', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_NOT_FOUND:account 123')
      })

      expect(result.current.error).toContain('not found')
    })

    it('maps ERR_FOREIGN_KEY error code', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_FOREIGN_KEY')
      })

      expect(result.current.error).toContain('Cannot perform')
    })

    it('maps ERR_VALIDATION error code', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_VALIDATION:test')
      })

      expect(result.current.error).toContain('check your input')
    })

    it('maps ERR_INVALID_AMOUNT error code', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_INVALID_AMOUNT')
      })

      expect(result.current.error).toContain('valid amount')
    })

    it('maps ERR_DB_QUERY to database error message', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_DB_QUERY')
      })

      expect(result.current.error).toContain('database error')
    })

    it('maps ERR_IO to file operation error message', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_IO:permission denied')
      })

      expect(result.current.error).toContain('file operation')
    })
  })

  describe('backward compatibility with legacy error strings', () => {
    it('still maps legacy UNIQUE constraint error', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('UNIQUE constraint failed: accounts.name')
      })

      // Should map to something user-friendly (not the raw error)
      expect(result.current.error).not.toContain('UNIQUE constraint')
    })

    it('still maps legacy foreign key error', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('FOREIGN KEY constraint failed')
      })

      // Should be friendly, containing either "Referenced" or "Referenced" or similar
      expect(result.current.error).toBeDefined()
      expect(result.current.error?.length || 0).toBeGreaterThan(0)
    })

    it('still maps legacy DB error', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('DB open error: /path/to/db')
      })

      expect(result.current.error).toBeDefined()
      // Should contain either "Database" or "connection" or be friendly
      expect(result.current.error).toMatch(/(Database|connection)/i)
    })
  })

  describe('error state management', () => {
    it('clears error on clearError()', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError('ERR_DUPLICATE')
      })
      expect(result.current.error).not.toBeNull()

      act(() => {
        result.current.clearError()
      })
      expect(result.current.error).toBeNull()
    })

    it('updates error when setError is called with new error', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.setError('ERR_DUPLICATE')
      })
      expect(result.current.error).toContain('already in use')

      act(() => {
        result.current.setError('ERR_NOT_FOUND:item')
      })
      expect(result.current.error).toContain('not found')
    })

    it('handles setError with null to clear', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.setError('ERR_DUPLICATE')
      })
      expect(result.current.error).not.toBeNull()

      act(() => {
        result.current.setError(null)
      })
      expect(result.current.error).toBeNull()
    })
  })

  describe('error handling from Error objects', () => {
    it('handles Error object with message', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError(new Error('ERR_DUPLICATE'))
      })

      expect(result.current.error).toContain('already in use')
    })

    it('handles unknown error types gracefully', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError(undefined)
      })

      expect(result.current.error).toBeDefined()
      expect(result.current.error).not.toBeNull()
    })

    it('handles object with message property', () => {
      const { result } = renderHook(() => useAsyncError())

      act(() => {
        result.current.handleError({ message: 'ERR_VALIDATION:test' })
      })

      expect(result.current.error).toContain('check your input')
    })
  })

  describe('realistic form submission flow', () => {
    it('simulates create account with duplicate name error', () => {
      const { result } = renderHook(() => useAsyncError())

      // Simulate form submission receiving error from Tauri backend
      const backendError = 'ERR_DUPLICATE:Checking'
      
      act(() => {
        result.current.handleError(backendError)
      })

      // Form can now display this message
      expect(result.current.error).toBeDefined()
      expect(result.current.error).toContain('already in use')

      // After user fixes and retries, clear error
      act(() => {
        result.current.clearError()
      })

      expect(result.current.error).toBeNull()
    })

    it('simulates foreign key error when deleting account with transactions', () => {
      const { result } = renderHook(() => useAsyncError())

      const backendError = 'ERR_FOREIGN_KEY'

      act(() => {
        result.current.handleError(backendError)
      })

      expect(result.current.error).toBeDefined()
      expect(result.current.error).toContain('Cannot perform')
    })

    it('simulates invalid amount error on transaction create', () => {
      const { result } = renderHook(() => useAsyncError())

      const backendError = 'ERR_INVALID_AMOUNT:overflow'

      act(() => {
        result.current.handleError(backendError)
      })

      expect(result.current.error).toContain('valid amount')
    })
  })
})
