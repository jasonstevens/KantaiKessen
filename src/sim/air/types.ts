import type { SimTime } from '../core/clock.ts'
import type { Experience } from '../data/schema.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import type { BaseTarget } from '../land/targets.ts'

/** Where a squadron lives and a flight returns to: a ship (a carrier, or a ship with catapults) or a base. */
export type Home = { shipId: string } | { baseId: string }

/** A squadron: aircraft of one type with one home. Those in the air are in flights; the rest are aboard or on the field. */
export interface Squadron {
  id: number
  side: Side
  name: string
  /** Its type, by id in the data. */
  aircraft: string
  home: Home
  /** The aircraft it has, in the air and not. */
  strength: number
  /** What it opened with: replacements bring it back up to this. Set the first day it is counted. */
  establishment?: number
  /** Aircraft shot down or ditched since its crews were last counted, and the crews back from lost aircraft, those a submarine picked up among them, with none to fly yet (`wear.ts`). */
  downed?: number
  rescued?: number
  /** The share of its crews that came as replacements since it was last judged, 0 to 1. */
  newCrews?: number
  experience: Experience
  /** Days its crews have flown together since they were last judged: green crews become trained with enough of them. */
  seasoning?: number
  /** Days it has met the enemy since its crews were last judged, and the last such day. */
  actions?: number
  lastAction?: number
  /** The sorties its aircraft have flown and not yet rested from, as of a time (`effort.ts`). */
  flown?: { sorties: number; asOf: SimTime }
  /** Taking over a newer type: none of it flies until this time. */
  reequipping?: SimTime
  /** Aircraft back from a flight and being struck below, refuelled and checked: how many, and until when. */
  servicing: { count: number; until: SimTime }[]
}

/** One per line, in name order. */
export const AIR_MISSIONS = [
  'baseAttack',
  'cap',
  'look',
  'search',
  'strike',
  'transfer',
] as const

export type AirMission = (typeof AIR_MISSIONS)[number]

/**
 * Where a flight is in its life. On a carrier each step takes the time her lifts and deck give it: fuelled and
 * armed in the hangar, brought up and spotted, engines warmed, launched, formed up; then out, on station, back, in
 * the landing circle and down.
 */
export type FlightPhase =
  | 'arming'
  | 'spotting'
  | 'ready'
  | 'launching'
  | 'formingUp'
  | 'outbound'
  | 'onStation'
  | 'attacking'
  | 'returning'
  | 'circling'
  | 'landing'

export interface FlightPart {
  squadronId: number
  count: number
  /** What aircraft flying from a field that can carry a torpedo have on for ships (`torpedoStock.ts`); unset for any other. */
  arms?: 'bombs' | 'torpedoes'
  /** To be flown into ships (`special.ts`): none of those that go in come back. */
  special?: true
}

/** What bombers are armed with: torpedoes and armour-piercing bombs for ships at sea, or bombs for a target on land. */
export type Load = 'land' | 'ships'

/** What a flight is sent against. */
export interface FlightTarget {
  /** The enemy task force, as its contact was held when the flight was ordered; or, for a patrol, the force of its own side it flies over. */
  taskForceId?: number
  baseId?: string
  /** A base's airfield or the ships lying there. */
  what?: BaseTarget
  /** Sent for carriers: it doesn't turn aside for a force without one on its way out. */
  carriers?: true
  /** Where the flight is told it is: for a task force, the contact's reported position run on to the hour it arrives. */
  position: Position
  /** Ships that stay about a landing: they are looked for where they were reported, not where their course would have taken them since. */
  staying?: true
}

