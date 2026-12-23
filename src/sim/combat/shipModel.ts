import type { ShipClass, ShipType } from '../data/schema.ts'

/**
 * A ship as the damage model sees her: watertight compartments and the systems in them, generated from her
 * class's recorded arrangement (`layout`, turret stations, dimensions). Not traced from builders' plans
 * (`doc/simulation/damage.md`). It is worked out once per class and is not part of a save.
 */

/** One per line, in name order. */
export type CompartmentKind =
  | 'boilerRoom'
  | 'engineRoom'
  | 'fuel'
  | 'hangar'
  | 'magazine'
  | 'quarters'
  | 'steering'
  | 'stores'
  | 'void'

/** One per line, in name order. */
export type SystemKind =
  | 'aviationFuel'
  | 'boiler'
  | 'bridge'
  | 'dieselGenerator'
  | 'director'
  | 'fireMain'
  | 'generator'
  | 'magazine'
  | 'pump'
  | 'radar'
  | 'steering'
  | 'torpedoMount'
  | 'turbine'
  | 'turret'

/** Where across the ship a space lies: the halves are of a centre hold a centreline bulkhead divides. One per line, in name order. */
export type CompartmentSide =
  | 'centre'
  | 'centrePort'
  | 'centreStarboard'
  | 'port'
  | 'starboard'

export interface Compartment {
  index: number
  /** Counted from the bow, 0 first. */
  section: number
  side: CompartmentSide
  /** The hold is below the waterline; the deck level is the hull above it. */
  level: 'deck' | 'hold'
  kind: CompartmentKind
  /** What it can take in, in cubic metres, allowing for what already fills it. */
  floodableM3: number
  lengthM: number
  widthM: number
  /** From its floor to the deck over it. */
  heightM: number
  /** Its centre: metres forward of amidships, and metres to starboard of the centreline. */
  xM: number
  yM: number
  neighbours: number[]
}

export interface ShipSystem {
  index: number
  kind: SystemKind
  name: string
  compartment: number
  /** A turret's or magazine's place in the class's `main`, a torpedo mount's in its `torpedoes`. */
  mount?: number
}

export interface ShipModel {
  sections: number
  sectionLengthM: number
  /** Whether the hold is divided into port, centre and starboard. */
  wide: boolean
  compartments: Compartment[]
  systems: ShipSystem[]
  displacementTons: number
  /** On the waterline, in metres. */
  lengthM: number
  beamM: number
  draughtM: number
  /** The height of the transverse metacentre above the centre of gravity, intact, in metres. */
  gmM: number
  /** The weight of water that sinks her, in tons. */
  reserveTons: number
  freeboardM: number
  /** The first and last sections the belt and armoured deck cover. */
  citadel: [number, number]
  /** Whether that deck is thick enough to keep splinters, fire and explosions over it from what is below. */
  armouredDeck: boolean
  parties: number
  /** What each working, powered pump takes out of her, in cubic metres a second. */
  pumpM3PerSecond: number
  /** Rounds carried for each gun of each turret. */
  roundsPerGun: number[]
}

/**
 * How much of her hull between the waterline and the main deck, end to end, a warship can fill before she goes: a mean, since the water never
 * comes in level. Aaron Ward had 1,680 tons aboard and some 90 left on 2,380, which is this share of hers; Houston floated with 6,400 tons
 * aboard on 13,900, which is 0.36, and three feet to spare at her low point (`doc/damage-design.md`, section 13).
 */
const RESERVE_SHARE = 0.48
/** A waterplane's share of length by beam, as `damage/state.ts` has it. */
const WATERPLANE_SHARE = 0.7
/** Typical figures by type where the class's data has none, and the reserve, against displacement, of hulls built as merchantmen (judgement). One per line, in name order. */
const BY_TYPE: Record<ShipType, { gmM: number; reserve?: number }> = {
  armedMerchantCruiser: { gmM: 1, reserve: 0.3 },
  battlecruiser: { gmM: 2.2 },
  battleship: { gmM: 2.5 },
  cargoShip: { gmM: 1, reserve: 0.28 },
  destroyer: { gmM: 0.75 },
  escort: { gmM: 0.8 },
  escortCarrier: { gmM: 1.5, reserve: 0.38 },
  fleetCarrier: { gmM: 2 },
  heavyCruiser: { gmM: 1.4 },
  lightCarrier: { gmM: 1.5 },
  lightCruiser: { gmM: 1.1 },
  minelayer: { gmM: 0.9, reserve: 0.32 },
  oiler: { gmM: 1.2, reserve: 0.25 },
  repairShip: { gmM: 1, reserve: 0.3 },
  seaplaneCarrier: { gmM: 1.2, reserve: 0.35 },
  seaplaneTender: { gmM: 1.1, reserve: 0.32 },
  submarine: { gmM: 0.4, reserve: 0.2 },
  tender: { gmM: 1, reserve: 0.3 },
  transport: { gmM: 1, reserve: 0.3 },
}

