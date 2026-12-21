import { describe, expect, it } from 'vitest'
import { balanceByCurrency, expenseByCategory, monthSummary } from './summary'
import { centsToInput, toCents } from './money'
import { currentMonth, monthLabel, shiftMonth } from './dates'
import type { Transaction } from '../db/types'

const tx = (type: 'income' | 'expense', amount: number, currency: 'CRC' | 'USD', categoryId: number, date: string): Transaction =>
  ({ type, amount, currency, categoryId, date, note: '' })

const txs = [
  tx('income', 500000, 'CRC', 7, '2026-03-01'),
  tx('expense', 120000, 'CRC', 1, '2026-03-05'),
  tx('expense', 30000, 'CRC', 2, '2026-03-06'),
  tx('expense', 50000, 'CRC', 1, '2026-02-28'),
  tx('income', 10000, 'USD', 8, '2026-03-02'),
  tx('expense', 2500, 'USD', 4, '2026-03-03'),
]

describe('resumen', () => {
  it('saldo por moneda sin mezclar', () => {
    expect(balanceByCurrency(txs)).toEqual({ CRC: 500000 - 120000 - 30000 - 50000, USD: 7500 })
  })
  it('ingresos vs egresos del mes', () => {
    expect(monthSummary(txs, '2026-03')).toEqual({
      CRC: { income: 500000, expense: 150000 }, USD: { income: 10000, expense: 2500 },
    })
  })
  it('egresos por categoría, mayor primero, sólo ese mes y moneda', () => {
    expect(expenseByCategory(txs, '2026-03', 'CRC')).toEqual([
      { categoryId: 1, amount: 120000 }, { categoryId: 2, amount: 30000 },
    ])
  })
})

describe('meses y montos', () => {
  it('shiftMonth cruza el año', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2026-01', -1)).toBe('2025-12')
    expect(shiftMonth('2026-03', 0)).toBe('2026-03')
  })
  it('monthLabel y currentMonth', () => {
    expect(monthLabel('2026-03')).toBe('marzo 2026')
    expect(currentMonth()).toMatch(/^\d{4}-\d{2}$/)
  })
  it('centsToInput ida y vuelta', () => {
    expect(centsToInput(123450)).toBe('1234.50')
    expect(centsToInput(5)).toBe('0.05')
    expect(toCents(centsToInput(123405))).toBe(123405)
  })
})
