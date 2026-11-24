import confetti from 'canvas-confetti'

const colors = ['#ff5ea8', '#8b7cf6', '#3ee6a0', '#fbbf24', '#f2ecff']
const square = { colors, shapes: ['square' as const], disableForReducedMotion: true }

/** Square "pixel" confetti. Respects prefers-reduced-motion. */
export function celebrate() {
  const base = { ...square, scalar: 1.4, ticks: 170, gravity: 1.1 }
  confetti({ ...base, particleCount: 80, spread: 80, origin: { y: 0.65 } })
  setTimeout(() => confetti({ ...base, particleCount: 40, angle: 60, spread: 60, origin: { x: 0, y: 0.8 } }), 160)
  setTimeout(() => confetti({ ...base, particleCount: 40, angle: 120, spread: 60, origin: { x: 1, y: 0.8 } }), 160)
}

/** A small burst of pixels from the point where a file was dropped (viewport coordinates). */
export function pixelBurst(x: number, y: number) {
  confetti({ ...square, particleCount: 36, spread: 360, startVelocity: 22, scalar: 1.2, ticks: 90, gravity: 0.9, origin: { x: x / innerWidth, y: y / innerHeight } })
}
