import { useEffect, useRef, useState } from 'react'
import { Panel } from '@/components/panel'
import { Slider } from '@/components/ui/8bit/slider'
import type { EncodeResult } from '@/lib/encode'
import { drawTo } from '@/lib/image'
import { cn } from '@/lib/utils'

const CELL = 18
const px = (d: ImageData, x: number, y: number) => { const i = (y * d.width + x) * 4; return [d.data[i], d.data[i + 1], d.data[i + 2]] }
const bin = (v: number) => v.toString(2).padStart(8, '0')
const hex = (c: number[]) => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('')

export function PixelInspector({ r }: { r: EncodeResult }) {
  const main = useRef<HTMLCanvasElement>(null)
  const zoom = useRef<HTMLCanvasElement>(null)
  const [pos, setPos] = useState({ x: 0, y: 0 })
  const [radius, setRadius] = useState(4)
  const { width: W, height: H } = r.encoded

  useEffect(() => { if (main.current) drawTo(main.current, r.encoded) }, [r])
  useEffect(() => { setPos(p => ({ x: Math.min(p.x, W - 1), y: Math.min(p.y, H - 1) })) }, [W, H])

  useEffect(() => {
    const c = zoom.current
    if (!c) return
    const n = radius * 2 + 1
    c.width = c.height = n * CELL
    const g = c.getContext('2d')!
    g.fillStyle = '#000'
    g.fillRect(0, 0, c.width, c.height)
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const x = pos.x + dx, y = pos.y + dy
      if (x < 0 || y < 0 || x >= W || y >= H) continue
      const col = px(r.encoded, x, y)
      g.fillStyle = `rgb(${col})`
      g.fillRect((dx + radius) * CELL + 1, (dy + radius) * CELL + 1, CELL - 2, CELL - 2)
    }
    g.strokeStyle = '#fff'
    g.lineWidth = 2
    g.strokeRect(radius * CELL + 1, radius * CELL + 1, CELL - 2, CELL - 2)
  }, [pos, radius, r, W, H])

  const pick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const b = e.currentTarget.getBoundingClientRect()
    setPos({ x: Math.max(0, Math.min(W - 1, Math.floor(((e.clientX - b.left) / b.width) * W))), y: Math.max(0, Math.min(H - 1, Math.floor(((e.clientY - b.top) / b.height) * H))) })
  }
  const key = (e: React.KeyboardEvent) => {
    const s = e.shiftKey ? 10 : 1
    const d: Record<string, [number, number]> = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }
    const m = d[e.key]
    if (!m) return
    e.preventDefault()
    setPos(p => ({ x: Math.max(0, Math.min(W - 1, p.x + m[0])), y: Math.max(0, Math.min(H - 1, p.y + m[1])) }))
  }

  const a = px(r.original, pos.x, pos.y)
  const b = px(r.encoded, pos.x, pos.y)
  const ptr = { left: `${((pos.x + 0.5) / W) * 100}%`, top: `${((pos.y + 0.5) / H) * 100}%` }

  return (
    <Panel step="Inspector" title="Zoom into individual pixels" className="lg:col-span-2">
      <div className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
        <div>
          <div className="relative">
            <canvas ref={main} tabIndex={0} onPointerDown={pick} onPointerMove={e => e.buttons && pick(e)} onKeyDown={key}
              className="h-auto w-full cursor-crosshair touch-none rounded-xl border"
              aria-label={`Image. Pixel ${pos.x}, ${pos.y} selected. Use arrow keys to move, Shift for larger steps.`} role="application" />
            <span className="pointer-events-none absolute size-4 -translate-1/2 rounded-none border-2 border-white bg-primary/40 shadow-[0_0_0_1.5px_rgba(0,0,0,.6)]" style={ptr} aria-hidden />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Click, drag, or focus and use arrow keys. Pixel 0,0 holds the first header bits.</p>
        </div>
        <div className="flex flex-col gap-4">
          <canvas ref={zoom} className="pixelated mx-auto aspect-square w-full max-w-60 rounded-lg border" role="img" aria-label={`Magnified ${radius * 2 + 1} by ${radius * 2 + 1} pixels around ${pos.x}, ${pos.y}`} />
          <div className="mx-auto w-full max-w-60"><Slider value={[radius]} min={2} max={8} step={1} onValueChange={v => setRadius(v[0])} aria-label="Zoom area" /></div>
          <div className="font-mono text-xs">
            <p className="mb-2 flex justify-between text-muted-foreground"><span>x {pos.x} · y {pos.y}</span><span>{hex(a)} → {hex(b)}</span></p>
            <table className="w-full">
              <thead><tr className="text-left text-muted-foreground"><th className="font-normal">ch</th><th className="font-normal">orig</th><th className="font-normal">px3l</th><th className="font-normal">binary</th></tr></thead>
              <tbody>
                {['R', 'G', 'B'].map((n, i) => {
                  const ch = a[i] !== b[i]
                  return (
                    <tr key={n}>
                      <td>{n}</td><td>{a[i]}</td><td className={cn(ch && 'text-primary')}>{b[i]}</td>
                      <td>{bin(b[i]).slice(0, 8 - r.mode)}<b className={cn(ch ? 'text-primary' : 'text-muted-foreground')}>{bin(b[i]).slice(8 - r.mode)}</b></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Panel>
  )
}
