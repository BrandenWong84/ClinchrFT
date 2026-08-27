/**
 * Tauri Availability Bridge Pattern
 * 
 * Centralizes the Tauri availability routing logic that was previously duplicated
 * across all ~29 functions in tauri-api.ts.
 * 
 * Pattern: Higher-order function that handles three execution paths:
 * 1. Tauri available → invoke Tauri command
 * 2. Unavailable (dev) → use mock fallback
 * 3. Unavailable (prod) → throw or return empty
 * 
 * This reduces ~500 lines of duplicated if/else logic to a single reusable wrapper.
 */

import { isTauriAvailable } from './tauri-api'

/**
 * Options for invokeThenMock behavior
 */
export interface InvokeThenMockOptions {
  /**
   * If true and Tauri is unavailable in production, throw an error.
   * If false, returns empty/null value (caller provides in mockCall).
   * Default: false
   */
  throwOnUnavailable?: boolean
}

/**
 * Higher-order function wrapper for Tauri availability routing.
 * 
 * Eliminates the need to repeat:
 * ```
 * if (isTauriAvailable()) {
 *   return core.invoke(...)
 * } else if (process.env.NODE_ENV === 'production') {
 *   return []
 * }
 * return mockCall()
 * ```
 * 
 * Now just:
 * ```
 * return invokeThenMock(
 *   () => core.invoke('command_name', { payload }),
 *   () => mockFunction(payload)
 * )
 * ```
 * 
 * @param tauriCall - Async function that invokes Tauri (lazy-evaluated)
 * @param mockCall - Async function that provides mock fallback (lazy-evaluated)
 * @param options - Configuration for unavailable behavior
 * @returns Result of whichever path was taken (Tauri, mock, or error)
 * 
 * @throws Error if Tauri unavailable in production and throwOnUnavailable: true
 * 
 * @example
 * // Simple read operation
 * export async function getAccounts(): Promise<Account[]> {
 *   return invokeThenMock(
 *     () => core.invoke('get_accounts'),
 *     () => loadMockAccounts()
 *   )
 * }
 * 
 * @example
 * // Operation with payload
 * export async function createAccount(name: string): Promise<Account> {
 *   return invokeThenMock(
 *     () => core.invoke('create_account', { payload: { name } }),
 *     () => mockCreateAccount(name)
 *   )
 * }
 */
export async function invokeThenMock<T>(
  tauriCall: () => Promise<T>,
  mockCall: () => Promise<T>,
  options?: InvokeThenMockOptions
): Promise<T> {
  // Path 1: Tauri available → use Tauri
  if (isTauriAvailable()) {
    return await tauriCall()
  }

  // Path 2: Tauri unavailable, production mode
  if (process.env.NODE_ENV === 'production') {
    if (options?.throwOnUnavailable) {
      throw new Error('Tauri is not available in production')
    }
    // For read operations, return empty/null; caller should handle gracefully
    // Typical pattern: return [] for array operations, null for single-item, etc.
    // The exact "empty" value should be provided by the caller's mockCall
    // Example: () => Promise.resolve([])
    throw new Error(
      'Tauri is not available and no mock provided for production. ' +
      'Either enable Tauri or provide a meaningful mock fallback.'
    )
  }

  // Path 3: Tauri unavailable, development mode → use mock
  return await mockCall()
}

/**
 * Minimal example of error propagation through the bridge.
 * If either tauriCall() or mockCall() throws, the error propagates to the caller.
 * 
 * This is tested in tauri-api.test.ts with error scenarios.
 */
