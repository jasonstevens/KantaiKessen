import type { AttackSection } from '../air/types.ts'
import { WARSHIP_VALUE } from '../combat/submarine.ts'
import { type SimTime, formatTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import type { Contact } from './contacts.ts'
import { tell } from './messages.ts'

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
/** The torpedo hits, or their worth in bombs, the staff holds enough to sink a ship of a type; any other, one. */
const SINKS: Partial<Record<ShipType, number>> = {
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

/** The side's contact on a ship at sea, held now or not. */
function contactOn(state: SimState, side: Side, ship: ShipState): Contact | undefined {
  return ship.taskForceId === undefined ? undefined : state.contacts.find(contact => contact.side === side && contact.taskForceId === ship.taskForceId)
}

/**
 * What a ship was taken for: herself, where her contact has her identified; else the type the contact is thought to
 * hold most of that has not been claimed from it since it was last made out, the heavier of two. Where no type has
 * been made out, the men in action were near enough to tell hers. Nothing, once as many are claimed of it as it holds.
 */
function takenFor(state: SimState, world: World, side: Side, contact: Contact | undefined, ship: ShipState): { type: ShipType; shipId?: string } | undefined {
  const own = classOf(world.data, ship.id)?.type
  if (!own) return undefined
  if (!contact) return { type: own }
  if (contact.level === 'identified' && contact.estimate.shipIds?.includes(ship.id)) return { type: own, shipId: ship.id }
  const since = state.estimates[side].claims.filter(claim => claim.contactId === contact.id && claim.time >= contact.lastSeen)
  if (since.length > 0 && since.length >= contact.estimate.count) return undefined
  if (!contact.estimate.types) return { type: own }
  const left = { ...contact.estimate.types }
  for (const claim of since) left[claim.type] = (left[claim.type] ?? 0) - 1
  let best: ShipType | undefined
  for (const [type, count] of Object.entries(left) as [ShipType, number][]) {
    if (count <= 0) continue
    if (best === undefined || count > (left[best] as number) || (count === left[best] && WARSHIP_VALUE[type] > WARSHIP_VALUE[best])) best = type
  }
  return best && { type: best }
}

/** Puts a claim on a side's list and tells it. A ship it knows by name is claimed once. */
export function claim(state: SimState, world: World, side: Side, ship: ShipState, what: Pick<Claim, 'by' | 'grounds' | 'position'>, contact = contactOn(state, side, ship), told?: string): void {
  const taken = takenFor(state, world, side, contact, ship)
  const { claims } = state.estimates[side]
  const already = taken?.shipId === undefined ? undefined : claims.find(each => each.shipId === taken.shipId && each.struck === undefined)
  if (already) already.grounds = what.grounds === 'seen' ? 'seen' : already.grounds
  else if (taken && !UNCOUNTED.has(taken.type)) claims.push({ id: state.nextId++, time: state.time, ...what, position: { ...what.position }, ...taken, ...(contact && { contactId: contact.id }) })
  if (what.grounds === 'claimed' && (!taken || already || UNCOUNTED.has(taken.type))) return
  const name = contact?.level === 'identified' ? shipRecord(world.data, ship.id)?.name : undefined
  const detail = told ?? name ?? (what.grounds === 'seen' && contact ? `A ship of contact ${contact.id}` : `${CALLED[taken?.type ?? 'destroyer']}${contact ? ` of contact ${contact.id}` : ''}`)
  tell(state, { side, kind: 'enemyShipSunk', ...(contact && { contactId: contact.id }), position: { ...what.position }, detail, ...(what.grounds === 'claimed' && { claim: 'made' as const }) })
}

/** Whether hits claimed on a ship are enough for the staff to hold her sunk, as the type she was taken for. */
function enough(type: ShipType, torpedoes: number, bombs: number): boolean {
  return torpedoes + BOMB_AS_TORPEDO * bombs >= (SINKS[type] ?? 1)
}

/** A ship claimed sunk on the hits claimed on her, where she did not go down in sight. */
export function claimOnHits(state: SimState, world: World, side: Side, ship: ShipState, by: Claim['by'], hits: { torpedoes: number; bombs: number }, position: Position, contact = contactOn(state, side, ship)): void {
  if (ship.sunk?.seen) return
  const taken = takenFor(state, world, side, contact, ship)
  if (taken && enough(taken.type, hits.torpedoes, hits.bombs)) claim(state, world, side, ship, { by, grounds: 'claimed', position }, contact)
}

/** The hits each ship's attackers in an air strike believed they had made on her, true and false. */
function hitsClaimed(sections: readonly AttackSection[]): Map<string, { torpedoes: number; bombs: number; position: Position }> {
  const hits = new Map<string, { torpedoes: number; bombs: number; position: Position }>()
  for (const { kind, run } of sections) {
    if (run?.shipId === undefined) continue
    const on = hits.get(run.shipId) ?? { torpedoes: 0, bombs: 0, position: run.position }
    const falsely = run.claimed - run.bombHits - run.torpedoHits
    const torpedoes = run.claimedTorpedoes ?? run.torpedoHits + (kind === 'torpedo' ? falsely : 0)
    on.torpedoes += torpedoes
    on.bombs += run.claimed - torpedoes
    hits.set(run.shipId, on)
  }
  return hits
}

/** What an air strike claims of the ships it went for, in what each is worth: sunk, or a share of her by the hits. */
export function claimedWorth(state: SimState, world: World, sections: readonly AttackSection[]): number {
  let worth = 0
  for (const [shipId, { torpedoes, bombs }] of hitsClaimed(sections)) {
    const type = state.ships.some(each => each.id === shipId) ? classOf(world.data, shipId)?.type : undefined
    if (type) worth += WARSHIP_VALUE[type] * Math.min(1, (torpedoes + BOMB_AS_TORPEDO * bombs) / (SINKS[type] ?? 1))
  }
  return worth
}

/** An air strike's claims of ships sunk. */
export function claimFromAir(state: SimState, world: World, side: Side, sections: readonly AttackSection[], contact: Contact | undefined): void {
  for (const [shipId, on] of hitsClaimed(sections)) {
    const ship = state.ships.find(candidate => candidate.id === shipId)
    if (ship) claimOnHits(state, world, side, ship, 'aircraft', on, on.position, contact)
  }
}

/** Whether an enemy ship looks to be done for from the ship that hit her: well alight, or stopped. */
const doneFor = (ship: ShipState): boolean => (ship.battle?.speedKnots ?? 0) < 2 || (ship.damage?.fire.some(fire => fire > 0.5) ?? false)

/** A ship in action has hit an enemy: she is the last she hit, and how she looks. */
export function struckInAction(state: SimState, firer: ShipState | undefined, target: ShipState): void {
  if (!firer?.battle || firer.sunk || firer.side === target.side) return
  const contactId = contactOn(state, firer.side, target)?.id ?? (firer.battle.struck?.shipId === target.id ? firer.battle.struck.contactId : undefined)
  firer.battle.struck = { shipId: target.id, position: { ...(target.battle?.position ?? firer.battle.position) }, doneFor: target.sunk !== undefined || doneFor(target), ...(contactId !== undefined && { contactId }) }
}

/** Each look round in an action: how the last ship each has hit looks while she is in sight. */
export function watchStruck(ships: readonly ShipState[], byId: ReadonlyMap<string, ShipState>): void {
  for (const ship of ships) {
    const struck = ship.battle?.struck
    const target = struck && byId.get(struck.shipId)
    if (!struck || !target?.battle?.seen || target.sunk) continue
    struck.doneFor = doneFor(target)
    struck.position = { ...target.battle.position }
  }
}

/** Ships leaving an action claim the last ship each hit, where she was burning or stopped when lost to sight. */
export function claimAfterAction(state: SimState, world: World, ships: readonly ShipState[]): void {
  for (const ship of ships) {
    const struck = ship.battle?.struck
    if (!ship.battle || !struck) continue
    delete ship.battle.struck
    const target = state.ships.find(candidate => candidate.id === struck.shipId)
    if (ship.sunk || !target || !struck.doneFor || target.sunk?.seen || (!target.sunk && target.battle?.seen)) continue
    const contact = state.contacts.find(each => each.id === struck.contactId)
    claim(state, world, ship.side, target, { by: 'ships', grounds: 'claimed', position: struck.position }, contact)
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
