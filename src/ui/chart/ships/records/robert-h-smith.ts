import type { Part, ShipRecord } from '../record.ts'
import { allenMSumner } from './allen-m-sumner.ts'
import { fittings } from './fittings.ts'

/**
 * The Robert H. Smith class, the twelve Allen M. Sumners finished as light minelayers: the Sumners' record
 * (`allen-m-sumner.ts`) with their conversion made from the Navy Yard, Boston's, plan for DM-23 to DM-34 (1945; US
 * Navy, public domain, <https://archive.org/details/dm23gad1945>), a line plan and side view of their decks at a
 * quarter of an inch to the foot from the stern to the bridge. The torpedo tubes are gone; two mine tracks run along each
 * side of the main deck from abreast the bridge to the stern; the depth charge racks are brought in between them and
 * splayed; four depth charge throwers stand on the after deckhouse; and life rafts are slung over the tracks. The
 * mounts the plan shows where the Sumners' sheet draws them (the third gun house, the quadruple and twin 40 mm) fall
 * on that sheet's within a tenth of a hundredth of her length, so the hull and the rest are the Sumners'.
 */
const f = fittings(376.5)
const source = 'the Navy Yard, Boston\'s, "DD692 Class, Conversion to DM, Arrangement", 1945 (<https://archive.org/details/dm23gad1945>)'
const added = (what: string) => ({ plan: 'added', source, what }) as const

/** The Sumners' parts the conversion took off: both banks of tubes with their trainers, the racks, the fantail's 20 mm. */
const gone = (p: Part): boolean =>
  ('id' in p && (p.id === 'tubes1' || p.id === 'tubes2' || p.id === 'stern20'))
  || (p.kind === 'tub' && p.y === 0 && p.r === 0.85)
  || (p.kind === 'block' && p.rect !== undefined && p.rect[0] === 0.2)
  || (p.kind === 'gun' && p.x === 7.5)

/** The mine tracks' two rails, their distance from her centre line by station, off the plan. */
const RAILS: readonly (readonly [number, number])[][] = [
  [[0.4, 2.85], [8, 3.24], [21.8, 3.6], [29.5, 4.06], [64, 4.06]],
  [[1.9, 3.38], [8, 3.75], [21.8, 4.33], [29.5, 4.78], [55, 4.78], [64, 4.5]],
]

const what = 'mine tracks'
const rails: Part[] = RAILS.flatMap(rail => rail.slice(1).flatMap(([x1, y1], i): Part[] => {
  const [x0, y0] = rail[i]!
  // The after deck ends at station 30; the rails after it lie on it, the rest on the deck amidships.
  const z = x1 <= 30 ? 10.6 : 13.6
  return [-1, 1].map((side): Part => ({ kind: 'jib', from: [x0, side * y0], to: [x1, side * y1], z, width: 0.13, casts: false, offPlan: added(what) }))
}))

export const robertHSmith: ShipRecord = {
  ...allenMSumner,
  name: 'Robert H. Smith class',
  asOf: 'as converted to light minelayers, 1944-45',
  parts: [
    ...allenMSumner.parts.filter(p => !gone(p)),
    ...rails,
    // The depth charge racks, brought in between the tracks and splayed.
    { kind: 'block', poly: [[0.2, 1.15], [3.2, 0.78], [3.2, 1.56], [0.2, 1.92]], z0: 10, z: 12.8, colour: 'steel', mirror: true, offPlan: added('depth charge racks moved inboard') },
    // The four throwers and their loaders on the after deckhouse, in the after tubes' place.
    ...[21.3, 23.7].flatMap((x): Part[] => [
      { kind: 'block', circle: [x, 0.67, 0.24], z0: 18.5, z: 21.5, colour: 'upperLight', mirror: true, offPlan: added('depth charge throwers') },
      { kind: 'block', poly: [[x - 0.3, 1.2], [x + 0.2, 1.2], [x + 0.2, 0.6], [x + 0.75, 0.6], [x + 0.75, 1.72], [x - 0.3, 1.72]], z0: 18.5, z: 20.5, colour: 'steel', mirror: true, offPlan: added('depth charge loaders') },
    ]),
    // Life rafts slung over the tracks, and the whaleboat on the port side.
    ...[
      ...f.float(31.1, 4.45, 20, 12, 3.6),
      ...f.float(26, -4.25, 20, 5.5, 7.5),
      ...f.float(54.7, 4.6, 22, 8, 3.6, { mirror: true }),
      ...f.boat(39.2, -3.6, 20, 26, 7),
    ].map((p): Part => ({ ...p, offPlan: added('rafts and whaleboat') })),
  ],
}
