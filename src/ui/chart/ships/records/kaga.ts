import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Kaga as rebuilt in 1933-35 and as she was in December 1941. No plan of her was found: her plan is a photograph,
 * Commons "Kaga Reconstruction overhead.jpg" (public domain; photographer not stated, about 1936), corrected to a
 * true overhead and scaled to her flight deck's recorded 248.55 by 30.48 metres (`art/plans/kaga-photo-1936.png`;
 * `art/plans/README.md`, her row). A photo is not a plan: the flight deck's outline, its painted lines and
 * hinomaru and the island's footprint are read off it, to within about a metre, and are its own; her heights and
 * the funnel's place are from her starboard broadside, NH 73060 (public domain); everything the photo doesn't show
 * clearly (lifts, gun mounts, casemates, arrester wires, the hull under the deck) is from her written record, as
 * before, and marked so (`carrierFromRecord.ts`). Her hundred units are the flight deck's photographed length,
 * 249.6 metres, its ends at 0.3 and 99.6.
 */
export const kaga = carrierFromRecord({
  name: 'Kaga',
  lengthFt: 818.8,
  beam: 6.5,
  deck: { from: 0.3, to: 99.6, half: 6.03, aft: 5.1, fore: 0.9 },
  // NH 73060: her forecastle 31 feet above the water at the bow, the flight deck 70 to 72.
  sideZ: 31,
  deckZ: 71,
  island: { from: 61.5, to: 64.5, side: 'starboard' },
  // NH 73060: the funnel's mouth turned down over her starboard side, stations 48.5 to 52.7.
  funnels: [[48.5, 52.7]],
  lifts: [{ x: 21, length: 4.3, width: 6.4 }, { x: 46, length: 4.4, width: 6.5 }, { x: 73, length: 4.7, width: 6.5 }],
  mounts: [33, 43, 58, 76],
  casemates: [9, 12, 15, 18, 21],
  photo: {
    asOf: 'as rebuilt in 1933-35 (December 1941): a corrected photograph of about 1936 and her written record',
    // The starboard deck edge, read off the corrected photo column by column below its gun tubs; the port edge,
    // cut off by sponsons and the photo's edge, is taken as its mirror. The after end is the slatted round-down.
    deck: [[0.3, 0], [0.3, 5.08], [1.5, 5.58], [2.3, 5.93], [30.2, 6.03], [58, 5.98], [77, 5.58], [80, 5.43], [82.9, 5.1], [85.9, 4.83], [88.9, 4.65], [91.9, 4.38], [93.9, 4.16], [95.9, 3.73], [97.9, 3.19], [99.1, 2.69], [99.6, 0.9], [99.6, 0]],
    // The island stands out over the deck's starboard edge on its sponson, from the edge to 8 units out.
    islandY: [5.4, 8],
    // NH 73060: the bridge 25 feet above the flight deck, its top 28, the mast 40.
    islandZ: [25, 28, 40],
    // The white lines painted across the deck: three right across, two from stripe to stripe either side of the
    // hinomaru.
    lines: [[9.3, 3.6], [13.5, 6], [21.5, 3.6], [43, 5.9], [60, 5.9]],
    ring: [17.4, 3.77],
    stripes: { from: 1, to: 95.5, y: 3.6 },
    funnelSource: 'her starboard broadside, NH 73060 (Naval History and Heritage Command, public domain): the funnel turned down over her side abaft the island',
  },
})
