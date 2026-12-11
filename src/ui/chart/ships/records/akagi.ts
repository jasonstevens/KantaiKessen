import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Akagi as rebuilt in 1935-38, from the written record: no plan of her was found (`carrierFromRecord.ts`). A
 * flight deck of 249 by 30.5 metres on a hull of 261, her small island to port amidships, one large funnel
 * turned down to starboard opposite it, three lifts, six twin 4.7-inch mounts and six 8-inch guns in casemates aft.
 *
 * Her heights, and the island's place along her, are from her port broadside at anchor in Sukumo Bay on 27 April
 * 1939, NH 73058 (Commons "Akagi 2.jpg", public domain), read off at about 9.3 pixels a metre, its scale taken
 * from her flight deck's recorded length and graded from 9.53 at the bow to 9.08 at the stern by the deck's height
 * over the water at each end (the photo is taken slightly from ahead): the flight deck 66 feet above the water,
 * the forecastle 28, the island's platforms 9 feet above the deck, its bridge 37, its mast 52; the island from
 * 53.5 to 59 (its tower 55 to 58.5). The funnel is on her far side there, so it stays where the written record has
 * it. NH 73059 (Commons "Japanese.aircraft.carrier.akagi.jpg"), a high oblique of her whole flight deck, was
 * corrected by a perspective fit to the deck's edges, ends and centre line (December 2026) and not used: equally
 * good fits put her island 17 metres apart along her and her port edge 15 to 19 metres off the centre line, and the
 * centre line would not lie straight under any of them, so the photo is no surer than the written record.
 */
export const akagi = carrierFromRecord({
  name: 'Akagi',
  lengthFt: 855,
  beam: 6,
  deck: { from: 0, to: 95.6, half: 5.85, aft: 4.6, fore: 3.6 },
  sideZ: 28,
  deckZ: 66,
  island: { from: 53.5, to: 59, side: 'port' },
  funnels: [[49.5, 56.5]],
  lifts: [{ x: 22, length: 3.2, width: 4.9 }, { x: 47, length: 5, width: 4.5 }, { x: 71, length: 6.1, width: 4.5 }],
  mounts: [36, 60, 67],
  casemates: [12, 15, 18],
  broadside: {
    source: 'her port broadside of 27 April 1939, NH 73058 (Naval History and Heritage Command, public domain): the island from 53.5 to 59, 9, 37 and 52 feet above the flight deck; its breadth across her from the written record',
    islandZ: [9, 37, 52],
  },
})
