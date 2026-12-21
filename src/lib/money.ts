import type { Currency } from '../db/types'

/** "1234,50" o "1234.5" → 123450 céntimos, sin pasar por floats. */
export function toCents(input: string): number {
  const m = input.trim().match(/^(\d+)(?:[.,](\d{0,2}))?$/)
  if (!m) throw new Error(`Monto inválido: "${input}"`)
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
}

export const formatMoney = (cents: number, currency: Currency): string =>
  new Intl.NumberFormat('es-CR', { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).format(cents / 100)

/** 123450 → "1234.50" (para precargar el campo de monto al editar). */
export const centsToInput = (c: number): string => `${Math.floor(c / 100)}.${String(c % 100).padStart(2, '0')}`
