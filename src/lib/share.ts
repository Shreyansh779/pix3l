// Static-hosting share links: the image travels inside the URL fragment, which browsers never send to a server.
// Practical ceiling is roughly 1.5 MB of PNG before browsers and chat apps start truncating links.
export const SHARE_LIMIT = 1_500_000

const toB64Url = (u: Uint8Array) => {
  let s = ''
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000))
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
const fromB64Url = (s: string) => {
  const b = atob(s.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(b, c => c.charCodeAt(0))
}

export async function makeShareLink(blob: Blob): Promise<string> {
  if (blob.size > SHARE_LIMIT) throw new Error(`Image is ${(blob.size / 1e6).toFixed(1)} MB; link sharing supports up to ${(SHARE_LIMIT / 1e6).toFixed(1)} MB`)
  const id = Math.random().toString(36).slice(2, 8)
  return `${location.origin}${location.pathname}#share=${id}.${toB64Url(new Uint8Array(await blob.arrayBuffer()))}`
}

export function readShare(): File | null {
  const m = /^#share=([a-z0-9]+)\.([\w-]+)$/.exec(location.hash)
  if (!m) return null
  try { return new File([fromB64Url(m[2]) as unknown as BlobPart], `shared-${m[1]}.png`, { type: 'image/png' }) } catch { return null }
}

export const canNativeShare = (f: File) => typeof navigator.canShare === 'function' && navigator.canShare({ files: [f] })

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
