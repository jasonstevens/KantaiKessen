import type { AircraftRole } from '../../sim/data/schema.ts'
import { DECK_STATES, type DeckLoad, type DeckState, type DeckView, type ShipView } from '../../sim/view.ts'
import { ShipPicture, pictureHeight, pictureUnit } from '../symbols/ShipPicture.tsx'
import { ROLE_SHAPES, RoleSymbol } from '../symbols/RoleSymbol.tsx'
import { DECK_STATE_LABELS, PHASE_LABELS, ROLE_COLOURS, ROLE_LABELS, shortAircraft } from './airLabels.ts'
import { clockAbout, deckLine } from './airWhen.ts'
import { formatDuration } from '../format.ts'
import { tip, tipIf } from '../help/tip.ts'

interface FlightDeckProps {
  deck: DeckView
  /** The carrier herself, whose picture the aircraft are drawn on. */
  ship: ShipView
  time: number
}

interface Zone {
  states: DeckState[]
  /** Where along her the aircraft stand, as shares of her length from the stern, and how far out across her as a share of her half beam. */
  from: number
  to: number
  across: number
}

/** Where on her deck each state's aircraft stand: spotted aft to go, struck forward as they come down. One per line, in the order of the cycle. */
const ON_DECK: Zone[] = [
  { states: ['spotted', 'ready'], from: 0.05, to: 0.44, across: 0.62 },
  { states: ['lift'], from: 0.46, to: 0.54, across: 0.4 },
  { states: ['recovered'], from: 0.56, to: 0.82, across: 0.62 },
  { states: ['launching'], from: 0.85, to: 0.96, across: 0.35 },
]

/** The most aircraft drawn in one place; the count beside it is always the true one. */
const DRAWN = 60
/** The drawing's width, the sky above her and the hangar below, in pixels. */
const WIDTH = 352
const SKY = 34
const HANGAR = 46
const GAP = 8

interface Plane {
  role: AircraftRole
  armed: boolean
}

const ORDINALS = ['First', 'Second', 'Third', 'Fourth']

/** How grave a fire would be with what she has aboard now, in a word: the model's own number, 0 to 1, beside it. */
function fireRisk(load: number): string {
  if (load >= 0.8) return 'grave'
  if (load >= 0.5) return 'high'
  if (load >= 0.2) return 'some'
  return 'slight'
}

/** What is being got ready on her, a line for each: her deckloads in the order they go, then what is held armed. */
export function loadLines(loads: readonly DeckLoad[], time: number): { key: number; text: string }[] {
  let nth = 0
  return loads.map(load => {
    const count = `${load.aircraft} aircraft`
    const what = load.load === 'land' ? 'a target on land' : 'ships'
    const changing = load.changedAt === undefined ? undefined : `changing its load for ${what}, ${formatDuration(load.changedAt - time)} left`
    if (load.held) return { key: load.flightId, text: `Held: ${count}, ${changing ?? `armed for ${what}`}` }
    return { key: load.flightId, text: `${ORDINALS[nth++] ?? `${nth}th`} deckload: ${count}, ${changing ?? PHASE_LABELS[load.phase]}${load.away === undefined ? '' : `, away by ${clockAbout(load.away, time)}`}` }
  })
}

/** Aircraft laid out in a box, in rows, as large as fit up to full size. */
function Planes({ planes, x, y, width, height, id }: { planes: Plane[]; x: number; y: number; width: number; height: number; id: string }) {
  const shown = planes.slice(0, DRAWN)
  const columns = Math.max(1, Math.ceil(Math.sqrt((shown.length * width) / height)))
  const rows = Math.max(1, Math.ceil(shown.length / columns))
  const size = Math.min(1, width / columns / 12, height / rows / 11)
  return (
    <>
      {shown.map((each, index) => (
        <path
          key={`${id}${index}`}
          d={ROLE_SHAPES[each.role]}
          transform={`translate(${x + ((index % columns) + 0.5) * (width / columns)} ${y + (Math.floor(index / columns) + 0.5) * (height / rows)}) scale(${size})`}
          fill={ROLE_COLOURS[each.role]}
          className={each.armed ? 'deck-plane armed' : 'deck-plane'}
        />
      ))}
    </>
  )
}

/**
 * A carrier's flight deck and hangar, with every aircraft where it is in the cycle, drawn on her own picture from
 * above: those spotted aft, those just down forward, the landing circle astern of her and the air ahead, and her
 * hangar opened out beneath her. To look at, not to order from.
 */
