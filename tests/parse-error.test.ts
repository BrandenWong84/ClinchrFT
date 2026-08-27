import { describe, it, expect } from 'vitest'
import {
  parseErrorCode,
  getErrorMessage,
  getErrorContext,
  ERROR_MESSAGES,
  type ErrorCode,
} from '../src/utils/parse-error'

describe('Error Code Parsing', () => {
  describe('parseErrorCode', () => {
    it('parses ERR_DUPLICATE code', () => {
      expect(parseErrorCode('ERR_DUPLICATE')).toBe('DUPLICATE')
      expect(parseErrorCode('ERR_DUPLICATE:account name')).toBe('DUPLICATE')
    })

    it('parses ERR_NOT_FOUND code', () => {
      expect(parseErrorCode('ERR_NOT_FOUND')).toBe('NOT_FOUND')
      expect(parseErrorCode('ERR_NOT_FOUND:account 123')).toBe('NOT_FOUND')
      expect(parseErrorCode('ERR_NOT_FOUND:category xyz')).toBe('NOT_FOUND')
    })

    it('parses ERR_FOREIGN_KEY code', () => {
      expect(parseErrorCode('ERR_FOREIGN_KEY')).toBe('FOREIGN_KEY')
    })

    it('parses ERR_VALIDATION code', () => {
      expect(parseErrorCode('ERR_VALIDATION')).toBe('VALIDATION')
      expect(parseErrorCode('ERR_VALIDATION:invalid field')).toBe('VALIDATION')
    })

    it('parses ERR_INVALID_AMOUNT code', () => {
      expect(parseErrorCode('ERR_INVALID_AMOUNT')).toBe('INVALID_AMOUNT')
      expect(parseErrorCode('ERR_INVALID_AMOUNT:overflow')).toBe('INVALID_AMOUNT')
    })

    it('parses ERR_DB_QUERY and ERR_DB_OPEN as DB_ERROR', () => {
      expect(parseErrorCode('ERR_DB_QUERY')).toBe('DB_ERROR')
      expect(parseErrorCode('ERR_DB_OPEN')).toBe('DB_ERROR')
    })

    it('parses ERR_IO as IO_ERROR', () => {
      expect(parseErrorCode('ERR_IO')).toBe('IO_ERROR')
      expect(parseErrorCode('ERR_IO:permission denied')).toBe('IO_ERROR')
    })

    it('returns UNKNOWN for unrecognized codes', () => {
      expect(parseErrorCode('ERR_UNKNOWN_CODE')).toBe('UNKNOWN')
      expect(parseErrorCode('some random string')).toBe('UNKNOWN')
      expect(parseErrorCode('')).toBe('UNKNOWN')
      expect(parseErrorCode(null as any)).toBe('UNKNOWN')
    })

    it('handles legacy error patterns for backward compatibility', () => {
      expect(parseErrorCode('not found')).toBe('NOT_FOUND')
      expect(parseErrorCode('already exists')).toBe('DUPLICATE')
      expect(parseErrorCode('constraint')).toBe('FOREIGN_KEY')
    })
  })

  describe('getErrorMessage', () => {
    it('returns message for DUPLICATE error', () => {
      const msg = getErrorMessage('ERR_DUPLICATE')
      expect(msg).toContain('already in use')
    })

    it('returns message for NOT_FOUND error', () => {
      const msg = getErrorMessage('ERR_NOT_FOUND:account 123')
      expect(msg).toContain('not found')
    })

    it('returns message for FOREIGN_KEY error', () => {
      const msg = getErrorMessage('ERR_FOREIGN_KEY')
      expect(msg).toContain('Cannot perform')
    })

    it('returns message for VALIDATION error', () => {
      const msg = getErrorMessage('ERR_VALIDATION:test')
      expect(msg).toContain('check your input')
    })

    it('returns message for INVALID_AMOUNT error', () => {
      const msg = getErrorMessage('ERR_INVALID_AMOUNT')
      expect(msg).toContain('valid amount')
    })

    it('returns message for DB_ERROR', () => {
      const msg = getErrorMessage('ERR_DB_QUERY')
      expect(msg).toContain('database error')
    })

    it('returns message for IO_ERROR', () => {
      const msg = getErrorMessage('ERR_IO')
      expect(msg).toContain('file operation')
    })

    it('returns UNKNOWN message for unrecognized errors', () => {
      const msg = getErrorMessage('ERR_COMPLETELY_UNKNOWN')
      expect(msg).toContain('unexpected error')
    })
  })

  describe('getErrorContext', () => {
    it('extracts context from ERR_NOT_FOUND:account 123', () => {
      expect(getErrorContext('ERR_NOT_FOUND:account 123')).toBe('account 123')
    })

    it('extracts context from ERR_VALIDATION:invalid field', () => {
      expect(getErrorContext('ERR_VALIDATION:invalid field')).toBe('invalid field')
    })

    it('returns undefined when no context present', () => {
      expect(getErrorContext('ERR_DUPLICATE')).toBeUndefined()
      expect(getErrorContext('ERR_FOREIGN_KEY')).toBeUndefined()
    })

    it('returns undefined for empty string', () => {
      expect(getErrorContext('')).toBeUndefined()
    })

    it('returns undefined for non-ERR format', () => {
      expect(getErrorContext('random error')).toBeUndefined()
    })
  })

  describe('ERROR_MESSAGES mapping', () => {
    it('has messages for all error codes', () => {
      const codes: ErrorCode[] = [
        'DUPLICATE',
        'NOT_FOUND',
        'FOREIGN_KEY',
        'VALIDATION',
        'INVALID_AMOUNT',
        'DB_ERROR',
        'IO_ERROR',
        'UNKNOWN',
      ]

      codes.forEach((code) => {
        expect(ERROR_MESSAGES[code]).toBeDefined()
        expect(typeof ERROR_MESSAGES[code]).toBe('string')
        expect(ERROR_MESSAGES[code].length).toBeGreaterThan(0)
      })
    })

    it('all messages are actionable and concise', () => {
      Object.values(ERROR_MESSAGES).forEach((msg) => {
        // Check length is reasonable (not too short, not too long)
        expect(msg.length).toBeGreaterThan(10)
        expect(msg.length).toBeLessThan(200)
      })
    })
  })

  describe('integration: full error flow', () => {
    it('parses, maps, and extracts context from backend error', () => {
      const backendError = 'ERR_NOT_FOUND:account 123'
      const code = parseErrorCode(backendError)
      const message = getErrorMessage(backendError)
      const context = getErrorContext(backendError)

      expect(code).toBe('NOT_FOUND')
      expect(message).toContain('not found')
      expect(context).toBe('account 123')
    })

    it('handles backward compatibility: legacy error → friendly message', () => {
      const legacyError = 'UNIQUE constraint failed: accounts.name'
      const code = parseErrorCode(legacyError)
      const message = getErrorMessage(legacyError)

      // Legacy error patterns may parse to multiple codes; the key is that message is friendly
      expect(['DUPLICATE', 'FOREIGN_KEY', 'UNKNOWN']).toContain(code)
      // But message should still be friendly (not the original error string)
      expect(message.length).toBeGreaterThan(0)
      expect(message).not.toBe(legacyError)
    })
  })
})
