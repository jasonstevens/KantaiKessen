import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { ensureDamage, modelOf } from '../combat/damage.ts'
import { foundBy } from '../air/direction.ts'
import type { Flight } from '../air/types.ts'
import { damageTick } from '../combat/engagement.ts'
import { sinkShip } from '../combat/damage.ts'
import { newBase } from '../logistics/supply.ts'
import { type ShipState, type SimState, createState } from '../state.ts'
import { advance } from '../step.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { messageView } from '../view.ts'
import { type Position, destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type Message, tell } from './messages.ts'
import { isLargeForce } from './weight.ts'

/** What each message carries for the alert settings to go by: how large, how new, whose, and whether it can still be met. */
const world = loadWorld()
const HERE: Position = { lat: 8, lon: -150 }
const NOON = timeFromGmt(1942, 6, 10, 22)

function force(state: SimState, side: Side, position: Position, shipIds: string[], given: Partial<TaskForce> = {}): TaskForce {
  const taskForce: TaskForce = { id: state.nextId++, side, name: `${side} force`, position, heading: 0, speedKnots: 0, shipIds, outOfFuel: false, route: [], ...given }
  state.taskForces.push(taskForce)
  for (const id of shipIds) state.ships.push({ id, side, taskForceId: taskForce.id, fuelTons: 1000, rounds: [], torpedoes: [] } as unknown as ShipState)
  return taskForce
}

const told = (state: SimState, side: Side = 'allies'): Message[] => state.messages.filter(message => message.side === side)
const last = (state: SimState): Message => state.messages.at(-1)!

