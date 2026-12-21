import { addMonths, differenceInCalendarDays, format, getDaysInMonth, parseISO } from 'date-fns'
import { es } from 'date-fns/locale'
import type { DateStr } from '../db/types'

// Todo en hora local del dispositivo (Costa Rica no tiene horario de verano). Nunca toISOString.
export const fmt = (d: Date): DateStr => format(d, 'yyyy-MM-dd')
export const today = (): DateStr => fmt(new Date())

/** Fecha de cobro del mes de `ref`; el día 29–31 cae el último día en meses cortos. */
const dueIn = (ref: Date, day: number): DateStr =>
  fmt(new Date(ref.getFullYear(), ref.getMonth(), Math.min(day, getDaysInMonth(ref))))

/** Primer cobro con ese día de mes que sea >= `from`. */
export function nextDue(from: DateStr, day: number): DateStr {
  const d = parseISO(from)
  const thisMonth = dueIn(d, day)
  return thisMonth >= from ? thisMonth : dueIn(addMonths(d, 1), day)
}

/** Cobro del mes siguiente al de `date`, conservando el día original (31 ene → 28 feb → 31 mar). */
export const nextMonthDue = (date: DateStr, day: number): DateStr =>
  dueIn(addMonths(parseISO(date), 1), day)

/** Fecha de la cuota `index` (0 = primera). */
export function installmentDate(firstDate: DateStr, index: number): DateStr {
  const first = parseISO(firstDate)
  return dueIn(addMonths(first, index), first.getDate())
}

/** Días de `date` respecto a `from`: negativo = ya pasó. */
export const daysUntil = (date: DateStr, from: DateStr): number =>
  differenceInCalendarDays(parseISO(date), parseISO(from))

export const currentMonth = (): string => today().slice(0, 7)
export const shiftMonth = (month: string, n: number): string => fmt(addMonths(parseISO(`${month}-01`), n)).slice(0, 7)
export const monthLabel = (month: string): string => format(parseISO(`${month}-01`), 'LLLL yyyy', { locale: es })

/** "21 dic" (o "21 dic 2026" con year). */
export const shortDate = (d: DateStr, year = false): string =>
  format(parseISO(d), year ? 'd MMM yyyy' : 'd MMM', { locale: es })
