import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Hiryu, from the written record: the manuals give no plan of her (`carrierFromRecord.ts`). Soryu's design
 * enlarged: a flight deck of 217 by 27 metres, her island to port amidships where Soryu's is to starboard
 * forward, two funnels turned down to starboard, three lifts and six twin 5-inch mounts.
 */
export const hiryu = carrierFromRecord({
  name: 'Hiryu',
  lengthFt: 746,
  beam: 4.9,
  deck: { from: 0.5, to: 95.8, half: 5.9, aft: 4.5, fore: 3.5 },
  sideZ: 26,
  deckZ: 42,
  island: { from: 50, to: 56, side: 'port' },
  funnels: [[49.5, 52.7], [53.5, 56.7]],
  lifts: [{ x: 22, length: 5.2, width: 5.7 }, { x: 47, length: 5.3, width: 5.3 }, { x: 74, length: 5.7, width: 7 }],
  mounts: [20, 28, 79],
  casemates: [],
})
