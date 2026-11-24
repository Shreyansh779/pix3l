import type { CSSProperties, ReactNode } from 'react'
import SpotlightCard from '@/components/reactbits/SpotlightCard'
import { useIsDark } from '@/hooks/use-theme'
import { cn } from '@/lib/utils'

const vars = {
  '--spotlight-card-surface': 'var(--card)',
  '--spotlight-card-shadow': 'none',
  '--spotlight-card-border': 'var(--border)',
} as CSSProperties

/** React Bits SpotlightCard styled to the app theme, with a mono step label and display-font title. */
export function Panel({ step, title, action, children, className }: { step?: string; title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  const dark = useIsDark()
  return (
    <SpotlightCard
      theme={dark ? 'dark' : 'light'}
      spotlightColor={dark ? '#fb923c' : '#c2410c'}
      intensity={dark ? 0.16 : 0.1}
      spotlightSize={280}
      className={cn('rounded-2xl! p-5! sm:p-6!', className)}
      style={vars}
    >
      {(step || title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            {step && <p className="mb-1 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">{step}</p>}
            {title && <h2 className="font-display text-xl leading-tight">{title}</h2>}
          </div>
          {action}
        </div>
      )}
      {children}
    </SpotlightCard>
  )
}

export function Stat({ label, value, hint, className }: { label: string; value: ReactNode; hint?: string; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="font-mono text-[11px] tracking-[0.12em] text-muted-foreground uppercase">{label}</p>
      <p className="mt-0.5 truncate font-display text-2xl tabular-nums">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
