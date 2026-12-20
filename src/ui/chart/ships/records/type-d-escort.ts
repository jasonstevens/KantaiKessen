import type { Part, ShipRecord } from '../record.ts'

/**
 * The type D escort (kaibokan, "No. 2 type", the even-numbered boats), from ONI 222-J's sheet "Kaibokan No. 2
 * Class" of June 1945 (`art/plans/README.md`): a line plan and a shaded side view with a scale of heights to 60 feet.
 * She is the type C's hull lengthened by two metres with a single turbine for the C's diesels, its funnel moved
 * forward to stand amidships; the manual has a sheet of its own for her, so her record is traced from it and not
 * derived from the type C's. A first tracing: her hull is the plan's outline by `scripts/tracePlan.ts`; her guns,
 * deckhouses, the platform of her triple 25 mm, funnel, masts, searchlight tower and bridge are read off the plan over
 * a grid of hundredths of her length, as simple shapes, and their heights off the side view. The manual took her for
 * 260 feet over all and ruled its heights to that; she was 69.5 metres, so her heights are read at the drawing's own
 * proportions to her true length, some 12 per cent under its ruled figures. Her twelve depth charge throwers, the
 * rails' rack at her stern, her boats and her radar are left out.
 */

/** A 12 cm open mount, its small shield round its trunnions, trained as drawn. */
function twelveCm(x: number, dir: 0 | 180, z: number, length: number): Part {
  return { kind: 'gun', x, y: 0, r: 1.0, dir, length, z }
}

/** A single 25 mm, trained as drawn. */
function single25(x: number, y: number, dir: 0 | 180, z: number): Part {
  return { kind: 'gun', x, y, r: 0.45, dir, length: 1.3, z, mirror: true }
}

export const typeDEscort: ShipRecord = {
  name: 'Type D escort',
  asOf: 'as in the manual of June 1945',
  planLengthFt: 228,
  hull: [[0, 0], [0.15, 3.4], [0.5, 3.5], [1, 3.5], [2, 3.61], [3, 3.71], [5, 3.92], [7, 4.07], [10, 4.34], [14, 4.71], [18, 5.04], [22, 5.29], [26, 5.5], [30, 5.72], [35, 5.91], [40, 6.08], [45, 6.15], [50, 6.14], [55, 6.12], [60, 6.02], [65, 5.82], [70, 5.47], [75, 5.06], [80, 4.54], [84, 4.11], [88, 3.56], [91, 3.05], [94, 2.51], [96, 2.11], [98, 1.67], [99, 1.41], [99.7, 0.9], [100, 0]],
  hullZ: 5,
  parts: [
    // Her upper deck from end to end, and the forecastle from the bridge's front to the bow.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 5, z: 6.3, hull: { from: 0, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 6.3, z: 12.6, hull: { from: 72.4, to: 100, inset: 0.12 } },
    // The depth charge rails along her centre line over the stern.
    { kind: 'block', rect: [0.8, 16.6, -0.3, 0.3], z0: 6.3, z: 8, colour: 'steel' },
    // A single 25 mm each side at the stern.
    single25(4, 3.1, 180, 9.5),
    // The after 12 cm on its round platform, trained aft.
    { kind: 'tub', x: 22.5, y: 0, r: 2.85, z0: 6.3, z: 7 },
    twelveCm(22.5, 180, 11.6, 6.2),
    // The pole mainmast at the after deckhouse's end; the house, with the searchlight on its tower.
    { kind: 'mast', x: 31.6, y: 0, legs: [], z: 33.8, platform: 0.2, platformZ: 26 },
    { kind: 'block', id: 'afterHouse', rect: [31.1, 40.5, -2.55, 2.55], z0: 6.3, z: 12.5, colour: 'upper', receives: true },
    { kind: 'tub', x: 35.7, y: 0, r: 1.5, z0: 12.5, z: 18.5 },
    { kind: 'searchlight', x: 35.7, y: 0, r: 0.6, z: 20.5 },
    // The platform forward of it across her whole breadth, carrying a triple 25 mm a side.
    { kind: 'block', id: 'aaPlatform', rect: [40.5, 45.6, -5.9, 5.9], z0: 6.3, z: 13.4, colour: 'upper', receives: true },
    { kind: 'mount', rect: [42.2, 44.0, 2.4, 3.9], dir: 0, barrels: [[44.0, 2.7], [44.0, 3.15], [44.0, 3.6]], length: 1.5, z: 15.5, mirror: true },
    // The midship house from abaft the funnel to the bridge, the turbine's funnel at its after end.
    { kind: 'block', id: 'midHouse', rect: [51.3, 66.2, -2.6, 2.6], z0: 6.3, z: 9.8, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [52.0, 55.9, -1.1, 1.1], z: 23.4 },
    // The lattice foremast, its pole and radar over it.
    { kind: 'mast', x: 63.6, y: 0, legs: [[62.6, -1.2], [62.6, 1.2], [65.2, -1.2], [65.2, 1.2]], z: 46, platform: 0.8, platformZ: 33 },
    // The bridge: its block with the chamfered front, and the compass bridge over it.
    { kind: 'block', id: 'bridge1', half: [[66.2, 0], [66.2, 3.0], [71.0, 3.0], [72.4, 1.5], [72.4, 0]], z0: 6.3, z: 26.4, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[66.8, 0], [66.8, 2.2], [70.2, 2.2], [71.0, 1.2], [71.0, 0]], z0: 26.4, z: 29.3, colour: 'upperLight', receives: true },
    // The platform forward of the bridge with its single 25 mm, and a single 25 mm each side abreast it.
    { kind: 'block', id: 'gunPlatform', rect: [72.8, 76.1, -1.7, 1.7], z0: 12.6, z: 18.9, colour: 'upper', receives: true },
    { kind: 'gun', x: 74.6, y: 0, r: 0.5, dir: 0, length: 1.4, z: 20 },
    single25(73.9, 4.2, 0, 14.5),
    // The forward 12 cm in its shield on the forecastle.
    { kind: 'turret', dir: 0, half: [[80.2, 0], [80.2, 2.1], [84.5, 2.1], [84.5, 0]], barbette: [82.3, 1.4], barrels: [0], muzzle: 89.3, z0: 12.6, barbetteZ: 13.3, z: 20.8, barrelZ: 18.7, barrelWidth: 0.3 },
  ],
}
