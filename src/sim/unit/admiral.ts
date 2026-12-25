import { SECONDS_PER_DAY, type SimTime, formatTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import { portNow } from '../data/ports.ts'
import { ADMIRAL_RANKS, type Admiral, type AdmiralRank, type Navy, type ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { foughtFor } from '../land/targets.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { Engagement, ShipState, SimState, World } from '../state.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { type FleetOrders, fleetHeldBy, fleetOrdersFor, fliesFleetFlag } from './fleet.ts'
import type { Side, TaskForce } from './taskForce.ts'

/**
 * Admirals (`doc/admirals.md`). Task forces are commanded by named flag officers, who come and go: the player, as
 * Nimitz, gives each a directive and his standing orders, and he carries them out in his own way. An admiral
 * commands the task force his flag flies in; where two fly in one, the senior commands and the other is second.
 */

/** How ready he is to seek a fight. One per line, in name order. */
export const POSTURES = [
  'avoid',
  'hold',
  'seek',
] as const
/** How much fuel and aircraft he keeps in hand. One per line, in name order. */
export const RISKS = [
  'high',
  'low',
  'medium',
] as const
/** What his ships go for first. One per line, in name order. */
export const OBJECTIVES = [
  'carriers',
  'transports',
  'warships',
] as const
/** Whether he fights by night. One per line, in name order. */
export const NIGHT_ACTIONS = [
  'accept',
  'avoid',
  'seek',
] as const
/** When he breaks off a gun action. One per line, in name order. */
export const BREAK_OFFS = [
  'beaten',
  'evenOdds',
  'outgunned',
] as const
/** How much of his force he will see damaged before he takes it home. One per line, in name order. */
export const DAMAGE_ACCEPTED = [
  'heavy',
  'light',
  'moderate',
] as const

export type Posture = (typeof POSTURES)[number]
export type Risk = (typeof RISKS)[number]
export type Objective = (typeof OBJECTIVES)[number]
export type NightAction = (typeof NIGHT_ACTIONS)[number]
export type BreakOff = (typeof BREAK_OFFS)[number]
export type DamageAccepted = (typeof DAMAGE_ACCEPTED)[number]

/** What the player tells an admiral: how to go about his task, what for first, and his standing orders for a fight. */
export interface Directive {
  posture: Posture
  risk: Risk
  /** His objectives in order; empty, his ships fire on what the staff's standard doctrine would. */
  objectives: Objective[]
  nightAction: NightAction
  breakOff: BreakOff
  damageAccepted: DamageAccepted
}

/** The directive an admiral has until he is given another: the staff's standard doctrine. */
export const DEFAULT_DIRECTIVE: Directive = { posture: 'hold', risk: 'medium', objectives: [], nightAction: 'accept', breakOff: 'outgunned', damageAccepted: 'heavy' }

/** One engagement he fought in: when, where, and the ships lost and sunk while his flag was in it. */
export interface ActionRecord {
  engagementId: number
  from: SimTime
  /** Unset while it goes on. */
  until?: SimTime
  position: Position
  taskForceName: string
  /** His own side's ships lost in his force. */
  lost: string[]
  /** The enemy's ships sunk in the action, and whether his side knew which she was. */
  sunk: { shipId: string; named: boolean }[]
}

/**
 * Where an admiral given a new post is going, and when he gets there (`doc/admirals.md`, "Travel"): to hoist his
 * flag in a ship, the one he was sent to command in the force given, or to fly it ashore at a base.
 */
export type Travel =
  | { arrives: SimTime; flagship: string; taskForceId: number }
  | { arrives: SimTime; base: string }

/** An admiral in a war: his grade, where his flag flies, and what the war has done to him. */
export interface AdmiralState {
  /** His file's name in `src/data/admirals/`. */
  id: string
  side: Side
  rank: AdmiralRank
  /** When he took his grade: the senior of two of a grade is the one who took it first. */
  rankSince: SimTime
  /** The ship his flag flies in, in a task force or in port. Unset, he is ashore or on his way to a new post. */
  flagship?: string
  /** On his way to a new post: until he gets there he commands nothing. */
  travel?: Travel
  /**
   * With no flagship and not travelling, the base he is ashore at, and whether his flag flies there: an admiral who
   * flies his flag ashore is out of command at sea until he is given a flagship. Unset, he is at his navy's home port.
   */
  ashore?: { base: string; flag?: true }
  /** On leave until then, or gone from the fleet for good with no end. */
  leave?: { until?: SimTime; why: string }
  /** When he was last at sea, or came into the war if he hasn't been: the staff gives a force to the one longest ashore of those that fit it equally. */
  ashoreSince: SimTime
  /** When he was relieved of his command, until he is given another. */
  relieved?: SimTime
  killed?: { time: SimTime; how: string }
  /** 0 to 1: what the war at sea has taken out of him. A strained admiral is more cautious. */
  strain: number
  /** The last days ships of his force, and his own flagship, were struck or closely missed from the air: each tells on him once a day. */
  underAir?: { force?: number; flagship?: number }
  directive: Directive
  record: { daysAtSea: number; actions: ActionRecord[]; shipsLost: string[] }
}

/**
 * What an admiral's character and directive make of the staff's standard doctrine: the numbers the battle and
 * carrier AI decide by (`doc/admirals.md`, "Doctrine").
 */
export interface Doctrine {
  /** A force retires when what it can fight with is less than this share of what it sees against it. */
  retireRatio: number
  /** By night: whether it closes, keeps its usual odds, or turns away unless much the stronger. */
  night: NightAction
  /** Carriers at sea turn against carriers reported with at least this share of their aircraft. */
  seekOdds: number
  /** A force turns for home when a ship of it could not steam this many times the way there at 12 knots. */
  homeMargin: number
  /** A carrier force with fewer strike aircraft left than this goes home. */
  fewestStrikers: number
  /** Carriers hunting carriers stand off them at this share of their shortest-legged strike aircraft's radius: the larger, the sooner they launch. */
  reachShare: number
  objectives: readonly Objective[]
  /** Unset, the force fights on while the odds allow; set, it retires once it has lost this share of its fighting value, and carriers go home once a deck is out. */
  damageLimit?: number
}

/**
 * The staff's standard doctrine, which a force with no flag officer fights by, and an admiral of the middle in
 * every trait under the default directive.
 */
export const STANDARD_DOCTRINE: Doctrine = {
  retireRatio: 0.5,
  night: 'accept',
  // Nimitz sent three carriers against four at Midway, and two against what he took for three in the Coral Sea.
  seekOdds: 0.5,
  homeMargin: 1.3,
  fewestStrikers: 12,
  reachShare: 0.8,
  objectives: [],
}

/**
 * What an aviator in command makes of the carrier numbers (judgement): he seeks carrier battle at this share of the
 * odds another would, keeps this many fewer strike aircraft in hand before he takes his carriers home, and stands
 * off his quarry at this share of his aircraft's radius, so launching sooner. A man who was no aviator keeps the
 * staff's numbers, which are the more cautious: Fletcher's and Spruance's, beside Halsey's and Mitscher's.
 */
const AVIATOR_SEEK = 0.8
const AVIATOR_STRIKERS = -3
const AVIATOR_REACH_SHARE = 0.9

/** Each trait's step from the middle multiplies his readiness to fight by this. */
const AGGRESSION_STEP = 1.25
/** The share of what he sees against him below which he breaks off, under each standing order. */
const BREAK_OFF_RATIO: Record<BreakOff, number> = { beaten: 0.25, evenOdds: 1, outgunned: 0.5 }
/** What a posture does to the odds he will fight at, and to those his carriers seek battle at. */
const POSTURE_RETIRE: Record<Posture, number> = { avoid: 4, hold: 1, seek: 0.75 }
const POSTURE_SEEK: Record<Posture, number> = { avoid: 3, hold: 1, seek: 0.67 }
const RISK_MARGIN: Record<Risk, number> = { high: -0.15, low: 0.3, medium: 0 }
const RISK_STRIKERS: Record<Risk, number> = { high: -6, low: 6, medium: 0 }
const DAMAGE_LIMIT: Record<DamageAccepted, number | undefined> = { heavy: undefined, light: 0.2, moderate: 0.4 }
/** By night, an admiral who seeks it fights on at this share of his usual odds; one who avoids it turns away unless this much the stronger. */
export const NIGHT_SEEK_SHARE = 0.6
export const NIGHT_AVOID_ODDS = 2

/** Not given another command this soon after he was relieved of one. */
export const RELIEVED_SECONDS = 60 * SECONDS_PER_DAY
/** Leave given to rest an admiral. */
export const REST_SECONDS = 30 * SECONDS_PER_DAY
/** The chance an admiral goes down with his flagship (judgement: Phillips, Doorman, Yamaguchi, Callaghan and Scott against those taken off). */
const KILLED_WITH_FLAGSHIP = 0.3
/** Strain a day at sea, a day ashore, and a day on leave, for a man of middling nerve. */
const STRAIN_AT_SEA = 0.004
const EASE_ASHORE = 0.01
const EASE_ON_LEAVE = 0.025
/** Strain from each action, and from each ship lost under him, by her type. */
const STRAIN_OF_ACTION = 0.03
const STRAIN_OF_LOSS = { capital: 0.08, cruiser: 0.04, warship: 0.015, merchant: 0.005 }
/** The staff rests its own admirals at this strain, and the player is told when one of theirs reaches the second. */
export const STAFF_RESTS_AT = 0.6
const WARN_AT = 0.7

const CAPITAL: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'lightCarrier'])
const CRUISERS: ReadonlySet<ShipType> = new Set(['heavyCruiser', 'lightCruiser'])
const WARSHIPS: ReadonlySet<ShipType> = new Set(['armedMerchantCruiser', 'battlecruiser', 'battleship', 'destroyer', 'escort', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser', 'minelayer', 'seaplaneCarrier', 'submarine'])
/** What each objective is, by ship type; a type in none is fired on as the standard doctrine has it. */
const OBJECTIVE_TYPES: Record<Objective, ReadonlySet<ShipType>> = {
  carriers: new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier', 'seaplaneCarrier']),
  transports: new Set(['cargoShip', 'oiler', 'transport']),
  warships: new Set(['armedMerchantCruiser', 'battlecruiser', 'battleship', 'destroyer', 'escort', 'heavyCruiser', 'lightCruiser', 'minelayer']),
}
/** A target of his first objective counts as this much nearer, of his second this, of his third this. */
const OBJECTIVE_WEIGHTS = [0.25, 0.5, 0.75]
/**
 * The staff gives a flag officer to a force it sends out on these: the real commands. A run of men and supplies to
 * a base is routine and has none, but for the one kind history led with an admiral ("RUN_UNDER_FLAG").
 */
export const FLAG_MISSIONS: ReadonlySet<string> = new Set(['barrier', 'bombard', 'cover', 'hunt', 'intercept', 'invade', 'raid', 'run'])
/** The ships of a force whose number and kind decide the grade the staff wants for it: its carriers and battleships. */
const CAPITAL_SHIPS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'fleetCarrier', 'lightCarrier'])
export const CARRIER_TYPES: ReadonlySet<ShipType> = new Set(['escortCarrier', 'fleetCarrier', 'lightCarrier'])
/** A force with this many carriers and battleships together wants a vice admiral; fewer, a rear admiral (judgement: Task Force 58's groups of four carriers had rear admirals, Nagumo's six carriers a vice admiral). */
const VICE_ADMIRAL_CAPITAL_SHIPS = 5
/**
 * A force is a flag officer's command when it has a cruiser or heavier, or this many warships (judgement): a pair of
 * destroyers sent after a contact had a commander or a captain, not an admiral, and Tanaka's runs were of eight.
 */
