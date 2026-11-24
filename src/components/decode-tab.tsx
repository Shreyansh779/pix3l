import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, Copy, FileDown, KeyRound, Loader2, ScanSearch, Share2, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { Badge } from '@/components/ui/8bit/badge'
import { Progress } from '@/components/ui/8bit/progress'
import { DropZone } from '@/components/drop-zone'
import { MotionButton, press } from '@/components/motion-button'
import { PixelReveal } from '@/components/pixel-reveal'
import { Panel } from '@/components/panel'
import { PasswordField } from '@/components/password-field'
import DecryptedText from '@/components/reactbits/DecryptedText'
import { celebrate } from '@/lib/celebrate'
import { addHistory } from '@/lib/history'
import { fmtBytes, loadImage, thumbnail } from '@/lib/image'
import { unpack, Pix3lError, type Unpacked } from '@/lib/payload'
import { download } from '@/lib/share'
import { extract, scan, type Scan } from '@/lib/stego'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'

type Status = 'scanning' | 'none' | 'locked' | 'wrong' | 'corrupt' | 'ok'
interface Item { id: string; name: string; size: number; url: string; thumb: string; data: ImageData; scan: Scan; body?: Uint8Array }
interface Outcome { status: Status; confidence: number; out?: Unpacked }

const LABEL: Record<Status, string> = { scanning: 'Scanning', none: 'Nothing found', locked: 'Locked', wrong: 'Wrong password', corrupt: 'Corrupt', ok: 'Decoded' }
const hex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, '0'))

async function decodeItem(it: Item, password: string): Promise<Outcome> {
  const h = it.scan.header
  if (!it.scan.magic) return { status: 'none', confidence: 0 }
  if (!h || !it.body) return { status: 'corrupt', confidence: 40 }
  try {
    return { status: 'ok', confidence: 100, out: await unpack(it.body, h.flags, password) }
  } catch (e) {
    const code = e instanceof Pix3lError ? e.code : 'CORRUPT'
    if (code === 'PASSWORD_REQUIRED') return { status: 'locked', confidence: 65 }
    if (code === 'BAD_PASSWORD') return { status: 'wrong', confidence: 65 }
    return { status: 'corrupt', confidence: 65 }
  }
}

const badgeTone = (s: Status) => (s === 'ok' ? 'bg-ok text-background' : s === 'none' ? 'bg-muted text-muted-foreground' : s === 'scanning' ? 'bg-muted text-foreground' : 'bg-destructive text-background')

