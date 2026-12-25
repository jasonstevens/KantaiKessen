import type { AttackSection } from '../air/types.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { type SimTime, formatTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { type EnemyAttacked, type EnemyMadeOut, looks } from './afterAction.ts'
import { type Contact, HEAVIER } from './contacts.ts'
import { type Message, tell } from './messages.ts'

/**
 * What a side claims to have sunk, right or wrong (`doc/ai.md`, "The staff's picture"). A claim is made at the moment
 * of the action from what the men there saw, and stands until the side has reason to think otherwise: the staff plans
 * on its claims, never on the truth.
 */
export interface Claim {
  id: number
  time: SimTime
  position: Position
  by: 'aircraft' | 'ships' | 'submarine'
  /** The type she was taken for. */
  type: ShipType
  /** The ship it was truly made on, so that one action makes one claim of her. The side is never told: the view leaves it out. */
  of: string
  /** Her id, where the claimant's contact had her identified. */
  shipId?: string
  /** The contact she was of, where the side held one. */
  contactId?: number
  /** `seen`: she went down in sight. `claimed`: the hits claimed on her should have sunk her. */
  grounds: 'claimed' | 'seen'
  /** No longer believed: she has been sighted since, the count of her type won't bear it, or the player has said so. */
  struck?: 'count' | 'player' | 'sighted'
  /** The player has confirmed it, and the count does not strike it. */
  held?: true
}

/** A bomb claimed hit counts for this much of a torpedo towards sinking a ship. */
const BOMB_AS_TORPEDO = 0.35
/** The torpedo hits, or their worth in bombs, the staff holds enough to sink a ship of a type; any other, one. In a gun action, the hits believed on her in a minute (`battleClaims.ts`). */
export const SINKS: Partial<Record<ShipType, number>> = {
  battlecruiser: 4,
  battleship: 5,
  destroyer: 1,
  escortCarrier: 2,
  fleetCarrier: 3,
  heavyCruiser: 3,
  lightCarrier: 2,
  lightCruiser: 2,
}
/** Ships of no list the staff keeps: merchant ships and auxiliaries come and go uncounted, and claims of them are not kept. */
export const UNCOUNTED: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])

/** What a report calls a ship of a type. */
const CALLED: Record<ShipType, string> = {
  armedMerchantCruiser: 'An armed merchant cruiser',
  battlecruiser: 'A battlecruiser',
  battleship: 'A battleship',
  cargoShip: 'A cargo ship',
  destroyer: 'A destroyer',
  escort: 'An escort',
  escortCarrier: 'An escort carrier',
  fleetCarrier: 'A carrier',
  heavyCruiser: 'A heavy cruiser',
  lightCarrier: 'A light carrier',
  lightCruiser: 'A light cruiser',
  minelayer: 'A minelayer',
  oiler: 'An oiler',
  repairShip: 'A repair ship',
  seaplaneCarrier: 'A seaplane carrier',
  seaplaneTender: 'A seaplane tender',
  submarine: 'A submarine',
  tender: 'A tender',
  transport: 'A transport',
}

/** An enemy force as its contact has it now. */
export const madeOut = ({ id, estimate, lastSeen, held }: Contact): EnemyMadeOut => ({ contactId: id, estimate: structuredClone(estimate), lastSeen, held })

/** The side's contact on a ship at sea, held now or not. */
export function contactOn(state: SimState, side: Side, ship: ShipState): Contact | undefined {
  return ship.taskForceId === undefined ? undefined : state.contacts.find(contact => contact.side === side && contact.taskForceId === ship.taskForceId)
}

/**
 * What a ship was taken for by those who attacked her: herself, where her contact has her identified; else her type,
 * which is told before she is fired on, or the class heavier an aircraft's report has put it up to.
 */
export function takenFor(world: World, contact: Contact | undefined, ship: ShipState): { type: ShipType; shipId?: string } | undefined {
  const own = classOf(world.data, ship.id)?.type
  if (!own) return undefined
  if (contact?.level === 'identified' && contact.estimate.shipIds?.includes(ship.id)) return { type: own, shipId: ship.id }
  const types = contact?.estimate.types
  const heavier = HEAVIER[own]
  return { type: types && !types[own] && heavier && types[heavier] ? heavier : own }
}

/** Claims of one ship nearer together than this are of one action, as are all made while the engagement she is in lasts (judgement: the squadrons of a strike are over her within the hour, and a second strike comes later). */
const ONE_ACTION_SECONDS = 3600

/** The claim a side has made already of a ship in the action it is in with her: those there reckon her up once. */
function claimedAlready(state: SimState, claims: readonly Claim[], ship: ShipState): Claim | undefined {
  const engagement = state.engagements.find(each => ship.taskForceId !== undefined && each.taskForceIds.includes(ship.taskForceId))
  const since = Math.min(engagement?.opened ?? Infinity, state.time - ONE_ACTION_SECONDS)
  return claims.find(each => each.of === ship.id && each.time >= since)
}

