import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Card } from '@/components/ui/8bit/card'
import PixelCard from '@/components/reactbits/PixelCard'
import { useIsDark } from '@/hooks/use-theme'
import { cn } from '@/lib/utils'

/** 8bitcn Card with pixel borders, a mono step label and a display-font title. */
export function Panel({ step, title, action, children, className }: { step?: string; title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card font="normal" className={cn('gap-0 py-0', className)}>
      <div className="p-5 sm:p-6">
        {(step || title || action) && (
          <div className="mb-5 flex items-start justify-between gap-3">
            <div className="min-w-0">
              {step && <p className="mb-2 font-mono text-[11px] tracking-widest text-primary uppercase">{step}</p>}
              {title && <h2 className="text-sm leading-relaxed sm:text-base">{title}</h2>}
            </div>
            {action}
          </div>
        )}
        {children}
      </div>
    </Card>
  )
}

export function Stat({ label, value, hint, className }: { label: string; value: ReactNode; hint?: string; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="font-mono text-[11px] tracking-widest text-muted-foreground uppercase">{label}</p>
      <p className="mt-1 truncate font-display text-lg tabular-nums sm:text-xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-sm text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** React Bits PixelCard: a stat tile whose pixels dissolve in on hover and focus. */
export function StatCard({ children, className }: { children: ReactNode; className?: string }) {
  const dark = useIsDark()
  return (
    <PixelCard
      theme={dark ? 'dark' : 'light'}
      colors={dark ? ['#ff5ea8', '#8b7cf6', '#3ee6a0'] : ['#d6246e', '#5b3fd1', '#15803d']}
      gap={8}
      speed={30}
      pixelSize={4}
      shape="square"
      radius={0}
      intro={false}
      opacity={0.5}
      className={cn('h-auto! w-full! place-items-stretch! border-4 border-foreground bg-card! p-4 text-left dark:border-ring', className)}
    >
      {children}
    </PixelCard>
  )
}

const BAND = (i: number, n: number) => (i / n < 0.34 ? 'bg-destructive' : i / n < 0.67 ? 'bg-warn' : 'bg-ok')

/** Chunky segmented meter. `zones` colours the blocks red / amber / green by position. */
export function Segments({ value, total = 20, zones = false, label }: { value: number; total?: number; zones?: boolean; label: string }) {
  const on = Math.round((Math.max(0, Math.min(100, value)) / 100) * total)
  return (
    <div className="flex gap-1" role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      {Array.from({ length: total }, (_, i) => (
        <motion.span key={i} initial={{ opacity: 0.25, scaleY: 0.4 }} animate={i < on ? { opacity: 1, scaleY: 1 } : { opacity: 1, scaleY: 1 }}
          transition={{ delay: i * 0.025, duration: 0.2 }}
          className={cn('h-6 flex-1 border-2 border-foreground/60 dark:border-ring/70', i < on ? (zones ? BAND(i, total) : 'bg-primary') : 'bg-muted')} />
      ))}
    </div>
  )
}
