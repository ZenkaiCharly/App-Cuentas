import type { Currency, DateStr, Installment, Subscription } from '../db/types'
import { daysUntil } from './dates'
import { installmentSummary } from './installments'

export interface PaymentItem {
  kind: 'subscription' | 'installment'
  id: number
  name: string
  amount: number
  currency: Currency
  date: DateStr
  /** Negativo = vencido. */
  daysLeft: number
}

/** Próximos pagos (incluye vencidos) dentro de `days` días, del más urgente al más lejano. */
export function upcomingPayments(
  subs: Subscription[], insts: Installment[], today: DateStr, days = 30,
): PaymentItem[] {
  const items: PaymentItem[] = subs.filter((s) => !s.cancelled).map((s) => ({
    kind: 'subscription', id: s.id!, name: s.name, amount: s.amount, currency: s.currency,
    date: s.nextDate, daysLeft: daysUntil(s.nextDate, today),
  }))
  for (const i of insts) {
    const s = installmentSummary(i, today)
    if (s.nextDate) items.push({
      kind: 'installment', id: i.id!, name: i.name, amount: s.nextAmount, currency: i.currency,
      date: s.nextDate, daysLeft: daysUntil(s.nextDate, today),
    })
  }
  return items.filter((p) => p.daysLeft <= days).sort((a, b) => a.date.localeCompare(b.date))
}

/** Pagos vencidos o que vencen en los próximos 3 días. */
export const badgeCount = (items: PaymentItem[]): number => items.filter((p) => p.daysLeft <= 3).length
