/**
 * A ship's record for drawing (`record.ts`) made from her class's data, for every class not yet traced from a plan.
 * It is a likeness of her kind, not of her: the data gives her length and beam, her main turrets and where they
 * stand, her flight deck and lifts, and how many other mounts, tubes and catapults she has. Her hull's shape, her
 * bridge, deckhouses, funnels and masts, and every height, are those of her type, laid out by simple rules for it:
 * a submarine's casing and conning tower, a destroyer's or escort's forecastle, bridge, funnels and depth charges,
 * a cargo ship's wells, hatches and derricks, a tanker's catwalk and engines aft, a fleet oiler's guns at both ends
 * and fuelling rigs, a liner's long superstructure.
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
/** The small warships: a forecastle, a bridge at its break, a funnel or two, and depth charges or mines aft. */
const SMALL: ReadonlySet<ShipType> = new Set(['destroyer', 'escort', 'minelayer'])

/** The hull from above: a station from the stern, and how much of the half beam there. One per line, in name order. */
const HULLS = {
  merchant: [[0, 0], [0.5, 0.45], [2, 0.7], [6, 0.9], [14, 1], [78, 1], [86, 0.9], [92, 0.68], [97, 0.35], [100, 0]],
  small: [[0, 0], [0.2, 0.6], [2, 0.78], [6, 0.9], [14, 0.97], [26, 1], [58, 1], [70, 0.94], [80, 0.8], [88, 0.6], [94, 0.38], [98, 0.15], [100, 0]],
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
  const shape = type === 'submarine' ? HULLS.submarine : MERCHANT.has(type) ? HULLS.merchant : SMALL.has(type) ? HULLS.small : HULLS.warship
  const hull = shape.map(([x, wide]): Point => [x, round(wide * half)])
  if (!outline.deck) {
    if (type === 'submarine') return submarineRecord(ship, hull, half)
    if (MERCHANT.has(type)) return merchantRecord(ship, build, hull, half)
    if (SMALL.has(type)) return smallRecord(ship, build, hull, half)
  }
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

  mainBattery(parts, outline, build.turret, half, () => deckZ)
  return { name: type, asOf: 'a likeness of her type, from her class\'s data', planLengthFt: ship.lengthM / 0.3048, hull, hullZ: Math.max(1, deckZ - 6), parts }
}

/** The main battery, laid fore or aft as she carries it at sea, on the deck at each turret's station. */
function mainBattery(parts: Part[], outline: ShipOutline, turret: Build['turret'], half: number, deckAt: (x: number) => number): void {
  // Of the turrets at each end, the one nearest the end stands lowest and each one behind it a step higher.
  const placed = outline.turrets.map(each => ({ ...each, x: 100 * (1 - each.station), forward: each.station < 0.5 }))
  for (const each of placed) {
    const wide = turret.half * half * (each.barrels === 1 ? 0.75 : 1)
    if (each.side !== 0) {
      const y = each.side * half * 0.6
      parts.push({ kind: 'mount', rect: [round(each.x - turret.length / 2), round(each.x + turret.length / 2), round(y - wide), round(y + wide)], dir: each.forward ? 0 : 180, barrels: [[round(each.x + (each.forward ? 1 : -1) * turret.length * 0.5), round(y)]], length: turret.guns, z: deckAt(each.x) + 9 })
      continue
    }
    const step = placed.filter(other => other.side === 0 && other.forward === each.forward && (each.forward ? other.x > each.x : other.x < each.x)).length
    const z0 = deckAt(each.x) + step * turret.high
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
      z0: deckAt(each.x),
      barbetteZ: z0 + 2,
      z: z0 + turret.high,
      barrelZ: z0 + turret.high * 0.6,
      ...(turret.barrel !== undefined && { barrelWidth: turret.barrel }),
    })
  }
}

const LIKENESS = 'a likeness of her type, from her class\'s data'

/** Units of her length to so many metres. */
const metresOf = (lengthM: number) => (metres: number): number => round((metres / lengthM) * 100)

/** Guns on the centreline outside the main turrets, each on its low round platform, trained fore or aft. */
function deckGun(parts: Part[], m: (metres: number) => number, x: number, z: number, dir: number): void {
  parts.push({ kind: 'block', circle: [round(x), 0, m(1.3)], z0: z, z: z + 2, colour: 'steel', receives: true })
  parts.push({ kind: 'gun', x: round(x), y: 0, r: m(0.6), dir, length: m(3.8), z: z + 7 })
}

