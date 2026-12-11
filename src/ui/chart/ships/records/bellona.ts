import type { Part, ShipRecord } from '../record.ts'
import { dido } from './dido.ts'

/**
 * The Bellona group of the Dido class (Black Prince and Royalist in the theatre, 1944-45): the class's record of its
 * five-turret fit (`dido.ts`, a first tracing of ONI 201's "Dido Class" sheet as printed for FM 30-50) with the
 * group's differences from their written record. No plan of the group under a free licence was found
 * (`art/plans/README.md`, its row); FM 30-50 of 1943 has no sheet of it.
 *
 * What is changed: Q turret is taken off and the third quadruple pom-pom stands in its place (its place estimated:
 * the sources give the third pom-pom but not where it stood); and the bridge, "lowered by one deck", is drawn eight
 * feet lower, the height of a deck estimated from the sheet's own decks. The upright funnels and masts don't show
 * from overhead.
 *
 * Not drawn, no source found placing them: the twin and single Oerlikons and the two single Bofors the class's data
 * gives, and the radar aerials.
 */

const NO_Q = 'Navypedia, "Bellona light cruisers": "number of 133mm mounts moderated to four and third quadruple pom-pom"; Wikipedia, "Dido-class cruiser": the Bellona class armed with four twin 5.25-inch and three quadruple 2-pounders'
const IN_Q = `${NO_Q}; placed on Q turret's barbette, estimated, its size as the record's quadruple pom-poms, trained ahead`
const LOWER = 'Wikipedia, "Dido-class cruiser": "The bridge of the Bellona class was lowered by one deck compared to the previous three groups"; drawn eight feet lower, the height of a deck estimated'
const DECK = 8

/** Q turret, on the deckhouse superfiring over B. */
function isQTurret(p: Part): boolean {
  return p.kind === 'turret' && p.barbette[0] === 73.2
}

/** The bridge's levels from its body up: they stand a deck lower. */
function isBridge(p: Part): boolean {
  return p.kind === 'block' && (p.id === 'bridge1' || (p.z0 ?? 0) >= 57)
}

function lowered(p: Part): Part {
  if (p.kind !== 'block') return p
  const z0 = p.id === 'bridge1' ? p.z0 : (p.z0 ?? 0) - DECK
  return { ...p, z0, z: p.z - DECK, offPlan: { plan: 'differs', source: LOWER, drawn: `${DECK} feet higher` } }
}

export const bellona: ShipRecord = {
  ...dido,
  name: 'Bellona class',
  asOf: 'Black Prince and Royalist as they served in the theatre, 1944-45',
  parts: [
    ...dido.parts.filter((p) => !isQTurret(p) && !isBridge(p)),
    ...dido.parts.filter(isBridge).map(lowered),
    { kind: 'tub', offPlan: { plan: 'added', source: IN_Q, what: 'pom-pom\'s tub' }, x: 73.2, y: 0, r: 1.3, z0: 31, z: 34 },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source: IN_Q, what: 'quadruple pom-pom' },
      rect: [72.65, 73.75, -0.6, 0.6],
      dir: 0,
      barrels: [[73.75, -0.35], [73.75, -0.12], [73.75, 0.12], [73.75, 0.35]],
      length: 0.45,
      z: 36,
    },
  ],
  leftOut: [
    ...(dido.leftOut ?? []),
    { what: 'Q turret, on the deckhouse superfiring over B', at: [71.4, 77.2, -1.7, 1.7], source: NO_Q },
  ],
}
