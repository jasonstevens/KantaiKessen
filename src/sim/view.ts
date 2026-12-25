import { portSeen } from './ai/estimate.ts'
import { cannotRebuild, rebuildsOpen, syncRebuilds } from './logistics/rebuild.ts'
import { type SearchView, WEATHER_SECONDS, type WeatherChart, baseRadarNmi, enemyAir, gunRangeNmi, searchViews, weatherChart } from './chartView.ts'
import { radarFit } from './detect/contacts.ts'

import { type BelievedBase, type EnemyFleetView, type StaffPlanView, believedBase, enemyFleetView, plansView } from './staffView.ts'

export type { SearchView, WeatherChart } from './chartView.ts'
import { type AdmiralView, admiralViews } from './admiralView.ts'
export type { AdmiralStatus, AdmiralView } from './admiralView.ts'
import { type FleetView, fleetViews, forceFleetView } from './fleetView.ts'
export type { FleetView } from './fleetView.ts'
import { RANK_NAMES, commanderOf, travellingTo } from './unit/admiral.ts'
import { recallHeard } from './logistics/recall.ts'
import { passageOffered, patchedKnots, steams } from './logistics/passage.ts'
import { refitDue } from './logistics/refit.ts'
import { type Comparison, comparison } from './war/comparison.ts'
import { shipRecord } from './data/ships.ts'
import { navyAt, timeOfDate } from './data/check.ts'
import { nextPort, recordNow, repairsAs } from './data/ports.ts'
import { ALONGSIDE_NMI } from './command.ts'
import { GIRDER_CUT, type Condition, condition, girderGone, modelOf, working } from './combat/damage.ts'
import { DIARY_SHOWN, type DiaryView, diaryView } from './diaryView.ts'
import { type LandingPartyView, landingPartyView, storesDaysAshore } from './landingView.ts'
import { type MendingWays, mendingWays, repairsByPort } from './repairsView.ts'
import { type DisabledOutlook, disabledOutlook, towOffered } from './combat/disabled.ts'
import { patrolAreasOf } from './combat/submarinePractice.ts'
import { STAR_SHELL_LIGHT_NMI, burning, burningShip, puffAt } from './combat/light.ts'
import type { CompartmentKind, CompartmentSide, SystemKind } from './combat/shipModel.ts'
import type { SimTime } from './core/clock.ts'
import { type DeckRates, deckOf } from './air/flights.ts'
import { altitudeOf, stationOf } from './air/height.ts'
import { practiceFor } from './air/practice.ts'
import { type Readiness, isHeld, readinessOf } from './air/readiness.ts'
import { type SpecialAttackView, canBeSpecial, specialReach, specialSide, specialView } from './air/special.ts'
import { aloft, available, cannotOperate, flightCount, homeInfo, homeKey, isAirborne, isReequipping, staffRuns } from './air/squadrons.ts'
import type { AirMission, FlightPhase, Home, Load } from './air/types.ts'
import { type DeckNeed, deckNeed, deckPace, whyNoWind } from './air/wind.ts'
import { type AttackView, type MeetingView, ownAttack, ownMeeting, type RaidLevel, countSeen, countShare, levelsSeen, seenAttacking, theirAttack, theirMeeting } from './air/strikeView.ts'
import { fittedStations } from './combat/formation.ts'
import { type AirTimes, type DeckTimes, type FlightTimes, airTimes } from './air/flightTimes.ts'
import { carries } from './data/lift.ts'
import type { AircraftRole, Base, CraftKind, Experience, GameData, GroundKind, GunRole, Navy, ShipClass, ShipType, UnloadingOver } from './data/schema.ts'
import type { Contact } from './detect/contacts.ts'
import type { Message } from './detect/messages.ts'
import { type FieldView, basedThere, fieldRoom, fieldViews } from './land/fields.ts'
import { hasWorks } from './land/ground.ts'
import { generatedFlak, gunsOf } from './land/guns.ts'
import { flotillaPosition } from './logistics/flotilla.ts'
import { forceRangeNmi, maxSpeedKnots } from './logistics/fuel.ts'
import { type FuelOutlook, describeShortfall, fuelOutlook, isOilerForce } from './logistics/reach.ts'
import { type OilProposal, proposeOil } from './logistics/rendezvous.ts'
import { standOffNmi } from './logistics/standOff.ts'
import { OFF_BASE_NMI, dailyUse, homeUse, menOf, outputOf, roomOf, suppliesRoom, tradingSides } from './logistics/supply.ts'
import { type BaseRoadView, type MarchView, type RoadView, type SiegeView, baseRoadsView, marchViews, roadViews, siegeView } from './marchView.ts'
import type { BaseState, BattleEffect, Decision, RepairParty, ShipState, SimState, Troops, World } from './state.ts'
import { MAX_SPEED_KNOTS, type Side, type TaskForce } from './unit/taskForce.ts'
import { type Position, distanceNmi } from './world/geometry.ts'
import { placeInWords } from './world/places.ts'
import { type LightLevel, lightAt } from './world/sky.ts'
import { type Weather, weatherAt } from './world/weather.ts'
import { type BaseTarget, type ShoreTarget, foughtFor } from './land/targets.ts'
import { hoursToUnload } from './logistics/unloading.ts'

/**
 * What a ship looks like from above, from her class's record: turrets, flight deck, batteries, tubes and
 * catapults. The record has no funnels or superstructure, so neither is here.
 */
export interface ShipOutline {
  /** Main turrets: how far aft of the bow as a share of her length, which side (-1 port, 0 centre, 1 starboard) and how many barrels. */
  turrets: { station: number; side: number; barrels: number }[]
  /** A carrier's flight deck, as shares of her length and beam, and her lifts. */
  deck?: { length: number; width: number; lifts: number }
  /** Mounts of guns of 75 mm and over outside the main turrets: on each side, and on the centreline. */
  sideMounts: number
  centreMounts: number
  /** Where her record places centreline mounts (`stations` of her batteries), how far aft of the bow as a share of her length; in battery order, as many as are placed. */
  centreStations?: number[]
  /** A navy's fleet oiler, not a merchant tanker. */
  fleetOiler?: true
  /** Torpedo mounts above water: on each side, and on the centreline. */
  sideTubes: number
  centreTubes: number
  catapults: number
}

/** A ship of which nothing is known. */
export const NO_OUTLINE: ShipOutline = { turrets: [], sideMounts: 0, centreMounts: 0, sideTubes: 0, centreTubes: 0, catapults: 0 }

const outlines = new WeakMap<ShipClass, ShipOutline>()

/** A class's outline, worked out once. */
export function outlineOf(data: GameData, shipClass: ShipClass): ShipOutline {
  const known = outlines.get(shipClass)
  if (known) return known
  const deck = shipClass.aircraft.flightDeck
  const outline: ShipOutline = {
    turrets: shipClass.main.map(turret => ({ station: turret.station, side: turret.side === 'port' ? -1 : turret.side === 'starboard' ? 1 : 0, barrels: turret.barrels })),
    ...(deck && { deck: { length: Math.min(1, deck.lengthM / shipClass.dimensions.lengthM), width: deck.widthM / shipClass.dimensions.beamM, lifts: deck.lifts } }),
    sideMounts: 0,
    centreMounts: 0,
    sideTubes: 0,
    centreTubes: 0,
    catapults: shipClass.aircraft.catapults,
    ...(shipClass.fleetOiler && { fleetOiler: true }),
  }
  for (const battery of shipClass.batteries) {
    if ((data.guns[battery.gun]?.calibreMm ?? 0) < 75) continue
    if (battery.placing === 'sides') outline.sideMounts += Math.ceil(battery.mounts / 2)
    else outline.centreMounts += battery.mounts
    if (battery.stations) outline.centreStations = [...(outline.centreStations ?? []), ...battery.stations]
  }
  for (const tubes of shipClass.torpedoes) {
    if (tubes.placing === 'sides') outline.sideTubes += Math.ceil(tubes.mounts / 2)
    else if (tubes.placing === 'centreline') outline.centreTubes += tubes.mounts
  }
  outlines.set(shipClass, outline)
  return outline
}

/** A ship as its own side sees it. */
export interface ShipView {
  /** The rebuilds open to her today: what she would become, how long it takes, where it can be done, and why not here and now. */
  rebuilds?: { class: string; as: string; days: number; yards: string[]; cannot?: string }[]
  id: string
  name: string
  /** Her class's id in the data, by which she is drawn. */
  classId: string
  className: string
  type: ShipType
  navy: Navy
  /** The fuel in her tanks and what they hold, in tons. */
  fuelTons: number
  fuelCapacityTons: number
  maxSpeedKnots: number
  /** The men she can take aboard besides her own; unset where there is no room for any. */
  carriesMen?: number
  /** Unable to sail until this time, and why. */
  laidUp?: { until: SimTime; why: string }
  /**
   * Her minor refit, where one is due or she is in hand for it: the class she becomes, in words, and how many days
   * it takes (once in hand, how many are left) and when she comes out; and whether her side has put it off until she next sails.
   */
  refit?: { class: string; as: string; days: number; until?: SimTime; deferred?: true }
  /**
   * Laid up, or patched and waiting to sail: when she would be patched for passage or closed up if it were ordered now, or why she can't be; `state` once it is.
   * `knots`: what she could make then, 0 for one that must be towed. With how long she would be in mending here, and by going on.
   */
  passage?: ({ ready: SimTime; knots: number; state?: 'ordered' | 'patched' } & MendingWays) | { refused: string }
  /** Her recall from the theatre, once her side has heard of it and while she is still here: its day, and whether her side keeps her. */
  recall?: { time: SimTime; kept?: true }
  lengthM: number
  beamM: number
  /** How far aft of the bow each main turret is, as a share of her length, for drawing her from above. */
  turretStations: number[]
  /** How far her main guns reach, in nautical miles; 0 with none. */
  gunRangeNmi: number
  outline: ShipOutline
  /**
   * Her station in her task force out of action: nautical miles ahead and to starboard of its guide, fitted to the
   * water it is in, and her own heading where the formation bends from its guide's.
   */
  station?: { ahead: number; right: number; heading?: number }
  /** Her own place and motion, while her task force is in action. */
  battle?: ShipBattleView
  /** The player has her conn. */
  conned?: boolean
  /** Unset while she is undamaged. */
  damage?: DamageSummary
  /** A carrier's deck and hangar. */
  deck?: DeckView
  /** Her berth at her base, where the scenario gave her one: its name and her place in it, 0 inboard. */
  berth?: { name: string; slot?: number }
  /** Sunk or beached where she lies at her base, until she is refloated. */
  settled?: 'beached' | 'sunk'
}