/** Her lighter guns along her sides between two stations, each in its tub, port and starboard. */
function sideGuns(parts: Part[], m: (metres: number) => number, count: number, from: number, to: number, y: number, z: number): void {
  const mounts = Math.min(count, 8)
  for (let mount = 0; mount < mounts; mount++) {
    const x = round(from + ((to - from) * (mount + 0.5)) / mounts)
    parts.push({ kind: 'tub', x, y: round(y), r: m(1.3), z0: z, z: z + 3, mirror: true })
    parts.push({ kind: 'gun', x, y: round(y), r: m(0.55), dir: x > 50 ? 20 : 160, length: m(3), z: z + 7, mirror: true })
  }
}

/**
 * A submarine: her narrow casing deck along the top of her hull, her conning tower's fairwater about two fifths of
 * her length from the bow with the bridge at its fore end and the periscope standards rising from it, and her deck
 * guns on the casing where her class's data places them (`stations`), and otherwise the first before the fairwater
 * and any second abaft it.
 */
function submarineRecord(ship: ShipKind, hull: Point[], half: number): ShipRecord {
  const { lengthM, outline } = ship
  const m = metresOf(lengthM)
  const casing = 7
  const wide = Math.min(half * 0.34, m(1.5))
  const parts: Part[] = [{ kind: 'deck', id: 'casing', surface: 'steel', z0: 2, z: casing, half: [[3, 0], [3, round(wide * 0.5)], [9, round(wide)], [84, round(wide)], [93, round(wide * 0.6)], [98, 0]] }]
  // The fairwater, its after end stepped down to the gun platform abaft the bridge.
  const long = m(Math.max(9, lengthM * 0.14))
  const aft = round(60 - long / 2)
  const fore = round(60 + long / 2)
  const fair = Math.min(half * 0.5, m(2.1))
  parts.push({ kind: 'block', half: [[aft, 0], [aft, round(fair * 0.6)], [round(aft + long * 0.15), round(fair)], [round(aft + long * 0.4), round(fair)], [round(aft + long * 0.4), 0]], z0: casing, z: 14, colour: 'upper', receives: true })
  parts.push({ kind: 'block', half: [[round(aft + long * 0.35), 0], [round(aft + long * 0.35), round(fair)], [round(fore - long * 0.2), round(fair)], [round(fore - long * 0.05), round(fair * 0.7)], [fore, 0]], z0: casing, z: 19, colour: 'upper', receives: true })
  // The bridge's screen round its fore end.
  parts.push({ kind: 'block', half: [[round(fore - long * 0.32), 0], [round(fore - long * 0.32), round(fair * 0.85)], [round(fore - long * 0.15), round(fair * 0.85)], [round(fore - long * 0.07), round(fair * 0.5)], [round(fore - long * 0.05), 0]], z0: 19, z: 21, colour: 'upperLight', receives: true })
  // Two periscope standards in line, the after one the shorter, with their heads.
  for (const [x, z] of [[round(fore - long * 0.42), 36], [round(fore - long * 0.55), 32]] as const) {
    parts.push({ kind: 'block', circle: [x, 0, m(0.45)], z0: 19, z: z - 6, colour: 'upper', receives: true })
    parts.push({ kind: 'mast', x, y: 0, legs: [], z, platform: m(0.3), platformZ: z - 4 })
  }
  const guns = Math.min(outline.centreMounts, 2)
  const placed = outline.centreStations ?? []
  for (let gun = 0; gun < guns; gun++) {
    const station = placed[gun]
    // Where her record places it, trained towards the nearer end; else the first before the fairwater, any second abaft it.
    if (station !== undefined) deckGun(parts, m, 100 * (1 - station), casing, station < 0.4 ? 0 : 180)
    else if (gun === 0) deckGun(parts, m, fore + m(4.5), casing, 0)
    else deckGun(parts, m, aft - m(4.5), casing, 180)
  }
  return { name: ship.type, asOf: LIKENESS, planLengthFt: lengthM / 0.3048, hull, hullZ: 4, parts }
}

