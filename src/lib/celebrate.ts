import confetti from 'canvas-confetti'

const colors = ['#fb923c', '#c2410c', '#fbbf24', '#f1ece0', '#2dd4bf']

export function celebrate() {
  const base = { colors, disableForReducedMotion: true, ticks: 160 }
  confetti({ ...base, particleCount: 90, spread: 80, origin: { y: 0.65 } })
  setTimeout(() => confetti({ ...base, particleCount: 45, angle: 60, spread: 60, origin: { x: 0, y: 0.8 } }), 160)
  setTimeout(() => confetti({ ...base, particleCount: 45, angle: 120, spread: 60, origin: { x: 1, y: 0.8 } }), 160)
}
