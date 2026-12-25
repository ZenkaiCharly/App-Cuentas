import { useEffect, useState } from 'react'

type Rates = { usd?: { compra: number; venta: number; fecha: string }; mid: Record<string, number> }

const names = new Intl.DisplayNames('es', { type: 'currency' })
const crc = (n: number) => `₡${n.toLocaleString('es-CR', { maximumFractionDigits: 2 })}`

async function load(): Promise<Rates> {
  // Hacienda da compra/venta sólo del dólar; open.er-api da un valor medio (CRC→X) de todas las demás.
  const [h, e] = await Promise.all([
    fetch('https://api.hacienda.go.cr/indicadores/tc').then((r) => r.json()).catch(() => null),
    fetch('https://open.er-api.com/v6/latest/CRC').then((r) => r.json()),
  ])
  const usd = h?.dolar && { compra: h.dolar.compra.valor, venta: h.dolar.venta.valor, fecha: h.dolar.venta.fecha }
  return { usd, mid: e.rates }
}

export default function ExchangeRate() {
  const [rates, setRates] = useState<Rates | null>(null)
  const [error, setError] = useState(false)
  const [code, setCode] = useState(() => localStorage.getItem('fx:currency') ?? 'USD')

  useEffect(() => { load().then(setRates).catch(() => setError(true)) }, [])

  const choose = (c: string) => { setCode(c); localStorage.setItem('fx:currency', c) }
  const options = rates ? Object.keys(rates.mid).filter((c) => c !== 'CRC').sort((a, b) => names.of(a)!.localeCompare(names.of(b)!, 'es')) : []
  const mid = rates?.mid[code] ? 1 / rates.mid[code] : undefined
  const bank = code === 'USD' ? rates?.usd : undefined

  return (
    <section className="rounded-xl border border-slate-200 p-4 dark:border-slate-700">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-semibold">Tipo de cambio</h2>
        <select value={code} onChange={(e) => choose(e.target.value)} disabled={!rates}
          className="min-h-11 max-w-[60%] rounded-lg border border-slate-300 bg-transparent px-2 text-sm dark:border-slate-600">
          {!rates && <option>{code}</option>}
          {options.map((c) => <option key={c} value={c} className="text-slate-900">{c} · {names.of(c)}</option>)}
        </select>
      </div>
      {error && <p className="text-sm text-rose-600">No se pudo cargar (¿sin internet?).</p>}
      {!rates && !error && <p className="text-sm text-slate-500">Cargando…</p>}
      {bank && (
        <>
          <div className="flex justify-between text-sm"><span className="text-slate-500">Compra</span><span>{crc(bank.compra)}</span></div>
          <div className="flex justify-between text-sm"><span className="text-slate-500">Venta</span><span>{crc(bank.venta)}</span></div>
          <p className="mt-2 text-xs text-slate-500">
            Referencia BCCR/Hacienda ({bank.fecha}). Si <b>tú compras</b> dólares (o pagas algo en USD con colones), aplica la <b>venta</b>; si los vendes, la <b>compra</b>.
          </p>
        </>
      )}
      {!bank && mid && (
        <>
          <div className="flex justify-between text-sm"><span className="text-slate-500">1 {code}</span><span>{crc(mid)}</span></div>
          <p className="mt-2 text-xs text-slate-500">Valor medio de referencia: no hay compra/venta oficial para esta moneda; tu banco o casa de cambio aplicará un margen.</p>
        </>
      )}
    </section>
  )
}
