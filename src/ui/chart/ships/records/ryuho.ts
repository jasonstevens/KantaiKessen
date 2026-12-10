import type { Part, Point, ShipRecord } from '../record.ts'

/**
 * Ryuho, from Plate VII, "Ryuho (CVL) Damage", of the US Naval Technical Mission to Japan's report S-06-1, "Reports
 * of Damage to Japanese Warships" (15 December 1945; public domain; `art/plans/README.md`): her plan and side view
 * in plain outline, as the mission surveyed her in 1945, with her flight deck as lengthened in 1944. The
 * fold-out was scanned in two halves, each a little askew; they are levelled on the drawing's own long lines (the
 * keel and flight deck in the side view, the deck's parallel edges in the plan) and joined on the forward lift's
 * edge and the sponsons either side of it, and the damage plotted on them (bombs, rockets, bulged and split plating,
 * flooding, their labels) is painted out. The plate is marked "not to scale", so it is fitted to her length overall of
 * 707.5 feet (215.65 m); its proportions hold: its flight deck comes out 75 feet wide, against her recorded 23 m.
 * Checked against ONI 222-J's provisional plan of her (June 1945), which agrees in the deck's outline, the lifts'
 * places and the after lift's cut corners, and draws the forward 12.7 cm sponsons where the plate does.
 *
 * A full tracing of all the plate draws from overhead: the flight deck's edge, read off its pixels at stations along
 * her, the mean of its two sides (the plate's forward taper leans a little to port); the two lifts, the after one
 * with its after corners cut off as drawn; the two sponsons beside the forward lift; and her round stern and stem
 * beyond the deck's ends. Under the deck the plate draws nothing in plan, so the hull there is her recorded beam of
 * 19.6 m. Heights from the side view, at 3.77 pixels to the foot, from the waterline the plate marks. The 12.7 cm
 * mounts the plate leaves empty and the after sponsons it draws only in its side view are added (`offPlan`); what
 * its side view draws that can't be seen from overhead is listed (`leftOut`).
 */

/** The sponson for a twin 12.7 cm mount, its starboard one, as the plate draws the forward pair: from x to x. */
function sponson(x0: number, x1: number): Point[] {
  const cut = (x1 - x0) * 0.215
  return [[x0, 5.3], [x0, 5.85], [x0 + cut, 7.52], [x1 - cut, 7.52], [x1, 5.85], [x1, 5.3]]
}

/** A twin 12.7 cm mount trained out on its sponson, as her written armament has it: its middle at x. */
function twin(x: number, z: number, offPlan: Part['offPlan']): Part {
  return { kind: 'mount', offPlan, rect: [x - 0.9, x + 0.9, 5.7, 6.9], dir: 90, barrels: [[x - 0.28, 6.9], [x + 0.28, 6.9]], length: 1.3, z, mirror: true }
}

const ARMAMENT = 'her written armament of four twin 12.7 cm mounts, one in each sponson; the plate draws the sponsons empty'

export const ryuho: ShipRecord = {
  name: 'Ryuho',
  asOf: 'as surveyed in 1945, her flight deck lengthened in 1944',
  planLengthFt: 707.5,
  // Her round stern and stem as the plate draws them beyond the flight deck's ends; between, under the deck, her beam.
  hull: [
    [0, 0], [0.08, 0.7], [0.34, 1.25], [0.71, 1.84], [1.28, 2.35], [1.84, 2.69], [2.41, 2.87], [2.6, 2.95],
    [6, 3.9], [10.3, 4.5], [62, 4.54], [72, 4.3], [80, 3.7], [88, 2.8], [94, 2.0],
    [98.27, 1.3], [98.61, 1.22], [98.99, 1.05], [99.36, 0.88], [99.74, 0.6], [100, 0],
  ],
  // Her upper deck at the stern, 9 feet up in the side view.
  hullZ: 9,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 9, z: 10, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangar under the flight deck, from the structure at the stern to its forward end at 80.2, where the side
    // view draws a bulkhead; forward of it the deck under the flight deck's overhang, 17 feet up, and the forecastle
    // stepping down at 88.3 to 11 to 15 feet at the stem.
    { kind: 'block', half: [[2.8, 0], [2.8, 3.0], [6, 3.9], [10.3, 4.5], [62, 4.54], [72, 4.3], [80.2, 3.68], [80.2, 0]], z0: 10, z: 37, colour: 'upper' },
    { kind: 'deck', id: 'fore', surface: 'steel', z0: 10, z: 17, hull: { from: 80.2, to: 88.3, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 10, z: 13, hull: { from: 88.3, to: 100, inset: 0.1 } },
    // The sponsons beside the forward lift, port and starboard, their platforms 23 to 26.5 feet up in the side view,
    // and the after pair the side view draws at 19 to 21.5 per cent, under the deck's edge in the plan.
    { kind: 'block', poly: sponson(55.37, 59.51), z0: 22.8, z: 26.5, colour: 'steel', receives: true, mirror: true },
    twin(57.44, 30, { plan: 'added', source: ARMAMENT }),
    {
      kind: 'block',
      offPlan: { plan: 'added', source: "the plate's side view, which draws a sponson like the forward pair's at 19 to 21.5 per cent, 20 to 24 feet up; its plan draws none past the deck's edge", what: 'the after sponsons' },
      poly: sponson(18.18, 22.32),
      z0: 20,
      z: 23.9,
      colour: 'steel',
      receives: true,
      mirror: true,
    },
    twin(20.25, 27.5, { plan: 'added', source: ARMAMENT }),
    // The flight deck: its after end at 2.6, widening to its full breadth at 10.3, its sides parallel to 58.6 and
    // tapering to its forward end at 98.3; 37 to 39.4 feet up.
    {
      kind: 'deck',
      id: 'flight',
      surface: 'flight',
      z0: 37,
      z: 39.4,
      half: [[2.59, 0], [2.59, 3.74], [5.97, 4.45], [10.3, 5.31], [58.6, 5.3], [64.22, 5.16], [68.0, 4.98], [71.74, 4.77], [79.26, 4.13], [86.78, 3.47], [94.29, 2.84], [98.28, 2.51], [98.28, 0]],
    },
    // The lifts: the after one with its after corners cut off, as the plate (and ONI 222-J) draws it.
    { kind: 'lift', on: 'flight', x: 13.95, y: 0.02, length: 6.6, width: 5.51, poly: [[10.65, -1.8], [13.87, -2.73], [17.25, -2.73], [17.25, 2.78], [13.87, 2.78], [10.65, 1.8]] },
    { kind: 'lift', on: 'flight', x: 53.52, y: -0.08, length: 6.52, width: 5.6 },
  ],
  leftOut: [
    {
      what: "the masts the side view draws at the deck's edge (a lowered one at 12 to 15.5 per cent, and others at 25, 39 and 70), which the plan doesn't place to either side",
      at: [11.5, 75, -5.5, 5.5],
      source: 'the plate, which draws them only in its side view: too fine to place from overhead',
    },
    {
      what: "what the side view draws under the flight deck, hidden by it from overhead: the structure at her stern, the hangar deck, the galleries and the sponsons' brackets along her side, and the pillars under the deck forward of the hangar",
      at: [2.6, 98.3, -5.3, 5.3],
      source: 'the flight deck over them',
    },
  ],
}
