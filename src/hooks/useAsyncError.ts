import { useState } from 'react'

/**
 * Custom hook for centralized error handling in async operations.
 * Provides error state management with user-friendly error message mapping.
 */
export function useAsyncError() {
  const [error, setError] = useState<string | null>(null)

  /**
   * Maps backend error messages to user-friendly messages.
   * Common database and API errors are translated to plain language.
   */
  function mapError(msg: string): string {
    if (!msg) return 'An unknown error occurred'

    // Foreign key constraints
    if (msg.includes('FOREIGN KEY constraint failed')) {
      return 'Referenced account or category not found'
    }
    if (msg.includes('Foreign key constraint failed')) {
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
