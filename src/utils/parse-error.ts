/**
 * Frontend error code parsing and message mapping.
 * 
 * Converts structured backend error codes ("ERR_*:...") to user-friendly messages.
 * This enables form components to provide specific, actionable guidance per error type.
 */

/**
 * Error codes returned by the backend in "ERR_CODE:optional_details" format.
 * Examples: "ERR_DUPLICATE", "ERR_NOT_FOUND:account 123", "ERR_FOREIGN_KEY"
 */
export type ErrorCode = 
  | 'DUPLICATE'
  | 'NOT_FOUND'
  | 'FOREIGN_KEY'
  | 'VALIDATION'
  | 'INVALID_AMOUNT'
  | 'DB_ERROR'
  | 'IO_ERROR'
  | 'UNKNOWN'

/**
 * Maps error codes to user-friendly messages.
 * Each message should be concise, actionable, and suggest a remedy when possible.
 */
export const ERROR_MESSAGES: Record<ErrorCode, string> = {
  DUPLICATE: 'This name is already in use. Please choose a different name.',
  NOT_FOUND: 'The requested item was not found. It may have been deleted.',
  FOREIGN_KEY: 'Cannot perform this action because other records depend on this item. Delete related items first.',
  VALIDATION: 'Please check your input and try again.',
  INVALID_AMOUNT: 'Please enter a valid amount (e.g., 10.50 or -5.00).',
  DB_ERROR: 'A database error occurred. Please try again or contact support.',
  IO_ERROR: 'A file operation failed. Please check file permissions and available disk space.',
  UNKNOWN: 'An unexpected error occurred. Please try again.',
}

/**
 * Parses a backend error string to extract the error code.
 * 
 * Format: "ERR_CODE:optional_details"
 * Examples:
 *   "ERR_DUPLICATE" → "DUPLICATE"
 *   "ERR_NOT_FOUND:account 123" → "NOT_FOUND"
 *   "ERR_FOREIGN_KEY" → "FOREIGN_KEY"
 *   "ERR_VALIDATION:custom message" → "VALIDATION"
 * 
 * If the string doesn't match the "ERR_*" format, returns "UNKNOWN".
 */
export function parseErrorCode(msg: string): ErrorCode {
  if (!msg || typeof msg !== 'string') {
    return 'UNKNOWN'
  }

  // Extract the error code from "ERR_CODE:..." format
  const match = msg.match(/^ERR_([A-Z_]+)/)
  if (!match) {
    // Fallback: try to detect common patterns in case format changed
    if (msg.includes('DUPLICATE') || msg.includes('already exists')) return 'DUPLICATE'
    if (msg.includes('not found')) return 'NOT_FOUND'
    if (msg.includes('FOREIGN_KEY') || msg.includes('constraint')) return 'FOREIGN_KEY'
    if (msg.includes('VALIDATION')) return 'VALIDATION'
    if (msg.includes('amount')) return 'INVALID_AMOUNT'
    if (msg.includes('database') || msg.includes('DB')) return 'DB_ERROR'
    if (msg.includes('file') || msg.includes('IO')) return 'IO_ERROR'
    return 'UNKNOWN'
  }

  const codeStr = match[1] // e.g., "DUPLICATE", "NOT_FOUND", etc.

  // Map to ErrorCode type
  switch (codeStr) {
    case 'DUPLICATE':
      return 'DUPLICATE'
    case 'NOT_FOUND':
      return 'NOT_FOUND'
    case 'FOREIGN_KEY':
      return 'FOREIGN_KEY'
    case 'VALIDATION':
      return 'VALIDATION'
    case 'INVALID_AMOUNT':
      return 'INVALID_AMOUNT'
    case 'DB_QUERY':
    case 'DB_OPEN':
      return 'DB_ERROR'
    case 'IO':
      return 'IO_ERROR'
    default:
      return 'UNKNOWN'
  }
}

/**
 * Gets a user-friendly error message for a backend error string.
 * Combines parsing and message lookup into a single function.
 * 
 * @param errorString - Backend error string in "ERR_*:..." format or legacy format
 * @returns User-friendly message
 */
export function getErrorMessage(errorString: string): string {
  const code = parseErrorCode(errorString)
  return ERROR_MESSAGES[code]
}

/**
 * Extracts optional context details from a backend error string.
 * 
 * Format: "ERR_CODE:optional_details"
 * Examples:
 *   "ERR_NOT_FOUND:account 123" → "account 123"
 *   "ERR_DUPLICATE" → undefined
 * 
 * @param errorString - Backend error string
 * @returns Context details if present, undefined otherwise
 */
export function getErrorContext(errorString: string): string | undefined {
  const match = errorString.match(/^ERR_[A-Z_]+:(.+)/)
  return match ? match[1] : undefined
}
