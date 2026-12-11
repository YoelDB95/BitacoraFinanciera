import { describe, it, expect } from 'vitest'
import {
  formatCurrency,
  formatDate,
  formatMonth,
  shiftMonth,
  toInputDate,
  toInputMonth,
  parseAmount,
} from './format.js'

describe('format', () => {
  it('handles edge cases correctly', () => {
    expect(formatCurrency(0)).toBeTruthy()
    expect(formatDate('not-a-date')).toBe('not-a-date')
    expect(parseAmount('abc')).toBe(0)
    const date = new Date('2026-10-16T12:00:00Z')
    const result = toInputDate(date)
    expect(result).toBe('2026-10-16')
  })

  it('formats month values', () => {
    expect(toInputMonth(new Date('2026-10-16T12:00:00Z'))).toBe('2026-10')
    expect(formatMonth('2026-10')).toContain('2026')
    expect(formatMonth('2026-13')).toBe('2026-13')
  })

  it('shifts months across year boundaries', () => {
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-11', 2)).toBe('2027-01')
    expect(shiftMonth('2026-07')).toBe('2026-07')
    expect(shiftMonth('nope', 1)).toBe('nope')
  })
})
