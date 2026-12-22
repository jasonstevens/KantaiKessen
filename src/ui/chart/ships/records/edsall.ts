import type { OffPlan, ShipRecord } from '../record.ts'
import { curve } from './curve.ts'
import { DIESEL, dieselBoat, dieselEscort, eightTwenties } from './dieselEscort.ts'
import { box, ESCORT_FT, escortHull, offPlan, round } from './escortParts.ts'
import { fittings } from './fittings.ts'

/**
 * The Edsall class destroyer escorts, from USS Stewart's Booklet of General Plans (Brown Shipbuilding, Houston, the
 * sheets of 1945; public domain, from the Internet Archive's copy; `art/plans/README.md`): her main deck, and laid over
 * it by the frames her superstructure deck, navigating bridge and the top of her steering station; and her outboard
 * profile for every height. Everything on her is read off the sheets over a grid of hundredths of her length and laid
 * back over them.
 *
 * The sheets show her as refitted against aircraft in 1945: the pair of twin 40 mm that took the torpedo tubes' place is
 * left out and the tubes put back, with the eight 20 mm where the Cannon class, built to the sister design, had them
 * (`offPlan`). Left out: rails, ladders, small vents and the sheer of the deck, which is drawn in two levels.
 */
const { MAIN, HOUSE, BRIDGE } = DIESEL
const { winch } = fittings(ESCORT_FT)
const refit = 'the class\'s fit of 1943-44 (src/data/classes/edsall.json) had one twin 40 mm, aft, and the triple torpedo tubes here'
const added: OffPlan = {
  plan: 'added', what: '20 mm guns',
  source: 'USS Earl K. Olsen\'s Booklet of General Plans of 1954 (art/plans/README.md, Cannon class), the sister design: the eight 20 mm (src/data/classes/edsall.json) at the places it draws them',
}

export const edsall: ShipRecord = {
  name: 'Edsall class',
  asOf: 'as completed in 1943-44',
  planLengthFt: ESCORT_FT,
  hull: escortHull,
  hullZ: 6,
  parts: [
    { kind: 'block', poly: [[3.8, 4], [4.6, 4.75], [5.4, 5.05], [6.2, 5.1], [7.8, 4.85], [7.8, 4.6]], z0: 4.4, z: 5.8, colour: 'steel', receives: true, mirror: true },
    ...dieselEscort({
      gun3: 19, throwers: [13.8, 17.3, 20.6, 23.9], house: 25.1, forty: 28.6, director: 33.8,
      bridgeHouse: [64.7, 71.6, 73.9], bridge: [63.3, 71.3, 73.75], pilotHouse: [64.5, 69.7, 72.4], top: [65, 65.05, 68, 71.1, 72.7],
      mast: 63.5, gun2: 78.6, blast: 82.7, gun1: 86.75, forward20: 74.3, capstan: 91.2,
    }),
    ...offPlan(added, eightTwenties(74.3)),
    box([33.8, 35.2, -3.8, -2.6], MAIN + 4, HOUSE + 1),
    // The deck beside the stack, and the stack on its casing: egg-shaped, its broad end aft.
    { kind: 'block', poly: [[45.9, -3.6], [50.3, -3.6], [50.3, -2.2], [54.6, -2.2], [54.6, -3.75], [60, -3.75], [60, -2.6], [64.8, -2.6], [64.8, 2.6], [60.5, 2.6], [60.5, 3.9], [56, 3.9], [56, 3], [50.3, 3], [50.3, 3.8], [45.9, 3.8]], z0: MAIN, z: HOUSE, colour: 'upper', receives: true },
    ...winch(49.85, 0, HOUSE, 2.2, 9.6), box([50.45, 51.45, -0.95, 0.95], HOUSE, HOUSE + 3),
    { kind: 'block', half: curve([[51.95, 0], [52.05, 0.75], [52.6, 1.28], [53.5, 1.4], [54.4, 1.15], [55.1, 0.75], [55.4, 0.35], [55.45, 0]], 4), z0: HOUSE, z: HOUSE + 3.4, colour: 'upper' },
    { kind: 'funnel', oval: [52.15, 55.25, -1.22, 1.22], z: 38, blackTop: true },
    ...[57.6, 59].map((x) => box([x - 0.5, x + 0.5, -3.55, -2.8], HOUSE, HOUSE + 3)), round(59.4, -0.7, HOUSE, 0.4, 5),
    box([56, 57.2, -0.55, 0.55], HOUSE, HOUSE + 3), box([56.45, 56.75, -1.2, 1.7], HOUSE + 3, HOUSE + 4, 'steel'),
    ...[50.9, 52.3, 53.8].map((x) => box([x - 0.6, x + 0.6, 2.4, 2.85], HOUSE, HOUSE + 2.2)), box([60.3, 61.6, 2, 2.45], HOUSE, HOUSE + 2),
    ...dieselBoat(58.4, 56.3, 63.8),
    // The 24-inch searchlights on their sponsons at the bridge's sides.
    { kind: 'tub', x: 69.1, y: 3.95, r: 1.02, z0: BRIDGE - 0.8, z: BRIDGE + 3, mirror: true }, { kind: 'searchlight', x: 69.1, y: 3.95, r: 0.42, z: BRIDGE + 6 }, { kind: 'searchlight', x: 69.1, y: -3.95, r: 0.42, z: BRIDGE + 6 },
  ],
  leftOut: [
    { what: 'the pair of twin 40 mm', at: [36.8, 42.5, -5, -2.6], source: refit },
    { what: 'the pair of twin 40 mm', at: [36.8, 42.5, 2.6, 5], source: refit },
    { what: 'their two directors', at: [42.6, 45.2, -2.7, 2.9], source: refit },
  ],
}
