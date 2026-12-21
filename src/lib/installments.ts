import type { DateStr, Installment } from '../db/types'
import { daysUntil, installmentDate } from './dates'

/** Monto de la cuota `index` (0 = primera); la última absorbe el redondeo para que el total cuadre. */
export function installmentAmount(total: number, count: number, index: number): number {
  const base = Math.floor(total / count)
  return index === count - 1 ? total - base * (count - 1) : base
}

export function installmentSummary(i: Installment, today: DateStr) {
  const remaining = i.count - i.paid
  const done = remaining === 0
  const paidAmount = i.total - Array.from({ length: remaining }, (_, k) =>
    installmentAmount(i.total, i.count, i.paid + k)).reduce((a, b) => a + b, 0)
  const nextDate = done ? null : installmentDate(i.firstDate, i.paid)
  return {
    perInstallment: Math.floor(i.total / i.count),
    paid: i.paid,
    remaining,
    balance: i.total - paidAmount,
    nextDate,
    nextAmount: done ? 0 : installmentAmount(i.total, i.count, i.paid),
    lastDate: installmentDate(i.firstDate, i.count - 1),
    overdue: nextDate !== null && daysUntil(nextDate, today) < 0,
    progress: i.paid / i.count,
  }
}
