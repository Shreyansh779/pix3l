import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

const SIZE = 96
const STEPS = [4, 8, 14, 24, 40, 64, SIZE]
const STEP_MS = 85

/** Image that resolves from a few chunky pixels up to full detail, like a retro loading screen. */
export function PixelReveal({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    let timer = 0
    let dead = false
    const img = new Image()
    img.onload = () => {
      if (dead) return
      const ctx = canvas.getContext('2d')!
      const small = document.createElement('canvas')
      const side = Math.min(img.width, img.height)
      const sx = (img.width - side) / 2
      const sy = (img.height - side) / 2
      const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
      const draw = (res: number) => {
        small.width = small.height = res
        small.getContext('2d')!.drawImage(img, sx, sy, side, side, 0, 0, res, res)
        ctx.imageSmoothingEnabled = res >= SIZE
        ctx.clearRect(0, 0, SIZE, SIZE)
        ctx.drawImage(small, 0, 0, res, res, 0, 0, SIZE, SIZE)
      }
      let i = reduce ? STEPS.length - 1 : 0
      const tick = () => {
        draw(STEPS[i])
        if (++i < STEPS.length && !dead) timer = window.setTimeout(tick, STEP_MS)
      }
      tick()
    }
    img.src = src
    return () => { dead = true; clearTimeout(timer) }
  }, [src])

  return <canvas ref={ref} width={SIZE} height={SIZE} role="img" aria-label={alt} className={cn('size-full', className)} />
}
