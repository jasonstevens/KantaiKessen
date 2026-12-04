import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { menOf } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { aims, dayOfTheatre, garrisonEstimate, hourOfMissions, staffRunsOperations } from './theatre.ts'

const world = loadWorld()

/** The war on its first day with the air war left out, played from one side or with no player. */
function war(human?: 'allies' | 'japan'): SimState {
  const state = createWar(world, '1941-12-08', 4)
  state.squadrons = []
  if (human) state.human = human
  return state
}

const missionsOf = (state: SimState, side: string): TaskForce[] => state.taskForces.filter(taskForce => taskForce.side === side && taskForce.mission !== undefined)

describe('the staff\'s aims', () => {
  it('are the bases the side took in history, still in the enemy\'s hands', () => {
    const state = war()
    const list = aims(state, world, 'japan')
    expect(list.length).toBeGreaterThan(5)
    for (const { base } of list) {
      expect(base.side).toBe('allies')
      expect(world.data.bases[base.id]!.owners.some((owner, index) => index > 0 && owner.side === 'japan')).toBe(true)
    }
    expect(list.map(each => each.base.id)).toContain('guam')
    // Nothing a year off is planned for yet.
    expect(list.map(each => each.base.id)).not.toContain('attu')
  })

  it('come in the order history took them', () => {
    const list = aims(war(), world, 'japan')
    for (let index = 1; index < list.length; index++) expect(list[index]!.due).toBeGreaterThanOrEqual(list[index - 1]!.due)
  })

  it('count a garrison from the formations on record there, each by its quality', () => {
    const start = timeOfDate('1941-12-08')
    const state = war()
    for (const base of state.bases) {
      const estimate = garrisonEstimate(world.data, base.id, base.side, start, start)
      expect(estimate).toBeLessThanOrEqual(menOf(base.garrison))
    }
    const manila = state.bases.find(base => base.id === 'manila')!
    const estimate = garrisonEstimate(world.data, 'manila', 'allies', start, start)
    expect(estimate).toBeGreaterThan(0)
    expect(estimate).toBeLessThan(menOf(manila.garrison))
  })
})

