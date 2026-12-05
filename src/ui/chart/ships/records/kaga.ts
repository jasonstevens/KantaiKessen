import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Kaga as rebuilt in 1933-35, from the written record: no plan of her good enough to trace was found
 * (`carrierFromRecord.ts`). A flight deck the whole length of her, 248.5 by 30.5 metres, her small island to
 * starboard well forward, one funnel turned down to starboard abaft it, three lifts, eight twin 5-inch mounts
 * and ten 8-inch guns in casemates aft.
 */
export const kaga = carrierFromRecord({
  name: 'Kaga',
  lengthFt: 812.5,
  beam: 6.56,
  deck: { from: 0, to: 100, half: 6.15, aft: 5, fore: 3.8 },
  sideZ: 44,
  deckZ: 70,
  island: { from: 65.5, to: 70.5, side: 'starboard' },
  funnels: [[52, 60]],
  lifts: [{ x: 21, length: 4.3, width: 6.4 }, { x: 46, length: 4.4, width: 6.5 }, { x: 73, length: 4.7, width: 6.5 }],
  mounts: [33, 43, 58, 76],
  casemates: [9, 12, 15, 18, 21],
})
