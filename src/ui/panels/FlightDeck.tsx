import { DECK_STATES, type DeckState, type DeckView } from '../../sim/view.ts'
import { ROLE_SHAPES, RoleSymbol } from '../symbols/RoleSymbol.tsx'
import { DECK_STATE_LABELS, ROLE_COLOURS, ROLE_LABELS, shortAircraft } from './airLabels.ts'

interface FlightDeckProps {
  deck: DeckView
}

interface Zone {
  states: DeckState[]
  x: number
  y: number
  width: number
  height: number
}

/** Where on the drawing each state's aircraft stand: the bow is to the right. One per line, in the order of the cycle. */
const ZONES: Zone[] = [
  { states: ['hangar', 'arming'], x: 40, y: 78, width: 240, height: 34 },
  { states: ['lift'], x: 150, y: 44, width: 22, height: 22 },
  { states: ['spotted', 'ready'], x: 12, y: 36, width: 132, height: 30 },
  { states: ['launching'], x: 250, y: 44, width: 24, height: 14 },
  { states: ['airborne'], x: 190, y: 10, width: 126, height: 20 },
  { states: ['circling'], x: 4, y: 10, width: 100, height: 20 },
  { states: ['recovered'], x: 178, y: 36, width: 66, height: 30 },
]

/** The most aircraft drawn in one zone; the count beside it is always the true one. */
const DRAWN = 60

/** A carrier's flight deck and hangar, with every aircraft where it is in the cycle. To look at, not to order from. */
export function FlightDeck({ deck }: FlightDeckProps) {
  const total = (state: DeckState): number => deck.states[state].reduce((sum, each) => sum + each.count, 0)
  return (
    <section className="flight-deck" aria-label="Flight deck">
      <h3>Flight deck</h3>
      {deck.cannot && <p className="warning">{deck.cannot}</p>}
      <svg viewBox="0 0 320 118" role="img" aria-label="The flight deck and hangar from above, bow to the right">
        <text x="4" y="7" className="deck-note">Landing circle</text>
        <text x="316" y="7" textAnchor="end" className="deck-note">In the air</text>
        <path d="M8 34 H296 L312 51 L296 68 H8 Z" className="deck-plan" />
        <rect x="36" y="74" width="248" height="42" rx="3" className="deck-hangar" />
        <text x="32" y="97" textAnchor="end" className="deck-note">Hangar</text>
        {Array.from({ length: deck.lifts }, (_, index) => <rect key={index} x={60 + ((index + 0.5) * 200) / deck.lifts - 11} y={40} width={22} height={22} className="deck-lift" />)}
        {ZONES.map(zone => {
          const aircraft = zone.states.flatMap(state => deck.states[state].flatMap(each => Array.from({ length: each.count }, () => ({ role: each.role, armed: state === 'arming' || state === 'ready' || state === 'spotted' }))))
          const shown = aircraft.slice(0, DRAWN)
          const columns = Math.max(1, Math.ceil(Math.sqrt((shown.length * zone.width) / zone.height)))
          const rows = Math.max(1, Math.ceil(shown.length / columns))
          const size = Math.min(1, zone.width / columns / 12, zone.height / rows / 10)
          return shown.map((each, index) => (
            <path
              key={`${zone.states[0]}${index}`}
              d={ROLE_SHAPES[each.role]}
              transform={`translate(${zone.x + ((index % columns) + 0.5) * (zone.width / columns)} ${zone.y + (Math.floor(index / columns) + 0.5) * (zone.height / rows)}) scale(${size})`}
              fill={ROLE_COLOURS[each.role]}
              className={each.armed ? 'deck-plane armed' : 'deck-plane'}
            />
          ))
        })}
      </svg>
      <table className="deck-table deck-in-hangar">
        <thead>
          <tr>
            <th scope="col">{DECK_STATE_LABELS.hangar}</th>
            <td className="number">{total('hangar')}</td>
          </tr>
        </thead>
        <tbody>
          {deck.states.hangar.map(each => (
            <tr key={each.aircraft} title={`${each.name} (${ROLE_LABELS[each.role]})`}>
              <th scope="row"><span className="deck-type"><RoleSymbol role={each.role} size={16} />{shortAircraft(each.name)}</span></th>
              <td className="number">{each.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="deck-table deck-cycle">
        <tbody>
          {DECK_STATES.filter(state => state !== 'hangar').map(state => (
            <tr key={state} className={total(state) === 0 ? 'none' : undefined}>
              <th scope="row">{DECK_STATE_LABELS[state]}</th>
              <td className="number">{total(state)}</td>
              <td>{deck.states[state].map(each => <span key={each.aircraft} className="deck-type" title={`${each.name} (${ROLE_LABELS[each.role]})`}><RoleSymbol role={each.role} size={16} />{each.count} {shortAircraft(each.name)}</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">Her deck crew works the aircraft; missions are ordered in her task force's "Air operations".</p>
    </section>
  )
}
