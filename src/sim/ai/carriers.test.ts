import { describe, expect, it } from 'vitest'
import type { Contact } from '../detect/contacts.ts'
import { enterPort } from '../logistics/convoy.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { carriersIn, dayOfCarriers } from './carriers.ts'
import { timeOfDate } from '../data/check.ts'
import { notePlan } from './plans.ts'
import { CARRIERS_FROM_NMI, drawOut, hourOfMissions } from './theatre.ts'

const world = loadWorld()
const at = (baseId: string): Position => world.data.bases[baseId]!.position

/** The war on its first day, with the task force a ship is in put into a port, fuelled. */
function inPort(state: SimState, shipId: string, baseId: string): void {
  const taskForce = state.taskForces.find(candidate => candidate.shipIds.includes(shipId))!
  for (const id of taskForce.shipIds) state.ships.find(ship => ship.id === id)!.fuelTons = classOf(world.data, id)!.fuel.tons
  enterPort(state, world, taskForce, state.bases.find(base => base.id === baseId)!)
}

/** A report of ships, held by a side: carriers and their screen. */
function sighting(state: SimState, side: 'allies' | 'japan', position: Position, carriers: number): Contact {
  const contact: Contact = {
    id: state.nextId++,
    side,
    taskForceId: -1,
    level: 'classified',
    by: 'aircraft',
    firstSeen: state.time,
    lastSeen: state.time,
    held: true,
    position,
    estimate: { count: carriers + 4, types: { destroyer: 4, fleetCarrier: carriers } },
  }
  state.contacts.push(contact)
  return contact
}

const hunting = (state: SimState, side: string): TaskForce[] => state.taskForces.filter(taskForce => taskForce.side === side && taskForce.mission?.kind === 'hunt')

