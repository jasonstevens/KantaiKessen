import type { ShipRecord } from '../record.ts'

/**
 * Ryuho, from the outline plan of her on the "Zuiho class" sheet of ONI 222-J of June 1945
 * (`art/plans/README.md`), which says it "should be regarded as provisional". The plan is an outline and
 * little more: her flight deck's edge and round-down, two lifts, the sponsons along her sides and her bow are
 * read off it over a grid of hundredths of her length; the hull under the deck is her recorded beam. It draws
 * no funnel, so she has none here, and the twin 5-inch mounts on her four large sponsons are added
 * (`offPlan`). Heights are from the side view beside it, which is Zuiho's.
 */
export const ryuho: ShipRecord = {
  name: 'Ryuho',
  asOf: "as on the Office of Naval Intelligence's sheet of June 1945",
  planLengthFt: 707,
  hull: [[0, 0], [1, 2], [4, 3.5], [10, 4.2], [30, 4.5], [62, 4.5], [76, 3.9], [88, 2.8], [96.4, 1.7], [98.5, 1], [100, 0]],
  hullZ: 24,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 24, z: 27, hull: { from: 0, to: 100, inset: 0.1 } },
    // The hangar's sides, under the flight deck.
    { kind: 'block', half: [[5, 0], [5, 3.7], [10, 4.2], [62, 4.5], [76, 3.9], [86, 3], [86, 0]], z0: 27, z: 38, colour: 'upper' },
    // The sponsons along the deck's edges, the four large ones with her twin 5-inch mounts.
    { kind: 'tub', x: 10.6, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 14.5, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 30, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 33.5, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 37, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 40.3, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 45, y: -6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 51.5, y: -6.7, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 64.6, y: -6.7, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 67, y: -6.9, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 71, y: -7, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 14.5, y: 6.4, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 30, y: 6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 33.5, y: 6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 36.8, y: 6.6, r: 1, z0: 34, z: 40 },
    { kind: 'tub', x: 41.4, y: 6.4, r: 0.6, z0: 34, z: 40 },
    { kind: 'tub', x: 46.5, y: 6.6, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 52, y: 6.6, r: 0.9, z0: 34, z: 40 },
    { kind: 'tub', x: 67.3, y: 6.5, r: 1.2, z0: 34, z: 40 },
    { kind: 'tub', x: 70.5, y: 6.2, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 73.5, y: 6.2, r: 0.8, z0: 34, z: 40 },
    { kind: 'tub', x: 19.4, y: 6.3, r: 1.5, z0: 32, z: 39, mirror: true },
    { kind: 'mount', offPlan: { plan: 'added', source: 'her written armament: a twin 5-inch mount in each sponson the plan draws empty' }, rect: [18.7, 20.1, 5.7, 7.0], dir: 90, barrels: [[19.1, 7.0], [19.7, 7.0]], length: 1.3, z: 45, mirror: true },
    { kind: 'tub', x: 60, y: 6.5, r: 1.5, z0: 32, z: 39, mirror: true },
    { kind: 'mount', offPlan: { plan: 'added', source: 'her written armament: a twin 5-inch mount in each sponson the plan draws empty' }, rect: [59.3, 60.7, 5.9, 7.2], dir: 90, barrels: [[59.7, 7.2], [60.3, 7.2]], length: 1.3, z: 45, mirror: true },
    // The flight deck, with the round-down at its after end, tapering to its forward edge short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 38, z: 42, half: [[2, 0], [2, 4.5], [6.5, 5.6], [6.5, 5.8], [71, 5.75], [81, 4.3], [96.4, 2.4], [96.4, 0]] },
    { kind: 'lift', on: 'flight', x: 12.7, y: -0.1, length: 6.2, width: 6.1 },
    { kind: 'lift', on: 'flight', x: 55.8, y: -0.1, length: 6.2, width: 6 },
  ],
}
