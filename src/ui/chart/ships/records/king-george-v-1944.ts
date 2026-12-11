import type { Part, ShipRecord } from '../record.ts'
import { kingGeorgeV } from './king-george-v.ts'

/**
 * King George V, Howe and Anson as they came into the theatre in 1944-45, in their British Pacific Fleet fit: the
 * class's record of its 1941-43 fit (`king-george-v.ts`, a full tracing of ONI 201's sheet as printed for FM 30-50,
 * checked against photographs) with the refits of 1944-45 made, each part that is not as that sheet draws it
 * `offPlan`. No plan of the class in this fit under a free licence was found (`art/plans/README.md`, its row), so
 * the changes are placed from her written record and from three public-domain photographs:
 *
 * - `HOWE_1944`: Howe arriving at Sydney, 18 December 1944, her port side from forward of the beam;
 * - `ANSON_1945`: Anson at Devonport, March 1945, her starboard bow;
 * - `KGV_1945`: King George V entering Apra Harbor, Guam, 1945 (80-G-328942), high from her starboard bow.
 *
 * What is changed: the catapult across her between the funnels and the rails to it are gone, and new superstructure
 * stands on that deck with her boats stowed on it (her refit of 1944 by her written record; the boats under the
 * cranes between the funnels in `ANSON_1945`). The hangars abreast the forward funnel stay: the superstructure
 * there is unchanged in all three photographs, its walls and the pom-poms on its roof where they were, and the
 * cranes stay at its after corners, which every photograph shows. An eight-barrelled pom-pom stands on B turret's
 * roof in place of the round mounting (all three photographs); a pom-pom a side on the upper deck abreast the
 * bridge, between B turret and the forward 5.25-inch turret (`ANSON_1945` shows the starboard one, `KGV_1945` a
 * mount in that place less clearly; the port one is by symmetry); and the two quadruple 40 mm Bofors on the rounded
 * platforms either side of the after control position, where the 1943 sheet draws light guns (long-barrelled
 * mounts there in `HOWE_1944` and `ANSON_1945`).
 *
 * Not drawn, no source found placing them: the eighth eight-barrelled pom-pom (the class's data has eight; this
 * record draws four on the forward superstructure, two abreast the bridge and one on B turret); the six twin and
 * 26 single Oerlikons beyond the light guns the sheet draws on the forecastle and quarterdeck; and her radar
 * aerials (Types 277, 293, 279B, 274), too small to draw at any scale the chart shows her.
 */

const HOWE_1944 = '"HMS Howe arriving at Sydney Harbour on 18 December 1944" (State Library of New South Wales), Wikimedia Commons, public domain (PD-Australia): her port side from forward of the beam'
const ANSON_1945 = 'Royal Navy official photographer, "HMS Anson (79) at Devonport, March 1945", Wikimedia Commons, public domain: her starboard bow'
const KGV_1945 = 'US Navy, "King George V class battleship 1945" (80-G-328942, King George V entering Apra Harbor, Guam), Wikimedia Commons, public domain: high from her starboard bow'
const REFIT_1944 = 'her written record: her refit at Liverpool of February to July 1944 removed the aircraft and catapult and built new superstructure in their place for the boats (Wikipedia, "HMS King George V (41)", after Chesneau, ShipCraft 2, p. 50)'

/** An eight-barrelled pom-pom in its round tub, trained ahead, as the 1943 record draws them, at x, y. */
function pomPom(x: number, y: number, r: number, z0: number, mirror: boolean, source: string): Part[] {
  return [
    { kind: 'tub', offPlan: { plan: 'added', source, what: 'pom-pom\'s tub' }, x, y, r, z0, z: z0 + 3, mirror },
    {
      kind: 'mount',
      offPlan: { plan: 'added', source, what: 'eight-barrelled pom-pom' },
      rect: [x - 0.75, x + 0.45, y - 0.8, y + 0.8],
      dir: 0,
      barrels: [[x + 0.45, y - 0.45], [x + 0.45, y - 0.15], [x + 0.45, y + 0.15], [x + 0.45, y + 0.45]],
      length: 0.45,
      z: z0 + 5,
      mirror,
    },
  ]
}

