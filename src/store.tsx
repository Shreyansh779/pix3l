import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import type { EncodeResult } from '@/lib/encode'

export type TabId = 'encode' | 'decode' | 'analytics'

interface Store {
  tab: TabId
  setTab: (t: TabId) => void
  result: EncodeResult | null
  setResult: (r: EncodeResult | null) => void
  /** Files handed to the Decode tab (e.g. from a share link). */
  pending: File[]
  setPending: (f: File[]) => void
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: ReactNode }) {
  const [tab, setTab] = useState<TabId>('encode')
  const [result, setResult] = useState<EncodeResult | null>(null)
  const [pending, setPending] = useState<File[]>([])
  const v = useMemo(() => ({ tab, setTab, result, setResult, pending, setPending }), [tab, result, pending])
  return <Ctx.Provider value={v}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside StoreProvider')
  return s
}
