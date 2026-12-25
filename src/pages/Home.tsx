import { useState } from 'react'
import BackupSheet from '../components/BackupSheet'
import ExchangeRate from '../components/ExchangeRate'
import InitialBalance from '../components/InitialBalance'
import { db } from '../db/db'
import type { Category, Currency } from '../db/types'
import { useLive } from '../hooks'
import { currentMonth, monthLabel, today } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { upcomingPayments } from '../lib/payments'
import { balanceByCurrency, CURRENCIES, expenseByCategory, monthSummary } from '../lib/summary'

const card = 'rounded-xl border border-slate-200 p-4 dark:border-slate-700'

function whenText(d: number) {
  return d < 0 ? `Vencido hace ${-d} d` : d === 0 ? 'Hoy' : `En ${d} d`
}

export default function Home({ categories }: { categories: Category[] }) {
  const txs = useLive(() => db.transactions.toArray(), [], [])
  const subs = useLive(() => db.subscriptions.toArray(), [], [])
  const insts = useLive(() => db.installments.toArray(), [], [])
  const settings = useLive(() => db.settings.toArray(), [], [])
  const [editingInitial, setEditingInitial] = useState(false)
  const [backup, setBackup] = useState(false)
  const month = currentMonth()
  const initial = { CRC: 0, USD: 0, ...Object.fromEntries(settings.map((s) => [s.key.replace('initial:', ''), s.value])) } as Record<Currency, number>
  const movement = balanceByCurrency(txs)
  const balance = { CRC: initial.CRC + movement.CRC, USD: initial.USD + movement.USD }
  const summary = monthSummary(txs, month)
  const upcoming = upcomingPayments(subs, insts, today())
  const catName = (id: number) => categories.find((c) => c.id === id)?.name ?? '—'

  return (
    <div className="space-y-4">
      <section className="grid grid-cols-2 gap-3">
        {CURRENCIES.map((c) => (
          <div key={c} className={card}>
            <p className="text-sm text-slate-500">Saldo {c}</p>
            <p className={`text-xl font-semibold ${balance[c] < 0 ? 'text-rose-600' : ''}`}>{formatMoney(balance[c], c)}</p>
          </div>
        ))}
      </section>
      <button onClick={() => setEditingInitial(true)} className="-mt-2 min-h-11 text-sm text-emerald-600">
        Saldo inicial: {formatMoney(initial.CRC, 'CRC')} · {formatMoney(initial.USD, 'USD')} (cambiar)
      </button>

      <section className={card}>
        <h2 className="mb-2 font-semibold capitalize">{monthLabel(month)}</h2>
        {CURRENCIES.map((c) => (
          <div key={c} className="flex justify-between text-sm">
            <span className="text-slate-500">{c}</span>
            <span>
              <span className="text-emerald-600">+{formatMoney(summary[c].income, c)}</span>{' · '}
              <span className="text-rose-600">−{formatMoney(summary[c].expense, c)}</span>
            </span>
          </div>
        ))}
      </section>

      {CURRENCIES.map((c: Currency) => {
        const rows = expenseByCategory(txs, month, c)
        if (!rows.length) return null
        return (
          <section key={c} className={card}>
            <h2 className="mb-2 font-semibold">Gasto por categoría ({c})</h2>
            <div className="space-y-2">
              {rows.map((r) => (
                <div key={r.categoryId}>
                  <div className="flex justify-between text-sm">
                    <span>{catName(r.categoryId)}</span><span>{formatMoney(r.amount, c)}</span>
                  </div>
                  <div className="h-2 rounded bg-slate-100 dark:bg-slate-800">
                    <div className="h-2 rounded bg-emerald-600" style={{ width: `${(r.amount / rows[0].amount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )
      })}

      <ExchangeRate />

      <section className={card}>
        <h2 className="mb-2 font-semibold">Próximos pagos (30 días)</h2>
        {upcoming.length === 0 && <p className="text-sm text-slate-500">Nada por pagar. Agrega suscripciones y cuotas en la pestaña Pagos.</p>}
        {upcoming.map((p) => (
          <div key={`${p.kind}${p.id}`} className="flex justify-between py-1 text-sm">
            <span>{p.name} <span className={p.daysLeft < 0 ? 'text-rose-600' : 'text-slate-500'}>· {whenText(p.daysLeft)}</span></span>
            <span>{formatMoney(p.amount, p.currency)}</span>
          </div>
        ))}
      </section>
      <button onClick={() => setBackup(true)} className="min-h-11 text-sm text-slate-500">Respaldo (exportar / importar)</button>
      {backup && <BackupSheet onClose={() => setBackup(false)} />}
      {editingInitial && <InitialBalance initial={initial} onClose={() => setEditingInitial(false)} />}
    </div>
  )
}
