import type { Currency, Transaction } from '../db/types'

export const CURRENCIES: Currency[] = ['CRC', 'USD']

/** Saldo por moneda (sin convertir entre monedas). */
export function balanceByCurrency(txs: Transaction[]): Record<Currency, number> {
  const b = { CRC: 0, USD: 0 }
  for (const t of txs) b[t.currency] += t.type === 'income' ? t.amount : -t.amount
  return b
}

/** Ingresos y egresos de un mes ('YYYY-MM') por moneda. */
export function monthSummary(txs: Transaction[], month: string) {
  const s = { CRC: { income: 0, expense: 0 }, USD: { income: 0, expense: 0 } }
  for (const t of txs) if (t.date.startsWith(month)) s[t.currency][t.type] += t.amount
  return s
}

/** Egresos del mes por categoría en una moneda, de mayor a menor. */
export function expenseByCategory(txs: Transaction[], month: string, currency: Currency) {
  const m = new Map<number, number>()
  for (const t of txs)
    if (t.type === 'expense' && t.currency === currency && t.date.startsWith(month))
      m.set(t.categoryId, (m.get(t.categoryId) ?? 0) + t.amount)
  return [...m].map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount)
}
