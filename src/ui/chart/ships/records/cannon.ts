import type { ShipRecord } from '../record.ts'
import { DIESEL, dieselBoat, dieselEscort, eightTwenties } from './dieselEscort.ts'
import { box, ESCORT_FT, escortHull, round } from './escortParts.ts'

/**
 * The Cannon class destroyer escorts, from USS Earl K. Olsen's Booklet of General Plans of 1954 (public domain, from
 * the Internet Archive's copy; `art/plans/README.md`): her main deck, and laid over it by the frames her superstructure
 * deck, navigating bridge and the top of her steering station; and her outboard profile for every height. Everything on
 * her is read off the sheets over a grid of hundredths of her length and laid back over them.
 *
 * The booklet shows her after 1945: the pair of twin 40 mm that took the torpedo tubes' place is left out and the tubes
 * put back (`offPlan`), and her twin 20 mm, at the places the single ones had, are drawn single. Left out: rails,
 * ladders, small vents and the sheer of the deck, which is drawn in two levels.
 */
const { MAIN, HOUSE } = DIESEL
const refit = 'the class\'s fit of 1943-44 (src/data/classes/cannon.json) had one twin 40 mm, aft, and the triple torpedo tubes here'

export const cannon: ShipRecord = {
  name: 'Cannon class',
  asOf: 'as completed in 1943-44',
  planLengthFt: ESCORT_FT,
  hull: escortHull,
  hullZ: 6,
  parts: [
    ...dieselEscort({
      gun3: 19.6, throwers: [14.3, 17.7, 21, 24.4], house: 25.7, forty: 29.05, director: 34.5,
      bridgeHouse: [65.25, 71.9, 74.4], bridge: [64, 72.4, 76.1], pilotHouse: [65.1, 70.4, 72.7], top: [65.65, 66.85, 68.55, 71.8, 73.3],
      mast: 64.05, gun2: 79.15, blast: 83.2, gun1: 86.75, forward20: 74.8, capstan: 91.1,
    }),
    ...eightTwenties(74.8),
    box([24.9, 25.6, -2, 2], MAIN + 5, HOUSE + 2, 'deck'), box([25.9, 27.1, -3.3, -2.6], MAIN, HOUSE), box([25.9, 27.5, 2.6, 3.3], MAIN, HOUSE), box([34.4, 35.4, -4, -2.6], MAIN, HOUSE),
    // The deck beside the stack, wider forward of it, and the stack on its casing: low, wide and flat-sided.
    { kind: 'block', poly: [[46.4, -4.2], [49.8, -4.2], [49.8, -2.35], [55.1, -2.35], [55.1, -3.7], [62, -3.7], [62, -2.6], [65.3, -2.6], [65.3, 2.6], [57, 2.6], [57, 2.55], [49.8, 2.55], [49.8, 4.2], [46.4, 4.2]], z0: MAIN, z: HOUSE, colour: 'upper', receives: true },
    box([51.05, 52.1, -1, 1], HOUSE, HOUSE + 3), box([52.6, 55.95, -1.32, 1.32], HOUSE, HOUSE + 3.4),
    { kind: 'funnel', oval: [52.95, 55.8, -1.2, 1.2], z: 37.5, blackTop: true },
    ...[60.25, 61.4, 62.55].map((x) => round(x, -0.7, HOUSE, 0.4, 5)),
    box([55.2, 57.2, -3.65, -2.95], HOUSE, HOUSE + 3), box([58, 59, -3.65, -2.9], HOUSE, HOUSE + 3), box([59.1, 60.1, -3.65, -2.9], HOUSE, HOUSE + 3), box([54.1, 55.1, 2.6, 3.1], HOUSE, HOUSE + 3),
    { kind: 'block', poly: [[56.8, -0.2], [57.5, -0.75], [58.1, -0.05], [57.4, 0.5]], z0: HOUSE, z: HOUSE + 3, colour: 'upper' }, box([57.7, 58.8, 0.1, 0.4], HOUSE + 3, HOUSE + 4, 'steel'),
    ...dieselBoat(59, 57, 64.4),
  ],
  leftOut: [
    { what: 'the pair of twin 40 mm', at: [36.6, 42.2, -5.8, -2.6], source: refit },
    { what: 'the pair of twin 40 mm', at: [36.6, 42.2, 2.6, 5.8], source: refit },
    { what: 'their two directors and ready lockers', at: [41.6, 46.3, -2.6, 2.6], source: refit },
  ],
}
