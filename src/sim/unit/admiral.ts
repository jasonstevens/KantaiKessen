import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { sideOf, timeOfDate } from '../data/check.ts'
import { ADMIRAL_RANKS, type Admiral, type AdmiralRank, type Navy, type ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { tell } from '../detect/messages.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { Engagement, ShipState, SimState, World } from '../state.ts'
import type { Position } from '../world/geometry.ts'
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

/** An admiral in a war: his grade, where his flag flies, and what the war has done to him. */
export interface AdmiralState {
  /** His file's name in `src/data/admirals/`. */
  id: string
  side: Side
  rank: AdmiralRank
  /** When he took his grade: the senior of two of a grade is the one who took it first. */
  rankSince: SimTime
  /** The ship his flag flies in, in a task force or in port. Unset, he is ashore. */
  flagship?: string
  /** On leave until then, or for good with no end. */
  leave?: { until?: SimTime; why: string }
  /** When he was relieved of his command, until he is given another. */
  relieved?: SimTime
  killed?: { time: SimTime; how: string }
  /** 0 to 1: what the war at sea has taken out of him. A strained admiral is more cautious. */
  strain: number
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
  objectives: [],
}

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
const STAFF_RESTS_AT = 0.6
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
/** The staff gives a flag officer to a force it sends out on these. */
const FLAG_MISSIONS: ReadonlySet<string> = new Set(['cover', 'hunt', 'intercept', 'invade', 'raid'])

/** The words for a grade. */
export const RANK_NAMES: Record<AdmiralRank, string> = { admiral: 'Admiral', rearAdmiral: 'Rear Admiral', viceAdmiral: 'Vice Admiral' }

/** His grade and name, as a message gives them. */
export function titleOf(world: World, admiral: AdmiralState): string {
  return `${RANK_NAMES[admiral.rank]} ${world.data.admirals[admiral.id]?.name ?? admiral.id}`
}

/** Whether `a` is senior to `b`: the higher grade, or the same grade taken first. */
function compareSeniority(a: AdmiralState, b: AdmiralState): number {
  return ADMIRAL_RANKS.indexOf(b.rank) - ADMIRAL_RANKS.indexOf(a.rank) || a.rankSince - b.rankSince || a.id.localeCompare(b.id)
}

/** The flag officers whose flags fly in a task force, the senior first. */
export function flagsIn(state: SimState, taskForce: TaskForce): AdmiralState[] {
  if (state.admirals.length === 0) return []
  return state.admirals.filter(admiral => admiral.flagship !== undefined && admiral.killed === undefined && taskForce.shipIds.includes(admiral.flagship)).sort(compareSeniority)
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
export function doctrineFor(admiral: Admiral, state: Pick<AdmiralState, 'directive' | 'strain'>): Doctrine {
  const { aggression, prudence } = admiral.traits
  const { directive, strain } = state
  const boldness = AGGRESSION_STEP ** (aggression - 3)
  const night = directive.nightAction !== 'accept' ? directive.nightAction : aggression >= 4 ? 'seek' : aggression <= 2 ? 'avoid' : 'accept'
  const damageLimit = DAMAGE_LIMIT[directive.damageAccepted]
  return {
    retireRatio: (BREAK_OFF_RATIO[directive.breakOff] * POSTURE_RETIRE[directive.posture] * (1 + strain)) / boldness,
    night,
    seekOdds: (STANDARD_DOCTRINE.seekOdds * POSTURE_SEEK[directive.posture] * (1 + strain)) / boldness,
    homeMargin: Math.max(1.05, STANDARD_DOCTRINE.homeMargin + 0.1 * (prudence - 3) + RISK_MARGIN[directive.risk]),
    fewestStrikers: Math.max(3, STANDARD_DOCTRINE.fewestStrikers + 3 * (prudence - 3) + RISK_STRIKERS[directive.risk]),
    objectives: directive.objectives,
    ...(damageLimit !== undefined && { damageLimit }),
  }
}

/** The doctrine a task force fights and sails by: its commander's, or the staff's standard one with none. */
export function doctrineOf(state: SimState, world: World, taskForce: TaskForce): Doctrine {
  const commander = commanderOf(state, taskForce)
  const record = commander && world.data.admirals[commander.id]
  return commander && record ? doctrineFor(record, commander) : STANDARD_DOCTRINE
}

/** How much nearer a target of an objective counts in choosing what to fire on: 1 for a ship of none of them. */
export function objectiveWeight(objectives: readonly Objective[], type: ShipType | undefined): number {
  if (type === undefined) return 1
  const index = objectives.findIndex(objective => OBJECTIVE_TYPES[objective].has(type))
  return index < 0 ? 1 : (OBJECTIVE_WEIGHTS[index] ?? 1)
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

/** Whether he is in the war at a time: a flag officer by then, come to the theatre, and not yet dead. */
function inWar(record: Admiral, time: SimTime): boolean {
  if (record.died && timeOfDate(record.died.date) <= time) return false
  if (record.joins && timeOfDate(record.joins.date) > time) return false
  return historicalRank(record, time) !== undefined
}

function newAdmiral(id: string, record: Admiral, time: SimTime): AdmiralState {
  const held = historicalRank(record, time) as { rank: AdmiralRank; since: SimTime }
  return { id, side: sideOf(record.navy), rank: held.rank, rankSince: held.since, strain: 0, directive: { ...DEFAULT_DIRECTIVE, objectives: [] }, record: { daysAtSea: 0, actions: [], shipsLost: [] } }
}

/** The admirals of a war at its opening: each in the war by then, with his flag where history had it that day, or away as history had him. */
export function openAdmirals(state: SimState, world: World): void {
  const ships = shipsById(state)
  for (const [id, record] of Object.entries(world.data.admirals).sort(([a], [b]) => a.localeCompare(b))) {
    if (!inWar(record, state.time)) continue
    const admiral = newAdmiral(id, record, state.time)
    const away = record.away?.find(each => timeOfDate(each.from) <= state.time && (each.until === undefined || state.time < timeOfDate(each.until)))
    if (away) admiral.leave = { ...(away.until !== undefined && { until: timeOfDate(away.until) }), why: away.why }
    const command = record.commands.find(each => timeOfDate(each.from) <= state.time && (each.until === undefined || state.time < timeOfDate(each.until)))
    const flagship = command?.flagship === undefined ? undefined : ships.get(command.flagship)
    if (!away && flagship && !flagship.sunk && !flagship.elsewhere && !state.admirals.some(other => other.flagship === flagship.id)) admiral.flagship = flagship.id
    state.admirals.push(admiral)
  }
}

/** A ship's displacement as an admiral chooses his flagship by: the biggest ship in the force. */
function tonsOf(world: World, shipId: string): number {
  return classOf(world.data, shipId)?.displacement.standardTons ?? 0
}

/** The heaviest ship of a force that flies no flag, but for the ones given; a merchant ship only where there is no warship. */
function flagshipFor(state: SimState, world: World, taskForce: TaskForce, except: readonly string[] = []): string | undefined {
  const flown = new Set(state.admirals.flatMap(admiral => (admiral.flagship === undefined || admiral.killed ? [] : [admiral.flagship])))
  const ships = shipsById(state)
  let best: string | undefined
  let bestScore = -1
  for (const id of taskForce.shipIds) {
    if (flown.has(id) || except.includes(id) || ships.get(id)?.sunk) continue
    const type = classOf(world.data, id)?.type
    if (type === 'submarine') continue
    const score = tonsOf(world, id) + (type !== undefined && WARSHIPS.has(type) ? 1e6 : 0)
    if (score > bestScore) {
      best = id
      bestScore = score
    }
  }
  return best
}

function inAction(state: SimState, taskForce: TaskForce | undefined): boolean {
  return taskForce !== undefined && state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id))
}

/** Whether the staff runs a side's operations, and so its admirals (as `ai/theatre.ts` has it). */
function staffRuns(state: SimState, side: Side): boolean {
  return state.human !== side || state.staff.operations
}

/** The navy a force belongs to: its heaviest ship's. */
function navyOf(world: World, taskForce: TaskForce): Navy | undefined {
  let best: string | undefined
  for (const id of taskForce.shipIds) if (best === undefined || tonsOf(world, id) > tonsOf(world, best)) best = id
  return best === undefined ? undefined : shipRecord(world.data, best)?.navy
}

/** Whether an admiral could be given a command now, and if not why. */
export function cannotCommand(state: SimState, admiral: AdmiralState): string | undefined {
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.leave) return 'He is on leave.'
  if (admiral.relieved !== undefined && state.time - admiral.relieved < RELIEVED_SECONDS) return 'He was relieved of his last command less than 60 days ago.'
  return undefined
}

