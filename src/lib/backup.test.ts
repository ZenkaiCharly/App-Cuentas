import { describe, expect, it } from 'vitest'
import { buildBackup, parseBackup, type BackupData } from './backup'

const data = (): BackupData => ({
  categories: [{ id: 1, name: 'Comida' }, { id: 2, name: 'Casa' }],
  transactions: [{ id: 1, type: 'expense', amount: 1250050, currency: 'CRC', categoryId: 1, date: '2026-12-05', note: 'Súper, "ñandú"' }],
  subscriptions: [{ id: 1, name: 'Gym', amount: 1500000, currency: 'CRC', categoryId: 2, day: 31, nextDate: '2027-01-31' }],
  installments: [{ id: 1, name: 'TV', total: 100000, currency: 'USD', categoryId: 2, count: 3, firstDate: '2026-11-30', paid: 1 }],
  settings: [{ key: 'initial:CRC', value: 10000000 }],
})
const withData = (f: (d: BackupData) => void) => { const d = data(); f(d); return buildBackup(d, new Date()) }

describe('respaldo', () => {
  it('exportar e importar devuelve exactamente lo mismo (con tildes y comillas)', () => {
    expect(parseBackup(buildBackup(data(), new Date('2026-12-21T10:00:00Z')))).toEqual(data())
  })
  it('rechaza archivos que no son respaldos', () => {
    expect(() => parseBackup('no es json')).toThrow('JSON válido')
    expect(() => parseBackup('{"hola":1}')).toThrow('no es un respaldo')
    expect(() => parseBackup(JSON.stringify({ app: 'cuentas', version: 2, data: {} }))).toThrow('Versión')
    expect(() => parseBackup(JSON.stringify({ app: 'cuentas', version: 1, data: {} }))).toThrow('Falta la sección')
  })
  it('rechaza datos corruptos', () => {
    expect(() => parseBackup(withData((d) => { (d.transactions[0] as unknown as { currency: string }).currency = 'EUR' }))).toThrow('transactions')
    expect(() => parseBackup(withData((d) => { d.transactions[0].amount = 12.5 }))).toThrow('transactions')
    expect(() => parseBackup(withData((d) => { d.transactions[0].date = '2026-02-30' }))).toThrow('transactions')
    expect(() => parseBackup(withData((d) => { d.subscriptions[0].day = 32 }))).toThrow('subscriptions')
    expect(() => parseBackup(withData((d) => { d.installments[0].paid = 4 }))).toThrow('installments')
  })
  it('rechaza referencias a categorías inexistentes', () => {
    expect(() => parseBackup(withData((d) => { d.transactions[0].categoryId = 99 }))).toThrow('categoría')
  })
})
