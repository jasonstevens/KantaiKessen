import { z } from 'zod'

/**
 * The shape of every kind of historical data file (`src/data/`, one entry per file, named by its id). The types the
 * simulation uses come from these, and `data.test.ts` holds every file to them.
 *
 * Units: metric as the sources give them for ships (metres, millimetres of armour, kilograms), tons for
 * displacement and fuel, knots, nautical miles, and yards for gunnery ranges, as range tables were kept.
 * A date is "YYYY-MM-DD".
 */

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
const date = z.string().regex(/^(?:189\d|19[0-4]\d)-[01]\d-[0-3]\d$/)
const position = z.strictObject({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180) })

/** Where a file's figures come from, and anything a reader should know about them. */
const sourced = {
  sources: z.array(z.string().min(1)).min(1),
  notes: z.string().optional(),
}

export const EXPERIENCE = ['green', 'trained', 'veteran'] as const

export const NAVIES = ['australia', 'britain', 'germany', 'japan', 'netherlands', 'newZealand', 'unitedStates'] as const
const navy = z.enum(NAVIES)

/** One per line, in name order. */
export const SHIP_TYPES = [
  'armedMerchantCruiser',
  'battlecruiser',
  'battleship',
  'cargoShip',
  'destroyer',
  'escort',
  'escortCarrier',
  'fleetCarrier',
  'heavyCruiser',
  'lightCarrier',
  'lightCruiser',
  'minelayer',
  'oiler',
  'repairShip',
  'seaplaneCarrier',
  'seaplaneTender',
  'submarine',
  'tender',
  'transport',
] as const

/** A shell a gun fires. Range tables are generated for the first one listed (`scripts/ballistics.ts`). */
const shell = z.strictObject({
  /** One per line, in name order. */
  kind: z.enum([
    'armourPiercing',
    'common',
    'highExplosive',
    'semiArmourPiercing',
  ]),
  weightKg: z.number().positive(),
  burstingChargeKg: z.number().positive().optional(),
  muzzleVelocityMps: z.number().positive(),
})

/** A line of a published range table, kept so the generated table can be held against it. */
const publishedRange = z.strictObject({
  rangeYards: z.number().positive(),
  elevationDegrees: z.number().optional(),
  timeOfFlightSeconds: z.number().positive().optional(),
  angleOfFallDegrees: z.number().positive().optional(),
  strikingVelocityMps: z.number().positive().optional(),
  sidePenetrationMm: z.number().positive().optional(),
  deckPenetrationMm: z.number().positive().optional(),
})

export const gunSchema = z.strictObject({
  /** As its navy called it, e.g. `16"/45 Mark 6`. */
  name: z.string().min(1),
  navy,
  calibreMm: z.number().positive(),
  barrelLengthCalibres: z.number().positive(),
  /** The first is the shell its range table is generated for. */
  shells: z.array(shell).min(1),
  /** Sustained rounds a minute for each barrel. */
  roundsPerMinute: z.number().positive(),
  /** The published greatest range and the elevation it was reached at, which the generated trajectory is fitted to. */
  maxRange: z.strictObject({ yards: z.number().positive(), elevationDegrees: z.number().positive() }),
  /** Lines of the published range table, where one is on record. */
  published: z.array(publishedRange),
  ...sourced,
})

/** One per line, in name order. */
export const AIRCRAFT_ROLES = [
  'diveBomber',
  'fighter',
  'floatplane',
  'flyingBoat',
  'levelBomber',
  'pilotedBomb',
  'torpedoBomber',
] as const

export const aircraftSchema = z.strictObject({
  name: z.string().min(1),
  /** The navy or air force that flew it, by its country's navy. */
  navy,
  role: z.enum(AIRCRAFT_ROLES),
  /** On floats, so worked from the water, where its role would not say so: a float fighter. */
  floats: z.boolean().optional(),
  /** Whether it could fly from a carrier's deck. */
  carrier: z.boolean(),
  /** The day it entered service. */
  from: date,
  /** The types it took over from: a squadron flying one of those re-equips with this once it is in service. In name order. */
  replaces: z.array(id).min(1).optional(),
  crew: z.number().int().positive(),
  cruiseKnots: z.number().positive(),
  maxKnots: z.number().positive(),
  /** How far it flew with its usual load. */
  rangeNmi: z.number().positive(),
  /** How far out it could strike and return with a reserve. */
  radiusNmi: z.number().positive(),
  /** Its usual bomb load. */
  bombs: z.strictObject({ kg: z.number().positive(), count: z.number().int().positive() }).optional(),
  /** The torpedo it could carry in place of bombs. */
  torpedo: id.optional(),
  /** The piloted bomb it carries under it and lets go: a `pilotedBomb` in aircraft/. */
  carries: id.optional(),
  /** The bomb hung on a fighter flown into ships (`air/special.ts`). */
  specialBombKg: z.number().positive().optional(),
  /** What it weighed fuelled and manned, without bombs or torpedo; and the petrol it left with. The simulation has a figure for those with none (`air/crash.ts`). */
  loadedKg: z.number().positive().optional(),
  fuelKg: z.number().min(0).optional(),
  fixedGuns: z.array(z.strictObject({ calibreMm: z.number().positive(), count: z.number().int().positive() })),
  /** Guns its crew could train: a bomber's defence. */
  flexibleGuns: z.number().int().min(0),
  armour: z.boolean(),
  selfSealingTanks: z.boolean(),
  /** What it climbed on the mean to 20,000 feet, where a source was found; the simulation has a figure for the rest (`air/height.ts`). */
  climbFtPerMin: z.number().positive().optional(),
  /** A judged rating of the type as a fighter, 0 to 10; 0 for one that isn't. */
  airCombat: z.number().min(0).max(10),
  ...sourced,
})

/**
 * What a torpedo's fault did, in name order: a contact pistol that failed on a square hit, one that ran deeper than
 * set, one whose exploder fired early.
 */
export const TORPEDO_FAULTS = ['circular', 'contactSquare', 'deep', 'early'] as const

export const torpedoSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  diameterMm: z.number().positive(),
  warheadKg: z.number().positive(),
  /** Each speed it could be set to and how far it ran at it. */
  settings: z.array(z.strictObject({ knots: z.number().positive(), rangeYards: z.number().positive() })).min(1),
  /** How plainly its track showed. */
  wake: z.enum(['faint', 'visible']),
  /** What the warhead's filling is worth weight for weight against TNT, about 1.5 for torpex; unset, 1. */
  tntFactor: z.number().positive().optional(),
  /** Recorded faults and when each was put right, e.g. the Mark 14's depth keeping. */
  faults: z.array(z.strictObject({
    fault: z.string().min(1),
    /** What it did, where the simulation works that out from the hit (`combat/torpedo.ts`); unset, it takes a share of all hits. */
    effect: z.enum(TORPEDO_FAULTS).optional(),
    /** The share of torpedoes it spoiled, where a source or a count of recorded drops gives one. */
    share: z.number().positive().max(1).optional(),
    until: date.optional(),
  })),
  ...sourced,
})

/** One turret or mount of the main battery, placed on the hull. */
const turret = z.strictObject({
  /** As the ship knew it: "A", "B", "X", "Y"; "1", "2", "3". */
  name: z.string().min(1),
  gun: id,
  barrels: z.number().int().min(1).max(4),
  /** How far aft of the bow its centre is, as a share of the ship's length. */
  station: z.number().min(0).max(1),
  side: z.enum(['centre', 'port', 'starboard']),
  /** Whether it fires over the turret next to it towards the nearer end. */
  superfiring: z.boolean(),
  maxElevationDegrees: z.number().positive(),
  roundsPerGun: z.number().positive().optional(),
})

/** Guns carried in several like mounts: the secondary battery and the anti-aircraft guns. */
const battery = z.strictObject({
  gun: id,
  /** The number of mounts and the barrels in each; a ship with twelve twin mounts has `mounts: 12, barrels: 2`. */
  mounts: z.number().int().positive(),
  barrels: z.number().int().min(1).max(8),
  /** Whether the mounts are split between the two sides or on the centreline. */
  placing: z.enum(['centreline', 'sides']),
  /**
   * Centreline mounts only, where the class's record places them: how far aft of the bow each mount's centre is, as
   * a share of her length, one to a mount. Given where it can't be told from her type (a submarine's one deck gun,
   * forward or abaft the conning tower).
   */
  stations: z.array(z.number().min(0).max(1)).optional(),
  /** Whether the gun could engage aircraft. */
  antiAircraft: z.boolean(),
})

const torpedoTubes = z.strictObject({
  torpedo: id,
  mounts: z.number().int().positive(),
  tubes: z.number().int().min(1).max(5),
  placing: z.enum(['centreline', 'sides', 'submerged']),
  /** Torpedoes carried beyond those in the tubes. */
  reloads: z.number().int().min(0),
})