const FEWEST_WARSHIPS_FOR_A_FLAG = 4
const FLAG_SHIPS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser', 'seaplaneCarrier'])
/**
 * How an admiral goes to a new post (judgement): by boat or ship at this speed once this long has been taken to
 * arrange it, or by air, flying by day and staging overnight, this far a day once this long has been taken; he goes
 * the quicker way, so by boat within a harbour or for a short passage and by air beyond about 200 miles. Halsey flew
 * from Pearl Harbor to Nouméa, 3,400 miles, in three days in October 1942.
 */
const BOAT_KNOTS = 15
const BOAT_HOURS = 2
const AIR_NMI_A_DAY = 1200
const AIR_HOURS = 12
/** His navy's home port, where an admiral with no post is ashore, or the nearest port of his side to it once it is lost. One per line, in name order. */
const HOME_PORTS: Record<Navy, string> = {
  australia: 'sydney',
  britain: 'singapore',
  germany: 'penang',
  japan: 'kure',
  netherlands: 'surabaya',
  newZealand: 'auckland',
  unitedStates: 'pearl-harbor',
}

/** The words for a grade. */
export const RANK_NAMES: Record<AdmiralRank, string> = { admiral: 'Admiral', rearAdmiral: 'Rear Admiral', viceAdmiral: 'Vice Admiral' }

/** His grade and name, as a message gives them. */
export function titleOf(world: World, admiral: AdmiralState): string {
  return `${RANK_NAMES[admiral.rank]} ${world.data.admirals[admiral.id]?.name ?? admiral.id}`
}

/** Whether `a` is senior to `b`: the higher grade, or the same grade taken first. */
export function compareSeniority(a: AdmiralState, b: AdmiralState): number {
  return ADMIRAL_RANKS.indexOf(b.rank) - ADMIRAL_RANKS.indexOf(a.rank) || a.rankSince - b.rankSince || a.id.localeCompare(b.id)
}

