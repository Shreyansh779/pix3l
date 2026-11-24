import { motion } from 'motion/react'
import { BarChart3 } from 'lucide-react'
import { MotionButton, press } from '@/components/motion-button'
import { BitView, CapacityChart, Histogram, SizeCompare, StealthMeter } from '@/components/charts'
import { PixelInspector } from '@/components/pixel-inspector'
import { Panel, Stat } from '@/components/panel'
import CountUp from '@/components/reactbits/CountUp'
import { fmtBytes } from '@/lib/image'
import { useStore } from '@/store'

export default function AnalyticsTab() {
  const { result: r, setTab } = useStore()
  if (!r) {
    return (
      <Panel>
        <div className="grid place-items-center gap-3 py-14 text-center">
          <BarChart3 className="size-10 text-muted-foreground" aria-hidden />
          <h2 className="font-display text-2xl">Nothing to analyse yet</h2>
          <p className="max-w-md text-muted-foreground">Hide a message in an image and every chart here fills in: bits, capacity, size, stealth, histograms and a pixel inspector.</p>
          <MotionButton {...press} onClick={() => setTab('encode')}>Go to Encode</MotionButton>
        </div>
      </Panel>
    )
  }
  const pct = (r.usedBytes / r.capacity) * 100
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="grid gap-5 lg:grid-cols-2">
      <Panel className="lg:col-span-2">
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
          <Stat label="Image" value={<span title={r.name}>{r.encoded.width}×{r.encoded.height}</span>} hint={r.name} />
          <Stat label="Capacity used" value={<CountUp to={pct} decimals={pct < 1 ? 2 : 1} suffix="%" duration={1} />} hint={`${fmtBytes(r.usedBytes)} of ${fmtBytes(r.capacity)}`} />
          <Stat label="Stealth" value={<CountUp to={r.stealth} duration={1} />} hint="out of 100" />
          <Stat label="Encryption" value={`AES-${r.keyBits}`} hint={r.protected ? 'passphrase' : 'built-in key'} />
        </div>
      </Panel>
      <BitView r={r} />
      <CapacityChart r={r} />
      <SizeCompare r={r} />
      <StealthMeter r={r} />
      <Histogram r={r} />
      <PixelInspector r={r} />
    </motion.div>
  )
}