/** A class as built or as it stood at a date, the later states as refits. Every figure is the class's recorded one. */
export const classSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  type: z.enum(SHIP_TYPES),
  /** The state these figures describe: classes rebuilt between the wars are given as they went to war. */
  asOf: date,
  displacement: z.strictObject({ standardTons: z.number().positive(), fullLoadTons: z.number().positive() }),
  /** `depthM` is the hull's, from the keel to the main deck (a carrier's hangar deck) at the side amidships, where a source gives it. `weatherDeckM` is the height above the keel of the deck that keeps the sea out, at three points. The damage model uses neither yet (`doc/torpedo-damage-design.md`, sections 7 and 11). */
  dimensions: z.strictObject({ lengthM: z.number().positive(), beamM: z.number().positive(), depthM: z.number().positive().optional(), draughtM: z.number().positive(), weatherDeckM: z.strictObject({ aft: z.number().positive(), amidships: z.number().positive(), forward: z.number().positive() }).optional() }),
  machinery: z.strictObject({
    shaftHorsepower: z.number().positive(),
    shafts: z.number().int().min(1).max(4),
    /** A motor ship's main engines are counted here, and its engine rooms as boiler rooms, with `diesel` set. */
    boilers: z.number().int().positive(),
    maxSpeedKnots: z.number().positive(),
    diesel: z.boolean().optional(),
  }),
  fuel: z.strictObject({ tons: z.number().positive(), enduranceNmi: z.number().positive(), atKnots: z.number().positive() }),
  /** Greatest thicknesses in millimetres; 0 where the class had none. */
  armour: z.strictObject({
    belt: z.number().min(0),
    deck: z.number().min(0),
    turretFace: z.number().min(0),
    barbette: z.number().min(0),
    conningTower: z.number().min(0),
    /** Carriers: an armoured flight deck. */
    flightDeck: z.number().min(0).optional(),
    /** Carriers: the sides of an armoured hangar. */
    hangarSide: z.number().min(0).optional(),
  }),
  /** What the damage model builds the ship's compartments from (`doc/simulation/damage.md`). */
  layout: z.strictObject({
    boilerRooms: z.number().int().positive(),
    engineRooms: z.number().int().positive(),
    /** Whether boiler and engine rooms alternate (the unit system), so one hit can't stop the ship. */
    unitMachinery: z.boolean(),
    /** The depth of the side protection against torpedoes at its deepest, in metres; 0 for none. */
    torpedoDefenceDepthM: z.number().min(0),
    /** Whether a centreline bulkhead divides the machinery spaces, which makes flooding one-sided. */
    centrelineBulkhead: z.boolean(),
    /** Where a carrier's petrol tanks are about her machinery, where it is known; unset, at both ends in a fleet carrier and forward in a smaller. */
    aviationFuel: z.array(z.enum(['aft', 'forward'])).nonempty().optional(),
    /** How many emergency diesel generators she has, where it is known; unset, one in a destroyer and two in any other. */
    emergencyDiesels: z.number().int().min(0).max(2).optional(),
    /** Her metacentric height at full load, in metres, where it is known; unset, a figure for her type. */
    gmM: z.number().positive().optional(),
  }),
  main: z.array(turret),
  batteries: z.array(battery),
  torpedoes: z.array(torpedoTubes),
  aircraft: z.strictObject({
    /** Aircraft normally carried: a carrier's air group, a cruiser's floatplanes. */
    carried: z.number().int().min(0),
    catapults: z.number().int().min(0),
    /** The floatplane a ship that isn't a carrier flew. */
    floatplane: id.optional(),
    /** Carriers only. */
    flightDeck: z.strictObject({ lengthM: z.number().positive(), widthM: z.number().positive(), lifts: z.number().int().positive(), hangarDecks: z.number().int().positive() }).optional(),
  }),
  crew: z.number().int().positive(),
  /** A submarine under water: her best speed, how far her battery took her and at what speed, and her test depth. */
  submerged: z.strictObject({ maxSpeedKnots: z.number().positive(), enduranceNmi: z.number().positive(), atKnots: z.number().positive(), testDepthM: z.number().positive() }).optional(),
  /** What an auxiliary or merchant ship carried: cargo, oil for other ships, troops, aircraft as cargo. */
  carries: z.strictObject({ cargoTons: z.number().min(0).optional(), oilTons: z.number().min(0).optional(), troops: z.number().int().min(0).optional(), aircraft: z.number().int().min(0).optional() }).optional(),
  /**
   * An oiler built or taken over by a navy to fuel its fleet at sea, rather than a merchant tanker: rigged to fuel
   * ships alongside under way, and gunned at both ends.
   */
  fleetOiler: z.literal(true).optional(),
  ...sourced,
})

/** One per line, in name order. */
const FATES = [
  'constructiveLoss',
  'expended',
  'scuttled',
  'sunk',
  'survived',
] as const

/** What a radar set is chiefly for. */
export const SENSOR_ROLES = ['airSearch', 'fireControl', 'surfaceSearch'] as const

export const sensorSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  kind: z.enum(['radar']),
  role: z.enum(SENSOR_ROLES),
  /** The day the set first went to sea. */
  from: date,
  /** The range at which it finds a large ship, in nautical miles. */
  surfaceRangeNmi: z.number().positive(),
  /** The range at which it finds a single aircraft, where it could find aircraft at all. */
  airRangeNmi: z.number().positive().optional(),
  ...sourced,
})

/**
 * How a navy guarded its merchant shipping from a day (`doc/simulation/logistics.md`, "Routed by danger"). A navy's
 * practice on a day is its latest entry on or before it.
 */
export const shippingPracticeSchema = z.strictObject({
  navy,
  /** The day this practice came in. */
  from: date,
  /** The most escorts it gave one convoy. */
  escortsMost: z.number().int().min(0),
  /** Whether its routing staff moved convoys off waters where ships had been lost. */
  routesByLosses: z.boolean(),
  /** The fewest and the most merchant ships it sailed together. A cargo waits for the fewest, within reason. */
  shipsPerSailing: z.strictObject({ least: z.number().int().positive(), most: z.number().int().positive() }),
  /** The days a convoy lies in port for an escort, with none there to give it and danger on its way. */
  waitsForEscortDays: z.number().min(0),
  /** Whether its escort carriers sailed with its large convoys. */
  escortCarriers: z.boolean(),
  /** The share of its cargo ships, and of its tankers, left to bring its country what it lives on; the forces had the rest. Left out for one whose country is not on the chart. */
  tradeShare: z.strictObject({ oil: z.number().min(0).max(1), supplies: z.number().min(0).max(1) }).optional(),
  ...sourced,
})

const manUses = z.strictObject({ ammunitionKg: z.number().min(0), foodKg: z.number().positive(), fuelKg: z.number().min(0), storesKg: z.number().min(0) })

/** What a navy's forces, and its army's, used in a day (`doc/simulation/logistics.md`, "What a base uses"): one file a navy, named for it. */
export const supplyPracticeSchema = z.strictObject({
  navy,
  /** A man ashore: with no enemy ashore with him, and in battle. */
  men: z.strictObject({ battle: manUses, garrison: manUses }),
  /** Men on the ground for each aircraft at a field, who live as its garrison does. */
  groundMen: z.number().min(0),
  /** What goes into one runway, and what a place being built up into a bigger port takes in a day. */
  runwayTons: z.number().min(0),
  buildTonsPerDay: z.number().min(0),
  /** The oil a ship burns in a day lying in port, by type; "other" for those not named. */
  lyingOilTonsPerDay: z.partialRecord(z.enum([...SHIP_TYPES, 'other']), z.number().min(0)),
  ...sourced,
})

const chargeStowage = z.strictObject({ aboard: z.number().int().min(0), pattern: z.number().int().positive() })

/**
 * What a navy hunts submarines with from a day, and how it goes about it (`doc/simulation/submarines.md`, "The hunt"):
 * its latest entry on or before the day.
 */
export const antiSubmarineSchema = z.strictObject({
  navy,
  from: date,
  /** Its escorts' sonar: how far it finds a boat, the speed above which it hears nothing, and on what share of its passes a ship holds her. */
  sonar: z.strictObject({ rangeYards: z.number().positive(), maxKnots: z.number().positive(), holds: z.number().min(0).max(1) }),
  /** The depth charge its ships carry (`aswWeapons/`), how many, and how many they drop at once. */
  charge: id,
  stowage: z.strictObject({ destroyer: chargeStowage, escort: chargeStowage }),
  /** A weapon thrown ahead, and the types of ship that have it. */
  ahead: z.strictObject({ weapon: id, types: z.array(z.enum(['destroyer', 'escort'])).min(1) }).optional(),
  /** The passes a ship makes before the hunt is given up. */
  huntPasses: z.number().int().positive(),
  /** How often an attack by one of its aircraft on a boat caught on the surface sinks her, and how often it damages her. */
  aircraft: z.strictObject({ sinks: z.number().min(0).max(1), damages: z.number().min(0).max(1) }),
  ...sourced,
})