/** The flag officers whose flags fly in a task force, the senior first; one whose flag flies there over a fleet last, since the force's own flag officer commands it. */
export function flagsIn(state: SimState, taskForce: TaskForce): AdmiralState[] {
  if (state.admirals.length === 0) return []
  return state.admirals.filter(admiral => admiral.flagship !== undefined && admiral.killed === undefined && taskForce.shipIds.includes(admiral.flagship)).sort((a, b) => Number(fliesFleetFlag(state, a.id)) - Number(fliesFleetFlag(state, b.id)) || compareSeniority(a, b))
}

/** The admiral commanding a task force: the senior of those whose flags fly in it, if any. */
export function commanderOf(state: SimState, taskForce: TaskForce): AdmiralState | undefined {
  return flagsIn(state, taskForce)[0]
}

/** The task force an admiral's flag flies in, if it is at sea. */
export function forceOf(state: SimState, admiral: AdmiralState): TaskForce | undefined {
  if (admiral.flagship === undefined) return undefined
  const ship = shipsById(state).get(admiral.flagship)
  return ship?.taskForceId === undefined ? undefined : state.taskForces.find(taskForce => taskForce.id === ship.taskForceId)
}

/** What an admiral's traits and directive make of the standard doctrine (`doc/admirals.md`, "Doctrine"). */
export function doctrineFor(admiral: Pick<Admiral, 'aviator' | 'traits'>, state: Pick<AdmiralState, 'directive' | 'strain'>): Doctrine {
  const { aggression, prudence } = admiral.traits
  const { directive, strain } = state
  const boldness = AGGRESSION_STEP ** (aggression - 3)
  const aviator = admiral.aviator
  const night = directive.nightAction !== 'accept' ? directive.nightAction : aggression >= 4 ? 'seek' : aggression <= 2 ? 'avoid' : 'accept'
  const damageLimit = DAMAGE_LIMIT[directive.damageAccepted]
  return {
    retireRatio: (BREAK_OFF_RATIO[directive.breakOff] * POSTURE_RETIRE[directive.posture] * (1 + strain)) / boldness,
    night,
    seekOdds: (STANDARD_DOCTRINE.seekOdds * POSTURE_SEEK[directive.posture] * (1 + strain) * (aviator ? AVIATOR_SEEK : 1)) / boldness,
    homeMargin: Math.max(1.05, STANDARD_DOCTRINE.homeMargin + 0.1 * (prudence - 3) + RISK_MARGIN[directive.risk]),
    fewestStrikers: Math.max(3, STANDARD_DOCTRINE.fewestStrikers + 3 * (prudence - 3) + RISK_STRIKERS[directive.risk] + (aviator ? AVIATOR_STRIKERS : 0)),
    reachShare: aviator ? AVIATOR_REACH_SHARE : STANDARD_DOCTRINE.reachShare,
    objectives: directive.objectives,
    ...(damageLimit !== undefined && { damageLimit }),
  }
}

/** An admiral's directive with his fleet's orders over it: his posture, risk and objectives are the fleet's while they stand, his standing orders his own. */
export function directiveUnder(orders: FleetOrders | undefined, directive: Directive): Directive {
  return orders ? { ...directive, posture: orders.posture, risk: orders.risk, objectives: orders.objectives } : directive
}

/** A man of the middle in every trait, whose doctrine is the staff's standard one: it carries out a fleet's orders in a force with no flag officer. */
const MIDDLING = { aviator: false, traits: { aggression: 3, nerve: 3, prudence: 3 } }

/**
 * The doctrine a task force fights and sails by: its commander's, or the staff's standard one with none, under the
 * orders of its fleet's commander where it is in a fleet that has one.
 */
export function doctrineOf(state: SimState, world: World, taskForce: TaskForce): Doctrine {
  const commander = commanderOf(state, taskForce)
  const record = commander && world.data.admirals[commander.id]
  const orders = fleetOrdersFor(state, taskForce)
  if (commander && record) return doctrineFor(record, { directive: directiveUnder(orders, commander.directive), strain: commander.strain })
  return orders ? doctrineFor(MIDDLING, { directive: directiveUnder(orders, DEFAULT_DIRECTIVE), strain: 0 }) : STANDARD_DOCTRINE
}

/**
 * How much nearer a target of an objective counts in choosing what to fire on or strike: 1 for a ship of none of
 * them. Gunfire (`chooseTarget`) and air strikes (`air/staff.ts`, `air/attack.ts`) weigh by this one rule.
 */
export function objectiveWeight(objectives: readonly Objective[], type: ShipType | undefined): number {
  if (type === undefined) return 1
  const index = objectives.findIndex(objective => OBJECTIVE_TYPES[objective].has(type))
  return index < 0 ? 1 : (OBJECTIVE_WEIGHTS[index] ?? 1)
}

/** The same for a force reported with ships of several types: it counts as near as the best of them makes it. */
export function reportedObjectiveWeight(objectives: readonly Objective[], types: Iterable<ShipType>): number {
  let weight = 1
  if (objectives.length === 0) return weight
  for (const type of types) weight = Math.min(weight, objectiveWeight(objectives, type))
  return weight
}

/** The objectives of the admiral commanding the force a ship is in: none for one in port or in a force with no flag officer. */
export function objectivesOfShip(state: SimState, world: World, shipId: string): readonly Objective[] {
  if (state.admirals.length === 0) return []
  const taskForceId = shipsById(state).get(shipId)?.taskForceId
  const taskForce = taskForceId === undefined ? undefined : state.taskForces.find(candidate => candidate.id === taskForceId)
  return taskForce ? doctrineOf(state, world, taskForce).objectives : []
}

/** How strongly a man of his nerve feels strain: more for the weaker. */
function nerveFactor(world: World, admiral: AdmiralState): number {
  return AGGRESSION_STEP ** (3 - (world.data.admirals[admiral.id]?.traits.nerve ?? 3))
}

