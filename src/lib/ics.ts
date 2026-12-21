import type { DateStr, Installment, Subscription } from '../db/types'
import { installmentDate, nextDue } from './dates'
import { installmentSummary } from './installments'
import { formatMoney } from './money'

export interface IcsEvent {
  uid: string
  title: string
  description: string
  /** Primera fecha del recordatorio (ya con el día ajustado a meses cortos). */
  start: DateStr
  /** Día de cobro 1–31. */
  day: number
  /** Cantidad de repeticiones; sin valor = indefinido. */
  count?: number
}

const compact = (d: DateStr) => d.replaceAll('-', '')
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')
// Líneas de máx. 75 octetos; se parte a 60 caracteres por los acentos (2 octetos).
const fold = (line: string): string => (line.length <= 60 ? line : `${line.slice(0, 60)}\r\n ${fold(line.slice(60))}`)

/** Mensual; el día 29–31 cae el último día en meses cortos (BYSETPOS=-1 entre 28 y ese día). */
export function rrule(day: number, count?: number): string {
  const days = day > 28 ? Array.from({ length: day - 27 }, (_, i) => 28 + i).join(',') : String(day)
  return `FREQ=MONTHLY;BYMONTHDAY=${days}${day > 28 ? ';BYSETPOS=-1' : ''}${count ? `;COUNT=${count}` : ''}`
}

export function buildIcs(events: IcsEvent[], now: Date): string {
  const stamp = now.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cuentas//ES', 'CALSCALE:GREGORIAN']
  for (const e of events) {
    lines.push(
      'BEGIN:VEVENT', `UID:${e.uid}`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.start)}`, `RRULE:${rrule(e.day, e.count)}`,
      `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.description)}`,
      // Evento de todo el día = 00:00; 15 h antes = 9:00 del día anterior.
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:-PT15H', 'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

export function subscriptionEvent(s: Subscription, today: DateStr): IcsEvent {
  // Si está vencida, el recordatorio arranca en el siguiente cobro futuro.
  const start = s.nextDate >= today ? s.nextDate : nextDue(today, s.day)
  return {
    uid: `sub-${s.id}@cuentas`, title: `Pagar ${s.name}`, start, day: s.day,
    description: `${s.name}: ${formatMoney(s.amount, s.currency)} (suscripción mensual)`,
  }
}

/** Una cuota por mes hasta la última. null si ya no queda ninguna cuota futura. */
export function installmentEvent(i: Installment, today: DateStr): IcsEvent | null {
  const s = installmentSummary(i, today)
  if (!s.nextDate) return null
  let late = 0 // cuotas pendientes cuya fecha ya pasó: no se pueden recordar
  while (installmentDate(i.firstDate, i.paid + late) < today && i.paid + late < i.count) late++
  const count = s.remaining - late
  if (count <= 0) return null
  return {
    uid: `inst-${i.id}@cuentas`, title: `Cuota ${i.name}`, count,
    start: installmentDate(i.firstDate, i.paid + late), day: Number(i.firstDate.slice(8)),
    description: `${i.name}: cuota de ${formatMoney(s.perInstallment, i.currency)} (${i.count} cuotas, tasa 0)`,
  }
}
