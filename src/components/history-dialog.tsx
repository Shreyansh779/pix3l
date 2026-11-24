import { ScanSearch, EyeOff, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/8bit/badge'
import { Button } from '@/components/ui/8bit/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/8bit/dialog'
import { ScrollArea } from '@/components/ui/8bit/scroll-area'
import { clearHistory, useHistory } from '@/lib/history'
import { fmtBytes } from '@/lib/image'

const ago = (t: number) => {
  const s = (Date.now() - t) / 1000
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : new Date(t).toLocaleDateString()
}

export function HistoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const items = useHistory()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Recent activity</DialogTitle>
          <DialogDescription>Stored only in this browser. Messages and passphrases are never saved.</DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <p className="py-10 text-center text-muted-foreground">Nothing yet. Encode or decode an image and it will show up here.</p>
        ) : (
          <>
            <ScrollArea className="max-h-96 pr-3">
              <ul className="grid gap-2">
                {items.map(i => (
                  <li key={i.id} className="flex items-center gap-3 rounded-lg border p-2">
                    <img src={i.thumb} alt="" className="size-12 rounded-md object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{i.name}</p>
                      <p className="font-mono text-xs text-muted-foreground">{ago(i.time)} · {fmtBytes(i.bytes)}{i.mode ? ` · LSB-${i.mode}` : ''}</p>
                    </div>
                    <Badge variant={i.kind === 'encode' ? 'default' : 'secondary'} className="gap-1">{i.kind === 'encode' ? <EyeOff className="size-3" /> : <ScanSearch className="size-3" />}{i.kind}</Badge>
                  </li>
                ))}
              </ul>
            </ScrollArea>
            <Button variant="outline" onClick={clearHistory} className="gap-2 justify-self-end"><Trash2 className="size-4" />Clear history</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
