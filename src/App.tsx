import { lazy, Suspense, useEffect, useState } from 'react'
import { BarChart3, EyeOff, History, Keyboard, Moon, ScanSearch, ShieldCheck, Sun } from 'lucide-react'
import { Toaster } from 'react-hot-toast'
import { Button } from '@/components/ui/8bit/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/8bit/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/8bit/tooltip'
import AnalyticsTab from '@/components/analytics-tab'
import DecodeTab from '@/components/decode-tab'
import EncodeTab from '@/components/encode-tab'
import { HistoryDialog } from '@/components/history-dialog'
import { DragOverlay } from '@/components/drag-overlay'
import { Logo } from '@/components/logo'
import { StatCard } from '@/components/panel'
import { ShortcutsDialog } from '@/components/shortcuts-dialog'
import CountUp from '@/components/reactbits/CountUp'
import DecryptedText from '@/components/reactbits/DecryptedText'
import GradientText from '@/components/reactbits/GradientText'
import Magnet from '@/components/reactbits/Magnet'
import ShinyText from '@/components/reactbits/ShinyText'
import { toggleTheme, useIsDark } from '@/hooks/use-theme'
import { readShare } from '@/lib/share'
import { StoreProvider, useStore, type TabId } from '@/store'

const PixelBlast = lazy(() => import('@/components/reactbits/PixelBlast'))

const TABS: { id: TabId; label: string; Icon: typeof EyeOff }[] = [
  { id: 'encode', label: 'Encode', Icon: EyeOff },
  { id: 'decode', label: 'Decode', Icon: ScanSearch },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
]
const order: TabId[] = ['encode', 'decode', 'analytics']
const fire = (n: string) => window.dispatchEvent(new Event(n))
const STATS: [number, string][] = [[256, 'bit AES-GCM'], [3, 'bit depths'], [0, 'bytes uploaded']]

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
      const typing = (e.target as HTMLElement).matches('input, textarea, [contenteditable]')
      if (e.altKey && ['1', '2', '3'].includes(e.key)) { e.preventDefault(); setTab(order[Number(e.key) - 1]) }
      else if (e.altKey && e.key.toLowerCase() === 't') { e.preventDefault(); toggleTheme() }
      else if (mod && e.key === 'Enter') { e.preventDefault(); fire('px3l:run') }
      else if (mod && e.key.toLowerCase() === 's') { e.preventDefault(); fire('px3l:download') }
      else if (mod && e.key.toLowerCase() === 'h') { e.preventDefault(); setHistory(h => !h) }
      else if (e.key === '?' && !typing && !mod) { e.preventDefault(); setKeys(k => !k) }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setTab])

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground">Skip to content</a>
      <Toaster position="bottom-center" toastOptions={{
        style: { background: 'var(--popover)', color: 'var(--popover-foreground)', border: '4px solid var(--ring)', borderRadius: 0, boxShadow: '6px 6px 0 0 var(--pixel)', fontFamily: 'var(--font-sans)' },
        success: { iconTheme: { primary: 'var(--ok)', secondary: 'var(--background)' } },
      }} />

      {/* Animated pixel field behind everything. */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden opacity-35" aria-hidden>
        <Suspense fallback={null}>
          <PixelBlast color={dark ? '#8b7cf6' : '#5b3fd1'} pixelSize={6} patternScale={3} patternDensity={0.9} speed={0.4} transparent edgeFade={0.3} enableRipples={false} />
        </Suspense>
      </div>

      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <Magnet magnetStrength={4} padding={20}>
          <a href="/" className="flex items-center gap-3" aria-label="Pix3l home">
            <Logo />
            <span className="font-display text-lg sm:text-xl">Pix<span className="text-primary">3</span>l</span>
          </a>
        </Magnet>
        <nav className="flex items-center gap-3" aria-label="Utilities">
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" onClick={() => setHistory(true)} aria-label="Open history"><History /></Button></TooltipTrigger><TooltipContent>History · Ctrl H</TooltipContent></Tooltip>
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" onClick={() => setKeys(true)} aria-label="Keyboard shortcuts"><Keyboard /></Button></TooltipTrigger><TooltipContent>Shortcuts · ?</TooltipContent></Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
                onClick={e => { const r = e.currentTarget.getBoundingClientRect(); toggleTheme(r.left + r.width / 2, r.top + r.height / 2) }}>
                {dark ? <Sun /> : <Moon />}
              </Button>
            </TooltipTrigger>
            <TooltipContent>Toggle theme · Alt T</TooltipContent>
          </Tooltip>
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="py-8 sm:py-14">
          <ShinyText text="LSB STEGANOGRAPHY · AES-256-GCM · 100% IN YOUR BROWSER" speed={4} color={dark ? "#aaa0da" : "#4a4268"} shineColor={dark ? "#ffffff" : "#d6246e"} className="font-mono text-xs tracking-widest sm:text-sm" />
          <h1 className="mt-6 max-w-4xl text-2xl leading-[1.5] sm:text-4xl sm:leading-[1.45] lg:text-5xl lg:leading-[1.4]">
            <DecryptedText text="Hide secrets in" animateOn="view" sequential revealDirection="start" speed={45} maxIterations={14} parentClassName="block" />
            <GradientText colors={dark ? ['#ff5ea8', '#fbbf24', '#8b7cf6', '#ff5ea8'] : ['#d6246e', '#b45309', '#5b3fd1', '#d6246e']} animationSpeed={8} className="inline pb-2">plain pixels.</GradientText>
          </h1>
          <p className="mt-6 max-w-xl text-xl text-muted-foreground">Encrypt a message, then tuck it into the least significant bits of an image. Nothing is ever uploaded.</p>
          <dl className="mt-10 grid max-w-2xl grid-cols-3 gap-4 sm:gap-6">
            {STATS.map(([n, l]) => (
              <StatCard key={l}>
                <dt className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">{l}</dt>
                <dd className="mt-2 font-display text-xl sm:text-3xl"><CountUp to={n} duration={1.4} /></dd>
              </StatCard>
            ))}
          </dl>
          <p className="mt-6 flex items-center gap-2 text-base text-muted-foreground"><ShieldCheck className="size-4 text-ok" aria-hidden />PBKDF2 · 200k rounds · AES-GCM authenticated</p>
        </section>

        <Tabs value={tab} onValueChange={v => setTab(v as TabId)} font="normal">
          <TabsList aria-label="Sections" className="mb-8 h-auto w-full gap-1 p-1 sm:w-fit">
            {TABS.map(({ id, label, Icon }) => (
              <TabsTrigger key={id} value={id} className="h-11 flex-1 gap-1.5 px-1.5 font-mono text-[11px] sm:flex-none sm:gap-2 sm:px-7 tracking-wide uppercase data-[state=active]:bg-primary data-[state=active]:text-primary-foreground dark:data-[state=active]:bg-primary dark:data-[state=active]:text-primary-foreground sm:px-7 sm:text-sm">
                <Icon aria-hidden />{label}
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

      <footer className="mx-auto max-w-6xl border-t-4 border-border px-4 py-8 text-base text-muted-foreground sm:px-6">
        Pix3l hides data; it does not make an image unsuspicious to forensic tools. Share the PNG as-is: JPEG re-compression or resizing erases the message.
      </footer>

      <DragOverlay />
      <HistoryDialog open={histOpen} onOpenChange={setHistory} />
      <ShortcutsDialog open={keys} onOpenChange={setKeys} />
    </>
  )
}

export default function App() {
  return <TooltipProvider delayDuration={200}><StoreProvider><Shell /></StoreProvider></TooltipProvider>
}
