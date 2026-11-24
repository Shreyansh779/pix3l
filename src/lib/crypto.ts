// AES-GCM (128/192/256) with PBKDF2-SHA256 key derivation, plus deflate compression.
// Output layout: salt(16) | iv(12) | ciphertext+tag
export type KeyBits = 128 | 192 | 256
export const KEY_SIZES: KeyBits[] = [256, 192, 128]
export const OVERHEAD = 16 + 12 + 16

// Used when the user sets no password: the payload is still AES-encrypted,
// but anyone with this app can open it. A password makes it truly private.
const DEFAULT_PASSPHRASE = 'veil.default.key.v1'
const ITERATIONS = 200_000
const enc = new TextEncoder()
const buf = (u: Uint8Array) => u as unknown as BufferSource

async function deriveKey(pass: string, salt: Uint8Array, bits: KeyBits) {
  const base = await crypto.subtle.importKey('raw', buf(enc.encode(pass)), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt: buf(salt), iterations: ITERATIONS, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: bits },
    false,
    ['encrypt', 'decrypt'],
  )
}

export async function encrypt(data: Uint8Array, password: string | undefined, bits: KeyBits): Promise<Uint8Array> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const key = await deriveKey(password || DEFAULT_PASSPHRASE, salt, bits)
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: buf(iv) }, key, buf(data)))
  const out = new Uint8Array(28 + ct.length)
  out.set(salt, 0)
  out.set(iv, 16)
  out.set(ct, 28)
  return out
}

/** Throws if the key is wrong or the data was tampered with (GCM authentication). */
export async function decrypt(blob: Uint8Array, password: string | undefined, bits: KeyBits): Promise<Uint8Array> {
  if (blob.length < OVERHEAD) throw new Error('Too short')
  const key = await deriveKey(password || DEFAULT_PASSPHRASE, blob.subarray(0, 16), bits)
  const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf(blob.subarray(16, 28)) }, key, buf(blob.subarray(28)))
  return new Uint8Array(pt)
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Blob([buf(data)]).stream().pipeThrough(stream)
  return new Uint8Array(await new Response(out).arrayBuffer())
}
export const compress = (d: Uint8Array) => pipe(d, new CompressionStream('deflate-raw'))
export const decompress = (d: Uint8Array) => pipe(d, new DecompressionStream('deflate-raw'))

export type Strength = { score: 0 | 1 | 2 | 3 | 4; label: string }
export function passwordStrength(p: string): Strength {
  if (!p) return { score: 0, label: 'Empty' }
  let pool = 0
  if (/[a-z]/.test(p)) pool += 26
  if (/[A-Z]/.test(p)) pool += 26
  if (/\d/.test(p)) pool += 10
  if (/[^a-zA-Z0-9]/.test(p)) pool += 32
  let bits = p.length * Math.log2(pool || 1)
  if (/^(.)\1+$/.test(p) || /^(password|123456|qwerty)/i.test(p)) bits = Math.min(bits, 20)
  const score = bits < 28 ? 1 : bits < 45 ? 2 : bits < 65 ? 3 : 4
  return { score, label: ['Empty', 'Weak', 'Fair', 'Strong', 'Excellent'][score] }
}
