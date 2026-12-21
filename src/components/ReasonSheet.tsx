import { useState } from 'react'
import Sheet, { btn, field } from './Sheet'

/** Pide un motivo (opcional) antes de una acción que no se deshace sola. */
export default function ReasonSheet({ title, hint, confirmLabel, onConfirm, onClose }: {
  title: string; hint: string; confirmLabel: string; onConfirm: (reason: string) => Promise<unknown>; onClose: () => void
}) {
  const [reason, setReason] = useState('')
  return (
    <Sheet title={title} onClose={onClose}>
      <p className="mb-3 text-sm text-slate-500">{hint}</p>
      <input className={field} autoFocus placeholder="Motivo (opcional)" value={reason} onChange={(e) => setReason(e.target.value)} />
      <button
        className={`${btn} mt-3 w-full bg-rose-600 text-white`}
        onClick={async () => { await onConfirm(reason.trim()); onClose() }}
      >{confirmLabel}</button>
    </Sheet>
  )
}
