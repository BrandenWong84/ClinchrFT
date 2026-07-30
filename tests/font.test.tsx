import { test, expect } from 'vitest'
import fs from 'fs'
import path from 'path'

test('document body font-family includes Segoe UI', () => {
  const cssPath = path.resolve(__dirname, '../src/styles.css')
  const css = fs.readFileSync(cssPath, 'utf8')
  const style = document.createElement('style')
  style.textContent = css
  document.head.appendChild(style)

  const ff = getComputedStyle(document.body).fontFamily
  expect(ff).toContain('Segoe UI')
})
