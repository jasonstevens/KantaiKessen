import type { Part, ShipRecord } from '../record.ts'
import { catwalk, mast, tankLids, vents, windlass } from './cargo.ts'
import { boat } from './fittings.ts'

/** What the plan of her leaves out of her tank decks. */
const LIDS = {
  plan: 'added' as const,
  what: 'tank lids',
  source: "ONI 208-J (Revised), printed page 277: the photograph from overhead of a tanker of the Genyo Maru class, whose tanks have their lids in a row down either side of the flying bridge; San Clemente Maru's own number and places are not shown and are judged",
}

/**
 * The Japanese tankers, drawn as San Clemente Maru and San Ramon Maru (1935-37), from ONI 208-J's plan and side view of
 * them (`art/plans/README.md`). Her hull is the plan's outline by `scripts/tracePlan.ts`, run smooth past the
 * forecastle's break. Her poop, bridge, flying bridge, funnel and masts are read off the plan over a grid of hundredths
 * of her length, and her boats and derricks off the side view, whose heights are at the plan's scale. No gun is drawn:
 * neither view shows one.
 */
export const japaneseTanker: ShipRecord = {
  name: 'Japanese tanker',
  asOf: 'San Clemente Maru and San Ramon Maru, as in the manual of 1945',
  planLengthFt: 453,
  hull: [[0, 0], [0.15, 0.9], [0.5, 1.75], [1, 2.45], [2, 3.4], [3, 4.05], [4.5, 4.67], [6, 5], [8, 5.27], [10, 5.48], [12, 5.66], [16, 5.93], [20, 6.12], [25, 6.24], [35, 6.27], [60, 6.27], [74, 6.25], [79, 6.1], [84, 5.75], [88, 5.42], [90, 5.2], [92, 4.88], [94, 4.42], [95.5, 3.86], [97, 3.07], [98.3, 2.08], [99.2, 1.16], [100, 0]],
  hullZ: 8,
  parts: [
    { kind: 'deck', id: 'poop', surface: 'steel', z0: 8, z: 17, hull: { from: 0, to: 25, inset: 0.1 } },
    { kind: 'deck', id: 'tanksAft', surface: 'steel', z0: 5, z: 8, hull: { from: 25, to: 61.7, inset: 0.12 } },
    { kind: 'deck', id: 'bridgeDeck', surface: 'steel', z0: 8, z: 15, hull: { from: 61.7, to: 69.1, inset: 0.1 } },
    { kind: 'deck', id: 'tanksFore', surface: 'steel', z0: 5, z: 10, hull: { from: 69.1, to: 90, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 8, z: 20, hull: { from: 90, to: 100, inset: 0.1 } },
    // The poop house: the boat deck, cut away before the docking bridge, the boiler casing under the funnel.
    { kind: 'block', id: 'boatDeck', half: [[8.4, 0], [8.4, 1.95], [12, 1.95], [12, 5.5], [15.5, 5.75], [19.2, 5.9], [19.2, 2.4], [23.8, 2.4], [23.8, 0]], z0: 17, z: 25, colour: 'upper', receives: true },
    { kind: 'block', half: [[18.9, 0], [18.9, 2.4], [23.8, 2.4], [23.8, 0]], z0: 25, z: 28.4, colour: 'upper', receives: true },
    { kind: 'block', half: [[23.8, 0], [23.8, 3.8], [25, 3.8], [25, 0]], z0: 17, z: 22.5, colour: 'upper' },
    { kind: 'block', capsule: [8.1, 9.1, -6.15, 6.15], z0: 23, z: 26.5, colour: 'upperLight', receives: true },
    { kind: 'funnel', circle: [20.8, 0, 1.92], z: 55, blackTop: true },
    { kind: 'block', rect: [13.4, 17.4, -1.2, 1.2], z0: 25, z: 28, colour: 'upperLight' },
    { kind: 'block', rect: [9.6, 11.2, -1.5, 1.5], z0: 25, z: 29, colour: 'upperLight' },
    { kind: 'searchlight', x: 12.5, y: 0, r: 0.42, z: 34 },
    boat(13.1, 18.2, 4.6, 1.75, 25, 31.5, { sharp: true, mirror: true }),
    ...vents([[14, 2.5], [18, 2.7]], 25, 13),
    ...vents([[21, 3.6]], 17, 18),
    { kind: 'mast', x: 10.2, y: 0, legs: [], z: 44, platform: 0.15, platformZ: 43 },
    { kind: 'block', circle: [1.2, 0, 0.26], z0: 18, z: 40, colour: 'upperLight' },
    { kind: 'jib', from: [1.4, 0], to: [4.7, 0], z: 25, width: 0.22, light: true },
    { kind: 'block', rect: [5.3, 6.6, -1, 1], z0: 17, z: 20, colour: 'upper' },
    // The bridge: its house across the ship, the boat deck over it, the navigating bridge to the ship's side.
    { kind: 'block', id: 'bridgeHouse', half: [[61.7, 0], [61.7, 6.1], [68.6, 6.1], [68.6, 0]], z0: 15, z: 23.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridgeMid', rect: [62.4, 68, -2.5, 2.5], z0: 23.5, z: 34.5, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge', half: [[67.9, 0], [67.9, 6.3], [69.1, 6.3], [69.1, 0]], z0: 23.5, z: 35.5, colour: 'upper', wall: 0.16, receives: true },
    { kind: 'block', id: 'wheelhouse', rect: [63.8, 69, -1.9, 1.9], z0: 34.5, z: 39.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [66.5, 68.2, -0.9, 0.9], z0: 39.5, z: 43, colour: 'upperLight' },
    boat(62.8, 66.7, 4.6, 1.6, 23.5, 29.5, { sharp: true, mirror: true }),
    // The flying bridge from poop to bridge to forecastle, round the masts on their platforms.
    ...catwalk(25, 61.7, 8, 14),
    ...catwalk(69.1, 90, 10, 16.4),
    { kind: 'block', circle: [38.4, 0, 1.25], z0: 12.6, z: 14, colour: 'upperLight', receives: true },
    { kind: 'block', circle: [80.1, 0, 1.18], z0: 15, z: 16.4, colour: 'upperLight', receives: true },
    mast(38.4, 90, 60),
    mast(80.1, 89, 60),
    { kind: 'jib', from: [38.8, 0.7], to: [49.5, 0.9], z: 21.5, width: 0.24, light: true },
    { kind: 'jib', from: [80.4, 0.7], to: [89.4, 0.8], z: 25, width: 0.24, light: true },
    ...tankLids([28.4, 32.6, 36.4, 41.4, 45.2, 49, 52.8, 56.6], 2.9, 8).map((lid): Part => ({ ...lid, offPlan: LIDS })),
    ...tankLids([72.4, 76.2, 83.6], 2.9, 10).map((lid): Part => ({ ...lid, offPlan: LIDS })),
    ...vents([[52, 1.4]], 8, 13),
    ...vents([[85, 1.4]], 14, 9),
    ...vents([[91, 1.6]], 20, 8),
    ...windlass(94.2, 'forecastle', 20, [97.8, 1.6]),
    { kind: 'dots', on: 'forecastle', at: [[92, 3.8], [92, -3.8], [96.5, 2.5], [96.5, -2.5]], r: 0.22 },
    { kind: 'dots', on: 'poop', at: [[3.4, 3], [3.4, -3]], r: 0.22 },
  ],
}
