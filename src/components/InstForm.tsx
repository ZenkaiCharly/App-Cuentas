import { useState } from 'react'
import { db } from '../db/db'
import type { Category, Currency, Installment } from '../db/types'
import { today } from '../lib/dates'
import { centsToInput, toCents } from '../lib/money'
import Sheet, { btn, field } from './Sheet'

export default function InstForm({ inst, categories, onClose }: { inst?: Installment; categories: Category[]; onClose: () => void }) {
  const [name, setName] = useState(inst?.name ?? '')
  const [total, setTotal] = useState(inst ? centsToInput(inst.total) : '')
  const [currency, setCurrency] = useState<Currency>(inst?.currency ?? 'CRC')
  const [count, setCount] = useState(String(inst?.count ?? ''))
  const [firstDate, setFirstDate] = useState(inst?.firstDate ?? today())
  const [categoryId, setCategoryId] = useState(inst?.categoryId ?? categories[0]?.id ?? 0)
  const [error, setError] = useState('')

  async function save() {
    let cents: number
    try { cents = toCents(total) } catch { return setError('Monto inválido (usa hasta 2 decimales).') }
    const n = Number(count)
    const paid = inst?.paid ?? 0
    if (!name.trim()) return setError('Falta el nombre.')
    if (cents <= 0) return setError('El monto debe ser mayor a 0.')
    if (!Number.isInteger(n) || n < 1 || n > 120) return setError('Las cuotas van de 1 a 120.')
    if (n < paid) return setError(`Ya hay ${paid} cuotas pagadas; no puede haber menos.`)
    if (cents < n) return setError('El total es muy bajo para ese número de cuotas.')
    if (!firstDate) return setError('Falta la fecha de la primera cuota.')
    await db.installments.put({ ...inst, name: name.trim(), total: cents, currency, categoryId, count: n, firstDate, paid })
    onClose()
  }

  async function remove() {
    if (inst?.id && confirm(`¿Borrar "${inst.name}"? Los egresos ya registrados se conservan.`)) {
      await db.installments.delete(inst.id)
      onClose()
    }
  }

  return (
    <Sheet title={inst ? 'Editar compra a cuotas' : 'Nueva compra a cuotas'} onClose={onClose}>
      <div className="space-y-3">
        <input className={field} placeholder="Nombre (TV, celular…)" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex gap-2">
          <input className={field} inputMode="decimal" placeholder="Monto total" value={total} onChange={(e) => setTotal(e.target.value)} />
          <select className={`${field} w-28`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="CRC">₡ CRC</option>
            <option value="USD">$ USD</option>
          </select>
        </div>
        <input className={field} inputMode="numeric" placeholder="Número de cuotas" value={count} onChange={(e) => setCount(e.target.value)} />
        <label className="block text-sm text-slate-500">Fecha de la primera cuota
          <input className={`${field} mt-1`} type="date" value={firstDate} onChange={(e) => setFirstDate(e.target.value)} />
        </label>
        <select className={field} value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <div className="flex gap-2">
          {inst && <button onClick={remove} className={`${btn} bg-rose-100 text-rose-700 dark:bg-rose-950`}>Borrar</button>}
          <button onClick={save} className={`${btn} flex-1 bg-emerald-600 text-white`}>Guardar</button>
        </div>
      </div>
    </Sheet>
  )
}
