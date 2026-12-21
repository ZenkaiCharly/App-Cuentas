import Dexie, { type EntityTable } from 'dexie'
import type { Category, Installment, Setting, Subscription, Transaction } from './types'

export const DEFAULT_CATEGORIES = [
  'Comida', 'Transporte', 'Casa', 'Servicios', 'Salud',
  'Entretenimiento', 'Salario', 'Ventas', 'Otros',
]

export const db = new Dexie('cuentas') as Dexie & {
  transactions: EntityTable<Transaction, 'id'>
  subscriptions: EntityTable<Subscription, 'id'>
  installments: EntityTable<Installment, 'id'>
  categories: EntityTable<Category, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  transactions: '++id, date, categoryId',
  subscriptions: '++id',
  installments: '++id',
  categories: '++id',
})

db.version(2).stores({ settings: 'key' })

db.on('populate', (tx) => {
  tx.table('categories').bulkAdd(DEFAULT_CATEGORIES.map((name) => ({ name })))
})
