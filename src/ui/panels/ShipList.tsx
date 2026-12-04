import { formatTime } from '../../sim/core/clock.ts'
import type { ShipView } from '../../sim/view.ts'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'

/** Ships listed under their types, the heaviest first, each with its class and whether it can sail. */
export function ShipList({ ships }: { ships: readonly ShipView[] }) {
  return (
    <>
      {SHIP_TYPE_ORDER.map(type => {
        const ofType = ships.filter(ship => ship.type === type).sort((a, b) => a.name.localeCompare(b.name))
        if (ofType.length === 0) return null
        return (
          <section key={type} className="ship-group">
            <h3>{ofType.length === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many}</h3>
            <ul>
              {ofType.map(ship => (
                <li key={ship.id}>
                  <span className="ship-name">{`${SHIP_PREFIXES[ship.navy]} ${ship.name}`.trim()}</span>
                  <span className="ship-class">{ship.className} class</span>
                  {ship.laidUp && <span className="ship-laid-up">{ship.laidUp.why}; fit for sea {formatTime(ship.laidUp.until).split(',')[0]}</span>}
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </>
  )
}