/** Puts a claim on a side's list and tells it. A ship is claimed once in an action, and one known by name once while the claim stands. */
export function claim(state: SimState, world: World, side: Side, ship: ShipState, what: Pick<Claim, 'by' | 'grounds' | 'position'>, contact = contactOn(state, side, ship), { told, ...of }: Pick<Message, 'engagementId' | 'report'> & { told?: string } = {}): void {
  const taken = takenFor(world, contact, ship)
  const { claims } = state.estimates[side]
  const already = (taken?.shipId === undefined ? undefined : claims.find(each => each.shipId === taken.shipId && each.struck === undefined)) ?? claimedAlready(state, claims, ship)
  if (already && what.grounds === 'seen') {
    already.grounds = 'seen'
    delete already.struck
  }
  if (!already && taken && !UNCOUNTED.has(taken.type)) claims.push({ id: state.nextId++, time: state.time, ...what, position: { ...what.position }, of: ship.id, ...taken, ...(contact && { contactId: contact.id }) })
  if (what.grounds === 'claimed' && (!taken || already || UNCOUNTED.has(taken.type))) return
  const name = contact?.level === 'identified' ? shipRecord(world.data, ship.id)?.name : undefined
  const detail = told ?? name ?? `${CALLED[taken?.type ?? 'destroyer']}${contact ? ` of contact ${contact.id}` : ''}`
  tell(state, { side, kind: 'enemyShipSunk', ...of, ...(contact && { contactId: contact.id }), position: { ...what.position }, detail, ...(what.grounds === 'claimed' && { claim: 'made' as const }) })
}

/** Whether hits claimed on a ship are enough for the staff to hold her sunk, as the type she was taken for. */
function enough(type: ShipType, torpedoes: number, bombs: number): boolean {
  return torpedoes + BOMB_AS_TORPEDO * bombs >= (SINKS[type] ?? 1)
}

/** A ship claimed sunk on the hits claimed on her, where she did not go down in sight. */
export function claimOnHits(state: SimState, world: World, side: Side, ship: ShipState, by: Claim['by'], hits: { torpedoes: number; bombs: number }, position: Position, contact = contactOn(state, side, ship), of: Pick<Message, 'report'> = {}): void {
  if (ship.sunk?.seen) return
  const taken = takenFor(world, contact, ship)
  if (taken && enough(taken.type, hits.torpedoes, hits.bombs)) claim(state, world, side, ship, { by, grounds: 'claimed', position }, contact, of)
}

/** The hits each ship's attackers in an air strike believed they had made on her, true and false. One struck by an aircraft flown into her is reckoned towards sinking her as by a bomb. */
function hitsClaimed(sections: readonly AttackSection[]): Map<string, { torpedoes: number; bombs: number; crashes: number; position: Position }> {
  const hits = new Map<string, { torpedoes: number; bombs: number; crashes: number; position: Position }>()
  for (const { kind, run } of sections) {
    if (run?.shipId === undefined) continue
    const on = hits.get(run.shipId) ?? { torpedoes: 0, bombs: 0, crashes: 0, position: run.position }
    hits.set(run.shipId, on)
    if (kind === 'crash') {
      on.crashes += run.claimed
      continue
    }
    const falsely = run.claimed - run.bombHits - run.torpedoHits
    const torpedoes = run.claimedTorpedoes ?? run.torpedoHits + (kind === 'torpedo' ? falsely : 0)
    on.torpedoes += torpedoes
    on.bombs += run.claimed - torpedoes
  }
  return hits
}

/** What a strike's crews say of each ship they went for. */
export function attackedFromAir(state: SimState, world: World, sections: readonly AttackSection[], contact: Contact | undefined): EnemyAttacked[] {
  return [...hitsClaimed(sections)].flatMap(([shipId, { bombs, crashes, torpedoes }]) => {
    const ship = state.ships.find(each => each.id === shipId)
    const taken = ship && takenFor(world, contact, ship)
    if (!ship || !taken) return []
    const looked = looks(ship)
    const claimed = looked === 'sunk' ? 'seen' : !UNCOUNTED.has(taken.type) && enough(taken.type, torpedoes, bombs + crashes) ? 'claimed' : undefined
    return [{ of: shipId, ...taken, bombs, ...(crashes > 0 && { crashes }), shells: 0, torpedoes, seen: state.time, looked, ...(claimed && { claim: claimed }) }]
  })
}

/** A number and what is counted, the plural by adding an "s". */
const counted = (count: number, what: string): string => `${count} ${what}${count === 1 ? '' : 's'}`

/**
 * What a strike's crews say of the ships they went for, each type together, those hit first and the greater before the
 * less: "2 bomb hits and 1 torpedo hit claimed on a carrier, left burning; no hits claimed on 2 destroyers".
 */