/** Where a carrier's aircraft are, from the hangar round to the hangar again. One per line, in the order of the cycle. */
export const DECK_STATES = [
  'hangar',
  'arming',
  'lift',
  'spotted',
  'ready',
  'launching',
  'airborne',
  'circling',
  'recovered',
] as const

export type DeckState = (typeof DECK_STATES)[number]

/** A carrier's flight deck and hangar: every aircraft she has, by where it is in the cycle. */
/** One deckload of a carrier's strike, or a strike held armed. */
export interface DeckLoad {
  flightId: number
  aircraft: number
  phase: FlightPhase
  /** Held armed, with no target yet. */
  held: boolean
  load?: Load
  /** While its load is being changed, when that is done. */
  changedAt?: SimTime
  /** When it should be off and formed up. */
  away?: SimTime
}

export interface DeckView {
  lifts: number
  /** For each state, the aircraft in it by type. */
  states: Record<DeckState, { aircraft: string; name: string; role: AircraftRole; count: number }[]>
  /** Why she can't work aircraft just now. */
  cannot?: string
  /** When her deck is next free, and when fighters could next go up (`air/flightTimes.ts`). */
  next?: DeckTimes
  /** What is being got ready on her for a strike, in the order it goes. */
  loads: DeckLoad[]
  /** What she has aboard that would burn if she were hit now, 0 to 1; her aircraft with their weapons on; and those of them with weapons loose about them, their load being changed. */
  readiness: Readiness
}

export interface SquadronView {
  id: number
  name: string
  aircraft: string
  aircraftName: string
  role: AircraftRole
  home: Home
  homeName: string
  /** The task force its ship is in. */
  taskForceId?: number
  strength: number
  /** The aircraft it should have: what replacements bring it back up to. */
  establishment: number
  /** Free to be given a mission now. */
  ready: number
  /** Held armed for a strike: an order for one takes them first. */
  held: number
  aloft: number
  experience: Experience
  radiusNmi: number
  cruiseKnots: number
  /** Whether it carries bombs or torpedoes. */
  strikes: boolean
  /** How far its aircraft can be sent to be flown into ships, one way, for a side that can come to special attack and a type that can be. */
  specialNmi?: number
  /** Why its home can't fly it just now. */
  cannot?: string
  /** Its crews are learning a type they have just been given, and none of it flies yet. */
  reequipping?: true
}

export interface FlightView {
  id: number
  mission: AirMission
  phase: FlightPhase
  home: Home
  homeName: string
  aircraft: number
  parts: { squadronId: number; name: string; aircraftName: string; role: AircraftRole; count: number }[]
  position: Position
  heading: number
  /** Its speed in the air, so the chart can carry it on between views. */
  knots: number
  /** In the air. */
  aloft: boolean
  /** The height it flies at, where the war keeps one: a patrol's station, and the highest of a strike. */
  altitudeFt?: number
  /** Whether a patrol is the part kept low. */
  low?: true
  /** A patrol's fighters drawn off its station: how many, and at what height they are fighting or forming up again. */
  drawn?: { count: number; altitudeFt: number }[]
  waypoints: Position[]
  /** The time of the last report of its target its leader has had. */
  heard?: SimTime
  target?: { contactId?: number; baseId?: string; baseName?: string; what?: BaseTarget; position: Position }
  staff: boolean
  /** Held armed with no target yet; and what a strike is armed for, and whether that is being changed. */
  held: boolean
  load?: Load
  changing: boolean
  /** Which deckload of its carrier's strike it is, from 0, and the wave it leaves with, where it waits for others. */
  deckload?: number
  wave?: number
  /** Taking off: how many are off so far. */
  launched?: number
  /** When the step it is at ends, for those that run by the clock: arming, warming up, forming up. */
  phaseEnds?: SimTime
  /** When its own air officers reckon it ready, away and back (`air/flightTimes.ts`). */
  times?: FlightTimes
  /** Where and when it set out from over its home. */
  departed?: { position: Position; time: SimTime }
  /** A strike's fight with the enemy's fighters on the way in, and its attack (`air/strikeView.ts`). */
  met?: MeetingView
  attack?: AttackView
}

/** Enemy aircraft the side has on its radar or in sight. */
export interface RaidView {
  id: number
  position: Position
  heading: number
  /** As near as can be told. */
  aircraft: number
  /** The heights of it the side has seen, the highest first: none while only its radar holds it, which gives no height. */
  levels: RaidLevel[]
  /** Its speed as plotted, so the chart can carry it on between views. */
  knots: number
  /** Its fight with the side's own fighters on its way in, and its attack on the side's ships or base (`air/strikeView.ts`). */
  met?: MeetingView
  attack?: AttackView
}

/** A home's standing air orders, as they stand: the staff's part worked out. */
export interface AirOrderView {
  home: Home
  cap: number
  /** The height the patrol stands at, and whether that is an order or its navy's practice; and how many of it stand low. */
  capFt: number
  capFtOrdered: boolean
  lowCap: number
  staff: boolean
  /** What it launches with, which a strike's time to get away is reckoned from. */
  deck: DeckRates
  /** A carrier's deck: when it is next free, and when fighters could next go up (`air/flightTimes.ts`). */
  next?: DeckTimes
}

export interface ShipBattleView {
  position: Position
  heading: number
  speedKnots: number
  orderedHeading: number
  orderedSpeed: number
  /** The enemy ship she is firing on, by its mark. */
  targetMark?: number
  /** How good her fire control solution is, 0 to 1. */
  solution: number
  /** Whether her guns have fired in the last few seconds. */
  firing: boolean
  /** Lit up at night by star shell, a searchlight or her own fires, so the enemy can see her by it. */
  lit: boolean
  /** Where her searchlight is trained, while it is on. */
  searchlight?: Position
}

/** A damaged ship in a line or two; the damage control panel gets the whole of it (`ShipDetail`). */
export interface DamageSummary {
  /** Degrees, positive to starboard. */
  list: number
  /** The water aboard as a share of what sinks her. */
  flooding: number
  /** Compartments on fire. */
  fires: number
  maxSpeedKnots: number
  turretsOut: number
  /** Decisions waiting for the captain. */
  decisions: number
  abandoned: boolean
  /** Only a salvage party is aboard. */
  salvageParty: boolean
  bombHits: number
  shellHits: number
  torpedoHits: number
}

/** One of a ship's compartments as the damage control panel draws it. */
export interface CompartmentView {
  section: number
  side: CompartmentSide
  level: 'deck' | 'hold'
  kind: CompartmentKind
  /** How full of water it is, and how fiercely it burns, 0 to 1. */
  flood: number
  fire: number
  /** Open to the sea. */
  breached: boolean
  /** Holed above the waterline, where the sea comes in only if she sinks or heels to it. */
  riddled: boolean
  /** Flooded on purpose. */
  deliberate: boolean
}

export interface SystemView {
  name: string
  kind: SystemKind
  section: number
  /** One per line, in name order. */
  state:
    | 'destroyed'
    | 'out'
    | 'working'
}

/** Everything about one ship, for her panel: sent only for the ship the player is looking at. */
export interface ShipDetail {
  shipId: string
  sections: number
  wide: boolean
  compartments: CompartmentView[]
  systems: SystemView[]
  condition: Condition
  list: number
  trimM: number
  floodTons: number
  reserveTons: number
  crew: number
  crewLost: number
  bombHits: number
  shellHits: number
  torpedoHits: number
  parties: (RepairParty & { section: number; level: 'deck' | 'hold' })[]
  decisions: Decision[]
  log: { time: SimTime; text: string }[]
  abandoned: boolean
  salvageParty: boolean
  /** The water put into her fighting fires, in tons. */
  fireWaterTons: number
  /** Whether an explosion has cut into her girder so that she may break, and the ends she has lost. */
  hull: { strained: boolean; bowLost: boolean; sternLost: boolean }
  /** Her petrol for aircraft as it stood when she was hit, and whether its vapour is loose in her; unset for a ship with none, or not hit. */
  petrol?: { state: 'inUse' | 'purged' | 'secured'; vapour: boolean; spent: boolean }
  /** Whether she carries petrol for aircraft. */
  hasPetrol: boolean
  turrets: { name: string; gun: string; barrels: number; rounds: number; roundsFull: number; working: boolean }[]
  torpedoes: { name: string; tubes: number; loaded: number; reloads: number; working: boolean }[]
  reloadAt?: SimTime
}

/** An enemy ship in sight: where she is and what she looks like, and her name once her force has been identified. */
export interface EnemyMark {
  /** What to name her by in an order; it says nothing of which ship she is. */
  mark: number
  contactId?: number
  position: Position
  heading: number
  speedKnots: number
  type: ShipType
  /** Her navy, which her paint shows. */
  navy: Navy
  lengthM: number
  beamM: number
  outline: ShipOutline
  burning: boolean
  /** Her guns flashing: fired in the last few seconds. */
  firing: boolean
  /** Lit up at night by star shell, a searchlight or her fires; at night a ship not lit is seen only as a shape. */
  lit: boolean
  /** On a radar screen alone, not in sight: where she is and how she moves, not what she looks like. */
  byRadar?: true
  /** Where her searchlight is trained: on one of the side's own ships. */
  searchlight?: Position
  name?: string
  /** Her class, once she is identified. */
  classId?: string
}

