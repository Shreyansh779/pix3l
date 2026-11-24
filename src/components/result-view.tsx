import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'motion/react'
import { Archive, ChevronDown, Download, Link2, Share2, TriangleAlert } from 'lucide-react'
import toast from 'react-hot-toast'
import { zipSync } from 'fflate'
import { Badge } from '@/components/ui/8bit/badge'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/8bit/dropdown-menu'
import { Slider } from '@/components/ui/8bit/slider'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/8bit/toggle-group'
import { MotionButton, press } from '@/components/motion-button'
import { Panel, Stat } from '@/components/panel'
import { stegoName, type EncodeResult } from '@/lib/encode'
import { amplified, drawTo, fmtBytes, heatmap, RAMP_CSS } from '@/lib/image'
import { canNativeShare, download, makeShareLink } from '@/lib/share'
import { cn } from '@/lib/utils'

export interface BatchItem { id: string; name: string; key: string; result?: EncodeResult; error?: string }
type View = 'compare' | 'heatmap' | 'amplified'

export async function downloadResult(r: EncodeResult) {
  download(r.blob, stegoName(r.name))
}

async function downloadAll(items: EncodeResult[]) {
  const files: Record<string, [Uint8Array, { level: 0 }]> = {}
  for (const r of items) files[stegoName(r.name)] = [new Uint8Array(await r.blob.arrayBuffer()), { level: 0 }]
  download(new Blob([zipSync(files) as unknown as BlobPart], { type: 'application/zip' }), 'px3l-images.zip')
}

function Compare({ before, after, w, h }: { before: string; after: string; w: number; h: number }) {
  const [pos, setPos] = useState(50)
  const box = useRef<HTMLDivElement>(null)
  const move = (x: number) => {
    const r = box.current!.getBoundingClientRect()
    setPos(Math.max(0, Math.min(100, ((x - r.left) / r.width) * 100)))
  }
  return (
    <div>
      <div
        ref={box}
        className="relative w-full cursor-ew-resize touch-none overflow-hidden rounded-xl border bg-muted select-none"
        style={{ aspectRatio: `${w} / ${h}` }}
        onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); move(e.clientX) }}
        onPointerMove={e => { if (e.buttons) move(e.clientX) }}
      >
        <img src={before} alt="Original cover image" className="absolute inset-0 size-full object-contain" draggable={false} />
        <img src={after} alt="Image with hidden message" className="absolute inset-0 size-full object-contain" style={{ clipPath: `inset(0 0 0 ${pos}%)` }} draggable={false} />
        <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary shadow-[0_0_0_1px_rgba(0,0,0,.25)]" style={{ left: `${pos}%` }} aria-hidden>
          <span className="absolute top-1/2 left-1/2 grid size-8 -translate-1/2 place-items-center rounded-none bg-primary text-primary-foreground shadow-lg">⇆</span>
        </div>
        <Badge variant="secondary" className="absolute top-2 left-2 font-mono">Original</Badge>
        <Badge className="absolute top-2 right-2 font-mono">With message</Badge>
      </div>
      <Slider className="mt-4" value={[pos]} min={0} max={100} step={1} onValueChange={v => setPos(v[0])} aria-label="Before and after comparison position" />
    </div>
  )
}