export default function DecodeTab({ active }: { active: boolean }) {
  const { pending, setPending } = useStore()
  const [items, setItems] = useState<Item[]>([])
  const [selected, setSelected] = useState<string>()
  const [password, setPassword] = useState('')
  const [outcomes, setOutcomes] = useState<Record<string, Outcome>>({})
  const [working, setWorking] = useState(false)
  const [loading, setLoading] = useState(false)
  const run = useRef(0)
  const celebrated = useRef(new Set<string>())
  const itemsRef = useRef(items)
  itemsRef.current = items

  const addFiles = async (files: File[]) => {
    setLoading(true)
    const added: Item[] = []
    for (const f of files.slice(0, 20)) {
      try {
        const data = await loadImage(f)
        const s = scan(data.data)
        added.push({ id: crypto.randomUUID(), name: f.name, size: f.size, url: URL.createObjectURL(f), thumb: thumbnail(data, 96), data, scan: s, body: s.header ? extract(data.data, s.header) : undefined })
      } catch (e) { toast.error(`${f.name}: ${e instanceof Error ? e.message : 'could not read image'}`) }
    }
    setLoading(false)
    if (!added.length) return
    setItems(i => [...i, ...added])
    setSelected(s => s ?? added[0].id)
  }

  useEffect(() => {
    if (!pending.length) return
    const files = pending
    setPending([])
    void addFiles(files)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending])

  const decodeAll = async (list: Item[], pw: string, token: number) => {
    setWorking(true)
    const next: Record<string, Outcome> = {}
    for (const it of list) {
      next[it.id] = await decodeItem(it, pw)
      if (token !== run.current) return
    }
    setOutcomes(next)
    setWorking(false)
    for (const it of list) {
      const o = next[it.id]
      if (o.status === 'ok' && !celebrated.current.has(it.id)) {
        celebrated.current.add(it.id)
        celebrate()
        toast.success(`Message found in ${it.name}`)
        addHistory({ kind: 'decode', name: it.name, bytes: it.size, mode: it.scan.header?.mode, ok: true, thumb: it.thumb })
      }
    }
  }

  // Real-time extraction: re-run shortly after the image set or password changes.
  useEffect(() => {
    if (!items.length) { setOutcomes({}); return }
    const token = ++run.current
    const t = setTimeout(() => void decodeAll(items, password, token), password ? 450 : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, password])

  useEffect(() => {
    if (!active) return
    const go = () => { if (itemsRef.current.length) void decodeAll(itemsRef.current, password, ++run.current) }
    window.addEventListener('px3l:run', go)
    return () => window.removeEventListener('px3l:run', go)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, password])

  const remove = (id: string) => {
    const it = items.find(i => i.id === id)
    if (it) URL.revokeObjectURL(it.url)
    const rest = items.filter(i => i.id !== id)
    setItems(rest)
    if (selected === id) setSelected(rest[0]?.id)
  }

  const cur = items.find(i => i.id === selected)
  const o = cur ? outcomes[cur.id] : undefined
  const status: Status = o?.status ?? 'scanning'
  const text = o?.out?.message ?? ''
  const hit = items.filter(i => outcomes[i.id]?.status === 'ok')

  const copy = async () => { try { await navigator.clipboard.writeText(text); toast.success('Copied to clipboard') } catch { toast.error('Clipboard unavailable') } }
  const share = async () => {
    if (typeof navigator.share === 'function') { try { await navigator.share({ title: o?.out?.meta.title || 'Hidden message', text }); return } catch { return } }
    await copy()
  }
  const exportAll = () => {
    const body = hit.map(i => { const m = outcomes[i.id].out!; return `# ${i.name}${m.meta.title ? ` — ${m.meta.title}` : ''}\n${m.meta.author ? `Author: ${m.meta.author}\n` : ''}${m.meta.date ? `Date: ${m.meta.date}\n` : ''}\n${m.message}\n` }).join('\n---\n\n')
    download(new Blob([body], { type: 'text/plain' }), hit.length === 1 ? 'message.txt' : 'messages.txt')
  }

  const checks = cur ? [
    { label: 'Pix3l signature', ok: cur.scan.magic },
    { label: 'Header is consistent', ok: !!cur.scan.header },
    { label: 'Authenticated decryption', ok: status === 'ok' },
  ] : []

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="grid content-start gap-5">
        <Panel step="01 · Image" title="Drop the suspect image">
          <DropZone multiple guide={items.length === 0} loading={loading} onFiles={addFiles} title="Drop images to inspect" hint="PNG exports from Pix3l" />
          <AnimatePresence initial={false}>
            {items.length > 0 && (
              <motion.ul initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="mt-4 grid gap-2" aria-label="Images to decode">
                {items.map(i => {
                  const s = outcomes[i.id]?.status ?? 'scanning'
                  return (
                    <motion.li key={i.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 12 }}>
                      <div className={cn('flex items-center gap-3 rounded-lg border p-2 pr-2 transition-colors', i.id === selected ? 'border-primary bg-accent' : 'hover:bg-accent/60')}>
                        <button onClick={() => setSelected(i.id)} aria-pressed={i.id === selected} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                          <PixelReveal src={i.thumb} alt={i.name} className="size-11 shrink-0" />
                          <span className="min-w-0 flex-1"><span className="block truncate text-sm">{i.name}</span><span className="font-mono text-xs text-muted-foreground">{fmtBytes(i.size)}{i.scan.header && ` · LSB-${i.scan.header.mode}`}</span></span>
                          <Badge className={cn('font-mono', badgeTone(s))}>{LABEL[s]}</Badge>
                        </button>
                        <button onClick={() => remove(i.id)} aria-label={`Remove ${i.name}`} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground"><X className="size-4" /></button>
                      </div>
                    </motion.li>
                  )
                })}
              </motion.ul>
            )}
          </AnimatePresence>
        </Panel>

        <Panel step="02 · Key" title="Passphrase">
          <div className="flex items-center gap-2 pb-3 text-sm text-muted-foreground"><KeyRound className="size-4" aria-hidden />Leave empty for unprotected messages. Extraction updates as you type.</div>
          <PasswordField value={password} onChange={setPassword} />
        </Panel>
      </div>

      <div className="grid content-start gap-5">
        <Panel step="03 · Revealed" title="Hidden message"
          action={working && <Loader2 className="size-5 animate-spin text-primary" role="status" aria-label="Extracting" />}>
          <div className="min-h-44 rounded-xl border bg-background p-5" aria-live="polite">
            {!cur && <div className="grid h-36 place-items-center text-center text-muted-foreground"><span><ScanSearch className="mx-auto mb-2 size-6" aria-hidden />Add an image to look for hidden text</span></div>}
            {cur && status === 'ok' && o?.out && (
              <div>
                {(o.out.meta.title || o.out.meta.author || o.out.meta.date) && (
                  <div className="mb-3 flex flex-wrap gap-2 border-b pb-3">
                    {o.out.meta.title && <Badge variant="secondary">“{o.out.meta.title}”</Badge>}
                    {o.out.meta.author && <Badge variant="secondary">by {o.out.meta.author}</Badge>}
                    {o.out.meta.date && <Badge variant="secondary">{o.out.meta.date}</Badge>}
                  </div>
                )}
                {text.length < 160
                  ? <DecryptedText key={cur.id + text} text={text} animateOn="view" sequential revealDirection="start" speed={14} maxIterations={6} parentClassName="block text-2xl leading-snug break-words" />
                  : <p className="font-display text-lg leading-relaxed whitespace-pre-wrap">{text}</p>}
              </div>
            )}
            {cur && status !== 'ok' && (
              <div className="grid h-36 place-items-center text-center">
                <p className="text-muted-foreground">
                  {status === 'none' && 'No Pix3l signature in this image. It may be clean, or was re-saved as JPEG or resized.'}
                  {status === 'locked' && 'A message is here, protected by a passphrase. Enter it on the left.'}
                  {status === 'wrong' && 'That passphrase did not unlock the message.'}
                  {status === 'corrupt' && 'A signature was found but the data is damaged.'}
                  {status === 'scanning' && 'Scanning least significant bits…'}
                </p>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <MotionButton {...press} variant="outline" disabled={!text} onClick={copy} className="gap-2"><Copy className="size-4" aria-hidden />Copy</MotionButton>
            <MotionButton {...press} variant="outline" disabled={!text} onClick={share} className="gap-2"><Share2 className="size-4" aria-hidden />Share</MotionButton>
            <MotionButton {...press} variant="outline" disabled={!hit.length} onClick={exportAll} className="gap-2"><FileDown className="size-4" aria-hidden />Export{hit.length > 1 ? ` all (${hit.length})` : ' .txt'}</MotionButton>
          </div>
        </Panel>

        <Panel step="04 · Detection" title="Confidence">
          <div className="mb-2 flex items-baseline justify-between"><span className="font-display text-4xl tabular-nums">{o?.confidence ?? 0}<span className="text-xl text-muted-foreground">%</span></span><span className="font-mono text-xs text-muted-foreground">{cur?.scan.header ? `LSB-${cur.scan.header.mode} · ${fmtBytes(cur.scan.header.length)} payload` : 'no header'}</span></div>
          <Progress value={o?.confidence ?? 0} aria-label="Detection confidence" variant="retro" className="h-4" />
          <ul className="mt-4 grid gap-2 text-sm">
            {checks.map(c => (
              <li key={c.label} className="flex items-center gap-2">
                <span className={cn('grid size-5 place-items-center rounded-none', c.ok ? 'bg-ok text-background' : 'bg-muted text-muted-foreground')}>{c.ok ? <Check className="size-3" /> : <X className="size-3" />}</span>
                <span className={c.ok ? '' : 'text-muted-foreground'}>{c.label}</span>
              </li>
            ))}
          </ul>
          {cur?.body && (
            <div className="mt-4">
              <p className="mb-2 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Raw extracted bytes</p>
              <p className="rounded-lg bg-muted p-3 font-mono text-xs leading-relaxed break-all" aria-label="First extracted bytes in hexadecimal">
                {hex(cur.body.subarray(0, 48)).map((b, k) => <motion.span key={cur.id + k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: k * 0.015 }}>{b} </motion.span>)}
                {cur.body.length > 48 && <span className="text-muted-foreground">… +{cur.body.length - 48} B</span>}
              </p>
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
