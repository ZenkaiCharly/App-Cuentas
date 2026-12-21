import { liveQuery } from 'dexie'
import { useEffect, useState } from 'react'

/** Resultado de una consulta de Dexie que se actualiza sola cuando cambian los datos. */
export function useLive<T>(query: () => T | Promise<T>, deps: unknown[], initial: T): T {
  const [value, setValue] = useState(initial)
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: console.error })
    return () => sub.unsubscribe()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return value
}
