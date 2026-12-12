import type { ReactNode } from 'react'
import { HUNT_LEG_NMI } from '../../../sim/air/flights.ts'
import { FORGOTTEN_AFTER_SECONDS, LOST_AFTER_SECONDS } from '../../../sim/detect/contacts.ts'
import { NIGHT_CLASSIFIED, NIGHT_IDENTIFIED } from '../../../sim/detect/sighting.ts'
import { formatDuration, formatNmi } from '../../format.ts'

/** A Field Manual picture: a drawing with its caption, in the manual's colours (`.diagram` in `app.css`). */
function Diagram({ caption, width, height, children }: { caption: string; width: number; height: number; children: ReactNode }) {
  return (
    <figure className="diagram">
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={caption}>
        {children}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  )
}

const Arrow = () => (
  <defs>
    <marker id="manual-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M0 0L10 5L0 10Z" className="fill-ink" />
    </marker>
  </defs>
)

/** The three ranges at night, drawn to scale: seen, types told, ships named. */
export function SightingRings() {
  const outer = 70
  const rings = [
    { r: outer, label: 'Detected', share: 1 },
    { r: outer * NIGHT_CLASSIFIED, label: 'Classified', share: NIGHT_CLASSIFIED },
    { r: outer * NIGHT_IDENTIFIED, label: 'Identified', share: NIGHT_IDENTIFIED },
  ]
  return (
    <Diagram caption="At night, how close you must be to make a ship out: to scale" width={260} height={160}>
      {rings.map(ring => <circle key={ring.label} cx={90} cy={80} r={ring.r} className={ring.share === 1 ? 'ring outer' : 'ring'} />)}
      <path d="M86 80h8M90 76v8" className="stroke-accent" />
      {rings.map((ring, index) => (
        <g key={ring.label}>
          <path d={`M${90 + ring.r} 80 L${175} ${40 + index * 40}`} className="leader" />
          <text x={180} y={44 + index * 40} className="label">{ring.label}</text>
          <text x={180} y={57 + index * 40} className="label dim">{Math.round(ring.share * 100)}% of range</text>
        </g>
      ))}
    </Diagram>
  )
}

/** A contact from first sight to forgotten. */
export function ContactLife() {
  const stages = [
    { x: 30, label: 'Held', sub: 'in sight now' },
    { x: 130, label: 'Lost', sub: 'where last seen' },
    { x: 230, label: 'Forgotten', sub: 'off the chart' },
  ]
  return (
    <Diagram caption="A contact out of sight goes stale, then goes" width={260} height={100}>
      <Arrow />
      <path d="M44 40H114" className="flow" markerEnd="url(#manual-arrow)" />
      <path d="M146 40H214" className="flow" markerEnd="url(#manual-arrow)" />
      <text x={80} y={30} className="label dim" textAnchor="middle">{formatDuration(LOST_AFTER_SECONDS)}</text>
      <text x={180} y={30} className="label dim" textAnchor="middle">{formatDuration(FORGOTTEN_AFTER_SECONDS)}</text>
      <rect x={22} y={32} width={16} height={16} rx={2} className="contact held" />
      <rect x={122} y={32} width={16} height={16} rx={2} className="contact lost" />
      <path d="M223 33l14 14M237 33l-14 14" className="stroke-dim" />
      {stages.map(stage => (
        <g key={stage.label}>
          <text x={stage.x} y={70} className="label" textAnchor="middle">{stage.label}</text>
          <text x={stage.x} y={84} className="label dim" textAnchor="middle">{stage.sub}</text>
        </g>
      ))}
    </Diagram>
  )
}

/** A search of four aircraft between two bearings: each out, across and back, clockwise. */
export function SearchFan() {
  const home = { x: 130, y: 145 }
  const radius = 105
  const first = -50
  const second = 50
  const legs = 4
  const step = (second - first) / legs
  const at = (bearing: number, r: number) => ({ x: home.x + r * Math.sin((bearing * Math.PI) / 180), y: home.y - r * Math.cos((bearing * Math.PI) / 180) })
  const paths = Array.from({ length: legs }, (_, index) => {
    const from = first + index * step + step * 0.1
    const to = from + step * 0.8
    const out = at(from, radius)
    const across = at(to, radius)
    return `M${home.x} ${home.y}L${out.x.toFixed(1)} ${out.y.toFixed(1)}L${across.x.toFixed(1)} ${across.y.toFixed(1)}Z`
  })
  const a = at(first, radius)
  const b = at(second, radius)
  return (
    <Diagram caption="A search: one aircraft a leg, clockwise from the first bearing to the second" width={260} height={170}>
      <Arrow />
      {paths.map(path => <path key={path} d={path} className="leg" />)}
      <path d={`M${at(first + 4, radius * 0.42).x} ${at(first + 4, radius * 0.42).y}A${radius * 0.42} ${radius * 0.42} 0 0 1 ${at(second - 4, radius * 0.42).x} ${at(second - 4, radius * 0.42).y}`} className="flow" markerEnd="url(#manual-arrow)" />
      <circle cx={home.x} cy={home.y} r={4} className="fill-accent" />
      <text x={a.x} y={home.y + 4} className="label" textAnchor="middle">First bearing</text>
      <text x={b.x} y={home.y + 4} className="label" textAnchor="middle">Second bearing</text>
      <text x={home.x} y={home.y + 18} className="label dim" textAnchor="middle">Home</text>
    </Diagram>
  )
}

/** A strike that finds the sea empty: it hunts round where the enemy should have been. */
export function StrikeHunt() {
  const c = { x: 150, y: 80 }
  const leg = 34
  const square = `M${c.x} ${c.y}h${leg}v${leg}h${-2 * leg}v${-2 * leg}h${2 * leg}v${leg}`
  return (
    <Diagram caption={`A strike flies to where the enemy should be, and hunts on ${formatNmi(HUNT_LEG_NMI)} legs if it's empty`} width={260} height={160}>
      <Arrow />
      <path d={`M20 140L${c.x - 4} ${c.y + 4}`} className="flow" markerEnd="url(#manual-arrow)" />
      <path d={square} className="leg hunt" />
      <path d={`M${c.x - 5} ${c.y - 5}l10 10M${c.x + 5} ${c.y - 5}l-10 10`} className="stroke-accent" />
      <text x={c.x + 8} y={c.y - 6} className="label dim">predicted</text>
      <rect x={225} y={20} width={14} height={14} rx={2} className="contact lost" />
      <text x={232} y={50} className="label dim" textAnchor="middle">real</text>
      <text x={22} y={130} className="label dim">from home</text>
    </Diagram>
  )
}
