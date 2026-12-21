import { useState } from 'react'
import { db } from '../db/db'
import type { Currency } from '../db/types'
import { centsToInput, toCents } from '../lib/money'
import { CURRENCIES } from '../lib/summary'
import Sheet, { btn, field } from './Sheet'

export default function InitialBalance({ initial, onClose }: { initial: Record<Currency, number>; onClose: () => void }) {
  const [values, setValues] = useState<Record<Currency, string>>({
    CRC: initial.CRC ? centsToInput(initial.CRC) : '', USD: initial.USD ? centsToInput(initial.USD) : '',
  })
  const [error, setError] = useState('')

  async function save() {
    try {
      await db.settings.bulkPut(CURRENCIES.map((c) => ({ key: `initial:${c}`, value: values[c].trim() ? toCents(values[c]) : 0 })))
      onClose()
    } catch { setError('Monto inválido (usa hasta 2 decimales).') }
  }

  return (
    <Sheet title="Saldo inicial" onClose={onClose}>
      <p className="mb-3 text-sm text-slate-500">Lo que ya tenías en tu cuenta antes de usar la app. Los ingresos se suman y los egresos se restan a partir de aquí.</p>
      <div className="space-y-3">
        {CURRENCIES.map((c) => (
          <label key={c} className="block text-sm text-slate-500">{c === 'CRC' ? '₡ Colones' : '$ Dólares'}
            <input className={`${field} mt-1`} inputMode="decimal" placeholder="0" value={values[c]}
              onChange={(e) => setValues({ ...values, [c]: e.target.value })} />
          </label>
        ))}
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button onClick={save} className={`${btn} w-full bg-emerald-600 text-white`}>Guardar</button>
      </div>
    </Sheet>
  )
}