/** A star shell burning over the sea, which lights up every ship near it, either side's. */
export interface StarShellView {
  position: Position
  /** Fired by the side's own ships. */
  own: boolean
  /** How much of its burning it has left, 1 when it has just burst. */
  left: number
  /** The radius it lights, in nautical miles. */
  lightNmi: number
}

/** Smoke lying on the sea, which hides from the eye what is behind it. */
export interface SmokeView {
  position: Position
  radiusNmi: number
  /** How thick it still is, 1 newly laid, falling to 0 as it thins away. */
  density: number
}

/** A salvo in flight, from where it was fired to where it falls: the side's own, and the enemy's at its ships from a firer in sight. */
export interface ShellView {
  from: Position
  to: Position
  firedAt: SimTime
  landsAt: SimTime
  own: boolean
  calibreMm: number
}

export interface TorpedoView {
  id: number
  position: Position
  course: number
  knots: number
  own: boolean
}

/** A ship of the viewing side that has been lost. */
export interface LostShip {
  id: string
  name: string
  navy: Navy
  type: ShipType
  time: SimTime
  position: Position
  how: string
}

/** What the side can see of the fighting. */
export interface BattleView {
  marks: EnemyMark[]
  /** The side's own torpedoes, and the enemy's that have been sighted. */
  torpedoes: TorpedoView[]
  effects: BattleEffect[]
  /** The star shell burning near the side's ships, the smoke on the sea there, and the shells in flight it can see. */
  starShells: StarShellView[]
  smoke: SmokeView[]
  shells: ShellView[]
}

/** The light and weather where a task force is. */
export interface Conditions {
  light: LightLevel
  moonUp: boolean
  /** How much of the moon's face is lit, 0 to 1. */
  moonFraction: number
  weather: Weather
}

/** An enemy ship made out well enough to be known. */
export interface KnownShip {
  name: string
  className: string
  type: ShipType
  navy: Navy
}

/** An enemy task force as the viewing side knows it: never more than its contact holds. */
export interface ContactView extends Omit<Contact, 'side' | 'taskForceId'> {
  /** Its ships, once it has been identified. */
  ships?: KnownShip[]
}

/** A message with the names it speaks of, as they are now. */
export interface MessageView extends Message {
  shipName?: string
  shipNavy?: Navy
  baseName?: string
  /** What flew a strike, where the message says: a ship's name and navy, or a base's name. */
  flownFromName?: string
  flownFromNavy?: Navy
  /** Of an enemy force sighted, lost or made out: where that was, by the nearest base. */
  near?: string
}

/** The view carries this many of the side's latest messages. */
const MESSAGES_SHOWN = 200

export interface TaskForceView extends Omit<TaskForce, 'bombarding' | 'orders' | 'unloading'> {
  /** What its fuel will do for it at its present speed, and the staff's proposal for oil where it hasn't enough (`logistics/reach.ts`). */
  fuel: FuelOutlook & { proposal?: OilProposal; warning?: string }
  /** It has an oiler with oil aboard: other forces can meet it for oil. */
  oilerForce: boolean
  /** Its battle orders, the enemy it is to fire on named by the side's contact. */
  orders?: Omit<NonNullable<TaskForce['orders']>, 'targetTaskForceId'> & { targetContactId?: number }
  /** In an engagement: its ships have places of their own. */
  engaged: boolean
  conditions: Conditions
  ships: ShipView[]
  /** A submarine force: the waters its side's staff sends boats to, by name. */
  patrolAreas?: { name: string; centre: Position; radiusNmi: number }[]
  /** The speed of its slowest ship. */
  maxSpeedKnots: number
  /** How far it can steam at its present speed before its first ship runs dry; undefined while stopped. */
  rangeNmi: number | undefined
  /** The side's own base it is close enough to enter, if any. */
  atBase: string | undefined
  /** Lying with nothing to do and the player's to give it something: worked out here, and kept nowhere (`awaitsOrders`). */
  awaitingOrders: boolean
  /** How far off an enemy base it stops when it is sent to one, unless told to go right in; 0 where it goes right in of itself. */
  standOffNmi: number
  /** Where a ship of it wants a yard: how many days the longest of its repairs would take at each of the side's bases. */
  repairs?: Record<string, number>
  /** The side's other task forces close enough to join. */
  alongside: number[]
  /** The base it lies off, close enough to land troops: an enemy's, or one of its own with the enemy ashore. */
  offBase: string | undefined
  /** A force with troops aboard, or lying off men of its side's who are fighting ashore: what its card says of the landing (`landingView.ts`). */
  landingParty?: LandingPartyView
  /** Lying off a port while its cargo goes ashore, and about how long it has to go with the port to itself. */
  unloading?: { base: string; over: UnloadingOver; hours: number }
  bombarding?: { base: string; what: ShoreTarget; minutes: number; rounds: number }
  /** The troops it carries, by formation. */
  troops: TroopsView[]
  /** What each choice for a disabled ship it lies by would take, and what is known of the enemy near (`combat/disabled.ts`). */
  disabledOutlook?: DisabledOutlook | undefined
  /** For a disabled ship it lies by: which ship could tow her and how fast, or why none can (`combat/disabled.ts`). */
  towOffered?: { by: string; knots: number } | { refused: string }
  /** How far its best radar set finds a large ship, in nautical miles; 0 with none. */
  radarNmi: number
  /** The flag officer commanding it, if it has one (`doc/admirals.md`). */
  commander?: { id: string; name: string; title: string }
  /** The fleet it is in, and whether the fleet's orders stand over its admiral's own (`doc/admirals.md`, "Fleets"). */
  fleet?: { id: number; name: string; ordersStand: boolean }
  /** The flag officer on his way to take it over, and when he arrives. */
  incoming?: { id: string; title: string; arrives: number }
  /** Its carriers and the wind, where it has a carrier afloat (`air/wind.ts`). */
  flightOps?: FlightOpsView
}

/**
 * Whether a force of the player's lies stopped with nothing ordered. One the staff has, or takes by the next hour, is the
 * staff's to mind; a ship adrift with nobody aboard can be given no orders; and one lying by a disabled ship is doing what
 * was chosen for her, but for a tow, which is over once the route to her port is.
 */
export function awaitsOrders(state: SimState, taskForce: TaskForce): boolean {
  if (taskForce.side !== state.human || taskForce.staff || (taskForce.opening && state.staff.operations && taskForce.submerged === undefined)) return false
  if (taskForce.disabled && (taskForce.disabled.left !== undefined || (taskForce.disabled.choice !== undefined && taskForce.disabled.choice !== 'tow'))) return false
  return taskForce.route.length === 0 && !taskForce.mission && !taskForce.patrol && !taskForce.landing && !taskForce.takingOff && !taskForce.convoy && !taskForce.unloading && !taskForce.bombarding && !taskForce.rendezvous && !taskForce.sheltering && !taskForce.awaitingOil
}

/** How the wind serves a force's carriers: the wind over the deck now, what launching and landing want, and why a deck is held up. */
export interface FlightOpsView {
  windOverDeckKnots: number
  launchKnots: number
  recoverKnots: number
  /** What its carriers are doing or waiting to do: launch or land. */
  need?: DeckNeed
  /** Each launch and landing twice as long (2), or none at all (0), for want of wind, with why it isn't turning for it. */
  held?: { pace: 0 | 2; why?: string }
}

const withFlightOps = (flightOps: FlightOpsView | undefined): { flightOps?: FlightOpsView } => (flightOps ? { flightOps } : {})

/** A force's flight operations as the wind serves them, if it has a carrier afloat. */
function flightOpsView(state: SimState, world: World, taskForce: TaskForce): FlightOpsView | undefined {
  for (const id of taskForce.shipIds) {
    const info = homeInfo(state, world, { shipId: id })
    if (info?.kind !== 'carrier') continue
    const need = deckNeed(state, world, taskForce)
    const launch = deckPace(state, info, 'launch')
    const recover = deckPace(state, info, 'recover')
    const now = need === 'recover' ? recover : launch
    const why = need && now.pace !== 1 ? whyNoWind(state, world, taskForce, now.wanted) : undefined
    return {
      windOverDeckKnots: Math.round(now.knots),
      launchKnots: launch.wanted,
      recoverKnots: recover.wanted,
      ...(need && { need }),
      ...(need && now.pace !== 1 && { held: { pace: now.pace, ...(why && { why }) } }),
    }
  }
  return undefined
}

/** So many men of a formation. */
export interface TroopsView {
  unitId: string
  name: string
  men: number
}

/** Merchant ships of a class lying at a base, and what one of them carries. */
export interface ShippingView {
  classId: string
  name: string
  type: ShipType
  count: number
  oilTons: number
  suppliesTons: number
  troops: number
}

/** A flotilla of small craft: the side's own, or the enemy's as sighted, its count only about right. */
export interface FlotillaView {
  id: number
  own: boolean
  kind: CraftKind
  navy: Navy
  count: number
  position: Position
  /** A craft's length, worked out from her tonnage: the record has none. */
  lengthM: number
  /** The rest only of the side's own. */
  name?: string
  craftName?: string
  base?: string
  taskForceId?: number
  /** On passage: the base it is bound for. */
  to?: string
  /** What the whole flotilla can carry in supplies, how far its craft go, and whether they carry torpedoes or depth charges. */
  carriesTons?: number
  carriesMen?: number
  enduranceNmi?: number
  speedKnots?: number
  torpedoes?: boolean
  depthCharges?: boolean
}