/** A weapon for use against submarines. */
export const aswWeaponSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  from: date,
  kind: z.enum(['aheadThrown', 'depthCharge']),
  chargeKg: z.number().positive(),
  sinkMps: z.number().positive(),
  /** The depths a charge can be set to burst at; none for one that bursts on touching her. */
  depthsM: z.array(z.number().positive()),
  /** How many make a full pattern, and how often one dropped in contact sinks a boat within its depth or damages her. */
  fullPattern: z.number().int().positive(),
  sinks: z.number().min(0).max(1),
  damages: z.number().min(0).max(1),
  ...sourced,
})

/** Waters a side's staff sends its submarines to. */
export const patrolAreaSchema = z.strictObject({
  name: z.string().min(1),
  side: z.enum(['allies', 'japan']),
  /** What lies or passes there: merchant shipping, or the enemy's fleet. */
  task: z.enum(['commerce', 'fleet']),
  centre: position,
  radiusNmi: z.number().positive(),
  /** The bearing ships mostly steer through it: a boat works to and fro across it. */
  lane: z.number().min(0).max(360).optional(),
  /** Boats of the fleet take stations in a line there. */
  line: z.literal(true).optional(),
  ...sourced,
})

/**
 * How a navy used its submarines from a day (`doc/simulation/submarines.md`, "Each navy's practice"): its latest entry
 * on or before the day.
 */
export const submarinePracticeSchema = z.strictObject({
  navy,
  from: date,
  /** The share of its boats sent against shipping, and against the enemy's fleet. */
  tasks: z.strictObject({ commerce: z.number().min(0).max(1), fleet: z.number().min(0).max(1) }),
  /** The torpedoes a boat fires at a ship of each kind. */
  salvo: z.strictObject({ capital: z.number().int().positive(), cruiser: z.number().int().positive(), escort: z.number().int().positive(), merchant: z.number().int().positive() }),
  /** Whether a boat sent after warships attacks merchant ships. */
  merchantsWhenAfterWarships: z.enum(['always', 'never', 'unescorted']),
  /** The share of its attacks by night a boat makes on the surface, where she isn't seen. */
  nightSurface: z.number().min(0).max(1),
  /** Whether a boat runs round a force on the surface to get ahead of it. */
  endAround: z.boolean(),
  /** She is under water by day within this of an enemy airfield. */
  daySubmergedWithinNmi: z.number().min(0),
  /** How many boats are sent out together. */
  packSize: z.number().int().positive(),
  /** Whether boats lie off a target of its carriers to pick up airmen. */
  lifeguard: z.boolean(),
  /** Whether its boats have a radar that warns them of aircraft. */
  airWarning: z.boolean(),
  /** The most days a boat is out, and the days she lies in port between patrols. */
  patrolDays: z.number().positive(),
  refitDays: z.number().min(0),
  /** Whether its boats have a fire-control computer that tracks the target. */
  plot: z.boolean(),
  ...sourced,
})

/** How a navy massed its carriers, from a day until its next entry. */
export const carrierPracticeSchema = z.strictObject({
  navy,
  /** The day this practice came in. */
  from: date,
  /** The carriers in one task force or task group. */
  group: z.number().int().min(1),
  /** The most it sent on one operation, in as many groups. */
  together: z.number().int().min(1),
  /** The destroyers with a whole group. */
  destroyers: z.number().int().min(1),
  ...sourced,
})

export const shipSchema = z.strictObject({
  name: z.string().min(1),
  class: id,
  navy,
  commissioned: date,
  /**
   * When and where she joined the theatre, for a ship that commissioned or came out after 8 June 1942, and when
   * she left it for good where she did. A ship that never came is not in the data.
   */
  joins: z.strictObject({ date, base: id, fix: z.enum(['recorded', 'estimated']) }).optional(),
  leaves: date.optional(),
  /**
   * She came out from the Atlantic through the Panama Canal: she reaches the chart at Balboa and steams on to her
   * `joins` base, on the day she passed the canal where it is on record, or else on a day worked back from her
   * joining (`doc/simulation/canal.md`).
   */
  canal: z.strictObject({ date: date.optional() }).optional(),
  /**
   * The what-if that brings her, for a ship that never came: she is in a war only where it is chosen at the start,
   * and her `joins` is the day and base the what-if has her arrive (`doc/simulation/what-ifs.md`).
   */
  whatIf: id.optional(),
  /**
   * For a carrier, the squadrons she brought into the theatre when she joined it: what she flies on arrival, in
   * place of a group made up from her navy's newest carrier types. None at all (`[]`) for one that only ferried aircraft.
   */
  airGroup: z.array(z.strictObject({ name: z.string().min(1), aircraft: id, count: z.number().int().positive(), experience: z.enum(EXPERIENCE) })).optional(),
  /**
   * The classes she could be rebuilt as, in date order: each open from a day, taking so many days, at the yards
   * named, and under a new name where she took one (`doc/simulation/logistics.md`, "Rebuilds as an order").
   */
  rebuilds: z.array(z.strictObject({ class: id, from: date, days: z.number().int().positive(), yards: z.array(id).min(1), name: z.string().min(1).optional() })).min(1).optional(),
  /**
   * Her minor refits, in date order: the class she becomes (a fit of guns, tubes or aircraft on the same hull), the
   * day it is open from and how many days it takes. Taken at any of her side's bases with a yard, without an order
   * (`doc/simulation/logistics.md`, "Minor refits"). A ship has refits or rebuilds, not both.
   */
  refits: z.array(z.strictObject({ class: id, from: date, days: z.number().int().positive() })).min(1).optional(),
  /** The radar sets she carried, each from the day it was fitted until the day it was taken out, if it was. */
  sensors: z.array(z.strictObject({ sensor: id, from: date, until: date.optional() })).optional(),
  /** What became of it, for the score against history; the war itself may go otherwise. */
  fate: z.strictObject({
    kind: z.enum(FATES),
    /** The day it was lost, or for a survivor the day it left service. */
    date: date.optional(),
    /** In a few words: "Torpedoed by I-19 off Guadalcanal". */
    how: z.string().optional(),
  }),
  ...sourced,
})

const side = z.enum(['allies', 'japan'])

/** A flag officer's grades, the most junior first: an order of seniority, not a list that grows. */
export const ADMIRAL_RANKS = ['rearAdmiral', 'viceAdmiral', 'admiral'] as const

/** The character the admiral brings to a directive, each from 1 to 5; 3 is the staff's standard doctrine (`doc/admirals.md`). */
const trait = z.number().int().min(1).max(5)

/** A day of birth: the war's admirals were born in the 1880s and 1890s, before any `date`. */
const birthday = z.string().regex(/^1[89]\d\d-[01]\d-[0-3]\d$/)

/**
 * A flag officer who could command a task force at sea (`doc/admirals.md`): his grades by date, his commands as
 * history had them, and the character the game gives him. The side's commander-in-chief (the player, or Yamamoto)
 * is not one.
 */
export const admiralSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  born: birthday,
  /** Each flag grade he held in the war and the day he took it, in date order; posthumous ones left out. */
  ranks: z.array(z.strictObject({ rank: z.enum(ADMIRAL_RANKS), from: date })).min(1),
  /** He is not to be had before this day: he came to the theatre, or to flag rank, then. */
  joins: z.strictObject({ date, why: z.string().min(1) }).optional(),
  /**
   * Times history had him away from the fleet ill or wounded: a war opening in one starts with him away until its
   * end. Later ones are not replayed, as the war decides who is worn or hurt.
   */
  away: z.array(z.strictObject({ from: date, until: date, why: z.string().min(1) })).optional(),
  /**
   * The days history took him from command at sea, to a post elsewhere or relieved, in date order: he leaves the fleet
   * on each in every war, for good unless he `returns` (`doc/admirals.md`, "Leaving the fleet").
   */
  leaves: z.array(z.strictObject({ date, returns: date.optional(), why: z.string().min(1) })).optional(),
  /**
   * His commands as history had them, in date order; a war opens with his flag in the flagship of the one he then
   * held. One held ashore names the base its flag flies at (`ashore`, a base of `bases/`): while he holds it he
   * commands nothing at sea (`doc/admirals.md`, "Commands ashore").
   */
  commands: z.array(z.strictObject({ from: date, until: date.optional(), command: z.string().min(1), flagship: id.optional(), ashore: id.optional() })).min(1),
  /** He qualified as a naval aviator (or, in the Japanese navy, came up through aviation). */
  aviator: z.boolean(),
  /** Killed in action or died in the war, as history had it: a war opening after it starts without him. */
  died: z.strictObject({ date, how: z.string().min(1) }).optional(),
  /**
   * The game's reading of his character, from the assessments in his sources: generated, not recorded.
   * Aggression: how readily he closes and how long he stays in a fight. Prudence: how much fuel and how many
   * aircraft he keeps in hand. Nerve: how well he stands strain.
   */
  traits: z.strictObject({ aggression: trait, prudence: trait, nerve: trait }),
  ...sourced,
})