function addStrain(state: SimState, world: World, admiral: AdmiralState, amount: number): void {
  const before = admiral.strain
  admiral.strain = Math.min(1, Math.max(0, admiral.strain + amount))
  if (before < WARN_AT && admiral.strain >= WARN_AT && admiral.side === state.human) {
    tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} is showing the strain of command; he should be rested.` })
  }
}

/** The grade he held at a time, as history had it, and since when. */
function historicalRank(record: Admiral, time: SimTime): { rank: AdmiralRank; since: SimTime } | undefined {
  let held: { rank: AdmiralRank; since: SimTime } | undefined
  for (const entry of record.ranks) if (timeOfDate(entry.from) <= time) held = { rank: entry.rank, since: timeOfDate(entry.from) }
  return held
}

/** Whether a dated stretch, from a day and until another or for good, covers a time. */
function covers(from: string, until: string | undefined, time: SimTime): boolean {
  return timeOfDate(from) <= time && (until === undefined || time < timeOfDate(until))
}

/** The command history had him hold ashore at a time, if any: while he holds it he commands nothing at sea (`doc/admirals.md`, "Commands ashore"). */
export function shoreCommand(record: Admiral | undefined, time: SimTime): (Admiral['commands'][number] & { ashore: string }) | undefined {
  return record?.commands.find((command): command is Admiral['commands'][number] & { ashore: string } => command.ashore !== undefined && covers(command.from, command.until, time))
}

/** History's departure from the fleet that covers a time, if any (`doc/admirals.md`, "Leaving the fleet"). */
function leavingAt(record: Admiral, time: SimTime): NonNullable<Admiral['leaves']>[number] | undefined {
  return record.leaves?.find(leaving => covers(leaving.date, leaving.returns, time))
}

/** Whether he is in the war at a time: a flag officer by then, come to the theatre, not gone from it for good, and not yet dead. */
function inWar(record: Admiral, time: SimTime): boolean {
  if (record.died && timeOfDate(record.died.date) <= time) return false
  if (record.leaves?.some(leaving => leaving.returns === undefined && timeOfDate(leaving.date) <= time)) return false
  if (record.joins && timeOfDate(record.joins.date) > time) return false
  return historicalRank(record, time) !== undefined
}

function newAdmiral(id: string, record: Admiral, time: SimTime): AdmiralState {
  const held = historicalRank(record, time) as { rank: AdmiralRank; since: SimTime }
  return { id, side: sideOf(record.navy), rank: held.rank, rankSince: held.since, ashoreSince: time, strain: 0, directive: { ...DEFAULT_DIRECTIVE, objectives: [] }, record: { daysAtSea: 0, actions: [], shipsLost: [] } }
}

/** The admirals of a war at its opening: each in the war by then, with his flag where history had it that day, or away as history had him. */
export function openAdmirals(state: SimState, world: World): void {
  const ships = shipsById(state)
  for (const [id, record] of Object.entries(world.data.admirals).sort(([a], [b]) => a.localeCompare(b))) {
    if (!inWar(record, state.time)) continue
    const admiral = newAdmiral(id, record, state.time)
    const away = record.away?.find(each => covers(each.from, each.until, state.time))
    const gone = leavingAt(record, state.time)
    if (away) admiral.leave = { until: timeOfDate(away.until), why: away.why }
    else if (gone) admiral.leave = { ...(gone.returns !== undefined && { until: timeOfDate(gone.returns) }), why: gone.why }
    const command = record.commands.find(each => covers(each.from, each.until, state.time))
    const flagship = command?.flagship === undefined ? undefined : ships.get(command.flagship)
    const shore = !admiral.leave && command?.ashore !== undefined ? shoreBaseFor(state, world, admiral.side, command.ashore) : undefined
    if (shore) admiral.ashore = { base: shore, flag: true }
    if (!admiral.leave && flagship && !flagship.sunk && !flagship.elsewhere && !state.admirals.some(other => other.flagship === flagship.id)) admiral.flagship = flagship.id
    state.admirals.push(admiral)
  }
}

/** A ship's displacement as an admiral chooses his flagship by: the biggest ship in the force. */
export function tonsOf(world: World, shipId: string): number {
  return classOf(world.data, shipId)?.displacement.standardTons ?? 0
}

/** The heaviest warship of a force that flies no flag, but for the ones given: never a merchant ship or a submarine, so an admiral whose force has only those left is put ashore. */
export function flagshipFor(state: SimState, world: World, taskForce: TaskForce, except: readonly string[] = []): string | undefined {
  const flown = new Set(state.admirals.flatMap(admiral => (admiral.killed ? [] : [...(admiral.flagship === undefined ? [] : [admiral.flagship]), ...(admiral.travel && 'flagship' in admiral.travel ? [admiral.travel.flagship] : [])])))
  const ships = shipsById(state)
  let best: string | undefined
  let bestScore = -1
  for (const id of taskForce.shipIds) {
    if (flown.has(id) || except.includes(id) || ships.get(id)?.sunk) continue
    const type = classOf(world.data, id)?.type
    if (type === undefined || type === 'submarine' || !WARSHIPS.has(type)) continue
    const score = tonsOf(world, id)
    if (score > bestScore) {
      best = id
      bestScore = score
    }
  }
  return best
}

export function inAction(state: SimState, taskForce: TaskForce | undefined): boolean {
  return taskForce !== undefined && state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id))
}

/** Whether the staff runs a side's operations, and so its admirals (as `ai/theatre.ts` has it). */
function staffRuns(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.operations
}

/** The navy a force belongs to: its heaviest ship's. */
export function navyOf(world: World, taskForce: TaskForce): Navy | undefined {
  let best: string | undefined
  for (const id of taskForce.shipIds) if (best === undefined || tonsOf(world, id) > tonsOf(world, best)) best = id
  return best === undefined ? undefined : shipRecord(world.data, best)?.navy
}

/** Whether an admiral could be given a command now, and if not why. */
export function cannotCommand(state: SimState, world: World, admiral: AdmiralState): string | undefined {
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.leave) return admiral.leave.until === undefined ? 'He has left the fleet.' : 'He is on leave.'
  const shore = shoreCommand(world.data.admirals[admiral.id], state.time)
  if (shore) return `He holds a command ashore: ${shore.command}.`
  if (admiral.relieved !== undefined && state.time - admiral.relieved < RELIEVED_SECONDS) return 'He was relieved of his last command less than 60 days ago.'
  const fleet = fleetHeldBy(state, admiral.id)
  if (fleet) return fleet.incoming === admiral.id ? `He is to take over ${fleet.name}.` : `He commands ${fleet.name}.`
  if (admiral.travel) return 'He is on his way to his new post.'
  return undefined
}

/** How long an admiral takes to go so far to a new post: by boat or by air, whichever is the quicker. */
export function travelSeconds(nmi: number): number {
  const byBoat = BOAT_HOURS + nmi / BOAT_KNOTS
  const byAir = AIR_HOURS + (24 * nmi) / AIR_NMI_A_DAY
  return Math.round(Math.min(byBoat, byAir) * 3600)
}

/** The nearest base of a side to a place where an admiral can be ashore: a harbour or fleet base, not under attack. */
export function nearestHarbour(state: SimState, world: World, side: Side, at: Position): string | undefined {
  let best: { id: string; nmi: number } | undefined
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (base.side !== side || foughtFor(base) || !record || portNow(world.data, base, state.time) === 'anchorage') continue
    const nmi = distanceNmi(at, record.position)
    if (!best || nmi < best.nmi) best = { id: base.id, nmi }
  }
  return best?.id
}

/** Whether a base is one an admiral of a side can fly his flag ashore at: its own harbour or fleet base, with no enemy ashore. */
export function harbourOf(state: SimState, world: World, side: Side, baseId: string): boolean {
  const base = state.bases.find(candidate => candidate.id === baseId)
  return base !== undefined && base.side === side && !foughtFor(base) && portNow(world.data, base, state.time) !== 'anchorage'
}

/** Whether a side holds a base with no enemy ashore. */
function heldBy(state: SimState, side: Side, baseId: string): boolean {
  const base = state.bases.find(candidate => candidate.id === baseId)
  return base !== undefined && base.side === side && !foughtFor(base)
}

/** Where a command history had held ashore flies its flag: its own base while his side holds it, of any kind, else the nearest harbour of his side's to it. */
function shoreBaseFor(state: SimState, world: World, side: Side, baseId: string): string | undefined {
  if (heldBy(state, side, baseId)) return baseId
  const at = world.data.bases[baseId]?.position
  return at && nearestHarbour(state, world, side, at)
}

/** The base an admiral ashore is at: his own, while his side holds it, else his navy's home port or the nearest of his side's to it. */
export function ashoreBase(state: SimState, world: World, admiral: AdmiralState): string | undefined {
  if (admiral.ashore && heldBy(state, admiral.side, admiral.ashore.base)) return admiral.ashore.base
  const navy = world.data.admirals[admiral.id]?.navy
  const home = navy && HOME_PORTS[navy]
  if (home && harbourOf(state, world, admiral.side, home)) return home
  const at = (admiral.ashore && world.data.bases[admiral.ashore.base]?.position) ?? (home ? world.data.bases[home]?.position : undefined)
  return at && nearestHarbour(state, world, admiral.side, at)
}

/** Where a ship is: with her task force, or in port. */
function shipAt(state: SimState, world: World, shipId: string): Position | undefined {
  const ship = shipsById(state).get(shipId)
  if (!ship || ship.sunk) return undefined
  if (ship.taskForceId !== undefined) return state.taskForces.find(taskForce => taskForce.id === ship.taskForceId)?.position
  return ship.base === undefined ? undefined : world.data.bases[ship.base]?.position
}

/** Where an admiral is now: with his flagship, or at the base he is ashore at. Undefined while he travels. */
export function whereIs(state: SimState, world: World, admiral: AdmiralState): Position | undefined {
  if (admiral.travel) return undefined
  if (admiral.flagship !== undefined) return shipAt(state, world, admiral.flagship)
  const base = ashoreBase(state, world, admiral)
  return base === undefined ? undefined : world.data.bases[base]?.position
}

/** He hauls down his flag at sea and is put ashore at the nearest port of his side to where it flew. */
export function comeAshore(state: SimState, world: World, admiral: AdmiralState): void {
  const at = admiral.flagship === undefined ? undefined : shipAt(state, world, admiral.flagship)
  delete admiral.flagship
  const base = at && nearestHarbour(state, world, admiral.side, at)
  if (base) admiral.ashore = { base }
  else delete admiral.ashore
}

/** The admirals on their way to hoist their flags in a force's ships and command it: not one who will fly a fleet's flag there. */
export function travellingTo(state: SimState, taskForce: TaskForce): AdmiralState[] {
  return state.admirals.filter(admiral => admiral.travel && 'flagship' in admiral.travel && !admiral.killed && taskForce.shipIds.includes(admiral.travel.flagship) && !fliesFleetFlag(state, admiral.id))
}

/** Sends an admiral from where he is to a new post: he leaves his flagship, or the base he is ashore at, now, and gets there after his journey. Returns how long it takes. */
export function sendOff(state: SimState, world: World, admiral: AdmiralState, to: Position | undefined, travel: { flagship: string; taskForceId: number } | { base: string }): number {
  const from = whereIs(state, world, admiral)
  const seconds = travelSeconds(from && to ? distanceNmi(from, to) : 0)
  delete admiral.flagship
  delete admiral.ashore
  admiral.travel = { ...travel, arrives: state.time + seconds }
  return seconds
}

/** A journey's length in words, for a message. */
function journey(seconds: number): string {
  const hours = Math.max(1, Math.round(seconds / 3600))
  return hours < 48 ? `about ${hours} hour${hours === 1 ? '' : 's'}` : `about ${Math.round(hours / 24)} days`
}

/** Whether a man is a carrier admiral: an aviator, or one history gave a carrier for his flagship. */
export function carrierAdmiral(world: World, record: Admiral): boolean {
  return record.aviator || record.commands.some(command => command.flagship !== undefined && CARRIER_TYPES.has(classOf(world.data, command.flagship)?.type as ShipType))
}

/**
 * The staff's run that goes under a flag officer, as Tanaka led the Tokyo Express: one of warships alone, carrying
 * men to a base of its side's with the enemy ashore. A run with transports or merchant ships in it is routine.
 */
function runUnderFlag(state: SimState, world: World, taskForce: TaskForce): boolean {
  if (taskForce.mission?.kind !== 'reinforce') return false
  const base = taskForce.mission.base
  if (!state.bases.some(candidate => candidate.id === base && candidate.ashore)) return false
  return taskForce.shipIds.every(id => {
    const type = classOf(world.data, id)?.type
    return type !== undefined && WARSHIPS.has(type) && type !== 'submarine'
  })
}

/** Whether a force is big enough to be an admiral's command: a cruiser or heavier in it, or enough warships. */
export function flagCommand(world: World, taskForce: TaskForce): boolean {
  const types = taskForce.shipIds.map(id => classOf(world.data, id)?.type)
  if (types.some(type => type !== undefined && FLAG_SHIPS.has(type))) return true
  return types.filter(type => type !== undefined && type !== 'submarine' && WARSHIPS.has(type)).length >= FEWEST_WARSHIPS_FOR_A_FLAG
}

/**
 * How well an admiral fits a force, the better the lower, in order (`doc/admirals.md`, "The staff's admirals"): a
 * carrier admiral for a force with carriers and another for one without; the grade its carriers and battleships
 * want; the least strained; then the one longest ashore.
 */
function fitFor(world: World, taskForce: TaskForce, admiral: AdmiralState): number[] {
  const record = world.data.admirals[admiral.id]
  const types = taskForce.shipIds.map(id => classOf(world.data, id)?.type)
  const carriers = types.some(type => type !== undefined && CARRIER_TYPES.has(type))
  const capital = types.filter(type => type !== undefined && CAPITAL_SHIPS.has(type)).length
  // A big force wants a vice admiral or an admiral, as the fleets' were; a small one a rear admiral, a grade over him counting against a man.
  const grade = ADMIRAL_RANKS.indexOf(admiral.rank)
  const gradeOff = capital >= VICE_ADMIRAL_CAPITAL_SHIPS ? Math.max(0, ADMIRAL_RANKS.indexOf('viceAdmiral') - grade) : grade
  return [record && carrierAdmiral(world, record) === carriers ? 0 : 1, gradeOff, Math.round(admiral.strain * 20), admiral.ashoreSince]
}

/**
 * The staff gives a force it sends out on an operation a flag officer of its navy where it has none: the one who
 * fits it best (`fitFor`), free to go, within his dates, and not holding a command ashore. A routine run of men and
 * supplies has none, and nor does a force too small to be an admiral's command (`flagCommand`).
 */
export function staffAppoints(state: SimState, world: World, taskForce: TaskForce): void {
  if (!taskForce.mission || !(FLAG_MISSIONS.has(taskForce.mission.kind) || runUnderFlag(state, world, taskForce)) || !flagCommand(world, taskForce) || !staffRuns(state, taskForce.side) || commanderOf(state, taskForce) || travellingTo(state, taskForce).length > 0) return
  const navy = navyOf(world, taskForce)
  const ships = shipsById(state)
  const free = state.admirals.filter(admiral => {
    if (admiral.side !== taskForce.side || cannotCommand(state, world, admiral) !== undefined || admiral.strain >= STAFF_RESTS_AT || admiral.ashore?.flag) return false
    if (world.data.admirals[admiral.id]?.navy !== navy) return false
    // Not one whose flag is at sea; one whose flag flies in a ship in port can shift it.
    return admiral.flagship === undefined || ships.get(admiral.flagship)?.taskForceId === undefined
  })
  const fits = new Map(free.map(admiral => [admiral, fitFor(world, taskForce, admiral)]))
  const chosen = free.sort((a, b) => {
    const [fitA, fitB] = [fits.get(a) ?? [], fits.get(b) ?? []]
    for (let index = 0; index < fitA.length; index++) if ((fitA[index] ?? 0) !== (fitB[index] ?? 0)) return (fitA[index] ?? 0) - (fitB[index] ?? 0)
    return compareSeniority(a, b)
  })[0]
  const flagship = chosen && flagshipFor(state, world, taskForce)
  if (!chosen || !flagship) return
  // He goes out to her as any admiral given a command does, and the force sails meanwhile under the staff's doctrine.
  const seconds = sendOff(state, world, chosen, taskForce.position, { flagship, taskForceId: taskForce.id })
  delete chosen.relieved
  if (taskForce.side === state.human) tell(state, { side: taskForce.side, kind: 'admiral', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `The staff has given ${taskForce.name} to ${titleOf(world, chosen)}, who will hoist his flag in ${shipRecord(world.data, flagship)?.name ?? flagship} in ${journey(seconds)}.`, staff: true })
}

/**
 * He leaves the fleet on history's day, once his force is out of action: he hauls down his flag and is gone, until
 * he returns or for good (`doc/admirals.md`, "Leaving the fleet"). Returns whether he has gone.
 */
function leaveFleet(state: SimState, world: World, admiral: AdmiralState, record: Admiral): boolean {
  const gone = leavingAt(record, state.time)
  if (!gone || admiral.leave?.why === gone.why || inAction(state, forceOf(state, admiral))) return false
  const force = forceOf(state, admiral)
  delete admiral.flagship
  delete admiral.travel
  delete admiral.ashore
  admiral.leave = { ...(gone.returns !== undefined && { until: timeOfDate(gone.returns) }), why: gone.why }
  if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', ...(force && { taskForceId: force.id, taskForceName: force.name, position: { ...force.position } }), detail: `${titleOf(world, admiral)} has left the fleet${gone.returns === undefined ? '' : ` until ${formatTime(timeOfDate(gone.returns)).split(',')[0]}`}: ${gone.why}.` })
  return true
}

/**
 * While he holds a command ashore he flies his flag at its base, going there from his flagship once her force is
 * out of action; when it ends he can be given a command at sea again (`doc/admirals.md`, "Commands ashore").
 */
function keepShoreCommand(state: SimState, world: World, admiral: AdmiralState, record: Admiral): void {
  const shore = shoreCommand(record, state.time)
  if (!shore) {
    const ended = admiral.ashore?.flag && record.commands.some(command => command.ashore !== undefined && command.until !== undefined && state.time - timeOfDate(command.until) < SECONDS_PER_DAY && state.time >= timeOfDate(command.until))
    if (ended && admiral.ashore) admiral.ashore = { base: admiral.ashore.base }
    return
  }
  const base = shoreBaseFor(state, world, admiral.side, shore.ashore)
  if (base === undefined || (admiral.ashore?.flag && admiral.ashore.base === base) || (admiral.travel && 'base' in admiral.travel && admiral.travel.base === base)) return
  if (inAction(state, forceOf(state, admiral))) return
  const seconds = sendOff(state, world, admiral, world.data.bases[base]?.position, { base })
  if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} takes up his command ashore, ${shore.command}, and will hoist his flag at ${world.data.bases[base]?.name ?? base} in ${journey(seconds)}.` })
}