function Mapped({ result, view, gain }: { result: EncodeResult; view: Exclude<View, 'compare'>; gain: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const img = useMemo(
    () => (view === 'heatmap' ? heatmap(result.original, result.encoded, result.mode) : amplified(result.original, result.encoded, gain)),
    [result, view, gain],
  )
  useEffect(() => { if (ref.current) drawTo(ref.current, img) }, [img])
  return (
    <div>
      <canvas ref={ref} className="h-auto w-full rounded-xl border bg-muted" role="img"
        aria-label={view === 'heatmap' ? 'Heatmap of changed pixels' : 'Amplified pixel difference'} />
      {view === 'heatmap' ? (
        <div className="mt-3">
          <div className="h-2.5 rounded-none" style={{ background: RAMP_CSS }} aria-hidden />
          <div className="mt-1 flex justify-between font-mono text-[11px] text-muted-foreground"><span>small change</span><span>large change · grey = untouched</span></div>
        </div>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">Difference × {gain} around mid-grey. Flat grey means identical pixels.</p>
      )}
    </div>
  )
}

export function ResultView({ items, activeId, beforeUrl, onSelect, busy }: { items: BatchItem[]; activeId?: string; beforeUrl: string; onSelect: (id: string) => void; busy: boolean }) {
  const [view, setView] = useState<View>('compare')
  const [gain, setGain] = useState(64)
  const current = items.find(i => i.id === activeId)
  const r = current?.result
  const oks = items.filter(i => i.result).map(i => i.result!)

  const copyLink = async () => {
    if (!r) return
    try { await navigator.clipboard.writeText(await makeShareLink(r.blob)); toast.success('Share link copied') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Could not create link') }
  }
  const nativeShare = async () => {
    if (!r) return
    const f = new File([r.blob], stegoName(r.name), { type: 'image/png' })
    if (!canNativeShare(f)) return void toast.error('Sharing files is not supported on this device')
    try { await navigator.share({ files: [f], title: 'Pix3l image' }) } catch { /* cancelled */ }
  }

  if (current?.error) {
    return (
      <Panel step="04 · Result" title="Could not hide the message">
        <p className="flex items-start gap-2 text-destructive" role="alert"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />{current.error}</p>
        <p className="mt-2 text-sm text-muted-foreground">Shorten the message, switch to a higher bit depth, or use a larger image.</p>
      </Panel>
    )
  }
  if (!r) return busy ? <Panel step="04 · Result" title="Weaving bits into pixels…"><div className="h-48 animate-pulse rounded-xl bg-muted" /></Panel> : null

  const delta = ((r.encodedSize - r.originalSize) / r.originalSize) * 100
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
      <Panel step="04 · Result" title="Live preview"
        action={<ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={v => v && setView(v as View)} aria-label="Preview mode">
          <ToggleGroupItem value="compare">Compare</ToggleGroupItem>
          <ToggleGroupItem value="heatmap">Heatmap</ToggleGroupItem>
          <ToggleGroupItem value="amplified">Amplified</ToggleGroupItem>
        </ToggleGroup>}>
        <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
          <div>
            {view === 'compare' ? <Compare before={beforeUrl} after={r.url} w={r.encoded.width} h={r.encoded.height} /> : <Mapped result={r} view={view} gain={gain} />}
            {view === 'amplified' && <Slider className="mt-4" value={[gain]} min={8} max={128} step={8} onValueChange={v => setGain(v[0])} aria-label="Difference amplification" />}
          </div>
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-2 gap-4">
              <Stat label="File size" value={fmtBytes(r.encodedSize)} hint={`${delta >= 0 ? '+' : ''}${delta.toFixed(0)}% vs ${fmtBytes(r.originalSize)}`} />
              <Stat label="Pixels altered" value={`${((r.changedPixels / r.totalPixels) * 100).toFixed(2)}%`} hint={`${r.changedPixels.toLocaleString()} px`} />
              <Stat label="PSNR" value={`${r.psnr >= 99 ? '∞' : r.psnr.toFixed(1)} dB`} hint="above 50 dB is invisible" />
              <Stat label="Payload" value={fmtBytes(r.usedBytes)} hint={`AES-${r.keyBits}-GCM${r.compressed ? ' · deflated' : ''}`} />
            </div>
            <div className="mt-auto flex gap-2">
              <MotionButton {...press} size="lg" className="h-12 flex-1 gap-2" onClick={() => downloadResult(r)}>
                <Download className="size-4" aria-hidden /> Download PNG <span className="font-mono text-xs opacity-80">{fmtBytes(r.encodedSize)}</span>
              </MotionButton>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <MotionButton {...press} size="lg" variant="outline" className="h-12 px-3" aria-label="More share and export options"><ChevronDown className="size-4" /></MotionButton>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuItem onSelect={copyLink}><Link2 /> Copy share link</DropdownMenuItem>
                  <DropdownMenuItem onSelect={nativeShare}><Share2 /> Share via device…</DropdownMenuItem>
                  {oks.length > 1 && (<><DropdownMenuSeparator /><DropdownMenuItem onSelect={() => downloadAll(oks)}><Archive /> Download all ({oks.length}) as .zip</DropdownMenuItem></>)}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
            <p className="text-xs text-muted-foreground">Share only the PNG. Re-saving as JPEG, resizing or screenshots will destroy the hidden message.</p>
          </div>
        </div>

        {items.length > 1 && (
          <ul className="mt-6 grid gap-2 border-t pt-5 sm:grid-cols-2" aria-label="Batch results">
            {items.map(i => (
              <li key={i.id}>
                <button onClick={() => onSelect(i.id)} aria-pressed={i.id === activeId}
                  className={cn('flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm transition-colors hover:bg-accent', i.id === activeId && 'border-primary bg-accent')}>
                  <span className="truncate">{i.name}</span>
                  {i.error ? <Badge variant="destructive">Too large</Badge> : <span className="font-mono text-xs text-muted-foreground">{fmtBytes(i.result!.encodedSize)}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </motion.div>
  )
}