/** Aircraft sent out together on one mission, from the hangar until they are down again. */
export interface Flight {
  id: number
  side: Side
  mission: AirMission
  home: Home
  parts: FlightPart[]
  phase: FlightPhase
  /** When the phase ends, for those that run by the clock: arming, ready, forming up. */
  phaseEnds?: SimTime
  /** Aircraft through the present deck step: spotted, launched or landed. */
  moved: number
  position: Position
  heading: number
  knots: number
  /** The legs still to fly: a search's, or a strike's hunt round an empty sea. */
  waypoints: Position[]
  target?: FlightTarget
  /** The time of the report its aim was last reckoned from: the latest as its leader left, or one heard on the way. */
  heard?: SimTime
  /** How far a strike has hunted round an empty sea, in nautical miles. */
  hunted?: number
  /** Forces without a carrier that a strike sent for carriers has passed by, the first first, and where they were. */
  passed?: { taskForceId: number; position: Position }[]
  /** Its hunt is over and it has gone back for a force it passed: if that is gone too, it goes home. */
  lastLook?: true
  /** A search to be split into its aircraft once formed up: the sector's edges in degrees true and how far out. */
  search?: {
    fromBearing: number
    toBearing: number
    rangeNmi: number
    /** The lines to fly, where they are not spread evenly over the sector; the degrees between neighbours; and the aircraft on each (1 unless given). */
    bearings?: number[]
    apart?: number
    perLine?: number
  }
  /**
   * The aircraft of one line of a search, once it has been split: the search it was split from (that flight's id), its sector and
   * range, the bearing of its own leg out and how far it goes across at the end of it. Only for the chart: nothing in the war reads it.
   */
  sector?: { search: number; fromBearing: number; toBearing: number; rangeNmi: number; bearing: number; acrossNmi: number }
  /** A search aircraft holding a task force in sight until a time. */
  shadowing?: {
    taskForceId: number
    since: SimTime
    until: SimTime
    /** It has closed to make out her ships, and stands off again. */
    closed?: true
  }
  /** The bomb each of a search's aircraft carries in place of its type's usual load, where its navy's scouts went armed. */
  bombKg?: number
  /** She has held a force as long as she could and is going home: she takes up no other. */
  shadowDone?: true
  /** A transfer's new home, until it has formed up and taken it as its own. */
  transferTo?: Home
  /** Its side has been told that it has no deck or field left to come down on. */
  noDeck?: true
  /** When its fuel is gone. */
  enduranceEnds?: SimTime
  /** The aircraft of a strike on ships as it left, those of them flown to crash, and whether it went at a force with a carrier; kept until it ends. */
  sent?: { count: number; special: number; released?: number; carriers?: true }
  /** Still carrying its bombs or torpedoes. */
  armed: boolean
  /** When the other side found it, by radar or by eye. */
  detected?: SimTime
  /** Ordered by the staff, not the player. */
  staff?: boolean
  /** A strike held armed with no target yet: it waits in the hangar or on the field for an order. */
  hold?: true
  /** What it is armed for. */
  load?: Load
  /** Its load is being changed for another, since when; done as its arming ends. */
  changing?: { from: Load; since: SimTime }
  /** Until when weapons taken off its aircraft lie about where it was armed. */
  loose?: SimTime
  /** Which deckload of its carrier's strike it is, from 0, and the wave it leaves with: flights of one wave wait for each other. */
  deckload?: number
  wave?: number
  /** How a flight with aircraft to be flown into ships comes in (`special.ts`). */
  approach?: 'high' | 'low'
  /** The height a patrol stands at, in feet; and whether it is a low one, against torpedo planes. */
  altitudeFt?: number
  low?: true
  /** A low patrol of dive bombers. */
  dive?: true
  /** A patrol's fighters gone after a raid (its flight's id), at what height, and until when they are not back on station. */
  committed?: { raid: number; count: number; altitudeFt: number; until: SimTime }[]
  /** What it claims and what it lost over the target, for its side's report when it is back. */
  report?: string
  /** Where and when it set out from over its home, formed up: the start of its track out. */
  departed?: { position: Position; time: SimTime }
  /** A strike or a raid on a base met by the enemy's fighters on its way in (`strike.ts`). */
  met?: StrikeMeeting
  /** A strike's attack on a task force or a raid's on a base, run section by section over the minutes it took (`strike.ts`). */
  attack?: StrikeAttack
}

/** Where a strike's escort and the target's fighter patrol met, and what came of it. */
export interface StrikeMeeting {
  time: SimTime
  /** Where the strike was when the patrol reached it. */
  position: Position
  /** Where the patrol came from: over the force or the base it covers. */
  from: Position
  /** Whether the raid had been seen coming, so the whole patrol was there to meet it. */
  warned: boolean
  /** Fighters of the patrol that got into the raid, and the losses on each side. */
  engaged: number
  raidLost: number
  patrolLost: number
  /** What happened at each of its heights. */
  levels: MetLevel[]
}

/** One height of a raid, and what the patrol did about it. */
export interface MetLevel {
  altitudeFt: number
  kind: AttackKind
  /** Whether the patrol saw it for itself on its way in. */
  seen: boolean
  engaged: number
  /** Met on the way in; over the ships; or, its bombs gone, on the way out. */
  when: 'approach' | 'over' | 'retiring'
  /** Whether its bombers themselves were set upon before they dropped, which spoils their aim. */
  harried: boolean
}

/** One per line, in name order. */
export const ATTACK_KINDS = [
  'crash',
  'dive',
  'level',
  'strafe',
  'torpedo',
] as const

