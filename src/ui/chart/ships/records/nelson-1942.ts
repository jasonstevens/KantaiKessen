import type { LeftOut, Part, ShipRecord } from '../record.ts'
import { nelson } from './nelson.ts'

/**
 * Nelson as she was in 1942, from the end of her repair at Rosyth (20 April 1942) to her refit at Philadelphia in
 * 1944 (`FITS` in `index.ts`). No drawing of her in this fit under a free licence was found on Wikimedia Commons
 * (December 2026), so she is drawn on the class's own drawing, Emoscopes' of her in 1931 (CC BY 2.5; `nelson.ts`,
 * copied under the fit's name in `art/plans/`), every outline as that record traces it, with what changed between
 * 1931 and 1942 made, each part marked as a departure from that drawing. The hull, turrets, superstructure, funnel,
 * masts, boats and crane were not altered in those years, and stand as the drawing draws them.
 *
 * What changed, by her written record (Wikipedia, "HMS Nelson (28)", after R. A. Burt, British Battleships
 * 1919-1945, pp. 362-366, A. Raven and J. Roberts, British Battleships of World War Two, p. 264, and "Brown & Brown",
 * as it cites them, pp. 97-98): the single 2-pounders about her bridge and after superstructure came off by 1934; an
 * eight-barrelled pom-pom went beside the funnel to starboard in 1934 and to port in 1936-37; in her repair of 1940
 * two more took the place of the after 6-inch directors and a fifth went on the quarterdeck; in her repair of
 * 1941-42 a sixth went on B turret's roof and two Oerlikons on C turret's, with eleven more about the superstructure;
 * the quadruple 0.5-inch machine guns of 1934-35 on the forward superstructure stayed until 1943. Each is placed where
 * ONI 201's sheet of the class, as condensed and printed for FM 30-50 (War and Navy Departments, 1943; the Internet
 * Archive, `FM_30_50_R_P_M_N_V_1943`, leaf 158; public domain) draws it: a line plan of Nelson in this fit, with her
 * crane to port and three Oerlikon tubs on C turret, so as she was from her refit of September to October 1942. That
 * plan is a recognition drawing, its parts placed less truly than Emoscopes' (her mainmast a per cent of her length
 * further forward, her 4.7-inch guns two), so each addition is set by what stands next to it on both drawings rather
 * than by the sheet's stations. The photograph of her of 7 May 1942 (Lt L. C. Priest, Royal Navy official
 * photographer, "HMS Nelson during trials after repair", IWM, Wikimedia Commons, public domain) shows her so.
 *
 * Not drawn: the eleven Oerlikons about her superstructure, which no source found places one by one; and her radar
 * (the Type 279 aerials at her mastheads, the Type 273 lantern, the Types 284, 285, 282 and 283 on her directors),
 * too small to draw at any scale the chart shows her.
 */

export const ONI_1942 = 'ONI 201\'s sheet of the class as condensed and printed for FM 30-50 (1943), leaf 158 of the Internet Archive\'s scan: a line plan of Nelson in her war fit'
export const WRITTEN = 'her written record (Wikipedia, "HMS Nelson (28)", after Burt, British Battleships 1919-1945, pp. 362-366, Raven and Roberts, p. 264, and "Brown & Brown" as it cites them, pp. 97-98)'

/** An eight-barrelled pom-pom in its round tub, trained `dir`, its middle at x, y, the tub's floor z0. */
export function pomPom(x: number, y: number, r: number, z0: number, dir: 0 | 180, mirror: boolean, source: string, when: string): Part[] {
  const face = dir === 0 ? x + 0.45 : x - 0.45
  return [
    { kind: 'tub', offPlan: { plan: 'added', source, what: `pom-pom's tub (${when})` }, x, y, r, z0, z: z0 + 3, mirror },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source, what: `eight-barrelled pom-pom (${when})` },
      rect: [x - 0.6, x + 0.6, y - 0.62, y + 0.62],
      dir,
      barrels: [[face, y - 0.45], [face, y - 0.15], [face, y + 0.15], [face, y + 0.45]],
      length: 0.4,
      z: z0 + 5,
      mirror,
    },
  ]
}

/** A single Oerlikon in its small tub, trained `dir`, at x, y on a roof z0 up. */
export function oerlikon(x: number, y: number, z0: number, dir: number, mirror: boolean, source: string, when: string): Part[] {
  return [
    { kind: 'tub', offPlan: { plan: 'added', source, what: `Oerlikon's tub (${when})` }, x, y, r: 0.3, z0, z: z0 + 1.5, mirror },
    { kind: 'gun', offPlan: { plan: 'added', source, what: `20 mm Oerlikon (${when})` }, x, y, r: 0.12, dir, length: 0.45, z: z0 + 3, mirror },
  ]
}

