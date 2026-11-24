# Pix3l: LSB image steganography

Hide encrypted text inside images, entirely in the browser, in a pixel-art interface. Nothing is uploaded.

**Stack:** React 19 · TypeScript · Vite · Tailwind CSS v4 · [shadcn/ui](https://ui.shadcn.com) + [8bitcn](https://www.8bitcn.com) (pixel-art shadcn components) · [React Bits](https://reactbits.dev) (PixelBlast, PixelCard, DecryptedText, GradientText, ShinyText, CountUp, Magnet) · Motion · React Hot Toast · Press Start 2P, Pixelify Sans and Silkscreen fonts (bundled, no CDN)

## Features

- **Encode**: drag/drop/paste (batch of up to 12), live capacity meter, message editor, optional passphrase with strength meter, AES-256/192/128-GCM, LSB-1/2/4, auto-compression, embedded metadata (title/author/date), live before/after slider, change heatmap and amplified-difference view, PNG download with size preview.
- **Decode**: batch drop, live extraction as you type a passphrase, detection confidence, decrypting-text reveal, copy / share / export.
- **Analytics**: bit view, capacity chart, size comparison, stealth meter, histogram overlay with per-value change, pixel inspector.
- **Extras**: share links (image carried in the URL fragment, up to ~1.5 MB), local history with thumbnails, keyboard shortcuts (`?`), light/dark with a circular reveal, pixel confetti, full keyboard and screen-reader support.

## How it works

Payload = JSON(message + metadata) → deflate → AES-GCM (key from PBKDF2-SHA256, 200k rounds) → embedded in the low bits of R, G and B. A 10-byte header (`PX3L`, mode, flags, length) is always written at 1 bit per channel so any image can be probed. Alpha is flattened to opaque on load so the PNG round-trips exactly.

With no passphrase the data is still AES-encrypted, but with a built-in key: anyone using Pix3l can read it. Set a passphrase for real privacy. Re-saving as JPEG, resizing or screenshotting destroys the message.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # engine round-trip tests
npm run build    # outputs dist/
```

## Deploy (static site, no backend)

**Vercel:** import the GitHub repo. Framework preset *Vite*, build `npm run build`, output `dist`.

**Cloudflare Pages:** connect the repo. Build command `npm run build`, output directory `dist`.

Both work with the defaults; no environment variables are needed.
