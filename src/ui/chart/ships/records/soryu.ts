import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Soryu, from the written record: the manuals give no plan of her (`carrierFromRecord.ts`). A flight deck of
 * 217 by 26 metres, wider than her cruiser-like hull, her island to starboard forward, two funnels turned down
 * to starboard amidships, three lifts and six twin 5-inch mounts.
 */
export const soryu = carrierFromRecord({
  name: 'Soryu',
  lengthFt: 746.5,
  beam: 4.68,
  deck: { from: 0.5, to: 95.8, half: 5.71, aft: 4.4, fore: 3.4 },
  sideZ: 26,
  deckZ: 42,
  island: { from: 67.5, to: 73, side: 'starboard' },
  funnels: [[50, 53.2], [54, 57.2]],
  lifts: [{ x: 22, length: 5.2, width: 4.4 }, { x: 48, length: 5.3, width: 5 }, { x: 74, length: 5.1, width: 7 }],
  mounts: [20, 28, 79],
  casemates: [],
})
