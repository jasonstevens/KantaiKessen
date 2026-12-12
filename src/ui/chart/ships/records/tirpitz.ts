import type { ShipRecord } from '../record.ts'
import { bismarck } from './bismarck.ts'

/**
 * Tirpitz as Captain Topp declared her ready on 10 January 1942, after her refit of October and November 1941. The
 * two ships were built to one design, and no drawing of Tirpitz under a free licence as full as Anynobody's of
 * Bismarck was found, so her record is Bismarck's (`bismarck.ts`) with her own differences, each part that is not as
 * Bismarck's plan draws it `offPlan`. ONI's drawing of her of August 1942 (Wikimedia Commons, public domain;
 * `art/plans/README.md`), a small shaded plan and side view, is her own plan in the gallery and was read beside it:
 *
 * - her two quadruple 53.3 cm torpedo tube mountings on the upper deck either side amidships (October 1941,
 *   kbismarck.com; Wikipedia, "German battleship Tirpitz"), placed where ONI's plan draws the port one, abaft the
 *   catapult at the deck's edge, by its distance from the catapult; the starboard one, which ONI's plan doesn't show
 *   clearly, mirrored, as the sources have one a side.
 *
 * Her refit's other changes are not drawn, no source found placing them: the 10.5 cm mountings beside the catapult
 * moved outboard (Wikipedia), her extra 2 cm guns (kbismarck gives twenty in all, Bismarck's being too small to draw
 * here either), and the FuMO 27 on her foretop director, which doesn't show from overhead. ONI's plan otherwise
 * draws her as Bismarck's record has her: four turrets, six 15 cm turrets, the funnel with its searchlight platform,
 * the catapult across her abaft it and the mainmast over the after superstructure.
 */
const tubes = 'her written record: "two quadruple torpedo mounts are installed on the upper deck to each side of the ship amidships" (kbismarck.com, "Tirpitz", October 1941); placed after ONI\'s plan of her of August 1942 (Wikimedia Commons, "Battleship Tirpitz drawing.jpg"), which draws the port mounting at the deck\'s edge just abaft the catapult'

export const tirpitz: ShipRecord = {
  ...bismarck,
  name: 'Bismarck class (Tirpitz)',
  asOf: 'January 1942',
  parts: [
    ...bismarck.parts,
    // Her two quadruple torpedo tube mountings, trained fore and aft on the upper deck abaft the catapult.
    {
      kind: 'mount',
      offPlan: { plan: 'added', source: tubes, what: 'quadruple torpedo tube mounting' },
      rect: [41.5, 43.4, 5.05, 5.95],
      dir: 0,
      barrels: [[43.4, 5.17], [43.4, 5.39], [43.4, 5.61], [43.4, 5.83]],
      length: 0.4,
      z: 25,
      mirror: true,
    },
  ],
}
