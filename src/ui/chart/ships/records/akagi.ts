import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Akagi as rebuilt in 1935-38, from the written record: no plan of her was found (`carrierFromRecord.ts`). A
 * flight deck of 249 by 30.5 metres on a hull of 261, her small island to port amidships, one large funnel
 * turned down to starboard opposite it, three lifts, six twin 4.7-inch mounts and six 8-inch guns in casemates aft.
 */
export const akagi = carrierFromRecord({
  name: 'Akagi',
  lengthFt: 855,
  beam: 6,
  deck: { from: 0, to: 95.6, half: 5.85, aft: 4.6, fore: 3.6 },
  sideZ: 44,
  deckZ: 71,
  island: { from: 51.5, to: 57, side: 'port' },
  funnels: [[49.5, 56.5]],
  lifts: [{ x: 22, length: 3.2, width: 4.9 }, { x: 47, length: 5, width: 4.5 }, { x: 71, length: 6.1, width: 4.5 }],
  mounts: [36, 60, 67],
  casemates: [12, 15, 18],
})
