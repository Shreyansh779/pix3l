import { describe, expect, it } from 'vitest'
import { capacityBytes, embed, extract, MODES, scan } from './stego'
import { emptyMeta, pack, unpack, Pix3lError } from './payload'

const cover = (w = 120, h = 90) => {
  const d = new Uint8ClampedArray(w * h * 4)
  for (let i = 0; i < d.length; i++) d[i] = i % 4 === 3 ? 255 : (i * 7) % 256
  return d
}

describe('px3l engine', () => {
  for (const mode of MODES) {
    for (const password of ['', 'correct horse']) {
      it(`round-trips LSB-${mode} ${password ? 'with' : 'without'} password`, async () => {
        const msg = 'héllo wörld 🌍 '.repeat(20)
        const meta = { title: 'T', author: 'A', date: '2026-01-01' }
        const p = await pack({ message: msg, meta, password, keyBits: 256, compress: true })
        const img = embed(cover(), p.body, mode, p.flags)
        const s = scan(img)
        expect(s.header).not.toBeNull()
        const out = await unpack(extract(img, s.header!), s.header!.flags, password)
        expect(out.message).toBe(msg)
        expect(out.meta).toEqual(meta)
      })
    }
  }

  it('rejects wrong and missing passwords', async () => {
    const p = await pack({ message: 'x', meta: emptyMeta, password: 'pw', keyBits: 192, compress: false })
    const img = embed(cover(), p.body, 2, p.flags)
    const h = scan(img).header!
    await expect(unpack(extract(img, h), h.flags, 'nope')).rejects.toMatchObject({ code: 'BAD_PASSWORD' })
    await expect(unpack(extract(img, h), h.flags, '')).rejects.toBeInstanceOf(Pix3lError)
  })

  it('finds nothing in a clean image and enforces capacity', () => {
    expect(scan(cover()).magic).toBe(false)
    const small = cover(10, 10)
    expect(() => embed(small, new Uint8Array(capacityBytes(100, 1) + 1), 1, 0)).toThrow()
  })

  it('leaves alpha and only touches low bits', async () => {
    const c = cover()
    const p = await pack({ message: 'abc', meta: emptyMeta, password: '', keyBits: 128, compress: false })
    const o = embed(c, p.body, 4, p.flags)
    for (let i = 0; i < c.length; i++) {
      if (i % 4 === 3) expect(o[i]).toBe(c[i])
      else expect(Math.abs(o[i] - c[i])).toBeLessThan(16)
    }
  })
})
