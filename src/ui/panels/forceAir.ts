import type { Home } from '../../sim/air/types.ts'
import type { AirOrderView, FlightView, SquadronView } from '../../sim/view.ts'

/** Who is flying a task force's aircraft: the staff, the player, or nobody. */
export interface ForceAir {
  /** How many fighters are up, or, in a force without any, how many aircraft: "6 fighters aloft." */
  aloft: string
  /** None is, which is a warning in a force with fighters. */
  bare: boolean
  flownBy: 'nobody' | 'player' | 'staff'
  /** Every ship of the force's with aircraft, each of which has its own orders. */
  homes: Home[]
}

const keyOf = (home: Home): string => ('shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`)

/**
 * What a task force's card says of its aircraft. The staff flies them only where it has every ship's: one left out has
 * nobody flying hers. The player does where a patrol is ordered or a flight of the player's own is out; otherwise
 * nobody does, and the ships have no fighters over them however many are aboard. Undefined for a force with none.
 */
export function forceAir(squadrons: readonly SquadronView[], flights: readonly FlightView[], orders: readonly AirOrderView[]): ForceAir | undefined {
  const homes = [...new Map(squadrons.map(squadron => [keyOf(squadron.home), squadron.home])).values()]
  if (homes.length === 0) return undefined
  const keys = new Set(homes.map(keyOf))
  const its = orders.filter(order => keys.has(keyOf(order.home)))
  const fighters = squadrons.filter(squadron => squadron.role === 'fighter')
  const counted = fighters.length > 0 ? fighters : squadrons
  const up = counted.reduce((sum, squadron) => sum + squadron.aloft, 0)
  const word = fighters.length > 0 ? 'fighter' : 'aircraft'
  const words = up === 1 || word === 'aircraft' ? word : `${word}s`
  const staff = homes.every(home => its.find(order => keyOf(order.home) === keyOf(home))?.staff)
  const player = its.some(order => !order.staff && order.cap > 0) || flights.some(flight => !flight.staff && keys.has(keyOf(flight.home)))
  return {
    aloft: up === 0 ? `No ${word === 'fighter' ? 'fighters' : 'aircraft'} aloft.` : `${up} ${words} aloft.`,
    bare: up === 0 && fighters.length > 0,
    flownBy: staff ? 'staff' : player ? 'player' : 'nobody',
    homes,
  }
}
