import { useState } from 'react'
import { cancelSubscription } from '../db/actions'
import { db } from '../db/db'
import type { Category, Currency, Subscription } from '../db/types'
import { nextDue, today } from '../lib/dates'
import { centsToInput, toCents } from '../lib/money'
import ReasonSheet from './ReasonSheet'
import Sheet, { btn, field } from './Sheet'

export default function SubForm({ sub, categories, onClose }: { sub?: Subscription; categories: Category[]; onClose: () => void }) {
  const [name, setName] = useState(sub?.name ?? '')
  const [amount, setAmount] = useState(sub ? centsToInput(sub.amount) : '')
  const [currency, setCurrency] = useState<Currency>(sub?.currency ?? 'CRC')
  const [categoryId, setCategoryId] = useState(sub?.categoryId ?? categories[0]?.id ?? 0)
  const [day, setDay] = useState(String(sub?.day ?? ''))
  const [error, setError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  async function save() {
    let cents: number
    try { cents = toCents(amount) } catch { return setError('Monto inválido (usa hasta 2 decimales).') }
    const d = Number(day)
    if (!name.trim()) return setError('Falta el nombre.')
    if (cents <= 0) return setError('El monto debe ser mayor a 0.')
    if (!Number.isInteger(d) || d < 1 || d > 31) return setError('El día de cobro va de 1 a 31.')
    // Si cambió el día, se recalcula el próximo cobro; si no, se conserva (puede estar vencido).
    const nextDate = sub && sub.day === d ? sub.nextDate : nextDue(today(), d)
    await db.subscriptions.put({ ...sub, name: name.trim(), amount: cents, currency, categoryId, day: d, nextDate })
    onClose()
  }

  async function remove() {
    if (sub?.id && confirm(`¿Borrar "${sub.name}"? Los egresos ya registrados se conservan.`)) {
      await db.subscriptions.delete(sub.id)
      onClose()
    }
  }

  return (
    <Sheet title={sub ? 'Editar suscripción' : 'Nueva suscripción'} onClose={onClose}>
      <div className="space-y-3">
        <input className={field} placeholder="Nombre (Gym, Spotify…)" value={name} onChange={(e) => setName(e.target.value)} />
        <div className="flex gap-2">
          <input className={field} inputMode="decimal" placeholder="Monto" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <select className={`${field} w-28`} value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
            <option value="CRC">₡ CRC</option>
            <option value="USD">$ USD</option>
          </select>
        </div>
        <input className={field} inputMode="numeric" placeholder="Día de cobro (1–31)" value={day} onChange={(e) => setDay(e.target.value)} />
        <select className={field} value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        {sub && !sub.cancelled && (
          <button onClick={() => setCancelling(true)} className={`${btn} w-full bg-slate-100 dark:bg-slate-800`}>Cancelar suscripción (dejar de pagarla)</button>
        )}
        <div className="flex gap-2">
          {sub && <button onClick={remove} className={`${btn} bg-rose-100 text-rose-700 dark:bg-rose-950`}>Borrar</button>}
          <button onClick={save} className={`${btn} flex-1 bg-emerald-600 text-white`}>Guardar</button>
        </div>
      </div>
      {cancelling && sub && (
        <ReasonSheet
          title={`Cancelar ${sub.name}`} confirmLabel="Cancelar suscripción"
          hint="Deja de aparecer en pagos y recordatorios, pero queda guardada con el motivo. Los egresos ya registrados se conservan."
          onConfirm={async (reason) => { await cancelSubscription(sub, reason); onClose() }} onClose={() => setCancelling(false)}
        />
      )}
    </Sheet>
  )
}

