import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '@/components/ui/8bit/input'
import { passwordStrength } from '@/lib/crypto'
import { cn } from '@/lib/utils'

const tone = ['bg-border', 'bg-destructive', 'bg-amber-500', 'bg-ok', 'bg-ok']

export function PasswordField({ value, onChange, label = 'Passphrase', meter = false }: { value: string; onChange: (v: string) => void; label?: string; meter?: boolean }) {
  const [show, setShow] = useState(false)
  const id = useId()
  const s = passwordStrength(value)
  return (
    <div>
      <label htmlFor={id} className="sr-only">{label}</label>
      <div className="relative">
        <Input id={id} type={show ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} placeholder={label} autoComplete="off" className="h-11 pr-11" />
        <button type="button" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide passphrase' : 'Show passphrase'} aria-pressed={show}
          className="absolute top-1/2 right-1.5 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {meter && (
        <div className="mt-2.5 flex items-center gap-3">
          <div className="flex flex-1 gap-1.5" aria-hidden>
            {[1, 2, 3, 4].map(i => <span key={i} className={cn('h-1.5 flex-1 rounded-none transition-colors duration-300', i <= s.score ? tone[s.score] : 'bg-border')} />)}
          </div>
          <span className="w-20 text-right font-mono text-xs text-muted-foreground" aria-live="polite">{s.label}</span>
        </div>
      )}
    </div>
  )
}
