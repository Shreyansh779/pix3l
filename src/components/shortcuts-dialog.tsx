import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/8bit/dialog'

const mod = typeof navigator !== 'undefined' && /mac/i.test(navigator.platform) ? '⌘' : 'Ctrl'
export const SHORTCUTS: [string[], string][] = [
  [['Alt', '1'], 'Encode tab'],
  [['Alt', '2'], 'Decode tab'],
  [['Alt', '3'], 'Analytics tab'],
  [[mod, 'Enter'], 'Hide message / run decode'],
  [[mod, 'S'], 'Download encoded image'],
  [[mod, 'H'], 'Open history'],
  [['Alt', 'T'], 'Toggle light / dark'],
  [['?'], 'Show this list'],
]

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Keyboard shortcuts</DialogTitle>
          <DialogDescription>Everything is also reachable with Tab, Enter and Space.</DialogDescription>
        </DialogHeader>
        <dl className="grid gap-2.5">
          {SHORTCUTS.map(([keys, label]) => (
            <div key={label} className="flex items-center justify-between gap-4">
              <dt className="text-sm">{label}</dt>
              <dd className="flex gap-1">{keys.map(k => <kbd key={k} className="rounded-md border bg-muted px-2 py-0.5 font-mono text-xs">{k}</kbd>)}</dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}
