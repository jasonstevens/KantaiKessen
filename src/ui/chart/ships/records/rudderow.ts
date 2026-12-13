import type { OffPlan, Part, ShipRecord } from '../record.ts'
import { buckley } from './buckley.ts'

/**
 * The Rudderow class of destroyer escort, and the John C. Butler class drawn from the same record: the long hull of
 * the Buckley class (306 feet) armed with 5-inch guns. No plan of either was found in the round of sources looked at,
 * so the record is the Buckley class's (`buckley.ts`, traced from the Bureau of Ships' camouflage design 19D for the
 * DE-51 class) with their differences, each part not as that plan draws it `offPlan`:
 *
 * - two single 5-inch/38 guns in enclosed gun houses, on the forecastle and on the quarterdeck, in place of the
 *   three 3-inch/50 open mounts;
 * - a twin 40 mm mount in a tub on the 01 level forward of the bridge, where the Buckleys' second 3-inch gun stood,
 *   as well as the one at the after end of the deckhouse;
 * - the lower bridge of these classes, a level less than the Buckleys': the flying bridge over the pilot house is
 *   left off.
 *
 * Their places are the Buckleys' gun stations, estimated. The triple torpedo tube mount, the stack, the houses and
 * the 20 mm tubs are as the Buckleys'. The Butlers had geared turbines where the Rudderows and Buckleys had
 * turbo-electric drive, which doesn't show from overhead.
 */
const record = 'the class\'s written record (src/data/classes/rudderow.json and john-c-butler.json: Wikipedia, "Rudderow-class destroyer escort" and "John C. Butler-class destroyer escort", and Conway\'s, as remembered): two single 5-inch/38 gun houses, two twin 40 mm and the lower bridge in place of the Buckleys\' three 3-inch guns and taller bridge; placed at the Buckleys\' gun stations, estimated'

/** The Buckleys' 3-inch guns, the after gun's platform, the first gun's splinter shield and the flying bridge. */
function isBuckleyOnly(p: Part): boolean {
  if (p.kind === 'gun') return true
  if (p.kind === 'block' && (p.id === 'gun3Platform' || p.poly !== undefined)) return true
  return p.kind === 'block' && p.colour === 'upperLight' && p.z0 === 32
}

/** A single 5-inch/38 gun house, trained as drawn: its outline half and its barrel. */
function fiveInch(x: number, dir: 0 | 180, z0: number, offPlan: OffPlan): Part {
  const s = dir === 0 ? 1 : -1
  return {
    kind: 'turret',
    offPlan,
    dir,
    half: dir === 0 ? [[x - 1.6, 0], [x - 1.6, 1.2], [x - 0.9, 1.4], [x + 0.8, 1.2], [x + 1.5, 0.7]] : [[x - 1.5, 0.7], [x - 0.8, 1.2], [x + 0.9, 1.4], [x + 1.6, 1.2], [x + 1.6, 0]],
    barbette: [x, 0.9],
    barrels: [0],
    muzzle: x + s * 5.3,
    z0,
    barbetteZ: z0 + 2,
    z: z0 + 8,
    barrelZ: z0 + 4,
    barrelWidth: 0.22,
  }
}

const added: OffPlan = { plan: 'differs', source: record, drawn: 'a 3-inch/50 open mount', what: '5-inch gun house' }
const forty: OffPlan = { plan: 'differs', source: record, drawn: 'the second 3-inch/50 open mount', what: 'twin 40 mm mount' }

export const rudderow: ShipRecord = {
  ...buckley,
  name: 'Rudderow class',
  asOf: 'as completed in 1944',
  parts: [
    ...buckley.parts.filter((p) => !isBuckleyOnly(p)),
    fiveInch(87, 0, 16, added),
    fiveInch(18.2, 180, 10.5, added),
    { kind: 'tub', offPlan: forty, x: 80.3, y: 0, r: 1.6, z0: 18.5, z: 22 },
    { kind: 'mount', offPlan: forty, rect: [79.7, 81, -0.8, 0.8], dir: 0, barrels: [[81, -0.3], [81, 0.3]], length: 1.8, z: 23 },
  ],
}