export function hitsClaimedText(world: World, attacked: readonly EnemyAttacked[]): string {
  const by = new Map<string, { type: ShipType; name?: string; ships: number; bombs: number; crashes: number; torpedoes: number; sunk: number; burning: number; stopped: number }>()
  for (const { type, shipId, bombs, crashes = 0, torpedoes, looked } of attacked) {
    const hit = bombs + crashes + torpedoes > 0
    const name = shipId === undefined ? undefined : shipRecord(world.data, shipId)?.name
    const key = `${name ?? type} ${hit}`
    const line = by.get(key) ?? { type, ...(name !== undefined && { name }), ships: 0, bombs: 0, crashes: 0, torpedoes: 0, sunk: 0, burning: 0, stopped: 0 }
    by.set(key, line)
    line.ships++
    line.bombs += bombs
    line.crashes += crashes
    line.torpedoes += torpedoes
    if (looked === 'sunk') line.sunk++
    else if (looked === 'burning') line.burning++
    else if (hit && looked === 'stopped') line.stopped++
  }
  const lines = [...by.values()].toSorted((a, b) => Number(b.bombs + b.crashes + b.torpedoes > 0) - Number(a.bombs + a.crashes + a.torpedoes > 0) || WARSHIP_VALUE[b.type] - WARSHIP_VALUE[a.type])
  if (lines.length === 0) return 'No hits claimed'
  const text = lines.map(line => {
    // Those of a type that were missed, beside others of it that were hit.
    const others = lines.some(each => each !== line && each.type === line.type && each.name === undefined && lines.indexOf(each) < lines.indexOf(line))
    const what = CALLED[line.type].replace(/^An? /, '')
    const on = line.name ?? (line.ships > 1 ? `${line.ships} ${others ? 'other ' : ''}${what}s` : others ? `another ${what}` : `${CALLED[line.type].charAt(0).toLowerCase()}${CALLED[line.type].slice(1)}`)
    const made = [line.torpedoes > 0 ? counted(line.torpedoes, 'torpedo hit') : '', line.bombs > 0 ? counted(line.bombs, 'bomb hit') : '', line.crashes > 0 ? `${counted(line.crashes, 'hit')} by ${line.crashes === 1 ? 'a kamikaze' : 'kamikazes'}` : ''].filter(Boolean)
    const hits = made.length === 0 ? 'no hits' : made.length === 3 ? `${made[0]}, ${made[1]} and ${made[2]}` : made.join(' and ')
    // One they didn't hit was burning before they came.
    const how = ([['sunk', 'seen to sink'], ['burning', hits === 'no hits' ? 'already burning' : 'left burning'], ['stopped', 'left stopped']] as const).flatMap(([key, words]) => (line[key] === 0 ? [] : [line.ships === 1 ? words : `${line[key]} ${words}`]))
    return `${hits} claimed on ${on}${how.length > 0 ? `, ${how.join(', ')}` : ''}`
  }).join('; ')
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`
}

/** What an air strike claims of the ships it went for, in what each is worth: sunk, or a share of her by the hits. */
export function claimedWorth(state: SimState, world: World, sections: readonly AttackSection[]): number {
  let worth = 0
  for (const [shipId, { torpedoes, bombs, crashes }] of hitsClaimed(sections)) {
    const type = state.ships.some(each => each.id === shipId) ? classOf(world.data, shipId)?.type : undefined
    if (type) worth += WARSHIP_VALUE[type] * Math.min(1, (torpedoes + BOMB_AS_TORPEDO * (bombs + crashes)) / (SINKS[type] ?? 1))
  }
  return worth
}

/** An air strike's claims of ships sunk. */
export function claimFromAir(state: SimState, world: World, side: Side, sections: readonly AttackSection[], contact: Contact | undefined, of: Pick<Message, 'report'> = {}): void {
  for (const [shipId, { torpedoes, bombs, crashes, position }] of hitsClaimed(sections)) {
    const ship = state.ships.find(candidate => candidate.id === shipId)
    if (ship) claimOnHits(state, world, side, ship, 'aircraft', { torpedoes, bombs: bombs + crashes }, position, contact, of)
  }
}

/** A contact has its ships identified: any of them claimed sunk before is not. */
export function sightedAgain(state: SimState, world: World, contact: Contact): void {
  for (const each of state.estimates[contact.side].claims) {
    if (each.struck !== undefined || each.shipId === undefined || each.time >= state.time || !contact.estimate.shipIds?.includes(each.shipId)) continue
    each.struck = 'sighted'
    const day = formatTime(each.time).split(' ').slice(0, 2).join(' ')
    tell(state, { side: contact.side, kind: 'enemyShipSunk', contactId: contact.id, position: { ...contact.position }, detail: `${shipRecord(world.data, each.shipId)?.name ?? each.shipId}, claimed sunk on ${day}, has been sighted.`, claim: 'struck' })
  }
}
