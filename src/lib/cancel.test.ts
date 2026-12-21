import { describe, expect, it } from 'vitest'
import { badgeCount, upcomingPayments } from './payments'
import { buildBackup, parseBackup, type BackupData } from './backup'
import type { Subscription } from '../db/types'

const s = (id: number, extra: Partial<Subscription> = {}): Subscription =>
  ({ id, name: `s${id}`, amount: 1000, currency: 'CRC', categoryId: 1, day: 10, nextDate: '2026-03-05', ...extra })

describe('suscripciones canceladas y omitidas', () => {
  it('una cancelada no sale en pagos próximos ni cuenta en el badge', () => {
    const subs = [s(1), s(2, { cancelled: { date: '2026-03-01', reason: 'ya no la uso' } })]
    const items = upcomingPayments(subs, [], '2026-03-10', 30)
    expect(items.map((i) => i.name)).toEqual(['s1'])
    expect(badgeCount(items)).toBe(1)
  })
  it('el respaldo conserva los motivos y valida su forma', () => {
    const d: BackupData = {
      categories: [{ id: 1, name: 'Casa' }], transactions: [], installments: [], settings: [],
      subscriptions: [s(1, { skipped: [{ due: '2026-02-10', reason: 'sin plata' }], cancelled: { date: '2026-03-01', reason: 'muy cara' } })],
    }
    expect(parseBackup(buildBackup(d, new Date()))).toEqual(d)
    d.subscriptions[0].cancelled = { date: 'ayer', reason: 'x' }
    expect(() => parseBackup(buildBackup(d, new Date()))).toThrow('subscriptions')
  })
})