/**
 * How a section of aircraft attacks: flown into a ship to crash (`crash.ts`), dive bombing, level bombing from height, with torpedoes at wave height, or (a
 * raid's fighters over an airfield with nothing to fight) strafing the aircraft on the ground.
 */
export type AttackKind = (typeof ATTACK_KINDS)[number]

/** A ship's guns by calibre, against aircraft flown at ships (`crash.ts`). One per line, in name order. */
export const GUN_CLASSES = [
  'close',
  'heavy',
  'machineGun',
  'medium',
  'threeInch',
] as const
export type GunClass = (typeof GUN_CLASSES)[number]

/** Three aircraft (or what is left of a squadron) making one attack run together. */
export interface AttackSection {
  /** The flight's part the section is from. */
  part: number
  /** Aircraft in it when the attack began. */
  count: number
  kind: AttackKind
  /** The moment its run is worked out: its bombs fall on her, or its torpedoes reach her. */
  at: SimTime
  /** The bearing, from the target, it comes in on. */
  from: number
  /**
   * Once it is going in on a ship under way: since when, the ship, the bearing from her it comes in on, and for a dive
   * section the line of its dive and where its sights came off her.
   */
  commit?: { time: SimTime; shipId: string; from: number; line?: number; mark?: Position }
  /** An aircraft flown to crash: the angle it comes down at, from level, and how long before it strikes it is seen to be going in. */
  diveDegrees?: number
  runIn?: number
  /** How far off its torpedoes were dropped, in yards. */
  dropYards?: number
  /** The ship its squadron was told off for, at sea. */
  aim?: string
  /** Once it has gone in: what it went for, where she was, and what came of it. */
  run?: SectionRun
}

export interface SectionRun {
  /** The ship it went for; none for a run on an airfield or a canal's locks. */
  shipId?: string
  /** Where the ship it went for was when it released, or the base it bombed. */
  position: Position
  /** Where a torpedo section dropped, and where the last of its torpedoes to hit struck. */
  from?: Position
  struck?: Position
  /** The anti-aircraft fire it flew through, as the model weighs it. */
  fire: number
  /** Shot down by that fire, and how many were left to drop. */
  downed: number
  dropped: number
  /** Bombs and torpedoes that hit (on a canal, hits on its locks), and bombs that fell close alongside. */
  bombHits: number
  torpedoHits: number
  nearMisses: number
  /** Aircraft flown to crash that struck her, stopped by her fire or not; `downed` are then those that fell clear, and `nearMisses` those that fell close aboard. */
  crashed?: number
  /** Of an aircraft flown to crash that the guns stopped: which of them did, and how far off, in yards. */
  stoppedBy?: GunClass
  stoppedYards?: number
  /** It was a piloted bomb let go by an aircraft that has not itself gone in. */
  released?: true
  /** On an airfield: the aircraft it wrecked on the ground. */
  wrecked?: number
  /** For a run on a base's guns, stores or troops: the guns put out, the tons burned or the men lost. */
  done?: number
  /** The hits its crews believed they had made, more than they did; on an airfield, the aircraft they believed they wrecked. */
  claimed: number
  /** Of those, the torpedo hits, where a raid on ships in harbour claimed some whatever it carried. */
  claimedTorpedoes?: number
}

/** A strike's attack on a task force, or a raid's on a base, from reaching it to turning for home. */
export interface StrikeAttack {
  /** The task force it went for, at sea; or the base, and whether its airfield, its locks or the ships lying there. */
  taskForceId?: number
  baseId?: string
  what?: BaseTarget
  began: SimTime
  /** When the last section had gone in, the strike had turned for home and its torpedoes had run. */
  ended?: SimTime
  /** The bearing from the force or the base the strike came in on. */
  approach: number
  /** Aircraft in the strike when it reached the force, for the reports. */
  before: number
  sections: AttackSection[]
  /** The first ever flown into ships on purpose were in it: its report says so to the side they struck. */
  first?: true
  /** On an airfield: whether it had been bombed before this raid's first bombs fell, its aircraft dispersed. Set then. */
  dispersed?: boolean
}

/** A home's standing air orders. */
export interface AirOrder {
  home: Home
  /** Fighters to keep overhead by day. */
  cap: number
  /** The height its patrol stands at; its navy's practice unless given. */
  capFt?: number
  /** Of those fighters, how many stand low, against torpedo planes. */
  lowCap?: number
  /** Dive bombers its staff keeps up as a low patrol. */
  inner?: number
  /** Whether the staff runs its air operations; unset, they run a base's and the other side's. */
  staff?: boolean
}
