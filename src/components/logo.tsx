// 7x7 pixel "P" with a glowing third pixel, the "3" in Pix3l.
const GRID = ['1111100', '1000010', '1000010', '1111100', '1000000', '1000000', '1000000']

export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 9 9" aria-hidden className="shrink-0">
      <rect width="9" height="9" className="fill-primary" />
      {GRID.flatMap((row, y) => row.split('').map((c, x) => c === '1' && <rect key={`${x}-${y}`} x={x + 1} y={y + 1} width="1" height="1" className="fill-primary-foreground" />))}
      <rect x="7" y="7" width="1" height="1" className="fill-foreground">
        <animate attributeName="opacity" values="1;0.2;1" dur="1.6s" repeatCount="indefinite" />
      </rect>
    </svg>
  )
}
