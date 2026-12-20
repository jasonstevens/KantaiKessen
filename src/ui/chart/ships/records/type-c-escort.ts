import type { Part, ShipRecord } from '../record.ts'

/**
 * The type C escort (kaibokan, "No. 1 type", the odd-numbered boats), from ONI 222-J's sheet "Kaibokan No. 1
 * Class" of June 1945 (`art/plans/README.md`): a line plan and a shaded side view with a scale of heights to 60 feet.
 * A first tracing: her hull is the plan's outline by `scripts/tracePlan.ts`; her guns, deckhouses, the platform of
 * her triple 25 mm, funnel, masts, searchlight tower and bridge are read off the plan over a grid of hundredths of her
 * length, as simple shapes, and their heights off the side view. Her twelve depth charge throwers, the rails' rack at
 * her stern, her boats and her radar are left out. The manual draws her a little broad (29.5 feet against her 8.4
 * metres): the record keeps its proportions.
 */

/** A 12 cm open mount, its small shield round its trunnions, trained as drawn. */
function twelveCm(x: number, dir: 0 | 180, z: number, length: number): Part {
  return { kind: 'gun', x, y: 0, r: 1.0, dir, length, z }
}

/** A single 25 mm, trained as drawn. */
function single25(x: number, y: number, dir: 0 | 180, z: number): Part {
  return { kind: 'gun', x, y, r: 0.45, dir, length: 1.3, z, mirror: true }
}

export const typeCEscort: ShipRecord = {
  name: 'Type C escort',
  asOf: 'as in the manual of June 1945',
  planLengthFt: 221.5,
  hull: [[0, 0], [0.15, 2.9], [0.5, 3.0], [1, 3.1], [2, 3.28], [3, 3.49], [5, 3.78], [7, 4.13], [10, 4.54], [14, 5.0], [18, 5.41], [22, 5.74], [26, 6.0], [30, 6.21], [35, 6.43], [40, 6.56], [45, 6.65], [50, 6.67], [55, 6.65], [60, 6.58], [65, 6.43], [70, 6.21], [75, 5.93], [80, 5.5], [84, 5.0], [88, 4.36], [91, 3.8], [94, 3.12], [96, 2.54], [98, 1.95], [99, 1.57], [99.7, 1.0], [100, 0]],
  hullZ: 6,
  parts: [
    // Her upper deck from end to end, without sheer or camber, and the forecastle from the bridge's front to the bow.
    { kind: 'deck', id: 'upper', surface: 'steel', z0: 6, z: 7.5, hull: { from: 0, to: 100, inset: 0.12 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: 7.5, z: 13.5, hull: { from: 67.3, to: 100, inset: 0.12 } },
    // The depth charge rails along her centre line over the stern.
    { kind: 'block', rect: [0.8, 18.8, -0.35, 0.35], z0: 7.5, z: 9, colour: 'steel' },
    // A single 25 mm each side at the stern.
    single25(5, 2.75, 180, 10.5),
    // The after 12 cm on its round platform, trained aft.
    { kind: 'tub', x: 26.9, y: 0, r: 3.7, z0: 7.5, z: 8.2 },
    twelveCm(26.9, 180, 12.8, 7.8),
    // The hatch forward of it, and the pole mainmast.
    { kind: 'block', rect: [32.8, 34.3, -1.8, 1.8], z0: 7.5, z: 9.9, colour: 'steel' },
    { kind: 'mast', x: 34.7, y: 0, legs: [], z: 37.4, platform: 0.2, platformZ: 30 },
    // The after deckhouse, and the platform forward of it across her whole breadth, carrying a triple 25 mm a side.
    { kind: 'block', id: 'afterHouse', rect: [35.2, 40, -3.3, 3.3], z0: 7.5, z: 13.4, colour: 'upper', receives: true },
    { kind: 'block', id: 'aaPlatform', half: [[39.9, 0], [39.9, 3.6], [41.9, 6.0], [45.2, 6.0], [47.1, 3.6], [47.1, 0]], z0: 7.5, z: 14.7, colour: 'upper', receives: true },
    { kind: 'mount', rect: [42.4, 43.9, 3.1, 4.5], dir: 0, barrels: [[43.9, 3.35], [43.9, 3.8], [43.9, 4.25]], length: 1.5, z: 16.5, mirror: true },
    // The diesels' low funnel, its oval casing at the platform's after end.
    { kind: 'funnel', oval: [40.4, 43.6, -1.0, 1.0], z: 24.6 },
    // The low midship house from the platform to the bridge, with the searchlight on its tower.
    { kind: 'block', id: 'midHouse', rect: [47.1, 60.4, -3.2, 3.2], z0: 7.5, z: 9.9, colour: 'upper', receives: true },
    { kind: 'tub', x: 51.4, y: 0, r: 1.4, z0: 9.9, z: 18.5 },
    { kind: 'searchlight', x: 51.4, y: 0, r: 0.6, z: 20.5 },
    // The lattice foremast, its platform and walkway to the bridge at about 24 feet, its pole and radar over them.
    { kind: 'block', half: [[56.6, 0], [56.6, 2.0], [57.6, 3.0], [60.4, 3.0], [60.4, 0]], z0: 22.8, z: 23.8, colour: 'steel' },
    { kind: 'mast', x: 57.6, y: 0, legs: [[56.4, -1.3], [56.4, 1.3], [59.2, -1.3], [59.2, 1.3]], z: 51.5, platform: 0.8, platformZ: 34 },
    // The bridge: its block with the chamfered front, the compass bridge and the director over it.
    { kind: 'block', id: 'bridge1', half: [[60.4, 0], [60.4, 3.4], [65.4, 3.4], [67.3, 1.6], [67.3, 0]], z0: 7.5, z: 29, colour: 'upper', receives: true },
    { kind: 'block', id: 'bridge2', half: [[60.8, 0], [60.8, 2.4], [64.6, 2.4], [65.6, 1.2], [65.6, 0]], z0: 29, z: 33, colour: 'upperLight', receives: true },
    // The platform forward of the bridge with its single 25 mm, and a single 25 mm each side abreast it.
    { kind: 'block', id: 'gunPlatform', rect: [67.8, 71.2, -1.3, 1.3], z0: 13.5, z: 21, colour: 'upper', receives: true },
    { kind: 'gun', x: 70, y: 0, r: 0.5, dir: 0, length: 1.4, z: 22 },
    single25(68.8, 5.3, 0, 15.5),
    // The forward 12 cm in its shield on the forecastle.
    { kind: 'turret', dir: 0, half: [[76.2, 0], [76.2, 2.45], [81.7, 2.45], [81.7, 0]], barbette: [79, 1.6], barrels: [0], muzzle: 87.4, z0: 13.5, barbetteZ: 14.3, z: 23.2, barrelZ: 20.8, barrelWidth: 0.3 },
  ],
}
