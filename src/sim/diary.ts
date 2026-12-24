import type { SimTime } from './core/clock.ts'
import { isUnnamed } from './data/ships.ts'
import type { Message } from './detect/messages.ts'
import type { SimState } from './state.ts'
import type { Side } from './unit/taskForce.ts'
import { type Position, distanceNmi } from './world/geometry.ts'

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
  taskForceName?: string
  /** What the side was told of it, in the words it was told in. */
  detail?: string
  /** Of the enemy's landing on a base of the side's, not its own. */
  enemys?: true
  /** Merchant ships without names lost in the day. */
  count?: number
  /** Of an action: when it began, the side's own ships lost and hit in it, and the enemy's claimed. */
  action?: { began: SimTime; lost: string[]; crippled: string[]; hit: string[]; claims: string[] }
}

const SECONDS_A_DAY = 86_400
/** An enemy ship claimed this near a force as its action was fought is one of the action's. */
const CLAIMED_WITHIN_NMI = 50
const FROM_MESSAGE: Partial<Record<Message['kind'], DiaryKind>> = {
  airAttack: 'airAttack',
  baseCaptured: 'baseTaken',
  baseLost: 'baseLost',
  battleEnds: 'action',
  landingBegun: 'landing',
  shipCrippled: 'shipCrippled',
  shipSunk: 'shipLost',
  strikeAttacked: 'strike',
}

/** What a side was told of a force's action, from its beginning or from the last time the firing died away. */
function actionOf(state: SimState, message: Message): NonNullable<DiaryEntry['action']> {
  const force = message.taskForceId
  const all = state.messages.filter(each => each.side === message.side && each !== message)
  const before = all.findLastIndex(each => each.kind === 'battleEnds' && each.taskForceId === force)
  const own = all.slice(before + 1)
  const engagement = state.engagements.find(each => force !== undefined && each.taskForceIds.includes(force))
  const began = Math.max(engagement?.opened ?? message.time, all[before]?.time ?? -Infinity)
  const ofForce = new Set(state.ships.filter(ship => ship.taskForceId === force).map(ship => ship.id))
  const during = own.filter(each => each.time >= began)
  const ships = (kind: Message['kind']): string[] => [...new Set(during.flatMap(each => (each.kind === kind && each.shipId !== undefined && (each.taskForceId === force || ofForce.has(each.shipId)) ? [each.shipId] : [])))]
  const lost = ships('shipSunk')
  const crippled = ships('shipCrippled').filter(id => !lost.includes(id))
  return {
    began,
    lost,
    crippled,
    hit: ships('shipHit').filter(id => !lost.includes(id) && !crippled.includes(id)),
    claims: during.flatMap(each => (each.kind === 'enemyShipSunk' && each.claim !== 'struck' && each.detail !== undefined && each.position && message.position && distanceNmi(each.position, message.position) <= CLAIMED_WITHIN_NMI ? [`${each.detail}${each.claim === 'made' ? ', claimed' : ''}`] : [])),
  }
}

/** Writes a message just told into the diary, if it is one to keep. */
export function keepInDiary(state: SimState, message: Message): void {
  const kind = FROM_MESSAGE[message.kind]
  // A strike on a base is a day's work in a siege: the log has it.
  if (kind === undefined || (kind === 'strike' && message.flownFrom)) return
  const { id, time, side, position, baseId, shipId, taskForceName, detail } = message
  const today = (each: DiaryEntry): boolean => each.side === side && Math.floor(each.time / SECONDS_A_DAY) === Math.floor(time / SECONDS_A_DAY)
  if (kind === 'shipLost' && shipId !== undefined && isUnnamed(shipId)) {
    const lost = state.diary.findLast(each => each.kind === 'merchantsLost' && each.side === side)
    if (lost && today(lost)) lost.count = (lost.count ?? 0) + 1
    else state.diary.push({ id, time, side, kind: 'merchantsLost', count: 1 })
    return
  }
  if (kind === 'shipCrippled' && (shipId === undefined || isUnnamed(shipId) || state.diary.some(each => each.kind === kind && each.shipId === shipId && today(each)))) return
  state.diary.push({
    id, time, side, kind,
    ...(position && { position: { ...position } }),
    ...(baseId !== undefined && { baseId }),
    ...(shipId !== undefined && { shipId }),
    ...(taskForceName !== undefined && { taskForceName }),
    ...(detail !== undefined && { detail }),
    ...(kind === 'landing' && message.taskForceId === undefined && state.bases.some(base => base.id === baseId && base.side === side) && { enemys: true as const }),
    ...(kind === 'action' && { action: actionOf(state, message) }),
  })
}
