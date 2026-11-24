import { useSyncExternalStore } from 'react'

export interface HistoryItem {
  id: string
  kind: 'encode' | 'decode'
  name: string
  time: number
  bytes: number
  mode?: number
  ok: boolean
  thumb: string
}

const KEY = 'px3l.history'
const MAX = 24
let cache: HistoryItem[] | null = null
const subs = new Set<() => void>()

function load(): HistoryItem[] {
  if (cache) return cache
  try { cache = JSON.parse(localStorage.getItem(KEY) ?? '[]') } catch { cache = [] }
  return cache!
}
function save(items: HistoryItem[]) {
  cache = items
  try { localStorage.setItem(KEY, JSON.stringify(items)) } catch { /* quota or blocked storage: keep in memory */ }
  subs.forEach(f => f())
}

export const addHistory = (i: Omit<HistoryItem, 'id' | 'time'>) =>
  save([{ ...i, id: crypto.randomUUID(), time: Date.now() }, ...load()].slice(0, MAX))
export const clearHistory = () => save([])

export function useHistory() {
  return useSyncExternalStore(
    cb => { subs.add(cb); return () => { subs.delete(cb) } },
    load,
  )
}