/** A quadruple 40 mm Bofors trained aft on the after platform, at x on the starboard side, mirrored to port. */
function quadBofors(x: number, y: number, z: number, source: string): Part {
  return {
    kind: 'mount',
    offPlan: { plan: 'differs', source, drawn: 'a light gun in a round shield', what: 'quadruple 40 mm Bofors' },
    rect: [x - 0.45, x + 0.55, y - 0.6, y + 0.6],
    dir: 180,
    barrels: [[x - 0.45, y - 0.4], [x - 0.45, y - 0.15], [x - 0.45, y + 0.15], [x - 0.45, y + 0.4]],
    length: 0.75,
    z,
    mirror: true,
  }
}

/** The catapult across her between the funnels, and the rails along the deck to it. */
function isCatapult(p: Part): boolean {
  return p.kind === 'track' || (p.kind === 'block' && p.rect?.[0] === 44.25)
}

/** The round mounting on B turret's roof, where the pom-pom now stands. */
function isBTurretMounting(p: Part): boolean {
  return p.kind === 'block' && p.circle?.[0] === 63.65
}

/** The light guns on the after platforms, where the quadruple Bofors now stand. */
function isAfterLightGun(p: Part): boolean {
  return p.kind === 'gun' && p.x === 28.7
}

export const kingGeorgeV1944: ShipRecord = {
  ...kingGeorgeV,
  name: 'King George V class (1944)',
  asOf: 'as King George V, Howe and Anson came into the theatre, 1944-45',
  parts: [
    ...kingGeorgeV.parts.filter((p) => !isCatapult(p) && !isBTurretMounting(p) && !isAfterLightGun(p)),
    // The new superstructure on the old catapult deck between the funnels, one level over the upper deck as the
    // after superstructure is, and her boats on it, two a side.
    { kind: 'block', offPlan: { plan: 'added', source: `${REFIT_1944}; its height and breadth as the superstructure either side of it, ${ANSON_1945}`, what: 'superstructure in the catapult\'s place' }, rect: [40.75, 48.1, -3.9, 3.9], z0: 24, z: 37, colour: 'steel', receives: true },
    { kind: 'block', offPlan: { plan: 'added', source: `${REFIT_1944}; ${ANSON_1945}, the boats under the cranes`, what: 'boat' }, capsule: [41.4, 46.9, 0.6, 1.85], z0: 37, z: 40.5, colour: 'boat', mirror: true },
    { kind: 'block', offPlan: { plan: 'added', source: `${REFIT_1944}; ${ANSON_1945}, the boats under the cranes`, what: 'boat' }, capsule: [41.9, 46.4, 2.15, 3.3], z0: 37, z: 40, colour: 'boat', mirror: true },
    // The pom-pom on B turret's roof, on the centre line.
    ...pomPom(63.9, 0, 1.2, 48.5, false, `${HOWE_1944}, ${ANSON_1945} and ${KGV_1945}: an eight-barrelled mount on B turret's roof; its place on the roof estimated`),
    // The pom-poms on the upper deck abreast the bridge, one a side.
    ...pomPom(58.0, 5.3, 1.3, 24.5, true, `${ANSON_1945}: the starboard one, on the upper deck between B turret and the forward 5.25-inch turret; ${KGV_1945} shows a mount there less clearly; the port one by symmetry, and its station estimated from the photograph, which is oblique`),
    // The quadruple Bofors on the after platforms, trained aft.
    quadBofors(28.7, 1.6, 43, `${HOWE_1944} and ${ANSON_1945}: a long-barrelled mount on each side at the after end of the after superstructure; the class's data gives two quadruple 40 mm Bofors from the refit of 1944`),
  ],
  leftOut: [
    ...(kingGeorgeV.leftOut ?? []),
    { what: 'the catapult across her between the funnels, and the rails along the deck to it', at: [40.9, 48.1, -6.95, 7.4], source: REFIT_1944 },
    { what: 'the round mounting on B turret\'s roof, where the pom-pom is drawn', at: [62.6, 64.7, -1.05, 1.05], source: `${HOWE_1944}, ${ANSON_1945} and ${KGV_1945}` },
  ],
}
