import type { ShipRecord } from '../record.ts'
import { soryuClass } from './soryuClass.ts'

/**
 * Soryu, built from what she shares with her sister Hiryu (`soryuClass.ts`, which says what is the same in the two
 * and what differs, with the sources) and what is her own.
 *
 * Her plan is a photograph, not a drawing: the B-17 print NARA 342-FH-3A40543 (USAF A57576AC; the same negative as
 * the Library of Congress's fsa.8e00397), taken from 20,000 feet over her at Midway on 4 June 1942 as she circled
 * under attack, public domain (`art/plans/soryu-nara-1942.png`). Its 1942 caption calls her Akagi; she is Soryu by
 * her island, standing to starboard forward, and by her deck's size, 217 metres at the print's scale less a tenth,
 * where Akagi's and Kaga's are about 249 (the identification is argued frame by frame in the work notes). The print
 * was turned into a true overhead by a homography through six points named on her deck (its after end, both edges
 * abreast the after lift and the island, the fore end's starboard corner), with a residual of 0.3 metres, and scaled
 * by her recorded flight deck, 216.9 by 26 metres, whose width the photo then matches.
 *
 * Her flight deck is traced from it (the class's deck, `soryuClass.ts`, is this outline), widths taken edge to edge
 * station by station: parallel to 62 per cent of her length, then narrowing to 16 metres at its fore end. The photo
 * puts the narrowed part's middle about 4 metres to starboard of her centre line (the port edge forward tapers, the
 * starboard edge runs straight); the record draws it on her centre line with the photo's widths, taking the offset
 * for the spray and haze over her port side and her heel in the turn. Its after end is in her wake on the print:
 * drawn square, about full width, as the grey of the deck shows up to where the wake begins. The two bars across
 * her deck amidships are the photo's, drawn as painted lines.
 *
 * Her own, from her trials photograph of 22 January 1938 off Tateyama, a starboard broadside (Kure Maritime Museum,
 * Wikimedia Commons, public domain), read at her length: the island from 59.2 to 64.1 and its heights (its lower
 * block 14 feet above the flight deck, its bridge 32, its mast 55); the two funnels abaft it; the forecastle 26 feet
 * above the water, 15 below the flight deck; the two forward 12.7 cm sponsons to starboard, at about 69 and 76. The
 * flight deck, 41 feet above the water on it, is the class's height. Her island stands on a sponson outboard of the
 * deck's starboard edge, as the written record has it (Peattie) and as the Midway photograph shows a structure
 * outboard of that edge (the photo's sea is painted out there, so its breadth is not traced).
 *
 * The rest the photo cannot show is from the written record, each part marked: her hull (the Unryu class's, at
 * her beam: `soryuClass.ts` says why), her lifts (their outlines are not clear enough on the print to place them:
 * at the class's stations, at her recorded sizes), her guns' sponsons aft. Tier 2 for her flight deck (a
 * photo-traced deck is at most that); her other parts are tier 3 to 4.
 */
const TRIALS = 'her trials photograph, starboard broadside, 22 January 1938 (Kure Maritime Museum, Wikimedia Commons, public domain), read at her length'

const HALF = 5.71

export const soryu: ShipRecord = {
  ...soryuClass({
    name: 'Soryu',
    lengthFt: 746.5,
    beamM: 21.3,
    deckM: 26,
    sideZ: 26,
    // Aft, middle, fore: along her and across her (Peattie; navypedia).
    lifts: [[11.8, 10], [12, 11.5], [11.5, 16]],
    own: {
      island: { from: 59.2, to: 64.1, side: 'starboard' },
      islandY: [HALF - 0.3, HALF + 1.5],
      funnels: [[42.9, 46.1], [49.4, 53]],
      // The trials photograph: the island's lower block 14 feet above the flight deck, its bridge 32, its mast 55.
      broadside: {
        source: `${TRIALS}: the island from 59.2 to 64.1, 14, 32 and 55 feet above the flight deck; its breadth across her, on a sponson outboard of the deck's edge, from the written record (Peattie) and the Midway photograph`,
        islandZ: [14, 32, 55],
      },
      funnelSource: `${TRIALS}: the two funnels turned down over her side abaft the island`,
      mountSource: `${TRIALS}: the two forward twin 12.7 cm sponsons to starboard at about 69 and 76, mirrored; the after one from the written record (three a side), at the class's station`,
    },
    deckOffPlan: {
      plan: 'differs',
      source: 'the deck is drawn on her centre line, with the widths the photograph gives',
      drawn: 'the narrowed fore part of the deck about 4 metres to starboard of her centre line',
    },
    mark: { plan: 'added', source: 'her written record: her corrected photograph does not show it' },
    // The two pale bars right across her deck amidships on the print, 99 and 123 metres from its after end.
    lines: [[43.8, 5.4], [54.6, 5.4]],
    asOf: 'June 1942: her flight deck traced from a B-17 photograph taken over her at Midway on 4 June',
  }),
  leftOut: [
    { what: 'the red disc painted on her deck forward, on a white panel', at: [77, 92, -4, 4], source: "the record's paints, which have no red" },
  ],
}
