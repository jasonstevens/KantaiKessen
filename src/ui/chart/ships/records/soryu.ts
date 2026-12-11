import type { ShipRecord } from '../record.ts'
import { carrierFromRecord } from './carrierFromRecord.ts'

/**
 * Soryu. Her plan is a photograph, not a drawing: the B-17 print NARA 342-FH-3A40543 (USAF A57576AC; the same
 * negative as the Library of Congress's fsa.8e00397), taken from 20,000 feet over her at Midway on 4 June 1942 as
 * she circled under attack, public domain (`art/plans/soryu-nara-1942.png`). Its 1942 caption calls her Akagi; she is
 * Soryu by her island, standing to starboard forward, and by her deck's size, 217 metres at the print's scale less a
 * tenth, where Akagi's and Kaga's are about 249 (the identification is argued frame by frame in the work notes).
 * The print was turned into a true overhead by a homography through six points named on her deck (its after end,
 * both edges abreast the after lift and the island, the fore end's starboard corner), with a residual of 0.3 metres,
 * and scaled by her recorded flight deck, 216.9 by 26 metres, whose width the photo then matches.
 *
 * Her flight deck is traced from it, widths taken edge to edge station by station: parallel to 62 per cent of her
 * length, then narrowing to 16 metres at its fore end. The photo puts the narrowed part's middle about 4 metres to
 * starboard of her centre line (the port edge forward tapers, the starboard edge runs straight); the record draws it
 * on her centre line with the photo's widths, taking the offset for the spray and haze over her port side and her heel
 * in the turn. Its after end is in her wake on the print: drawn square, about full width, as the grey of the deck
 * shows up to where the wake begins. The two bars across her deck amidships are the photo's, drawn as painted lines.
 *
 * The rest the photo cannot show is as it was, put together from her written record (`carrierFromRecord.ts`), each
 * part marked: her hull below the deck, her lifts (their outlines are not clear enough on the print to place them),
 * her guns. Her island and funnels are placed and her heights read off her trials photograph of 22 January 1938 off
 * Tateyama, a starboard broadside (Kure Maritime Museum, Wikimedia Commons, public domain), at her length: flight deck
 * 41 feet above the water, the island's lower block 14 feet above it and its bridge 32, the mast 96 feet above the
 * water. Not a full tracing: a photo-traced deck is at most tier 2, and this record's other parts are still tier 4.
 */
const TRIALS = 'her trials photograph, starboard broadside, 22 January 1938 (Kure Maritime Museum, Wikimedia Commons, public domain), read at her length'

export const soryu: ShipRecord = {
  ...carrierFromRecord({
    name: 'Soryu',
    lengthFt: 746.5,
    beam: 4.68,
    deck: { from: 0.5, to: 95.8, half: 5.71, aft: 5.27, fore: 3.52 },
    sideZ: 26,
    deckZ: 41,
    island: { from: 59.2, to: 64.1, side: 'starboard' },
    funnels: [[42.9, 46.1], [49.4, 53]],
    lifts: [{ x: 22, length: 5.2, width: 4.4 }, { x: 48, length: 5.3, width: 5 }, { x: 74, length: 5.1, width: 7 }],
    mounts: [20, 28, 79],
    casemates: [],
    photo: {
      asOf: 'June 1942: her flight deck traced from a B-17 photograph taken over her at Midway on 4 June',
      // Station by station off the rectified print: half of the deck's width edge to edge.
      deck: [[0.5, 0], [0.5, 5.27], [4.02, 5.71], [62.04, 5.71], [66.43, 5.25], [75.23, 4.77], [81.82, 4.42], [88.41, 4.04], [93.69, 3.76], [95.84, 3.52], [95.84, 0]],
      deckOffPlan: {
        plan: 'differs',
        source: 'the deck is drawn on her centre line, with the widths the photograph gives',
        drawn: 'the narrowed fore part of the deck about 4 metres to starboard of her centre line',
      },
      // The two pale bars right across her deck amidships on the print, 99 and 123 metres from its after end.
      lines: [[43.8, 5.4], [54.6, 5.4]],
    },
    // The trials photograph: the island's lower block 14 feet above the flight deck, its bridge 32, its mast 55.
    broadside: { source: `${TRIALS}: the island from 59.2 to 64.1, 14, 32 and 55 feet above the flight deck; its breadth across her from the written record`, islandZ: [14, 32, 55] },
    funnelSource: `${TRIALS}: the two funnels turned down over her side abaft the island`,
  }),
  leftOut: [
    { what: 'the red disc painted on her deck forward, on a white panel', at: [77, 92, -4, 4], source: "the record's paints, which have no red" },
  ],
}
