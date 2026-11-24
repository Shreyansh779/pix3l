import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CalendarDays, Loader2, Lock, Sparkles, Wand2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { Input } from '@/components/ui/8bit/input'
import { Label } from '@/components/ui/8bit/label'
import { Progress } from '@/components/ui/8bit/progress'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/8bit/select'
import { Switch } from '@/components/ui/8bit/switch'
import { Textarea } from '@/components/ui/8bit/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/8bit/toggle-group'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/8bit/tooltip'
import { Button } from '@/components/ui/8bit/button'
import { DropZone } from '@/components/drop-zone'
import { MotionButton, press } from '@/components/motion-button'
import { PixelReveal } from '@/components/pixel-reveal'
import { Panel } from '@/components/panel'
import { PasswordField } from '@/components/password-field'
import { ResultView, downloadResult, type BatchItem } from '@/components/result-view'
import { KEY_SIZES, type KeyBits } from '@/lib/crypto'
import { celebrate } from '@/lib/celebrate'
import { encodeCover, type Settings } from '@/lib/encode'
import { addHistory } from '@/lib/history'
import { fmtBytes, loadImage, sampleImage, thumbnail } from '@/lib/image'
import { emptyMeta, estimateBytes, type Meta } from '@/lib/payload'
import { capacityBytes, MODES, type Mode } from '@/lib/stego'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'

interface Cover { id: string; name: string; size: number; data: ImageData; url: string }
const MAX_COVERS = 12
const MODE_NOTE: Record<Mode, string> = { 1: 'Stealthiest · lowest capacity', 2: 'Balanced', 4: 'Highest capacity · more visible' }

async function encodeOne(c: Cover, s: Settings, key: string): Promise<BatchItem> {
  try { return { id: c.id, name: c.name, key, result: await encodeCover(c.id, c.name, c.data, c.size, s) } }
  catch (e) { return { id: c.id, name: c.name, key, error: e instanceof Error ? e.message : 'Encoding failed' } }
}
const revoke = (items: BatchItem[]) => items.forEach(i => i.result && URL.revokeObjectURL(i.result.url))

