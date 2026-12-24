import { type ReactNode, useRef, useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { ShipView, SideView, SquadronView, TaskForceView } from '../../sim/view.ts'
import { SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { ROLE_LABELS_MANY, ROLE_ORDER } from '../panels/airLabels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { AwaitingMark } from '../symbols/AwaitingMark.tsx'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { forceTitle, shipTitle } from '../panels/ShipList.tsx'
import { BasesSection } from './BasesSection.tsx'
import { FleetKeys, FleetKeysRail } from './FleetKeys.tsx'
import { FORCE_GROUP_LABELS, FORCE_GROUP_ORDER, forceGroup } from './forceGroups.ts'
import { isKey } from '../help/keys.ts'
import { tip } from '../help/tip.ts'

interface ForcesTreeProps {
  view: SideView
  selectedId: number | undefined
  selectedBaseId: string | undefined
  onTaskForce: (id: number) => void
  onBase: (id: string) => void
  /** A base chosen from "Air groups": opens it on its air operations. */
  onAirGroup: (id: string) => void
  /** What goes under the lists. */
  footer?: ReactNode
  /** Folded to a rail, to give the chart the room while something is selected. */
  folded: boolean
  /** Kept open whatever is selected. */
  pinned: boolean
  onFold: (folded: boolean) => void
  onPin: (pinned: boolean) => void
  /** Leaves the fleet to the staff, or takes it back. */
  onStaffFleet: (on: boolean) => void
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
          <span key={type} className="forces-type" {...tip(`${count} ${(count === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many).toLowerCase()}`)}>
            <ShipTypeSymbol type={type} scale={0.55} />
            {count > 1 && <span className="forces-type-count">×{count}</span>}
          </span>
        )
      })}
    </span>
  )
}

/** A force's name in the list: hers for a force of one ship, the staff's mark after it while the staff runs it, and at the row's end, where every row has room for it, the mark of one awaiting orders. */
function ForceName({ taskForce, side }: { taskForce: TaskForceView; side: SideView['side'] }) {
  return (
    <>
      <span className="forces-name">
        {forceTitle(taskForce)}
        {taskForce.staff && <StaffMark side={side} size={15} />}
      </span>
      {taskForce.awaitingOrders && <AwaitingMark label="Awaiting orders" />}
    </>
  )
}

/** A base's aircraft by role, as "Fighters 24 · Bombers 18", each role's count kept on one line. */
function AirCounts({ squadrons }: { squadrons: readonly SquadronView[] }) {
  const counts = ROLE_ORDER.map(role => ({ role, count: squadrons.filter(squadron => squadron.role === role).reduce((sum, squadron) => sum + squadron.strength, 0) })).filter(({ count }) => count > 0)
  return (
    <span className="forces-note forces-air">
      {counts.map(({ role, count }, index) => (
        <span key={role}>{index > 0 && ' · '}<span className="forces-air-role">{ROLE_LABELS_MANY[role]} {count}</span></span>
      ))}
    </span>
  )
}

