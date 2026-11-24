import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { BarChart3, EyeOff, History, Keyboard, Moon, ScanSearch, ShieldCheck, Sun } from 'lucide-react'
import { Toaster } from 'react-hot-toast'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import AnalyticsTab from '@/components/analytics-tab'
import DecodeTab from '@/components/decode-tab'
import EncodeTab from '@/components/encode-tab'
import { HistoryDialog } from '@/components/history-dialog'
import { ShortcutsDialog } from '@/components/shortcuts-dialog'
import BlurText from '@/components/reactbits/BlurText'
import CountUp from '@/components/reactbits/CountUp'
import GradientText from '@/components/reactbits/GradientText'
import Magnet from '@/components/reactbits/Magnet'
import ShinyText from '@/components/reactbits/ShinyText'
import { toggleTheme, useIsDark } from '@/hooks/use-theme'
import { readShare } from '@/lib/share'
import { StoreProvider, useStore, type TabId } from '@/store'

const TABS: { id: TabId; label: string; Icon: typeof EyeOff }[] = [
  { id: 'encode', label: 'Encode', Icon: EyeOff },
  { id: 'decode', label: 'Decode', Icon: ScanSearch },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
]
const order: TabId[] = ['encode', 'decode', 'analytics']
const fire = (n: string) => window.dispatchEvent(new Event(n))

function Shell() {
  const { tab, setTab, setPending } = useStore()
  const dark = useIsDark()
  const [histOpen, setHistory] = useState(false)
  const [keys, setKeys] = useState(false)

  useEffect(() => {
    const f = readShare()
    if (f) { setPending([f]); setTab('decode'); history.replaceState(null, '', location.pathname) }
  }, [setPending, setTab])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      const el = e.target as HTMLElement
      const typing = el.matches('input, textarea, [contenteditable]')
      if (e.altKey && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); setTab(order[Number(e.key) - 1]) }
      else if (e.altKey && e.key.toLowerCase() === 't') { e.preventDefault(); toggleTheme() }
      else if (mod && e.key === 'Enter') { e.preventDefault(); fire('veil:run') }
      else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); fire('veil:download') }
      else if (mod && e.key.toLowerCase() === 'h') { e.preventDefault(); setHistory(h => !h) }
      else if (e.key === '?' && !typing && !mod) { e.preventDefault(); setKeys(k => !k) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setTab])

  const iconBtn = 'size-10 rounded-full'
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <Toaster position="bottom-center" toastOptions={{ style: { background: 'var(--popover)', color: 'var(--popover-foreground)', border: '1px solid var(--border)' }, success: { iconTheme: { primary: 'var(--ok)', secondary: 'var(--background)' } } }} />

      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Magnet magnetStrength={4} padding={20}>
          <a href="/" className="flex items-center gap-2.5" aria-label="Veil home">
            <span className="grid size-9 place-items-center rounded-xl bg-primary font-display text-xl text-primary-foreground">V</span>
            <span className="font-display text-2xl">Veil</span>
          </a>
        </Magnet>
        <nav className="flex items-center gap-1.5" aria-label="Utilities">
          <Tooltip><TooltipTrigger asChild><Button variant="outline" className={iconBtn} size="icon" onClick={() => setHistory(true)} aria-label="Open history"><History /></Button></TooltipTrigger><TooltipContent>History · Ctrl H</TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild><Button variant="outline" className={iconBtn} size="icon" onClick={() => setKeys(true)} aria-label="Keyboard shortcuts"><Keyboard /></Button></TooltipTrigger><TooltipContent>Shortcuts · ?</TooltipContent></Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <motion.div whileTap={{ rotate: 25, scale: 0.9 }}>
                <Button variant="outline" className={iconBtn} size="icon" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                  onClick={e => { const r = e.currentTarget.getBoundingClientRect(); toggleTheme(r.left + r.width / 2, r.top + r.height / 2) }}>
                  {dark ? <Sun /> : <Moon />}
                </Button>
              </motion.div>
            </TooltipTrigger>
            <TooltipContent>Toggle theme · Alt T</TooltipContent>
          </Tooltip>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="py-8 sm:py-14">
          <ShinyText text="LSB STEGANOGRAPHY · AES-256-GCM · 100% IN YOUR BROWSER" speed={4} className="font-mono text-xs tracking-[0.2em]" />
          <h1 className="mt-4 max-w-4xl font-display text-5xl leading-[1.12] tracking-tight sm:text-7xl">
            <BlurText text="Words, hidden in" animateBy="words" delay={90} className="inline-flex font-semibold" />{' '}
            <GradientText colors={dark ? ['#fb923c', '#fbbf24', '#f87171', '#fb923c'] : ['#c2410c', '#b45309', '#dc2626', '#c2410c']} animationSpeed={8} className="inline pb-[0.14em] font-semibold">plain sight.</GradientText>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">Encrypt a message, then weave it into the least significant bits of an image. Nothing is uploaded, ever.</p>
          <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
            {[[256, 'bit AES-GCM', ''], [3, 'bit depths', ''], [0, 'bytes uploaded', '']].map(([n, l]) => (
              <div key={l as string} className="flex items-baseline gap-2.5"><dt className="sr-only">{l}</dt><dd className="font-display text-4xl tabular-nums"><CountUp to={n as number} duration={1.4} /></dd><span className="text-sm text-muted-foreground" aria-hidden>{l}</span></div>
            ))}
            <div className="flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-ok" aria-hidden />PBKDF2 · 200k rounds</div>
          </dl>
        </section>

        <Tabs value={tab} onValueChange={v => setTab(v as TabId)}>
          <TabsList aria-label="Sections" className="mb-6 h-auto rounded-full border bg-card p-1">
            {TABS.map(({ id, label, Icon }) => (
              <TabsTrigger key={id} value={id} className="relative h-10 rounded-full px-4 text-sm data-[state=active]:bg-transparent data-[state=active]:text-primary-foreground data-[state=active]:shadow-none sm:px-6 dark:data-[state=active]:bg-transparent dark:data-[state=active]:border-transparent">
                {tab === id && <motion.span layoutId="pill" className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
                <span className="relative flex items-center gap-2"><Icon aria-hidden />{label}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          {/* Panels stay mounted so work in progress survives tab switches. */}
          {(['encode', 'decode', 'analytics'] as const).map(id => (
            <TabsContent key={id} value={id} forceMount hidden={tab !== id} className="animate-in fade-in-0 slide-in-from-bottom-3 duration-300">
              {id === 'encode' ? <EncodeTab active={tab === id} /> : id === 'decode' ? <DecodeTab active={tab === id} /> : <AnalyticsTab />}
            </TabsContent>
          ))}
        </Tabs>
      </main>

      <footer className="mx-auto max-w-6xl border-t px-4 py-8 text-sm text-muted-foreground sm:px-6">
        Veil hides data; it does not make an image unsuspicious to forensic tools. Share the PNG as-is: JPEG re-compression or resizing erases the message.
      </footer>

      <HistoryDialog open={histOpen} onOpenChange={setHistory} />
      <ShortcutsDialog open={keys} onOpenChange={setKeys} />
    </>
  )
}

export default function App() {
  return <TooltipProvider delayDuration={200}><StoreProvider><Shell /></StoreProvider></TooltipProvider>
}