/** A base. Both sides know where the bases are and who holds them; only the holder sees the ships in it. */
export interface BaseView {
  id: string
  name: string
  position: Position
  /** Where the chart draws its flag and name, picks it and centres on it: ashore where the record says, else its position. */
  marker: Position
  side: Side
  /** What kind of port it is, which sets how far out the chart names it. */
  port: Base['port']
  /** The next bigger kind of port the side that holds it is to have it as, and when, where the record has one and it goes on holding it. */
  grows?: { port: Base['port']; time: SimTime }
  /** The kind of port it repairs ships as, and the largest ship its docks lift, in tons; for its own side only. */
  repairs?: { as: Base['port']; dockTons?: number }
  /** How cargo goes ashore there, and how much in a day. */
  unloading: { over: UnloadingOver; tonsPerDay: number }
  /** What its ground is like to fight over, and, for the side that holds it, whether its men have works prepared there (`land/ground.ts`). */
  ground: { kind: GroundKind; works: boolean }
  /** The navy that holds it, by the record's owners on the side holding it; none where the record never has that side holding it. */
  navy: Navy | undefined
  /** What can fly from it, and for the side that holds it how badly its field is cratered, 0 to 1. */
  airfield?: { land: boolean; seaplanes: boolean; damage?: number }
  /** The viewing side's ships lying there, those laid up among them. Empty at the enemy's bases. */
  ships: ShipView[]
  /** The rest only for the side that holds it. What it has in its tanks and dumps, and the room it has for them. */
  stocks?: { oilTons: number; suppliesTons: number; roomOilTons: number; roomSuppliesTons: number; /** Tons a day, at this week's flying. */ usedDaily: number }
  /** What the country behind it uses of its oil and supplies in a day, before the forces have any; and what comes out of the ground behind it for the home islands (`logistics/trade.ts`). Only where there is any. */
  home?: { oilTons: number; suppliesTons: number }
  fromTheGround?: number
  shipping: ShippingView[]
  /** How many more merchant ships of the home trade lie in port between voyages. */
  turning: number
  garrison: TroopsView[]
  /** Its guns as they are now, and whether its anti-aircraft guns are its garrison's, none being on record: only for the side that holds it. */
  guns?: { batteries: BatteryView[]; generated: boolean }
  /** Its fields for land aircraft, in use and to be built, and the aircraft there and that there is room for: only for the side that holds it. */
  fields?: { each: FieldView[]; aircraft: number; room: number }
  /** A fight ashore: whose landing it is, and for the side whose men they are, how many are left. */
  ashore?: {
    side: Side
    men?: number
    /** How many days the stores of the side's own men in the fight will last. */
    storesDays?: number
    /** Whether the men ashore are attacking, and whether the garrison is. */
    attacks: boolean
    sallies: boolean
    /** Only a beaten garrison that has fallen back inland and holds: the base works. */
    heldOut: boolean
    /** The player's order to their own men there: to attack, to hold, or left to the staff. */
    ordered: boolean | null
  }
  /** Its air warning radar's range in nautical miles, where it has one working: only for the side that holds it. */
  radarNmi?: number
  /** It holds the Panama Canal's locks; for the side that holds it, until when the canal is shut, if it is. */
  canal?: { shutUntil?: number }
  /** Its berths, fairways and wrecks, where the record has any, for laying out the ships lying there (`src/ui/chart/berths.ts`). */
  harbour?: HarbourView
  /** The roads out of it, where the side has men there to march (`marchView.ts`). */
  roads: BaseRoadView[]
  /** How the side's garrison there stands, or its men holding out inland. */
  siege?: SiegeView
  /** What the side's staff believes of an enemy's base, or of the enemy ashore here. */
  believed: BelievedBase
}

/** One battery of a base's guns. */
export interface BatteryView {
  entry: number
  battery: string
  gun: string
  mounts: number
  working: number
  role: GunRole
}

/** What the record has of a base's harbour: the same for both sides. */
export interface HarbourView {
  berths: NonNullable<Base['berths']>
  fairways: Position[][]
  mooringHeading?: number
  /** The wrecks lying in its berths now. */
  wrecks: WreckView[]
}

/** A wreck lying in a berth, drawn as a ship lying there is. */
export interface WreckView {
  name: string
  berth: string
  slot: number
  how: 'capsized' | 'sunk'
  lengthM: number
  beamM: number
  type: ShipType
  navy: Navy
  outline: ShipOutline
  classId?: string
}

/** A ship of the viewing side still outside the theatre. */
export interface ExpectedShip extends ShipView {
  where: string
  arrives?: { time: SimTime; base: string }
}

/** What one side may see of the war. The interface and the AI get this, never the state. */
export interface SideView {
  side: Side
  scenario: string | undefined
  startTime: SimTime
  time: SimTime
  taskForces: TaskForceView[]
  /** The side's own flag officers, the senior first; never the enemy's. */
  admirals: AdmiralView[]
  /** The side's own fleets, by name; never the enemy's. */
  fleets: FleetView[]
  bases: BaseView[]
  expected: ExpectedShip[]
  /** What the side knows of the enemy's task forces, the latest seen first. */
  contacts: ContactView[]
  /** The enemy's fleet as the side's staff believes it. */
  enemyFleet: EnemyFleetView
  /** Its armies on the road, and the enemy's it has in sight. */
  marches: MarchView[]
  /** The roads between bases, and where their bridges are blown. */
  roads: RoadView[]
  /** What its staff intends, holds back from or has ordered. */
  plans: StaffPlanView[]
  /** What the side has been told, the oldest first. */
  messages: MessageView[]
  /** The side's war diary: how many entries it has, and the latest of them, the oldest first (`diaryView.ts`). */
  diary: { total: number; latest: DiaryView[] }
  battle: BattleView
  squadrons: SquadronView[]
  flights: FlightView[]
  raids: RaidView[]
  /** The side's forces under attack from the air, whose ships have places of their own while it lasts. */
  airActions: { taskForceId: number; began: SimTime }[]
  airOrders: AirOrderView[]
  lost: LostShip[]
  /** The side's war beside history on the same date, and the war's ending once it has ended. */
  war: Comparison
  /** Where its own side stands on special attack, for the side that can come to it: the enemy is told nothing of it. */
  specialAttack?: SpecialAttackView
  ended?: { time: SimTime; beaten?: Side }
  /** The side's flotillas, and the enemy's it has in sight. */
  flotillas: FlotillaView[]
  /** What the side's staff runs for it. */
  staff: { airMoves: boolean; convoys: boolean; looks: boolean; operations: boolean; submarines: boolean; troopMoves: boolean }
  /** The ship the player is looking at, in full. */
  detail?: ShipDetail
  /** The side's air searches, ordered or being flown. */
  searches: SearchView[]
  /** The enemy's airfields the side knows of, and how far bombers reach from them as it may reckon it from the types in service. */
  enemyAir: { radiusNmi: number; baseIds: string[] } | undefined
  /** The weather across the chart, this hour. */
  weather: WeatherChart
  /** And the next hour, for the chart's cloud to change smoothly from one to the other. */
  weatherNext: WeatherChart
}

/** An enemy flotilla on passage is seen from a task force or base this near. */
const FLOTILLA_SEEN_NMI = 12

function troopsView(world: World, troops: readonly Troops[]): TroopsView[] {
  return troops.map(each => ({ unitId: each.unitId, name: world.data.groundUnits[each.unitId]?.name ?? each.unitId, men: each.men }))
}

function gunsView(state: SimState, world: World, base: BaseState): NonNullable<BaseView['guns']> {
  const guns = gunsOf(state, world, base)
  return { batteries: guns.map(({ entry, record, gun, working }) => ({ entry, battery: record.battery, gun: gun.name, mounts: record.mounts, working, role: record.role })), generated: generatedFlak(guns) && base.garrison.length > 0 }
}

function flotillaViews(state: SimState, world: World, side: Side): FlotillaView[] {
  const views: FlotillaView[] = []
  for (const flotilla of state.flotillas) {
    const craft = world.data.craft[flotilla.craft]
    const position = flotillaPosition(state, world, flotilla)
    if (!craft || !position || flotilla.count <= 0) continue
    if (flotilla.side === side) {
      views.push({
        id: flotilla.id,
        own: true,
        kind: craft.kind, navy: craft.navy, lengthM: Math.round(6.5 * Math.cbrt(craft.tons)),
        count: flotilla.count,
        position: { ...position },
        name: flotilla.name,
        craftName: craft.name,
        ...(flotilla.base !== undefined && { base: flotilla.base }),
        ...(flotilla.taskForceId !== undefined && { taskForceId: flotilla.taskForceId }),
        ...(flotilla.sea && { to: flotilla.sea.to }),
        carriesTons: (craft.carries?.cargoTons ?? 0) * flotilla.count,
        carriesMen: (craft.carries?.troops ?? 0) * flotilla.count,
        enduranceNmi: craft.enduranceNmi,
        speedKnots: craft.speedKnots,
        torpedoes: craft.torpedoes !== undefined,
        depthCharges: craft.depthCharges !== undefined,
      })
      continue
    }
    // The enemy's: with a task force the side has in sight, or on passage close by one of its own forces or bases.
    const about = Math.max(1, Math.round(flotilla.count / 4) * 4 || flotilla.count)
    if (flotilla.taskForceId !== undefined) {
      const contact = state.contacts.find(candidate => candidate.side === side && candidate.taskForceId === flotilla.taskForceId && candidate.held && candidate.level !== 'detected')
      if (contact) views.push({ id: flotilla.id, own: false, kind: craft.kind, navy: craft.navy, lengthM: Math.round(6.5 * Math.cbrt(craft.tons)), count: about, position: { ...contact.position } })
      continue
    }
    if (!flotilla.sea) continue
    const near = (at: Position | undefined): boolean => at !== undefined && Math.abs(at.lat - position.lat) < 0.5 && distanceNmi(at, position) <= FLOTILLA_SEEN_NMI
    const seen = state.taskForces.some(taskForce => taskForce.side === side && !taskForce.submerged && near(taskForce.position)) || state.bases.some(base => base.side === side && near(world.data.bases[base.id]?.position))
    if (seen) views.push({ id: flotilla.id, own: false, kind: craft.kind, navy: craft.navy, lengthM: Math.round(6.5 * Math.cbrt(craft.tons)), count: about, position: { ...position } })
  }
  return views
}