export function FlightDeck({ deck, ship, time }: FlightDeckProps) {
  const total = (state: DeckState): number => deck.states[state].reduce((sum, each) => sum + each.count, 0)
  const planes = (states: DeckState[]): Plane[] => states.flatMap(state => deck.states[state].flatMap(each => Array.from({ length: each.count }, () => ({ role: each.role, armed: state === 'arming' || state === 'ready' || state === 'spotted' }))))
  const unit = pictureUnit(WIDTH)
  const tall = pictureHeight(ship, WIDTH)
  const half = ((ship.beamM / ship.lengthM) * 100 * unit) / 2
  const stern = WIDTH / 2 - 50 * unit
  const middle = SKY + tall / 2
  const below = SKY + tall + GAP
  /** Nothing on her deck: her picture is dimmed, so an empty deck reads as empty. */
  const clear = ON_DECK.every(zone => zone.states.every(state => total(state) === 0))
  return (
    <section className="flight-deck" aria-label="Flight deck">
      <h3>Flight deck</h3>
      {deck.cannot && <p className="warning">{deck.cannot}</p>}
      {deck.next && <p className="hint air-deck-line">{deckLine(deck.next, time)}</p>}
      <div className="deck-drawing" style={{ width: WIDTH, height: below + HANGAR }}>
        <div className={clear ? 'deck-ship clear' : 'deck-ship'} style={{ top: SKY }} {...tipIf(clear ? 'Her deck is clear' : undefined)}><ShipPicture ship={ship} time={time} width={WIDTH} bare /></div>
        <svg viewBox={`0 0 ${WIDTH} ${below + HANGAR}`} width={WIDTH} height={below + HANGAR} role="img" aria-label="The flight deck and hangar from above, bow to the right">
          <text x="6" y="11" className="deck-note">Landing circle</text>
          <text x={WIDTH - 6} y="11" textAnchor="end" className="deck-note">In the air</text>
          <Planes id="circling" planes={planes(['circling'])} x={6} y={14} width={WIDTH * 0.36} height={SKY - 16} />
          <Planes id="airborne" planes={planes(['airborne'])} x={WIDTH * 0.52} y={14} width={WIDTH * 0.48 - 6} height={SKY - 16} />
          {ON_DECK.map(zone => (
            <Planes key={zone.states[0]} id={zone.states[0] ?? ''} planes={planes(zone.states)} x={stern + zone.from * 100 * unit} y={middle - half * zone.across} width={(zone.to - zone.from) * 100 * unit} height={2 * half * zone.across} />
          ))}
          <path className="deck-hangar-lead" d={`M${stern + 14 * unit} ${SKY + tall - 4}V${below}M${stern + 86 * unit} ${SKY + tall - 4}V${below}`} />
          <rect x={stern + 10 * unit} y={below} width={80 * unit} height={HANGAR} rx="3" className="deck-hangar" />
          <text x={stern + 10 * unit + 6} y={below + 10} className="deck-note">Hangar</text>
          <Planes id="hangar" planes={planes(['hangar', 'arming'])} x={stern + 10 * unit + 6} y={below + 13} width={80 * unit - 12} height={HANGAR - 17} />
        </svg>
      </div>
      <table className="deck-table deck-in-hangar">
        <thead>
          <tr>
            <th scope="col">{DECK_STATE_LABELS.hangar}</th>
            <td className="number">{total('hangar')}</td>
          </tr>
        </thead>
        <tbody>
          {deck.states.hangar.map(each => (
            <tr key={each.aircraft} {...tip(`${each.name} (${ROLE_LABELS[each.role]})`)}>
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
              <td>{deck.states[state].map(each => <span key={each.aircraft} className="deck-type" {...tip(`${each.name} (${ROLE_LABELS[each.role]})`)}><RoleSymbol role={each.role} size={16} />{each.count} {shortAircraft(each.name)}</span>)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="deck-loads" aria-label="Strikes being got ready">
        {deck.loads.length === 0 && <li className="none">No strike is being got ready</li>}
        {loadLines(deck.loads, time).map(line => <li key={line.key}>{line.text}</li>)}
      </ul>
      <p className="deck-burns" {...tip('What would feed a fire if she were hit now: aircraft armed and not yet off, the more in a closed hangar and while their weapons are being changed, those just down, and those below')}>
        Fire risk: <b>{fireRisk(deck.readiness.fireLoad)}, {deck.readiness.fireLoad.toFixed(1)}</b> · armed: <b>{deck.readiness.armed}</b> · weapons loose about: <b>{deck.readiness.loose}</b>
      </p>
      <p className="hint">Her deck crew works the aircraft; missions are ordered in her task force's "Air operations".</p>
    </section>
  )
}