/**
 * A what-if chosen at the start of a war: ships of another theatre that never came, brought into this one
 * (`doc/simulation/what-ifs.md`). Its ships are the records in `ships/` that name it.
 */
export const whatIfSchema = z.strictObject({
  name: z.string().min(1),
  side,
  /** What went otherwise, in a sentence or two, as the choice at the start gives it. */
  summary: z.string().min(1),
  /**
   * Ships that did come into the theatre, brought in sooner by the what-if: each a ship of `ships/` and the day and
   * base she arrives instead of her own `joins`.
   */
  sooner: z.array(z.strictObject({ ship: id, joins: z.strictObject({ date, base: id }) })).min(1).optional(),
  ...sourced,
})

/** What a berth is. One per line, in name order. */
export const BERTH_KINDS = [
  /** Where a ship went aground or was beached: only a ship assigned to it lies there. */
  'aground',
  /** A basin or quay where small craft lie in rows. */
  'boats',
  /** Mooring buoys in open water, bow and stern. */
  'buoy',
  /** A graving dock. */
  'dryDock',
  /** A floating dock. */
  'floatingDock',
  /** A tender at a buoy with small ships nested alongside her. */
  'nest',
  /** Alongside a pier or wharf. */
  'pier',
  /** Alongside mooring quays standing in the water (Ford Island's F berths). */
  'quay',
  /** A seaplane tender's anchorage, off a ramp. */
  'seaplane',
  /** A submarine pier. */
  'submarinePier',
] as const

export type BerthKind = (typeof BERTH_KINDS)[number]

/**
 * A named berth at a base (`doc/interface.md`, "Ships in port"). A scenario can put a ship in it by name; others
 * take a free one that fits them.
 */
const berth = z.strictObject({
  name: z.string().min(1),
  kind: z.enum(BERTH_KINDS),
  /**
   * The middle of the berth. Alongside a quay, pier or dock wall (`pier`, `quay`, `submarinePier`, `boats`) the
   * inboard ship's side lies on it; at a buoy, in a dock or at anchor her middle does.
   */
  position,
  /** Her heading lying there: where her bow points, degrees from north. */
  heading: z.number().min(0).lt(360),
  /** The longest ship it takes, in metres. */
  lengthM: z.number().positive(),
  /**
   * A dock's width inside, in metres, to draw it by: the chart's coast has the docks as land. For a pier the chart's
   * coast leaves out, the breadth of pier inboard of the berth, drawn as a quay.
   */
  widthM: z.number().positive().optional(),
  /** How many ships it takes side by side, the first inboard; 1 if left out. */
  abreast: z.number().int().positive().optional(),
  /** Which of her sides the ships outboard of the first lie on; starboard if left out. */
  outboard: z.enum(['port', 'starboard']).optional(),
  /** "recorded" where a chart or plan of the day gives the berth's place; "estimated" where it was worked out. */
  fix: z.enum(['estimated', 'recorded']),
})

/** When a navy's ships at night light up what they fire on: always, only a ship with no radar to lay her guns, or never. */
export const NIGHT_LIGHTS = ['always', 'never', 'withoutRadar'] as const

/**
 * How a navy's ships fought at night from a date, until the navy's next entry: searchlights trained on the target, star
 * shell burst beyond it, torpedoes before guns, and a plot kept by radar (`doc/simulation/engagements.md`, "The night
 * action").
 */
export const nightFightingSchema = z.strictObject({
  navy,
  /** The day it held from. */
  from: date,
  /** Whether its forces fought from a plot kept off surface radar (a combat information centre), not from the bridge. */
  radarPlot: z.boolean(),
  searchlights: z.enum(NIGHT_LIGHTS),
  starShell: z.enum(NIGHT_LIGHTS),
  /** Whether guns were held until the torpedoes had run. */
  torpedoesFirst: z.boolean(),
  /** Whether a ship close in fired a mount of tubes at a time, keeping the rest; unset, everything that bore. */
  torpedoesByMount: z.boolean().optional(),
  /** The one ship it is of, where a ship fought in her own way before her navy did. */
  ship: id.optional(),
  ...sourced,
})

/** A figure by size of ship: battleships and fleet carriers; cruisers, light and escort carriers; destroyers and escorts. */
const bySize = <Figure extends z.ZodType>(figure: Figure) => z.strictObject({ capital: figure, cruiser: figure, destroyer: figure })

/**
 * What a navy's crews could do from a day (`doc/data/README.md`). Only damage control so far (`doc/simulation/damage.md`):
 * the training and equipment it had, each a particular thing and never one rating. A ship's is the latest of her navy's
 * on or before the day.
 */
export const crewsSchema = z.strictObject({
  navy,
  /** The day it held from. */
  from: date,
  damageControl: z.strictObject({
    /** Fire pumps with their own diesel engines, by size of ship. */
    dieselFirePumps: bySize(z.number().int().min(0)),
    /** How much of what her portable pumps move is by electric ones, which need the ship's power, in cubic metres a minute. */
    electricPumps: bySize(z.number().min(0)),
    /** The share of a ship's company taught at a fire-fighting school, 0 to 1. */
    fireSchooled: z.number().min(0).max(1),
    /** Hours to make a holed flight deck fit to fly from at sea; null where it was left for a yard. */
    flightDeckHours: z.number().positive().nullable(),
    /** Fog nozzles and foam at the repair stations in quantity. */
    fogAndFoam: z.boolean(),
    /** Sprinklers and water curtains in carriers' hangars. */
    hangarSprinklers: z.boolean(),
    /** A fire main in loops with cross-connections: a cut riser is shut off and the rest keeps its pressure. */
    loopedFireMain: z.boolean(),
    /** What her portable pumps move together, in cubic metres a minute, by size of ship. */
    portablePumps: bySize(z.number().min(0)),
    /** Wing spaces are flooded from the sea by valves worked from a distance, and need no pump and no power. */
    seaValveCounterFlooding: z.boolean(),
    /** Paint, linoleum, wooden furniture and loose bedding taken out of ships. */
    stripped: z.boolean(),
    /** Petrol tanks walled in with concrete or water. */
    tanksProtected: z.boolean(),
  }),
  ...sourced,
})

/**
 * How a navy's carriers worked their aircraft from a day (`doc/simulation/air.md`): their searches, their strikes and
 * their patrols. A navy's practice on a day is its latest entry on or before it.
 */
export const airOperationsSchema = z.strictObject({
  navy,
  /** The day these figures hold from. */
  from: date,
  /** The sorties a field's bomber flew in a month, over all there were on hand, fit to fly or not. */
  bomberSortiesAMonth: z.number().positive(),
  /** The most fighters a field keeps at a time over ships of its side's that the enemy's aircraft can reach: a force with troops, or stores for a base being fought for; and any other convoy. */
  fightersOver: z.strictObject({ convoy: z.number().int().min(0), operation: z.number().int().min(0) }),
  /** The share of its aircraft lost on each sortie to something other than the enemy: crashes, weather, lost their way, engines. */
  lostASortie: z.strictObject({ bomber: z.number().positive().max(0.1), fighter: z.number().positive().max(0.1) }),
  /** The share of all on hand lost in a month apart from sorties against the enemy: test flights, training, ferrying, accidents on the ground. */
  lostAMonth: z.number().positive().max(0.5),
  /** The share of the crews of lost aircraft that come back to fly: shot down in a bomber or a fighter, from a carrier, or lost to something other than the enemy. */
  crewsBack: z.strictObject({ bomber: z.number().min(0).max(1), carrier: z.number().min(0).max(1), fighter: z.number().min(0).max(1), operations: z.number().min(0).max(1) }),
  ...sourced,
})