/** The side's forces: its task forces at sea, the bases its ships lie in, and the ships still to reach the theatre. */
export function ForcesTree({ view, selectedId, selectedBaseId, onTaskForce, onBase, onAirGroup, footer, folded, pinned, onFold, onPin, onStaffFleet }: ForcesTreeProps) {
  const [typed, setTyped] = useState('')
  /** "Awaiting orders": only the forces of the player's that lie with nothing ordered. */
  const [awaitingOnly, setAwaitingOnly] = useState(false)
  const listRef = useRef<HTMLElement>(null)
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
  /** What a search matches a force by: its title in the list, its own name where that is not it, and its fleet's. */
  const forceText = (taskForce: TaskForceView): string => `${forceTitle(taskForce)} ${taskForce.name} ${taskForce.fleet?.name ?? ''}`
  const awaiting = view.taskForces.filter(taskForce => taskForce.awaitingOrders).length
  const all = view.taskForces.filter(taskForce => (!awaitingOnly || taskForce.awaitingOrders) && found(forceText(taskForce), taskForce.ships) !== undefined).sort((a, b) => forceTitle(a).localeCompare(forceTitle(b), 'en', { numeric: true }))
  // The player's forces and the staff's share the groups, the staff's marked.
  const groups = FORCE_GROUP_ORDER.map(group => ({ group, forces: all.filter(taskForce => forceGroup(taskForce) === group) })).filter(({ forces }) => forces.length > 0)
  const bases = view.bases.filter(base => base.side === view.side && base.ships.length > 0 && found(base.name, base.ships) !== undefined).sort((a, b) => a.name.localeCompare(b.name))
  const expected = view.expected.filter(ship => query === '' || has(shipTitle(ship)) || has(ship.className) || has(SHIP_TYPE_LABELS[ship.type].one)).sort((a, b) => (a.arrives?.time ?? Infinity) - (b.arrives?.time ?? Infinity) || a.name.localeCompare(b.name))
  /** The side's bases with aircraft, each with its squadrons; found by the base's name, a role or an aircraft's name. */
  const airGroups = view.bases
    .filter(base => base.side === view.side)
    .map(base => ({ base, squadrons: view.squadrons.filter(squadron => 'baseId' in squadron.home && squadron.home.baseId === base.id && squadron.strength > 0) }))
    .filter(({ base, squadrons }) => squadrons.length > 0 && (query === '' || has(base.name) || squadrons.some(squadron => has(squadron.aircraftName) || has(ROLE_LABELS_MANY[squadron.role]))))
    .sort((a, b) => a.base.name.localeCompare(b.base.name))
  /** Every base of the side's, and, only while one is searched for, the enemy's by name. */
  const byName = view.bases.filter(base => query === '' || has(base.name)).sort((a, b) => a.name.localeCompare(b.name))
  const ownBases = byName.filter(base => base.side === view.side)
  const enemyBases = query === '' ? [] : byName.filter(base => base.side !== view.side)
  const baseNames = new Map(view.bases.map(base => [base.id, base.name]))
  if (folded) {
    return (
      <nav className="forces rail" aria-label="Forces">
        <button type="button" className="forces-fold" aria-label="Show forces" {...tip("Show forces")} aria-expanded={false} onClick={() => onFold(false)}><Glyph d="M9 5L16 12L9 19" /></button>
        <span className="rail-count" {...tip(`${view.taskForces.length} task forces at sea`)}><b>{view.taskForces.length}</b>at sea</span>
        <span className="rail-count" {...tip(`${bases.length} bases with ships in port`)}><b>{bases.length}</b>ports</span>
        <span className={awaiting > 0 ? 'rail-count awaiting' : 'rail-count awaiting none'} {...tip('Awaiting orders', { line: awaiting === 1 ? '1 task force of yours has no orders.' : `${awaiting} task forces of yours have no orders.` })}><AwaitingMark /><b>{awaiting}</b>waiting</span>
        <FleetKeysRail staffHas={view.staff.operations} onStaff={onStaffFleet} />
      </nav>
    )
  }
  return (
    <nav className="forces" aria-label="Forces" ref={listRef}>
      <div className="forces-bar">
      <input
        type="search"
        className="forces-search"
        aria-label="Search forces"
        placeholder="Search ships, bases"
        value={typed}
        onChange={event => setTyped(event.target.value)}
        onKeyDown={event => {
          if (isKey('close', event.nativeEvent)) setTyped('')
        }}
      />
        <button type="button" className="forces-fold" aria-label="Keep the list open" {...tip(pinned ? 'Kept open: click to let it fold away while something is selected' : 'Keep the list open while something is selected')} aria-pressed={pinned} onClick={() => onPin(!pinned)}><Glyph d="M9 4h6l-1 6l3 3H7l3-3ZM12 13v7" /></button>
        <button type="button" className="forces-fold" aria-label="Hide forces" {...tip("Hide forces")} aria-expanded onClick={() => onFold(true)}><Glyph d="M15 5L8 12L15 19" /></button>
      </div>
      <button
        type="button"
        className={awaiting > 0 ? 'awaiting-key' : 'awaiting-key none'}
        aria-pressed={awaitingOnly}
        {...tip('Awaiting orders', { line: 'Your task forces at sea with no destination, mission or patrol. Press to show only these.' })}
        onClick={() => {
          setAwaitingOnly(!awaitingOnly)
          if (listRef.current) listRef.current.scrollTop = 0
        }}
      >
        <AwaitingMark />
        <span>Awaiting orders</span>
        <span className="count">{awaiting}</span>
      </button>
      {awaitingOnly && awaiting === 0 && <p className="hint">Every force of yours has its orders.</p>}
      {query !== '' && all.length === 0 && airGroups.length === 0 && bases.length === 0 && expected.length === 0 && byName.length === 0 && <p className="hint">Nothing matches.</p>}
      {groups.map(({ group, forces }) => (
        <details key={group} open={group !== 'trade' || query !== ''} aria-label={FORCE_GROUP_LABELS[group]}>
          <summary>{FORCE_GROUP_LABELS[group]} <span className="count">{forces.length}</span></summary>
          <ul>
            {forces.map(taskForce => (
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
      ))}
      {!awaitingOnly && airGroups.length > 0 && (
        <details open aria-label="Air groups">
          <summary>Air groups <span className="count">{airGroups.length}</span></summary>
          <ul>
            {airGroups.map(({ base, squadrons }) => (
              <li key={base.id}>
                <button type="button" aria-pressed={base.id === selectedBaseId && selectedId === undefined} onClick={() => onAirGroup(base.id)}>
                  <span className="forces-name">{base.name}</span>
                  <AirCounts squadrons={squadrons} />
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!awaitingOnly && <details open aria-label="Ships in port">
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
      </details>}
      {!awaitingOnly && ownBases.length > 0 && <BasesSection bases={ownBases} squadrons={view.squadrons} searching={query !== ''} selectedBaseId={selectedId === undefined ? selectedBaseId : undefined} onBase={onBase} />}
      {!awaitingOnly && enemyBases.length > 0 && (
        <details open aria-label="Enemy bases">
          <summary>Enemy bases <span className="count">{enemyBases.length}</span></summary>
          <ul>
            {enemyBases.map(base => (
              <li key={base.id}>
                <button type="button" aria-pressed={base.id === selectedBaseId && selectedId === undefined} onClick={() => onBase(base.id)}>
                  <span className="forces-name">{base.name}</span>
                  <span className="forces-note">Held by the enemy</span>
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
      {!awaitingOnly && expected.length > 0 && (
        <details open={query !== '' ? true : undefined} aria-label="Outside the theatre">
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
      <FleetKeys
        side={view.side}
        staffHas={view.staff.operations}
        onStaff={onStaffFleet}
        left={Object.values(view.staff).filter(Boolean).length}
        onMore={() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight })}
      />
    </nav>
  )
}