function commanderView(state: SimState, world: World, taskForce: TaskForce): Pick<TaskForceView, 'commander' | 'incoming'> {
  const commander = commanderOf(state, taskForce)
  const name = commander && world.data.admirals[commander.id]?.name
  const coming = travellingTo(state, taskForce)[0]
  const incoming = coming?.travel && { incoming: { id: coming.id, title: `${RANK_NAMES[coming.rank]} ${world.data.admirals[coming.id]?.name ?? coming.id}`, arrives: coming.travel.arrives } }
  return { ...(commander && name && { commander: { id: commander.id, name, title: `${RANK_NAMES[commander.rank]} ${name}` } }), ...incoming }
}

/** Guns that fired within this many seconds are drawn firing. */
const FIRING_SECONDS = 3

function damageSummary(world: World, ship: ShipState): DamageSummary | undefined {
  const found = modelOf(world.data, ship.id)
  const damage = ship.damage
  if (!found || !damage) return undefined
  const now = condition(found.shipClass, found.model, damage)
  return {
    list: damage.list,
    flooding: damage.floodTons / found.model.reserveTons,
    fires: damage.fire.filter(fire => fire > 0.05).length,
    maxSpeedKnots: now.maxSpeedKnots,
    turretsOut: now.turrets.filter(working => !working).length,
    decisions: damage.decisions.length,
    abandoned: damage.abandoned !== undefined,
    salvageParty: damage.salvageParty !== undefined,
    bombHits: damage.bombHits,
    shellHits: damage.shellHits,
    torpedoHits: damage.torpedoHits,
  }
}

/** Everything about one of the side's ships, for her panel. */
export function shipDetail(world: World, ship: ShipState): ShipDetail | undefined {
  const found = modelOf(world.data, ship.id)
  if (!found) return undefined
  const { shipClass, model } = found
  const damage = ship.damage
  const now = condition(shipClass, model, damage)
  const systemState = (index: number): SystemView['state'] => {
    if (!damage) return 'working'
    if ((damage.systems[index] as number) < 0.5) return 'destroyed'
    return working(model, damage, index) ? 'working' : 'out'
  }
  return {
    shipId: ship.id,
    sections: model.sections,
    wide: model.wide,
    compartments: model.compartments.map(compartment => ({
      section: compartment.section,
      side: compartment.side,
      level: compartment.level,
      kind: compartment.kind,
      flood: damage ? Math.min(1, (damage.flood[compartment.index] as number) / compartment.floodableM3) : 0,
      fire: damage?.fire[compartment.index] ?? 0,
      breached: (damage?.breach[compartment.index] ?? 0) > 0,
      riddled: (damage?.riddled[compartment.index] ?? 0) > 0,
      deliberate: damage?.deliberate.includes(compartment.index) ?? false,
    })),
    systems: model.systems.map(system => ({ name: system.name, kind: system.kind, section: model.compartments[system.compartment]?.section ?? 0, state: systemState(system.index) })),
    condition: now,
    list: damage?.list ?? 0,
    trimM: damage?.trimM ?? 0,
    floodTons: damage?.floodTons ?? 0,
    reserveTons: model.reserveTons,
    crew: shipClass.crew,
    crewLost: damage?.crewLost ?? 0,
    bombHits: damage?.bombHits ?? 0,
    shellHits: damage?.shellHits ?? 0,
    torpedoHits: damage?.torpedoHits ?? 0,
    parties: (damage?.parties ?? Array.from({ length: model.parties }, () => ({ compartment: -1, strength: 1, task: 'idle' as const }))).map(party => ({ ...party, section: model.compartments[party.compartment]?.section ?? -1, level: model.compartments[party.compartment]?.level ?? 'deck' })),
    decisions: (damage?.decisions ?? []).map(decision => ({ ...decision })),
    log: (damage?.log ?? []).map(entry => ({ ...entry })),
    abandoned: damage?.abandoned !== undefined,
    salvageParty: damage?.salvageParty !== undefined,
    fireWaterTons: damage?.fireWaterTons ?? 0,
    hull: { strained: damage !== undefined && girderGone(damage) >= GIRDER_CUT, bowLost: damage?.ends?.bow !== undefined, sternLost: damage?.ends?.stern !== undefined },
    ...(damage?.fuel && { petrol: { state: damage.fuel.state, vapour: damage.fuel.leakingSince !== undefined, spent: damage.fuel.spent === true } }),
    hasPetrol: model.systems.some(system => system.kind === 'aviationFuel'),
    turrets: shipClass.main.map((turret, index) => ({
      name: turret.name,
      gun: world.data.guns[turret.gun]?.name ?? turret.gun,
      barrels: turret.barrels,
      rounds: ship.rounds?.[index] ?? (model.roundsPerGun[index] as number),
      roundsFull: model.roundsPerGun[index] as number,
      working: now.turrets[index] ?? false,
    })),
    torpedoes: shipClass.torpedoes.map((group, index) => ({
      name: world.data.torpedoes[group.torpedo]?.name ?? group.torpedo,
      tubes: group.mounts * group.tubes,
      loaded: ship.tubes?.[index] ?? group.mounts * group.tubes,
      reloads: ship.reloads?.[index] ?? group.reloads,
      working: now.torpedoMounts[index] ?? false,
    })),
    ...(ship.reloadAt !== undefined && { reloadAt: ship.reloadAt }),
  }
}

/** A raid stays on the plot this long after it was last seen. */
const RAID_SHOWN_SECONDS = 900

/** A home's name: the ship's or the base's. */
function homeName(world: World, home: Home): string {
  return ('shipId' in home ? shipRecord(world.data, home.shipId)?.name : world.data.bases[home.baseId]?.name) ?? ''
}

/** The phases of a strike being got ready on its deck and sent off it. */
const GETTING_AWAY: readonly FlightPhase[] = ['arming', 'spotting', 'ready', 'launching']

/** Every aircraft a carrier has, by where it is in the cycle of her deck. */
function deckView(state: SimState, world: World, ship: ShipState, lifts: number, air: AirTimes): DeckView {
  const key = homeKey({ shipId: ship.id })
  const states = Object.fromEntries(DECK_STATES.map(each => [each, []])) as unknown as DeckView['states']
  let cannot: string | undefined
  const info = homeInfo(state, world, { shipId: ship.id })
  for (const squadron of state.squadrons) {
    if (homeKey(squadron.home) !== key) continue
    const aircraft = world.data.aircraft[squadron.aircraft]
    if (!aircraft) continue
    cannot ??= info ? cannotOperate(state, world, info, aircraft) : undefined
    const put = (to: DeckState, count: number): void => {
      if (count <= 0) return
      const entry = states[to].find(each => each.aircraft === squadron.aircraft)
      if (entry) entry.count += count
      else states[to].push({ aircraft: squadron.aircraft, name: aircraft.name, role: aircraft.role, count })
    }
    let servicing = 0
    for (const batch of squadron.servicing) servicing += batch.count
    put('recovered', servicing)
    put('hangar', available(state, squadron))
    for (const flight of state.flights) {
      const all = flightCount(flight)
      for (const part of flight.parts) {
        if (part.squadronId !== squadron.id || part.count <= 0) continue
        // A flight's aircraft go through each step together, in the order they are listed; a part's share is by its numbers.
        const through = Math.min(part.count, Math.floor((flight.moved * part.count) / Math.max(1, all)))
        switch (flight.phase) {
          case 'arming': put('arming', part.count); break
          case 'spotting': {
            const moving = Math.min(part.count - through, lifts)
            put('spotted', through)
            put('lift', moving)
            put('arming', part.count - through - moving)
            break
          }
          case 'ready': put('ready', part.count); break
          case 'launching': {
            put('airborne', through)
            put('launching', Math.min(1, part.count - through))
            put('ready', part.count - through - Math.min(1, part.count - through))
            break
          }
          case 'circling': put('circling', part.count); break
          case 'landing': {
            put('recovered', through)
            put('circling', part.count - through)
            break
          }
          default: put('airborne', part.count)
        }
      }
    }
  }
  const loads = state.flights.filter(flight => (flight.mission === 'strike' || flight.mission === 'baseAttack') && 'shipId' in flight.home && flight.home.shipId === ship.id && GETTING_AWAY.includes(flight.phase))
    .toSorted((a, b) => Number(isHeld(a)) - Number(isHeld(b)) || (a.deckload ?? 0) - (b.deckload ?? 0) || a.id - b.id)
    .map((flight): DeckLoad => ({ flightId: flight.id, aircraft: flightCount(flight), phase: flight.phase, held: isHeld(flight), ...(flight.load && { load: flight.load }), ...(flight.changing !== undefined && flight.phase === 'arming' && flight.phaseEnds !== undefined && flight.phaseEnds > state.time && { changedAt: flight.phaseEnds }), ...(air.flights.get(flight.id)?.away !== undefined && { away: air.flights.get(flight.id)?.away as SimTime }) }))
  const next = air.decks.get(key)
  return { lifts, states, loads, readiness: readinessOf(state, world, ship.id, false), ...(cannot && { cannot }), ...(next && { next }) }
}

/** Her patching for passage as the interface shows it: for a ship in a yard's hands with damage, one being closed up, and one patched. */
function passageOf(state: SimState, world: World, ship: ShipState): Pick<ShipView, 'passage'> {
  if (ship.base === undefined || ship.sunk || ship.elsewhere || ship.refitting) return {}
  if (!ship.laidUp) {
    if (ship.damage?.patched === undefined) return {}
    const knots = steams(world, ship) ? patchedKnots(state, world, { shipIds: [ship.id] }) : 0
    return { passage: { ready: ship.damage.patched, knots, state: 'patched', ...mendingWays(state, world, ship, { ready: state.time, knots }) } }
  }
  const offer = passageOffered(state, world, ship)
  if ('refused' in offer) return ship.repair || ship.passage ? { passage: offer } : {}
  return { passage: { ...offer, ...(ship.passage && { state: 'ordered' as const }), ...mendingWays(state, world, ship, offer) } }
}

