// REUSE-CHECKED: svg wire|cable drawing -> nothing draws a cable; used by the Tetro-Wires page and its shop card.

import type { Plug } from '@/content/wires'

const COLOURS = ['#e5484d', '#77757f', '#ffc93c', '#2f8fe0', '#3fa35b', '#a97bff', '#ff9a1f', '#c98a5b']
const BODY = {
  white: { fill: '#f4f1ea', line: '#b9b4a6', slot: '#8d8878' },
  black: { fill: '#34323d', line: '#77757f', slot: '#a5a3ad' },
  yellow: { fill: '#ffc93c', line: '#c98a00', slot: '#8f5e00' },
} as const

const W = 460
const H = 180
const MID = H / 2

/** One end of the wire, drawn facing left. The right-hand end is the same drawing mirrored. */
function PlugEnd({ look, pins, gap }: { look: Plug['look']; pins: number; gap: number }) {
  const h = Math.max(38, (pins - 1) * gap + 26)
  const ys = Array.from({ length: pins }, (_, i) => MID + (i - (pins - 1) / 2) * gap)
  if (look === 'bare') {
    return (
      <>
        {ys.map((y) => (
          <line key={y} x1={22} x2={54} y1={y} y2={y} stroke="#c98a5b" strokeWidth={3} strokeLinecap="round" />
        ))}
      </>
    )
  }
  if (look === 'unknown') {
    return (
      <>
        <rect x={4} y={MID - h / 2} width={50} height={h} rx={9} fill="none" stroke="var(--color-accent)" strokeWidth={2} strokeDasharray="6 5" />
        <text x={29} y={MID + 8} textAnchor="middle" fontSize={22} fontWeight={700} fill="var(--color-accent)">
          ?
        </text>
      </>
    )
  }
  const c = BODY[look]
  return (
    <>
      <rect x={4} y={MID - h / 2} width={50} height={h} rx={7} fill={c.fill} stroke={c.line} strokeWidth={2} />
      {ys.map((y) => (
        <rect key={y} x={11} y={y - 3} width={20} height={6} rx={2} fill={c.slot} />
      ))}
    </>
  )
}

/** A drawing of the wire being ordered: both plugs, the number of wires and the length. */
export function WirePreview({ a, b, pins, label, className = '' }: { a: Plug; b: Plug; pins: number; label?: string; className?: string }) {
  const n = Math.max(1, Math.min(12, pins))
  const gap = Math.min(18, 150 / n)
  const offset = (i: number) => (i - (n - 1) / 2) * gap
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Drawing: ${a.label} to ${b.label}${label ? `, ${label}` : ''}`} className={className}>
      {Array.from({ length: n }, (_, i) => {
        const y = MID + offset(i)
        // The bundle dips up, then down, and meets both plugs level.
        const up = MID - 24 + offset(i) * 0.6
        const down = MID + 24 + offset(i) * 0.6
        return (
          <path
            key={i}
            d={`M54 ${y} C100 ${y} 115 ${up} 165 ${up} C215 ${up} 245 ${down} 295 ${down} C345 ${down} 360 ${y} ${W - 54} ${y}`}
            fill="none"
            stroke={COLOURS[i % COLOURS.length]}
            strokeWidth={Math.min(6, gap * 0.45)}
            strokeLinecap="round"
          />
        )
      })}
      <PlugEnd look={a.look} pins={n} gap={gap} />
      {/* Mirrored for the other end, except the "?" box, which has to stay readable. */}
      <g transform={b.look === 'unknown' ? `translate(${W - 58} 0)` : `translate(${W} 0) scale(-1 1)`}>
        <PlugEnd look={b.look} pins={n} gap={gap} />
      </g>
    </svg>
  )
}
