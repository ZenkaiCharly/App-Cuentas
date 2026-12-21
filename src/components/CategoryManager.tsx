import { useState } from 'react'
import { db } from '../db/db'
import type { Category } from '../db/types'
import Sheet, { btn, field } from './Sheet'

export default function CategoryManager({ categories, onClose }: { categories: Category[]; onClose: () => void }) {
  const [name, setName] = useState('')

  async function rename(c: Category, value: string) {
    const v = value.trim()
    if (v && v !== c.name) await db.categories.update(c.id!, { name: v })
  }

  async function remove(c: Category) {
    const used =
      (await db.transactions.where('categoryId').equals(c.id!).count()) +
      (await db.subscriptions.filter((s) => s.categoryId === c.id).count()) +
      (await db.installments.filter((i) => i.categoryId === c.id).count())
    if (used) return alert(`"${c.name}" se usa en ${used} registro(s); cámbialos de categoría antes de borrarla.`)
    if (confirm(`¿Borrar "${c.name}"?`)) await db.categories.delete(c.id!)
  }

  async function add() {
    if (!name.trim()) return
    await db.categories.add({ name: name.trim() })
    setName('')
  }

  return (
    <Sheet title="Categorías" onClose={onClose}>
      <div className="space-y-2">
        {categories.map((c) => (
          <div key={c.id} className="flex gap-2">
            <input className={field} defaultValue={c.name} onBlur={(e) => rename(c, e.target.value)} />
            <button onClick={() => remove(c)} aria-label={`Borrar ${c.name}`} className={`${btn} bg-rose-100 text-rose-700 dark:bg-rose-950`}>🗑</button>
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <input className={field} placeholder="Nueva categoría" value={name} onChange={(e) => setName(e.target.value)} />
          <button onClick={add} className={`${btn} bg-emerald-600 text-white`}>Agregar</button>
        </div>
      </div>
    </Sheet>
  )
}
