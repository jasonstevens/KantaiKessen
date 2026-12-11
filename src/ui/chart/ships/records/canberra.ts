import type { Part, ShipRecord } from '../record.ts'
import { australia } from './australia.ts'

/**
 * HMAS Canberra as she was lost off Savo Island on 9 August 1942. No plan of her own was found, and she and Australia
 * were built alike by John Brown to one design, so her record is Australia's (`australia.ts`, traced from John Brown's
 * "as fitted" plans of Australia of 1928, National Archives of Australia) with her own differences, each part that is
 * not as Australia's plan draws it `offPlan`:
 *
 * - she kept her four single 4-inch guns to the end (the Sea Power Centre's history: "4 x 4-inch"), so they are drawn
 *   as the 1928 plan draws them, where Australia's record has twin mounts;
 * - two eight-barrelled pom-poms from her refit at Sydney, February to May 1942, in place of her four single
 *   2-pounders; their place on her is estimated, as Australia's are, on the platforms abreast her forward funnel.
 *
 * Her rotating catapult (April 1936), its turntable, crane and Walrus, and her pole masts are as Australia's: the US
 * Navy's photograph of her leaving Wellington on 22 July 1942 (80-G-13454-A, Wikimedia Commons, public domain), a
 * square-on starboard broadside, shows them so. She had no belt, which doesn't show from overhead. Her five single
 * Oerlikons and her radar of that refit stood in places no source found gives, and are not drawn.
 */
const refit = 'her written record: two eight-barrelled pom-poms and five Oerlikons in place of her four single 2-pounders, in her refit at Sydney, February to May 1942 (Wikipedia, "HMAS Canberra (D33)"; Navypedia dates it June 1942); their place on her is estimated, on the platforms abreast her forward funnel, no plan of them being found'

/** Australia's twin 4-inch mounts, which Canberra never had. */
function isTwinFourInch(p: Part): boolean {
  return p.kind === 'mount' && p.offPlan?.plan === 'differs' && p.offPlan.what === 'twin 4-inch mount'
}

/** Australia's pom-poms and their tubs, given again with Canberra's own source. */
function isPomPom(p: Part): boolean {
  return (p.kind === 'mount' || p.kind === 'tub') && (p.offPlan?.what === 'eight-barrelled pom-pom' || p.offPlan?.what === 'pom-pom\'s tub')
}

/** A single 4-inch gun as the 1928 plan draws it, trained aft along her side, at x on the starboard side, mirrored. */
function single(x: number): Part {
  return { kind: 'gun', x, y: 4.05, r: 0.5, dir: 180, length: 1.9, z: 40, mirror: true }
}

export const canberra: ShipRecord = {
  ...australia,
  name: 'Kent class (Canberra)',
  asOf: 'May to August 1942',
  parts: [
    ...australia.parts.filter((p) => !isTwinFourInch(p) && !isPomPom(p)),
    // Her four single 4-inch guns, as the plan draws Australia's of 1928.
    single(43.4),
    single(49),
    // Her two eight-barrelled pom-poms of 1942.
    { kind: 'tub', offPlan: { plan: 'added', source: refit, what: 'pom-pom\'s tub' }, x: 57.9, y: 3.9, r: 0.9, z0: 35, z: 37, mirror: true },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source: refit, what: 'eight-barrelled pom-pom' },
      rect: [57.3, 58.5, 3.4, 4.4],
      dir: 90,
      barrels: [[57.45, 4.4], [57.75, 4.4], [58.05, 4.4], [58.35, 4.4]],
      length: 0.5,
      z: 40,
      mirror: true,
    },
  ],
}
