import type { Experience } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import type { Position } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { operationsFor } from './effort.ts'
import { available, chance, comeBack, lose, squadronOf } from './squadrons.ts'
import type { Flight, Squadron } from './types.ts'

/**
 * Aircraft lost to something other than the enemy, and the crews that come back from lost aircraft
 * (`doc/simulation/air.md`, "Losses in operations"). The rates are data, by navy and date (`src/data/airOperations/`).
 */

/**
 * How many times a trained crew's losses others have. Japan's Navy lost 5.7 per cent of its first-line types a month in
 * operations in the year from April 1942, and 14 and 18 in the two after, as its new crews came half trained: 2.5 times. A veteran's is judgement.
 */
const CREW_FACTOR: Record<Experience, number> = { green: 2.5, trained: 1, veteran: 0.7 }
/** A carrier's aircraft are lost so many times as often as a field's (judgement: a deck is harder to land on, and nobody else's is near). */
const CARRIER_FACTOR = 2
/** Coming down in the dark on a field, or anywhere in bad weather, so many times as often (judgement: no source found tells them apart). A carrier's deck in the dark has its own (`flights.ts`). */
const NIGHT_FACTOR = 2
const FOUL_FACTOR = 2
const FOUL_NMI = 3
/** Half of a sortie's risk is in leaving and landing, and half goes by its length against one of so many hours, up to three times that (judgement). */
const ORDINARY_HOURS = 4
const LONGEST = 3
const MONTH_DAYS = 30

/** Takes the aircraft a flight coming down has lost on its way to something other than the enemy, and says how many. */
export function lostInOperations(state: SimState, world: World, flight: Flight, at: Position): number {
  const { lostASortie, crewsBack } = operationsFor(state, world, flight.side)
  const weather = weatherAt(state.seed, state.time, at)
  const hours = flight.departed ? (state.time - flight.departed.time) / 3600 : ORDINARY_HOURS
  const carrier = 'shipId' in flight.home
  const factor = (0.5 + 0.5 * Math.min(LONGEST, hours / ORDINARY_HOURS)) * (carrier ? CARRIER_FACTOR : 1)
    * (!carrier && lightAt(state.time, at).level === 'night' ? NIGHT_FACTOR : 1)
    * (weather.rain || weather.fog || weather.visibilityNmi < FOUL_NMI ? FOUL_FACTOR : 1)
  let lost = 0
  flight.parts.forEach((part, index) => {
    const squadron = squadronOf(state, part.squadronId)
    if (!squadron || part.count <= 0) return
    const rate = world.data.aircraft[squadron.aircraft]?.role === 'fighter' ? lostASortie.fighter : lostASortie.bomber
    const before = squadron.downed
    const gone = lose(state, flight, [index], chance(state, part.count * Math.min(0.5, rate * factor * CREW_FACTOR[squadron.experience])))
    if (gone === 0) return
    // These crews' chances are not those of men shot down.
    squadron.downed = before
    comeBack(squadron, chance(state, gone * crewsBack.operations))
    lost += gone
  })
  return lost
}

/** Once a day: the crews of aircraft shot down since yesterday who come back, and the aircraft a squadron loses apart from its sorties. */
export function dayOfWear(state: SimState, world: World, squadron: Squadron): void {
  const { crewsBack, lostAMonth } = operationsFor(state, world, squadron.side)
  if (squadron.downed) {
    comeBack(squadron, chance(state, squadron.downed * ('shipId' in squadron.home ? crewsBack.carrier : world.data.aircraft[squadron.aircraft]?.role === 'fighter' ? crewsBack.fighter : crewsBack.bomber)))
    delete squadron.downed
  }
  if (squadron.strength <= 0) return
  const gone = Math.min(available(state, squadron), chance(state, (squadron.strength * lostAMonth * CREW_FACTOR[squadron.experience]) / MONTH_DAYS))
  if (gone <= 0) return
  squadron.strength -= gone
  comeBack(squadron, chance(state, gone * crewsBack.operations))
}
