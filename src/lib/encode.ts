import type { KeyBits } from './crypto'
import { diff, stealthScore, toPngBlob } from './image'
import { pack, Pix3lError, type Meta } from './payload'
import { capacityBytes, embed, type Mode } from './stego'

export interface Settings {
  message: string
  meta: Meta
  password: string
  keyBits: KeyBits
  mode: Mode
  compress: boolean
}

export interface EncodeResult {
  id: string
  name: string
  original: ImageData
  encoded: ImageData
  blob: Blob
  url: string
  originalSize: number
  encodedSize: number
  usedBytes: number
  capacity: number
  body: Uint8Array
  flags: number
  mode: Mode
  keyBits: KeyBits
  compressed: boolean
  protected: boolean
  rawLen: number
  packedLen: number
  changedPixels: number
  changedChannels: number
  totalPixels: number
  psnr: number
  stealth: number
}

export async function encodeCover(id: string, name: string, original: ImageData, originalSize: number, s: Settings): Promise<EncodeResult> {
  const packed = await pack(s)
  const capacity = capacityBytes(original.width * original.height, s.mode)
  if (packed.body.length > capacity) {
    throw new Pix3lError('TOO_LARGE', `Needs ${packed.body.length} B but ${name} holds ${capacity} B in LSB-${s.mode}`)
  }
  const data = embed(original.data, packed.body, s.mode, packed.flags)
  const encoded = new ImageData(data as Uint8ClampedArray<ArrayBuffer>, original.width, original.height)
  const blob = await toPngBlob(encoded)
  const d = diff(original.data, data)
  return {
    id, name, original, encoded, blob, url: URL.createObjectURL(blob), originalSize, encodedSize: blob.size,
    usedBytes: packed.body.length, capacity, body: packed.body, flags: packed.flags, mode: s.mode, keyBits: s.keyBits,
    compressed: packed.compressed, protected: !!s.password, rawLen: packed.rawLen, packedLen: packed.packedLen,
    changedPixels: d.changedPixels, changedChannels: d.changedChannels, totalPixels: d.total, psnr: d.psnr, stealth: stealthScore(d),
  }
}

export const stegoName = (name: string) => name.replace(/\.[^.]+$/, '') + '-px3l.png'
