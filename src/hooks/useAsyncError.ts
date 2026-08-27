import { useState } from 'react'
import { getErrorMessage } from '../utils/parse-error'

/**
 * Custom hook for centralized error handling in async operations.
 * Provides error state management with user-friendly error message mapping.
 * 
 * Maps structured backend error codes ("ERR_*:...") to localized user messages.
 * Fallback to legacy error string patterns for backward compatibility.
 */
export function useAsyncError() {
  const [error, setError] = useState<string | null>(null)

  /**
   * Maps backend error messages to user-friendly messages.
   * First tries to parse structured error codes ("ERR_*:..." format).
   * Falls back to legacy error pattern matching for backward compatibility.
   */
  function mapError(msg: string): string {
    if (!msg) return 'An unknown error occurred'

    // Try new structured error code format (ERR_*:...)
    try {
      const friendlyMsg = getErrorMessage(msg)
      if (friendlyMsg !== 'An unexpected error occurred') {
        // getErrorMessage succeeded; use it unless it fell back to UNKNOWN
        return friendlyMsg
      }
    } catch (e) {
      // getErrorMessage threw; fall through to legacy patterns
    }

    // Legacy error pattern matching (for backward compatibility)
    // Foreign key constraints
    if (msg.includes('FOREIGN KEY constraint failed') || msg.includes('Foreign key constraint failed')) {
      return 'Referenced account or category not found'
    }

    // Unique constraints
    if (msg.includes('UNIQUE constraint failed')) {
      return 'This item already exists'
    }

    // Database connection errors
    if (msg.includes('DB open error') || msg.includes('database')) {
      return 'Database connection failed'
    }

    // Network errors
    if (msg.includes('Network error') || msg.includes('network')) {
      return 'Unable to reach backend'
    }

    // Tauri command errors
    if (msg.includes('command not found')) {
      return 'Operation not supported'
    }

    // Empty/invalid input
    if (msg.includes('empty') || msg.includes('required')) {
      return msg
    }

    // Invalid amount/money
    if (msg.includes('Invalid amount')) {
      return msg
    }

    // Pass through if it's already user-friendly
    return msg
  }

  /**
   * Handles an error (caught from try/catch or callback).
   * Extracts message from Error object or converts to string.
   */
  function handleError(err: unknown) {
    let msg = 'An unknown error occurred'
    if (err instanceof Error) {
      msg = err.message
    } else if (typeof err === 'string') {
      msg = err
    } else if (err && typeof err === 'object' && 'message' in err) {
      msg = String((err as any).message)
    } else {
      msg = String(err)
    }
    setError(mapError(msg))
  }

  /**
   * Clears the current error.
   */
  function clearError() {
    setError(null)
  }

  return {
    error,
    setError: (msg: string | null) => setError(msg ? mapError(msg) : null),
    handleError,
    clearError,
  }
}
