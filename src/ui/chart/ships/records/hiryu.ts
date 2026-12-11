import type { Point } from '../record.ts'
import { carrierFromRecord } from './carrierFromRecord.ts'
import { unryu } from './unryu.ts'

/**
 * Hiryu, from the written record: no plan of her was found, and no photograph from above is surely hers
 * (`carrierFromRecord.ts`). The B-17 prints of 4 June 1942 that NHHC calls Hiryu (USAF 75712AC, 14979AC, 3725AC,
 * one ship) are more likely her than Akagi but not surely: her port side is under spray in all three, and their
 * printed scales make her deck 232 metres, between Hiryu's 217 and Akagi's 249. So nothing is traced from them.
 *
 * Soryu's design enlarged: a flight deck of 217 by 27 metres, her island to port where Soryu's is to starboard, two
 * funnels turned down to starboard, three lifts and six twin 5-inch mounts. Checked against her speed-trials
 * photograph of 28 April 1939, a square-on port broadside (NHHC NH 73063, Wikimedia Commons, public domain), read at
 * her length: her island stands at 45 to 50 per cent of her length from the stern, just aft of amidships, not 50 to
 * 56 as first put; her flight deck 37 feet above the water, her hull's side below the open hangar galleries about
 * 22, the island's bridge 72 feet and its mast 87. Her funnels' smoke rises over the far side from about 42 per cent
 * of her length, so they are put there, just aft of the island, by that smoke, not seen. Her hull is the Unryu class's as traced (`unryu.ts`), built on Hiryu's lines to the same
 * 746 feet, its breadths scaled to her beam.
 */
const TRIALS = 'her speed-trials photograph of 28 April 1939, port broadside (NHHC NH 73063, Wikimedia Commons, public domain), read at her length'

const BEAM = 4.9

export const hiryu = carrierFromRecord({
  name: 'Hiryu',
  lengthFt: 746,
  beam: BEAM,
  deck: { from: 0.5, to: 95.8, half: 5.9, aft: 4.5, fore: 3.5 },
  sideZ: 22,
  deckZ: 37,
  island: { from: 45.1, to: 50.2, side: 'port' },
  funnels: [[39, 42], [42.8, 45.8]],
  lifts: [{ x: 22, length: 5.2, width: 5.7 }, { x: 47, length: 5.3, width: 5.3 }, { x: 74, length: 5.7, width: 7 }],
  mounts: [20, 28, 79],
  casemates: [],
  // The trials photograph: the island's lower block 14 feet above the flight deck, its bridge 35, its mast 50.
  broadside: { source: `${TRIALS}: the island from 45.1 to 50.2, 14, 35 and 50 feet above the flight deck; its breadth across her from the written record`, islandZ: [14, 35, 50] },
  funnelSource: `${TRIALS}: the funnels on her far side, placed by their smoke rising over it`,
  hull: {
    points: unryu.hull.map(([x, half]): Point => [x, (half * BEAM) / 4.84]),
    source: "the Unryu class's traced hull (built on Hiryu's lines, 746 feet overall), its breadths scaled to her beam",
  },
})
