import { useEffect, useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { SquadronView } from '../../sim/view.ts'
import { type Position, bearingDegrees, distanceNmi } from '../../sim/world/geometry.ts'
import { formatBearing, formatNmi } from '../format.ts'
import { isKey } from '../help/keys.ts'
import { tip } from '../help/tip.ts'
import { ROLE_SHAPES } from '../symbols/RoleSymbol.tsx'
import { ROLE_COLOURS } from './airLabels.ts'
import { type BasePart, PART_LABELS, type Reach, type StrikeTarget, type Verdict, seenText, typeCode } from './strikeTargets.ts'

/** The board's size in its own units, and its sea's radius. */
const W = 528
const H = 430
const RIM = 188
const ENEMY = '#ff8f7a'
const AMBER = '#e3b64a'
const SELECTED = '#ffdc5e'
const RAD = Math.PI / 180
/** The panel's size, and the gap it keeps from the order it is opened beside. */
const PANEL_W = 552
const PANEL_H = 648
const GAP = 14
const MARGIN = 8

interface TargetPlotProps {
  forceName: string
  at: Position
  targets: readonly StrikeTarget[]
  verdicts: ReadonlyMap<string, Verdict>
  reach: Reach
  /** The squadrons that could go, for a thin ring at each type's radius. */
  able: readonly SquadronView[]
  chosen: { key: string; part?: BasePart } | undefined
  /** What it is opened beside: it stands to that's left, or right where there is no room. */
  anchor: HTMLElement | null
  onChoose: (key: string, part?: BasePart) => void
  onClose: () => void
}

const diamond = (x: number, y: number, r: number): string => `M${x} ${y - r}L${x + r} ${y}L${x} ${y + r}L${x - r} ${y}Z`
/** "40 min", "9 h": a report's age, short enough for the board. */
const shortAge = (seconds: number): string => (seconds < 3600 ? `${Math.max(1, Math.round(seconds / 60))} min` : `${Math.round(seconds / 3600)} h`)
const ringPath = (cx: number, cy: number, r: number): string => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`

/** A target's mark for a list: a contact's diamond, a base's star. */
export function TargetMark({ target, size = 16 }: { target: StrikeTarget | undefined; size?: number }) {
  if (!target) {
    return <svg viewBox="0 0 18 18" width={size} height={size} aria-hidden="true"><circle cx="9" cy="9" r="6.5" fill="none" stroke="#7c868e" strokeWidth="1.5" strokeDasharray="2.5 2.5" /></svg>
  }
  return (
    <svg viewBox="0 0 18 18" width={size} height={size} aria-hidden="true">
      {target.kind === 'contact'
        ? <path d={diamond(9, 9, 6.5)} fill={target.held ? '#7a2a1f' : 'none'} stroke={ENEMY} strokeWidth="2" strokeDasharray={target.held ? undefined : '3 2.5'} />
        : <BaseBadge x={9} y={9} r={8} />}
    </svg>
  )
}

function BaseBadge({ x, y, r }: { x: number; y: number; r: number }) {
  const star = Array.from({ length: 10 }, (_, index) => {
    const radius = index % 2 === 0 ? r * 0.62 : r * 0.26
    const angle = (index * 36 - 90) * RAD
    return `${index === 0 ? 'M' : 'L'}${(x + Math.cos(angle) * radius).toFixed(2)} ${(y + Math.sin(angle) * radius).toFixed(2)}`
  }).join('') + 'Z'
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="#25325a" stroke="#cfd6ea" strokeWidth="1.5" />
      <path d={star} fill="#fff" />
    </g>
  )
}

/**
 * The plot a strike's target is chosen on (`doc/interface.md`, "Choosing a strike's target"): a plotting board,
 * north up, the force at its middle, so a radius is a true circle and a bearing a straight line. The strike's reach
 * is ringed in amber and the sea beyond it darkened; what is in reach is bright and chosen with a click, what isn't
 * is dimmed in its place with its reason. Every target is listed under it as well. It stands beside the order, which
 * stays usable, so "Send" can be changed and the ring follows.
 */
export function TargetPlot({ forceName, at, targets, verdicts, reach, able, chosen, anchor, onChoose, onClose }: TargetPlotProps) {
  const [asking, setAsking] = useState<string>()
  const [place, setPlace] = useState<{ left: number; bottom: number; width: number; maxHeight: number; side: 'left' | 'right' }>()

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!isKey('close', event)) return
      event.stopPropagation()
      if (asking) setAsking(undefined)
      else onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [asking, onClose])

  // Beside the order, its foot level with the order's; on the other side where there is no room, and never off the window.
  useLayoutEffect(() => {
    const measure = (): void => {
      const box = anchor?.getBoundingClientRect()
      const width = Math.min(PANEL_W, window.innerWidth - 2 * MARGIN)
      if (!box) {
        setPlace({ left: MARGIN, bottom: MARGIN, width, maxHeight: Math.min(PANEL_H, window.innerHeight - 2 * MARGIN), side: 'left' })
        return
      }
      const roomLeft = box.left - GAP - MARGIN
      const side = roomLeft >= width || roomLeft >= window.innerWidth - box.right - GAP - MARGIN ? 'left' : 'right'
      const left = side === 'left' ? Math.max(MARGIN, box.left - GAP - width) : Math.min(window.innerWidth - width - MARGIN, box.right + GAP)
      const bottom = Math.max(MARGIN, window.innerHeight - box.bottom)
      setPlace({ left, bottom, width, maxHeight: Math.min(PANEL_H, window.innerHeight - bottom - MARGIN), side })
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [anchor])

  const cx = W / 2
  const cy = H / 2
  const bombers = able.filter(squadron => squadron.role !== 'fighter')
  const longest = Math.max(reach.nmi, ...bombers.map(squadron => squadron.radiusNmi))
  const frame = longest * 1.15
  const s = RIM / frame
  const xy = (position: Position): [number, number] => {
    const d = distanceNmi(at, position) * s
    const b = bearingDegrees(at, position) * RAD
    return [cx + Math.sin(b) * d, cy - Math.cos(b) * d]
  }
  const polar = (bearing: number, nmi: number): [number, number] => [cx + Math.sin(bearing * RAD) * nmi * s, cy - Math.cos(bearing * RAD) * nmi * s]

  // The grid: a ring each hundred miles (two hundred on a wide board), and a line every thirty degrees.
  const step = frame > 450 ? 200 : 100
  const grid: React.ReactElement[] = []
  for (let nmi = step; nmi < frame; nmi += step) {
    grid.push(<circle key={`r${nmi}`} cx={cx} cy={cy} r={nmi * s} fill="none" stroke="rgba(255,255,255,0.13)" />)
    grid.push(<text key={`t${nmi}`} x={cx + 4} y={cy + nmi * s - 3} fontSize="9.5" fill="rgba(255,255,255,0.5)" className="plain">{nmi}{nmi === step ? ' nmi' : ''}</text>)
  }
  const rose: React.ReactElement[] = []
  for (let bearing = 0; bearing < 360; bearing += 10) {
    const sin = Math.sin(bearing * RAD)
    const cos = Math.cos(bearing * RAD)
    const major = bearing % 30 === 0
    const tick = major ? 7 : 4
    rose.push(<path key={`k${bearing}`} d={`M${cx + sin * RIM} ${cy - cos * RIM}L${cx + sin * (RIM + tick)} ${cy - cos * (RIM + tick)}`} stroke={`rgba(233,236,238,${major ? 0.7 : 0.35})`} />)
    if (major) {
      grid.push(<path key={`l${bearing}`} d={`M${cx} ${cy}L${cx + sin * RIM} ${cy - cos * RIM}`} stroke="rgba(255,255,255,0.09)" />)
      rose.push(<text key={`b${bearing}`} x={cx + sin * (RIM + 17)} y={cy - cos * (RIM + 17) + 3.5} fontSize="10" fill="#a3acb3" textAnchor="middle" className="plain">{String(bearing).padStart(3, '0')}</text>)
    }
  }

  // A thin ring at each type's radius that falls on the board, named where it crosses the north-west.
  const types = [...new Map(able.map(squadron => [squadron.aircraft, squadron])).values()].sort((a, b) => a.radiusNmi - b.radiusNmi)
  const typeRings = types.filter(squadron => squadron.radiusNmi * s <= RIM + 1).map((squadron, index) => {
    const [x, y] = polar(318 - index * 22, squadron.radiusNmi)
    const name = `${typeCode(squadron)} ${formatNmi(squadron.radiusNmi)}`
    return (
      <g key={squadron.aircraft}>
        <circle cx={cx} cy={cy} r={squadron.radiusNmi * s} fill="none" stroke="rgba(255,255,255,0.6)" strokeDasharray="1.5 4" />
        <g transform={`translate(${x - 4} ${y - 7})`}>
          <rect width={name.length * 5.7 + 24} height="15" rx="3" fill="rgba(12,36,54,0.72)" />
          <path transform="translate(9 7.5) scale(1.05)" d={ROLE_SHAPES[squadron.role]} fill={ROLE_COLOURS[squadron.role]} />
          <text x="18" y="11" fontSize="10.5" fill="#dfe6ea" className="plain">{name}</text>
        </g>
      </g>
    )
  })

  const reachR = reach.nmi * s
  const ringLabel = reach.kind === 'bombers' ? `This strike ${formatNmi(reach.nmi)}` : reach.kind === 'fighters' ? `Fighters alone ${formatNmi(reach.nmi)}` : `Strike radius ${formatNmi(reach.nmi)}`
  const ringNote = reach.kind === 'ready' ? `The ${reach.by}' radius, with nothing in "Send"` : `Held in by the ${reach.by}`

  const marks: React.ReactElement[] = []
  const hits: React.ReactElement[] = []
  const places = new Map<string, [number, number]>()
  for (const target of targets) {
    const verdict = verdicts.get(target.key) ?? { ok: false, tag: '', why: '' }
    const isChosen = chosen?.key === target.key
    let [x, y] = xy(target.reported)
    const far = distanceNmi(at, target.reported) * s > RIM - 6
    const name = target.kind === 'contact' && !target.held ? `${target.name} (${shortAge(target.ageSeconds)})` : target.name
    const note = verdict.ok ? formatNmi(target.nmi) : verdict.tag
    const right = x >= cx
    if (far) {
      // Pinned to the rim on its bearing, with its distance.
      const bearing = bearingDegrees(at, target.reported) * RAD
      x = cx + Math.sin(bearing) * RIM
      y = cy - Math.cos(bearing) * RIM
      const point = `M${x + Math.sin(bearing) * 9} ${y - Math.cos(bearing) * 9}L${x + Math.cos(bearing) * 5} ${y + Math.sin(bearing) * 5}L${x - Math.cos(bearing) * 5} ${y - Math.sin(bearing) * 5}Z`
      const lx = right ? Math.min(W - 8, x + 96) : Math.max(8, x - 96)
      const ly = Math.max(14, Math.min(H - 18, y > cy ? y + 34 : y - 36))
      marks.push(
        <g key={target.key} opacity={verdict.ok ? 1 : 0.5}>
          <path d={point} fill={target.kind === 'base' ? '#cfd6ea' : ENEMY} stroke="rgba(12,36,54,0.9)" />
          <text x={lx} y={ly} fontSize="11" fontWeight="600" textAnchor={right ? 'end' : 'start'} fill="#e9ecee">{name}</text>
          <text x={lx} y={ly + 12} fontSize="10.5" textAnchor={right ? 'end' : 'start'} fill="#c9d2d8">{formatNmi(target.nmi)}, off the plot</text>
        </g>,
      )
    } else {
      const gap = verdict.ok ? 18 : 13
      const lx = right ? x + gap : x - gap
      const anchorText = right ? 'start' : 'end'
      marks.push(
        <g key={target.key} opacity={verdict.ok ? 1 : 0.5}>
          {verdict.ok && <circle cx={x} cy={y} r="13.5" fill="rgba(243,208,137,0.16)" stroke="#f3d089" strokeWidth="1.5" />}
          {target.kind === 'contact' && target.moves && (() => {
            const [ax, ay] = xy(target.aim)
            const [tx, ty] = target.track ? xy(target.track.from) : [x, y]
            return (
              <>
                {target.track && <path d={`M${tx} ${ty}L${x} ${y}`} stroke={ENEMY} strokeWidth="1.2" opacity="0.7" />}
                <path d={`M${x} ${y}L${ax} ${ay}`} stroke={ENEMY} strokeWidth="1.5" strokeDasharray="1.5 3.5" strokeLinecap="round" />
                <path d={`M${ax - 4} ${ay - 4}l8 8m0 -8l-8 8`} stroke={ENEMY} strokeWidth="1.6" />
              </>
            )
          })()}
          {target.kind === 'contact'
            ? <path d={diamond(x, y, 7)} fill={target.held ? '#7a2a1f' : 'rgba(12,36,54,0.35)'} stroke={ENEMY} strokeWidth="2" strokeDasharray={target.held ? undefined : '3 3'} />
            : <BaseBadge x={x} y={y} r={10} />}
          <text x={lx} y={y + 1} fontSize="12" fontWeight="600" textAnchor={anchorText} fill={target.kind === 'contact' ? (verdict.ok ? ENEMY : '#e3c5bd') : '#fff'}>{name}</text>
          <text x={lx} y={y + 14} fontSize="10.5" textAnchor={anchorText} fill="#c9d2d8">{note}</text>
        </g>,
      )
    }
    if (isChosen) marks.push(<path key={`${target.key}:chosen`} d={`M${x - 17} ${y - 10}v-7h7M${x + 10} ${y - 17}h7v7M${x + 17} ${y + 10}v7h-7M${x - 10} ${y + 17}h-7v-7`} fill="none" stroke={SELECTED} strokeWidth="2" />)
    places.set(target.key, [x, y])
    const where = `${formatNmi(target.nmi)}, ${formatBearing(target.bearing)}${target.moves ? ' at arrival' : ''}${target.kind === 'contact' ? ` · ${seenText(target)}` : ''}`
    hits.push(
      <circle
        key={target.key}
        className={verdict.ok ? 'plot-hit' : 'plot-hit no'}
        cx={x}
        cy={y}
        r="17"
        {...(verdict.ok ? tip(`${target.name}${target.what ? `: ${target.what}` : ''}`, { line: where }) : tip(target.name, { why: verdict.why }))}
        onClick={() => {
          if (!verdict.ok) return
          if (target.kind === 'base') setAsking(target.key)
          else onChoose(target.key)
        }}
      />,
    )
  }

  const askingTarget = targets.find(target => target.key === asking)
  const askingAt = asking ? places.get(asking) : undefined

  if (!place) return null
  return createPortal(
    <section className={`target-plot from-${place.side}`} role="dialog" aria-label="Choose target" style={{ left: place.left, bottom: place.bottom, width: place.width, maxHeight: place.maxHeight }}>
      <header>
        <h3>Choose target <span>· {forceName}'s strike</span></h3>
        <button type="button" className="close" aria-label="Close" onClick={onClose}>×</button>
      </header>
      <div className="plot-board">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Plot of targets round ${forceName}`}>
          <defs>
            <radialGradient id="plot-sea"><stop offset="0" stopColor="#3f7099" /><stop offset="1" stopColor="#2f5d83" /></radialGradient>
            <clipPath id="plot-rim"><circle cx={cx} cy={cy} r={RIM} /></clipPath>
          </defs>
          <circle cx={cx} cy={cy} r={RIM} fill="url(#plot-sea)" />
          <g clipPath="url(#plot-rim)">
            {grid}
            {reachR < RIM && <path d={`${ringPath(cx, cy, RIM)}${ringPath(cx, cy, reachR)}`} fill="rgba(9,16,24,0.5)" fillRule="evenodd" />}
            {typeRings}
            <circle cx={cx} cy={cy} r={reachR} fill="rgba(227,182,74,0.07)" stroke={AMBER} strokeWidth="2" strokeDasharray="7 4" />
          </g>
          <circle cx={cx} cy={cy} r={RIM} fill="none" stroke="#11161a" strokeWidth="2" />
          <circle cx={cx} cy={cy} r={RIM + 1.5} fill="none" stroke="rgba(255,255,255,0.22)" />
          {rose}
          {reachR < RIM && <text x={cx} y={cy - reachR - 7} fontSize="12" fontWeight="600" fill={AMBER} textAnchor="middle">{ringLabel}</text>}
          <path d={diamond(cx, cy, 7)} fill="#1f5a80" stroke="#fff" strokeWidth="2" />
          <text x={cx - 12} y={cy + 19} fontSize="11" fontWeight="600" textAnchor="end" fill="#fff">{forceName}</text>
          {marks}
          {hits}
        </svg>
        <p className="plot-ring-note"><b>{ringLabel}</b>{ringNote}</p>
        <div className="plot-key" aria-hidden="true">
          <span><svg width="12" height="12" viewBox="0 0 12 12"><circle cx="6" cy="6" r="5" fill="rgba(243,208,137,0.16)" stroke="#f3d089" strokeWidth="1.5" /></svg>in reach</span>
          <span><svg width="12" height="12" viewBox="0 0 12 12"><path d={diamond(6, 6, 4.5)} fill="#7a2a1f" stroke={ENEMY} strokeWidth="1.5" opacity="0.5" /></svg>out of reach</span>
          <span><svg width="16" height="12" viewBox="0 0 16 12"><path d="M1 6H10" stroke={ENEMY} strokeWidth="1.5" strokeDasharray="1.5 2.5" /><path d="M10 3l5 5m0 -5l-5 5" stroke={ENEMY} strokeWidth="1.4" /></svg>where it will be at arrival</span>
        </div>
        {askingTarget && askingAt && (
          <div className="plot-choice" role="group" aria-label={`Attack ${askingTarget.name}`} style={{ left: `${(askingAt[0] / W) * 100}%`, top: `${(askingAt[1] / H) * 100}%` }}>
            <h4>{askingTarget.name} <span>{formatNmi(askingTarget.nmi)}, {formatBearing(askingTarget.bearing)}</span></h4>
            {askingTarget.parts.map(part => (
              <button key={part} type="button" onClick={() => { setAsking(undefined); onChoose(askingTarget.key, part) }}>{PART_LABELS[part]}</button>
            ))}
          </div>
        )}
      </div>
      <ul className="plot-list" aria-label="Targets">
        {targets.length === 0 && <li className="hint">No contacts or enemy bases within {formatNmi(1000)}.</li>}
        {targets.map(target => {
          const verdict = verdicts.get(target.key) ?? { ok: false, tag: '', why: '' }
          const where = `${formatNmi(target.nmi)}, ${formatBearing(target.bearing)}${target.moves ? ' at arrival' : ''}${target.kind === 'contact' && !target.held ? ` · ${seenText(target).replace('last seen ', '')}` : ''}`
          return (
            <li key={target.key} className={verdict.ok ? 'ok' : 'no'}>
              <TargetMark target={target} />
              {verdict.ok && target.kind === 'contact'
                ? <button type="button" className="plot-row" onClick={() => onChoose(target.key)}><b>{target.name}</b>{target.what && <span> · {target.what}</span>}</button>
                : <span className="plot-name"><b>{target.name}</b>{target.what && <span> · {target.what}</span>}</span>}
              <span className="plot-where">
                {verdict.ok ? where : verdict.why}
                {verdict.ok && target.kind === 'base' && target.parts.map(part => (
                  <button key={part} type="button" aria-label={`${target.name} ${PART_LABELS[part].toLowerCase()}`} aria-pressed={chosen?.key === target.key && chosen.part === part} onClick={() => onChoose(target.key, part)}>{PART_LABELS[part]}</button>
                ))}
              </span>
            </li>
          )
        })}
      </ul>
    </section>,
    document.body,
  )
}