/** Once a day: admirals come into the war, take their grades as history gave them, come back from leave, leave the fleet or take up commands ashore as history had them, and feel the strain or shed it. */
export function dayOfAdmirals(state: SimState, world: World): void {
  const known = new Set(state.admirals.map(admiral => admiral.id))
  for (const [id, record] of Object.entries(world.data.admirals).sort(([a], [b]) => a.localeCompare(b))) {
    if (known.has(id) || !inWar(record, state.time)) continue
    const admiral = newAdmiral(id, record, state.time)
    state.admirals.push(admiral)
    if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} has joined the fleet. ${record.joins?.why ?? ''}`.trim() })
  }
  const ships = shipsById(state)
  for (const admiral of state.admirals) {
    if (admiral.killed) continue
    const record = world.data.admirals[admiral.id]
    const held = record && historicalRank(record, state.time)
    if (held && ADMIRAL_RANKS.indexOf(held.rank) > ADMIRAL_RANKS.indexOf(admiral.rank) && admiral.relieved === undefined) {
      admiral.rank = held.rank
      admiral.rankSince = state.time
      if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `${world.data.admirals[admiral.id]?.name ?? admiral.id} is promoted ${RANK_NAMES[held.rank].toLowerCase()}.` })
    }
    if (record && leaveFleet(state, world, admiral, record)) continue
    if (admiral.leave) {
      if (admiral.leave.until !== undefined && admiral.leave.until <= state.time) {
        delete admiral.leave
        // Back at his navy's home port.
        delete admiral.ashore
        if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} is back from leave and can be given a command.` })
      } else {
        addStrain(state, world, admiral, -EASE_ON_LEAVE)
        continue
      }
    }
    if (record) keepShoreCommand(state, world, admiral, record)
    const atSea = admiral.flagship !== undefined && ships.get(admiral.flagship)?.taskForceId !== undefined
    if (atSea) {
      admiral.ashoreSince = state.time
      admiral.record.daysAtSea++
      addStrain(state, world, admiral, STRAIN_AT_SEA * nerveFactor(world, admiral))
    } else {
      addStrain(state, world, admiral, -EASE_ASHORE)
      // The staff sends its own worn admirals home to rest, once they have got where they were going; never the
      // commander of a fleet of the player's, who is the player's to relieve.
      if (staffRuns(state, admiral.side) && admiral.strain >= STAFF_RESTS_AT && !admiral.travel && !(admiral.side === state.human && fleetHeldBy(state, admiral.id))) {
        delete admiral.flagship
        delete admiral.ashore
        admiral.leave = { until: state.time + REST_SECONDS, why: 'Sent home by the staff to rest' }
        if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `The staff has sent ${titleOf(world, admiral)} home to rest for 30 days.`, staff: true })
      }
    }
  }
}

