import type { SimTime } from './core/clock.ts'
import { isUnnamed } from './data/ships.ts'
import { type AfterAction, type EnemyAttacked, type EnemyMadeOut, type RaidReport, type StrikeReport, alight, hitsOn, oneEach } from './detect/afterAction.ts'
import type { Message } from './detect/messages.ts'
import { shipsById } from './logistics/fuel.ts'
import type { SimState } from './state.ts'
import type { Side } from './unit/taskForce.ts'
import type { Position } from './world/geometry.ts'

/**
 * The war diary: what each side was told that is worth having a year after, kept for the whole war and saved with it.
 * The log (`detect/messages.ts`) keeps a few hundred lines and is read by the staffs; this is written as a message is
 * told, is never cut, and nothing in the war reads it: only the view does.
 */

/** One per line, in name order. */
export const DIARY_KINDS = [
  'action',
  'airAttack',
  'baseLost',
  'baseTaken',
  'landing',
  'merchantsLost',
  'shipCrippled',
  'shipLost',
  'strike',
] as const
export type DiaryKind = (typeof DIARY_KINDS)[number]

export interface DiaryEntry {
  id: number
  time: SimTime
  side: Side
  kind: DiaryKind
  position?: Position
  baseId?: string
  shipId?: string
  contactId?: number
  taskForceId?: number
  taskForceName?: string
  /** What the side was told of it, in the words it was told in. */
  detail?: string
  /** Of the enemy's landing on a base of the side's, not its own. */
  enemys?: true
  /** Merchant ships without names lost in the day. */
  count?: number
  /** Of an action, the strikes of a day on one enemy force or harbour, or the raids of a day on one force of the side's or its ships in one harbour. */
  report?: DiaryReport
}

/** One of the side's ships lost or hurt in an action. */
export interface OwnHurt {
  shipId: string
  how: 'crippled' | 'hit' | 'lost'
  /** What was told of it: how she was lost, or what is left of her. */
  detail?: string
  /** The enemy's hits on her, all told since she was last mended, and whether she was well alight as it ended. */
  shells: number
  bombs: number
  torpedoes: number
  /** Aircraft flown into her on purpose. */
  crashes?: number
  afire?: true
}

/** What the side can say of an action, a day's strikes or a day's raids (`detect/afterAction.ts`). */
export interface DiaryReport {
  engagementId?: number
  /** Its forces that were in it, by name. */
  forces: string[]
  began: SimTime
  ended: SimTime
  enemy: EnemyMadeOut[]
  attacked: EnemyAttacked[]
  own: OwnHurt[]
  strikes: StrikeReport[]
  raids: RaidReport[]
}

const SECONDS_A_DAY = 86_400
const FROM_MESSAGE: Partial<Record<Message['kind'], DiaryKind>> = {
  airAttack: 'airAttack',
  baseBombed: 'airAttack',
  baseCaptured: 'baseTaken',
  baseLost: 'baseLost',
  battleEnds: 'action',
  landingBegun: 'landing',
  shipCrippled: 'shipCrippled',
  shipSunk: 'shipLost',
  strikeAttacked: 'strike',
}
const HURTS: Partial<Record<Message['kind'], OwnHurt['how']>> = { shipCrippled: 'crippled', shipHit: 'hit', shipSunk: 'lost' }
const WORSE: readonly OwnHurt['how'][] = ['hit', 'crippled', 'lost']

/** The day by the sun where something happened: a carrier battle's morning and afternoon are one, whatever the date is at Greenwich. */
const dayThere = (time: SimTime, position: Position | undefined): number => Math.floor((time + ((position?.lon ?? 0) / 360) * SECONDS_A_DAY) / SECONDS_A_DAY)

/** What a ship has in her of the enemy's. */
function hitsIn(state: SimState, shipId: string): Pick<OwnHurt, 'afire' | 'bombs' | 'crashes' | 'shells' | 'torpedoes'> {
  const ship = shipsById(state).get(shipId)
  const { crashes, ...hits } = ship?.damage ? hitsOn(ship.damage) : { bombs: 0, crashes: 0, shells: 0, torpedoes: 0 }
  return { ...hits, ...(crashes > 0 && { crashes }), ...(ship && !ship.sunk && alight(ship) && { afire: true }) }
}

/** What the side was told of its own ships in an action: the worst of each. */
function ownHurt(state: SimState, side: Side, forces: ReadonlySet<number>, began: SimTime): OwnHurt[] {
  const inThem = new Set(state.taskForces.flatMap(force => (forces.has(force.id) ? force.shipIds : [])))
  const hurt = new Map<string, OwnHurt>()
  for (const { side: whose, kind, shipId, taskForceId, time, detail } of state.messages) {
    const how = HURTS[kind]
    if (whose !== side || how === undefined || shipId === undefined || time < began || !(inThem.has(shipId) || (taskForceId !== undefined && forces.has(taskForceId)))) continue
    const known = hurt.get(shipId)
    if (known && WORSE.indexOf(how) < WORSE.indexOf(known.how)) continue
    hurt.set(shipId, { shipId, how, ...hitsIn(state, shipId), ...(detail !== undefined && { detail }) })
  }
  return [...hurt.values()]
}

