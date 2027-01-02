// REUSE-CHECKED: svg wire|cable drawing -> Cable3D needs WebGL; this flat drawing is shown while it loads and on devices that cannot draw 3D.

import { cableColours } from '@/content/wires'
import type { Plug } from '@/content/wires'

const W = 460
const H = 180
const MID = H / 2

const WHITE = { fill: '#f4f1ea', line: '#b9b4a6', slot: '#8d8878' }
const BLACK = { fill: '#34323d', line: '#77757f', slot: '#a5a3ad' }
const YELLOW = { fill: '#ffc93c', line: '#c98a00', slot: '#8f5e00' }

/** Space between two wires where they enter the plug. Small plugs are drawn smaller. */
const pitch = (plug: Plug | null, pins: number) => Math.min({ gh: 11, ph: 14, xt60: 30, xt30: 24 }[plug?.id ?? ''] ?? 18, 150 / pins)
const pinY = (plug: Plug | null, pins: number, i: number) => MID + (i - (pins - 1) / 2) * pitch(plug, pins)

/** One end of the wire, drawn facing left in x 4..54. The right-hand end is the same drawing mirrored. */
function PlugEnd({ plug, pins, male }: { plug: Plug | null; pins: number; male?: boolean }) {
  const gap = pitch(plug, pins)
  const ys = Array.from({ length: pins }, (_, i) => pinY(plug, pins, i))
  const look = plug?.look ?? 'empty'

  if (look === 'bare')
    return ys.map((y) => <line key={y} x1={22} x2={54} y1={y} y2={y} stroke="#c98a5b" strokeWidth={3} strokeLinecap="round" />)

  const h = Math.max(30, (pins - 1) * gap + (look === 'yellow' ? 32 : 22))
  const top = MID - h / 2

  if (look === 'unknown' || look === 'empty')
    return <rect x={4} y={top - 4} width={50} height={h + 8} rx={9} fill="none" stroke="var(--color-accent)" strokeWidth={2} strokeDasharray="6 5" />

  if (look === 'yellow')
    return (
      <>
        {male && ys.map((y) => <rect key={y} x={1} y={y - 4} width={18} height={8} rx={3} fill="#d9a520" stroke="#8f5e00" />)}
        <path d={`M20 ${top} H48 L54 ${top + 8} V${top + h - 8} L48 ${top + h} H20 L14 ${top + h - 7} V${top + 7} Z`} fill={YELLOW.fill} stroke={YELLOW.line} strokeWidth={2} />
        {ys.map((y) => (
          <rect key={y} x={22} y={y - 4} width={18} height={8} rx={4} fill={YELLOW.slot} opacity={male ? 0.35 : 1} />
        ))}
      </>
    )

  const c = look === 'black' ? BLACK : WHITE
  const x = plug?.id === 'gh' ? 24 : plug?.id === 'ph' ? 18 : 10
  const slot = Math.min(6, gap * 0.5)
  return (
    <>
      {male && ys.map((y) => <rect key={y} x={0} y={y - 1.5} width={14} height={3} rx={1} fill="#c9a545" />)}
      {plug?.id === 'gh' && <rect x={30} y={top - 4} width={16} height={6} rx={2} fill={c.fill} stroke={c.line} strokeWidth={1.5} />}
      <rect x={x} y={top} width={54 - x} height={h} rx={look === 'black' ? 3 : 6} fill={c.fill} stroke={c.line} strokeWidth={2} />
      {plug?.id === 'xh' && [top + 3, top + h - 3].map((y) => <line key={y} x1={x + 6} x2={48} y1={y} y2={y} stroke={c.line} strokeWidth={2} />)}
      {ys.map((y) => (
        <rect key={y} x={x + 6} y={y - slot / 2} width={(54 - x) * 0.45} height={slot} rx={1.5} fill={c.slot} opacity={male ? 0.5 : 1} />
      ))}
    </>
  )
}

const question = (x: number) => (
  <text x={x} y={MID + 8} textAnchor="middle" fontSize={22} fontWeight={700} fill="var(--color-accent)">
    ?
  </text>
)

/** One plug on its own, for the tiles people tap. */
export function PlugIcon({ plug, className = '' }: { plug: Plug; className?: string }) {
  const n = plug.pins ?? 3
  const colours = cableColours(plug, null, n)
  return (
    <svg viewBox="0 50 92 80" aria-hidden="true" className={className}>
      {Array.from({ length: n }, (_, i) => (
        <line key={i} x1={54} x2={92} y1={pinY(plug, n, i)} y2={pinY(plug, n, i)} stroke={colours[i]} strokeWidth={Math.min(5, pitch(plug, n) * 0.4)} />
      ))}
      <PlugEnd plug={plug} pins={n} />
      {plug.look === 'unknown' && question(29)}
    </svg>
  )
}

type Props = {
  /** null = this end is not chosen yet. */
  a: Plug | null
  b: Plug | null
  pins: number
  /** Pins on the other end, when it is not the same number. */
  pinsB?: number
  /** For each pin on the first end: the pin it goes to on the other end, or null. Straight when left out. */
  map?: readonly (number | null)[]
  maleA?: boolean
  maleB?: boolean
  label?: string
  className?: string
}

/** A drawing of the wire being ordered: both plugs, every wire and where it goes. */
export function WirePreview({ a, b, pins, pinsB, map, maleA, maleB, label, className = '' }: Props) {
  const n = Math.max(1, Math.min(12, pins))
  const m = Math.max(1, Math.min(12, pinsB ?? pins))
  const gap = Math.min(pitch(a, n), pitch(b, m), 18)
  const colours = cableColours(a, b, n)
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Drawing: ${a?.label ?? 'no plug yet'} to ${b?.label ?? 'no plug yet'}${label ? `, ${label}` : ''}`}
      className={className}
    >
      {Array.from({ length: n }, (_, i) => {
        const to = map ? map[i] : i < m ? i : null
        if (to === null || to === undefined) return null
        const y = pinY(a, n, i)
        const y2 = pinY(b, m, to)
        // The bundle dips up, then down. Wires that change places cross in the middle.
        const up = MID - 24 + (i - (n - 1) / 2) * gap * 0.6
        const down = MID + 24 + (to - (m - 1) / 2) * gap * 0.6
        return (
          <path
            key={i}
            d={`M54 ${y} C100 ${y} 115 ${up} 165 ${up} C215 ${up} 245 ${down} 295 ${down} C345 ${down} 360 ${y2} ${W - 54} ${y2}`}
            fill="none"
            stroke={colours[i]}
            strokeWidth={Math.min(6, gap * 0.45)}
            strokeLinecap="round"
          />
        )
      })}
      <PlugEnd plug={a} pins={n} male={maleA} />
      {a?.look === 'unknown' && question(29)}
      <g transform={`translate(${W} 0) scale(-1 1)`}>
        <PlugEnd plug={b} pins={m} male={maleB} />
      </g>
      {b?.look === 'unknown' && question(W - 29)}
    </svg>
  )
}
