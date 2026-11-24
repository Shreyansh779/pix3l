import { useMemo, useState } from 'react'
import { motion } from 'motion/react'
import { Panel, Segments, Stat } from '@/components/panel'
import CountUp from '@/components/reactbits/CountUp'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/8bit/toggle-group'
import type { EncodeResult } from '@/lib/encode'
import { fmtBytes, histogram } from '@/lib/image'
import { headerBytes, capacityBytes, MODES } from '@/lib/stego'
import { cn } from '@/lib/utils'

const bin = (b: number) => b.toString(2).padStart(8, '0')

/* ---------- Bit visualisation ---------- */
const GROUPS = [['Magic', 4], ['Mode', 1], ['Flags', 1], ['Length', 4]] as const

function Byte({ v, delay, tone }: { v: number; delay: number; tone: 'head' | 'body' }) {
  return (
    <li className="flex flex-col items-center gap-1" aria-label={`byte ${v.toString(16).padStart(2, '0')} binary ${bin(v)}`}>
      <div className="flex gap-0.5" aria-hidden>
        {bin(v).split('').map((b, i) => (
          <motion.span key={i} initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: delay + i * 0.012, type: 'spring', stiffness: 500, damping: 28 }}
            className={cn('size-3.5 rounded-[3px] border', b === '1' ? (tone === 'head' ? 'border-ok bg-ok' : 'border-primary bg-primary') : 'border-border bg-transparent')} />
        ))}
      </div>
      <span className="font-mono text-[10px] text-muted-foreground" aria-hidden>{v.toString(16).padStart(2, '0')}</span>
    </li>
  )
}

export function BitView({ r }: { r: EncodeResult }) {
  const head = headerBytes({ mode: r.mode, flags: r.flags, length: r.usedBytes })
  const px = Array.from({ length: 4 }, (_, i) => Array.from(r.encoded.data.subarray(i * 4, i * 4 + 3)))
  const starts = GROUPS.map((_, i) => GROUPS.slice(0, i).reduce((a, g) => a + g[1], 0))
  return (
    <Panel step="Bits" title="What is actually hidden" className="lg:col-span-2">
      <p className="mb-4 max-w-2xl text-sm text-muted-foreground">Every bit below sits in the lowest bit of a colour channel. The header (green) is always written 1 bit per channel; the encrypted payload (orange) uses LSB-{r.mode}.</p>
      <div className="flex flex-wrap gap-x-6 gap-y-4">
        {GROUPS.map(([name, n], g) => {
          const start = starts[g]; const slice = Array.from(head.subarray(start, start + n))
          return (
            <div key={name}>
              <p className="mb-1.5 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{name}</p>
              <ul className="flex gap-2">{slice.map((v, i) => <Byte key={i} v={v} delay={(start + i) * 0.04} tone="head" />)}</ul>
            </div>
          )
        })}
      </div>
      <p className="mt-5 mb-1.5 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Payload · salt · iv · ciphertext (first 20 of {r.body.length} bytes)</p>
      <ul className="flex flex-wrap gap-2">{Array.from(r.body.subarray(0, 20)).map((v, i) => <Byte key={i} v={v} delay={0.5 + i * 0.03} tone="body" />)}</ul>

      <p className="mt-6 mb-2 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Where the first header bits live · pixels 0–3</p>
      <div className="grid gap-2 sm:grid-cols-4">
        {px.map((p, i) => (
          <div key={i} className="rounded-lg border p-2.5 font-mono text-xs">
            <p className="mb-1 text-muted-foreground">pixel {i}</p>
            {p.map((v, c) => <p key={c} className="flex justify-between"><span className="text-muted-foreground">{'RGB'[c]}</span><span>{bin(v).slice(0, 7)}<b className="text-primary">{bin(v)[7]}</b></span></p>)}
          </div>
        ))}
      </div>
    </Panel>
  )
}

