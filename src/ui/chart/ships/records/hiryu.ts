import { soryuClass } from './soryuClass.ts'

/**
 * Hiryu, built from what she shares with her sister Soryu (`soryuClass.ts`, which says what is the same in the two
 * and what differs, with the sources) and what is her own. No plan of her was found, and no photograph from above is
 * surely hers: the B-17 prints of 4 June 1942 that NHHC calls Hiryu (USAF 75712AC, 14979AC, 3725AC, one ship) are
 * more likely her than Akagi but not surely (her port side is under spray in all three, and their printed scales
 * make her deck 232 metres, between Hiryu's 217 and Akagi's 249), so nothing is traced from them.
 *
 * Her flight deck is her sister's: Soryu's outline as traced off the B-17 photograph over Soryu at Midway
 * (`soryu.ts`), the only overhead of either ship, widened by the metre the record gives Hiryu (27.0 metres to
 * Soryu's 26.0: Peattie, *Sunburst*, p. 241; navypedia), and marked so. The two decks were one design, the same
 * 216.9 metres long, so the shape is the class's, not hers as photographed. Her hull is the class's (the Unryu
 * class's traced hull, built to her lines, at her 22.3 metre beam); her lifts at the class's stations at her
 * recorded sizes; her six twin 12.7 cm mounts at the class's stations.
 *
 * Her own, from her speed-trials photograph of 28 April 1939, a square-on port broadside (NHHC NH 73063, Wikimedia
 * Commons, public domain), read at her length: her island at 45 to 50 per cent of her length from the stern, to
 * port abreast the middle lift and standing on the deck's edge; its lower block 14 feet above the flight deck, its
 * bridge 35, its mast 50; her funnels, on the far side, placed at 39 to 46 by the smoke rising over it; her
 * forecastle 12 feet below the flight deck at the stem, where Soryu's is 15 to 17, so 29 feet above the water at the
 * class's flight deck height (her raised forecastle, "freeboard increased by one deck" in the record, shows as less
 * than a deck on the photo); the two forward 12.7 cm sponsons to port at about 71 and 78 and one aft at about 18,
 * as the class's. The photo reads her flight deck 37 feet above the water against Soryu's 41, but her waterline is
 * hidden in her bow wave there, and Brown gives both 12.8 metres: she has the class's 41.
 *
 * Tier: her flight deck is her sister's photographed outline (tier 2 for Soryu's; for her, tier 3: the right shape
 * by design, not seen on her); her hull, island, funnels and heights tier 3 to 4.
 */
const TRIALS = 'her speed-trials photograph of 28 April 1939, port broadside (NHHC NH 73063, Wikimedia Commons, public domain), read at her length'

export const hiryu = soryuClass({
  name: 'Hiryu',
  lengthFt: 746,
  beamM: 22.3,
  deckM: 27,
  // NH 73063: her stem 12 feet below the flight deck.
  sideZ: 29,
  // Aft, middle, fore: along her and across her (Peattie; navypedia).
  lifts: [[11.8, 13], [12, 13], [13, 16]],
  own: {
    island: { from: 45.1, to: 50.2, side: 'port' },
    funnels: [[39, 42], [42.8, 45.8]],
    // The trials photograph: the island's lower block 14 feet above the flight deck, its bridge 35, its mast 50.
    broadside: { source: `${TRIALS}: the island from 45.1 to 50.2, 14, 35 and 50 feet above the flight deck; its breadth across her, on the deck's edge, from the written record`, islandZ: [14, 35, 50] },
    funnelSource: `${TRIALS}: the funnels on her far side, placed by their smoke rising over it`,
    mountSource: `${TRIALS}: the two forward twin 12.7 cm sponsons to port at about 71 and 78 and the after one at about 18, mirrored, at the class's stations`,
  },
  deckOffPlan: {
    plan: 'added',
    source: "her sister Soryu's flight deck outline, traced from the B-17 photograph over Soryu at Midway (NARA 342-FH-3A40543), widened to Hiryu's recorded 27.0 metres (Peattie, Sunburst, p. 241; navypedia): no overhead of Hiryu herself is surely hers",
  },
  mark: { plan: 'added', source: 'her written record: no plan or overhead of her was found' },
  asOf: "June 1942: her sister Soryu's photographed flight deck, widened, with her own island, funnels and heights from her 1939 trials photograph",
})