/**
 * The staff gives a force it sends out on an operation a flag officer of its navy where it has none: the least
 * strained of those ashore, then the senior.
 */
export function staffAppoints(state: SimState, world: World, taskForce: TaskForce): void {
  if (!taskForce.mission || !FLAG_MISSIONS.has(taskForce.mission.kind) || !staffRuns(state, taskForce.side) || commanderOf(state, taskForce)) return
  const navy = navyOf(world, taskForce)
  const ships = shipsById(state)
  const free = state.admirals.filter(admiral => {
    if (admiral.side !== taskForce.side || cannotCommand(state, admiral) !== undefined || admiral.strain >= STAFF_RESTS_AT) return false
    if (world.data.admirals[admiral.id]?.navy !== navy) return false
    // Not one whose flag is at sea; one whose flag flies in a ship in port can shift it.
    return admiral.flagship === undefined || ships.get(admiral.flagship)?.taskForceId === undefined
  })
  const chosen = free.sort((a, b) => Math.round(a.strain * 20) - Math.round(b.strain * 20) || compareSeniority(a, b))[0]
  const flagship = chosen && flagshipFor(state, world, taskForce)
  if (!chosen || !flagship) return
  chosen.flagship = flagship
  delete chosen.relieved
  if (taskForce.side === state.human) tell(state, { side: taskForce.side, kind: 'admiral', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position }, detail: `The staff has given ${taskForce.name} to ${titleOf(world, chosen)}, his flag in ${shipRecord(world.data, flagship)?.name ?? flagship}.`, staff: true })
}