/** The admirals whose flags fly in an engagement's forces, from the time it first had fire: each has the action on his record, once. */
export function actionGoesOn(state: SimState, world: World, engagement: Engagement, forces: readonly TaskForce[]): void {
  if (state.admirals.length === 0) return
  for (const taskForce of forces) {
    for (const admiral of flagsIn(state, taskForce)) {
      const record = admiral.record.actions.find(action => action.engagementId === engagement.id)
      if (record) {
        delete record.until
        continue
      }
      admiral.record.actions.push({ engagementId: engagement.id, from: state.time, position: { ...engagement.at }, taskForceName: taskForce.name, lost: [], sunk: [] })
      addStrain(state, world, admiral, STRAIN_OF_ACTION * nerveFactor(world, admiral))
    }
  }
}

/**
 * Ships of a force have been struck or closely missed from the air: it tells on the admirals with it as an action does, once
 * a day, and again where their own flagship was one of them (`doc/admirals.md`, "Strain").
 */
export function struckFromAir(state: SimState, world: World, taskForce: TaskForce, shipIds: ReadonlySet<string>): void {
  if (shipIds.size === 0 || state.admirals.length === 0) return
  const day = Math.floor(state.time / SECONDS_PER_DAY)
  for (const admiral of flagsIn(state, taskForce)) {
    const under = (admiral.underAir ??= {})
    for (const which of ['force', 'flagship'] as const) {
      if (under[which] === day || (which === 'flagship' && !shipIds.has(admiral.flagship ?? ''))) continue
      under[which] = day
      addStrain(state, world, admiral, STRAIN_OF_ACTION * nerveFactor(world, admiral))
    }
  }
}