/** Deck armour this thick keeps fire and explosions from what is below, as the armoured hangar deck of an Essex did: Franklin's vitals were whole under hers after hours of both. */
export const KEEPS_OUT_MM = 60

/** How much of a space water can fill. One per line, in name order. */
const PERMEABILITY: Record<CompartmentKind, number> = {
  boilerRoom: 0.85,
  engineRoom: 0.85,
  fuel: 0.3,
  hangar: 0.95,
  magazine: 0.6,
  quarters: 0.9,
  steering: 0.8,
  stores: 0.6,
  void: 0.95,
}

const models = new WeakMap<ShipClass, ShipModel>()

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

function isCarrier(type: ShipType): boolean {
  return type === 'fleetCarrier' || type === 'lightCarrier' || type === 'escortCarrier'
}

/** Rounds a gun for a main gun of a calibre, where the class's data doesn't say. */
export function defaultRounds(calibreMm: number): number {
  return calibreMm >= 300 ? 100 : calibreMm >= 190 ? 120 : calibreMm >= 140 ? 150 : 200
}

/**
 * How long a section is, in metres. A destroyer's is the length of one of her machinery spaces: 29 to 34 ft in the 1,630-ton
 * ships (bulkheads at frames 67, 86½, 103, 122½ and 139) and 31 to 36 in the 2,100-ton ones (72, 92½, 110, 130½, 148), at 21
 * inches to the frame, by the Bureau's report on destroyers torpedoed (`doc/damage-design.md`, section 13).
 */
const SECTION_M = 13
const SMALL_SECTION_M = 10
/** The share of length by beam by draught a destroyer's hull fills: Hambleton's 2,223 tons on 106 by 11 by 3.77 m, by the same report. */
const SMALL_BLOCK = 0.5
const TONNE_PER_TON = 1.016
const SEA_TONNES_PER_M3 = 1.025

