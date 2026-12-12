import type { Part, ShipRecord } from '../record.ts'
import { nelson1942, oerlikon, ONI_1942, WRITTEN } from './nelson-1942.ts'

/**
 * Nelson as she came into the theatre in 1945, after her refit at Philadelphia (July 1944 to January 1945) for
 * service in the Indian Ocean (`FITS` in `index.ts`). No drawing of her in this fit under a free licence was found, so
 * she is her record of 1942 (`nelson-1942.ts`, on Emoscopes' drawing of her in 1931, copied under this fit's name in
 * `art/plans/`) with the refit made, each part marked as a departure from that drawing, by her written record
 * (Wikipedia, "HMS Nelson (28)", after "Brown & Brown" as it cites them, p. 98, and Burt, pp. 366, 377) and two
 * photographs of her coming into an East Indies station in 1945 (Royal Navy official photographer, IWM A 29859 and
 * A 29860, Wikimedia Commons, public domain): her port bow and her port quarter.
 *
 * What changed: the back-up director and its armoured hood on the conning tower's roof gave way to a platform for two
 * quadruple 40 mm Bofors, and two more quadruple Bofors went abaft the funnel (the port quarter photograph shows a
 * mount at the funnel's after foot); the quadruple 0.5-inch machine guns had gone in May 1943; more Oerlikons, 61 in
 * all, five more of them on C turret's roof in 1943. Her six eight-barrelled pom-poms stayed (the port bow
 * photograph shows B turret's).
 *
 * Not drawn: her Oerlikons beyond the three on C turret that ONI 201's sheet draws (no source found places the rest,
 * and the photographs show them only as a crowd of shields); the Mk 51 directors of the Bofors; and her radar, too
 * small to draw at any scale the chart shows her.
 */

const REFIT = 'her written record (Wikipedia, "HMS Nelson (28)", after "Brown & Brown" as it cites them, p. 98, and Burt, pp. 366, 377): her refit at Philadelphia, July 1944 to January 1945'
const PORT_QUARTER = 'the photograph of her coming into an East Indies station in 1945 (Royal Navy official photographer, IWM A 29860, Wikimedia Commons, public domain), her port quarter'

/** A quadruple 40 mm Bofors, trained `dir`, its middle at x, y. */
function quadBofors(x: number, y: number, z: number, dir: 0 | 180, mirror: boolean, source: string): Part {
  const face = dir === 0 ? x + 0.5 : x - 0.5
  return {
    kind: 'mount',
    offPlan: { plan: 'added', source, what: 'quadruple 40 mm Bofors (1945)' },
    rect: [x - 0.5, x + 0.5, y - 0.6, y + 0.6],
    dir,
    barrels: [[face, y - 0.4], [face, y - 0.15], [face, y + 0.15], [face, y + 0.4]],
    length: 0.75,
    z,
    mirror,
  }
}

/** The back-up director's armoured hood on the conning tower, and the quadruple 0.5-inch guns. */
function isGone(p: Part): boolean {
  if (p.kind === 'block' && p.circle && (p.circle[0] === 43.65 || p.circle[0] === 43.5)) return true
  return p.kind === 'mount' && p.offPlan?.what === 'quadruple 0.5-inch machine guns'
}

const SOURCE_FORWARD = `${REFIT}: the back-up director and its armoured hood replaced by a platform for a pair of quadruple Bofors`
const SOURCE_AFT = `${REFIT}: another pair of quadruple Bofors abaft the funnel; ${PORT_QUARTER}, which shows the port one at the funnel's after foot`

export const nelson1945: ShipRecord = {
  ...nelson1942,
  name: 'Nelson class (1945)',
  asOf: '1945, after her refit at Philadelphia',
  parts: [
    ...nelson1942.parts.filter((p) => !isGone(p)),
    // The Bofors platform on the conning tower's roof, in the hood's place, and its two mounts trained ahead.
    { kind: 'block', offPlan: { plan: 'differs', source: SOURCE_FORWARD, drawn: 'the back-up director\'s armoured hood on the conning tower', what: 'Bofors platform (1945)' }, rect: [42.4, 45.6, -2.1, 2.1], z0: 46, z: 49, colour: 'steel', receives: true },
    quadBofors(44.3, 1.15, 52, 0, true, SOURCE_FORWARD),
    // Abaft the funnel, a side, on a platform over the after ends of the boats.
    { kind: 'block', offPlan: { plan: 'added', source: SOURCE_AFT, what: 'Bofors platform (1945)' }, rect: [23.9, 25.8, -2.7, 2.7], z0: 41, z: 44, colour: 'steel', receives: true },
    quadBofors(24.85, 1.6, 47, 180, true, SOURCE_AFT),
    // The third Oerlikon on C turret's roof, on the centre line forward, where ONI 201's sheet draws it (1942).
    ...oerlikon(51.4, 0, 40.7, 0, false, `${ONI_1942}; ${WRITTEN}: a third added on C turret in her refit of September to October 1942`, '1942'),
  ],
}