function shipView(state: SimState, world: World, ship: ShipState, air: AirTimes): ShipView | undefined {
  const record = shipRecord(world.data, ship.id)
  const shipClass = record && world.data.classes[record.class]
  if (!record || !shipClass) return undefined
  const battle = ship.battle
  const target = battle?.targetId === undefined ? -1 : state.ships.findIndex(candidate => candidate.id === battle.targetId)
  const searchlightOn = battle?.searchlight === undefined ? undefined : state.ships.find(candidate => candidate.id === battle.searchlight)?.battle?.position
  const damage = damageSummary(world, ship)
  const rebuilds = rebuildsOpen(state, world.data, ship).map(line => {
    const cannot = cannotRebuild(state, world.data, ship, line.class)
    return { class: line.class, as: line.name ?? world.data.classes[line.class]?.name ?? line.class, days: line.days, yards: line.yards.map(id => world.data.bases[id]?.name ?? id), ...(cannot && { cannot }) }
  })
  const due = ship.refitting ?? refitDue(state, world.data, ship)
  const refit = due && {
    class: due.class,
    as: world.data.classes[due.class]?.name ?? due.class,
    days: 'days' in due ? due.days : Math.ceil((due.until - state.time) / 86400),
    ...('until' in due && { until: due.until }),
    ...(ship.refitDeferred && { deferred: true as const }),
  }
  const recallTime = recallHeard(state, world.data, ship)
  const recall = recallTime !== undefined ? { time: recallTime, ...(ship.kept && { kept: true as const }) } : undefined
  return {
    lengthM: shipClass.dimensions.lengthM,
    beamM: shipClass.dimensions.beamM,
    turretStations: shipClass.main.map(turret => turret.station),
    gunRangeNmi: gunRangeNmi(world.data, shipClass),
    outline: outlineOf(world.data, shipClass),
    ...(battle && {
      battle: {
        position: { ...battle.position },
        heading: battle.heading,
        speedKnots: battle.speedKnots,
        orderedHeading: ship.conned && ship.helm ? ship.helm.heading : battle.orderedHeading,
        orderedSpeed: ship.conned && ship.helm ? ship.helm.speedKnots : battle.orderedSpeed,
        ...(target >= 0 && { targetMark: target }),
        solution: battle.solution,
        firing: battle.firedAt !== undefined && state.time - battle.firedAt <= FIRING_SECONDS,
        lit: battle.lit ?? false,
        ...(searchlightOn && { searchlight: { ...searchlightOn } }),
      },
    }),
    ...(ship.conned && { conned: true }),
    ...(carries(shipClass).troops > 0 && { carriesMen: carries(shipClass).troops }),
    ...(damage && { damage }),
    ...(shipClass.aircraft.flightDeck && { deck: deckView(state, world, ship, shipClass.aircraft.flightDeck.lifts, air) }),
    id: ship.id,
    name: record.name,
    classId: record.class,
    className: shipClass.name,
    type: shipClass.type,
    navy: record.navy,
    fuelTons: ship.fuelTons,
    fuelCapacityTons: shipClass.fuel.tons,
    maxSpeedKnots: shipClass.machinery.maxSpeedKnots,
    ...(ship.laidUp && { laidUp: { ...ship.laidUp } }),
    ...(ship.berth && { berth: { ...ship.berth } }),
    ...(ship.settled && ship.settled.until > state.time && { settled: ship.settled.how }),
    ...(rebuilds.length > 0 && { rebuilds }),
    ...(refit && { refit }),
    ...passageOf(state, world, ship),
    ...(recall && { recall }),
  }
}

/** A base's harbour as the record has it, with the wrecks lying in it at the time; nothing where it has none of it. */
function harbourView(state: SimState, world: World, record: Base): { harbour?: HarbourView } {
  if (!record.berths && !record.fairways && !record.channel && record.mooringHeading === undefined) return {}
  const wrecks = (record.wrecks ?? []).flatMap((wreck): WreckView[] => {
    if (timeOfDate(wreck.from) > state.time || (wreck.until !== undefined && timeOfDate(wreck.until) <= state.time)) return []
    const ship = wreck.ship === undefined ? undefined : world.data.ships[wreck.ship]
    const shipClass = ship && world.data.classes[ship.class]
    const lengthM = wreck.lengthM ?? shipClass?.dimensions.lengthM
    const beamM = wreck.beamM ?? shipClass?.dimensions.beamM
    if (lengthM === undefined || beamM === undefined) return []
    return [{
      name: wreck.name,
      berth: wreck.berth,
      slot: wreck.slot ?? 0,
      how: wreck.how,
      lengthM,
      beamM,
      type: shipClass?.type ?? 'battleship',
      navy: ship?.navy ?? 'unitedStates',
      outline: shipClass ? outlineOf(world.data, shipClass) : NO_OUTLINE,
      ...(ship && { classId: ship.class }),
    }]
  })
  return {
    harbour: {
      berths: record.berths ?? [],
      // The entrance channel is a fairway too.
      fairways: [...(record.channel ? [record.channel] : []), ...(record.fairways ?? [])].map(line => line.map(point => ({ ...point }))),
      ...(record.mooringHeading !== undefined && { mooringHeading: record.mooringHeading }),
      wrecks,
    },
  }
}

function contactView(world: World, contact: Contact): ContactView {
  const { side: _side, taskForceId: _taskForceId, ...known } = contact
  const ships = contact.estimate.shipIds?.flatMap((id): KnownShip[] => {
    const record = shipRecord(world.data, id)
    const shipClass = record && world.data.classes[record.class]
    return record && shipClass ? [{ name: record.name, className: shipClass.name, type: shipClass.type, navy: record.navy }] : []
  })
  return { ...known, position: { ...contact.position }, estimate: { ...contact.estimate }, ...(ships && { ships }) }
}

const NEAR_KINDS: ReadonlySet<Message['kind']> = new Set(['contactIdentified', 'contactLost', 'contactSighted'])
/** Where each such message was, in words: a message never moves, and the view is built ten times a second. */
const nearOf = new WeakMap<Message, string>()

function nearPlace(world: World, message: Message): string | undefined {
  if (!message.position || !NEAR_KINDS.has(message.kind)) return undefined
  const known = nearOf.get(message)
  if (known !== undefined) return known
  const near = placeInWords(world.data.bases, message.position)
  nearOf.set(message, near)
  return near
}

export function messageView(world: World, message: Message): MessageView {
  const near = nearPlace(world, message)
  const ship = message.shipId === undefined ? undefined : shipRecord(world.data, message.shipId)
  const base = message.baseId === undefined ? undefined : world.data.bases[message.baseId]
  const from = message.flownFrom
  const flier = from && ('shipId' in from ? shipRecord(world.data, from.shipId) : world.data.bases[from.baseId])
  return { ...message, ...(ship && { shipName: ship.name, shipNavy: ship.navy }), ...(base && { baseName: base.name }), ...(flier && { flownFromName: flier.name, ...('navy' in flier && { flownFromNavy: flier.navy as Navy }) }), ...(near !== undefined && { near }) }
}

/** Star shell and smoke are shown this far from the side's own ships in action, in nautical miles. */
const LIGHT_SHOWN_NMI = 20

/**
 * What a side sees of the light and smoke of a battle near its ships in action, and the shells in flight: its own,
 * and the enemy's falling round its ships from a ship it can see.
 */
function battleLight(state: SimState, world: World, side: Side, own: readonly ShipState[]): Pick<BattleView, 'shells' | 'smoke' | 'starShells'> {
  const inAction = own.flatMap(ship => (ship.battle && !ship.sunk ? [ship.battle.position] : []))
  if (inAction.length === 0) return { starShells: [], smoke: [], shells: [] }
  const near = (position: Position): boolean => inAction.some(at => Math.abs(at.lat - position.lat) < LIGHT_SHOWN_NMI / 60 && distanceNmi(at, position) <= LIGHT_SHOWN_NMI)
  const ships = new Map(state.ships.map(ship => [ship.id, ship]))
  const starShells = state.starShells.filter(shell => burning(shell, state.time) && near(shell.position)).map(shell => ({ position: { ...shell.position }, own: shell.side === side, left: (shell.burnsOutAt - state.time) / (shell.burnsOutAt - shell.burstAt), lightNmi: STAR_SHELL_LIGHT_NMI }))
  const smoke = state.smoke.flatMap(puff => {
    const { position, radiusNmi } = puffAt(puff, state.time)
    return near(position) ? [{ position, radiusNmi, density: Math.min(1, (puff.until - state.time) / ((puff.until - puff.laidAt) / 3)) }] : []
  })
  const shells = state.salvos.flatMap(salvo => {
    const firer = ships.get(salvo.firerId)
    const target = ships.get(salvo.targetId)
    const mine = firer?.side === side
    // The side's own, at an enemy still in sight; the enemy's, at one of its ships from a firer in sight.
    if (!target?.battle || !(mine ? target.battle.seen : target.side === side && firer?.battle?.seen)) return []
    return [{ from: { ...salvo.from }, to: { ...target.battle.position }, firedAt: salvo.firedAt, landsAt: salvo.landsAt, own: mine, calibreMm: world.data.guns[salvo.gun]?.calibreMm ?? 127 }]
  })
  return { starShells, smoke, shells }
}