export const airPracticeSchema = z.strictObject({
  navy,
  /** The day this practice came in. */
  from: date,
  search: z.strictObject({
    /** How far the second search of the day goes, after noon, where it went further than the first. */
    afternoonRangeNmi: z.number().positive().optional(),
    /** Who flies a carrier force's search, in the order they are called on. */
    flownBy: z.array(z.enum(['carrierAttack', 'carrierScout', 'floatplane'])).min(1),
    /** Whether one carrier of a group flies all its carrier aircraft's searches. */
    dutyCarrier: z.boolean(),
    /** The most carrier aircraft a group gives to one search. */
    carrierAircraft: z.number().int().min(0),
    rangeNmi: z.number().positive(),
    /** How far a search toward ships already reported goes, where it went further than one all round. */
    reportRangeNmi: z.number().positive().optional(),
    /** Degrees between neighbouring lines. */
    lineDegrees: z.number().positive(),
    /** The sector searched with a report to steer by, and with none; 360 is all round. */
    sectorWithReport: z.number().positive().max(360),
    sectorWithout: z.number().positive().max(360),
    /** Aircraft flying each line together. */
    perLine: z.number().int().min(1).max(2),
    /** 2 where a second aircraft followed each line later, to see what the first passed in the dark. */
    phases: z.number().int().min(1).max(2),
    /** What a carrier's scout does on finding the enemy. */
    onContact: z.enum(['attack', 'hold']),
    /** The bomb a carrier's scout carried, where it carried one. */
    scoutBombKg: z.number().positive().optional(),
  }),
  strike: z.strictObject({
    /** Who leaves together: a carrier's deckloads, each deckload alone, or the task force's carriers as one wave. */
    together: z.enum(['carrier', 'deckload', 'force']),
    /** The heights each kind of attack comes in at, in feet. */
    diveFt: z.number().positive(),
    torpedoFt: z.number().positive(),
    levelFt: z.number().positive(),
    /** Where aircraft are armed and wait. */
    armedIn: z.enum(['deck', 'hangar']),
    /** Aircraft that go with a strike only to find its target, one out on each side, and not to attack; none where a navy sent none. */
    contactAircraft: z.number().int().min(0),
    /** Whether carriers hold their torpedo planes back from ships until their dive bombers have been at them. */
    torpedoesHeldBack: z.boolean(),
  }),
  patrol: z.strictObject({
    /** The height a fighter patrol stands at, in feet. */
    capFt: z.number().positive(),
    /** Whether fighters are directed from the ship on a radar plot. */
    directed: z.boolean(),
    /** The plot gives the director an estimate of a raid's height too, so fighters can be sent up to one they don't see. */
    plotsHeight: z.boolean().optional(),
    /** Dive bombers kept as a low patrol against torpedo planes. */
    inner: z.number().int().min(0),
  }),
  /**
   * The aerial torpedoes the navy sent forward for its land aircraft, to a field the record gives none: how many a field was
   * kept supplied with once it had been held long enough, counted from no earlier than `since`. Left out where it sent none.
   */
  ashore: z.strictObject({ torpedoes: z.number().int().positive(), since: date }).optional(),
  /** Whether fuel lines are drained and filled with inert gas when a raid is coming. */
  fuelPurged: z.boolean(),
  ...sourced,
})

/**
 * How a navy flew special attack from a day (`doc/kamikaze-design.md`), once its side had come to it: a day's practice is the
 * latest entry on or before it, else the earliest. A navy with none never comes to it.
 */
export const specialAttackSchema = z.strictObject({
  navy,
  from: date,
  /** What was to be held at all costs: boxes on the chart, by name. A base inside any of them is inside the line. */
  line: z.array(z.strictObject({ name: z.string().min(1), south: z.number(), north: z.number(), west: z.number(), east: z.number() })).min(1),
  /** A flight: the most special aircraft in it, and the escorts sent with each. */
  flight: z.strictObject({ attackers: z.number().int().min(1), escortsPerAttacker: z.number().min(0) }),
  /** The heights flights go in at, in feet, and the share that go in high. */
  approach: z.strictObject({ highFt: z.number().positive(), lowFt: z.number().positive(), highShare: z.number().min(0).max(1) }),
  ...sourced,
})

/**
 * What a navy did about special attack, by the days since its side's ships first met it. The entry in force is the one with
 * the most days not over those gone; before it is met there is none.
 */
export const specialDefenceSchema = z.strictObject({
  navy,
  /** Days since its ships were first struck that this comes into force. */
  afterDays: z.number().int().min(0),
  /** Fighters over the ships: the least share of those ready, their height in feet, and the share of them kept low. */
  patrol: z.strictObject({ share: z.number().min(0).max(1), capFt: z.number().positive(), lowShare: z.number().min(0).max(1) }),
  /** Destroyers on picket: with a carrier force, and round a landing. */
  pickets: z.strictObject({
    force: z.strictObject({ ships: z.number().int().min(1), nmi: z.number().positive() }).optional(),
    landing: z.strictObject({ stations: z.number().int().min(1), ships: z.number().int().min(1), nmi: z.number().positive() }).optional(),
  }).optional(),
  /** Its carriers go with every landing his aircraft reach, and stay by it until there are fighters ashore to take it over. */
  carriersStay: z.boolean().optional(),
  /** Fighters kept over the enemy's airfields by day: the share of those not on patrol. */
  blanket: z.strictObject({ share: z.number().min(0).max(1) }).optional(),
  /** What its ships' guns have come to, in rounds to stop one aircraft by calibre (`crash.ts`); the heavy ones' with proximity fuzes, and the share fired so. */
  gunnery: z.strictObject({
    proximity: z.strictObject({ rounds: z.number().positive(), share: z.number().min(0).max(1) }),
    rounds: z.strictObject({ close: z.number().positive(), heavy: z.number().positive(), machineGun: z.number().positive(), medium: z.number().positive(), threeInch: z.number().positive() }),
  }).optional(),
  ...sourced,
})

/** How a base's gun was emplaced. One per line, in name order. */
export const EMPLACEMENTS = [
  /** Under concrete or rock, firing through an embrasure: a cave gun, a casemated battery. */
  'casemate',
  /** A mobile gun in a pit or behind sandbags: nearly every anti-aircraft gun, field and tractor-drawn guns. */
  'field',
  /** A fixed mount in an open pit or on a barbette, with or without a shield: most coast guns, mortar pits. */
  'open',
  /** An armoured turret ashore (Fort Drum; the turrets landed from ships). */
  'turret',
] as const

/** What a port's cargo goes ashore over. One per line, in name order. */
export const UNLOADING_OVER = [
  'beach',
  'lighters',
  'wharves',
] as const
export type UnloadingOver = (typeof UNLOADING_OVER)[number]

export type Emplacement = (typeof EMPLACEMENTS)[number]

/** What a base's gun could fire on. One per line, in name order. */
export const GUN_ROLES = [
  /** Aircraft only. */
  'antiAircraft',
  /** Ships and landing craft only. */
  'coast',
  /** Both: a high-angle mount sited to bear on the sea. */
  'dualPurpose',
] as const

/** What a field's runways were made of. One per line, in name order. */
/** What the ground a base stands on is like to fight over (`land/ground.ts`). */
export const GROUND_KINDS = [
  /** Hills, jungle, swamp or caves, with country to fall back to. */
  'broken',
  /** Too small to have anywhere to fall back to. */
  'islet',
  /** Easily crossed, with country to fall back to. */
  'open',
] as const
export type GroundKind = (typeof GROUND_KINDS)[number]

export const FIELD_SURFACES = [
  /** Crushed and rolled coral. */
  'coral',
  /** Graded earth, gravel or clay: soft after rain. */
  'earth',
  'grass',
  /** Concrete or asphalt. */
  'paved',
  /** Pierced steel planking (Marston mat) laid on a graded strip. */
  'steelMat',
] as const

/** The kinds of port, by the room, stocks and repairs they have. One per line, in name order. */
export const PORT_KINDS = [
  'anchorage',
  'fleetBase',
  'harbour',
] as const