/** An engagement's fire has ended: the action is closed on the records of those in it. */
export function actionEnds(state: SimState, engagement: Engagement): void {
  for (const admiral of state.admirals) {
    for (const action of admiral.record.actions) if (action.engagementId === engagement.id && action.until === undefined) action.until = state.time
  }
}

function strainOfLoss(type: ShipType | undefined): number {
  if (type === undefined) return STRAIN_OF_LOSS.merchant
  if (CAPITAL.has(type)) return STRAIN_OF_LOSS.capital
  if (CRUISERS.has(type)) return STRAIN_OF_LOSS.cruiser
  return WARSHIPS.has(type) ? STRAIN_OF_LOSS.warship : STRAIN_OF_LOSS.merchant
}

/**
 * A ship is going down, in the force given if she was in one: her commander bears the loss, the enemy admirals in
 * action with her have her on their records, and an admiral whose flag she flew goes down with her or shifts it.
 * Called before she leaves the force. `named`: her enemy knew which ship she was.
 */
export function shipLost(state: SimState, world: World, ship: ShipState, taskForce: TaskForce | undefined, named: boolean): void {
  if (state.admirals.length === 0) return
  const type = classOf(world.data, ship.id)?.type
  if (taskForce) {
    const flags = flagsIn(state, taskForce)
    const commander = flags[0]
    if (commander) {
      commander.record.shipsLost.push(ship.id)
      addStrain(state, world, commander, strainOfLoss(type) * nerveFactor(world, commander))
    }
    const engagements = state.engagements.filter(engagement => engagement.taskForceIds.includes(taskForce.id))
    for (const engagement of engagements) {
      for (const admiral of flags) admiral.record.actions.find(action => action.engagementId === engagement.id && action.until === undefined)?.lost.push(ship.id)
      for (const other of state.taskForces) {
        if (other.side === taskForce.side || !engagement.taskForceIds.includes(other.id)) continue
        for (const admiral of flagsIn(state, other)) admiral.record.actions.find(action => action.engagementId === engagement.id && action.until === undefined)?.sunk.push({ shipId: ship.id, named })
      }
    }
  }
  const name = shipRecord(world.data, ship.id)?.name ?? ship.id
  // Those on their way to her go to another ship of her force, or are put ashore.
  for (const admiral of state.admirals) {
    const travel = admiral.travel
    if (!travel || !('flagship' in travel) || travel.flagship !== ship.id || admiral.killed) continue
    const other = taskForce && flagshipFor(state, world, taskForce, [ship.id])
    if (other) travel.flagship = other
    else {
      delete admiral.travel
      const base = taskForce && nearestHarbour(state, world, admiral.side, taskForce.position)
      if (base) admiral.ashore = { base }
      if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} was on his way to ${name}, which has been lost; he is ashore.` })
    }
  }
  for (const admiral of state.admirals) {
    if (admiral.flagship !== ship.id || admiral.killed) continue
    delete admiral.flagship
    const at = taskForce ? { taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } } : {}
    if (nextRandom(state.random, state.seed, 'admirals') < KILLED_WITH_FLAGSHIP) {
      admiral.killed = { time: state.time, how: `Lost with ${name}` }
      tell(state, { side: admiral.side, kind: 'admiral', ...at, detail: `${titleOf(world, admiral)} was lost with his flagship ${name}.` })
      continue
    }
    const next = taskForce && flagshipFor(state, world, taskForce, [ship.id])
    if (next) {
      admiral.flagship = next
      tell(state, { side: admiral.side, kind: 'admiral', ...at, detail: `${titleOf(world, admiral)} survived the loss of ${name} and has shifted his flag to ${shipRecord(world.data, next)?.name ?? next}.` })
    } else {
      const base = taskForce && nearestHarbour(state, world, admiral.side, taskForce.position)
      if (base) admiral.ashore = { base }
      tell(state, { side: admiral.side, kind: 'admiral', ...at, detail: `${titleOf(world, admiral)} survived the loss of ${name} and is ashore.` })
    }
  }
}

export function findAdmiral(state: SimState, side: Side, id: string): AdmiralState | undefined {
  return state.admirals.find(admiral => admiral.id === id && admiral.side === side)
}

/**
 * The player gives an admiral command of a task force. Its commander comes ashore, as does any flag in it senior to
 * the new one, and the new one goes out to the old commander's flagship, or the heaviest ship with none, and hoists
 * his flag in her when he gets there; until then the force has no flag officer. One whose flag already flies in the
 * force takes command at once. Returns why not, if it can't be done.
 */
export function assignAdmiral(state: SimState, world: World, side: Side, admiralId: string, taskForceId: number): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  const cannot = cannotCommand(state, world, admiral)
  if (cannot) return cannot
  const taskForce = state.taskForces.find(candidate => candidate.id === taskForceId && candidate.side === side)
  if (!taskForce) return 'No such task force.'
  if (taskForce.shipIds.every(id => classOf(world.data, id)?.type === 'submarine')) return 'Submarines have no flag officer at sea.'
  // A fleet's flag flying in the force stays, and the new man commands the force under it.
  const flags = flagsIn(state, taskForce).filter(other => !fliesFleetFlag(state, other.id))
  const previous = flags[0]
  if (previous === admiral) return 'He already commands it.'
  if (inAction(state, taskForce)) return 'It is in action.'
  if (inAction(state, forceOf(state, admiral))) return 'His own force is in action.'
  const coming = travellingTo(state, taskForce)[0]
  if (coming) return `${titleOf(world, coming)} is on his way to take it over.`
  const own = admiral.flagship !== undefined && taskForce.shipIds.includes(admiral.flagship) ? admiral.flagship : undefined
  const flagship = own ?? previous?.flagship ?? flagshipFor(state, world, taskForce)
  if (flagship === undefined) return 'It has no warship that doesn\'t already fly a flag.'
  for (const other of flags) {
    if (other !== admiral && (other === previous || compareSeniority(other, admiral) < 0)) comeAshore(state, world, other)
  }
  delete admiral.relieved
  if (own) return undefined
  sendOff(state, world, admiral, taskForce.position, { flagship, taskForceId: taskForce.id })
  return undefined
}

/**
 * The player has an admiral fly his flag ashore at a harbour or fleet base of his side: he leaves his command, goes
 * there, and stays out of command at sea, the staff leaving him be, until he is given a flagship.
 */
export function flyFlagAshore(state: SimState, world: World, side: Side, admiralId: string, baseId: string): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.leave) return 'He is on leave.'
  if (admiral.travel) return 'He is on his way to his new post.'
  if (!harbourOf(state, world, side, baseId)) return 'Not a harbour of his side\'s with no enemy ashore.'
  if (admiral.flagship === undefined && admiral.ashore?.flag && admiral.ashore.base === baseId) return 'His flag flies there already.'
  if (inAction(state, forceOf(state, admiral))) return 'His force is in action.'
  sendOff(state, world, admiral, world.data.bases[baseId]?.position, { base: baseId })
  return undefined
}

/**
 * Once an hour: admirals reach their new posts. One sent to a ship hoists his flag in her wherever she is, once her
 * force is out of action; in another ship of her force if hers now flies a flag; ashore if there is none.
 */
export function hourOfAdmirals(state: SimState, world: World): void {
  for (const admiral of state.admirals) {
    const travel = admiral.travel
    if (!travel || travel.arrives > state.time || admiral.killed) continue
    const told = admiral.side === state.human
    if ('base' in travel) {
      delete admiral.travel
      const base = heldBy(state, admiral.side, travel.base) ? travel.base : nearestHarbour(state, world, admiral.side, world.data.bases[travel.base]?.position ?? { lat: 0, lon: 0 })
      if (base) admiral.ashore = { base, flag: true }
      if (told) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} has hoisted his flag ashore at ${world.data.bases[base ?? travel.base]?.name ?? base}.` })
      continue
    }
    const ship = shipsById(state).get(travel.flagship)
    const taskForce = ship?.taskForceId === undefined ? undefined : state.taskForces.find(candidate => candidate.id === ship.taskForceId)
    if (inAction(state, taskForce)) continue
    delete admiral.travel
    const flown = state.admirals.some(other => other !== admiral && !other.killed && other.flagship === travel.flagship)
    const flagship = ship && !ship.sunk && !ship.elsewhere ? (!flown ? ship.id : taskForce && flagshipFor(state, world, taskForce)) : undefined
    if (flagship === undefined) {
      if (told) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} could not reach ${shipRecord(world.data, travel.flagship)?.name ?? travel.flagship} and is ashore.` })
      continue
    }
    admiral.flagship = flagship
    const at = taskForce ? { taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } } : {}
    const commands = taskForce && commanderOf(state, taskForce) === admiral
    const overFleet = fliesFleetFlag(state, admiral.id) ? fleetHeldBy(state, admiral.id) : undefined
    const role = !taskForce ? ', in port' : overFleet ? `, over ${overFleet.name}` : commands ? `, in command of ${taskForce.name}` : `, second in ${taskForce.name}`
    if (told) tell(state, { side: admiral.side, kind: 'admiral', ...at, detail: `${titleOf(world, admiral)} has hoisted his flag in ${shipRecord(world.data, flagship)?.name ?? flagship}${role}.` })
  }
}

/** The player promotes an admiral one grade. */
export function promoteAdmiral(state: SimState, side: Side, admiralId: string): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.relieved !== undefined) return 'He has been relieved of his command.'
  const next = ADMIRAL_RANKS[ADMIRAL_RANKS.indexOf(admiral.rank) + 1]
  if (!next) return 'He holds the highest grade there is.'
  admiral.rank = next
  admiral.rankSince = state.time
  return undefined
}

/** The player relieves an admiral of his command: he hauls down his flag, and can't be given another for 60 days. */
export function relieveAdmiral(state: SimState, world: World, side: Side, admiralId: string): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.relieved !== undefined) return 'He has already been relieved.'
  if (inAction(state, forceOf(state, admiral))) return 'His force is in action.'
  if (admiral.travel) {
    // Stopped on his way, he is put ashore at the port nearest where he was going.
    const to = 'base' in admiral.travel ? world.data.bases[admiral.travel.base]?.position : shipAt(state, world, admiral.travel.flagship)
    delete admiral.travel
    const base = to && nearestHarbour(state, world, admiral.side, to)
    if (base) admiral.ashore = { base }
  } else if (admiral.flagship !== undefined) comeAshore(state, world, admiral)
  else if (admiral.ashore?.flag) admiral.ashore = { base: admiral.ashore.base }
  admiral.relieved = state.time
  return undefined
}

/** The player sends an admiral home on leave for 30 days, to shed his strain. */
export function restAdmiral(state: SimState, side: Side, admiralId: string): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.leave) return 'He is already on leave.'
  if (inAction(state, forceOf(state, admiral))) return 'His force is in action.'
  delete admiral.flagship
  delete admiral.travel
  delete admiral.ashore
  admiral.leave = { until: state.time + REST_SECONDS, why: 'Rest' }
  return undefined
}

/** The player changes an admiral's directive: each field given is set. */
export function setDirective(state: SimState, side: Side, admiralId: string, change: Partial<Directive>): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (change.posture !== undefined && !POSTURES.includes(change.posture)) return 'No such posture.'
  if (change.risk !== undefined && !RISKS.includes(change.risk)) return 'No such risk.'
  if (change.nightAction !== undefined && !NIGHT_ACTIONS.includes(change.nightAction)) return 'No such order for night action.'
  if (change.breakOff !== undefined && !BREAK_OFFS.includes(change.breakOff)) return 'No such order for breaking off.'
  if (change.damageAccepted !== undefined && !DAMAGE_ACCEPTED.includes(change.damageAccepted)) return 'No such order for damage.'
  if (change.objectives !== undefined && (!Array.isArray(change.objectives) || new Set(change.objectives).size !== change.objectives.length || change.objectives.some(objective => !OBJECTIVES.includes(objective)))) return 'Each objective once, from carriers, transports and warships.'
  admiral.directive = {
    posture: change.posture ?? admiral.directive.posture,
    risk: change.risk ?? admiral.directive.risk,
    objectives: change.objectives ? [...change.objectives] : admiral.directive.objectives,
    nightAction: change.nightAction ?? admiral.directive.nightAction,
    breakOff: change.breakOff ?? admiral.directive.breakOff,
    damageAccepted: change.damageAccepted ?? admiral.directive.damageAccepted,
  }
  return undefined
}