describe('the staff\'s carriers', () => {
  it('count the carriers a contact is reported to hold', () => {
    const state = createWar(world, '1941-12-08', 4)
    expect(carriersIn(sighting(state, 'japan', { lat: 0, lon: 170 }, 2))).toBe(2)
    expect(carriersIn({ ...sighting(state, 'japan', { lat: 0, lon: 170 }, 0), estimate: { count: 3 } })).toBe(0)
  })

  it('go out after carriers that are sighted, and stand off them at their aircraft\'s reach', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'akagi', 'kwajalein')
    const contact = sighting(state, 'japan', destination(at('kwajalein'), 90, 800), 2)
    dayOfCarriers(state, world, 'japan')
    const [force] = hunting(state, 'japan')
    expect(force?.mission).toMatchObject({ kind: 'hunt', contactId: contact.id, home: 'kwajalein' })
    expect(force!.shipIds).toContain('akagi')
    expect(force!.route.length).toBeGreaterThan(0)
    // No second force for the same carriers.
    dayOfCarriers(state, world, 'japan')
    expect(hunting(state, 'japan')).toHaveLength(1)

    // Close to them, it keeps its distance: no nearer than its strike aircraft need.
    force!.position = destination(contact.position, 270, 60)
    force!.route = []
    hourOfMissions(state, world)
    const steersFor = force!.route.at(-1)!
    expect(distanceNmi(steersFor, contact.position)).toBeGreaterThan(110)
    expect(distanceNmi(steersFor, contact.position)).toBeLessThan(230)
  })

  it('refuse carriers that are too many for them', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'enterprise', 'pearl-harbor')
    sighting(state, 'allies', destination(at('pearl-harbor'), 300, 700), 6)
    dayOfCarriers(state, world, 'allies')
    expect(hunting(state, 'allies')).toEqual([])
  })

  it('give up a hunt when the carriers are lost, or their own aircraft are spent', () => {
    for (const spent of [false, true]) {
      const state = createWar(world, '1941-12-08', 4)
      inPort(state, 'akagi', 'kwajalein')
      const contact = sighting(state, 'japan', destination(at('kwajalein'), 90, 800), 2)
      dayOfCarriers(state, world, 'japan')
      const [force] = hunting(state, 'japan')
      if (spent) {
        for (const squadron of state.squadrons) if ('shipId' in squadron.home && force!.shipIds.includes(squadron.home.shipId)) squadron.strength = 0
      } else contact.lastSeen = state.time - 49 * 3600
      hourOfMissions(state, world)
      expect(force!.mission).toEqual({ kind: 'retire', base: 'kwajalein' })
    }
  })

  it('go to strike a landing on one of their side\'s bases', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'enterprise', 'pearl-harbor')
    state.bases.find(base => base.id === 'midway')!.ashore = { side: 'japan', troops: [{ unitId: 'test', men: 2000 }], since: state.time, suppliesTons: 100 }
    dayOfCarriers(state, world, 'allies')
    const [force] = hunting(state, 'allies')
    expect(force?.mission).toMatchObject({ kind: 'hunt', base: 'midway', home: 'pearl-harbor' })
    expect(force!.shipIds).toContain('enterprise')
    // Its days on station run from when it gets there, and it goes home once the base is lost.
    expect(force!.mission).not.toHaveProperty('until')
    force!.position = destination(at('midway'), 110, 400)
    state.bases.find(base => base.id === 'midway')!.side = 'japan'
    hourOfMissions(state, world)
    expect(force!.mission).toEqual({ kind: 'retire', base: 'pearl-harbor' })
  })

  it('put to sea from a base the enemy is landing on, to fight from the side of the port they will fall back on', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'enterprise', 'pearl-harbor')
    state.bases.find(base => base.id === 'pearl-harbor')!.ashore = { side: 'japan', troops: [{ unitId: 'test', men: 2000 }], since: state.time, suppliesTons: 100 }
    dayOfCarriers(state, world, 'allies')
    const force = state.taskForces.find(taskForce => taskForce.shipIds.includes('enterprise'))!
    expect(force.mission).toMatchObject({ kind: 'hunt', base: 'pearl-harbor' })
    const home = (force.mission as { home: string }).home
    expect(home).not.toBe('pearl-harbor')
    expect(world.data.bases[home]!.port).not.toBe('anchorage')
    expect(distanceNmi(at(home), at('pearl-harbor'))).toBeGreaterThanOrEqual(300)
  })

  it('come from across the ocean to a landing the codebreakers gave warning of, and from no further than three days off without it', () => {
    for (const known of [true, false]) {
      const state = createWar(world, '1941-12-08', 4)
      inPort(state, 'enterprise', 'san-francisco')
      state.drawOut = { base: 'midway', time: state.time, known }
      dayOfCarriers(state, world, 'allies')
      const sent = hunting(state, 'allies').find(taskForce => taskForce.shipIds.includes('enterprise'))
      if (known) expect(sent?.mission).toMatchObject({ kind: 'hunt', base: 'midway', home: 'pearl-harbor' })
      else expect(sent).toBeUndefined()
    }
  })

  it('are weighed by the way they would go: not sent from Sydney to Midway through the Marshalls, though the straight line is clear of them', () => {
    const sent = (fields: boolean): boolean => {
      const state = createWar(world, '1941-12-08', 4)
      inPort(state, 'enterprise', 'sydney')
      state.drawOut = { base: 'midway', time: state.time, known: true }
      if (!fields) state.estimates.allies.fields = {}
      dayOfCarriers(state, world, 'allies')
      return hunting(state, 'allies').some(taskForce => taskForce.shipIds.includes('enterprise'))
    }
    expect(sent(true)).toBe(false)
    expect(sent(false)).toBe(true)
  })

  it('are used by Japan to draw the American carriers out: a landing on an outpost of their fleet base, with its carriers', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'akagi', 'kwajalein')
    // Not during the first advance: the operation is of the spring of 1942.
    drawOut(state, world, [])
    expect(state.drawOut).toBeUndefined()
    state.time = timeOfDate('1942-05-01')
    drawOut(state, world, [])
    const target = state.drawOut!.base
    const record = world.data.bases[target]!
    expect(state.bases.find(base => base.id === target)!.side).toBe('allies')
    expect(record.port).not.toBe('fleetBase')
    expect(record.airfield).toBeDefined()
    expect(distanceNmi(record.position, at('pearl-harbor'))).toBeLessThanOrEqual(1300)
    const sent = state.taskForces.filter(taskForce => taskForce.side === 'japan' && taskForce.mission && 'base' in taskForce.mission && taskForce.mission.base === target)
    expect(sent.some(taskForce => taskForce.mission?.kind === 'invade')).toBe(true)
    const carriers = sent.find(taskForce => taskForce.mission?.kind === 'raid')!
    expect(carriers.shipIds).toContain('akagi')
    expect((carriers.mission as { stay?: number }).stay).toBeGreaterThan(6 * 86400)
    // Warned or not, the Allies are told only when their codebreakers had it.
    expect(state.messages.some(message => message.kind === 'signalsIntelligence' && message.side === 'allies' && message.baseId === target)).toBe(state.drawOut!.known)
    // And no second one while this is in hand.
    const first = state.drawOut
    state.time += 86400
    drawOut(state, world, [])
    expect(state.drawOut).toBe(first)
  })

  it('don\'t go against a landing that carriers too many for them are covering', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'enterprise', 'pearl-harbor')
    state.bases.find(base => base.id === 'midway')!.ashore = { side: 'japan', troops: [{ unitId: 'test', men: 2000 }], since: state.time, suppliesTons: 100 }
    sighting(state, 'allies', destination(at('midway'), 300, 250), 6).lastSeen = state.time - 40 * 3600
    dayOfCarriers(state, world, 'allies')
    expect(hunting(state, 'allies')).toEqual([])
  })

  it('are moved from the rear to a port by the front, out of reach of the enemy\'s airfields and of his advance', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'enterprise', 'pearl-harbor')
    const lost = ['kavieng', 'lae', 'rabaul', 'salamaua']
    for (const id of lost) {
      const base = state.bases.find(candidate => candidate.id === id)!
      base.side = 'japan'
      base.taken = state.time
    }
    dayOfCarriers(state, world, 'allies')
    const moved = state.taskForces.find(taskForce => taskForce.shipIds.includes('enterprise'))!
    expect(moved.mission?.kind).toBe('retire')
    const to = (moved.mission as { base: string }).base
    expect(to).not.toBe('pearl-harbor')
    expect(state.bases.find(base => base.id === to)!.side).toBe('allies')
    expect(Math.min(...lost.map(id => distanceNmi(at(id), at(to))))).toBeLessThanOrEqual(1250)
    for (const id of lost) expect(distanceNmi(at(id), at(to))).toBeGreaterThanOrEqual(900)
    // No airfield the enemy has aircraft on is near it.
    for (const squadron of state.squadrons) {
      if (squadron.side === 'japan' && 'baseId' in squadron.home && squadron.strength > 0 && state.bases.find(base => base.id === (squadron.home as { baseId: string }).baseId)?.side === 'japan') expect(distanceNmi(at(squadron.home.baseId), at(to))).toBeGreaterThanOrEqual(600)
    }
  })

  it('leave a busy port for one from which they could go with the landings that wait for ships', () => {
    const lying = (held: boolean): string | undefined => {
      const state = createWar(world, '1941-12-08', 4)
      inPort(state, 'enterprise', 'pearl-harbor')
      // Bases have changed hands near Pearl Harbor and off New Guinea.
      for (const [id, side] of [['johnston-island', 'allies'], ['palmyra', 'allies'], ['midway', 'allies'], ['lae', 'japan'], ['salamaua', 'japan'], ['finschhafen', 'japan']] as const) {
        const base = state.bases.find(candidate => candidate.id === id)
        if (base) Object.assign(base, { side, taken: state.time })
      }
      if (held) notePlan(state, world, { side: 'allies', kind: 'landing', base: 'lae', standing: 'held', why: 'For want of ships.', weighing: { ours: 5, theirs: 40, aircraft: 0, daylightHours: 0, go: false, why: '', wantsShips: true } })
      dayOfCarriers(state, world, 'allies')
      const force = state.taskForces.find(taskForce => taskForce.shipIds.includes('enterprise'))
      return force?.mission?.kind === 'retire' ? force.mission.base : undefined
    }
    expect(lying(false)).toBeUndefined()
    const to = lying(true)
    expect(to).toBeDefined()
    expect(distanceNmi(at(to!), at('lae'))).toBeLessThanOrEqual(CARRIERS_FROM_NMI)
  })

  it('keep to the ports of their own navy\'s command', () => {
    const state = createWar(world, '1941-12-08', 4)
    inPort(state, 'enterprise', 'pearl-harbor')
    // The only front is off Burma and Sumatra.
    for (const id of ['mergui', 'penang', 'sabang', 'victoria-point']) {
      const base = state.bases.find(candidate => candidate.id === id)!
      base.side = 'japan'
      base.taken = state.time
    }
    for (const base of state.bases) delete base.ashore
    dayOfCarriers(state, world, 'allies')
    const force = state.taskForces.find(taskForce => taskForce.shipIds.includes('enterprise'))
    const to = force?.mission?.kind === 'retire' ? force.mission.base : 'pearl-harbor'
    expect(['australia', 'newZealand', 'unitedStates']).toContain(world.data.bases[to]!.owners[0]!.navy)
  })
})