/** One list of what is known of each of several things: the later in place of the earlier. */
function latest<T, K>(known: readonly T[], told: readonly T[], of: (each: T) => K): T[] {
  const now = new Map(known.map(each => [of(each), each]))
  for (const each of told) now.set(of(each), each)
  return [...now.values()]
}

/** Puts what is told of an action, a strike or a raid into its entry, which it opens if there is none yet. */
function reported(state: SimState, message: Message, kind: DiaryKind, facts: AfterAction | undefined): number | undefined {
  const { id, time, side, position, contactId, engagementId, taskForceId, taskForceName } = message
  // A strike's message names the base that flew it, unless it was on a base itself.
  const baseId = kind === 'strike' && !message.flownFrom ? undefined : message.baseId
  const { battle, strike, raid, enemy = [] } = facts ?? {}
  const day = dayThere(time, position)
  // Firing that dies away and begins again is one action; strikes and raids are one for the day.
  const open = state.diary.findLast(each => each.side === side && each.kind === kind && each.report !== undefined && (kind === 'action'
    ? engagementId !== undefined && each.report.engagementId === engagementId
    : dayThere(each.time, each.position) === day && (baseId !== undefined ? each.baseId === baseId : kind === 'strike' ? contactId !== undefined && each.contactId === contactId : each.taskForceId === taskForceId)))
  // The other forces of an action already reported only have their names put to it.
  if (!facts && !open) return undefined
  const began = battle?.began ?? time
  const report = open?.report ?? { ...(engagementId !== undefined && { engagementId }), forces: [], began, ended: time, enemy: [], attacked: [], own: [], strikes: [], raids: [] }
  if (taskForceName !== undefined && !report.forces.includes(taskForceName)) report.forces.push(taskForceName)
  if (facts) {
    report.ended = battle?.ended ?? time
    report.enemy = latest(report.enemy, enemy, each => each.contactId)
    if (battle) {
      report.attacked = oneEach([...report.attacked, ...battle.attacked])
      const own = ownHurt(state, side, new Set(battle.taskForceIds), began)
      report.own = latest(report.own, own.filter(each => !report.own.some(known => known.shipId === each.shipId && WORSE.indexOf(known.how) > WORSE.indexOf(each.how))), each => each.shipId)
    }
    if (strike) report.strikes.push(strike)
    if (raid) report.raids.push(raid)
  }
  if (open) return open.id
  state.diary.push({
    id, time, side, kind, report,
    ...(position && { position: { ...position } }),
    ...(baseId !== undefined && { baseId }),
    ...(contactId !== undefined && { contactId }),
    ...(taskForceId !== undefined && { taskForceId }),
    ...(taskForceName !== undefined && { taskForceName }),
  })
  return id
}

/** Writes a message just told into the diary, if it is one to keep. Gives back the entry that reports what it tells of, if one does. */
export function keepInDiary(state: SimState, message: Message, facts?: AfterAction): number | undefined {
  const kind = FROM_MESSAGE[message.kind]
  if (kind === undefined) return undefined
  if (kind === 'action' || kind === 'airAttack' || kind === 'strike') return reported(state, message, kind, facts)
  const { id, time, side, position, baseId, shipId, taskForceName, detail } = message
  const today = (each: DiaryEntry): boolean => each.side === side && Math.floor(each.time / SECONDS_A_DAY) === Math.floor(time / SECONDS_A_DAY)
  if (kind === 'shipLost' && shipId !== undefined && isUnnamed(shipId)) {
    const lost = state.diary.findLast(each => each.kind === 'merchantsLost' && each.side === side)
    if (lost && today(lost)) lost.count = (lost.count ?? 0) + 1
    else state.diary.push({ id, time, side, kind: 'merchantsLost', count: 1 })
    return undefined
  }
  if (kind === 'shipCrippled' && (shipId === undefined || isUnnamed(shipId) || state.diary.some(each => each.kind === kind && each.shipId === shipId && today(each)))) return undefined
  state.diary.push({
    id, time, side, kind,
    ...(position && { position: { ...position } }),
    ...(baseId !== undefined && { baseId }),
    ...(shipId !== undefined && { shipId }),
    ...(taskForceName !== undefined && { taskForceName }),
    ...(detail !== undefined && { detail }),
    ...(kind === 'landing' && message.taskForceId === undefined && state.bases.some(base => base.id === baseId && base.side === side) && { enemys: true as const }),
  })
  return undefined
}
