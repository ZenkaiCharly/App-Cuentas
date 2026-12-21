import type { BackupData } from '../lib/backup'
import { nextDue, nextMonthDue, today } from '../lib/dates'
import { installmentAmount } from '../lib/installments'
import { db } from './db'
import type { Installment, Subscription } from './types'

// Ambas acciones releen el registro dentro de la transacción: si la pantalla estaba desactualizada
// (p. ej. doble toque), no hacen nada en vez de crear un egreso duplicado.

/** Crea el egreso de hoy y pasa la suscripción al cobro del mes siguiente. */
export const markSubscriptionPaid = (sub: Subscription) =>
  db.transaction('rw', db.subscriptions, db.transactions, async () => {
    const cur = await db.subscriptions.get(sub.id!)
    if (!cur || cur.nextDate !== sub.nextDate) return
    await db.transactions.add({
      type: 'expense', amount: cur.amount, currency: cur.currency,
      categoryId: cur.categoryId, date: today(), note: cur.name,
    })
    await db.subscriptions.update(cur.id!, { nextDate: nextMonthDue(cur.nextDate, cur.day) })
  })

/** Crea el egreso de la siguiente cuota y suma una cuota pagada. */
export const markInstallmentPaid = (inst: Installment) =>
  db.transaction('rw', db.installments, db.transactions, async () => {
    const cur = await db.installments.get(inst.id!)
    if (!cur || cur.paid !== inst.paid || cur.paid >= cur.count) return
    await db.transactions.add({
      type: 'expense', amount: installmentAmount(cur.total, cur.count, cur.paid), currency: cur.currency,
      categoryId: cur.categoryId, date: today(), note: `${cur.name} (cuota ${cur.paid + 1}/${cur.count})`,
    })
    await db.installments.update(cur.id!, { paid: cur.paid + 1 })
  })

export const readAll = async (): Promise<BackupData> => ({
  transactions: await db.transactions.toArray(),
  subscriptions: await db.subscriptions.toArray(),
  installments: await db.installments.toArray(),
  categories: await db.categories.toArray(),
  settings: await db.settings.toArray(),
})

/** Reemplaza TODO por el respaldo, en una sola transacción: si algo falla no se cambia nada. */
export const replaceAll = (d: BackupData) =>
  db.transaction('rw', [db.transactions, db.subscriptions, db.installments, db.categories, db.settings], async () => {
    await Promise.all([db.transactions, db.subscriptions, db.installments, db.categories, db.settings].map((t) => t.clear()))
    await db.categories.bulkAdd(d.categories)
    await db.transactions.bulkAdd(d.transactions)
    await db.subscriptions.bulkAdd(d.subscriptions)
    await db.installments.bulkAdd(d.installments)
    await db.settings.bulkAdd(d.settings)
  })

/** No pagar este mes: pasa al cobro siguiente SIN crear egreso y guarda el motivo. */
export const skipSubscription = (sub: Subscription, reason: string) =>
  db.transaction('rw', db.subscriptions, async () => {
    const cur = await db.subscriptions.get(sub.id!)
    if (!cur || cur.cancelled || cur.nextDate !== sub.nextDate) return
    await db.subscriptions.update(cur.id!, {
      nextDate: nextMonthDue(cur.nextDate, cur.day),
      skipped: [...(cur.skipped ?? []), { due: cur.nextDate, reason }],
    })
  })

/** Deja de pagarla pero conserva el registro y el motivo. */
export const cancelSubscription = (sub: Subscription, reason: string) =>
  db.subscriptions.update(sub.id!, { cancelled: { date: today(), reason } })

export const reactivateSubscription = (sub: Subscription) =>
  db.subscriptions.update(sub.id!, { cancelled: undefined, nextDate: nextDue(today(), sub.day) })
