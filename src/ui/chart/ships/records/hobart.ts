import type { Part, ShipRecord } from '../record.ts'
import { hobart1941 } from './hobart-1941.ts'

/**
 * HMAS Hobart as she was from her refit at Sydney of October 1942 to her torpedoing of July 1943: her record of 1941
 * (`hobart-1941.ts`, Perth's plans with Hobart's own differences) with that refit's changes made. Her quadruple
 * 0.5-inch machine guns came off (Navypedia), so the plan's mounts abreast the bridge are left out; and Oerlikons
 * were added, which the Australian War Memorial's photograph of her of 8 June 1943 (C227586) places "on B and X
 * turrets, before the bridge and in the after superstructure". Six mounts are drawn in those places, each spot on
 * them estimated, one to each of the six mounts her data gives (Navypedia: five twin and one single); which is the
 * single one isn't known, so all six are drawn alike. Her radar is not drawn.
 */
const awm1943 = 'the Australian War Memorial\'s photograph of her of 8 June 1943 (C227586): Oerlikons "on B and X turrets, before the bridge and in the after superstructure"; Navypedia has them fitted in October 1942; each one\'s spot is estimated'
const halfInch = 'Navypedia, Sydney class: her three quadruple 0.5-inch machine guns removed in October 1942'

/** An Oerlikon, added in 1942, trained outboard (or ahead on the centre line). */
function twenty(x: number, y: number, z: number): Part {
  return { kind: 'gun', offPlan: { plan: 'added', source: awm1943, what: '20 mm Oerlikon' }, x, y, r: 0.2, dir: y > 0 ? 90 : y < 0 ? -90 : 0, length: 0.45, z }
}

/** Her quadruple 0.5-inch mounts abreast the bridge, which came off in this refit. */
function isHalfInch(p: Part): boolean {
  return p.kind === 'mount' && p.offPlan === undefined && p.rect[0] === 65.75
}

export const hobart: ShipRecord = {
  ...hobart1941,
  name: 'Modified Leander (Hobart) class',
  asOf: 'October 1942 to July 1943 (Hobart)',
  parts: [
    ...hobart1941.parts.filter((p) => !isHalfInch(p)),
    // On B's and X's roofs, either side before the bridge, and either side of the after superstructure.
    twenty(76.4, 0, 47),
    twenty(23.6, 0, 35.5),
    twenty(73.2, 2.2, 37),
    twenty(73.2, -2.2, 37),
    twenty(27, 2.6, 28.5),
    twenty(27, -2.6, 28.5),
  ],
  leftOut: [
    { what: 'a quadruple 0.5-inch machine gun mount on the platform abreast the bridge, each side (the superstructure deck sheet, 137/2P)', at: [65.6, 66.6, -4.5, 4.5], source: halfInch },
  ],
}
