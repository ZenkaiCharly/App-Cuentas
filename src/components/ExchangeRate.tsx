import { useEffect, useState } from 'react'

type Rates = { usd?: { compra: number; venta: number; fecha: string }; mid: Record<string, number> }
type Mode = 'venta' | 'compra'

const names = new Intl.DisplayNames('es', { type: 'currency' })
const crc = (n: number) => `₡${n.toLocaleString('es-CR', { maximumFractionDigits: 2 })}`
const parse = (s: string) => parseFloat(s.replace(',', '.')) || 0
const out = (n: number) => (Number.isFinite(n) && n > 0 ? String(Math.round(n * 100) / 100) : '')

const CACHE = 'fx:rates'
function readCache(): { rates: Rates; at: number } | null {
  try { return JSON.parse(localStorage.getItem(CACHE) ?? 'null') } catch { return null }
}

async function load(): Promise<Rates> {
  // Hacienda da compra/venta sólo del dólar; open.er-api da un valor medio (CRC→X) de todas las demás.
  const [h, e] = await Promise.all([
    fetch('https://api.hacienda.go.cr/indicadores/tc').then((r) => r.json()).catch(() => null),
    fetch('https://open.er-api.com/v6/latest/CRC').then((r) => r.json()),
  ])
  const usd = h?.dolar && { compra: h.dolar.compra.valor, venta: h.dolar.venta.valor, fecha: h.dolar.venta.fecha }
  return { usd, mid: e.rates }
}

const input = 'min-h-12 w-full rounded-lg border border-slate-300 bg-transparent px-3 text-lg dark:border-slate-600'

export default function ExchangeRate() {
  const [cached] = useState(readCache)
  const [rates, setRates] = useState<Rates | null>(cached?.rates ?? null)
  const [error, setError] = useState(false)
  const [code, setCode] = useState(() => localStorage.getItem('fx:currency') ?? 'USD')
  const [mode, setMode] = useState<Mode>('venta')
  // Se guarda sólo lo que el usuario escribió y en qué campo; el otro se calcula.
  const [edit, setEdit] = useState<{ side: 'fx' | 'crc'; text: string }>({ side: 'fx', text: '' })

  useEffect(() => {
    load().then((r) => {
      // Si Hacienda falló pero hay compra/venta guardada, no la pierdas.
      const fresh = { ...r, usd: r.usd ?? cached?.rates.usd }
      setRates(fresh)
      localStorage.setItem(CACHE, JSON.stringify({ rates: fresh, at: Date.now() }))
    }).catch(() => setError(true))
  }, [cached])

  const choose = (c: string) => { setCode(c); localStorage.setItem('fx:currency', c) }
  const options = rates ? Object.keys(rates.mid).filter((c) => c !== 'CRC').sort((a, b) => names.of(a)!.localeCompare(names.of(b)!, 'es')) : []
  const bank = code === 'USD' ? rates?.usd : undefined
  const rate = bank ? bank[mode] : rates?.mid[code] ? 1 / rates.mid[code] : undefined

  const n = parse(edit.text)
  const fxText = edit.side === 'fx' ? edit.text : rate ? out(n / rate) : ''
  const crcText = edit.side === 'crc' ? edit.text : rate ? out(n * rate) : ''

  const tile = (m: Mode, label: string, hint: string) => (
    <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m}
      className={`min-h-16 flex-1 rounded-xl border p-3 text-left ${mode === m ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950' : 'border-slate-200 dark:border-slate-700'}`}>
      <span className="block text-xs text-slate-500">{label} · {hint}</span>
      <span className="block text-xl font-semibold">{crc(bank![m])}</span>
    </button>
  )

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Tipo de cambio</h2>
        <select value={code} onChange={(e) => choose(e.target.value)} disabled={!rates} aria-label="Moneda"
          className="min-h-11 max-w-[65%] rounded-lg border border-slate-300 bg-transparent px-2 text-sm dark:border-slate-600">
          {!rates && <option>{code}</option>}
          {options.map((c) => <option key={c} value={c} className="text-slate-900">{c} · {names.of(c)}</option>)}
        </select>
      </div>

      {error && !rates && <p className="text-sm text-rose-600">No se pudo cargar (¿sin internet?).</p>}
      {error && rates && cached && (
        <p className="text-sm text-amber-600">Sin conexión: último valor guardado el {new Date(cached.at).toLocaleString('es-CR', { dateStyle: 'medium', timeStyle: 'short' })}.</p>
      )}
      {!rates && !error && <p className="text-sm text-slate-500">Cargando…</p>}

      {bank && (
        <div className="flex gap-2">
          {tile('venta', 'Venta', 'si tú compras')}
          {tile('compra', 'Compra', 'si tú vendes')}
        </div>
      )}
      {!bank && rate && <p className="text-sm text-slate-500">1 {code} = <span className="text-base font-semibold text-slate-900 dark:text-slate-100">{crc(rate)}</span></p>}

      {rate && (
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs text-slate-500">{code}
            <input inputMode="decimal" placeholder="0" value={fxText} onChange={(e) => setEdit({ side: 'fx', text: e.target.value })} className={input} />
          </label>
          <label className="text-xs text-slate-500">CRC (colones)
            <input inputMode="decimal" placeholder="0" value={crcText} onChange={(e) => setEdit({ side: 'crc', text: e.target.value })} className={input} />
          </label>
        </div>
      )}

      {bank && <p className="text-xs text-slate-500">Referencia BCCR/Hacienda ({bank.fecha}). Para pagar algo en dólares usa <b>Venta</b>; para recibir dólares, <b>Compra</b>.</p>}
      {!bank && rate && <p className="text-xs text-slate-500">Valor medio de referencia: no hay compra/venta oficial para esta moneda; tu banco o casa de cambio aplicará un margen.</p>}
    </section>
  )
}