function build(shipClass: ShipClass, calibreOf: (gun: string) => number): ShipModel {
  const { lengthM, beamM } = shipClass.dimensions
  const small = shipClass.type === 'destroyer' || shipClass.type === 'escort'
  const displacementTons = shipClass.displacement.fullLoadTons
  // Some classes' draught is "at most", to the foot of the screws; the hull's is what floats her weight.
  const draughtM = small ? Math.min(shipClass.dimensions.draughtM, (displacementTons * TONNE_PER_TON) / (SEA_TONNES_PER_M3 * lengthM * beamM * SMALL_BLOCK)) : shipClass.dimensions.draughtM
  const sections = clamp(Math.round(lengthM / (small ? SMALL_SECTION_M : SECTION_M)), 8, 16)
  const sectionLengthM = lengthM / sections
  // A destroyer's machinery spaces run the full beam, however broad she is.
  const wide = beamM >= 12 && !small
  const freeboardM = 0.6 * draughtM + 2
  const { reserve } = BY_TYPE[shipClass.type]
  const sectionOf = (station: number): number => clamp(Math.floor(station * sections), 0, sections - 1)

  // What each section's hold is: magazines under the turrets, machinery amidships, steering right aft.
  const kinds: CompartmentKind[] = Array.from({ length: sections }, () => 'stores')
  const machinery = shipClass.layout.boilerRooms + shipClass.layout.engineRooms
  const machinerySections = clamp(machinery, 2, Math.floor(sections * 0.45))
  const firstMachinery = Math.round(sections * 0.5 - machinerySections / 2)
  const boilerShare = shipClass.layout.boilerRooms / machinery
  for (let index = 0; index < machinerySections; index++) {
    const boiler = shipClass.layout.unitMachinery ? index % 2 === 0 : index < Math.max(1, Math.round(machinerySections * boilerShare))
    kinds[firstMachinery + index] = boiler ? 'boilerRoom' : 'engineRoom'
  }
  if (!kinds.includes('engineRoom')) kinds[firstMachinery + machinerySections - 1] = 'engineRoom'
  for (const turret of shipClass.main) {
    let section = sectionOf(turret.station)
    // A turret over the machinery has its magazine at the nearer end of it.
    while (kinds[section] === 'boilerRoom' || kinds[section] === 'engineRoom') section += turret.station < 0.5 ? -1 : 1
    kinds[clamp(section, 0, sections - 1)] = 'magazine'
  }
  // A ship with no main battery has a magazine that can destroy her only where she carries bombs or torpedoes:
  // a transport's few rounds for her deck guns are not one.
  if (!kinds.includes('magazine') && (shipClass.aircraft.carried > 0 || shipClass.torpedoes.length > 0)) kinds[Math.max(1, firstMachinery - 1)] = 'magazine'
  // A carrier stows bombs and torpedoes at both ends of her machinery (judgement; Liscome Bay's, by her after engine room, destroyed her).
  const afterStowage = firstMachinery + machinerySections
  if (isCarrier(shipClass.type) && kinds[afterStowage] === 'stores') kinds[afterStowage] = 'magazine'
  kinds[sections - 1] = 'steering'
  for (let section = 0; section < sections; section++) {
    if (kinds[section] !== 'stores') continue
    const beside = [kinds[section - 1], kinds[section + 1]]
    if (beside.includes('boilerRoom') || beside.includes('engineRoom')) kinds[section] = 'fuel'
  }
  const vital = kinds.map((kind, section) => (kind === 'magazine' || kind === 'boilerRoom' || kind === 'engineRoom' ? section : -1)).filter(section => section >= 0)
  const citadel: [number, number] = [Math.min(...vital), Math.max(...vital)]

  const compartments: Compartment[] = []
  const at = new Map<string, number>()
  const add = (section: number, side: Compartment['side'], level: Compartment['level'], kind: CompartmentKind, widthM: number, heightM: number, yM: number): void => {
    const t = (section + 0.5) / sections
    // The hull is finer towards its ends.
    const fullness = Math.min(1, 0.45 + 1.4 * Math.min(t, 1 - t))
    const index = compartments.length
    compartments.push({
      index,
      section,
      side,
      level,
      kind,
      floodableM3: sectionLengthM * widthM * heightM * (level === 'hold' ? 0.75 : 1) * fullness * PERMEABILITY[kind],
      lengthM: sectionLengthM,
      widthM: widthM * fullness,
      heightM,
      xM: (sections / 2 - section - 0.5) * sectionLengthM,
      yM,
      neighbours: [],
    })
    at.set(`${section}/${side}/${level}`, index)
  }
  // A centreline bulkhead makes a machinery space two, side by side.
  const addCentre = (section: number, kind: CompartmentKind, widthM: number): void => {
    if (!shipClass.layout.centrelineBulkhead || (kind !== 'boilerRoom' && kind !== 'engineRoom')) {
      add(section, 'centre', 'hold', kind, widthM, draughtM, 0)
      return
    }
    add(section, 'centrePort', 'hold', kind, widthM / 2, draughtM, -widthM / 4)
    add(section, 'centreStarboard', 'hold', kind, widthM / 2, draughtM, widthM / 4)
  }
  const wingM = Math.max(0.16 * beamM, shipClass.layout.torpedoDefenceDepthM)
  for (let section = 0; section < sections; section++) {
    const kind = kinds[section] as CompartmentKind
    if (wide) {
      const vitalHere = section >= citadel[0] && section <= citadel[1]
      const wing: CompartmentKind = vitalHere && shipClass.layout.torpedoDefenceDepthM > 0 ? 'void' : 'fuel'
      add(section, 'port', 'hold', wing, wingM, draughtM, -(beamM / 2 - wingM / 2))
      addCentre(section, kind, beamM - 2 * wingM)
      add(section, 'starboard', 'hold', wing, wingM, draughtM, beamM / 2 - wingM / 2)
    } else {
      addCentre(section, kind, beamM)
    }
    const hangar = isCarrier(shipClass.type) && section >= 2 && section <= sections - 3
    add(section, 'centre', 'deck', hangar ? 'hangar' : 'quarters', beamM, freeboardM, 0)
  }
  /** A section's centre hold, or the half of it on one side of the centreline bulkhead. */
  const holdOn = (section: number, side: 'port' | 'starboard'): number | undefined => at.get(`${section}/centre/hold`) ?? at.get(`${section}/${side === 'port' ? 'centrePort' : 'centreStarboard'}/hold`)
  const link = (a: number | undefined, b: number | undefined): void => {
    if (a === undefined || b === undefined) return
    ;(compartments[a] as Compartment).neighbours.push(b)
    ;(compartments[b] as Compartment).neighbours.push(a)
  }
  for (let section = 0; section < sections; section++) {
    for (const side of ['port', 'starboard'] as const) link(at.get(`${section}/${side}/hold`), at.get(`${section + 1}/${side}/hold`))
    link(at.get(`${section}/centre/deck`), at.get(`${section + 1}/centre/deck`))
    const [toPort, toStarboard] = [holdOn(section, 'port'), holdOn(section, 'starboard')]
    link(at.get(`${section}/port/hold`), toPort)
    link(toStarboard, at.get(`${section}/starboard/hold`))
    for (const half of new Set([toPort, toStarboard])) link(half, at.get(`${section}/centre/deck`))
    if (toPort !== toStarboard) link(toPort, toStarboard)
    // Where one of two spaces end to end is divided and the other isn't, both halves are beside it.
    const pairs = new Map((['port', 'starboard'] as const).map(half => [`${holdOn(section, half)}/${holdOn(section + 1, half)}`, [holdOn(section, half), holdOn(section + 1, half)] as const]))
    for (const [a, b] of pairs.values()) link(a, b)
  }

  const systems: ShipSystem[] = []
  const holds = (section: number): number[] => [...new Set([holdOn(section, 'port') as number, holdOn(section, 'starboard') as number])]
  const hold = (section: number): number => holds(clamp(section, 0, sections - 1))[0] as number
  const deck = (section: number): number => at.get(`${clamp(section, 0, sections - 1)}/centre/deck`) as number
  const put = (kind: SystemKind, name: string, compartment: number, mount?: number): void => {
    systems.push({ index: systems.length, kind, name, compartment, ...(mount !== undefined && { mount }) })
  }
  const rooms = (kind: CompartmentKind): number[] => kinds.map((candidate, section) => (candidate === kind ? section : -1)).filter(section => section >= 0)
  /** One in each half of a divided space, told apart by its side. */
  const putInEach = (kind: SystemKind, name: string, section: number): void => {
    holds(section).forEach((index, half, all) => put(kind, all.length === 1 ? name : `${name}, ${half === 0 ? 'port' : 'starboard'}`, index))
  }
  rooms('boilerRoom').forEach((section, index) => putInEach('boiler', `Boiler room ${index + 1}`, section))
  rooms('engineRoom').forEach((section, index) => {
    putInEach('turbine', `Engine room ${index + 1}`, section)
    putInEach('generator', `Turbo-generators ${index + 1}`, section)
  })
  const diesels = shipClass.layout.emergencyDiesels ?? (shipClass.type === 'destroyer' ? 1 : 2)
  if (diesels > 0) put('dieselGenerator', 'Forward emergency diesel', hold(Math.max(1, citadel[0] - 1)))
  if (diesels > 1) put('dieselGenerator', 'After emergency diesel', hold(Math.min(sections - 2, citadel[1] + 1)))
  put('steering', 'Steering gear', hold(sections - 1))
  const magazines = rooms('magazine')
  shipClass.main.forEach((turret, mount) => {
    const section = sectionOf(turret.station)
    put('turret', `Turret ${turret.name}`, deck(section), mount)
    const magazine = magazines.reduce((best, candidate) => (Math.abs(candidate - section) < Math.abs(best - section) ? candidate : best), magazines[0] as number)
    put('magazine', `Magazine ${turret.name}`, hold(magazine), mount)
  })
  put('bridge', 'Bridge', deck(Math.round(sections * 0.3)))
  put('director', 'Forward director', deck(Math.round(sections * 0.3)))
  put('director', 'After director', deck(Math.round(sections * 0.7)))
  put('radar', 'Radar', deck(Math.round(sections * 0.3)))
  shipClass.torpedoes.forEach((tubes, mount) => {
    if (tubes.placing !== 'submerged') put('torpedoMount', `Torpedo tubes ${mount + 1}`, deck(Math.round(sections * (0.45 + (0.2 * (mount + 0.5)) / shipClass.torpedoes.length))), mount)
  })
  for (const share of [0.2, 0.5, 0.8]) {
    put('pump', `Pumps, frame ${Math.round(share * 100)}`, hold(Math.round(sections * share)))
    put('fireMain', `Fire main, frame ${Math.round(share * 100)}`, deck(Math.round(sections * share)))
  }
  // A cruiser's petrol for her floatplanes is well aft (Houston's at frame 145 of 150).
  // A fleet carrier has them at both ends of her machinery: Franklin's "forward gasoline system" and "after gasoline system", Yorktown's "forward gasoline stowage".
  // (Wasp's were all forward, which isn't told apart here.) A small carrier's are forward (an escort's between storeroom and engines), as far as the reports read say,
  // unless her class's data has them elsewhere: the Taiyo class had them at both ends.
  if (isCarrier(shipClass.type)) {
    const places = shipClass.layout.aviationFuel ?? (shipClass.type === 'fleetCarrier' ? ['aft', 'forward'] : ['forward'])
    const both = places.length > 1
    if (places.includes('forward')) put('aviationFuel', both ? 'Forward aviation fuel tanks' : 'Aviation fuel tanks', hold(Math.max(1, citadel[0] - 1)))
    if (places.includes('aft')) put('aviationFuel', both ? 'After aviation fuel tanks' : 'Aviation fuel tanks', hold(Math.min(sections - 2, citadel[1] + 1)))
  } else if (shipClass.aircraft.carried > 0 && shipClass.type !== 'submarine') put('aviationFuel', 'Aviation fuel tanks', hold(sections - 3))

  return {
    sections,
    sectionLengthM,
    wide,
    compartments,
    systems,
    displacementTons,
    lengthM,
    beamM,
    draughtM,
    gmM: shipClass.layout.gmM ?? BY_TYPE[shipClass.type].gmM,
    reserveTons: reserve === undefined ? RESERVE_SHARE * SEA_TONNES_PER_M3 * WATERPLANE_SHARE * lengthM * beamM * freeboardM : displacementTons * reserve,
    freeboardM,
    citadel,
    armouredDeck: shipClass.armour.deck >= KEEPS_OUT_MM,
    parties: clamp(Math.round(shipClass.crew / 150), 2, 8),
    pumpM3PerSecond: 0.05 * Math.sqrt(displacementTons / 2000),
    roundsPerGun: shipClass.main.map(turret => turret.roundsPerGun ?? defaultRounds(calibreOf(turret.gun))),
  }
}

/** The damage model's picture of a class. */
export function shipModel(shipClass: ShipClass, calibreOf: (gun: string) => number): ShipModel {
  let model = models.get(shipClass)
  if (!model) {
    model = build(shipClass, calibreOf)
    models.set(shipClass, model)
  }
  return model
}

/** The hold on the centre line that something reaches coming in from one side: where a centreline bulkhead divides it, the half on that side. */
export function inboard(model: ShipModel, section: number, from: 'port' | 'starboard'): Compartment {
  const half = from === 'port' ? 'centrePort' : 'centreStarboard'
  return model.compartments.find(c => c.section === section && c.level === 'hold' && (c.side === 'centre' || c.side === half)) as Compartment
}

/** The outboard hold of a section on one side: the wing, or in a ship without one the hold itself. */
export function outboard(model: ShipModel, section: number, from: 'port' | 'starboard'): Compartment {
  return model.wide ? (model.compartments.find(c => c.section === section && c.level === 'hold' && c.side === from) as Compartment) : inboard(model, section, from)
}

/** A section's space above the waterline. */
export function deckOf(model: ShipModel, section: number): Compartment {
  return model.compartments.find(c => c.section === section && c.level === 'deck') as Compartment
}