/** Once a day: admirals come into the war, take their grades as history gave them, come back from leave, and feel the strain or shed it. */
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
    if (admiral.leave) {
      if (admiral.leave.until !== undefined && admiral.leave.until <= state.time) {
        delete admiral.leave
        if (admiral.side === state.human) tell(state, { side: admiral.side, kind: 'admiral', detail: `${titleOf(world, admiral)} is back from leave and can be given a command.` })
      } else {
        addStrain(state, world, admiral, -EASE_ON_LEAVE)
        continue
      }
    }
    const atSea = admiral.flagship !== undefined && ships.get(admiral.flagship)?.taskForceId !== undefined
    if (atSea) {
      admiral.record.daysAtSea++
      addStrain(state, world, admiral, STRAIN_AT_SEA * nerveFactor(world, admiral))
    } else {
      addStrain(state, world, admiral, -EASE_ASHORE)
      // The staff sends its own worn admirals home to rest.
      if (staffRuns(state, admiral.side) && admiral.strain >= STAFF_RESTS_AT) {
        delete admiral.flagship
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
    } else tell(state, { side: admiral.side, kind: 'admiral', ...at, detail: `${titleOf(world, admiral)} survived the loss of ${name} and is ashore.` })
  }
}

function findAdmiral(state: SimState, side: Side, id: string): AdmiralState | undefined {
  return state.admirals.find(admiral => admiral.id === id && admiral.side === side)
}

/**
 * The player gives an admiral command of a task force. Its commander comes ashore, as does any flag in it senior to
 * the new one, and the new one's flag goes in the old commander's flagship, or the heaviest ship with none. Returns
 * why not, if it can't be done.
 */
export function assignAdmiral(state: SimState, world: World, side: Side, admiralId: string, taskForceId: number): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  const cannot = cannotCommand(state, admiral)
  if (cannot) return cannot
  const taskForce = state.taskForces.find(candidate => candidate.id === taskForceId && candidate.side === side)
  if (!taskForce) return 'No such task force.'
  if (taskForce.shipIds.every(id => classOf(world.data, id)?.type === 'submarine')) return 'Submarines have no flag officer at sea.'
  const previous = commanderOf(state, taskForce)
  if (previous === admiral) return 'He already commands it.'
  if (inAction(state, taskForce)) return 'It is in action.'
  if (inAction(state, forceOf(state, admiral))) return 'His own force is in action.'
  const own = admiral.flagship !== undefined && taskForce.shipIds.includes(admiral.flagship) ? admiral.flagship : undefined
  const flagship = own ?? previous?.flagship ?? flagshipFor(state, world, taskForce)
  if (flagship === undefined) return 'Every ship of it already flies a flag.'
  for (const other of flagsIn(state, taskForce)) {
    if (other !== admiral && (other === previous || compareSeniority(other, admiral) < 0)) delete other.flagship
  }
  admiral.flagship = flagship
  delete admiral.relieved
  return undefined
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
export function relieveAdmiral(state: SimState, side: Side, admiralId: string): string | undefined {
  const admiral = findAdmiral(state, side, admiralId)
  if (!admiral) return 'No such admiral.'
  if (admiral.killed) return 'He was killed in action.'
  if (admiral.relieved !== undefined) return 'He has already been relieved.'
  if (inAction(state, forceOf(state, admiral))) return 'His force is in action.'
  delete admiral.flagship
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
