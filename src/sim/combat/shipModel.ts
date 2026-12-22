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

export interface Compartment {
  index: number
  /** Counted from the bow, 0 first. */
  section: number
  side: 'centre' | 'port' | 'starboard'
  /** The hold is below the waterline; the deck level is the hull above it. */
  level: 'deck' | 'hold'
  kind: CompartmentKind
  /** What it can take in, in cubic metres, allowing for what already fills it. */
  floodableM3: number
  lengthM: number
  widthM: number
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
  /** The height of the transverse metacentre above the centre of gravity, intact, in metres. */
  gmM: number
  /** The weight of water that sinks her, in tons. */
  reserveTons: number
  freeboardM: number
  /** The first and last sections the belt and armoured deck cover. */
  citadel: [number, number]
  parties: number
  /** Rounds carried for each gun of each turret. */
  roundsPerGun: number[]
}

/** Typical figures by type where the class's data has none. One per line, in name order. */
const BY_TYPE: Record<ShipType, { gmM: number; reserve: number }> = {
  armedMerchantCruiser: { gmM: 1, reserve: 0.3 },
  battlecruiser: { gmM: 2.2, reserve: 0.42 },
  battleship: { gmM: 2.5, reserve: 0.45 },
  cargoShip: { gmM: 1, reserve: 0.28 },
  destroyer: { gmM: 0.75, reserve: 0.33 },
  escort: { gmM: 0.8, reserve: 0.32 },
  escortCarrier: { gmM: 1.5, reserve: 0.38 },
  fleetCarrier: { gmM: 2, reserve: 0.4 },
  heavyCruiser: { gmM: 1.4, reserve: 0.4 },
  lightCarrier: { gmM: 1.5, reserve: 0.38 },
  lightCruiser: { gmM: 1.1, reserve: 0.38 },
  minelayer: { gmM: 0.9, reserve: 0.32 },
  oiler: { gmM: 1.2, reserve: 0.25 },
  repairShip: { gmM: 1, reserve: 0.3 },
  seaplaneCarrier: { gmM: 1.2, reserve: 0.35 },
  seaplaneTender: { gmM: 1.1, reserve: 0.32 },
  submarine: { gmM: 0.4, reserve: 0.2 },
  tender: { gmM: 1, reserve: 0.3 },
  transport: { gmM: 1, reserve: 0.3 },
}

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

function build(shipClass: ShipClass, calibreOf: (gun: string) => number): ShipModel {
  const { lengthM, beamM, draughtM } = shipClass.dimensions
  const sections = clamp(Math.round(lengthM / 13), 8, 16)
  const sectionLengthM = lengthM / sections
  const wide = beamM >= 12
  const freeboardM = 0.6 * draughtM + 2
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
      xM: (sections / 2 - section - 0.5) * sectionLengthM,
      yM,
      neighbours: [],
    })
    at.set(`${section}/${side}/${level}`, index)
  }
  const wingM = Math.max(0.16 * beamM, shipClass.layout.torpedoDefenceDepthM)
  for (let section = 0; section < sections; section++) {
    const kind = kinds[section] as CompartmentKind
    if (wide) {
      const vitalHere = section >= citadel[0] && section <= citadel[1]
      const wing: CompartmentKind = vitalHere && shipClass.layout.torpedoDefenceDepthM > 0 ? 'void' : 'fuel'
      add(section, 'port', 'hold', wing, wingM, draughtM, -(beamM / 2 - wingM / 2))
      add(section, 'centre', 'hold', kind, beamM - 2 * wingM, draughtM, 0)
      add(section, 'starboard', 'hold', wing, wingM, draughtM, beamM / 2 - wingM / 2)
    } else {
      add(section, 'centre', 'hold', kind, beamM, draughtM, 0)
    }
    const hangar = isCarrier(shipClass.type) && section >= 2 && section <= sections - 3
    add(section, 'centre', 'deck', hangar ? 'hangar' : 'quarters', beamM, freeboardM, 0)
  }
  const link = (a: number | undefined, b: number | undefined): void => {
    if (a === undefined || b === undefined) return
    ;(compartments[a] as Compartment).neighbours.push(b)
    ;(compartments[b] as Compartment).neighbours.push(a)
  }
  for (let section = 0; section < sections; section++) {
    for (const side of ['port', 'centre', 'starboard'] as const) link(at.get(`${section}/${side}/hold`), at.get(`${section + 1}/${side}/hold`))
    link(at.get(`${section}/centre/deck`), at.get(`${section + 1}/centre/deck`))
    link(at.get(`${section}/port/hold`), at.get(`${section}/centre/hold`))
    link(at.get(`${section}/centre/hold`), at.get(`${section}/starboard/hold`))
    link(at.get(`${section}/centre/hold`), at.get(`${section}/centre/deck`))
  }

  const systems: ShipSystem[] = []
  const hold = (section: number): number => at.get(`${clamp(section, 0, sections - 1)}/centre/hold`) as number
  const deck = (section: number): number => at.get(`${clamp(section, 0, sections - 1)}/centre/deck`) as number
  const put = (kind: SystemKind, name: string, compartment: number, mount?: number): void => {
    systems.push({ index: systems.length, kind, name, compartment, ...(mount !== undefined && { mount }) })
  }
  const rooms = (kind: CompartmentKind): number[] => kinds.map((candidate, section) => (candidate === kind ? section : -1)).filter(section => section >= 0)
  rooms('boilerRoom').forEach((section, index) => put('boiler', `Boiler room ${index + 1}`, hold(section)))
  rooms('engineRoom').forEach((section, index) => {
    put('turbine', `Engine room ${index + 1}`, hold(section))
    put('generator', `Turbo-generators ${index + 1}`, hold(section))
  })
  put('dieselGenerator', 'Forward emergency diesel', hold(Math.max(1, citadel[0] - 1)))
  if (shipClass.type !== 'destroyer') put('dieselGenerator', 'After emergency diesel', hold(Math.min(sections - 2, citadel[1] + 1)))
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
  if (isCarrier(shipClass.type)) put('aviationFuel', 'Aviation fuel tanks', hold(Math.max(1, citadel[0] - 1)))

  const displacementTons = shipClass.displacement.fullLoadTons
  return {
    sections,
    sectionLengthM,
    wide,
    compartments,
    systems,
    displacementTons,
    gmM: BY_TYPE[shipClass.type].gmM,
    reserveTons: displacementTons * BY_TYPE[shipClass.type].reserve,
    freeboardM,
    citadel,
    parties: clamp(Math.round(shipClass.crew / 150), 2, 8),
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