describe('the staff\'s operations', () => {
  it('are the other side\'s always, and the player\'s only when left to the staff', () => {
    const state = war('allies')
    expect(staffRunsOperations(state, 'japan')).toBe(true)
    expect(staffRunsOperations(state, 'allies')).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'SetStaff', what: 'operations', on: true })).toEqual({ ok: true })
    expect(staffRunsOperations(state, 'allies')).toBe(true)
  })

  it('launch landings with troops aboard on the first day, and leave the player\'s forces alone', () => {
    const state = war('allies')
    const before = state.taskForces.filter(taskForce => taskForce.side === 'allies').map(taskForce => ({ id: taskForce.id, route: taskForce.route.length }))
    dayOfTheatre(state, world)
    const landings = missionsOf(state, 'japan').filter(taskForce => taskForce.mission!.kind === 'invade')
    expect(landings.length).toBeGreaterThan(0)
    for (const taskForce of landings) {
      expect(menOf(taskForce.cargo?.troops ?? [])).toBeGreaterThan(0)
      expect(taskForce.staff).toBe(true)
      const mission = taskForce.mission as { base: string }
      expect(state.bases.find(base => base.id === mission.base)!.side).toBe('allies')
    }
    expect(missionsOf(state, 'allies')).toEqual([])
    expect(state.taskForces.filter(taskForce => taskForce.side === 'allies').map(taskForce => ({ id: taskForce.id, route: taskForce.route.length }))).toEqual(before)
  })

  it('send no more men than a base can spare, and enough for what each landing is thought to meet', () => {
    const state = war('allies')
    const start = state.startTime
    const held = new Map(state.bases.map(base => [base.id, menOf(base.garrison)]))
    dayOfTheatre(state, world)
    const bound = new Map<string, number>()
    for (const taskForce of missionsOf(state, 'japan')) {
      if (taskForce.mission!.kind !== 'invade') continue
      const base = (taskForce.mission as { base: string }).base
      bound.set(base, (bound.get(base) ?? 0) + menOf(taskForce.cargo?.troops ?? []))
    }
    for (const [base, men] of bound) expect(men).toBeGreaterThanOrEqual(Math.max(800, garrisonEstimate(world.data, base, 'allies', start, start)))
    for (const base of state.bases) expect(menOf(base.garrison)).toBeLessThanOrEqual(held.get(base.id)!)
  })

  it('mount a landing from several bases together where no one base has the men', () => {
    const state = war('allies')
    // Hong Kong alone is left to take, and long overdue, so the staff settles for the lesser odds: it is held by
    // more than any one base near it can send.
    state.time = timeOfDate('1942-02-01')
    for (const { base } of aims(state, world, 'japan')) if (base.id !== 'hong-kong') base.side = 'japan'
    // Only Formosa and Hainan have troops, and Formosa one division: neither has enough alone.
    for (const base of state.bases) if (base.side === 'japan' && base.id !== 'takao' && base.id !== 'samah') base.garrison = []
    const takao = state.bases.find(base => base.id === 'takao')!
    takao.garrison = takao.garrison.filter(each => each.unitId === 'ija-48th-division')
    dayOfTheatre(state, world)
    const forces = missionsOf(state, 'japan').filter(taskForce => taskForce.mission!.kind === 'invade' && (taskForce.mission as { base: string }).base === 'hong-kong')
    expect(forces.length).toBeGreaterThan(0)
    const homes = new Set(forces.map(taskForce => (taskForce.mission as { home: string }).home))
    expect(homes.size).toBe(forces.length)
    expect(homes.size).toBeGreaterThan(1)
    // Each base keeps men to hold it.
    for (const home of homes) expect(menOf(state.bases.find(base => base.id === home)!.garrison)).toBeGreaterThan(0)
    expect(forces.reduce((sum, taskForce) => sum + menOf(taskForce.cargo?.troops ?? []), 0)).toBeGreaterThanOrEqual(14_000 * 1.5)
  })

  it('land a force that has reached its beach even while it is in action', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const taskForce = missionsOf(state, 'japan').find(each => each.mission!.kind === 'invade')!
    const base = (taskForce.mission as { base: string }).base
    const at = world.data.bases[base]!.position
    taskForce.position = { lat: at.lat, lon: at.lon + 0.05 }
    state.engagements.push({ id: state.nextId++, taskForceIds: [taskForce.id], opened: state.time, at: { ...taskForce.position } })
    hourOfMissions(state, world)
    expect(taskForce.landing).toEqual({ base })
    // One still on its way is left to the battle.
    const other = missionsOf(state, 'japan').find(each => each.mission!.kind === 'invade' && each !== taskForce)!
    const route = other.route.length
    state.engagements.push({ id: state.nextId++, taskForceIds: [other.id], opened: state.time, at: { ...other.position } })
    hourOfMissions(state, world)
    expect(other.landing).toBeUndefined()
    expect(other.route.length).toBe(route)
  })

  it('take a landing force home once it has put everything ashore, with the fight still on', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const taskForce = missionsOf(state, 'japan').find(each => each.mission!.kind === 'invade')!
    const mission = taskForce.mission as { base: string; home: string }
    const base = state.bases.find(each => each.id === mission.base)!
    const at = world.data.bases[base.id]!.position
    taskForce.position = { lat: at.lat, lon: at.lon + 0.05 }
    taskForce.route = []
    // Its men are ashore and fighting, its stores landed.
    base.ashore = { side: 'japan', troops: taskForce.cargo!.troops, since: state.time, suppliesTons: 100 }
    taskForce.cargo = { ...taskForce.cargo!, troops: [], suppliesTons: 0 }
    hourOfMissions(state, world)
    expect(taskForce.mission).toEqual({ kind: 'retire', base: mission.home })
  })

  it('send escorts from a port nearby to join a landing force that sailed with no warship', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const group = missionsOf(state, 'japan').find(each => each.mission!.kind === 'escort')!
    expect(group).toBeDefined()
    const charge = state.taskForces.find(each => each.id === (group.mission as { taskForceId: number }).taskForceId)!
    expect(['invade', 'reinforce']).toContain(charge.mission!.kind)
    const before = charge.shipIds.length
    const escorts = [...group.shipIds]
    // Close up with their charge, they join it.
    group.position = { lat: charge.position.lat, lon: charge.position.lon + 0.1 }
    hourOfMissions(state, world)
    expect(state.taskForces).not.toContain(group)
    expect(charge.shipIds).toHaveLength(before + escorts.length)
    for (const id of escorts) expect(state.ships.find(ship => ship.id === id)!.taskForceId).toBe(charge.id)
  })

  it('send a landing force\'s escorts home if it is gone before they reach it', () => {
    const state = war('allies')
    dayOfTheatre(state, world)
    const group = missionsOf(state, 'japan').find(each => each.mission!.kind === 'escort')!
    const mission = group.mission as { taskForceId: number; home: string }
    state.taskForces.find(each => each.id === mission.taskForceId)!.mission = { kind: 'retire', base: mission.home }
    hourOfMissions(state, world)
    expect(group.mission).toEqual({ kind: 'retire', base: mission.home })
  })

  it('tell the player what the staff has ordered for their own side, as the staff\'s', () => {
    const state = war('japan')
    state.staff.operations = true
    dayOfTheatre(state, world)
    const orders = state.messages.filter(message => message.kind === 'staffOrder')
    expect(orders.length).toBeGreaterThan(0)
    for (const message of orders) {
      expect(message.side).toBe('japan')
      expect(message.staff).toBe(true)
    }
  })

  it('take bases over the first fortnight with nobody playing', () => {
    const state = war()
    const japanese = state.bases.filter(base => base.side === 'japan').length
    advanceSeconds(state, world, 14 * SECONDS_PER_DAY)
    expect(state.bases.filter(base => base.side === 'japan').length).toBeGreaterThan(japanese)
    // Forces that have done come home: none lies stopped at sea with a mission and nowhere to go, once the hour's
    // orders are out to those the day's planning has just taken in.
    hourOfMissions(state, world)
    for (const taskForce of state.taskForces) if (taskForce.mission?.kind === 'retire' && !taskForce.outOfFuel) expect(taskForce.route.length + (state.engagements.some(engagement => engagement.taskForceIds.includes(taskForce.id)) ? 1 : 0)).toBeGreaterThan(0)
  }, 120_000)
})

