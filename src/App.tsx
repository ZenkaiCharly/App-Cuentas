import { useState } from 'react'
import TxForm from './components/TxForm'
import { db } from './db/db'
import type { Transaction } from './db/types'
import { useLive } from './hooks'
import { badgeCount, upcomingPayments } from './lib/payments'
import { today } from './lib/dates'
import Home from './pages/Home'
import Payments from './pages/Payments'
import Transactions from './pages/Transactions'

const TABS = ['Inicio', 'Movimientos', 'Pagos'] as const

export default function App() {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Inicio')
  // null = cerrado; {} = nuevo; con datos = editar
  const [form, setForm] = useState<{ tx?: Transaction } | null>(null)
  const categories = useLive(() => db.categories.toArray(), [], [])
  const subs = useLive(() => db.subscriptions.toArray(), [], [])
  const insts = useLive(() => db.installments.toArray(), [], [])
  // Pagos vencidos o que vencen en los próximos 3 días
  const badge = badgeCount(upcomingPayments(subs, insts, today()))

  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
      <main className="flex-1 p-4 pt-[max(1rem,env(safe-area-inset-top))] pb-24">
        <h1 className="mb-4 text-2xl font-semibold">{tab}</h1>
        {tab === 'Inicio' && <Home categories={categories} />}
        {tab === 'Movimientos' && <Transactions categories={categories} onEdit={(tx) => setForm({ tx })} />}
        {tab === 'Pagos' && <Payments categories={categories} />}
      </main>

      {tab !== 'Pagos' && (
        <button
          onClick={() => setForm({})}
          aria-label="Agregar movimiento"
          className="fixed right-4 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+1rem)] z-10 size-14 rounded-full bg-emerald-600 text-3xl text-white shadow-lg"
        >+</button>
      )}

      <nav className="fixed inset-x-0 bottom-0 flex border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)] dark:border-slate-700 dark:bg-slate-900">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`min-h-14 flex-1 text-sm ${tab === t ? 'font-semibold text-emerald-600' : 'text-slate-500'}`}>
            {t}
            {t === 'Pagos' && badge > 0 && (
              <span className="ml-1 inline-block min-w-5 rounded-full bg-rose-600 px-1.5 text-xs font-semibold text-white">{badge}</span>
            )}
          </button>
        ))}
      </nav>

      {form && <TxForm key={form.tx?.id ?? 'new'} tx={form.tx} categories={categories} onClose={() => setForm(null)} />}
    </div>
  )
}
