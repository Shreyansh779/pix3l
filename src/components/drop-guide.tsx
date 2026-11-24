import { motion } from 'motion/react'
import { cn } from '@/lib/utils'

type Palette = Record<string, string>

export function Sprite({ rows, palette, px = 4, className }: { rows: string[]; palette: Palette; px?: number; className?: string }) {
  const w = rows[0].length
  return (
    <svg width={w * px} height={rows.length * px} viewBox={`0 0 ${w} ${rows.length}`} aria-hidden className={className}>
      {rows.flatMap((row, y) => [...row].map((c, x) => palette[c] && <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={palette[c]} />))}
    </svg>
  )
}

const FILE = ['11111110', '12222211', '12222121', '12222111', '12332221', '13333321', '13443331', '14444441', '12222221', '11111111']
const FILE_COLORS = { 1: 'var(--foreground)', 2: 'var(--card)', 3: 'var(--primary)', 4: 'var(--ok)' }
const CURSOR = ['1......', '11.....', '121....', '1221...', '12221..', '122221.', '1222221', '12211..', '1.121..', '...11..']
const CURSOR_COLORS = { 1: '#000000', 2: '#ffffff' }
export const ARROW = ['..111..', '..111..', '1111111', '.11111.', '..111..', '...1...']

export const steps = (n: number) => (t: number) => Math.floor(t * n) / n
export const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** A looping pixel demo: a cursor drags a file in from the corner and drops it onto the zone's icon. */
export function DropDemo() {
  if (reduced()) return null
  const T = 3.8
  return (
    <div data-guide className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      <motion.div
        className="absolute top-1/2 left-1/2"
        initial={{ x: -170, y: -110, opacity: 0, scale: 1 }}
        animate={{ x: [-170, -170, 0, 0, 0, 0], y: [-110, -110, -62, -62, -50, -50], opacity: [0, 1, 1, 1, 0, 0], scale: [1, 1, 1, 1, 0.5, 0.5] }}
        transition={{ duration: T, times: [0, 0.08, 0.5, 0.62, 0.72, 1], repeat: Infinity, ease: steps(9) }}
      >
        <Sprite rows={FILE} palette={FILE_COLORS} px={4} className="absolute -top-5 -left-4" />
        <Sprite rows={CURSOR} palette={CURSOR_COLORS} px={3} className="absolute top-1 left-2 drop-shadow-[2px_2px_0_rgba(0,0,0,.35)]" />
      </motion.div>
      {/* landing sparkle: four pixels pop outward when the file arrives */}
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => (
        <motion.span
          key={`${dx}${dy}`}
          className="absolute top-1/2 left-1/2 size-1.5 bg-primary"
          style={{ marginTop: -50 }}
          initial={{ opacity: 0 }}
          animate={{ x: [0, 0, dx * 30, dx * 30], y: [0, 0, dy * 24, dy * 24], opacity: [0, 1, 0, 0] }}
          transition={{ duration: T, times: [0, 0.7, 0.86, 1], repeat: Infinity, ease: steps(5) }}
        />
      ))}
    </div>
  )
}

/** "Drop here" tag with a bouncing pixel arrow pointing at the zone below it. */
export function StartHere({ label = 'Drop a file here', className }: { label?: string; className?: string }) {
  const still = reduced()
  return (
    <div data-guide className={cn("flex items-center justify-center gap-3", className)} aria-hidden>
      <span className="bg-primary px-3 py-1.5 font-mono text-xs tracking-widest text-primary-foreground uppercase">{label}</span>
      <motion.span animate={still ? undefined : { y: [0, 6, 0] }} transition={{ duration: 0.9, repeat: Infinity, ease: steps(3) }}>
        <Sprite rows={ARROW} palette={{ 1: 'var(--primary)' }} px={5} />
      </motion.span>
    </div>
  )
}
