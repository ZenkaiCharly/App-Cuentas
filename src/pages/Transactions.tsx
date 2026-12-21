import { useState } from 'react'
import CategoryManager from '../components/CategoryManager'
import { db } from '../db/db'
import type { Category, Transaction } from '../db/types'
import { useLive } from '../hooks'
import { currentMonth, monthLabel, shiftMonth, shortDate } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { CURRENCIES, monthSummary } from '../lib/summary'

const TYPES = [['all', 'Todos'], ['income', 'Ingresos'], ['expense', 'Egresos']] as const
const chip = (on: boolean) =>
  `min-h-11 rounded-full px-4 text-sm ${on ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`

export default function Transactions({ categories, onEdit }: { categories: Category[]; onEdit: (t: Transaction) => void }) {
  const [month, setMonth] = useState(currentMonth())
  const [all, setAll] = useState(false) // true = historial completo, sin filtro de mes
  const [type, setType] = useState<(typeof TYPES)[number][0]>('all')
  const [q, setQ] = useState('')
  const [editingCats, setEditingCats] = useState(false)
  const txs = useLive(
    async () => (all ? await db.transactions.toArray()
      : await db.transactions.where('date').between(`${month}-01`, `${month}-31`, true, true).toArray())
      .sort((a, b) => b.date.localeCompare(a.date) || b.id! - a.id!),
    [month, all], [] as Transaction[],
  )
  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? '—'
  const needle = q.trim().toLowerCase()
  const shown = txs.filter((t) =>
    (type === 'all' || t.type === type) && (!needle || `${catName(t.categoryId)} ${t.note}`.toLowerCase().includes(needle)))
  const totals = monthSummary(shown, '') // '' = todas las fechas de la lista
  const nav = 'min-h-11 min-w-11 text-xl'

  return (
    <div>
      <div className="mb-3 flex gap-2">
        <button className={chip(!all)} onClick={() => setAll(false)}>Por mes</button>
        <button className={chip(all)} onClick={() => setAll(true)}>Todo el historial</button>
      </div>
      {!all && (
        <div className="mb-3 flex items-center justify-between">
          <button className={nav} aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
          <span className="font-medium capitalize">{monthLabel(month)}</span>
          <button className={nav} aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
        </div>
      )}
      <div className="mb-3 flex gap-2 overflow-x-auto">
        {TYPES.map(([v, label]) => <button key={v} className={chip(type === v)} onClick={() => setType(v)}>{label}</button>)}
      </div>
      <input
        className="mb-3 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-600 dark:bg-slate-800"
        placeholder="Buscar por nota o categoría" value={q} onChange={(e) => setQ(e.target.value)}
      />

      {shown.length > 0 && (
        <div className="mb-2 space-y-1 rounded-xl bg-slate-50 p-3 text-sm dark:bg-slate-800">
          <p className="text-xs text-slate-500">{shown.length} movimiento{shown.length === 1 ? '' : 's'}</p>
          {CURRENCIES.filter((c) => totals[c].income || totals[c].expense).map((c) => (
            <div key={c} className="flex justify-between">
              <span className="text-slate-500">{c}</span>
              <span>
                <span className="text-emerald-600">+{formatMoney(totals[c].income, c)}</span>{' · '}
                <span className="text-rose-600">−{formatMoney(totals[c].expense, c)}</span>
              </span>
            </div>
          ))}
        </div>
      )}

      {shown.length === 0 && (
        <p className="py-8 text-center text-slate-500">
          {txs.length ? 'Nada coincide con el filtro.' : 'Sin movimientos. Toca el + para agregar el primero.'}
        </p>
      )}
      <ul className="divide-y divide-slate-200 dark:divide-slate-700">
        {shown.map((t) => (
          <li key={t.id}>
            <button onClick={() => onEdit(t)} className="flex min-h-11 w-full items-center justify-between py-2 text-left">
              <span>
                <span className="block">{catName(t.categoryId)}</span>
                <span className="block text-sm text-slate-500">{shortDate(t.date, all)}{t.note && ` · ${t.note}`}</span>
              </span>
              <span className={t.type === 'income' ? 'text-emerald-600' : 'text-rose-600'}>
                {t.type === 'income' ? '+' : '−'}{formatMoney(t.amount, t.currency)}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <button onClick={() => setEditingCats(true)} className="mt-6 min-h-11 text-sm text-emerald-600">Editar categorías</button>
      {editingCats && <CategoryManager categories={categories} onClose={() => setEditingCats(false)} />}
    </div>
  )
}
