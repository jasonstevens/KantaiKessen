import type { ShipRecord } from '../record.ts'

/**
 * Ryujo, from the shaded plan and side view on her sheet in ONI 41-42 of November 1942
 * (`art/plans/README.md`). Her flight deck's edge, its three painted stripes, the sponsons of her twin 5-inch
 * mounts and light guns, the two funnels trunked out to starboard, the bridge under the deck's forward edge
 * and her bow are read off the plan over a grid of hundredths of her length; the hull under the deck is her
 * recorded waterline beam. The painting's two sides differ a little forward, and the deck here is the mean of
 * them. The plan dashes in her lifts too faintly to place, so none are drawn, nor the circle painted on her
 * deck. Heights are from the side view's scale.
 */
export const ryujo: ShipRecord = {
  name: 'Ryujo',
  asOf: "as on the Office of Naval Intelligence's sheet of November 1942",
  planLengthFt: 553.7,
  hull: [[0, 0], [1, 2], [4, 3.6], [8, 4.6], [14, 5.3], [25, 5.6], [62, 5.6], [75, 5.1], [84, 4.3], [88.5, 3.95], [90, 3.25], [94, 2.2], [97, 1.2], [100, 0]],
  hullZ: 20,
  parts: [
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 20, z: 23, hull: { from: 0, to: 100, inset: 0.1 } },
    // The two hangars' sides, under the flight deck, and the bridge across their forward end.
    { kind: 'block', half: [[3, 0], [3, 3.4], [14, 5.3], [62, 5.6], [76, 5], [80, 4.6], [80, 0]], z0: 23, z: 41, colour: 'upper' },
    { kind: 'block', id: 'bridge', half: [[80, 0], [80, 6.2], [84, 6.2], [84.6, 5.2], [87.4, 4.6], [87.4, 0]], z0: 23, z: 40, colour: 'upperLight', receives: true },
    // The sponsons of her twin 5-inch mounts, three to port and two to starboard, and of her light guns.
    { kind: 'tub', x: 42.5, y: -7.4, r: 1.6, z0: 30, z: 37 },
    { kind: 'mount', rect: [41.7, 43.3, -8.2, -6.8], dir: 270, barrels: [[42.2, -8.2], [42.8, -8.2]], length: 1.4, z: 43 },
    { kind: 'tub', x: 54.5, y: -7.6, r: 1.6, z0: 30, z: 37 },
    { kind: 'mount', rect: [53.7, 55.3, -8.4, -7], dir: 270, barrels: [[54.2, -8.4], [54.8, -8.4]], length: 1.4, z: 43 },
    { kind: 'tub', x: 66.5, y: -7.6, r: 1.6, z0: 30, z: 37 },
    { kind: 'mount', rect: [65.7, 67.3, -8.4, -7], dir: 270, barrels: [[66.2, -8.4], [66.8, -8.4]], length: 1.4, z: 43 },
    { kind: 'tub', x: 59, y: 8, r: 1.6, z0: 30, z: 37 },
    { kind: 'mount', rect: [58.2, 59.8, 7.4, 8.8], dir: 90, barrels: [[58.7, 8.8], [59.3, 8.8]], length: 1.4, z: 43 },
    { kind: 'tub', x: 66.8, y: 8, r: 1.6, z0: 30, z: 37 },
    { kind: 'mount', rect: [66, 67.6, 7.4, 8.8], dir: 90, barrels: [[66.5, 8.8], [67.1, 8.8]], length: 1.4, z: 43 },
    { kind: 'tub', x: 14, y: 6.3, r: 1.2, z0: 32, z: 39, mirror: true },
    { kind: 'tub', x: 22.4, y: 6.5, r: 1.2, z0: 32, z: 39, mirror: true },
    { kind: 'tub', x: 48.6, y: 6.9, r: 0.9, z0: 32, z: 39 },
    { kind: 'tub', x: 70.5, y: 7.2, r: 0.6, z0: 32, z: 39 },
    { kind: 'tub', x: 73.5, y: 7.3, r: 0.6, z0: 32, z: 39 },
    { kind: 'tub', x: 76.4, y: 7.2, r: 0.9, z0: 32, z: 39, mirror: true },
    // Her two funnels, trunked out of the starboard side below the deck.
    { kind: 'funnel', capsule: [38.4, 40.6, 6.4, 8.2], z: 38, grating: true },
    { kind: 'funnel', capsule: [42.6, 46, 6.4, 8.4], z: 38, grating: true },
    // The flight deck, square at the stern and narrowing to its forward edge short of the bow.
    { kind: 'deck', id: 'flight', surface: 'flight', z0: 41, z: 46, half: [[0, 0], [0, 5], [4, 5], [4, 5.5], [15, 6.05], [50, 6], [72, 5.95], [76, 5.6], [80, 5.15], [85, 4.8], [88.2, 4.55], [88.2, 0]] },
    { kind: 'stripes', on: 'flight', from: 4, to: 88.2, y: [-1.8, 0.1, 1.8] },
    // Two of her light masts, to port.
    { kind: 'mast', x: 39.2, y: -6.4, legs: [], z: 85, platform: 0.2, platformZ: 70 },
    { kind: 'mast', x: 79.8, y: -6.2, legs: [], z: 85, platform: 0.2, platformZ: 70 },
  ],
}