/** Builds a side's view: its own forces, every base, and of the enemy only its contacts. */
export function buildView(state: SimState, world: World, side: Side, watch?: string): SideView {
  syncRebuilds(state, world)
  const own = state.ships.filter(ship => ship.side === side)
  const air = airTimes(state, world, side)
  const trading = tradingSides(state, world.data)
  const contactOf = new Map(state.contacts.filter(contact => contact.side === side).map(contact => [contact.taskForceId, contact]))
  const marks: EnemyMark[] = []
  state.ships.forEach((ship, mark) => {
    if (ship.side === side || !ship.battle?.seen || ship.sunk) return
    const record = shipRecord(world.data, ship.id)
    const shipClass = record && world.data.classes[record.class]
    if (!record || !shipClass) return
    const contact = ship.taskForceId === undefined ? undefined : contactOf.get(ship.taskForceId)
    // Her searchlight is drawn only where it falls on one of the side's own ships.
    const lit = ship.battle.searchlight === undefined ? undefined : own.find(candidate => candidate.id === ship.battle?.searchlight)?.battle?.position
    marks.push({
      mark,
      ...(contact && { contactId: contact.id }),
      position: { ...ship.battle.position },
      heading: ship.battle.heading,
      speedKnots: ship.battle.speedKnots,
      type: shipClass.type,
      navy: record.navy,
      lengthM: shipClass.dimensions.lengthM,
      beamM: shipClass.dimensions.beamM,
      outline: outlineOf(world.data, shipClass),
      burning: burningShip(ship),
      firing: ship.battle.firedAt !== undefined && state.time - ship.battle.firedAt <= FIRING_SECONDS,
      lit: ship.battle.lit ?? false,
      ...(ship.battle.seenByRadar && { byRadar: true as const }),
      ...(lit && { searchlight: { ...lit } }),
      ...(contact?.level === 'identified' && { name: record.name, classId: record.class }),
    })
  })
  const watched = watch === undefined ? undefined : own.find(ship => ship.id === watch)
  const detail = watched && shipDetail(world, watched)
  const views = new Map<string, ShipView>()
  for (const ship of own) {
    const view = shipView(state, world, ship, air)
    if (view) views.set(ship.id, view)
  }
  const ownForces = state.taskForces.filter(taskForce => taskForce.side === side)
  const expected: ExpectedShip[] = []
  for (const ship of own) {
    const view = views.get(ship.id)
    if (view && ship.elsewhere) expected.push({ ...view, where: ship.elsewhere.where, ...(ship.elsewhere.arrives && { arrives: { ...ship.elsewhere.arrives } }) })
  }
  return {
    side,
    scenario: state.scenario,
    startTime: state.startTime,
    time: state.time,
    taskForces: ownForces.map(taskForce => {
      const places = new Map(fittedStations(world.data, world.mask, taskForce, taskForce.position, taskForce.heading).map(station => [station.shipId, station]))
      const ships = taskForce.shipIds.flatMap(id => {
        const view = views.get(id)
        const place = places.get(id)
        return view ? [place ? { ...view, station: { ahead: place.ahead, right: place.right, ...(place.heading !== undefined && { heading: place.heading }) } } : view] : []
      })
      const range = forceRangeNmi(state, world.data, taskForce, taskForce.speedKnots)
      const outlook = fuelOutlook(state, world, taskForce)
      const repairs = repairsByPort(state, world, taskForce)
      const proposal = outlook.reaches === false || (outlook.nearestOil && !outlook.nearestOil.reaches) ? proposeOil(state, world, taskForce) : undefined
      const light = lightAt(state.time, taskForce.position)
      const { orders, unloading, ...rest } = taskForce
      const portOff = unloading && state.bases.find(base => base.id === unloading.base)
      const at = portOff && recordNow(world.data.bases[portOff.id]!, portOff, state.time)
      const { targetTaskForceId, ...standing } = orders ?? {}
      const targetContact = targetTaskForceId === undefined ? undefined : contactOf.get(targetTaskForceId)
      return {
        ...rest,
        ...(orders && { orders: { ...standing, ...(targetContact && { targetContactId: targetContact.id }) } }),
        engaged: state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id)),
        conditions: { light: light.level, moonUp: light.moonUp, moonFraction: light.moonFraction, weather: weatherAt(state.seed, state.time, taskForce.position) },
        position: { ...taskForce.position },
        shipIds: [...taskForce.shipIds],
        route: taskForce.route.map(waypoint => ({ ...waypoint })),
        ships,
        maxSpeedKnots: Math.min(maxSpeedKnots(world.data, taskForce) ?? MAX_SPEED_KNOTS, patchedKnots(state, world, taskForce)),
        rangeNmi: range,
        fuel: { ...outlook, ...(outlook.reaches === false && taskForce.speedKnots > 0 && { warning: describeShortfall(world.data, taskForce, outlook) }), ...(outlook.nearestOil && { nearestOil: { ...outlook.nearestOil, position: { ...outlook.nearestOil.position } } }), ...(proposal && { proposal: { ...proposal, at: { ...proposal.at } } }) },
        awaitingOrders: awaitsOrders(state, taskForce),
        standOffNmi: standOffNmi(world, taskForce),
        oilerForce: isOilerForce(state, world.data, taskForce),
        atBase: state.bases.find(base => {
          const record = world.data.bases[base.id]
          return base.side === side && record !== undefined && distanceNmi(taskForce.position, record.position) <= ALONGSIDE_NMI
        })?.id,
        ...(repairs && { repairs }),
        alongside: ownForces.filter(other => other !== taskForce && distanceNmi(taskForce.position, other.position) <= ALONGSIDE_NMI).map(other => other.id),
        offBase: state.bases.find(base => {
          const record = world.data.bases[base.id]
          return (base.side !== side || base.ashore !== undefined) && record !== undefined && distanceNmi(taskForce.position, record.position) <= OFF_BASE_NMI
        })?.id,
        ...(taskForce.bombarding && { bombarding: { base: taskForce.bombarding.base, what: taskForce.bombarding.what, minutes: taskForce.bombarding.minutes, rounds: taskForce.bombarding.rounds } }),
        troops: troopsView(world, taskForce.cargo?.troops ?? []),
        radarNmi: taskForce.shipIds.reduce((best, id) => Math.max(best, radarFit(world.data, id, state.time).rangeNmi), 0),
        ...commanderView(state, world, taskForce),
        ...forceFleetView(state, taskForce),
        ...(taskForce.cargo && { cargo: { ...taskForce.cargo, troops: taskForce.cargo.troops.map(each => ({ ...each })), capacity: { ...taskForce.cargo.capacity } } }),
        ...(taskForce.submerged !== undefined && { patrolAreas: patrolAreasOf(world.data, side).map(({ name, centre, radiusNmi }) => ({ name, centre: { ...centre }, radiusNmi })) }),
        ...(taskForce.patrol && { patrol: { ...taskForce.patrol, centre: { ...taskForce.patrol.centre } } }),
        ...(taskForce.convoy && { convoy: { ...taskForce.convoy } }),
        ...(taskForce.landing && { landing: { ...taskForce.landing } }),
        ...landingPartyView(state, world, taskForce),
        ...(unloading && at && { unloading: { base: unloading.base, over: at.unloading.over, hours: hoursToUnload(state, world, taskForce, at) } }),
        ...(taskForce.intoWind && { intoWind: { ...taskForce.intoWind } }),
        ...(taskForce.sheltering && { sheltering: { ...taskForce.sheltering } }),
        ...(taskForce.keepingClear && { keepingClear: { ...taskForce.keepingClear } }),
        ...(taskForce.disabled && { disabled: { ...taskForce.disabled }, towOffered: towOffered(state, world, taskForce), disabledOutlook: disabledOutlook(state, world, taskForce) }),
        ...withFlightOps(flightOpsView(state, world, taskForce)),
      }
    }),
    admirals: admiralViews(state, world, side),
    fleets: fleetViews(state, world, side),
    bases: state.bases.flatMap(base => {
      const written = world.data.bases[base.id]
      if (!written) return []
      const record = base.side === side ? recordNow(written, base, state.time) : written
      const next = base.side === side ? nextPort(written, base, state.time) : undefined
      const siege = siegeView(state, world, side, base)
      return [{
        id: base.id,
        name: record.name,
        position: { ...record.position },
        marker: { ...(record.marker ?? record.position) },
        side: base.side,
        port: portSeen(state, world, side, base),
        ...(next && { grows: next }),
        ...(base.side === side && { repairs: { as: repairsAs(record), ...(record.dockTons !== undefined && { dockTons: record.dockTons }) } }),
        unloading: { over: record.unloading.over, tonsPerDay: record.unloading.tonsPerDay },
        ground: { kind: record.ground.kind, works: base.side === side && hasWorks(record, side, state.time) },
        navy: navyAt(record, base.side, state.time),
        ...(record.airfield && { airfield: { ...record.airfield, ...(base.side === side && { damage: base.airfieldDamage ?? 0 }) } }),
        ships: base.side === side ? own.filter(ship => ship.base === base.id).flatMap(ship => views.get(ship.id) ?? []) : [],
        ...(base.side === side && { stocks: { oilTons: Math.round(base.oilTons), suppliesTons: Math.round(base.suppliesTons), roomOilTons: roomOf(record).oilTons, roomSuppliesTons: Math.round(suppliesRoom(state, world.data, record, base)), usedDaily: dailyUse(state, world.data, base) } }),
        ...(base.side === side && record.home && { home: { oilTons: homeUse(record, 'oil'), suppliesTons: homeUse(record, 'supplies') } }),
        ...(base.side === side && record.suppliesFromTheGround && trading.has(side) && { fromTheGround: outputOf(record, 'supplies') }),
        shipping: base.side !== side ? [] : Object.entries(base.shipping).flatMap(([classId, count]): ShippingView[] => {
          const shipClass = world.data.classes[classId]
          return shipClass && count > 0 ? [{ classId, name: shipClass.name, type: shipClass.type, count, ...carries(shipClass) }] : []
        }).sort((a, b) => a.name.localeCompare(b.name)),
        turning: base.side === side ? [...(base.turning ?? []), ...(base.visiting ?? [])].reduce((sum, each) => sum + each.count, 0) : 0,
        garrison: base.side === side ? troopsView(world, base.garrison) : [],
        ...(base.side === side && { guns: gunsView(state, world, base) }),
        ...(base.side === side && base.fields && { fields: { each: fieldViews(world, base, state.time), aircraft: basedThere(state, world, base.id), room: fieldRoom(world, base) } }),
        ...(base.ashore && {
          ashore: {
            side: base.ashore.side,
            ...(base.ashore.side === side && { men: menOf(base.ashore.troops) }),
            ...((base.side === side || base.ashore.side === side) && { storesDays: storesDaysAshore(world.data, base, side) }),
            attacks: base.ashore.attacks === true,
            sallies: base.defence?.attacks === true,
            heldOut: !foughtFor(base),
            ordered: (base.side === side ? base.defence : base.ashore.side === side ? base.ashore : undefined)?.ordered ?? null,
          },
        }),
        ...(base.side === side && baseRadarNmi(world.data, base.id, state.time) > 0 && { radarNmi: baseRadarNmi(world.data, base.id, state.time) }),
        ...(record.canal && { canal: base.side === side && base.canalShut ? { shutUntil: base.canalShut.until } : {} }),
        ...harbourView(state, world, record),
        roads: baseRoadsView(state, world, side, base),
        ...(siege && { siege }),
        believed: believedBase(state, world, side, base),
      }]
    }),
    expected,
    contacts: state.contacts.filter(contact => contact.side === side).map(contact => contactView(world, contact)).sort((a, b) => b.lastSeen - a.lastSeen || a.id - b.id),
    enemyFleet: enemyFleetView(state, world, side),
    marches: marchViews(state, world, side),
    roads: roadViews(state, world),
    plans: plansView(state, world, side),
    messages: state.messages.filter(message => message.side === side).slice(-MESSAGES_SHOWN).map(message => messageView(world, message)),
    diary: { total: state.diary.reduce((sum, entry) => sum + (entry.side === side ? 1 : 0), 0), latest: diaryView(state, world, side, DIARY_SHOWN) },
    battle: {
      marks,
      torpedoes: state.torpedoes.filter(torpedo => torpedo.side === side || torpedo.sighted).map(torpedo => ({ id: torpedo.id, position: { ...torpedo.position }, course: torpedo.course, knots: torpedo.knots, own: torpedo.side === side })),
      // A side sees what its own fire does, and what falls round its own ships.
      effects: state.effects.filter(effect => effect.side === side || own.some(ship => ship.battle && Math.abs(ship.battle.position.lat - effect.position.lat) < 0.02 && Math.abs(ship.battle.position.lon - effect.position.lon) < 0.02)).map(effect => ({ ...effect, position: { ...effect.position } })),
      ...battleLight(state, world, side, own),
    },
    squadrons: state.squadrons.flatMap((squadron): SquadronView[] => {
      const aircraft = world.data.aircraft[squadron.aircraft]
      if (squadron.side !== side || !aircraft) return []
      const info = homeInfo(state, world, squadron.home)
      const cannot = info ? cannotOperate(state, world, info, aircraft) : 'Its ship is not in the theatre.'
      const reequipping = isReequipping(state, squadron)
      const taskForceId = 'shipId' in squadron.home ? own.find(ship => 'shipId' in squadron.home && ship.id === squadron.home.shipId)?.taskForceId : undefined
      return [{
        id: squadron.id,
        name: squadron.name,
        aircraft: squadron.aircraft,
        aircraftName: aircraft.name,
        role: aircraft.role,
        home: { ...squadron.home },
        homeName: homeName(world, squadron.home),
        ...(taskForceId !== undefined && { taskForceId }),
        strength: squadron.strength,
        establishment: squadron.establishment || squadron.strength,
        ready: available(state, squadron),
        held: state.flights.reduce((sum, flight) => (isHeld(flight) ? sum + flight.parts.reduce((all, part) => all + (part.squadronId === squadron.id ? part.count : 0), 0) : sum), 0),
        aloft: aloft(state, squadron),
        experience: squadron.experience,
        radiusNmi: aircraft.radiusNmi,
        cruiseKnots: aircraft.cruiseKnots,
        strikes: aircraft.bombs !== undefined || aircraft.torpedo !== undefined,
        ...(side === specialSide(world.data) && canBeSpecial(aircraft) && { specialNmi: Math.floor(specialReach(aircraft)) }),
        ...(cannot && { cannot }),
        ...(reequipping && { reequipping }),
      }]
    }),
    flights: state.flights.flatMap((flight): FlightView[] => {
      if (flight.side !== side) return []
      const target = flight.target
      const contact = target?.taskForceId === undefined ? undefined : contactOf.get(target.taskForceId)
      const heightFt = flight.mission === 'cap' ? stationOf(state, world, flight) : altitudeOf(state, world, flight)
      const drawn = (flight.committed ?? []).filter(each => each.until > state.time).map(({ count, altitudeFt }) => ({ count, altitudeFt }))
      return [{
        id: flight.id,
        mission: flight.mission,
        phase: flight.phase,
        home: { ...flight.home },
        homeName: homeName(world, flight.home),
        aircraft: flightCount(flight),
        parts: flight.parts.flatMap(part => {
          const squadron = state.squadrons.find(candidate => candidate.id === part.squadronId)
          const aircraft = squadron && world.data.aircraft[squadron.aircraft]
          return squadron && aircraft && part.count > 0 ? [{ squadronId: part.squadronId, name: squadron.name, aircraftName: aircraft.name, role: aircraft.role, count: part.count }] : []
        }),
        position: { ...flight.position },
        heading: flight.heading,
        knots: flight.knots,
        aloft: isAirborne(flight),
        ...(air.flights.has(flight.id) && { times: air.flights.get(flight.id) as FlightTimes }),
        ...(heightFt !== undefined && { altitudeFt: heightFt }),
        ...(flight.low && { low: true as const }),
        ...(drawn.length > 0 && { drawn }),
        waypoints: flight.waypoints.map(waypoint => ({ ...waypoint })),
        ...(target && { target: { position: { ...target.position }, ...(contact && { contactId: contact.id }), ...(target.baseId !== undefined && { baseId: target.baseId, baseName: world.data.bases[target.baseId]?.name ?? '' }), ...(target.what && { what: target.what }) } }),
        staff: flight.staff === true,
        held: flight.hold === true,
        ...(flight.load && { load: flight.load }),
        changing: flight.changing !== undefined && flight.phase === 'arming' && state.time < (flight.phaseEnds ?? 0),
        ...(flight.deckload !== undefined && { deckload: flight.deckload }),
        ...(flight.wave !== undefined && { wave: flight.wave }),
        ...(flight.heard !== undefined && { heard: flight.heard }),
        ...(flight.phase === 'launching' && { launched: Math.min(flightCount(flight), Math.floor(flight.moved)) }),
        ...(flight.phaseEnds !== undefined && (flight.phase === 'arming' || flight.phase === 'ready' || flight.phase === 'formingUp') && { phaseEnds: flight.phaseEnds }),
        ...(flight.departed && { departed: { position: { ...flight.departed.position }, time: flight.departed.time } }),
        ...(flight.met && { met: ownMeeting(flight) }),
        ...(flight.attack && { attack: ownAttack(state, world, flight) }),
      }]
    }),
    // The enemy's aircraft only while they are on the plot, and only as many as could be told.
    // A raid over the side's own ships, or just gone from them, is in plain sight whatever was reported.
    raids: state.flights.filter(flight => flight.side !== side && isAirborne(flight) && ((flight.detected !== undefined && state.time - flight.detected <= RAID_SHOWN_SECONDS) || seenAttacking(state, flight, side))).map(flight => ({
      id: flight.id,
      position: { ...flight.position },
      heading: flight.heading,
      aircraft: countSeen(flight),
      levels: levelsSeen(state, world, flight, side, countShare(flight)),
      knots: flight.knots,
      ...(flight.met && { met: theirMeeting(flight) }),
      ...(flight.attack && { attack: theirAttack(state, world, flight, side) }),
    })),
    airActions: state.airActions.flatMap(({ taskForceId, began }) => (ownForces.some(taskForce => taskForce.id === taskForceId) ? [{ taskForceId, began }] : [])),
    airOrders: [...new Map(state.squadrons.filter(squadron => squadron.side === side).map(squadron => [homeKey(squadron.home), squadron.home])).values()].flatMap((home): AirOrderView[] => {
      const info = homeInfo(state, world, home)
      const order = state.airOrders.find(candidate => homeKey(candidate.home) === homeKey(home))
      return [{ home: { ...home }, cap: order?.cap ?? 0, capFt: order?.capFt ?? practiceFor(state, world, home).patrol.capFt, capFtOrdered: order?.capFt !== undefined, lowCap: Math.min(order?.cap ?? 0, order?.lowCap ?? 0), staff: staffRuns(state, home, side), deck: info ? deckOf(info) : { kind: 'base', side, lifts: 1, catapults: 0 }, ...(air.decks.has(homeKey(home)) && { next: air.decks.get(homeKey(home)) as DeckTimes }) }]
    }),
    war: comparison(state, world, side),
    ...specialView(state, world, side),
    ...(state.ended && { ended: { ...state.ended } }),
    lost: own.flatMap((ship): LostShip[] => {
      const record = shipRecord(world.data, ship.id)
      const shipClass = record && world.data.classes[record.class]
      return ship.sunk && record && shipClass ? [{ id: ship.id, name: record.name, navy: record.navy, type: shipClass.type, time: ship.sunk.time, position: { ...ship.sunk.position }, how: ship.sunk.how }] : []
    }),
    flotillas: flotillaViews(state, world, side),
    staff: { ...state.staff },
    ...(detail && { detail }),
    searches: searchViews(state, world, side),
    enemyAir: enemyAir(state, world.data, side),
    weather: weatherChart(state.seed, state.time),
    weatherNext: weatherChart(state.seed, state.time + WEATHER_SECONDS),
  }
}
