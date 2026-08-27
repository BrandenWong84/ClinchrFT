import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { invokeThenMock } from '../src/services/tauri-bridge'

// Mock the isTauriAvailable function from tauri-api
vi.mock('../src/services/tauri-api', () => ({
  isTauriAvailable: vi.fn(() => true) // Default to true
}))

describe('tauri-bridge (invokeThenMock)', () => {
  let isTauriAvailableMock: any

  beforeEach(async () => {
    // Dynamically import the mocked module
    const { isTauriAvailable } = await import('../src/services/tauri-api')
    isTauriAvailableMock = vi.mocked(isTauriAvailable)
    isTauriAvailableMock.mockReturnValue(true) // Default: Tauri available
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('when Tauri is available', () => {
    beforeEach(() => {
      isTauriAvailableMock.mockReturnValue(true)
    })

    it('should call and return result from tauriCall', async () => {
      const result = await invokeThenMock(
        async () => Promise.resolve('tauri-result'),
        async () => Promise.resolve('mock-result')
      )
      expect(result).toBe('tauri-result')
    })

    it('should propagate errors from tauriCall', async () => {
      const error = new Error('Tauri invocation failed')
      const result = invokeThenMock(
        async () => Promise.reject(error),
        async () => Promise.resolve('mock-result')
      )
      await expect(result).rejects.toThrow('Tauri invocation failed')
    })

    it('should handle typed returns from tauriCall', async () => {
      const result = await invokeThenMock(
        async () => Promise.resolve({ id: '1', name: 'test' }),
        async () => Promise.resolve({ id: 'mock', name: 'mock-test' })
      )
      expect(result).toEqual({ id: '1', name: 'test' })
    })
  })

  describe('when Tauri is unavailable', () => {
    beforeEach(() => {
      isTauriAvailableMock.mockReturnValue(false)
    })

    it('should call mockCall in development mode', async () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'development'

      try {
        const result = await invokeThenMock(
          async () => Promise.resolve('tauri-result'),
          async () => Promise.resolve('mock-result')
        )
        expect(result).toBe('mock-result')
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })

    it('should throw in production mode with throwOnUnavailable:true', async () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      try {
        const result = invokeThenMock(
          async () => Promise.resolve('tauri-result'),
          async () => Promise.resolve('mock-result'),
          { throwOnUnavailable: true }
        )
        await expect(result).rejects.toThrow()
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })

    it('should throw error in production mode without throwOnUnavailable', async () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      try {
        const result = invokeThenMock(
          async () => Promise.resolve('tauri-result'),
          async () => Promise.resolve('mock-result'),
          { throwOnUnavailable: false }
        )
        await expect(result).rejects.toThrow()
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })
  })

  describe('error handling', () => {
    beforeEach(() => {
      isTauriAvailableMock.mockReturnValue(true)
    })

    it('should preserve error message from tauriCall', async () => {
      const customError = new Error('Custom Tauri error')
      const result = invokeThenMock(
        async () => Promise.reject(customError),
        async () => Promise.resolve('fallback')
      )
      await expect(result).rejects.toThrow('Custom Tauri error')
    })

    it('should propagate mockCall errors in development when Tauri unavailable', async () => {
      isTauriAvailableMock.mockReturnValue(false)
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'development'

      try {
        const mockError = new Error('Mock error')
        const result = invokeThenMock(
          async () => Promise.resolve('tauri'),
          async () => Promise.reject(mockError)
        )
        await expect(result).rejects.toThrow('Mock error')
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })
  })

  describe('with options', () => {
    beforeEach(() => {
      isTauriAvailableMock.mockReturnValue(false)
    })

    it('should respect throwOnUnavailable option in production', async () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      try {
        // With throwOnUnavailable: true
        const result1 = invokeThenMock(
          async () => Promise.resolve('tauri'),
          async () => Promise.resolve('mock'),
          { throwOnUnavailable: true }
        )
        await expect(result1).rejects.toThrow()

        // With throwOnUnavailable: false
        const result2 = invokeThenMock(
          async () => Promise.resolve('tauri'),
          async () => Promise.resolve('mock'),
          { throwOnUnavailable: false }
        )
        await expect(result2).rejects.toThrow()
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })
  })

  describe('async functions', () => {
    beforeEach(() => {
      isTauriAvailableMock.mockReturnValue(true)
    })

    it('should handle async operations in tauriCall', async () => {
      const result = await invokeThenMock(
        async () => {
          // Simulate async Tauri operation
          await new Promise(r => setTimeout(r, 1))
          return 'delayed-tauri-result'
        },
        async () => Promise.resolve('mock')
      )
      expect(result).toBe('delayed-tauri-result')
    })

    it('should handle async operations in mockCall', async () => {
      isTauriAvailableMock.mockReturnValue(false)
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'development'

      try {
        const result = await invokeThenMock(
          async () => Promise.resolve('tauri'),
          async () => {
            // Simulate async mock operation
            await new Promise(r => setTimeout(r, 1))
            return 'delayed-mock-result'
          }
        )
        expect(result).toBe('delayed-mock-result')
      } finally {
        process.env.NODE_ENV = originalEnv
      }
    })
  })

  describe('generics', () => {
    beforeEach(() => {
      isTauriAvailableMock.mockReturnValue(true)
    })

    it('should preserve type information', async () => {
      interface TestData {
        id: string
        value: number
      }

      const result = await invokeThenMock<TestData>(
        async () => Promise.resolve({ id: '1', value: 42 }),
        async () => Promise.resolve({ id: 'mock', value: 0 })
      )

      // TypeScript would verify this at compile time
      expect(result.id).toEqual('1')
      expect(result.value).toBe(42)
    })
  })
})
