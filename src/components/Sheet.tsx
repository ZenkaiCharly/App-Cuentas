import type { ReactNode } from 'react'

export const field =
  'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 dark:border-slate-600 dark:bg-slate-800'
export const btn = 'min-h-11 rounded-lg px-4 font-medium'

/** Hoja inferior modal; tocar el fondo la cierra. */
export default function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-20 flex items-end bg-black/40" onClick={onClose}>
      <div
        className="max-h-[90dvh] w-full overflow-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="min-h-11 min-w-11 text-2xl text-slate-500">×</button>
        </div>
        {children}
      </div>
    </div>
  )
}
