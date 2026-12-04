import { formatTime } from '../../sim/core/clock.ts'
import type { ShipView, SideView } from '../../sim/view.ts'
import { SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { shipTitle } from '../panels/ShipList.tsx'

interface ForcesTreeProps {
  view: SideView
  selectedId: number | undefined
  selectedBaseId: string | undefined
  onTaskForce: (id: number) => void
  onBase: (id: string) => void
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

/** The side's forces: its task forces at sea, the bases its ships lie in, and the ships still to reach the theatre. */
export function ForcesTree({ view, selectedId, selectedBaseId, onTaskForce, onBase }: ForcesTreeProps) {
  const taskForces = [...view.taskForces].sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }))
  const bases = view.bases.filter(base => base.side === view.side && base.ships.length > 0).sort((a, b) => a.name.localeCompare(b.name))
  const expected = [...view.expected].sort((a, b) => (a.arrives?.time ?? Infinity) - (b.arrives?.time ?? Infinity) || a.name.localeCompare(b.name))
  const baseNames = new Map(view.bases.map(base => [base.id, base.name]))
  return (
    <nav className="forces" aria-label="Forces">
      <details open>
        <summary>Task forces <span className="count">{taskForces.length}</span></summary>
        {taskForces.length === 0 && <p className="hint">None at sea.</p>}
        <ul>
          {taskForces.map(taskForce => (
            <li key={taskForce.id}>
              <button type="button" aria-pressed={taskForce.id === selectedId} onClick={() => onTaskForce(taskForce.id)}>
                <span className="forces-name">{taskForce.name}</span>
                <TypeCounts ships={taskForce.ships} />
                {taskForce.outOfFuel && <span className="forces-note low">Out of fuel</span>}
              </button>
            </li>
          ))}
        </ul>
      </details>
      <details open>
        <summary>Ships in port <span className="count">{bases.reduce((sum, base) => sum + base.ships.length, 0)}</span></summary>
        {bases.length === 0 && <p className="hint">None in port.</p>}
        <ul>
          {bases.map(base => {
            const laidUp = base.ships.filter(ship => ship.laidUp).length
            return (
              <li key={base.id}>
                <button type="button" aria-pressed={base.id === selectedBaseId && selectedId === undefined} onClick={() => onBase(base.id)}>
                  <span className="forces-name">{base.name}</span>
                  <TypeCounts ships={base.ships} />
                  {laidUp > 0 && <span className="forces-note">{laidUp} laid up</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </details>
      {expected.length > 0 && (
        <details>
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
    </nav>
  )
}
