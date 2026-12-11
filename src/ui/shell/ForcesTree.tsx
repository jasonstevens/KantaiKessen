import { type ReactNode, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { ShipView, SideView, TaskForceView } from '../../sim/view.ts'
import { SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { forceTitle, shipTitle } from '../panels/ShipList.tsx'

interface ForcesTreeProps {
  view: SideView
  selectedId: number | undefined
  selectedBaseId: string | undefined
  onTaskForce: (id: number) => void
  onBase: (id: string) => void
  /** What goes under the lists. */
  footer?: ReactNode
  /** Folded to a rail, to give the chart the room while something is selected. */
  folded: boolean
  /** Kept open whatever is selected. */
  pinned: boolean
  onFold: (folded: boolean) => void
  onPin: (pinned: boolean) => void
}

function Glyph({ d }: { d: string }) {
  return <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden><path d={d} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
}

/** How many ships of each type there are, each type as its silhouette, the heaviest first. */
function TypeCounts({ ships }: { ships: readonly ShipView[] }) {
  return (
    <span className="forces-types" aria-label={ships.length === 1 ? '1 ship' : `${ships.length} ships`}>
      {SHIP_TYPE_ORDER.map(type => {
        const count = ships.filter(ship => ship.type === type).length
        if (count === 0) return null
        return (
          <span key={type} className="forces-type" title={`${count} ${(count === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many).toLowerCase()}`}>
            <ShipTypeSymbol type={type} scale={0.55} />
            {count > 1 && <span className="forces-type-count">×{count}</span>}
          </span>
        )
      })}
    </span>
  )
}

/** A force's name in the list: hers for a force of one ship, the force's own after it, smaller, where it differs. */
function ForceName({ taskForce, side }: { taskForce: TaskForceView; side: SideView['side'] }) {
  const title = forceTitle(taskForce)
  const ship = taskForce.ships.length === 1 ? taskForce.ships[0] : undefined
  const named = ship !== undefined && taskForce.name !== ship.name && taskForce.name !== title
  return (
    <span className="forces-name">
      {named ? <span className="forces-title">{title}</span> : title}
      {named && <span className="forces-of" title={taskForce.name}>{taskForce.name}</span>}
      {taskForce.staff && <StaffMark side={side} size={15} />}
    </span>
  )
}

/** The side's forces: its task forces at sea, the bases its ships lie in, and the ships still to reach the theatre. */
export function ForcesTree({ view, selectedId, selectedBaseId, onTaskForce, onBase, footer, folded, pinned, onFold, onPin }: ForcesTreeProps) {
  const [typed, setTyped] = useState('')
  const query = typed.trim().toLowerCase()
  const has = (text: string): boolean => text.toLowerCase().includes(query)
  /** The ships a search finds by their own name, class or type; none where the force or base is itself what was found. */
  const found = (name: string, ships: readonly ShipView[]): readonly ShipView[] | undefined => {
    if (query === '') return []
    if (has(name)) return []
    const matched = ships.filter(ship => has(shipTitle(ship)) || has(ship.className) || has(SHIP_TYPE_LABELS[ship.type].one))
    return matched.length > 0 ? matched : undefined
  }
  const foundNote = (ships: readonly ShipView[]) => ships.length > 0 && <span className="forces-note found">{ships.slice(0, 4).map(shipTitle).join(', ')}{ships.length > 4 ? ` and ${ships.length - 4} more` : ''}</span>
  /** What a search matches a force by: its title in the list, and its own name where that is not it. */
  const forceText = (taskForce: TaskForceView): string => `${forceTitle(taskForce)} ${taskForce.name}`
  const all = [...view.taskForces].filter(taskForce => found(forceText(taskForce), taskForce.ships) !== undefined).sort((a, b) => forceTitle(a).localeCompare(forceTitle(b), 'en', { numeric: true }))
  // The staff's convoys, operations and patrols are many: each kind has a list of its own, closed until wanted.
  const convoys = all.filter(taskForce => taskForce.staff && taskForce.convoy)
  const patrols = all.filter(taskForce => taskForce.staff && !taskForce.convoy && !taskForce.mission && taskForce.submerged !== undefined)
  const operations = all.filter(taskForce => taskForce.staff && taskForce.mission && !convoys.includes(taskForce) && !patrols.includes(taskForce))
  const taskForces = all.filter(taskForce => !convoys.includes(taskForce) && !operations.includes(taskForce) && !patrols.includes(taskForce))
  const staffList = (title: string, forces: readonly TaskForceView[]) =>
    forces.length > 0 && (
      <details open={query !== '' ? true : undefined}>
        <summary>{title} <span className="count">{forces.length}</span></summary>
        <ul>
          {forces.map(taskForce => (
            <li key={taskForce.id}>
              <button type="button" aria-pressed={taskForce.id === selectedId} onClick={() => onTaskForce(taskForce.id)}>
                <ForceName taskForce={taskForce} side={view.side} />
                <TypeCounts ships={taskForce.ships} />
                {foundNote(found(forceText(taskForce), taskForce.ships) ?? [])}
              </button>
            </li>
          ))}
        </ul>
      </details>
    )
  const bases = view.bases.filter(base => base.side === view.side && base.ships.length > 0 && found(base.name, base.ships) !== undefined).sort((a, b) => a.name.localeCompare(b.name))
  const expected = view.expected.filter(ship => query === '' || has(shipTitle(ship)) || has(ship.className) || has(SHIP_TYPE_LABELS[ship.type].one)).sort((a, b) => (a.arrives?.time ?? Infinity) - (b.arrives?.time ?? Infinity) || a.name.localeCompare(b.name))
  const baseNames = new Map(view.bases.map(base => [base.id, base.name]))
  if (folded) {
    return (
      <nav className="forces rail" aria-label="Forces">
        <button type="button" className="forces-fold" aria-label="Show forces" title="Show forces" aria-expanded={false} onClick={() => onFold(false)}><Glyph d="M9 5L16 12L9 19" /></button>
        <span className="rail-count" title={`${taskForces.length} task forces at sea`}><b>{taskForces.length}</b>at sea</span>
        <span className="rail-count" title={`${bases.length} bases with ships in port`}><b>{bases.length}</b>ports</span>
      </nav>
    )
  }
  return (
    <nav className="forces" aria-label="Forces">
      <div className="forces-bar">
      <input
        type="search"
        className="forces-search"
        aria-label="Search forces"
        placeholder="Search forces and ships"
        value={typed}
        onChange={event => setTyped(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Escape') setTyped('')
        }}
      />
        <button type="button" className="forces-fold" aria-label="Keep the list open" title={pinned ? 'Kept open: click to let it fold away while something is selected' : 'Keep the list open while something is selected'} aria-pressed={pinned} onClick={() => onPin(!pinned)}><Glyph d="M9 4h6l-1 6l3 3H7l3-3ZM12 13v7" /></button>
        <button type="button" className="forces-fold" aria-label="Hide forces" title="Hide forces" aria-expanded onClick={() => onFold(true)}><Glyph d="M15 5L8 12L15 19" /></button>
      </div>
      {query !== '' && all.length === 0 && bases.length === 0 && expected.length === 0 && <p className="hint">Nothing matches.</p>}
      <details open>
        <summary>Task forces <span className="count">{taskForces.length}</span></summary>
        {taskForces.length === 0 && query === '' && <p className="hint">None at sea.</p>}
        <ul>
          {taskForces.map(taskForce => (
            <li key={taskForce.id}>
              <button type="button" aria-pressed={taskForce.id === selectedId} onClick={() => onTaskForce(taskForce.id)}>
                <ForceName taskForce={taskForce} side={view.side} />
                <TypeCounts ships={taskForce.ships} />
                {foundNote(found(forceText(taskForce), taskForce.ships) ?? [])}
                {taskForce.outOfFuel && <span className="forces-note low">Out of fuel</span>}
              </button>
            </li>
          ))}
        </ul>
      </details>
      {staffList('Staff convoys', convoys)}
      {staffList('Staff operations', operations)}
      {staffList('Staff submarine patrols', patrols)}
      <details open>
        <summary>Ships in port <span className="count">{bases.reduce((sum, base) => sum + base.ships.length, 0)}</span></summary>
        {bases.length === 0 && query === '' && <p className="hint">None in port.</p>}
        <ul>
          {bases.map(base => {
            const laidUp = base.ships.filter(ship => ship.laidUp).length
            return (
              <li key={base.id}>
                <button type="button" aria-pressed={base.id === selectedBaseId && selectedId === undefined} onClick={() => onBase(base.id)}>
                  <span className="forces-name">{base.name}</span>
                  <TypeCounts ships={base.ships} />
                  {foundNote(found(base.name, base.ships) ?? [])}
                  {laidUp > 0 && <span className="forces-note">{laidUp} laid up</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </details>
      {expected.length > 0 && (
        <details open={query !== '' ? true : undefined}>
          <summary>Outside the theatre <span className="count">{expected.length}</span></summary>
          <ul>
            {expected.map(ship => (
              <li key={ship.id} className="forces-expected">
                <span className="forces-name">{shipTitle(ship)}</span>
                <span className="forces-note">
                  {ship.arrives
                    ? `Due at ${baseNames.get(ship.arrives.base) ?? ship.arrives.base}, ${formatTime(ship.arrives.time).split(',')[0]}`
                    : ship.where}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {footer}
    </nav>
  )
}
