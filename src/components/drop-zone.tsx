import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ImagePlus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { DropDemo, StartHere } from '@/components/drop-guide'
import PixelCard from '@/components/reactbits/PixelCard'
import { useIsDark } from '@/hooks/use-theme'
import { pixelBurst } from '@/lib/celebrate'
import { cn } from '@/lib/utils'

interface Props {
  onFiles: (files: File[]) => void
  hint: string
  multiple?: boolean
  loading?: boolean
  title?: string
  extra?: ReactNode
  /** Show the animated "drop here" guide (use while the zone is still empty). */
  guide?: boolean
  className?: string
}

/**
 * Custom file input: drag & drop, click, keyboard and paste.
 * A React Bits PixelCard fills the zone with glowing pixels while a file is dragged over
 * or being read, and a burst of pixels pops from the spot where the file lands.
 */
export function DropZone({ onFiles, hint, multiple, loading, title = 'Drop an image here', extra, guide, className }: Props) {
  const [over, setOver] = useState(false)
  const dark = useIsDark()

  const take = (list: ArrayLike<File> | null | undefined) => {
    const all = Array.from(list ?? [])
    const imgs = all.filter(f => f.type.startsWith('image/'))
    if (all.length - imgs.length) toast.error(`${all.length - imgs.length} non-image file(s) skipped`)
    if (imgs.length) onFiles(multiple ? imgs : imgs.slice(0, 1))
  }

  const zone = useRef<HTMLLabelElement>(null)

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => take(e.clipboardData?.files)
    // Files dropped anywhere on the page (see DragOverlay) land in whichever zone is visible.
    const onPageDrop = (e: Event) => {
      const el = zone.current
      if (!el || el.offsetParent === null) return
      const b = el.getBoundingClientRect()
      pixelBurst(b.left + b.width / 2, b.top + b.height / 2)
      take((e as CustomEvent<File[]>).detail)
    }
    window.addEventListener('paste', onPaste)
    window.addEventListener('px3l:drop', onPageDrop)
    return () => { window.removeEventListener('paste', onPaste); window.removeEventListener('px3l:drop', onPageDrop) }
  })

  const active = over || !!loading
  const showGuide = !!guide && !active
  return (
    <div className={className}>
      {guide && <StartHere className={cn("mb-4 transition-opacity", active && "invisible opacity-0")} />}
      <PixelCard
        theme={dark ? 'dark' : 'light'}
        colors={dark ? ['#ff5ea8', '#8b7cf6', '#3ee6a0'] : ['#d6246e', '#5b3fd1', '#15803d']}
        gap={4}
        speed={45}
        pixelSize={6}
        shape="square"
        radius={0}
        opacity={0.95}
        intro={false}
        noFocus
        clickPulse={false}
        trigger={active ? 'always' : 'hover'}
        className="h-auto! min-h-52 w-full! place-items-stretch! border-0 bg-transparent!"
      >
        <motion.label
          ref={zone}
          data-dropzone
          animate={{ scale: over ? 1.02 : 1 }}
          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
          whileTap={{ scale: 0.985 }}
          onDragOver={e => { e.preventDefault(); setOver(true) }}
          onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false) }}
          onDrop={e => { e.preventDefault(); e.stopPropagation(); window.dispatchEvent(new Event('px3l:dragend')); setOver(false); pixelBurst(e.clientX, e.clientY); take(e.dataTransfer.files) }}
          className={cn(
            'dots relative flex min-h-52 overflow-hidden cursor-pointer flex-col items-center justify-center gap-3 border-4 border-dashed p-6 text-center transition-colors',
            'focus-within:outline-3 focus-within:outline-ring',
            over ? 'border-primary' : 'border-input/70 hover:border-primary/70',
          )}
        >
          <input type="file" accept="image/*" multiple={multiple} className="sr-only" onChange={e => { const b = e.currentTarget.closest('label')!.getBoundingClientRect(); if (e.target.files?.length) pixelBurst(b.left + b.width / 2, b.top + b.height / 2); take(e.target.files); e.target.value = '' }} />
          {showGuide && <DropDemo />}
          <AnimatePresence mode="wait" initial={false}>
            {loading ? (
              <motion.div key="l" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex w-full max-w-60 flex-col items-center gap-3 bg-card/90 p-3" role="status">
                <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
                <span className="font-display text-xs leading-relaxed">Reading pixels…</span>
                <span className="flex w-full gap-1" aria-hidden>
                  {Array.from({ length: 10 }, (_, i) => (
                    <motion.span key={i} className="h-3 flex-1 bg-primary" animate={{ opacity: [0.15, 1, 0.15] }} transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.1, ease: 'linear' }} />
                  ))}
                </span>
              </motion.div>
            ) : (
              <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3 bg-card/80 p-3">
                <motion.span animate={{ y: over ? [-8, 0, -8] : 0 }} transition={{ repeat: over ? Infinity : 0, duration: 0.6, ease: 'linear' }} className="grid size-12 place-items-center bg-primary text-primary-foreground">
                  <ImagePlus className="size-5" aria-hidden />
                </motion.span>
                <span className="font-display text-sm leading-relaxed sm:text-base">{over ? 'Release to add' : title}</span>
                <span className="text-base text-muted-foreground">{hint} · click, drag, or paste</span>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.label>
      </PixelCard>
      {extra}
    </div>
  )
}
