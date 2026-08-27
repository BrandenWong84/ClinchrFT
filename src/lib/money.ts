export function centsToDollars(cents: number): string {
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  const dollars = Math.floor(abs / 100)
  const remainder = (abs % 100).toString().padStart(2, '0')
  return `${sign}${dollars}.${remainder}`
}

/**
 * Converts a dollar string to cents (integer representation).
 * Validates input format to prevent silent NaN results.
 * 
 * Valid formats:
 *   "100"        → 10000
 *   "50.25"      → 5025
 *   "-50.25"     → -5025
 *   "0.01"       → 1
 *   "1000000"    → 100000000
 * 
 * Invalid formats throw an Error:
 *   "abc.12"     → Invalid amount
 *   "100.999"    → Invalid amount (too many decimal places)
 *   ".50"        → Invalid amount (no leading digit)
 *   "$100"       → Invalid amount (currency symbol)
 *   ""           → Invalid amount (empty)
 */
export function dollarsToCents(amount: string): number {
  const normalized = amount.trim()
  
  // Validate format: optional negative sign, digits, optional decimal with 1-2 digits
  const validFormat = /^-?\d+(\.\d{1,2})?$/
  if (!validFormat.test(normalized)) {
    throw new Error(`Invalid amount: "${amount}"`)
  }
  
  const negative = normalized.startsWith('-')
  const parts = normalized.replace('-', '').split('.')
  const dollars = parseInt(parts[0] || '0', 10)
  const cents = parts[1] ? parts[1].padEnd(2, '0').slice(0, 2) : '00'
  return (negative ? -1 : 1) * (dollars * 100 + parseInt(cents, 10))
}
