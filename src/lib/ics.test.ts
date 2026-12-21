import { describe, expect, it } from 'vitest'
import { buildIcs, installmentEvent, rrule, subscriptionEvent } from './ics'
import { shortDate } from './dates'
import type { Installment, Subscription } from '../db/types'

const sub = (nextDate: string, day: number): Subscription =>
  ({ id: 1, name: 'Gym', amount: 1500000, currency: 'CRC', categoryId: 1, day, nextDate })
const inst = (paid: number, firstDate = '2026-01-31'): Installment =>
  ({ id: 2, name: 'TV', total: 100000, currency: 'CRC', categoryId: 1, count: 3, firstDate, paid })

describe('ics', () => {
  it('rrule: día fijo y día de fin de mes', () => {
    expect(rrule(15)).toBe('FREQ=MONTHLY;BYMONTHDAY=15')
    expect(rrule(28)).toBe('FREQ=MONTHLY;BYMONTHDAY=28')
    expect(rrule(31)).toBe('FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1')
    expect(rrule(30, 2)).toBe('FREQ=MONTHLY;BYMONTHDAY=28,29,30;BYSETPOS=-1;COUNT=2')
  })
  it('archivo: CRLF, evento de todo el día, alarma 9:00 del día anterior', () => {
    const out = buildIcs([subscriptionEvent(sub('2026-03-31', 31), '2026-03-01')], new Date('2026-03-01T15:00:00Z'))
    expect(out.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(out.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(out).toContain('DTSTAMP:20260301T150000Z')
    expect(out).toContain('DTSTART;VALUE=DATE:20260331')
    expect(out).toContain('UID:sub-1@cuentas')
    expect(out).toContain('TRIGGER:-PT15H')
    expect(out.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
  })
  it('escapa comas y punto y coma, y parte líneas largas', () => {
    const e = { ...subscriptionEvent(sub('2026-03-10', 10), '2026-03-01'), title: 'A, B; C', description: 'x'.repeat(200) }
    const out = buildIcs([e], new Date())
    expect(out).toContain('SUMMARY:A\\, B\\; C')
    expect(out.split('\r\n').every((l) => l.length <= 61)).toBe(true)
  })
  it('suscripción vencida: arranca en el próximo cobro futuro, conservando el día', () => {
    expect(subscriptionEvent(sub('2026-01-31', 31), '2026-03-10').start).toBe('2026-03-31')
    expect(subscriptionEvent(sub('2026-02-28', 31), '2026-03-10').start).toBe('2026-03-31') // fecha vencida recortada
    expect(subscriptionEvent(sub('2026-03-10', 10), '2026-03-10').start).toBe('2026-03-10')
  })
  it('cuotas: COUNT = cuotas restantes', () => {
    expect(installmentEvent(inst(0), '2026-01-01')).toMatchObject({ start: '2026-01-31', count: 3, day: 31 })
    expect(installmentEvent(inst(2), '2026-01-01')).toMatchObject({ start: '2026-03-31', count: 1 })
  })
  it('cuotas atrasadas no se recuerdan; sin cuotas futuras → null', () => {
    expect(installmentEvent(inst(0), '2026-02-15')).toMatchObject({ start: '2026-02-28', count: 2 })
    expect(installmentEvent(inst(0), '2026-04-01')).toBeNull()
    expect(installmentEvent(inst(3), '2026-01-01')).toBeNull()
  })
  it('shortDate', () => {
    expect(shortDate('2026-12-21')).toBe('21 dic')
    expect(shortDate('2027-01-05', true)).toBe('5 ene 2027')
  })
})