export const baseSchema = z.strictObject({
  name: z.string().min(1),
  /** Where ships lie: a point on water open to the sea in the land mask. */
  position,
  /** Who held it from each date, the first entry on or before 8 December 1941. */
  owners: z.array(z.strictObject({ from: date, side, navy })).min(1),
  /** What it was when the war opened, or all the war where it has no `ports`. */
  port: z.enum(PORT_KINDS),
  /**
   * What the place grew into while a side held it, in date order (`data/ports.ts`): the kind of port it was from a day,
   * for the navy whose work it was. The war's score keeps the base's own `port`, so history's ledger doesn't move.
   */
  ports: z.array(z.strictObject({
    /** The day it had this in history. A base taken later than in history has it as long after it was taken as history did, and never sooner. */
    from: date,
    navy,
    port: z.enum(PORT_KINDS),
    /** The day that is counted from: work on it began. Left out, the day its side took the base. */
    begun: date.optional(),
    /** The kind of port it repairs ships as, where that is less than its room: a lagoon with repair ships and no yard. */
    repairs: z.enum(PORT_KINDS).optional(),
    /** The largest ship its docks could lift, in tons. */
    dockTons: z.number().positive().optional(),
    /** The oil its tanks held, in tons. */
    depotTons: z.number().positive().optional(),
    /** How cargo goes ashore from then, where that isn't what its kind of port gives. */
    unloading: z.strictObject({ over: z.enum(UNLOADING_OVER), tonsPerDay: z.number().positive(), oilTonsPerDay: z.number().positive().optional() }).optional(),
    /** "recorded" where an opened source gives the day; "estimated" where the day or the kind is a judgement. */
    fix: z.enum(['estimated', 'recorded']),
    /** What it had by then, in a sentence. */
    why: z.string().min(1),
  })).min(1).optional(),
  /**
   * The ground a fight for it is on: its kind, and the fortified defences prepared there, by whose men they were and
   * the day they are counted from (left out, before the war opened). It describes the place and never how a fight went.
   */
  ground: z.strictObject({
    kind: z.enum(GROUND_KINDS),
    prepared: z.array(z.strictObject({ navy, from: date.optional() })).min(1).optional(),
    /** "recorded" where an opened source describes it; "generated" where worked out from the land mask (`scripts/buildGround.ts`). */
    fix: z.enum(['generated', 'recorded']),
  }),
  /** Where its water came from, where the record says an enemy ashore could take it: outside the ground a garrison holds. */
  water: z.enum(['outside']).optional(),
  /**
   * How cargo goes ashore there, and the tons of it in a day the port could work: at its wharves, by lighter from an
   * anchorage, or over a beach. The earliest rate the record gives; what its holders built there later is in `ports`.
   */
  unloading: z.strictObject({
    over: z.enum(UNLOADING_OVER),
    tonsPerDay: z.number().positive(),
    /** The oil it could take in a day, where that isn't what it goes in over gives (`logistics/unloading.ts`). */
    oilTonsPerDay: z.number().positive().optional(),
    /** "recorded" where an opened source gives the rate; "estimated" where worked out from one; "generated" from the port's kind (`scripts/buildGround.ts`). */
    fix: z.enum(['estimated', 'generated', 'recorded']),
  }),
  /** The largest ship its dry or floating docks could lift, in tons; left out where it had none. */
  dockTons: z.number().positive().optional(),
  /**
   * Where the chart draws its flag and name, where its position, on the water ships arrive at, would put them out
   * in the harbour: ashore at the yard. Within 3 nautical miles of its position.
   */
  marker: position.optional(),
  /**
   * The entrance channel, seaward end first, where the entrance is narrower than the land mask can show
   * (`scripts/buildLand.ts` opens it as sea).
   */
  channel: z.array(position).min(2).optional(),
  /** What could fly from it: land aircraft, seaplanes and flying boats, or both. Left out where nothing could. */
  airfield: z.strictObject({
    land: z.boolean(),
    seaplanes: z.boolean(),
    /** When its strip was first fit to fly from, where that was after the war opened: until then it is a site to build on. */
    landFrom: date.optional(),
    /**
     * Its fields for land aircraft, one entry a field. Left out, the war gives it one generated field. Work done on a
     * field stays with the place: whoever takes the base has what was built and can finish what was begun.
     */
    fields: z.array(z.strictObject({
      /** As the record names it. */
      name: z.string().min(1),
      /** Whose engineers began it. */
      navy,
      /** The day work on it began, where on record. */
      begun: date.optional(),
      /** The day it was first fit to fly from, where that was after 8 December 1941; left out, it was in use when the war opened. */
      from: date.optional(),
      /** The day it was given up while its side still held the base. */
      until: date.optional(),
      /** How many runways it had. */
      runways: z.number().int().positive(),
      /** Its longest runway, in metres, as first opened. */
      lengthM: z.number().positive().optional(),
      surface: z.enum(FIELD_SURFACES).optional(),
      /** The aircraft it was laid out to hold: its revetments, hardstands or dispersals where a source counts them. */
      aircraft: z.number().int().positive().optional(),
      /** "recorded" where a source gives the field and its date; "estimated" where worked out. */
      fix: z.enum(['estimated', 'recorded']),
    })).min(1).optional(),
    /** The aerial torpedoes kept there for land aircraft, each entry until the next: the most sent out at once, where on record. */
    torpedoes: z.array(z.strictObject({
      navy,
      from: date,
      /** The day the field's aircraft gave torpedoes up. */
      until: date.optional(),
      count: z.number().int().positive(),
      fix: z.enum(['estimated', 'recorded']),
    })).min(1).optional(),
  }).optional(),
  /**
   * Its oil: what its fields give, or what reaches it from outside the theatre, in tons a day; and what its tanks
   * held when the war opened. Where neither is on record the war gives it a stock by the size of its port.
   */
  oil: z.strictObject({ perDay: z.number().positive().optional(), depotTons: z.number().positive().optional() }).optional(),
  /** The supplies (ammunition, stores, food) its hinterland or the world outside the theatre sends it, in tons a day. */
  suppliesPerDay: z.number().positive().optional(),
  /** Those supplies come out of the ground there (ore, coal, rice, bauxite): they go to whoever holds it, and are of use only at his home ports (`logistics/trade.ts`). */
  suppliesFromTheGround: z.literal(true).optional(),
  /** What the country behind a home port uses each day, in tons, before its forces have any. */
  home: z.strictObject({ oilPerDay: z.number().positive().optional(), suppliesPerDay: z.number().positive().optional() }).optional(),
  /** What its dumps held when the war opened, in tons of supplies (ammunition, aviation fuel, stores and food), where on record. */
  suppliesDepotTons: z.number().positive().optional(),
  /** Its air warning radar: when it began to work and how far it found aircraft. */
  airWarning: z.strictObject({ from: date, rangeNmi: z.number().positive() }).optional(),
  /** It holds the Panama Canal's locks, a target that shuts the canal (`doc/simulation/canal.md`). One base at most. */
  canal: z.literal(true).optional(),
  /**
   * A coral reef lies off its landing beaches that boats could not count on crossing: assault troops cross it in
   * tracked landing vehicles, or wade from its edge (Betio, 20 November 1943).
   */
  reef: z.literal(true).optional(),
  /**
   * The guns of its defence, battery by battery: coast guns, anti-aircraft guns and those that were both. Each is
   * there for the side that manned it, from its day, while that side holds the base (`doc/bases-design.md`).
   */
  guns: z.array(z.strictObject({
    /** The battery as the record names it ("Battery Wheeler", "Peacock Point"), or what it was ("25 mm machine cannon"). */
    battery: z.string().min(1),
    /** Whose garrison manned it. */
    navy,
    /** Its gun, a file of `guns/`. */
    gun: id,
    /** The number of mounts and the barrels in each, as in a class's `batteries`. */
    mounts: z.number().int().positive(),
    barrels: z.number().int().min(1).max(8),
    role: z.enum(GUN_ROLES),
    emplacement: z.enum(EMPLACEMENTS),
    /** The day it was first manned, where that was after 8 December 1941; left out, it was there when the war opened. */
    from: date.optional(),
    /** The day it was taken away or struck off while its own side still held the base. Never the day the base fell. */
    until: date.optional(),
    /** "recorded" where a source gives this gun and this number here; "estimated" where either was worked out. */
    fix: z.enum(['estimated', 'recorded']),
  })).min(1).optional(),
  /** Its named berths and moorings, where the record has them. Ships it has no berth for lie at moorings in its open water. */
  berths: z.array(berth).min(1).optional(),
  /**
   * The fairways kept clear of moorings, each a line of positions: the channels ships pass through to and from the
   * sea, beyond the one from the harbour's middle to the sea that every base has worked out for it.
   */
  fairways: z.array(z.array(position).min(2)).min(1).optional(),
  /** The way ships at moorings in its open water lie, degrees from north; worked out from its latitude if left out. */
  mooringHeading: z.number().min(0).lt(360).optional(),
  /**
   * Wrecks lying in its berths that are no ships of the war's (`doc/interface.md`, "Ships in port"): each where she
   * lay, how, and from and until when. A ship of `ships/` is drawn as her class; one with no file needs her size.
   */
  wrecks: z.array(z.strictObject({
    name: z.string().min(1),
    ship: id.optional(),
    lengthM: z.number().positive().optional(),
    beamM: z.number().positive().optional(),
    berth: z.string().min(1),
    /** Her place in the berth, counted from 0 inboard. */
    slot: z.number().int().min(0).optional(),
    how: z.enum(['capsized', 'sunk']),
    from: date,
    /** The day she was raised, righted or towed out, where she was. */
    until: date.optional(),
  })).min(1).optional(),
  ...sourced,
})

/** A formation, or so many of its men, with a force at sea when the war opens. */
const aboard = z.strictObject({ unit: id, men: z.number().int().positive().optional() })

