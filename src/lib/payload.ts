import { compress, decompress, decrypt, encrypt, OVERHEAD, type KeyBits } from './crypto'

export interface Meta { title: string; author: string; date: string }
export const emptyMeta: Meta = { title: '', author: '', date: '' }

export const F_COMPRESSED = 1
export const F_PASSWORD = 2
const KEYS: KeyBits[] = [128, 192, 256]
export const flagsKeyBits = (f: number): KeyBits => KEYS[(f >> 2) & 3] ?? 256

export type ErrorCode = 'PASSWORD_REQUIRED' | 'BAD_PASSWORD' | 'CORRUPT' | 'TOO_LARGE'
export class Pix3lError extends Error {
  code: ErrorCode
  constructor(code: ErrorCode, message: string) {
    super(message)
    this.code = code
  }
}

const te = new TextEncoder()
const td = new TextDecoder()
const toJson = (message: string, meta: Meta) => te.encode(JSON.stringify({ m: message, t: meta.title, a: meta.author, d: meta.date }))

/** Cheap upper-bound size of what will be embedded (ignores compression). */
export const estimateBytes = (message: string, meta: Meta) => toJson(message, meta).length + OVERHEAD

export interface Packed { body: Uint8Array; flags: number; rawLen: number; packedLen: number; compressed: boolean }

export async function pack(o: { message: string; meta: Meta; password: string; keyBits: KeyBits; compress: boolean }): Promise<Packed> {
  const raw = toJson(o.message, o.meta)
  let data = raw
  let compressed = false
  if (o.compress) {
    const c = await compress(raw)
    if (c.length < raw.length) { data = c; compressed = true }
  }
  const body = await encrypt(data, o.password || undefined, o.keyBits)
  const keyIdx = KEYS.indexOf(o.keyBits)
  const flags = (compressed ? F_COMPRESSED : 0) | (o.password ? F_PASSWORD : 0) | (keyIdx << 2)
  return { body, flags, rawLen: raw.length, packedLen: data.length, compressed }
}

export interface Unpacked { message: string; meta: Meta; compressed: boolean; keyBits: KeyBits; protected: boolean }

export async function unpack(body: Uint8Array, flags: number, password: string): Promise<Unpacked> {
  const locked = !!(flags & F_PASSWORD)
  if (locked && !password) throw new Pix3lError('PASSWORD_REQUIRED', 'This message is password protected')
  const keyBits = flagsKeyBits(flags)
  let data: Uint8Array
  try {
    data = await decrypt(body, locked ? password : undefined, keyBits)
  } catch {
    throw new Pix3lError(locked ? 'BAD_PASSWORD' : 'CORRUPT', locked ? 'Wrong password' : 'Data is corrupt')
  }
  try {
    const compressed = !!(flags & F_COMPRESSED)
    if (compressed) data = await decompress(data)
    const j = JSON.parse(td.decode(data))
    return { message: String(j.m ?? ''), meta: { title: j.t ?? '', author: j.a ?? '', date: j.d ?? '' }, compressed, keyBits, protected: locked }
  } catch {
    throw new Pix3lError('CORRUPT', 'Data is corrupt')
  }
}
