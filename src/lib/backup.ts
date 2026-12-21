import { isValid, parseISO } from 'date-fns'
import type { Category, Installment, Setting, Subscription, Transaction } from '../db/types'

export interface BackupData {
  transactions: Transaction[]
  subscriptions: Subscription[]
  installments: Installment[]
  categories: Category[]
  settings: Setting[]
}

const VERSION = 1
const TABLES = ['transactions', 'subscriptions', 'installments', 'categories', 'settings'] as const

export const buildBackup = (data: BackupData, now: Date): string =>
  JSON.stringify({ app: 'cuentas', version: VERSION, exportedAt: now.toISOString(), data }, null, 2)

type R = Record<string, unknown>
const int = (v: unknown, min = 0, max = Infinity) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max
const str = (v: unknown) => typeof v === 'string'
const cur = (v: unknown) => v === 'CRC' || v === 'USD'
const date = (v: unknown) => str(v) && /^\d{4}-\d{2}-\d{2}$/.test(v as string) && isValid(parseISO(v as string))

const obj = (v: unknown): v is R => typeof v === 'object' && v !== null
const validSkipped = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((x) => obj(x) && date(x.due) && str(x.reason)))
const validCancelled = (v: unknown) => v === undefined || (obj(v) && date(v.date) && str(v.reason))

const valid: Record<(typeof TABLES)[number], (r: R) => boolean> = {
  categories: (r) => int(r.id, 1) && str(r.name),
  settings: (r) => str(r.key) && typeof r.value === 'number' && Number.isFinite(r.value),
  transactions: (r) =>
    int(r.id, 1) && (r.type === 'income' || r.type === 'expense') && int(r.amount, 1) && cur(r.currency) &&
    int(r.categoryId, 1) && date(r.date) && str(r.note),
  subscriptions: (r) =>
    int(r.id, 1) && str(r.name) && int(r.amount, 1) && cur(r.currency) && int(r.categoryId, 1) &&
    int(r.day, 1, 31) && date(r.nextDate) && validSkipped(r.skipped) && validCancelled(r.cancelled),
  installments: (r) =>
    int(r.id, 1) && str(r.name) && int(r.total, 1) && cur(r.currency) && int(r.categoryId, 1) &&
    int(r.count, 1, 120) && date(r.firstDate) && int(r.paid, 0, r.count as number),
}

/** Lee y valida un respaldo; lanza un Error con mensaje en español si algo no cuadra. */
export function parseBackup(text: string): BackupData {
  let raw: R
  try { raw = JSON.parse(text) } catch { throw new Error('El archivo no es un JSON válido.') }
  if (raw?.app !== 'cuentas') throw new Error('Este archivo no es un respaldo de Cuentas.')
  if (raw.version !== VERSION) throw new Error(`Versión de respaldo no soportada (${String(raw.version)}).`)
  const data = raw.data as Record<string, unknown> | undefined
  for (const t of TABLES) {
    const rows = data?.[t]
    if (!Array.isArray(rows)) throw new Error(`Falta la sección "${t}".`)
    const bad = rows.findIndex((r) => !obj(r) || !valid[t](r))
    if (bad >= 0) throw new Error(`Dato inválido en "${t}" (registro ${bad + 1}).`)
  }
  const d = data as unknown as BackupData
  const cats = new Set(d.categories.map((c) => c.id))
  for (const t of ['transactions', 'subscriptions', 'installments'] as const)
    if (d[t].some((r) => !cats.has(r.categoryId))) throw new Error(`"${t}" usa una categoría que no existe en el respaldo.`)
  return d
}
