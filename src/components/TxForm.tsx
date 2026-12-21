import { useState } from 'react'
import { db } from '../db/db'
import type { Category, Currency, Transaction } from '../db/types'
import { today } from '../lib/dates'
import { centsToInput, toCents } from '../lib/money'
import Sheet, { btn, field } from './Sheet'

export default function TxForm({ tx, categories, onClose }: { tx?: Transaction; categories: Category[]; onClose: () => void }) {
  const [type, setType] = useState(tx?.type ?? 'expense')
  const [amount, setAmount] = useState(tx ? centsToInput(tx.amount) : '')
  const [currency, setCurrency] = useState<Currency>(tx?.currency ?? 'CRC')
  const [categoryId, setCategoryId] = useState(tx?.categoryId ?? categories[0]?.id ?? 0)
  const [date, setDate] = useState(tx?.date ?? today())
  const [note, setNote] = useState(tx?.note ?? '')
  const [error, setError] = useState('')

  async function save() {
    let cents: number
    try { cents = toCents(amount) } catch { return setError('Monto inválido (usa hasta 2 decimales).') }
    if (cents <= 0) return setError('El monto debe ser mayor a 0.')
    if (!date) return setError('Falta la fecha.')
    await db.transactions.put({ ...tx, type, amount: cents, currency, categoryId, date, note: note.trim() })
    onClose()
  }

  async function remove() {
    if (tx?.id && confirm('¿Borrar este movimiento?')) {
      await db.transactions.delete(tx.id)
      onClose()
    }
  }

  return (
    <Sheet title={tx ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={onClose}>
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          {(['expense', 'income'] as const).map((t) => (
            <button key={t} onClick={() => setType(t)}
              className={`${btn} ${type !== t ? 'bg-slate-100 dark:bg-slate-800' : t === 'expense' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'}`}>
              {t === 'expense' ? 'Egreso' : 'Ingreso'}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input className={field} autoFocus={!tx} inputMode="decimal" placeholder="Monto" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select className={`${field} w-28`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="CRC">₡ CRC</option>
            <option value="USD">$ USD</option>
          </select>
        </div>
        <select className={field} value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input className={field} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <input className={field} placeholder="Nota (opcional)" value={note} onChange={(e) => setNote(e.target.value)} />
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex gap-2">
          {tx && <button onClick={remove} className={`${btn} bg-rose-100 text-rose-700 dark:bg-rose-950`}>Borrar</button>}
          <button onClick={save} className={`${btn} flex-1 bg-emerald-600 text-white`}>Guardar</button>
        </div>
      </div>
    </Sheet>
  )
}
