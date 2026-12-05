/**
 * A ship's record for drawing (`record.ts`) made from her class's data, for every class not yet traced from a plan.
 * It is a likeness of her kind, not of her: the data gives her length and beam, her main turrets and where they
 * stand, her flight deck and lifts, and how many other mounts, tubes and catapults she has. Her hull's shape, her
 * bridge, deckhouses, funnels and masts, and every height, are those of her type.
 */
import type { ShipType } from '../../../sim/data/schema.ts'
import type { ShipOutline } from '../../../sim/view.ts'
import type { Part, Point, ShipRecord } from './record.ts'

export interface ShipKind {
  type: ShipType
  lengthM: number
  beamM: number
  outline: ShipOutline
}

/** The types built as merchant ships are: full in the hull, with a bridge amidships and hatches. */
const MERCHANT: ReadonlySet<ShipType> = new Set(['armedMerchantCruiser', 'cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])

/** The hull from above: a station from the stern, and how much of the half beam there. One per line, in name order. */
const HULLS = {
  merchant: [[0, 0], [0.5, 0.45], [2, 0.7], [6, 0.9], [14, 1], [78, 1], [86, 0.9], [92, 0.68], [97, 0.35], [100, 0]],
  submarine: [[0, 0], [4, 0.3], [12, 0.62], [30, 0.95], [45, 1], [62, 1], [78, 0.8], [90, 0.5], [97, 0.22], [100, 0]],
  warship: [[0, 0], [0.5, 0.3], [2, 0.5], [6, 0.72], [14, 0.9], [26, 0.99], [40, 1], [58, 1], [70, 0.93], [80, 0.78], [88, 0.58], [94, 0.36], [98, 0.15], [100, 0]],
} as const satisfies Record<string, readonly (readonly [number, number])[]>

/** What a type's ships are built like, heights in feet above the waterline. */
interface Build {
  /** Her weather deck. */
  deck: number
  planked: boolean
  /** The top of her bridge and of her funnels above the deck. */
  bridge: number
  funnel: number
  funnels: number
  /** A main gun house: half its width as a share of her half beam, and its length and its guns' in units. */
  turret: { half: number; length: number; guns: number; high: number; barrel?: number }
}

const CAPITAL: Build = { deck: 22, planked: true, bridge: 75, funnel: 58, funnels: 2, turret: { half: 0.34, length: 6, guns: 5, high: 10 } }
const CRUISER: Build = { deck: 18, planked: true, bridge: 48, funnel: 42, funnels: 2, turret: { half: 0.27, length: 3.6, guns: 3.4, high: 8, barrel: 0.24 } }
const LIGHT: Build = { deck: 12, planked: false, bridge: 26, funnel: 26, funnels: 2, turret: { half: 0.2, length: 1.9, guns: 1.9, high: 7, barrel: 0.16 } }
const ESCORT: Build = { ...LIGHT, funnels: 1 }

/** One per line, in name order. */
const BUILDS: Record<ShipType, Build> = {
  armedMerchantCruiser: { ...ESCORT, deck: 20, bridge: 30, funnel: 40 },
  battlecruiser: CAPITAL,
  battleship: CAPITAL,
  cargoShip: { ...ESCORT, deck: 18, bridge: 28, funnel: 36 },
  destroyer: LIGHT,
  escort: ESCORT,
  escortCarrier: { ...ESCORT, deck: 40, bridge: 22, funnel: 0, funnels: 0 },
  fleetCarrier: { ...CRUISER, deck: 55, bridge: 32, funnel: 46, funnels: 1 },
  heavyCruiser: CRUISER,
  lightCarrier: { ...CRUISER, deck: 45, bridge: 24, funnel: 34, funnels: 1 },
  lightCruiser: { ...CRUISER, planked: false },
  minelayer: ESCORT,
  oiler: { ...ESCORT, deck: 14, bridge: 30, funnel: 36 },
  repairShip: { ...ESCORT, deck: 18, bridge: 28, funnel: 36 },
  seaplaneCarrier: { ...CRUISER, funnels: 1 },
  seaplaneTender: { ...ESCORT, deck: 18, bridge: 28, funnel: 36 },
  submarine: { ...ESCORT, deck: 6, bridge: 16, funnel: 0, funnels: 0 },
  tender: { ...ESCORT, deck: 18, bridge: 28, funnel: 36 },
  transport: { ...ESCORT, deck: 20, bridge: 30, funnel: 40 },
}

const round = (value: number): number => Math.round(value * 100) / 100

/** A gun house's starboard half, its back first, about a centre: narrow at the back, full at the middle, cut in at the face. */
function houseOf(x: number, length: number, half: number, forward: boolean): Point[] {
  const shape: Point[] = [[0, 0.6], [0.12, 0.88], [0.3, 1], [0.7, 1], [0.9, 0.8], [1, 0.5]]
  const points = shape.map(([along, wide]): Point => [round(forward ? x - length / 2 + along * length : x + length / 2 - along * length), round(wide * half)])
  return forward ? points : points.reverse()
}

/** Aircraft parked on a flight deck: so many aft and so many forward, two abreast. */
export function deckPark(aft: number, forward: number, deck: { from: number; to: number; half: number; z: number }): Part | undefined {
  const at: Point[] = []
  const rows = (count: number, start: number, step: number): void => {
    for (let each = 0; each < count; each++) at.push([round(start + Math.floor(each / 2) * step), round((each % 2 === 0 ? -1 : 1) * deck.half * 0.5)])
  }
  rows(aft, deck.from + 6, 4.6)
  rows(forward, deck.to - 6, -4.6)
  return at.length === 0 ? undefined : { kind: 'aircraft', spanM: 12.5, at, z: deck.z + 7 }
}

/** The record of a ship of a kind. */
export function generatedRecord(ship: ShipKind): ShipRecord {
  const { outline, type } = ship
  const build = BUILDS[type]
  const half = (ship.beamM / ship.lengthM) * 50
  const shape = type === 'submarine' ? HULLS.submarine : MERCHANT.has(type) ? HULLS.merchant : HULLS.warship
  const hull = shape.map(([x, wide]): Point => [x, round(wide * half)])
  const parts: Part[] = []
  const deckZ = outline.deck ? build.deck - 28 : build.deck
  parts.push({ kind: 'deck', id: 'main', surface: build.planked ? 'planking' : 'steel', z0: Math.max(1, deckZ - 6), z: deckZ, hull: { from: 0.4, to: 99.6, inset: 0.12 } })

  if (outline.deck) {
    // The flight deck to its recorded length and width, set a little back from the bow, and an island to starboard
    // of it with her funnel.
    const length = Math.min(96, outline.deck.length * 100)
    const to = 100 - Math.max(2, (100 - length) / 2)
    const from = to - length
    const wide = Math.min(1.25, outline.deck.width) * half
    parts.push({ kind: 'deck', id: 'flight', surface: 'flight', z0: build.deck - 3, z: build.deck, poly: [[from, -wide * 0.8], [from + 2, -wide], [to - 4, -wide], [to, -wide * 0.8], [to, wide * 0.8], [to - 4, wide], [from + 2, wide], [from, wide * 0.8]] })
    for (let lift = 0; lift < outline.deck.lifts; lift++) parts.push({ kind: 'lift', on: 'flight', x: round(from + (length * (lift + 0.5)) / outline.deck.lifts), y: 0, length: 5, width: round(wide * 0.8) })
    if (build.funnels > 0) {
      parts.push({ kind: 'block', capsule: [52, 66, round(wide * 0.6), round(wide * 1.02)], z: build.deck + build.bridge * 0.5, colour: 'upper', receives: true })
      parts.push({ kind: 'block', rect: [61, 65, round(wide * 0.62), round(wide)], z: build.deck + build.bridge, colour: 'upper', receives: true })
      parts.push({ kind: 'funnel', capsule: [53.5, 59.5, round(wide * 0.68), round(wide * 0.94)], z: build.deck + build.funnel })
      parts.push({ kind: 'mast', x: 60.5, y: round(wide * 0.81), legs: [], z: build.deck + build.bridge + 45, platform: 0.5, platformZ: build.deck + build.bridge + 20 })
    } else {
      parts.push({ kind: 'block', rect: [64, 68, round(wide * 0.7), round(wide * 1.02)], z: build.deck + build.bridge, colour: 'upper', receives: true })
    }
    return { name: type, asOf: 'a likeness of her type, from her class\'s data', planLengthFt: ship.lengthM / 0.3048, hull, hullZ: Math.max(1, deckZ - 6), parts }
  }

  const centre = outline.turrets.filter(turret => turret.side === 0)
  // The space between the forward and after turrets, where everything else stands.
  const fore = 100 * (1 - (Math.max(0.12, ...centre.filter(turret => turret.station < 0.5).map(turret => turret.station)) + 0.07))
  const aft = 100 * (1 - (Math.min(0.9, ...centre.filter(turret => turret.station >= 0.5).map(turret => turret.station)) - 0.07))
  const span = Math.max(5, fore - aft)

  if (type === 'submarine') {
    parts.push({ kind: 'block', capsule: [46, 58, round(-half * 0.45), round(half * 0.45)], z0: deckZ, z: deckZ + build.bridge, colour: 'upper', receives: true })
    parts.push({ kind: 'mast', x: 53, y: 0, legs: [], z: deckZ + build.bridge + 14, platform: 0.2, platformZ: deckZ + build.bridge + 4 })
  } else if (MERCHANT.has(type)) {
    // A bridge amidships with her funnel abaft it, hatches before and abaft, and a mast with its derricks to each pair.
    for (const hatch of [19, 32, 70, 81]) parts.push({ kind: 'block', rect: [hatch, hatch + 7, round(-half * 0.45), round(half * 0.45)], z0: deckZ, z: deckZ + 3, colour: 'steel' })
    parts.push({ kind: 'block', rect: [43, 57, round(-half * 0.8), round(half * 0.8)], z0: deckZ, z: deckZ + build.bridge * 0.6, colour: 'upper', receives: true })
    parts.push({ kind: 'block', rect: [50, 57, round(-half * 0.62), round(half * 0.62)], z0: deckZ, z: deckZ + build.bridge, colour: 'upperLight', receives: true })
    parts.push({ kind: 'funnel', capsule: [44.5, 49, round(-half * 0.3), round(half * 0.3)], z: deckZ + build.funnel })
    for (const mast of [29.5, 78.5]) {
      parts.push({ kind: 'mast', x: mast, y: 0, legs: [], z: deckZ + 60, platform: 0.3, platformZ: deckZ + 40 })
      for (const to of [mast - 8, mast + 8]) parts.push({ kind: 'jib', from: [mast, 0], to: [to, round(half * 0.25)], z: deckZ + 22, width: 0.22, light: true })
    }
  } else {
    // A bridge at the fore end of that space, in tiers, with the foremast; a deckhouse at its after end with the
    // mainmast; and her funnels between them.
    const bridge = fore - span * 0.28
    parts.push({ kind: 'block', rect: [round(aft + span * 0.1), round(fore), round(-half * 0.5), round(half * 0.5)], z0: deckZ, z: deckZ + 8, colour: 'upper', receives: true })
    parts.push({ kind: 'block', half: [[round(bridge), 0], [round(bridge), round(half * 0.6)], [round(fore - span * 0.06), round(half * 0.6)], [round(fore), round(half * 0.36)], [round(fore), 0]], z0: deckZ + 8, z: deckZ + build.bridge * 0.5, colour: 'upper', receives: true })
    parts.push({ kind: 'block', half: [[round(bridge + span * 0.05), 0], [round(bridge + span * 0.05), round(half * 0.42)], [round(fore - span * 0.07), round(half * 0.42)], [round(fore - span * 0.03), round(half * 0.22)], [round(fore - span * 0.03), 0]], z0: deckZ + build.bridge * 0.5, z: deckZ + build.bridge, colour: 'upperLight', receives: true })
    parts.push({ kind: 'mast', x: round(bridge + span * 0.04), y: 0, legs: [], z: deckZ + build.bridge + 24, platform: 0.45, platformZ: deckZ + build.bridge + 14 })
    parts.push({ kind: 'block', rect: [round(aft), round(aft + span * 0.16), round(-half * 0.5), round(half * 0.5)], z0: deckZ, z: deckZ + build.bridge * 0.35, colour: 'upper', receives: true })
    parts.push({ kind: 'mast', x: round(aft + span * 0.13), y: 0, legs: [], z: deckZ + build.bridge + 10, platform: 0.3, platformZ: deckZ + build.bridge })
    const run = span * 0.5
    for (let funnel = 0; funnel < build.funnels; funnel++) {
      const middle = bridge - span * 0.06 - (run * (funnel + 0.5)) / Math.max(2, build.funnels + 1)
      const long = Math.min(5, span * 0.13)
      parts.push({ kind: 'funnel', capsule: [round(middle - long / 2), round(middle + long / 2), round(-half * 0.3), round(half * 0.3)], z: deckZ + build.funnel })
    }
    // Abaft the funnels, along the middle: torpedo mounts, guns on the centreline, catapults.
    const middle: ('catapult' | 'gun' | 'tubes')[] = [...Array<'tubes'>(Math.min(outline.centreTubes, 4)).fill('tubes'), ...Array<'gun'>(Math.min(outline.centreMounts, 4)).fill('gun'), ...Array<'catapult'>(Math.min(outline.catapults, 2)).fill('catapult')]
    middle.forEach((what, index) => {
      const x = round(aft + span * (0.18 + (0.24 * (index + 0.5)) / middle.length))
      if (what === 'tubes') parts.push({ kind: 'block', rect: [x - 0.9, x + 0.9, round(-half * 0.6), round(half * 0.6)], z0: deckZ + 8, z: deckZ + 12, colour: 'upperLight' })
      else if (what === 'gun') parts.push({ kind: 'gun', x, y: 0, dir: 180, length: 1.4, z: deckZ + 16 })
      else parts.push({ kind: 'catapult', x0: x - 3, x1: x + 3, y: 0, width: 0.8, z: deckZ + 14 })
    })
    const mounts = Math.min(outline.sideMounts, 8)
    for (let mount = 0; mount < mounts; mount++) {
      const x = round(aft + (span * (mount + 0.5)) / mounts)
      parts.push({ kind: 'tub', x, y: round(half * 0.76), r: round(Math.max(0.5, half * 0.14)), z0: deckZ, z: deckZ + 3, mirror: true })
      parts.push({ kind: 'gun', x, y: round(half * 0.76), r: round(Math.max(0.24, half * 0.07)), dir: x > 50 ? 20 : 160, length: 1.1, z: deckZ + 8, mirror: true })
    }
    const tubes = Math.min(outline.sideTubes, 4)
    for (let mount = 0; mount < tubes; mount++) {
      const x = round(aft + span * (0.3 + (0.3 * (mount + 0.5)) / tubes))
      parts.push({ kind: 'block', rect: [x - 1.6, x + 1.6, round(half * 0.5), round(half * 0.72)], z0: deckZ, z: deckZ + 4, colour: 'upperLight', mirror: true })
    }
  }

  // The main battery, laid fore or aft as she carries it at sea. Of the turrets at each end, the one nearest the
  // end stands lowest and each one behind it a step higher.
  const { turret } = build
  const placed = outline.turrets.map(each => ({ ...each, x: 100 * (1 - each.station), forward: each.station < 0.5 }))
  for (const each of placed) {
    const wide = turret.half * half * (each.barrels === 1 ? 0.75 : 1)
    if (each.side !== 0) {
      const y = each.side * half * 0.6
      parts.push({ kind: 'mount', rect: [round(each.x - turret.length / 2), round(each.x + turret.length / 2), round(y - wide), round(y + wide)], dir: each.forward ? 0 : 180, barrels: [[round(each.x + (each.forward ? 1 : -1) * turret.length * 0.5), round(y)]], length: turret.guns, z: deckZ + 9 })
      continue
    }
    const step = placed.filter(other => other.side === 0 && other.forward === each.forward && (each.forward ? other.x > each.x : other.x < each.x)).length
    const z0 = deckZ + step * turret.high
    const house = houseOf(each.x, turret.length, wide, each.forward)
    const face = each.forward ? each.x + turret.length / 2 : each.x - turret.length / 2
    const gap = (wide * 1.17) / each.barrels
    parts.push({
      kind: 'turret',
      dir: each.forward ? 0 : 180,
      half: house,
      barbette: [round(each.x), round(wide * 0.9)],
      barrels: Array.from({ length: each.barrels }, (_, barrel) => round((barrel - (each.barrels - 1) / 2) * gap)),
      muzzle: round(face + (each.forward ? turret.guns : -turret.guns)),
      z0: deckZ,
      barbetteZ: z0 + 2,
      z: z0 + turret.high,
      barrelZ: z0 + turret.high * 0.6,
      ...(turret.barrel !== undefined && { barrelWidth: turret.barrel }),
    })
  }
  return { name: type, asOf: 'a likeness of her type, from her class\'s data', planLengthFt: ship.lengthM / 0.3048, hull, hullZ: Math.max(1, deckZ - 6), parts }
}