/* ---------- Capacity ---------- */
export function CapacityChart({ r }: { r: EncodeResult }) {
  const pct = (r.usedBytes / r.capacity) * 100
  const px = r.encoded.width * r.encoded.height
  const caps = MODES.map(m => ({ m, cap: capacityBytes(px, m) }))
  const max = Math.max(...caps.map(c => c.cap))
  return (
    <Panel step="Capacity" title="How much of the image is used">
      <p className="font-display text-2xl tabular-nums sm:text-3xl"><CountUp to={pct} decimals={pct < 1 ? 2 : 1} duration={1} suffix="%" /></p>
      <p className="mt-1 mb-4 text-base text-muted-foreground">{fmtBytes(r.usedBytes)} of {fmtBytes(r.capacity)} in LSB-{r.mode}</p>
      <Segments value={Math.max(pct, pct > 0 ? 4 : 0)} total={25} label={`${pct.toFixed(2)} percent of capacity used`} />
      <p className="mt-6 mb-2 font-mono text-[11px] tracking-widest text-muted-foreground uppercase">Capacity by mode</p>
      <ul className="grid gap-3">
        {caps.map(({ m, cap }) => (
          <li key={m} className="grid grid-cols-[3.5rem_1fr_5rem] items-center gap-3" title={`LSB-${m}: ${fmtBytes(cap)}`}>
            <span className={cn('font-mono text-xs', m === r.mode && 'text-primary')}>LSB-{m}</span>
            <span className="h-4 bg-muted"><motion.span className={cn('block h-full', m === r.mode ? 'bg-primary' : 'bg-muted-foreground/50')} initial={{ width: 0 }} animate={{ width: `${(cap / max) * 100}%` }} transition={{ duration: 0.8 }} /></span>
            <span className="text-right font-mono text-xs text-muted-foreground">{fmtBytes(cap)}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/* ---------- File size ---------- */
function Bars({ list, m, tone }: { list: { label: string; v: number; c?: string }[]; m: number; tone?: string }) {
  return (
    <ul className="grid gap-3">
      {list.map(x => (
        <li key={x.label}>
          <div className="mb-1 flex justify-between text-sm"><span>{x.label}</span><span className="font-mono text-xs text-muted-foreground">{fmtBytes(x.v)}</span></div>
          <span className="block h-4 bg-muted"><motion.span className={cn('block h-full', x.c ?? tone)} initial={{ width: 0 }} animate={{ width: `${Math.max(1.5, (x.v / m) * 100)}%` }} transition={{ duration: 0.8 }} /></span>
        </li>
      ))}
    </ul>
  )
}

export function SizeCompare({ r }: { r: EncodeResult }) {
  const rows = [
    { label: 'Original file', v: r.originalSize, c: 'bg-muted-foreground/60' },
    { label: 'Pix3l PNG', v: r.encodedSize, c: 'bg-primary' },
  ]
  const max = Math.max(...rows.map(x => x.v))
  const steps = [
    { label: 'Message + metadata', v: r.rawLen },
    { label: r.compressed ? 'Compressed' : 'Compression skipped', v: r.packedLen },
    { label: `AES-${r.keyBits} payload`, v: r.usedBytes },
  ]
  const sm = Math.max(...steps.map(x => x.v))
  const delta = ((r.encodedSize - r.originalSize) / r.originalSize) * 100
  return (
    <Panel step="Size" title="Before and after">
      <Bars list={rows} m={max} />
      <p className="mt-3 text-xs text-muted-foreground">{delta >= 0 ? '+' : ''}{delta.toFixed(0)}% — PNG is lossless, so a JPEG cover grows. The hidden data itself adds no size.</p>
      <p className="mt-5 mb-3 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Payload pipeline</p>
      <Bars list={steps} m={sm} tone="bg-ok" />
    </Panel>
  )
}

/* ---------- Stealth ---------- */
const BANDS = [[40, 'Easily flagged'], [65, 'Moderate'], [85, 'Hard to detect'], [101, 'Very hard to detect']] as const

export function StealthMeter({ r }: { r: EncodeResult }) {
  const label = BANDS.find(b => r.stealth < b[0])![1]
  return (
    <Panel step="Stealth" title="How hard is it to notice?">
      <p className="font-display text-3xl tabular-nums sm:text-4xl"><CountUp to={r.stealth} duration={1} /><span className="text-base text-muted-foreground"> / 100</span></p>
      <p className="mt-1 mb-4 font-mono text-xs tracking-widest text-primary uppercase">{label}</p>
      <Segments value={r.stealth} total={20} zones label={`Stealth score ${r.stealth} out of 100, ${label}`} />
      <div className="mt-6 grid grid-cols-3 gap-3">
        <Stat label="PSNR" value={r.psnr >= 99 ? '∞' : r.psnr.toFixed(0)} hint="dB" />
        <Stat label="Channels" value={`${((r.changedChannels / (r.totalPixels * 3)) * 100).toFixed(1)}%`} hint="altered" />
        <Stat label="Depth" value={`LSB-${r.mode}`} hint="bits / channel" />
      </div>
      <p className="mt-4 text-sm text-muted-foreground">A heuristic from image distortion and how many channels were touched. Statistical steganalysis (chi-square, RS) can still flag LSB embedding in heavily filled images.</p>
    </Panel>
  )
}

/* ---------- Histogram ---------- */
type Ch = 'all' | 'r' | 'g' | 'b'
const CHS = [['r', 'var(--ch-r)', 0], ['g', 'var(--ch-g)', 256], ['b', 'var(--ch-b)', 512]] as const

export function Histogram({ r }: { r: EncodeResult }) {
  const [ch, setCh] = useState<Ch>('all')
  const [hover, setHover] = useState<number | null>(null)
  const { a, b } = useMemo(() => ({ a: histogram(r.original), b: histogram(r.encoded) }), [r])
  const shown = CHS.filter(c => ch === 'all' || c[0] === ch)
  const max = Math.max(1, ...shown.flatMap(([, , o]) => [...a.subarray(o, o + 256), ...b.subarray(o, o + 256)]))
  const y = (v: number) => 100 - Math.sqrt(v / max) * 96 // sqrt scale keeps small tones visible next to dominant peaks
  const line = (h: Uint32Array, o: number) => Array.from({ length: 256 }, (_, i) => `${i === 0 ? 'M' : 'L'}${i} ${y(h[o + i])}`).join(' ')
  const dmax = Math.max(1, ...shown.flatMap(([, , o]) => Array.from({ length: 256 }, (_, i) => Math.abs(b[o + i] - a[o + i]))))
  const shift = Math.max(...shown.flatMap(([, , o]) => Array.from({ length: 256 }, (_, i) => Math.abs(b[o + i] - a[o + i])))) / max
  return (
    <Panel step="Histogram" title="Colour distribution, before vs after" className="lg:col-span-2"
      action={<ToggleGroup type="single" variant="outline" size="sm" value={ch} onValueChange={v => v && setCh(v as Ch)} aria-label="Channel">
        {(['all', 'r', 'g', 'b'] as const).map(c => <ToggleGroupItem key={c} value={c} className="font-mono uppercase">{c}</ToggleGroupItem>)}
      </ToggleGroup>}>
      <div className="relative" onPointerMove={e => { const bb = e.currentTarget.getBoundingClientRect(); setHover(Math.max(0, Math.min(255, Math.floor(((e.clientX - bb.left) / bb.width) * 256)))) }} onPointerLeave={() => setHover(null)}>
        <svg viewBox="0 0 256 100" preserveAspectRatio="none" className="h-44 w-full overflow-visible rounded-lg bg-background" role="img" aria-label="Overlaid histograms of the original and the encoded image">
          {[25, 50, 75].map(g => <line key={g} x1="0" x2="256" y1={g} y2={g} stroke="var(--border)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />)}
          {shown.map(([k, col, o]) => (
            <g key={k}>
              <path d={`${line(b, o)} L255 100 L0 100 Z`} fill={col} opacity="0.22" />
              <path d={line(a, o)} fill="none" stroke={col} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeDasharray="4 3" />
              <path d={line(b, o)} fill="none" stroke={col} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
            </g>
          ))}
          {hover !== null && <line x1={hover + 0.5} x2={hover + 0.5} y1="0" y2="100" stroke="var(--foreground)" strokeWidth="1" vectorEffect="non-scaling-stroke" />}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 rounded-md border bg-popover px-2.5 py-1.5 font-mono text-xs shadow-md" style={{ left: `${Math.min(70, (hover / 256) * 100)}%` }}>
            <p className="mb-0.5 text-muted-foreground">value {hover}</p>
            {shown.map(([k, , o]) => <p key={k}><span className="uppercase">{k}</span> {a[o + hover]} → {b[o + hover]}</p>)}
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-2"><svg width="22" height="6" aria-hidden><line x1="0" y1="3" x2="22" y2="3" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" /></svg>Original</span>
        <span className="flex items-center gap-2"><svg width="22" height="6" aria-hidden><line x1="0" y1="3" x2="22" y2="3" stroke="currentColor" strokeWidth="1.5" /></svg>With message</span>
        {CHS.map(([k, col]) => <span key={k} className="flex items-center gap-2"><span className="size-2.5 rounded-none" style={{ background: col }} aria-hidden />{k.toUpperCase()}</span>)}
        <span className="ml-auto font-mono">largest bin shift {(shift * 100).toFixed(2)}% of peak</span>
      </div>
      <p className="mt-5 mb-2 font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">Change per value (after − before, scaled)</p>
      <svg viewBox="0 0 256 40" preserveAspectRatio="none" className="h-16 w-full rounded-lg bg-background" role="img" aria-label="Per-value change in pixel counts">
        <line x1="0" x2="256" y1="20" y2="20" stroke="var(--border)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
        {shown.flatMap(([k, col, o]) => Array.from({ length: 256 }, (_, i) => { const d = b[o + i] - a[o + i]; const h = (Math.abs(d) / dmax) * 19; return <rect key={k + i} x={i} width="0.9" y={d >= 0 ? 20 - h : 20} height={h} fill={col} opacity="0.85" /> }))}
      </svg>
    </Panel>
  )
}
