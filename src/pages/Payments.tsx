import { useState } from 'react'
import InstForm from '../components/InstForm'
import { btn } from '../components/Sheet'
import ReasonSheet from '../components/ReasonSheet'
import SubForm from '../components/SubForm'
import { markInstallmentPaid, markSubscriptionPaid, reactivateSubscription, skipSubscription } from '../db/actions'
import { db } from '../db/db'
import type { Category, Installment, Subscription } from '../db/types'
import { useLive } from '../hooks'
import { daysUntil, shortDate, today } from '../lib/dates'
import { buildIcs, installmentEvent, subscriptionEvent } from '../lib/ics'
import { shareFile } from '../lib/shareFile'
import { installmentSummary } from '../lib/installments'
import { formatMoney } from '../lib/money'

const card = 'rounded-xl border border-slate-200 p-4 dark:border-slate-700'
const add = 'min-h-11 rounded-lg px-3 text-sm font-medium text-emerald-600'
const pay = `${btn} mt-3 w-full bg-emerald-600 text-white`
const cal = 'mt-1 min-h-11 w-full text-sm text-emerald-600'
const skip = 'min-h-11 w-full text-sm text-slate-500'

async function toCalendar(event: ReturnType<typeof installmentEvent>, name: string) {
  if (!event) return alert('No quedan cuotas futuras que recordar.')
  await shareFile(buildIcs([event], new Date()), `${name}.ics`, 'text/calendar')
}

function when(d: number) {
  return d < 0 ? `VENCIDA hace ${-d} d` : d === 0 ? 'Vence hoy' : `En ${d} d`
}

type Editing = { kind: 'sub'; item?: Subscription } | { kind: 'inst'; item?: Installment } | null

export default function Payments({ categories }: { categories: Category[] }) {
  const subs = useLive(() => db.subscriptions.toArray(), [], [])
  const insts = useLive(() => db.installments.toArray(), [], [])
  const [editing, setEditing] = useState<Editing>(null)
  const [skipping, setSkipping] = useState<Subscription | null>(null)
  const now = today()
  const byDate = (a: Subscription, b: Subscription) => a.nextDate.localeCompare(b.nextDate)
  const active = subs.filter((s) => !s.cancelled)
  const cancelled = subs.filter((s) => s.cancelled)

  return (
    <div className="space-y-6">
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Suscripciones</h2>
          <button className={add} onClick={() => setEditing({ kind: 'sub' })}>+ Agregar</button>
        </div>
        {active.length === 0 && <p className="text-sm text-slate-500">Sin suscripciones activas.</p>}
        <div className="space-y-3">
          {[...active].sort(byDate).map((s) => {
            const d = daysUntil(s.nextDate, now)
            const lastSkip = s.skipped?.at(-1)
            return (
              <div key={s.id} className={card}>
                <button className="w-full text-left" onClick={() => setEditing({ kind: 'sub', item: s })}>
                  <span className="flex justify-between"><span className="font-medium">{s.name}</span><span>{formatMoney(s.amount, s.currency)}</span></span>
                  <span className={`block text-sm ${d < 0 ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
                    {shortDate(s.nextDate, true)} · {when(d)}
                  </span>
                  {lastSkip && (
                    <span className="block text-sm text-slate-500">
                      Omitida {shortDate(lastSkip.due, true)}{lastSkip.reason && `: ${lastSkip.reason}`}{s.skipped!.length > 1 && ` (+${s.skipped!.length - 1} más)`}
                    </span>
                  )}
                </button>
                <button className={pay} onClick={() => confirm(`¿Registrar el pago de ${s.name} (${formatMoney(s.amount, s.currency)})?`) && markSubscriptionPaid(s)}>Marcar pagado</button>
                <button className={cal} onClick={() => toCalendar(subscriptionEvent(s, now), `suscripcion-${s.id}`)}>Agregar al calendario</button>
                <button className={skip} onClick={() => setSkipping(s)}>No pagar este mes</button>
              </div>
            )
          })}
        </div>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Compras a tasa 0</h2>
          <button className={add} onClick={() => setEditing({ kind: 'inst' })}>+ Agregar</button>
        </div>
        {insts.length === 0 && <p className="text-sm text-slate-500">Sin compras a cuotas.</p>}
        <div className="space-y-3">
          {insts.map((i) => {
            const s = installmentSummary(i, now)
            const d = s.nextDate ? daysUntil(s.nextDate, now) : 0
            return (
              <div key={i.id} className={`${card} ${s.remaining === 0 ? 'opacity-60' : ''}`}>
                <button className="w-full text-left" onClick={() => setEditing({ kind: 'inst', item: i })}>
                  <span className="flex justify-between">
                    <span className="font-medium">{i.name}</span>
                    <span>{formatMoney(s.perInstallment, i.currency)} × {i.count}</span>
                  </span>
                  <span className="mt-2 block h-2 rounded bg-slate-100 dark:bg-slate-800">
                    <span className="block h-2 rounded bg-emerald-600" style={{ width: `${s.progress * 100}%` }} />
                  </span>
                  <span className="mt-1 block text-sm text-slate-500">
                    Pagadas {s.paid}/{i.count} · quedan {s.remaining} · saldo {formatMoney(s.balance, i.currency)}
                  </span>
                  <span className={`block text-sm ${s.overdue ? 'font-semibold text-rose-600' : 'text-slate-500'}`}>
                    {s.nextDate ? `Próxima ${shortDate(s.nextDate, true)} · ${when(d)}` : 'Completada'} · última {shortDate(s.lastDate, true)}
                  </span>
                </button>
                {s.remaining > 0 && <>
                  <button className={pay} onClick={() => confirm(`¿Registrar la cuota ${i.paid + 1}/${i.count} de ${i.name} (${formatMoney(s.nextAmount, i.currency)})?`) && markInstallmentPaid(i)}>Marcar cuota pagada</button>
                  <button className={cal} onClick={() => toCalendar(installmentEvent(i, now), `cuotas-${i.id}`)}>Agregar al calendario</button>
                </>}
              </div>
            )
          })}
        </div>
      </section>

      {cancelled.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Suscripciones canceladas</h2>
          <div className="space-y-3">
            {cancelled.map((s) => (
              <div key={s.id} className={`${card} opacity-70`}>
                <button className="w-full text-left" onClick={() => setEditing({ kind: 'sub', item: s })}>
                  <span className="flex justify-between"><span className="font-medium">{s.name}</span><span>{formatMoney(s.amount, s.currency)}</span></span>
                  <span className="block text-sm text-slate-500">
                    Cancelada el {shortDate(s.cancelled!.date, true)}{s.cancelled!.reason && ` · ${s.cancelled!.reason}`}
                  </span>
                </button>
                <button className={`${btn} mt-2 w-full bg-slate-100 dark:bg-slate-800`} onClick={() => reactivateSubscription(s)}>Reactivar</button>
              </div>
            ))}
          </div>
        </section>
      )}

      {skipping && (
        <ReasonSheet
          title={`No pagar ${skipping.name} este mes`} confirmLabel="Omitir este mes"
          hint={`Pasa al cobro del mes siguiente sin registrar ningún egreso. Cobro omitido: ${shortDate(skipping.nextDate, true)}.`}
          onConfirm={(reason) => skipSubscription(skipping, reason)} onClose={() => setSkipping(null)}
        />
      )}
      {editing?.kind === 'sub' && <SubForm sub={editing.item} categories={categories} onClose={() => setEditing(null)} />}
      {editing?.kind === 'inst' && <InstForm inst={editing.item} categories={categories} onClose={() => setEditing(null)} />}
    </div>
  )
}
