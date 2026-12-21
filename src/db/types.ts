export type Currency = 'CRC' | 'USD'
/** Fecha local como 'YYYY-MM-DD'. Montos siempre en céntimos (enteros). */
export type DateStr = string

export interface Category { id?: number; name: string }

export interface Transaction {
  id?: number
  type: 'income' | 'expense'
  amount: number
  currency: Currency
  categoryId: number
  date: DateStr
  note: string
}

export interface Subscription {
  id?: number
  name: string
  amount: number
  currency: Currency
  categoryId: number
  /** Día de cobro 1–31; en meses cortos cae el último día. */
  day: number
  /** Próxima fecha de cobro; si es anterior a hoy está vencida. */
  nextDate: DateStr
  /** Meses que se decidió no pagar, con el motivo (`due` = fecha de cobro omitida). */
  skipped?: { due: DateStr; reason: string }[]
  /** Si existe, ya no se paga: no sale en pagos próximos, badge ni calendario. */
  cancelled?: { date: DateStr; reason: string }
}

export interface Installment {
  id?: number
  name: string
  total: number
  currency: Currency
  categoryId: number
  count: number
  firstDate: DateStr
  /** Cuotas ya pagadas. */
  paid: number
}

/** Ajustes sueltos; hoy sólo 'initial:CRC' y 'initial:USD' (saldo inicial en céntimos). */
export interface Setting { key: string; value: number }