export default function EncodeTab({ active }: { active: boolean }) {
  const { setResult } = useStore()
  const [covers, setCovers] = useState<Cover[]>([])
  const [activeId, setActiveId] = useState<string>()
  const [message, setMessage] = useState('')
  const [meta, setMeta] = useState<Meta>(emptyMeta)
  const [usePw, setUsePw] = useState(false)
  const [password, setPassword] = useState('')
  const [keyBits, setKeyBits] = useState<KeyBits>(256)
  const [mode, setMode] = useState<Mode>(1)
  const [compress, setCompress] = useState(true)
  const [batch, setBatch] = useState<BatchItem[]>([])
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const run = useRef(0)
  const resultRef = useRef<HTMLDivElement>(null)

  const settings = useMemo<Settings>(() => ({ message, meta, password: usePw ? password : '', keyBits, mode, compress }), [message, meta, usePw, password, keyBits, mode, compress])
  const key = useMemo(() => JSON.stringify(settings), [settings])
  const cover = covers.find(c => c.id === activeId)
  const ready = !!cover && !!message.trim() && (!usePw || !!password)
  const entry = batch.find(b => b.id === activeId && b.key === key)
  const result = entry?.result

  const batchRef = useRef(batch)
  batchRef.current = batch

  const addFiles = async (files: File[]) => {
    setLoading(true)
    const added: Cover[] = []
    for (const f of files.slice(0, MAX_COVERS - covers.length)) {
      try { added.push({ id: crypto.randomUUID(), name: f.name, size: f.size, data: await loadImage(f), url: URL.createObjectURL(f) }) }
      catch (e) { toast.error(`${f.name}: ${e instanceof Error ? e.message : 'could not read image'}`) }
    }
    setLoading(false)
    if (files.length > MAX_COVERS - covers.length) toast(`Limit is ${MAX_COVERS} images per batch`, { icon: '📚' })
    if (!added.length) return
    setCovers(c => [...c, ...added])
    setActiveId(id => id ?? added[0].id)
    toast.success(added.length === 1 ? `${added[0].name} ready` : `${added.length} images ready`)
  }
  const removeCover = (id: string) => {
    const c = covers.find(x => x.id === id)
    if (c) URL.revokeObjectURL(c.url)
    const rest = covers.filter(x => x.id !== id)
    setCovers(rest)
    if (activeId === id) setActiveId(rest[0]?.id)
  }
  const trySample = async () => {
    await addFiles([await sampleImage()])
    setMessage(m => m || 'Meet me at the old lighthouse at midnight. Bring the map. 🌅')
  }

  // Live preview: re-encode the selected image shortly after any input changes.
  useEffect(() => {
    if (!ready || !cover) {
      if (batchRef.current.length) { revoke(batchRef.current); setBatch([]) }
      return
    }
    if (batchRef.current.some(b => b.id === cover.id && b.key === key)) return
    const token = ++run.current
    setBusy(true)
    const t = setTimeout(async () => {
      const item = await encodeOne(cover, settings, key)
      if (token !== run.current) return revoke([item])
      const prev = batchRef.current
      revoke(prev.filter(b => b.id === cover.id || b.key !== key))
      setBatch([...prev.filter(b => b.id !== cover.id && b.key === key), item])
      setBusy(false)
    }, 500)
    return () => { clearTimeout(t); setBusy(false) }
  }, [ready, cover, key, settings])

  useEffect(() => { setResult(result ?? null) }, [result, setResult])

  const commit = async () => {
    if (!ready || busy) return
    setBusy(true)
    ++run.current
    const items: BatchItem[] = []
    for (const c of covers) items.push(await encodeOne(c, settings, key))
    revoke(batchRef.current)
    setBatch(items)
    setBusy(false)
    const ok = items.filter(i => i.result)
    if (ok.length) {
      celebrate()
      toast.success(ok.length === 1 ? 'Message hidden. Your image looks unchanged.' : `${ok.length} images encoded`)
      ok.forEach(i => addHistory({ kind: 'encode', name: i.name, bytes: i.result!.encodedSize, mode: i.result!.mode, ok: true, thumb: thumbnail(i.result!.encoded) }))
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100)
    }
    items.filter(i => i.error).forEach(i => toast.error(i.error!))
  }

  const commitRef = useRef(commit)
  commitRef.current = commit
  const resultNow = useRef(result)
  resultNow.current = result
  useEffect(() => {
    if (!active) return
    const run = () => void commitRef.current()
    const dl = () => resultNow.current ? downloadResult(resultNow.current) : toast.error('Nothing to download yet')
    window.addEventListener('px3l:run', run)
    window.addEventListener('px3l:download', dl)
    return () => { window.removeEventListener('px3l:run', run); window.removeEventListener('px3l:download', dl) }
  }, [active])

  const px = cover ? cover.data.width * cover.data.height : 0
  const cap = px ? capacityBytes(px, mode) : 0
  const used = result?.usedBytes ?? estimateBytes(message, meta)
  const pct = cap ? (used / cap) * 100 : 0
  const over = pct > 100
  const why = !cover ? 'Add a cover image' : !message.trim() ? 'Write a message to hide' : usePw && !password ? 'Enter a passphrase' : ''

  return (
    <div className="grid gap-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="grid content-start gap-5">
          <Panel step="01 · Cover" title="Choose your image">
            <DropZone multiple guide={covers.length === 0} loading={loading} onFiles={addFiles} hint="PNG or JPG · up to 12 for a batch"
              extra={
                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <Button variant="ghost" size="sm" onClick={trySample} className="gap-1.5"><Sparkles className="size-3.5" aria-hidden /> Try a sample image</Button>
                </div>
              } />
            <AnimatePresence>
              {covers.length > 0 && (
                <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 flex flex-wrap gap-2.5" aria-label="Cover images">
                  {covers.map(c => (
                    <motion.li key={c.id} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="relative">
                      <button onClick={() => setActiveId(c.id)} aria-label={`Select ${c.name}`} aria-pressed={c.id === activeId}
                        className={cn('block size-16 overflow-hidden rounded-lg border-2 transition-all hover:scale-105', c.id === activeId ? 'border-primary ring-2 ring-primary/30' : 'border-transparent opacity-70 hover:opacity-100')}>
                        <PixelReveal src={c.url} alt={c.name} />
                      </button>
                      <button onClick={() => removeCover(c.id)} aria-label={`Remove ${c.name}`} className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-none bg-foreground text-background transition-transform hover:scale-110"><X className="size-3" /></button>
                    </motion.li>
                  ))}
                </motion.ul>
              )}
            </AnimatePresence>
            <div className="mt-5">
              <div className="mb-2 flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">Capacity used</span>
                <span className={cn('font-mono text-xs', over && 'text-destructive')}>{cap ? `${fmtBytes(used)} of ${fmtBytes(cap)} · ${pct < 0.1 ? '<0.1' : pct.toFixed(1)}%` : 'add an image'}</span>
              </div>
              <Progress value={Math.min(100, pct)} aria-label="Capacity used" variant="retro" className="h-4" progressBg={over ? 'bg-destructive' : undefined} />
              {cover && <p className="mt-2 text-xs text-muted-foreground">{cover.data.width}×{cover.data.height} px · {cover.name}</p>}
            </div>
          </Panel>

          <Panel step="02 · Metadata" title="Embedded details" action={<span className="text-xs text-muted-foreground">optional · encrypted with the message</span>}>
            <div className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
              <div className="grid gap-1.5"><Label htmlFor="m-title">Title</Label><Input id="m-title" value={meta.title} onChange={e => setMeta({ ...meta, title: e.target.value })} placeholder="Untitled" /></div>
              <div className="grid gap-1.5"><Label htmlFor="m-author">Author</Label><Input id="m-author" value={meta.author} onChange={e => setMeta({ ...meta, author: e.target.value })} placeholder="Anonymous" /></div>
              <div className="grid gap-1.5 sm:col-span-2">
                <Label htmlFor="m-date">Date</Label>
                <div className="flex gap-4">
                  <Input id="m-date" type="date" value={meta.date} onChange={e => setMeta({ ...meta, date: e.target.value })} />
                  <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label="Use today's date" onClick={() => setMeta({ ...meta, date: new Date().toISOString().slice(0, 10) })}><CalendarDays /></Button></TooltipTrigger><TooltipContent>Use today</TooltipContent></Tooltip>
                </div>
              </div>
            </div>
          </Panel>
        </div>

        <div className="grid content-start gap-5">
          <Panel step="03 · Message" title="What should stay hidden?">
            <Label htmlFor="secret" className="sr-only">Secret message</Label>
            <Textarea id="secret" value={message} onChange={e => setMessage(e.target.value)} rows={7} placeholder="Write the words you want to hide…" className="resize-none font-display text-lg leading-relaxed" />
            <div className="mt-2 flex justify-between font-mono text-xs text-muted-foreground">
              <span>{message.length.toLocaleString()} characters · {new TextEncoder().encode(message).length.toLocaleString()} bytes</span>
              {cap > 0 && <span>≈ {Math.max(0, cap - 150).toLocaleString()} max</span>}
            </div>
          </Panel>

          <Panel step="04 · Protection" title="Encryption & encoding">
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor="pw-switch" className="text-base">Password protection</Label>
                <p className="text-sm text-muted-foreground">{usePw ? 'Only people with the passphrase can read it' : 'Off: encrypted with a built-in key anyone using Pix3l can open'}</p>
              </div>
              <Switch id="pw-switch" checked={usePw} onCheckedChange={setUsePw} />
            </div>
            <AnimatePresence initial={false}>
              {usePw && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="pt-4"><PasswordField value={password} onChange={setPassword} meter /></div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="mt-5 grid items-start gap-x-10 gap-y-5 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="cipher">Cipher</Label>
                <Select value={String(keyBits)} onValueChange={v => setKeyBits(Number(v) as KeyBits)}>
                  <SelectTrigger id="cipher" className="w-full"><Lock className="size-3.5" aria-hidden /><SelectValue /></SelectTrigger>
                  <SelectContent>{KEY_SIZES.map(k => <SelectItem key={k} value={String(k)}>AES-{k}-GCM{k === 256 && ' (recommended)'}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="compress">Compression</Label>
                <div className="flex h-12 items-center justify-between gap-3 border-4 border-input px-4">
                  <span className="text-sm">Auto-compress</span>
                  <Switch id="compress" checked={compress} onCheckedChange={setCompress} />
                </div>
              </div>
            </div>

            <div className="mt-5">
              <Label id="mode-l" className="mb-2">Bits per colour channel</Label>
              <ToggleGroup type="single" variant="outline" value={String(mode)} onValueChange={v => v && setMode(Number(v) as Mode)} aria-labelledby="mode-l" className="w-full">
                {MODES.map(m => (
                  <ToggleGroupItem key={m} value={String(m)} className="h-11 flex-1 font-mono data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">
                    LSB-{m}{px > 0 && <span className="ml-2 hidden text-[11px] opacity-70 sm:inline">{fmtBytes(capacityBytes(px, m))}</span>}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              <p className="mt-2 text-xs text-muted-foreground">{MODE_NOTE[mode]}</p>
            </div>
          </Panel>
        </div>
      </div>

      <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
        <MotionButton {...press} size="lg" disabled={!ready || busy} onClick={commit} className="h-14 flex-1 gap-2 text-base">
          {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Wand2 className="size-5" aria-hidden />}
          {busy ? 'Weaving bits…' : covers.length > 1 ? `Hide message in ${covers.length} images` : 'Hide message'}
          <kbd className="ml-2 hidden rounded border border-primary-foreground/30 px-1.5 font-mono text-[11px] sm:inline">Ctrl ↵</kbd>
        </MotionButton>
        {why && <p className="text-sm text-muted-foreground" role="status">{why}</p>}
      </div>

      <div ref={resultRef} aria-live="polite">
        <ResultView items={batch.filter(b => b.key === key)} activeId={activeId} beforeUrl={cover?.url ?? ''} onSelect={setActiveId} busy={busy && ready} />
      </div>
    </div>
  )
}
