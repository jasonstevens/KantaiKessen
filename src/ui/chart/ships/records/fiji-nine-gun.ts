import type { Part, ShipRecord } from '../record.ts'
import { fiji } from './fiji.ts'

/**
 * The Fiji-class ships that served in the theatre with nine guns (Ceylon, Uganda, Newfoundland, and Bermuda after
 * her refit of early 1945): the class's record of its twelve-gun fit (`fiji.ts`, a first tracing of ONI 201's sheet
 * as printed for FM 30-50) with X turret and the rangefinder on its roof taken off, a quadruple pom-pom in its place,
 * and the catapult between the funnels gone, each change from her written record. No plan of a nine-gun ship of the
 * class under a free licence was found (`art/plans/README.md`, its row).
 *
 * Not drawn, no source found placing them: the twin and single Oerlikons the class's data gives, Newfoundland's two
 * quadruple Bofors and Uganda's and Bermuda's further pom-poms (the class's notes), and the radar aerials.
 */

const NINE_GUNS = 'Wikipedia, "Fiji-class cruiser": "The Ceylon group were completed without \'X\' 6-inch turret", and Bermuda\'s was removed in 1944-45; Navypedia, "Fiji light cruisers": Ceylon, Uganda and Newfoundland completed with three triple turrets, Bermuda\'s X landed 3/1945'
const IN_X = 'Wikipedia, "Fiji-class cruiser": "a quadruple QF 2 pdr pom-pom mounting Mark VII generally being carried in \'X\' position"; Navypedia, "Fiji light cruisers": the 2nd group completed with three quadruple pom-poms, a third to the twelve-gun ships\' two; placed on X turret\'s barbette, its size as a quadruple mount, trained aft'
const NO_CATAPULT = 'Navypedia, "Fiji light cruisers": Ceylon completed without a catapult, and Newfoundland\'s (11/1943), Bermuda\'s (5/1944) and Uganda\'s (12/1944) removed before they came east; "catapult was removed (hangars have been left, but were used for other purposes)"'

/** X turret, and the rangefinder across its roof. */
function isXTurret(p: Part): boolean {
  return (p.kind === 'turret' && p.barbette[0] === 22.2) || (p.kind === 'block' && p.rect?.[0] === 21.3)
}

/** The fixed catapult across her between the funnels, and the round fittings at its after side. */
function isCatapult(p: Part): boolean {
  return p.kind === 'block' && (p.rect?.[0] === 51.0 || p.circle?.[0] === 50.5)
}

export const fijiNineGun: ShipRecord = {
  ...fiji,
  name: 'Fiji class (nine guns)',
  asOf: 'Ceylon, Uganda, Newfoundland and Bermuda as they served in the theatre, 1944-45',
  parts: [
    ...fiji.parts.filter((p) => !isXTurret(p) && !isCatapult(p)),
    // The quadruple pom-pom on X turret's barbette, in its round tub, trained aft.
    { kind: 'tub', offPlan: { plan: 'added', source: IN_X, what: 'pom-pom\'s tub' }, x: 22.2, y: 0, r: 1.4, z0: 24, z: 27 },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source: IN_X, what: 'quadruple pom-pom' },
      rect: [21.7, 22.8, -0.75, 0.75],
      dir: 180,
      barrels: [[21.7, -0.45], [21.7, -0.15], [21.7, 0.15], [21.7, 0.45]],
      length: 0.5,
      z: 29,
    },
  ],
  leftOut: [
    ...(fiji.leftOut ?? []),
    { what: 'X turret, and the rangefinder on its roof', at: [19.5, 24.4, -2.6, 2.6], source: NINE_GUNS },
    { what: 'the fixed catapult across her between the funnels, and the round fittings at its after side', at: [49.75, 51.8, -4.5, 4.2], source: NO_CATAPULT },
  ],
}
