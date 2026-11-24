import type { Mode } from './stego'

const MAX_PIXELS = 24_000_000

/** Decode to raw RGBA with no colour conversion. Transparent areas are flattened onto white so alpha is always 255. */
export async function loadImage(file: Blob): Promise<ImageData> {
  const bmp = await createImageBitmap(file, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  if (bmp.width * bmp.height > MAX_PIXELS) {
    bmp.close()
    throw new Error('Image is larger than 24 megapixels')
  }
  const c = document.createElement('canvas')
  c.width = bmp.width
  c.height = bmp.height
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.drawImage(bmp, 0, 0)
  bmp.close()
  return ctx.getImageData(0, 0, c.width, c.height)
}

export function toPngBlob(img: ImageData): Promise<Blob> {
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  c.getContext('2d')!.putImageData(img, 0, 0)
  return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'))
}

export function thumbnail(img: ImageData, size = 72): string {
  const src = document.createElement('canvas')
  src.width = img.width
  src.height = img.height
  src.getContext('2d')!.putImageData(img, 0, 0)
  const k = Math.min(1, size / Math.max(img.width, img.height))
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(img.width * k))
  c.height = Math.max(1, Math.round(img.height * k))
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height)
  return c.toDataURL('image/jpeg', 0.6)
}

export interface Diff { changedPixels: number; changedChannels: number; total: number; psnr: number; mse: number }

export function diff(a: Uint8ClampedArray, b: Uint8ClampedArray): Diff {
  let changedPixels = 0, changedChannels = 0, sq = 0
  for (let i = 0; i < a.length; i += 4) {
    let hit = false
    for (let c = 0; c < 3; c++) {
      const d = a[i + c] - b[i + c]
      if (d) { changedChannels++; sq += d * d; hit = true }
    }
    if (hit) changedPixels++
  }
  const px = a.length / 4
  const mse = sq / (px * 3)
  return { changedPixels, changedChannels, total: px, mse, psnr: mse === 0 ? 99 : Math.min(99, 10 * Math.log10((255 * 255) / mse)) }
}

/** 0-100 heuristic: high PSNR and few altered channels = hard to detect by eye or by simple statistics. */
export function stealthScore(d: Diff): number {
  const clamp = (x: number) => Math.max(0, Math.min(1, x))
  const quality = clamp((d.psnr - 35) / 30)
  const footprint = 1 - clamp((d.changedChannels / (d.total * 3)) * 2)
  return Math.round(100 * (0.7 * quality + 0.3 * footprint))
}

const RAMP: [number, number, number][] = [[45, 212, 191], [250, 204, 21], [249, 115, 22], [220, 38, 38]]
function ramp(t: number): [number, number, number] {
  const x = Math.max(0, Math.min(1, t)) * (RAMP.length - 1)
  const i = Math.min(RAMP.length - 2, Math.floor(x))
  const f = x - i
  return [0, 1, 2].map(k => Math.round(RAMP[i][k] + (RAMP[i + 1][k] - RAMP[i][k]) * f)) as [number, number, number]
}
export const RAMP_CSS = `linear-gradient(90deg, ${RAMP.map(c => `rgb(${c})`).join(', ')})`

/** Changed pixels are coloured by total change magnitude; untouched pixels are dimmed greyscale. */
export function heatmap(a: ImageData, b: ImageData, mode: Mode): ImageData {
  const out = new ImageData(a.width, a.height)
  const max = 3 * ((1 << mode) - 1)
  for (let i = 0; i < a.data.length; i += 4) {
    let d = 0
    for (let c = 0; c < 3; c++) d += Math.abs(a.data[i + c] - b.data[i + c])
    if (d) {
      const [r, g, bl] = ramp(0.2 + 0.8 * (d / max))
      out.data[i] = r; out.data[i + 1] = g; out.data[i + 2] = bl
    } else {
      const l = (a.data[i] * 0.3 + a.data[i + 1] * 0.59 + a.data[i + 2] * 0.11) * 0.35
      out.data[i] = out.data[i + 1] = out.data[i + 2] = l
    }
    out.data[i + 3] = 255
  }
  return out
}

/** Signed difference amplified around mid-grey. */
export function amplified(a: ImageData, b: ImageData, gain: number): ImageData {
  const out = new ImageData(a.width, a.height)
  for (let i = 0; i < a.data.length; i += 4) {
    for (let c = 0; c < 3; c++) out.data[i + c] = 128 + (b.data[i + c] - a.data[i + c]) * gain
    out.data[i + 3] = 255
  }
  return out
}

/** 768 bins: R 0-255, G 256-511, B 512-767. */
export function histogram(img: ImageData): Uint32Array {
  const h = new Uint32Array(768)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) { h[d[i]]++; h[256 + d[i + 1]]++; h[512 + d[i + 2]]++ }
  return h
}

export function drawTo(canvas: HTMLCanvasElement, img: ImageData) {
  canvas.width = img.width
  canvas.height = img.height
  canvas.getContext('2d')!.putImageData(img, 0, 0)
}

export const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(2)} MB`)

/** A natural-looking sample cover so the app can be tried without any image. */
export async function sampleImage(): Promise<File> {
  const w = 960, h = 640
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })!
  const g = x.createLinearGradient(0, 0, w, h)
  g.addColorStop(0, '#1e1b4b'); g.addColorStop(0.5, '#c2410c'); g.addColorStop(1, '#fbbf24')
  x.fillStyle = g; x.fillRect(0, 0, w, h)
  x.fillStyle = 'rgba(255,255,255,.18)'
  for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(110 + i * 100, 360 + Math.sin(i) * 120, 40 + i * 9, 0, 7); x.fill() }
  x.fillStyle = '#0b0a08'
  x.beginPath(); x.moveTo(0, h); x.lineTo(0, 500)
  for (let i = 0; i <= 12; i++) x.lineTo(i * 80, 470 - Math.abs(Math.sin(i * 1.7)) * 120)
  x.lineTo(w, h); x.fill()
  const d = x.getImageData(0, 0, w, h)
  for (let i = 0; i < d.data.length; i += 4) { const n = (Math.random() * 5) | 0; d.data[i] += n; d.data[i + 1] += n; d.data[i + 2] += n }
  x.putImageData(d, 0, 0)
  const blob = await new Promise<Blob>(r => c.toBlob(b => r(b!), 'image/png'))
  return new File([blob], 'sample-sunset.png', { type: 'image/png' })
}