describe('a large enemy force', () => {
  it('is four ships or more, or any carrier, battleship or battlecruiser, but not a pack of submarines', () => {
    expect(isLargeForce({ count: 3 })).toBe(false)
    expect(isLargeForce({ count: 4 })).toBe(true)
    expect(isLargeForce({ count: 3, types: { heavyCruiser: 1, destroyer: 2 } })).toBe(false)
    expect(isLargeForce({ count: 5, types: { submarine: 5 } })).toBe(false)
    expect(isLargeForce({ count: 5, types: { submarine: 4, tender: 1 } })).toBe(true)
    for (const type of ['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'lightCarrier'] as const) expect(isLargeForce({ count: 1, types: { [type]: 1 } })).toBe(true)
  })

  const sighted = (shipIds: string[]): { state: SimState; enemy: TaskForce } => {
    const state = createState(11, NOON)
    force(state, 'allies', HERE, ['northampton', 'chester'])
    const enemy = force(state, 'japan', destination(HERE, 0, 6), shipIds)
    // Neither side fires: only what is seen is asked after.
    for (const taskForce of state.taskForces) taskForce.orders = { holdFire: true } as TaskForce['orders']
    advance(state, world, 6)
    return { state, enemy }
  }
  const sightings = (state: SimState): Message[] => told(state).filter(message => message.kind.startsWith('contact') && message.kind !== 'contactLost')

  it('is told of as one when it is new, and a small one is not', () => {
    expect(sightings(sighted(['chokai', 'aoba', 'kako', 'furutaka']).state)[0]).toMatchObject({ kind: 'contactSighted', alertKind: 'largeForceSighted' })
    const small = sightings(sighted(['chokai']).state)[0]!
    expect(small.kind).toBe('contactSighted')
    expect(small).not.toHaveProperty('alertKind')
  })

  it('found again is news after a day, and within one goes by the setting for that', () => {
    for (const [hours, ships, alertKind] of [[23, ['chokai'], 'contactRegained'], [25, ['chokai'], undefined], [23, ['chokai', 'aoba', 'kako', 'furutaka'], 'contactRegained'], [25, ['chokai', 'aoba', 'kako', 'furutaka'], 'largeForceSighted']] as const) {
      const { state, enemy } = sighted([...ships])
      const at = { ...enemy.position }
      enemy.position = destination(HERE, 0, 300)
      // Any fight begun is over, shells in the air and all, or the time would go by in seconds.
      state.engagements = []
      state.salvos = []
      state.torpedoes = []
      delete state.hot
      for (const each of [...state.taskForces, ...state.ships]) delete each.battle
      advance(state, world, 30)
      const contact = state.contacts.find(each => each.side === 'allies')!
      expect(contact.held).toBe(false)
      contact.lastSeen = state.time - hours * 3600
      enemy.position = at
      const before = sightings(state).length
      advance(state, world, 6)
      const again = sightings(state)[before]!
      expect(again.found, `${hours} hours, ${ships.length} ships`).toBe('again')
      expect(again.alertKind, `${hours} hours, ${ships.length} ships`).toBe(alertKind)
    }
  })

  it('is told of once more when a contact in sight is first made out as one', () => {
    const { state, enemy } = sighted(['chokai'])
    const before = sightings(state).length
    force(state, 'japan', { ...enemy.position }, ['aoba', 'kako', 'furutaka'])
    const joined = state.taskForces.pop()!
    enemy.shipIds.push(...joined.shipIds)
    for (const ship of state.ships) if (ship.taskForceId === joined.id) ship.taskForceId = enemy.id
    advance(state, world, 15)
    const news = sightings(state).slice(before)
    expect(news).toHaveLength(1)
    expect(news[0]).toMatchObject({ alertKind: 'largeForceSighted', found: 'madeOut' })
  })

  it('is said to be where it is, by the nearest base', () => {
    const state = createState(1, NOON)
    const wake = world.data.bases['wake']!.position
    tell(state, { side: 'allies', kind: 'contactSighted', contactId: 1, position: destination(wake, 0, 121), estimate: { count: 1 } })
    expect(messageView(world, last(state)).near).toBe('120 nmi north of Wake Island')
    tell(state, { side: 'allies', kind: 'contactSighted', contactId: 1, position: destination(wake, 90, 5), estimate: { count: 1 } })
    expect(messageView(world, last(state)).near).toBe('off Wake Island')
  })
})

describe('a ship hurt', () => {
  const alone = (id: string, given: Partial<TaskForce> = {}): { state: SimState; ship: ShipState } => {
    const state = createState(1, NOON)
    state.human = 'allies'
    force(state, 'allies', HERE, [id], given)
    const ship = state.ships[0]!
    ensureDamage(ship, modelOf(world.data, id)!.model)
    return { state, ship }
  }

  it('is told of as a hit on a carrier or battleship, whatever hit her, once in twelve hours', () => {
    const { state, ship } = alone('enterprise')
    damageTick(state, world, 10)
    expect(state.messages).toEqual([])
    ship.damage!.bombHits = 2
    damageTick(state, world, 10)
    damageTick(state, world, 10)
    expect(told(state)).toMatchObject([{ kind: 'shipHit', alertKind: 'capitalShipHit', shipId: 'enterprise', detail: 'by 2 bombs' }])
    ship.damage!.torpedoHits = 1
    state.time += 11 * 3600
    damageTick(state, world, 10)
    expect(told(state)).toHaveLength(1)
    state.time += 3600
    damageTick(state, world, 10)
    expect(last(state)).toMatchObject({ alertKind: 'capitalShipHit', detail: 'by a torpedo' })
  })

  it('is not when she is a cruiser, or when her own side is sinking her', () => {
    const cruiser = alone('northampton')
    cruiser.ship.damage!.bombHits = 2
    damageTick(cruiser.state, world, 10)
    expect(told(cruiser.state)).toEqual([])
    const hulk = alone('enterprise')
    hulk.ship.damage!.torpedoHits = 2
    hulk.ship.damage!.ownHits = { shells: 0, torpedoes: 2 }
    damageTick(hulk.state, world, 10)
    expect(told(hulk.state)).toEqual([])
  })

  it('is told of as crippled whatever crippled her, and lost, a cruiser and larger apart from the rest', () => {
    for (const [id, large] of [['northampton', true], ['enterprise', true], ['fletcher', false]] as const) {
      const { state, ship } = alone(id)
      const { model } = modelOf(world.data, id)!
      for (const system of model.systems) if (system.kind === 'boiler') ship.damage!.systems[system.index] = 0
      ship.damage!.flood[0] = 1
      damageTick(state, world, 10)
      damageTick(state, world, 10)
      const crippled = told(state).filter(message => message.kind === 'shipCrippled')
      expect(crippled).toHaveLength(1)
      expect(crippled[0]!.alertKind).toBe(large ? 'largeShipCrippled' : undefined)
      sinkShip({ state, world }, ship, 'Capsized')
      expect(told(state).find(message => message.kind === 'shipSunk')!.alertKind).toBe(large ? 'largeShipSunk' : undefined)
    }
  })

  it('in a force the staff runs is the staff\'s, though the message names only her', () => {
    for (const staff of [true, false]) {
      const { state } = alone('enterprise', staff ? { staff } : {})
      tell(state, { side: 'allies', kind: 'damageReport', shipId: 'enterprise' })
      expect(last(state).staff).toBe(staff ? true : undefined)
    }
  })
})

describe('what happens at a base', () => {
  const at = (given: { human?: Side; airStaff?: boolean } = {}): SimState => {
    const state = createState(1, NOON)
    state.human = given.human ?? 'allies'
    state.bases.push(newBase(world.data, 'midway', 'allies'))
    if (given.airStaff !== undefined) state.airOrders.push({ home: { baseId: 'midway' }, cap: 0, staff: given.airStaff } as SimState['airOrders'][number])
    return state
  }

  it('in the air is the staff\'s while the staff runs its air, and what the enemy lands there or takes is the player\'s', () => {
    for (const kind of ['airRaidDetected', 'aircraftSighted', 'baseBombed', 'lookedAt'] as const) {
      const state = at()
      tell(state, { side: 'allies', kind, baseId: 'midway' })
      expect(last(state).staff, kind).toBe(true)
      const own = at({ airStaff: false })
      tell(own, { side: 'allies', kind, baseId: 'midway' })
      expect(last(own).staff, kind).toBeUndefined()
    }
    for (const kind of ['baseLost', 'contactSighted', 'landingBegun'] as const) {
      const state = at()
      tell(state, { side: 'allies', kind, baseId: 'midway' })
      expect(last(state).staff, kind).toBeUndefined()
    }
  })

  const MIDWAY = world.data.bases['midway']!.position
  const raid = (state: SimState, position: Position, heading: number): Message => {
    const flight = { id: 900, side: 'japan', armed: true, phase: 'outbound', mission: 'strike', position, heading, parts: [{ squadronId: 1, count: 30 }], home: { shipId: 'akagi' } } as unknown as Flight
    foundBy(state, { side: 'allies', position: MIDWAY, radarNmi: 100, baseId: 'midway' }, flight, true)
    return last(state)
  }

  it('is a raid still coming in, or one already overhead', () => {
    const coming = raid(at(), destination(MIDWAY, 0, 80), 180)
    expect(coming.kind).toBe('airRaidDetected')
    expect(coming.alertKind).toBeUndefined()
    expect(raid(at(), MIDWAY, 180).alertKind).toBe('airRaidOverhead')
  })

  it('that sees a raid first tells the player of it as theirs where it may be coming for a force they command', () => {
    const near = destination(MIDWAY, 0, 80)
    const with_ = (position: Position, given: Partial<TaskForce> = {}): SimState => {
      const state = at()
      force(state, 'allies', position, ['enterprise'], given)
      return state
    }
    const ahead = destination(near, 90, 100)
    expect(raid(at(), near, 90).staff).toBe(true)
    expect(raid(with_(ahead), near, 90).staff).toBeUndefined()
    expect(raid(with_(ahead, { staff: true }), near, 90).staff).toBe(true)
    expect(raid(with_(ahead), near, 270).staff).toBe(true)
    expect(raid(with_(destination(near, 0, 20)), near, 180).staff).toBeUndefined()
  })
})

describe('the end of a route', () => {
  it('is told of for a force the player commands, and not for the legs of a mission', () => {
    for (const [given, arrivals] of [[{}, 1], [{ staff: true }, 0], [{ mission: { kind: 'cover', base: 'midway', home: 'pearl-harbor', until: Infinity } }, 0]] as const) {
      const state = createState(1, NOON)
      force(state, 'allies', HERE, ['northampton'], { speedKnots: 15, route: [destination(HERE, 90, 1)], ...(given as Partial<TaskForce>) })
      advance(state, world, 10)
      expect(told(state).filter(message => message.kind === 'taskForceArrived')).toHaveLength(arrivals)
    }
  })
})