describe('a mission from the player', () => {
  /** Two destroyers out of Pearl Harbor, the player's. */
  function force(state: SimState): TaskForce {
    const ships = state.ships.filter(ship => ship.base === 'pearl-harbor' && ship.side === 'allies' && !ship.laidUp && world.data.classes[world.data.ships[ship.id]!.class]!.type === 'destroyer').slice(0, 2)
    expect(applyCommand(state, world, 'allies', { type: 'FormTaskForce', base: 'pearl-harbor', shipIds: ships.map(ship => ship.id), name: 'Scouts' })).toEqual({ ok: true })
    return state.taskForces.find(taskForce => taskForce.name === 'Scouts')!
  }

  it('to return to base is run by the staff until the ships are in port', () => {
    const state = war('allies')
    const taskForce = force(state)
    const ships = [...taskForce.shipIds]
    const pearl = world.data.bases['pearl-harbor']!.position
    taskForce.position = { lat: pearl.lat - 0.5, lon: pearl.lon - 0.5 }
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'truk' } })).toEqual({ ok: false, reason: 'That is not one of your bases.' })
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(taskForce.staff).toBe(true)
    hourOfMissions(state, world)
    expect(taskForce.route.length).toBeGreaterThan(0)
    expect(taskForce.speedKnots).toBeGreaterThan(0)
    advanceSeconds(state, world, 8 * 3600)
    expect(state.taskForces).not.toContain(taskForce)
    for (const id of ships) expect(state.ships.find(ship => ship.id === id)!.base).toBe('pearl-harbor')
  })

  it('is given up when the player takes command or orders a route', () => {
    const state = war('allies')
    const taskForce = force(state)
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: null })).toEqual({ ok: true })
    expect(taskForce.mission).toBeUndefined()
    expect(taskForce.staff).toBeUndefined()
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'retire', base: 'pearl-harbor' } })).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: { lat: 20, lon: -160 } })).toEqual({ ok: true })
    expect(taskForce.mission).toBeUndefined()
  })

  it('to intercept needs a contact the side holds, and steers for it', () => {
    const state = war('allies')
    const taskForce = force(state)
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'intercept', contactId: 999_999 } })).toEqual({ ok: false, reason: 'No such contact.' })
    advanceSeconds(state, world, 2 * SECONDS_PER_DAY)
    const contact = state.contacts.find(each => each.side === 'allies')
    if (!contact) return
    expect(applyCommand(state, world, 'allies', { type: 'SetMission', taskForceId: taskForce.id, mission: { kind: 'intercept', contactId: contact.id } })).toEqual({ ok: true })
    expect(taskForce.mission).toMatchObject({ kind: 'intercept', contactId: contact.id })
    expect(distanceNmi(taskForce.position, contact.position)).toBeGreaterThan(0)
  }, 60_000)
})
