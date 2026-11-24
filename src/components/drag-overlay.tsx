import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ARROW, reduced, Sprite, steps } from '@/components/drop-guide'
import { useStore } from '@/store'

const COLORS = ['#ff5ea8', '#8b7cf6', '#3ee6a0', '#fbbf24', '#f2ecff']
const PAD = 16
const findZone = () => [...document.querySelectorAll<HTMLElement>('[data-dropzone]')].find(z => z.offsetParent !== null) ?? null
const sameRect = (a: DOMRect | null, b: DOMRect | null) => (a && b ? a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height : a === b)

/** Falling pixel squares across the whole screen. */
function Rain() {
  const drops = useMemo(() => Array.from({ length: 34 }, (_, i) => {
    const r = (n: number) => ((Math.sin(i * 91.7 + n * 13.3) + 1) / 2)
    return { x: r(1) * 100, size: 6 + Math.round(r(2) * 3) * 3, delay: r(3) * 2.4, dur: 2.2 + r(4) * 1.8, c: COLORS[i % COLORS.length] }
  }), [])
  return (
    <>
      {drops.map((d, i) => (
        <motion.span key={i} className="absolute top-0" style={{ left: `${d.x}%`, width: d.size, height: d.size, background: d.c, opacity: 0.85 }}
          initial={{ y: '-6vh' }} animate={{ y: '106vh' }} transition={{ duration: d.dur, delay: d.delay, repeat: Infinity, ease: steps(18) }} />
      ))}
    </>
  )
}

function Arrow({ rotate, bounce, style }: { rotate: number; bounce: { x?: number[]; y?: number[] }; style: React.CSSProperties }) {
  return (
    <motion.div className="absolute" style={style} animate={reduced() ? undefined : bounce} transition={{ duration: 0.7, repeat: Infinity, ease: steps(4) }}>
      <div style={{ transform: `rotate(${rotate}deg)` }}><Sprite rows={ARROW} palette={{ 1: '#ff5ea8' }} px={7} className="drop-shadow-[3px_3px_0_rgba(0,0,0,.5)]" /></div>
    </motion.div>
  )
}

function Label({ children, sub }: { children: string; sub?: string }) {
  return (
    <div className="text-center">
      <p className="inline-block bg-primary px-5 py-3 font-display text-sm text-primary-foreground shadow-[6px_6px_0_0_rgba(0,0,0,.5)] sm:text-xl">
        {children}<motion.span animate={{ opacity: [1, 0] }} transition={{ duration: 0.6, repeat: Infinity, ease: steps(1) }}>_</motion.span>
      </p>
      {sub && <p className="mt-3 font-mono text-xs tracking-widest text-white uppercase">{sub}</p>}
    </div>
  )
}

/**
 * Full-screen guide shown while a file is dragged over the page: the screen dims, the drop zone is spotlighted
 * with pixel arrows pointing at it, and the page scrolls it into view. Dropping anywhere hands the file to that zone.
 */
export function DragOverlay() {
  const { setTab } = useStore()
  const [on, setOn] = useState(false)
  const [rect, setRect] = useState<DOMRect | null>(null)
  const depth = useRef(0)

  useEffect(() => {
    const isFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files')
    const start = () => { setOn(true); findZone()?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }
    const stop = () => { depth.current = 0; setOn(false) }
    const send = (files: File[]) => window.dispatchEvent(new CustomEvent('px3l:drop', { detail: files }))

    const enter = (e: DragEvent) => { if (isFiles(e) && ++depth.current === 1) start() }
    const over = (e: DragEvent) => { if (isFiles(e)) e.preventDefault() }
    const leave = (e: DragEvent) => { if (!isFiles(e)) return; depth.current = Math.max(0, depth.current - 1); if (!depth.current || !e.relatedTarget) stop() }
    const drop = (e: DragEvent) => {
      if (!isFiles(e)) return
      e.preventDefault()
      stop()
      const files = Array.from(e.dataTransfer?.files ?? [])
      if (!files.length) return
      if (findZone()) send(files)
      else { setTab('encode'); setTimeout(() => send(files), 250) }
    }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') stop() }

    window.addEventListener('dragenter', enter)
    window.addEventListener('dragover', over)
    window.addEventListener('dragleave', leave)
    window.addEventListener('drop', drop)
    window.addEventListener('px3l:dragend', stop)
    window.addEventListener('keydown', esc)
    return () => {
      window.removeEventListener('dragenter', enter)
      window.removeEventListener('dragover', over)
      window.removeEventListener('dragleave', leave)
      window.removeEventListener('drop', drop)
      window.removeEventListener('px3l:dragend', stop)
      window.removeEventListener('keydown', esc)
    }
  }, [setTab])

  useEffect(() => {
    document.documentElement.toggleAttribute("data-dragging", on)
    return () => document.documentElement.removeAttribute("data-dragging")
  }, [on])

  // Follow the zone while the page scrolls it into view.
  useEffect(() => {
    if (!on) return
    let raf = 0
    const loop = () => {
      const next = findZone()?.getBoundingClientRect() ?? null
      setRect(prev => (sameRect(prev, next) ? prev : next))
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [on])

  const cx = rect ? rect.left + rect.width / 2 : 0
  const cy = rect ? rect.top + rect.height / 2 : 0
  const labelAbove = !!rect && rect.top > 150

  return (
    <AnimatePresence>
      {on && (
        <motion.div key="overlay" className="pointer-events-none fixed inset-0 z-[80] overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
          <p className="sr-only" role="status">Drop your image to add it</p>
          {rect ? (
            <>
              {/* Spotlight: the box-shadow dims everything except the drop zone. */}
              <motion.div
                className="absolute border-4 border-dashed"
                style={{ left: rect.left - PAD, top: rect.top - PAD, width: rect.width + PAD * 2, height: rect.height + PAD * 2, boxShadow: '0 0 0 100vmax rgb(8 5 25 / 0.82)' }}
                animate={{ borderColor: ['#ff5ea8', '#fbbf24', '#3ee6a0', '#ff5ea8'] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: steps(4) }}
              />
              <Arrow rotate={0} bounce={{ y: [0, 10, 0] }} style={{ left: cx - 24, top: rect.top - PAD - 62 }} />
              <Arrow rotate={180} bounce={{ y: [0, -10, 0] }} style={{ left: cx - 24, top: rect.bottom + PAD + 18 }} />
              <Arrow rotate={-90} bounce={{ x: [0, 10, 0] }} style={{ left: Math.max(6, rect.left - PAD - 66), top: cy - 21 }} />
              <Arrow rotate={90} bounce={{ x: [0, -10, 0] }} style={{ left: Math.min(innerWidth - 54, rect.right + PAD + 20), top: cy - 21 }} />
              <div className="absolute -translate-x-1/2" style={{ left: Math.min(Math.max(cx, 190), innerWidth - 190), top: labelAbove ? rect.top - PAD - 140 : rect.bottom + PAD + 90 }}>
                <Label sub="Release anywhere to add">DROP IT HERE</Label>
              </div>
            </>
          ) : (
            <>
              <div className="absolute inset-0 bg-[rgb(8_5_25/0.82)]" />
              <div className="absolute inset-x-0 top-1/2 -translate-y-1/2"><Label sub="No drop zone here · we'll switch you to Encode">DROP TO START</Label></div>
            </>
          )}
          {!reduced() && <Rain />}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
