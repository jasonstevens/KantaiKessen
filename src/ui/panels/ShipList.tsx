import { formatTime } from '../../sim/core/clock.ts'
import type { ShipView } from '../../sim/view.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'

interface ShipListProps {
  ships: readonly ShipView[]
  /** With these, each ship that can sail has a tick box, for choosing ships to form up or detach. */
  chosen?: ReadonlySet<string>
  onChoose?: (shipId: string, chosen: boolean) => void
}

export function shipTitle(ship: ShipView): string {
  return `${SHIP_PREFIXES[ship.navy]} ${ship.name}`.trim()
}

/** A ship's fuel as a share of what her tanks hold. */
export function fuelPercent(ship: ShipView): number {
  return Math.round((ship.fuelTons / ship.fuelCapacityTons) * 100)
}

/** Ships listed under their types, the heaviest first, each with its class, fuel and whether it can sail. */
export function ShipList({ ships, chosen, onChoose }: ShipListProps) {
  return (
    <>
      {SHIP_TYPE_ORDER.map(type => {
        const ofType = ships.filter(ship => ship.type === type).sort((a, b) => a.name.localeCompare(b.name))
        if (ofType.length === 0) return null
        return (
          <section key={type} className="ship-group">
            <h3>
              <ShipTypeSymbol type={type} />
              {ofType.length === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many}
            </h3>
            <ul>
              {ofType.map(ship => {
                const percent = fuelPercent(ship)
                const title = shipTitle(ship)
                return (
                  <li key={ship.id}>
                    {chosen && onChoose && !ship.laidUp ? (
                      <label className="ship-name">
                        <input type="checkbox" checked={chosen.has(ship.id)} onChange={event => onChoose(ship.id, event.target.checked)} />
                        {title}
                      </label>
                    ) : (
                      <span className="ship-name">{title}</span>
                    )}
                    <span className="ship-class">{ship.className} class</span>
                    <span className={percent <= 25 ? 'ship-fuel low' : 'ship-fuel'} title={`${Math.round(ship.fuelTons).toLocaleString('en-GB')} of ${ship.fuelCapacityTons.toLocaleString('en-GB')} tons of fuel`}>
                      {percent}%
                    </span>
                    {ship.laidUp && <span className="ship-laid-up">{ship.laidUp.why}; fit for sea {formatTime(ship.laidUp.until).split(',')[0]}</span>}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
