import { useState } from 'react'
import { readAll, replaceAll } from '../db/actions'
import { buildBackup, parseBackup } from '../lib/backup'
import { today } from '../lib/dates'
import { shareFile } from '../lib/shareFile'
import Sheet, { btn } from './Sheet'

export default function BackupSheet({ onClose }: { onClose: () => void }) {
  const [msg, setMsg] = useState('')

  async function exportAll() {
    await shareFile(buildBackup(await readAll(), new Date()), `cuentas-respaldo-${today()}.json`, 'application/json')
    setMsg('Respaldo exportado. Guárdalo en Archivos o iCloud.')
  }

  async function importFile(file: File) {
    try {
      const d = parseBackup(await file.text())
      const resumen = `${d.transactions.length} movimientos, ${d.subscriptions.length} suscripciones, ${d.installments.length} compras a cuotas`
      if (!confirm(`Esto REEMPLAZA todos los datos actuales por el respaldo (${resumen}). No se puede deshacer. ¿Continuar?`)) return
      await replaceAll(d)
      setMsg(`Respaldo importado: ${resumen}.`)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'No se pudo importar el archivo.')
    }
  }

  return (
    <Sheet title="Respaldo" onClose={onClose}>
      <p className="mb-3 text-sm text-slate-500">
        Tus datos viven sólo en este teléfono. Exporta un respaldo de vez en cuando y guárdalo fuera de la app.
      </p>
      <div className="space-y-3">
        <button onClick={exportAll} className={`${btn} w-full bg-emerald-600 text-white`}>Exportar respaldo</button>
        <label className={`${btn} flex w-full cursor-pointer items-center justify-center bg-slate-100 dark:bg-slate-800`}>
          Importar respaldo
          <input type="file" accept="application/json,.json" className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) importFile(f) }} />
        </label>
        {msg && <p className="text-sm">{msg}</p>}
      </div>
    </Sheet>
  )
}
