// LSB embed / extract over RGBA pixel data. Alpha is never touched.
// Layout: header (10 bytes, always LSB-1) then payload at the chosen bit depth.
// Header: "VEIL" magic | mode | flags | payload length (u32 BE)

export type Mode = 1 | 2 | 4
export const MODES: Mode[] = [1, 2, 4]
export const HEADER_BYTES = 10
const HEADER_SLOTS = HEADER_BYTES * 8
const MAGIC = [0x56, 0x45, 0x49, 0x4c]

export interface Header { mode: Mode; flags: number; length: number }
export interface Scan { magic: boolean; header: Header | null }

/** Index in RGBA array of the n-th colour channel slot (R,G,B repeating, skipping A). */
const slot = (n: number) => ((n / 3) | 0) * 4 + (n % 3)

export function capacityBytes(pixels: number, mode: Mode): number {
  return Math.max(0, Math.floor(((pixels * 3 - HEADER_SLOTS) * mode) / 8))
}

function write(data: Uint8ClampedArray, start: number, bytes: Uint8Array, mode: Mode) {
  const mask = (1 << mode) - 1
  const n = (bytes.length * 8) / mode
  for (let k = 0; k < n; k++) {
    const bit = k * mode
    const v = (bytes[bit >> 3] >> (8 - mode - (bit & 7))) & mask
    const i = slot(start + k)
    data[i] = (data[i] & ~mask) | v
  }
}

function read(data: Uint8ClampedArray, start: number, count: number, mode: Mode): Uint8Array {
  const mask = (1 << mode) - 1
  const out = new Uint8Array(count)
  const n = (count * 8) / mode
  for (let k = 0; k < n; k++) {
    const bit = k * mode
    out[bit >> 3] |= (data[slot(start + k)] & mask) << (8 - mode - (bit & 7))
  }
  return out
}

export function embed(rgba: Uint8ClampedArray, payload: Uint8Array, mode: Mode, flags: number): Uint8ClampedArray {
  const pixels = rgba.length / 4
  if (payload.length > capacityBytes(pixels, mode)) throw new RangeError('Payload exceeds capacity')
  const out = new Uint8ClampedArray(rgba)
  const header = new Uint8Array(HEADER_BYTES)
  header.set(MAGIC)
  header[4] = mode
  header[5] = flags
  new DataView(header.buffer).setUint32(6, payload.length)
  write(out, 0, header, 1)
  write(out, HEADER_SLOTS, payload, mode)
  return out
}

export function scan(rgba: Uint8ClampedArray): Scan {
  const pixels = rgba.length / 4
  if (pixels * 3 < HEADER_SLOTS) return { magic: false, header: null }
  const h = read(rgba, 0, HEADER_BYTES, 1)
  if (!MAGIC.every((b, i) => h[i] === b)) return { magic: false, header: null }
  const mode = h[4] as Mode
  const length = new DataView(h.buffer).getUint32(6)
  if (!MODES.includes(mode) || length > capacityBytes(pixels, mode)) return { magic: true, header: null }
  return { magic: true, header: { mode, flags: h[5], length } }
}

export function extract(rgba: Uint8ClampedArray, header: Header): Uint8Array {
  return read(rgba, HEADER_SLOTS, header.length, header.mode)
}

/** Header bytes as embedded, for visualisation. */
export function headerBytes(header: Header): Uint8Array {
  const h = new Uint8Array(HEADER_BYTES)
  h.set(MAGIC)
  h[4] = header.mode
  h[5] = header.flags
  new DataView(h.buffer).setUint32(6, header.length)
  return h
}
