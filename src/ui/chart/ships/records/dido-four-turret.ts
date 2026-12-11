import type { Part, ShipRecord } from '../record.ts'
import { dido } from './dido.ts'

/**
 * Phoebe and Euryalus as they served in the theatre, 1944-45, with four turrets: the class's record of its five-turret
 * fit (`dido.ts`, a first tracing of ONI 201's "Dido Class" sheet as printed for FM 30-50) with Q turret taken off
 * and a quadruple pom-pom in its place, from their written record. No plan of a four-turret ship of the class
 * under a free licence was found (`art/plans/README.md`, its row).
 *
 * Not drawn, no source found placing them: the twin and single Oerlikons the class's data gives, Phoebe's
 * American quadruple Bofors (the class's notes), and the radar aerials.
 */

const NO_Q = 'Navypedia, "Dido light cruisers": Phoebe completed with four twin 5.25-inch, a single 4-inch in Q\'s place, landed 4/1942; Euryalus\'s Q turret landed in her refit of 7/1944'
const IN_Q = 'Navypedia, "Dido light cruisers": Euryalus\'s refit of 7/1944, "- 1 x 2 - 133/50 (\\"Q\\") ... + 1 x 4 - 40/39 2pdr"; placed on Q turret\'s barbette, its size as the record\'s quadruple pom-poms, trained ahead'

/** Q turret, on the deckhouse superfiring over B. */
function isQTurret(p: Part): boolean {
  return p.kind === 'turret' && p.barbette[0] === 73.2
}

export const didoFourTurret: ShipRecord = {
  ...dido,
  name: 'Dido class (four turrets)',
  asOf: 'Phoebe and Euryalus as they served in the theatre, 1944-45',
  parts: [
    ...dido.parts.filter((p) => !isQTurret(p)),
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