/** A group of ships at sea when the war opens. */
const scenarioForce = z.strictObject({
  name: z.string().min(1),
  side,
  position,
  speedKnots: z.number().min(0),
  /** Where it was bound, where that is on record: a base, or a position. */
  boundFor: z.union([id, position]).optional(),
  /** Submarines on patrol: the base they sailed from, or were to go back to, when their time on station is up. */
  patrolFrom: id.optional(),
  /** The day they left that station, where the record has it or it can be worked out; otherwise their staff keeps them there its own time. */
  patrolUntil: date.optional(),
  /** Where they were sent on to then, and until when; otherwise they go back to that base. */
  patrolThen: z.strictObject({ position, until: date.optional() }).optional(),
  ships: z.array(id).min(1),
  /** How its place is known; "estimated" where the record gives a day's run rather than a fix. */
  fix: z.enum(['estimated', 'recorded']),
  /** Oil in its oilers' cargo tanks, for the ships they fuel; how it is known is in `fuelNotes`. */
  oilTons: z.number().min(0).optional(),
  /**
   * Ships whose tanks were not full on the day: each one's fuel as a share of her tanks, and oil she carried over and
   * above them in drums or spare spaces, in tons. Every ship not named has her tanks full. How each figure is known
   * (recorded, or worked out and how) is in `fuelNotes`.
   */
  fuel: z.record(id, z.strictObject({ share: z.number().min(0).max(1), extraTons: z.number().positive().optional() })).optional(),
  fuelNotes: z.string().optional(),
  /** The transports and cargo ships in company, by class. */
  merchants: z.record(id, z.number().int().positive()).optional(),
  /** The formations aboard: a whole formation, or so many of its men where the rest were elsewhere. */
  troops: z.array(aboard).min(1).optional(),
  /** Supplies aboard, where on record; otherwise what the staff would load for the men aboard. */
  suppliesTons: z.number().positive().optional(),
  /** What it had been ordered to do, where that is on record. */
  mission: z.strictObject({ kind: z.enum(['cover', 'invade', 'reinforce']), base: id }).optional(),
  /** The men it had put ashore on a base of the enemy's before the war opens, still fighting for it then. */
  ashore: z.strictObject({ base: id, troops: z.array(aboard).min(1) }).optional(),
  notes: z.string().optional(),
})

/** Ships lying at a base when the war opens. */
/**
 * A ship's berth at her base when the war opens: one of the base's `berths` by name, her place in it counted from 0
 * inboard where it takes several abreast, and how her berth is known ("recorded" from a berthing plan or chart of
 * the day, "estimated" where it was worked out).
 */
const scenarioBerth = z.strictObject({
  berth: z.string().min(1),
  slot: z.number().int().min(0).optional(),
  fix: z.enum(['estimated', 'recorded']),
})

const scenarioPort = z.strictObject({
  base: id,
  ships: z.array(id).min(1),
  /** The berths of those of its ships whose berth is known, by ship. */
  berths: z.record(id, scenarioBerth).optional(),
  notes: z.string().optional(),
})

/** A ship in commission that can't sail: sunk in harbour and to be raised, under repair, in refit. */
const scenarioLaidUp = z.strictObject({
  ship: id,
  base: id,
  /** The day it was fit for sea again in the event. */
  until: date,
  why: z.string().min(1),
  /** The class she is being rebuilt as, where that is why she is laid up: she comes out as it. */
  rebuilding: id.optional(),
  berth: scenarioBerth.optional(),
  /** Sunk or beached where she lies, until the day she was refloated: she is drawn so (`doc/interface.md`, "Ships in port"). */
  settled: z.strictObject({ how: z.enum(['beached', 'sunk']), until: date }).optional(),
})

/** A ship in commission that is outside the chart or not yet assigned to the theatre. */
const scenarioElsewhere = z.strictObject({
  ship: id,
  where: z.string().min(1),
  /** When and where it joined the theatre, where it did. */
  arrives: z.strictObject({ date, base: id }).optional(),
})

/** The squadrons at a carrier or a base when a scenario opens. */
const scenarioAirGroup = z.strictObject({
  /** The carrier or the base they are at: one of the two. */
  ship: id.optional(),
  base: id.optional(),
  squadrons: z.array(z.strictObject({ name: z.string().min(1), aircraft: id, count: z.number().int().positive(), experience: z.enum(EXPERIENCE) })).min(1),
})

/** One per line, in name order. */
export const CRAFT_KINDS = [
  'barge',
  'explosiveMotorBoat',
  'landingCraft',
  'landingShip',
  'minesweeper',
  'motorTorpedoBoat',
  'patrolCraft',
  'submarineChaser',
] as const
export type CraftKind = (typeof CRAFT_KINDS)[number]

/** A class of small craft: they sail, fight and are lost as a flotilla's count, never one by one. */
export const craftSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  kind: z.enum(CRAFT_KINDS),
  tons: z.number().positive(),
  speedKnots: z.number().positive(),
  enduranceNmi: z.number().positive(),
  guns: z.array(z.strictObject({ gun: id, barrels: z.number().int().positive() })),
  torpedoes: z.strictObject({ torpedo: id, tubes: z.number().int().positive() }).optional(),
  depthCharges: z.number().int().positive().optional(),
  /** The charge an explosive boat carries in her bow. */
  chargeKg: z.number().positive().optional(),
  sonar: z.boolean().optional(),
  /** What one craft lands or carries. */
  carries: z.strictObject({ troops: z.number().int().positive().optional(), cargoTons: z.number().positive().optional() }).optional(),
  /** Tracked: it crosses a reef and climbs the beach (`doc/simulation/land.md`, "Reefs and the beach"). */
  amphibious: z.literal(true).optional(),
  crew: z.number().int().positive(),
  ...sourced,
})

/**
 * When a flotilla or a stock of merchant ships is there: in a war opening on `scenario`, from its first day; or, with
 * `from`, arriving on that date in any war then under way (new building, or ships sent from another theatre).
 */
const present = {
  scenario: date.optional(),
  from: date.optional(),
}

/**
 * An air unit that comes into the theatre during the war: so many aircraft of a type, at a base, from a day. Those
 * there when a scenario opens are in its `air.json`.
 */
export const airUnitSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  aircraft: id,
  count: z.number().int().positive(),
  experience: z.enum(EXPERIENCE),
  base: id,
  from: date,
  /**
   * The names of units already in the war that it was made from, or was under another name: a scenario's squadrons,
   * or other air units. Their aircraft are not counted twice (`air/arrivals.ts`).
   */
  formedFrom: z.array(z.string().min(1)).min(1).optional(),
  /** Formed for special attack: it comes on its day, or once its side has authorised that if later. */
  special: z.literal(true).optional(),
  ...sourced,
})

/** A flotilla: so many craft of a class at a base. */
export const flotillaSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  craft: id,
  count: z.number().int().positive(),
  base: id,
  ...present,
  ...sourced,
})

/** Merchant ships of a class at a base: unnamed, and a count until a convoy takes them to sea. */
export const merchantSchema = z.strictObject({
  navy,
  class: id,
  count: z.number().int().positive(),
  base: id,
  ...present,
  ...sourced,
})

/** One per line, in name order. */
export const GROUND_SERVICES = [
  'army',
  'marines',
  'navalLanding',
] as const

/** A named formation of troops. */
export const groundUnitSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  service: z.enum(GROUND_SERVICES),
  men: z.number().int().positive(),
  /** What a man of it is worth in a fight beside a trained and equipped regular, who is 1. Left out, 1. */
  quality: z.number().positive().max(2).optional(),
  /**
   * Where it was, in date order: the first is when it came into the theatre. A war finds it at the last on or before
   * its opening, and lost if the enemy holds that base by then; one that comes later arrives at its first.
   */
  stations: z.array(z.strictObject({ from: date, base: id })).min(1),
  /** The formations, by id, that it was made from: their men are not counted twice (`logistics/supply.ts`). */
  formedFrom: z.array(id).min(1).optional(),
  ...sourced,
})

/** A scenario's air groups: `air.json` in its folder. */
export const scenarioAirSchema = z.strictObject({
  groups: z.array(scenarioAirGroup),
  ...sourced,
})

/** A way over land between two bases (`doc/simulation/land.md`, "Marching overland"). The same for either side. */
export const landRouteSchema = z.strictObject({
  /** The two bases, in name order. */
  between: z.tuple([id, id]),
  /** Its length, in nautical miles. */
  nmi: z.number().positive(),
  /** The line it follows from the first base to the second: for the chart, and for a column's place on it. */
  path: z.array(position).min(2),
  /** So many of its miles are a foot track, and the end they lie at. With no end named, all of it is track. */
  track: z.strictObject({ nmi: z.number().positive(), at: id.optional() }).optional(),
  /** The rivers on it whose bridges or ferries an army falling back can break. Left out, none. */
  rivers: z.number().int().positive().optional(),
  /** A railway runs with it. */
  rail: z.literal(true).optional(),
  /** The end that lies over water, and whether a causeway joined it. */
  crossing: z.strictObject({ to: id, causeway: z.literal(true).optional() }).optional(),
  /** Whether its length was read on an opened page or worked out from the land mask (`scripts/buildLandRoutes.ts`). */
  fix: z.enum(['generated', 'recorded']),
  ...sourced,
})

