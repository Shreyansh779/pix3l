import { useEffect, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ImagePlus, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { cn } from '@/lib/utils'

interface Props {
  onFiles: (files: File[]) => void
  hint: string
  multiple?: boolean
  loading?: boolean
  title?: string
  extra?: ReactNode
  className?: string
}

/** Custom file input: drag & drop, click, keyboard, and paste, with animated feedback. */
export function DropZone({ onFiles, hint, multiple, loading, title = 'Drop an image here', extra, className }: Props) {
  const [over, setOver] = useState(false)

  const take = (list: ArrayLike<File> | null | undefined) => {
    const all = Array.from(list ?? [])
    const imgs = all.filter(f => f.type.startsWith('image/'))
    if (all.length - imgs.length) toast.error(`${all.length - imgs.length} non-image file(s) skipped`)
    if (imgs.length) onFiles(multiple ? imgs : imgs.slice(0, 1))
  }

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => take(e.clipboardData?.files)
    window.addEventListener('paste', onPaste)
    return () => window.removeEventListener('paste', onPaste)
  })

  return (
    <div className={className}>
      <motion.label
        animate={{ scale: over ? 1.015 : 1 }}
        whileTap={{ scale: 0.985 }}
        onDragOver={e => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files) }}
        className={cn(
          'dots relative flex min-h-48 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed p-6 text-center transition-colors',
          'focus-within:ring-[3px] focus-within:ring-ring/40',
          over ? 'border-primary bg-primary/10' : 'border-input/70 hover:border-primary/70',
        )}
      >
        <input
          type="file"
          accept="image/*"
          multiple={multiple}
          className="sr-only"
          onChange={e => { take(e.target.files); e.target.value = '' }}
        />
        <AnimatePresence mode="wait" initial={false}>
          {loading ? (
            <motion.div key="l" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex w-full max-w-56 flex-col items-center gap-3" role="status">
              <Loader2 className="size-7 animate-spin text-primary" aria-hidden />
              <span className="font-display text-lg">Reading pixels…</span>
              <span className="h-1 w-full overflow-hidden rounded-full bg-border">
                <motion.span className="block h-full w-1/3 rounded-full bg-primary" animate={{ x: ['-100%', '300%'] }} transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }} />
              </span>
            </motion.div>
          ) : (
            <motion.div key="i" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-3">
              <motion.span animate={{ y: over ? -8 : 0, rotate: over ? -6 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 15 }} className="grid size-12 place-items-center rounded-full bg-primary text-primary-foreground">
                <ImagePlus className="size-5" aria-hidden />
              </motion.span>
              <span className="font-display text-xl">{over ? 'Release to add' : title}</span>
              <span className="text-sm text-muted-foreground">{hint} · click, drag, or paste</span>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.label>
      {extra}
    </div>
  )
}