/**
 * A destroyer, escort or minelayer: her forecastle running back to the bridge just abaft her forward guns, a
 * tripod foremast at the bridge, her funnels abaft it on their casing (two on a destroyer of 95 m or more or a
 * minelayer of 110 m or more, else one), a mainmast on a large destroyer, depth charge racks over the stern and
 * throwers on her quarterdeck (a minelayer's mine rails instead), and her guns and tubes where the data puts them.
 */
function smallRecord(ship: ShipKind, build: Build, hull: Point[], half: number): ShipRecord {
  const { lengthM, outline, type } = ship
  const m = metresOf(lengthM)
  const deckZ = build.deck
  const raised = deckZ + 7
  const turret = { half: 0.36, length: m(4.2), guns: m(4.5), high: 7, barrel: m(0.22) }
  const centre = outline.turrets.filter(each => each.side === 0).map(each => 100 * (1 - each.station))
  const forward = centre.filter(x => x > 50)
  const after = centre.filter(x => x <= 50)
  const bridgeFore = round(Math.min(80, forward.length > 0 ? Math.min(...forward) - turret.length / 2 - m(2) : 74))
  const bridgeAft = round(bridgeFore - m(Math.max(6, lengthM * 0.07)))
  const bridgeLong = bridgeFore - bridgeAft
  const breakX = round(bridgeAft - m(3))
  const afterEnd = after.length > 0 ? Math.max(...after) + turret.length / 2 + m(2) : 16
  const deckAt = (x: number): number => (x >= breakX ? raised : deckZ)
  const parts: Part[] = [
    { kind: 'deck', id: 'main', surface: 'steel', z0: deckZ - 6, z: deckZ, hull: { from: 0.2, to: breakX + 0.5, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: deckZ, z: raised, hull: { from: breakX, to: 99.8, inset: 0.1 } },
    // The anchor gear.
    { kind: 'block', rect: [round(93 - m(4)), 93, round(-half * 0.12), round(half * 0.12)], z0: raised, z: raised + 2, colour: 'upper' },
  ]
  // The bridge in two tiers, rounded at the front, with the tripod foremast at its after end.
  parts.push({ kind: 'block', half: [[bridgeAft, 0], [bridgeAft, round(half * 0.62)], [round(bridgeFore - bridgeLong * 0.15), round(half * 0.62)], [bridgeFore, round(half * 0.35)], [bridgeFore, 0]], z0: raised, z: raised + build.bridge * 0.45, colour: 'upper', receives: true })
  parts.push({ kind: 'block', half: [[round(bridgeAft + bridgeLong * 0.3), 0], [round(bridgeAft + bridgeLong * 0.3), round(half * 0.5)], [round(bridgeFore - bridgeLong * 0.2), round(half * 0.5)], [round(bridgeFore - bridgeLong * 0.06), round(half * 0.26)], [round(bridgeFore - bridgeLong * 0.06), 0]], z0: raised + build.bridge * 0.45, z: raised + build.bridge * 0.8, colour: 'upperLight', receives: true })
  // Bridge wings out to her side at the front of the upper tier.
  parts.push({ kind: 'block', rect: [round(bridgeFore - bridgeLong * 0.34), round(bridgeFore - bridgeLong * 0.22), round(-half * 0.9), round(half * 0.9)], z0: raised + build.bridge * 0.75, z: raised + build.bridge * 0.8, colour: 'upperLight' })
  const mastX = round(bridgeAft + bridgeLong * 0.15)
  parts.push({ kind: 'mast', x: mastX, y: 0, legs: [[round(mastX - m(2)), round(-half * 0.3)], [round(mastX - m(2)), round(half * 0.3)]], z: raised + build.bridge + 26, platform: m(0.9), platformZ: raised + build.bridge + 12 })
  // Her funnels on their casing.
  const funnels = type === 'destroyer' ? (lengthM >= 95 ? 2 : 1) : type === 'minelayer' ? (lengthM >= 110 ? 2 : 1) : 1
  // The first funnel a third of the way from the bridge to her after guns, any second a tenth of her length abaft it.
  const first = bridgeAft - Math.max(m(5), (bridgeAft - afterEnd) * 0.3)
  const funnelAt = Array.from({ length: funnels }, (_, funnel) => round(Math.max(afterEnd + m(10), first - funnel * m(Math.max(10, lengthM * 0.1)))))
  const casingAft = round(Math.min(...funnelAt) - m(4))
  parts.push({ kind: 'block', rect: [casingAft, bridgeAft, round(-half * 0.42), round(half * 0.42)], z0: deckAt(casingAft), z: raised, colour: 'upper', receives: true })
  for (const x of funnelAt) parts.push({ kind: 'funnel', oval: [round(x - m(1.5)), round(x + m(1.5)), round(-half * 0.24), round(half * 0.24)], z: deckZ + build.funnel, blackTop: true })
  // A deckhouse forward of her after guns, where there is room.
  const houseEnd = casingAft - afterEnd > m(10) ? round(afterEnd + m(6)) : afterEnd
  if (houseEnd > afterEnd) parts.push({ kind: 'block', rect: [round(afterEnd), houseEnd, round(-half * 0.4), round(half * 0.4)], z0: deckZ, z: deckZ + 7, colour: 'upper', receives: true })
  if (type === 'destroyer' && lengthM >= 100 && casingAft - m(3) > afterEnd) parts.push({ kind: 'mast', x: round(casingAft - m(2)), y: 0, legs: [], z: deckZ + 40, platform: m(0.5), platformZ: deckZ + 30 })
  // Abaft the funnels, along the middle: torpedo mounts, guns on the centreline, catapults.
  const middle: ('catapult' | 'gun' | 'tubes')[] = [...Array<'tubes'>(Math.min(outline.centreTubes, 4)).fill('tubes'), ...Array<'gun'>(Math.min(outline.centreMounts, 3)).fill('gun'), ...Array<'catapult'>(Math.min(outline.catapults, 1)).fill('catapult')]
  const run = Math.max(m(6), casingAft - houseEnd)
  middle.forEach((what, index) => {
    const x = round(casingAft - (run * (index + 0.5)) / middle.length)
    if (what === 'tubes') {
      parts.push({ kind: 'block', circle: [x, 0, m(1.6)], z0: deckZ, z: deckZ + 1.5, colour: 'steel', receives: true })
      parts.push({ kind: 'mount', rect: [round(x - m(2.4)), round(x + m(1.6)), round(-half * 0.28), round(half * 0.28)], dir: 0, barrels: [-0.6, -0.2, 0.2, 0.6].map((y): Point => [round(x + m(1.6)), round(y * half * 0.4)]), length: m(2.4), z: deckZ + 6 })
    } else if (what === 'gun') deckGun(parts, m, x, deckZ, 180)
    else parts.push({ kind: 'catapult', x0: round(x - m(6)), x1: round(x + m(6)), y: 0, width: m(1), z: deckZ + 10 })
  })
  sideGuns(parts, m, outline.sideMounts, afterEnd, bridgeAft, half * 0.74, deckZ)
  const tubes = Math.min(outline.sideTubes, 4)
  for (let mount = 0; mount < tubes; mount++) {
    const x = round(afterEnd + ((casingAft - afterEnd) * (mount + 0.5)) / tubes)
    parts.push({ kind: 'block', rect: [round(x - m(2.5)), round(x + m(2.5)), round(half * 0.5), round(half * 0.72)], z0: deckZ, z: deckZ + 4, colour: 'upperLight', mirror: true })
  }
  if (type === 'minelayer') {
    // Her mine rails along the upper deck to the stern.
    for (const y of [-0.45, 0.45]) parts.push({ kind: 'track', on: 'main', from: 0.5, to: round(Math.min(breakX - 1, 45)), y: round(y * half) })
  } else {
    // Depth charge racks over the stern, and throwers along her quarterdeck, more on an escort.
    parts.push({ kind: 'block', rect: [0.8, round(0.8 + m(4.5)), round(half * 0.2), round(half * 0.46)], z0: deckZ, z: deckZ + 3.5, colour: 'steel', receives: true, mirror: true })
    const throwers = type === 'escort' ? 4 : 2
    for (let each = 0; each < throwers; each++) {
      const x = round(1 + m(6) + each * m(3.2))
      parts.push({ kind: 'block', circle: [x, round(half * 0.8), m(0.4)], z0: deckZ, z: deckZ + 3, colour: 'upper', receives: true, mirror: true })
      parts.push({ kind: 'block', rect: [round(x - m(0.6)), round(x + m(0.6)), round(half * 0.6), round(half * 0.7)], z0: deckZ, z: deckZ + 2, colour: 'steel', mirror: true })
    }
  }
  mainBattery(parts, outline, turret, half, deckAt)
  return { name: type, asOf: LIKENESS, planLengthFt: lengthM / 0.3048, hull, hullZ: deckZ - 6, parts }
}

/**
 * The hatches of a well between two stations, a mast between each two of them, kingposts at the end towards her
 * house, and a derrick from each to the hatches beside it, a pair to each.
 */
function well(parts: Part[], m: (metres: number) => number, from: number, to: number, count: number, house: 'aft' | 'fore', half: number, deckZ: number): void {
  const room = to - from
  if (room < m(6) || count < 1) return
  const pitch = room / count
  const long = Math.min(pitch - m(5), m(12))
  const centres = Array.from({ length: count }, (_, hatch) => round(from + pitch * (hatch + 0.5)))
  for (const x of centres) parts.push({ kind: 'block', rect: [round(x - long / 2), round(x + long / 2), round(-half * 0.5), round(half * 0.5)], z0: deckZ, z: deckZ + 3, colour: 'steel', receives: true })
  const derricks = (x: number, y: number, z: number, hatches: number[]): void => {
    for (const hatch of hatches) parts.push({ kind: 'jib', from: [round(x), round(y)], to: [round(hatch + Math.sign(x - hatch) * long * 0.2), round(y * 0.6)], z, width: m(0.3), light: true })
  }
  const masts = centres.length === 1 ? [house === 'aft' ? centres[0]! + pitch / 2 - m(1) : centres[0]! - pitch / 2 + m(1)] : centres.slice(1).map((x, index) => (x + centres[index]!) / 2)
  for (const x of masts) {
    parts.push({ kind: 'block', rect: [round(x - m(1.5)), round(x + m(1.5)), round(-half * 0.32), round(half * 0.32)], z0: deckZ, z: deckZ + 8, colour: 'upper', receives: true })
    parts.push({ kind: 'mast', x: round(x), y: 0, legs: [], z: deckZ + 72, platform: m(0.7), platformZ: deckZ + 52 })
    const near = centres.filter(hatch => Math.abs(hatch - x) <= pitch)
    for (const side of [-1, 1]) derricks(x, side * half * 0.24, deckZ + 20, near)
  }
  if (centres.length > 1) {
    // Kingposts at the house's end of the well, working its nearest hatch.
    const end = house === 'aft' ? from + m(1.2) : to - m(1.2)
    const hatch = house === 'aft' ? centres[0]! : centres[centres.length - 1]!
    parts.push({ kind: 'block', circle: [round(end), round(half * 0.42), m(0.4)], z0: deckZ, z: deckZ + 40, colour: 'upper', receives: true, mirror: true })
    for (const side of [-1, 1]) derricks(end, side * half * 0.42, deckZ + 16, [hatch])
  }
}

/** Her lifeboats in their davits along both sides between two stations. */
function boats(parts: Part[], m: (metres: number) => number, from: number, to: number, y: number, z: number): void {
  const long = m(8)
  for (let x = from; x + long <= to; x += long + m(2)) parts.push({ kind: 'block', oval: [round(x), round(x + long), round(y - m(1.1)), round(y + m(1.1))], z0: z, z: z + 3, colour: 'boat', mirror: true })
}

/**
 * A merchant ship or one built as one. A cargo ship: her forecastle and poop, her house amidships with the bridge at
 * its front and her funnel in it, and her wells before and abaft it with their hatches, masts, kingposts and
 * derricks (three hatches forward on one of 125 m or more). A tanker: her bridge amidships, her engines, funnel and
 * boats on the poop aft, the catwalk fore and aft between them over her tank lids, and masts with hose derricks. A
 * liner (a transport of 150 m or more, an armed merchant cruiser): a long superstructure in tiers with her boats
 * along it and one or two funnels (two from 170 m), and short wells at each end.
 */
function merchantRecord(ship: ShipKind, build: Build, hull: Point[], half: number): ShipRecord {
  const { lengthM, outline, type } = ship
  const m = metresOf(lengthM)
  const deckZ = build.deck
  const tanker = type === 'oiler'
  const liner = type === 'armedMerchantCruiser' || (type === 'transport' && lengthM >= 150)
  const forecastle = liner ? 88 : tanker ? 91 : 90
  const poop = tanker ? 16 : liner ? 8 : 9
  const raised = deckZ + 8
  const parts: Part[] = [
    { kind: 'deck', id: 'main', surface: liner ? 'planking' : 'steel', z0: deckZ - 6, z: deckZ, hull: { from: 0.3, to: forecastle + 0.5, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: deckZ, z: raised, hull: { from: forecastle, to: 99.8, inset: 0.1 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: deckZ, z: raised, hull: { from: 0.3, to: poop, inset: 0.1 } },
  ]
  /** A house in tiers from `from` to `to`, its bridge with wings at the front. */
  const house = (from: number, to: number, tiers: number, base: number): void => {
    for (let tier = 0; tier < tiers; tier++) {
      const inset = tier * m(2.5)
      parts.push({ kind: 'block', rect: [round(from + inset), round(to - inset * 0.4), round(-half * (0.84 - tier * 0.1)), round(half * (0.84 - tier * 0.1))], z0: base + tier * 8, z: base + (tier + 1) * 8, colour: 'upper', receives: true })
    }
    const top = base + tiers * 8
    parts.push({ kind: 'block', rect: [round(to - m(4.5)), round(to - m(0.6)), round(-half * 0.5), round(half * 0.5)], z0: top, z: top + 8, colour: 'upperLight', receives: true })
    parts.push({ kind: 'block', rect: [round(to - m(2)), round(to - m(0.8)), round(-half * 0.97), round(half * 0.97)], z0: top + 4, z: top + 6, colour: 'upperLight' })
  }
  const funnel = (x: number, long: number, z: number): void => {
    parts.push({ kind: 'funnel', oval: [round(x - long / 2), round(x + long / 2), round(-half * 0.36), round(half * 0.36)], z, blackTop: true })
  }
  let guns: [number, number][]
  if (tanker && outline.fleetOiler) return fleetOilerRecord(ship, build, hull, half)
  if (tanker) {
    // Bridge amidships; engines, funnel and boats aft on the poop; the catwalk joining them and the forecastle.
    house(57, 64, 2, deckZ)
    parts.push({ kind: 'block', rect: [2, poop - 1, round(-half * 0.8), round(half * 0.8)], z0: raised, z: raised + 8, colour: 'upper', receives: true })
    parts.push({ kind: 'block', rect: [4, poop - 2, round(-half * 0.64), round(half * 0.64)], z0: raised + 8, z: raised + 15, colour: 'upper', receives: true })
    funnel(8, m(6), raised + build.funnel)
    boats(parts, m, round(poop - 2 - m(17)), poop - 2, half * 0.72, raised + 15)
    for (const [from, to] of [[poop, 57], [64, forecastle]] as const) parts.push({ kind: 'block', rect: [from, to, round(-m(0.7)), m(0.7)], z0: deckZ + 6, z: deckZ + 8, colour: 'upperLight' })
    for (let x = poop + m(4); x < forecastle - m(3); x += m(9)) {
      if (x > 56 && x < 65) continue
      parts.push({ kind: 'block', circle: [round(x), round(half * 0.32), m(0.6)], z0: deckZ, z: deckZ + 1.5, colour: 'steel', mirror: true })
    }
    // The foremast, and the mainmast abaft the bridge with its hose derricks; a pair of kingposts before the poop.
    parts.push({ kind: 'mast', x: round(forecastle - m(3)), y: 0, legs: [], z: deckZ + 60, platform: m(0.7), platformZ: deckZ + 42 })
    parts.push({ kind: 'mast', x: 52, y: 0, legs: [], z: deckZ + 64, platform: m(0.7), platformZ: deckZ + 46 })
    for (const side of [-1, 1]) parts.push({ kind: 'jib', from: [52, round(side * half * 0.2)], to: [round(52 - m(8)), round(side * half * 0.5)], z: deckZ + 18, width: m(0.3), light: true })
    parts.push({ kind: 'block', circle: [round(poop + m(2)), round(half * 0.4), m(0.4)], z0: deckZ, z: deckZ + 34, colour: 'upper', receives: true, mirror: true })
    for (const side of [-1, 1]) parts.push({ kind: 'jib', from: [round(poop + m(2)), round(side * half * 0.4)], to: [round(poop + m(11)), round(side * half * 0.3)], z: deckZ + 14, width: m(0.3), light: true })
    guns = [[poop * 0.35, raised], [forecastle + (100 - forecastle) * 0.35, raised], [60.5, deckZ + 32]]
  } else if (liner) {
    // The long superstructure, its boats along the top tier, and the funnels in it.
    house(30, 78, 3, deckZ)
    boats(parts, m, 36, 70, half * 0.7, deckZ + 24)
    const tall = deckZ + Math.max(build.funnel, 40) + 12
    if (lengthM >= 170) {
      funnel(60, m(9), tall)
      funnel(45, m(9), tall)
    } else funnel(53, m(10), tall)
    well(parts, m, 78, forecastle, 1, 'aft', half, deckZ)
    well(parts, m, poop, 30, 2, 'fore', half, deckZ)
    guns = [[poop * 0.4, raised], [forecastle + (100 - forecastle) * 0.35, raised], [32, deckZ + 24], [76, deckZ + 24]]
  } else {
    // The house amidships, the funnel abaft the bridge, and a well each end.
    house(43, 57, 2, deckZ)
    funnel(47.5, m(5.5), deckZ + build.funnel + 6)
    boats(parts, m, 43.5, round(43.5 + m(9)), half * 0.66, deckZ + 16)
    well(parts, m, 57, forecastle, lengthM >= 125 ? 3 : 2, 'aft', half, deckZ)
    well(parts, m, poop, 43, 2, 'fore', half, deckZ)
    guns = [[poop * 0.4, raised], [forecastle + (100 - forecastle) * 0.35, raised], [44, deckZ + 16], [56, deckZ + 16]]
  }
  // Her guns: the first on the poop, the next on the forecastle, any more on her house; lighter ones along her sides.
  guns.slice(0, Math.min(outline.centreMounts, 4)).forEach(([x, z], index) => deckGun(parts, m, x, z, index === 1 ? 0 : 180))
  sideGuns(parts, m, outline.sideMounts, poop + 2, forecastle - 2, half * 0.8, deckZ)
  return { name: type, asOf: LIKENESS, planLengthFt: lengthM / 0.3048, hull, hullZ: deckZ - 6, parts }
}

/**
 * A navy's fleet oiler (`fleetOiler` in her class's data), laid out as the Cimarron class's plans of 1939 draw one
 * (`records/cimarron.ts`): a long poop over her engines with a house on it in two tiers and the funnel through them,
 * the bridge on its own raised deck forward of amidships, a forecastle, and the catwalk joining them over her tank
 * lids. Her guns stand at both ends on their own platforms: the first on the poop house trained aft, the next before
 * the forecastle trained forward, any third at the poop house's fore end and a fourth on a platform before the
 * forecastle's break; lighter mounts on the bridge's wings and the poop house's sides. Her fuelling rigs are a mast
 * at each end of the after tank deck, its booms swung out abeam over the ships she fuels alongside.
 */
function fleetOilerRecord(ship: ShipKind, build: Build, hull: Point[], half: number): ShipRecord {
  const { lengthM, outline } = ship
  const m = metresOf(lengthM)
  const deckZ = build.deck - 4
  const raised = deckZ + 10
  const parts: Part[] = [
    { kind: 'deck', id: 'main', surface: 'steel', z0: deckZ - 6, z: deckZ, hull: { from: 0.3, to: 88.5, inset: 0.1 } },
    { kind: 'deck', id: 'forecastle', surface: 'steel', z0: deckZ, z: raised + 2, hull: { from: 88, to: 99.8, inset: 0.1 } },
    { kind: 'deck', id: 'poop', surface: 'steel', z0: deckZ, z: raised, hull: { from: 0.3, to: 25.5, inset: 0.1 } },
    // The poop house in two tiers, and the funnel through them.
    { kind: 'block', rect: [7.5, 25, round(-half * 0.82), round(half * 0.82)], z0: raised, z: raised + 7, colour: 'upper', receives: true },
    { kind: 'block', half: [[8, 0], [8, round(half * 0.55)], [9.5, round(half * 0.76)], [23.5, round(half * 0.76)], [23.5, 0]], z0: raised + 7, z: raised + 18, colour: 'upper', receives: true },
    { kind: 'funnel', oval: [10.8, 14.8, round(-half * 0.28), round(half * 0.28)], z: deckZ + 60, blackTop: true },
    // The bridge deck, full breadth, and the bridge on it in three tiers with its wings.
    { kind: 'block', rect: [59.7, 67.4, round(-half * 0.97), round(half * 0.97)], z0: deckZ, z: deckZ + 7, colour: 'upper', receives: true },
    { kind: 'block', half: [[59.7, 0], [59.7, round(half * 0.66)], [66.6, round(half * 0.66)], [67.4, round(half * 0.4)], [67.4, 0]], z0: deckZ + 7, z: deckZ + 15, colour: 'upper', receives: true },
    { kind: 'block', rect: [60.6, 66.4, round(-half * 0.42), round(half * 0.42)], z0: deckZ + 15, z: deckZ + 23, colour: 'upper', receives: true },
    { kind: 'block', half: [[60.8, 0], [60.8, round(half * 0.4)], [65, round(half * 0.4)], [65.5, round(half * 0.25)], [65.5, 0]], z0: deckZ + 23, z: deckZ + 30.5, colour: 'upperLight', receives: true },
    { kind: 'block', rect: [65.5, 66.9, round(-half * 0.98), round(half * 0.98)], z0: deckZ + 23, z: deckZ + 24, colour: 'upperLight' },
    // The catwalk fore and aft over the tank deck.
    { kind: 'block', rect: [25.5, 59.7, round(-m(0.7)), m(0.7)], z0: deckZ + 7, z: deckZ + 8, colour: 'upperLight' },
    { kind: 'block', rect: [67.4, 88, round(-m(0.7)), m(0.7)], z0: deckZ + 7, z: deckZ + 8, colour: 'upperLight' },
  ]
  for (let x = 27 + m(3); x < 87; x += m(9)) {
    if (x > 58.5 && x < 68.5) continue
    parts.push({ kind: 'block', circle: [round(x), round(half * 0.45), m(0.6)], z0: deckZ, z: deckZ + 1.5, colour: 'steel', mirror: true })
  }
  // The masts: the fuelling rigs' at each end of the after tank deck, with their booms out abeam, and the foremast.
  for (const [x, z] of [[41, 60], [52, 42]] as const) {
    parts.push({ kind: 'mast', x, y: 0, legs: [], z: deckZ + z, platform: m(0.7), platformZ: deckZ + z - 12 })
    for (const side of [-1, 1]) parts.push({ kind: 'jib', from: [x, round(side * half * 0.15)], to: [round(x - m(4)), round(side * half * 1.6)], z: deckZ + 20, width: m(0.3), light: true })
  }
  parts.push({ kind: 'mast', x: 79.2, y: 0, legs: [], z: deckZ + 60, platform: m(0.7), platformZ: deckZ + 50 })
  // Her guns at the ends, each on its platform; a raised house under the one before the forecastle's break.
  const stations: [number, number, number][] = [[8.3, raised + 18, 180], [89, raised + 2, 0], [25.5, raised + 14, 0], [84.2, deckZ + 19, 0]]
  stations.slice(0, Math.min(outline.centreMounts, 4)).forEach(([x, z, dir]) => {
    if (x === 84.2) parts.push({ kind: 'block', rect: [82.6, 88, round(-half * 0.28), round(half * 0.28)], z0: deckZ, z, colour: 'upper', receives: true })
    if (x === 25.5) parts.push({ kind: 'block', circle: [x, 0, m(3)], z0: raised, z, colour: 'upper', receives: true })
    deckGun(parts, m, x, z, dir)
  })
  // Lighter guns: on the bridge's wings, then along the poop house's sides.
  const sides = Math.min(outline.sideMounts, 4)
  const tubs: [number, number, number][] = [[66.2, half * 0.9, deckZ + 24], [17, half * 0.9, raised + 7], [22, half * 0.9, raised + 7], [62, half * 0.85, deckZ + 7]]
  for (const [x, y, z] of tubs.slice(0, sides)) {
    parts.push({ kind: 'tub', x, y: round(y), r: m(1.3), z0: z, z: z + 3, mirror: true })
    parts.push({ kind: 'gun', x, y: round(y), r: m(0.55), dir: x > 50 ? 20 : 160, length: m(3), z: z + 7, mirror: true })
  }
  boats(parts, m, 12, 22, half * 0.66, raised + 18)
  return { name: ship.type, asOf: LIKENESS, planLengthFt: lengthM / 0.3048, hull, hullZ: deckZ - 6, parts }
}
