import { describe, expect, it } from 'vitest'
import { daysUntil, installmentDate, nextDue, nextMonthDue } from './dates'
import { installmentAmount, installmentSummary } from './installments'
import { formatMoney, toCents } from './money'
import { badgeCount, upcomingPayments } from './payments'
import type { Installment, Subscription } from '../db/types'

describe('fechas', () => {
  it('día 31 en meses cortos cae el último día', () => {
    expect(nextDue('2026-02-10', 31)).toBe('2026-02-28')
    expect(nextDue('2028-02-10', 30)).toBe('2028-02-29') // bisiesto
    expect(nextDue('2026-04-01', 31)).toBe('2026-04-30')
  })
  it('nextDue: hoy cuenta, ayer pasa al mes siguiente', () => {
    expect(nextDue('2026-03-15', 15)).toBe('2026-03-15')
    expect(nextDue('2026-03-16', 15)).toBe('2026-04-15')
    expect(nextDue('2026-12-20', 5)).toBe('2027-01-05')
  })
  it('nextMonthDue conserva el día original', () => {
    const feb = nextMonthDue('2026-01-31', 31)
    expect(feb).toBe('2026-02-28')
    expect(nextMonthDue(feb, 31)).toBe('2026-03-31')
    expect(nextMonthDue('2026-12-15', 15)).toBe('2027-01-15')
  })
  it('daysUntil', () => {
    expect(daysUntil('2026-03-10', '2026-03-10')).toBe(0)
    expect(daysUntil('2026-03-09', '2026-03-10')).toBe(-1)
    expect(daysUntil('2026-04-01', '2026-03-31')).toBe(1)
  })
})

describe('cuotas', () => {
  it('la última cuota absorbe el redondeo y el total cuadra', () => {
    const parts = [0, 1, 2].map((i) => installmentAmount(100000, 3, i))
    expect(parts).toEqual([33333, 33333, 33334])
    expect(parts.reduce((a, b) => a + b)).toBe(100000)
  })
  const inst = (paid: number): Installment => ({
    name: 'TV', total: 100000, currency: 'CRC', categoryId: 1, count: 3, firstDate: '2026-01-31', paid,
  })
  it('resumen sin pagos', () => {
    const s = installmentSummary(inst(0), '2026-01-20')
    expect(s).toMatchObject({
      perInstallment: 33333, remaining: 3, balance: 100000, nextDate: '2026-01-31',
      lastDate: '2026-03-31', overdue: false, progress: 0,
    })
  })
  it('resumen con 2 pagadas: saldo = última cuota, fecha con clamp', () => {
    const s = installmentSummary(inst(2), '2026-03-01')
    expect(s).toMatchObject({ remaining: 1, balance: 33334, nextDate: '2026-03-31', nextAmount: 33334 })
  })
  it('resumen terminada', () => {
    const s = installmentSummary(inst(3), '2026-06-01')
    expect(s).toMatchObject({ remaining: 0, balance: 0, nextDate: null, overdue: false, progress: 1 })
  })
  it('fechas de cuotas con día 31', () => {
    expect([0, 1, 2].map((i) => installmentDate('2026-01-31', i))).toEqual(['2026-01-31', '2026-02-28', '2026-03-31'])
  })
  it('vencida si la próxima cuota ya pasó', () => {
    expect(installmentSummary(inst(0), '2026-02-01').overdue).toBe(true)
  })
})

describe('pagos próximos y badge', () => {
  const sub = (id: number, nextDate: string): Subscription => ({
    id, name: `s${id}`, amount: 1000, currency: 'USD', categoryId: 1, day: 10, nextDate,
  })
  const inst: Installment = { id: 9, name: 'c', total: 3000, currency: 'CRC', categoryId: 1, count: 3, firstDate: '2026-03-20', paid: 0 }
  const items = upcomingPayments(
    [sub(1, '2026-03-05'), sub(2, '2026-03-12'), sub(3, '2026-05-01')], [inst], '2026-03-10', 30,
  )
  it('ordena por fecha, incluye vencidos y excluye lo que pasa de 30 días', () => {
    expect(items.map((p) => p.name)).toEqual(['s1', 's2', 'c'])
    expect(items[0].daysLeft).toBe(-5)
  })
  it('badge: vencidos y vencen en ≤3 días', () => {
    expect(badgeCount(items)).toBe(2)
  })
})

describe('dinero', () => {
  it('toCents sin floats', () => {
    expect(toCents('1234,50')).toBe(123450)
    expect(() => toCents('1.005')).toThrow() // más de 2 decimales se rechaza
    expect(toCents('12.5')).toBe(1250)
    expect(toCents('7')).toBe(700)
    expect(() => toCents('abc')).toThrow()
  })
  it('formatMoney', () => {
    expect(formatMoney(123450, 'CRC')).toContain('₡')
    expect(formatMoney(123450, 'USD')).toMatch(/\$/)
  })
})