/** The single 2-pounders of 1931 about her bridge and after superstructure, gone by 1934. */
function isSingleTwoPounder(p: Part): boolean {
  return p.kind === 'gun'
}

/** The small guns on the bridge's lower levels in 1931, at 39.54 a side, where the quadruple 0.5-inch guns are drawn. */
function quadPointFive(): Part {
  return {
    kind: 'mount',
    offPlan: {
      plan: 'differs',
      source: `${WRITTEN}: a quadruple 0.5-inch mount a side on the forward superstructure from 1934-35 to May 1943; placed where the drawing has single guns on the bridge's lower level, no source found placing them more closely`,
      drawn: 'a single 2-pounder',
      what: 'quadruple 0.5-inch machine guns',
    },
    rect: [39.2, 39.9, 2.4, 3.0],
    dir: 0,
    barrels: [[39.9, 2.55], [39.9, 2.65], [39.9, 2.75], [39.9, 2.85]],
    length: 0.45,
    z: 50,
    mirror: true,
  }
}

export const SINGLE_TWO_POUNDERS_LEFT_OUT: LeftOut[] = [
  { what: 'the single 2-pounders on the after superstructure', at: [11.3, 14.0, -2.4, 2.4], source: `${WRITTEN}: removed by March 1934 for the eight-barrelled pom-poms` },
  { what: 'the single 2-pounders on the bridge\'s lower levels (two a side in the place of the quadruple 0.5-inch guns drawn there)', at: [33.3, 41.5, -2.9, 2.9], source: `${WRITTEN}: removed by March 1934 for the eight-barrelled pom-poms` },
]

/** Her eight-barrelled pom-poms of 1934-42 and the Oerlikons on C turret, as in mid-1942. */
export const NELSON_1942_GUNS: Part[] = [
  // On the quarterdeck, on the centre line, on a low six-sided platform: the sheet's plan draws it there, 3 to 7
  // per cent of her length from the stern (1940).
  { kind: 'block', offPlan: { plan: 'added', source: `${ONI_1942}; ${WRITTEN}: added in her repair of 1940`, what: 'the quarterdeck pom-pom\'s platform' }, half: [[2.9, 0], [3.4, 1.25], [5.6, 1.25], [6.1, 0]], z0: 28.5, z: 30.5, colour: 'steel', receives: true },
  ...pomPom(4.5, 0, 0.95, 30.5, 180, false, `${ONI_1942}; ${WRITTEN}: added in her repair of 1940`, '1940'),
  // In the place of the after 6-inch directors, on the rounded platforms at the forward corners of the after
  // superstructure: the sheet draws them just forward of the after control position's house, abreast (1940).
  ...pomPom(14.65, 2.15, 0.9, 41, 180, true, `${ONI_1942}; ${WRITTEN}: in the place of the after 6-inch directors in her repair of 1940`, '1940'),
  // Beside the funnel, a side, on the deckhouse forward of it: the sheet draws them abreast the funnel's forward
  // edge, inboard of the forward 4.7-inch guns (starboard 1934, port 1936-37).
  ...pomPom(30.6, 2.3, 1.05, 42, 0, true, `${ONI_1942}; ${WRITTEN}: starboard by March 1934, port in 1936-37, in the place of the torpedo directors`, '1934-37'),
  // On B turret's roof, ahead of its rangefinder's hoods (1941-42).
  ...pomPom(61.2, 0, 1.05, 49.5, 0, false, `${ONI_1942}; ${WRITTEN}: added in her repair of 1941-42`, '1942'),
  // Two Oerlikons on C turret's roof, at its after corners, where the sheet draws two of its three (1941-42).
  ...oerlikon(48.6, 1.25, 40.7, 180, true, `${ONI_1942}; ${WRITTEN}: two added in her repair of 1941-42`, '1942'),
  quadPointFive(),
]

export const nelson1942: ShipRecord = {
  ...nelson,
  name: 'Nelson class (1942)',
  asOf: '1942, after her repair at Rosyth',
  parts: [...nelson.parts.filter((p) => !isSingleTwoPounder(p)), ...NELSON_1942_GUNS],
  leftOut: [
    ...(nelson.leftOut ?? []),
    ...SINGLE_TWO_POUNDERS_LEFT_OUT,
  ],
}