/**
 * Whether an army's commanders gave up a force that was cut off and could not go on, from a day
 * (`doc/simulation/land.md`, "Giving up"). A navy's practice on a day is its latest entry on or before it, and speaks
 * for its army, its marines and its landing forces alike.
 */
export const surrenderPracticeSchema = z.strictObject({
  navy,
  /** The day it held from. */
  from: date,
  /** Whether a commander of it would surrender his force. */
  capitulates: z.boolean(),
  /** The share taken alive of men it left behind, or of a force of it destroyed. */
  prisoners: z.number().min(0).max(1),
  ...sourced,
})

/**
 * Men taken prisoner in history by one surrender or in one battle, for "War" to set beside the men this war has taken
 * (`doc/simulation/war.md`). Only what an opened source gives a figure and a day for.
 */
export const prisonersSchema = z.strictObject({
  /** Where they were taken, as a reader would name it. */
  name: z.string().min(1),
  /** The side the men fought on. */
  side: z.enum(['allies', 'japan']),
  /** The day they are counted from: the surrender's, or the last day the figure is for. */
  date,
  men: z.number().int().positive(),
  ...sourced,
})

/**
 * A scenario is a folder, `src/data/scenarios/<start date>/`: `scenario.json` (this) and a file for each navy's
 * ships (`scenarioNavySchema`), so each navy's can be compiled on its own.
 */
export const scenarioSchema = z.strictObject({
  name: z.string().min(1),
  /** The instant the war opens, GMT. */
  start: z.strictObject({ date, hourGmt: z.number().int().min(0).max(23) }),
})

/** An army on the road when a scenario opens: the road, the base it left, the miles it has done and who is in it. */
const scenarioMarch = z.strictObject({
  /** Its file's name in landRoutes/. */
  road: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*--[a-z0-9]+(-[a-z0-9]+)*$/),
  from: id,
  doneNmi: z.number().min(0),
  troops: z.array(aboard).min(1),
})

/** Where one navy's ships were when a scenario opens. A force goes in the file of the navy that commanded it. */
export const scenarioNavySchema = z.strictObject({
  forces: z.array(scenarioForce),
  ports: z.array(scenarioPort),
  laidUp: z.array(scenarioLaidUp),
  elsewhere: z.array(scenarioElsewhere),
  marches: z.array(scenarioMarch).optional(),
  ...sourced,
})

/** One line of a generated range table (`scripts/ballistics.ts`). */
const rangeLine = z.strictObject({
  rangeYards: z.number(),
  elevationDegrees: z.number(),
  timeOfFlightSeconds: z.number(),
  angleOfFallDegrees: z.number(),
  strikingVelocityMps: z.number(),
  sidePenetrationMm: z.number(),
  deckPenetrationMm: z.number(),
})

export const rangeTableSchema = z.strictObject({
  /** The shell's form factor against the drag curve, fitted so the greatest range comes out as published. */
  formFactor: z.number().positive(),
  lines: z.array(rangeLine).min(1),
})

export type Admiral = z.infer<typeof admiralSchema>
export type AdmiralRank = (typeof ADMIRAL_RANKS)[number]
export type AirUnit = z.infer<typeof airUnitSchema>
export type AirOperations = z.infer<typeof airOperationsSchema>
export type AirPractice = z.infer<typeof airPracticeSchema>
export type Aircraft = z.infer<typeof aircraftSchema>
export type AircraftRole = (typeof AIRCRAFT_ROLES)[number]
export type Experience = (typeof EXPERIENCE)[number]
export type Fate = (typeof FATES)[number]
export type ScenarioAirGroup = z.infer<typeof scenarioAirGroup>
export type Gun = z.infer<typeof gunSchema>
export type Torpedo = z.infer<typeof torpedoSchema>
export type WhatIf = z.infer<typeof whatIfSchema>
export type ShipClass = z.infer<typeof classSchema>
export type ShipRecord = z.infer<typeof shipSchema>
export type Sensor = z.infer<typeof sensorSchema>
export type Base = z.infer<typeof baseSchema>
export type Craft = z.infer<typeof craftSchema>
export type Crews = z.infer<typeof crewsSchema>
export type Flotilla = z.infer<typeof flotillaSchema>
export type GroundUnit = z.infer<typeof groundUnitSchema>
export type GunRole = (typeof GUN_ROLES)[number]
export type LandRoute = z.infer<typeof landRouteSchema>
export type Merchant = z.infer<typeof merchantSchema>
export type NightFighting = z.infer<typeof nightFightingSchema>
export type NightLights = (typeof NIGHT_LIGHTS)[number]
export type ScenarioNavy = z.infer<typeof scenarioNavySchema>
/** A scenario with every navy's ships together. */
export type Scenario = z.infer<typeof scenarioSchema> & Pick<ScenarioNavy, 'forces' | 'ports' | 'laidUp' | 'elsewhere'> & { marches: NonNullable<ScenarioNavy['marches']>; airGroups: ScenarioAirGroup[] }
export type Prisoners = z.infer<typeof prisonersSchema>
export type RangeTable = z.infer<typeof rangeTableSchema>
export type AntiSubmarine = z.infer<typeof antiSubmarineSchema>
export type AswWeapon = z.infer<typeof aswWeaponSchema>
export type PatrolArea = z.infer<typeof patrolAreaSchema>
export type SubmarinePractice = z.infer<typeof submarinePracticeSchema>
export type CarrierPractice = z.infer<typeof carrierPracticeSchema>
export type ShippingPractice = z.infer<typeof shippingPracticeSchema>
export type SupplyPractice = z.infer<typeof supplyPracticeSchema>
export type SpecialAttackPractice = z.infer<typeof specialAttackSchema>
export type SpecialDefence = z.infer<typeof specialDefenceSchema>
export type SurrenderPractice = z.infer<typeof surrenderPracticeSchema>
export type Navy = (typeof NAVIES)[number]
export type ShipType = (typeof SHIP_TYPES)[number]

/** Every kind of data, each entry under its id (its file's name). */
export interface GameData {
  admirals: Record<string, Admiral>
  airOperations: Record<string, AirOperations>
  airPractice: Record<string, AirPractice>
  airUnits: Record<string, AirUnit>
  aircraft: Record<string, Aircraft>
  antiSubmarine: Record<string, AntiSubmarine>
  aswWeapons: Record<string, AswWeapon>
  bases: Record<string, Base>
  carrierPractice: Record<string, CarrierPractice>
  classes: Record<string, ShipClass>
  craft: Record<string, Craft>
  crews: Record<string, Crews>
  flotillas: Record<string, Flotilla>
  groundUnits: Record<string, GroundUnit>
  guns: Record<string, Gun>
  landRoutes: Record<string, LandRoute>
  merchants: Record<string, Merchant>
  nightFighting: Record<string, NightFighting>
  patrolAreas: Record<string, PatrolArea>
  prisoners: Record<string, Prisoners>
  rangeTables: Record<string, RangeTable>
  scenarios: Record<string, Scenario>
  sensors: Record<string, Sensor>
  ships: Record<string, ShipRecord>
  shippingPractice: Record<string, ShippingPractice>
  specialAttack: Record<string, SpecialAttackPractice>
  specialDefence: Record<string, SpecialDefence>
  submarinePractice: Record<string, SubmarinePractice>
  supplyPractice: Record<string, SupplyPractice>
  surrenderPractice: Record<string, SurrenderPractice>
  torpedoes: Record<string, Torpedo>
  whatIfs: Record<string, WhatIf>
}

/**
 * Each kind's folder under `src/data/` and the schema its files are held to. One per line, in name order.
 * Scenarios are folders of their own (`scenarioSchema`).
 */
export const DATA_KINDS = {
  admirals: admiralSchema,
  airOperations: airOperationsSchema,
  airPractice: airPracticeSchema,
  airUnits: airUnitSchema,
  aircraft: aircraftSchema,
  antiSubmarine: antiSubmarineSchema,
  aswWeapons: aswWeaponSchema,
  bases: baseSchema,
  carrierPractice: carrierPracticeSchema,
  classes: classSchema,
  craft: craftSchema,
  crews: crewsSchema,
  flotillas: flotillaSchema,
  groundUnits: groundUnitSchema,
  guns: gunSchema,
  landRoutes: landRouteSchema,
  merchants: merchantSchema,
  nightFighting: nightFightingSchema,
  patrolAreas: patrolAreaSchema,
  prisoners: prisonersSchema,
  rangeTables: rangeTableSchema,
  sensors: sensorSchema,
  ships: shipSchema,
  shippingPractice: shippingPracticeSchema,
  specialAttack: specialAttackSchema,
  specialDefence: specialDefenceSchema,
  submarinePractice: submarinePracticeSchema,
  supplyPractice: supplyPracticeSchema,
  surrenderPractice: surrenderPracticeSchema,
  torpedoes: torpedoSchema,
  whatIfs: whatIfSchema,
} as const
