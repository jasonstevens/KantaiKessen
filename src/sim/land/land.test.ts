import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { classOf } from '../logistics/fuel.ts'
import { hourOfFlotillas, moveFlotillas } from '../logistics/flotilla.ts'
import { menOf, strengthOf } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfOrdersAshore } from '../ai/ashore.ts'
import { dayOfEstimates } from '../ai/estimate.ts'
import { dayOfLand, hourOfLandings } from './invasion.ts'

const world = loadWorld()

function war(): SimState {
  const state = createWar(world, '1941-12-08', 4)
  state.squadrons = state.squadrons.filter(squadron => 'baseId' in squadron.home && squadron.home.baseId === 'rabaul')
  return state
}

/** A day ashore: each side's men have their orders, by what the staff has learnt, and then the fight is settled. */
function dayAshore(state: SimState): void {
  dayOfOrdersAshore(state, world)
  dayOfLand(state, world)
  dayOfEstimates(state, world)
  state.time += 86_400
}

const baseOf = (state: SimState, id: string): SimState['bases'][number] => state.bases.find(base => base.id === id)!

/** The Sakaguchi Detachment in three transports from Palau, put down off a base. */
function invaders(state: SimState, off: string): TaskForce {
  expect(applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'palau', shipIds: [], name: 'Invasion force', loading: { merchants: { 'japanese-transport': 3 }, units: ['ija-sakaguchi-detachment-56th-infantry-group'], suppliesTons: 3000 } })).toEqual({ ok: true })
  const taskForce = state.taskForces.find(each => each.name === 'Invasion force')!
  const at = world.data.bases[off]!.position
  taskForce.position = { lat: at.lat, lon: at.lon + 0.05 }
  return taskForce
}

describe('troops', () => {
  it('are worth their men by their formation\'s quality, a regular counting one', () => {
    const regular = Object.entries(world.data.groundUnits).find(([, unit]) => unit.quality === undefined)!
    const raw = Object.entries(world.data.groundUnits).find(([, unit]) => unit.quality !== undefined && unit.quality < 1)!
    expect(strengthOf(world.data, [{ unitId: regular[0], men: 1000 }])).toBe(1000)
    expect(strengthOf(world.data, [{ unitId: raw[0], men: 1000 }])).toBeCloseTo(1000 * raw[1].quality!)
    expect(strengthOf(world.data, [{ unitId: regular[0], men: 1000 }, { unitId: raw[0], men: 1000 }])).toBeLessThan(2000)
  })
})

describe('a landing', () => {
  it('needs troops, and a task force lying off an enemy base', () => {
    const state = war()
    const taskForce = invaders(state, 'rabaul')
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: taskForce.id, base: 'yokosuka' })).toEqual({ ok: false, reason: 'That base is yours: enter port to put troops ashore there.' })
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: taskForce.id, base: 'port-moresby' })).toEqual({ ok: false, reason: 'The task force must be within 10 nautical miles of the base to land.' })
    taskForce.cargo!.troops = []
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: taskForce.id, base: 'rabaul' })).toEqual({ ok: false, reason: 'The task force carries no troops.' })
  })

  it('takes a base nobody holds as soon as the first wave is ashore', () => {
    const state = war()
    const empty = state.bases.find(base => base.side === 'allies' && base.garrison.length === 0 && !state.ships.some(ship => ship.base === base.id))!
    const taskForce = invaders(state, empty.id)
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: taskForce.id, base: empty.id })).toEqual({ ok: true })
    hourOfLandings(state, world)
    expect(empty.side).toBe('japan')
    expect(menOf(empty.garrison)).toBeGreaterThan(0)
    expect(state.messages.some(message => message.kind === 'baseCaptured' && message.side === 'japan' && message.baseId === empty.id)).toBe(true)
    expect(state.messages.some(message => message.kind === 'baseLost' && message.side === 'allies' && message.baseId === empty.id)).toBe(true)
    // The rest walk ashore.
    for (let hour = 0; hour < 12; hour++) hourOfLandings(state, world)
    expect(menOf(empty.garrison)).toBe(world.data.groundUnits['ija-sakaguchi-detachment-56th-infantry-group']!.men)
    expect(taskForce.landing).toBeUndefined()
  })

  it('fights a garrison a day at a time, and the base and what was in it go to the winner', () => {
    const state = war()
    const rabaul = baseOf(state, 'rabaul')
    const defenders = menOf(rabaul.garrison)
    const cruiser = state.ships.find(ship => ship.side === 'allies' && ship.base !== undefined && !ship.laidUp && classOf(world.data, ship.id)?.type === 'lightCruiser')!
    const hulk = state.ships.find(ship => ship.side === 'allies' && ship.base !== undefined && ship !== cruiser && classOf(world.data, ship.id)?.type === 'destroyer')!
    cruiser.base = 'rabaul'
    hulk.base = 'rabaul'
    hulk.laidUp = { until: state.time + 1e9, why: 'In dock' }
    expect(state.squadrons.length).toBeGreaterThan(0)
    const taskForce = invaders(state, 'rabaul')
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: taskForce.id, base: 'rabaul' })).toEqual({ ok: true })
    for (let hour = 0; hour < 12; hour++) hourOfLandings(state, world)
    expect(rabaul.side).toBe('allies')
    const ashore = menOf(rabaul.ashore!.troops)
    expect(ashore).toBeGreaterThan(4500)
    expect(ashore).toBeLessThan(world.data.groundUnits['ija-sakaguchi-detachment-56th-infantry-group']!.men)
    expect(rabaul.ashore!.suppliesTons).toBeGreaterThan(1000)
    dayAshore(state)
    expect(menOf(rabaul.garrison)).toBeLessThan(defenders)
    expect(menOf(rabaul.ashore!.troops)).toBeLessThan(ashore)
    for (let day = 0; day < 40 && rabaul.side === 'allies'; day++) dayAshore(state)
    expect(rabaul.side).toBe('japan')
    expect(rabaul.ashore).toBeUndefined()
    expect(rabaul.garrison.map(each => each.unitId)).toEqual(['ija-sakaguchi-detachment-56th-infantry-group'])
    expect(hulk.sunk?.how).toBe('Scuttled at Rabaul')
    const fled = state.taskForces.find(each => each.shipIds.includes(cruiser.id))!
    expect(fled.name).toBe('Ships from Rabaul')
    expect(fled.route.length).toBeGreaterThan(0)
    expect(state.squadrons).toEqual([])
  })

  it('is thrown back when it is too weak', () => {
    const state = war()
    const rabaul = baseOf(state, 'rabaul')
    const taskForce = invaders(state, 'rabaul')
    taskForce.cargo!.troops[0]!.men = 300
    expect(applyCommand(state, world, 'japan', { type: 'Land', taskForceId: taskForce.id, base: 'rabaul' })).toEqual({ ok: true })
    hourOfLandings(state, world)
    expect(rabaul.ashore).toBeDefined()
    for (let day = 0; day < 40 && rabaul.ashore; day++) dayAshore(state)
    expect(rabaul.ashore).toBeUndefined()
    expect(rabaul.side).toBe('allies')
    expect(state.messages.some(message => message.kind === 'landingFought' && message.side === 'allies' && message.baseId === 'rabaul')).toBe(true)
    // Too few to attack after their first day, they held where they were, and the garrison came out to finish them.
    // Each side is told what weighed on the fight, in its own words.
    expect(state.messages.find(message => message.kind === 'landingFought' && message.side === 'allies')?.detail).toContain("The enemy's troops ashore were dug in (×1.5).")
    expect(state.messages.find(message => message.kind === 'landingFought' && message.side === 'japan')?.detail).toContain('Our troops ashore were dug in (×1.5).')
  })
})

describe('flotillas', () => {
  it('go from base to base within their craft\'s reach, with supplies, and no further', () => {
    const state = war()
    const neighbours = (id: string): { base: SimState['bases'][number]; nmi: number }[] =>
      state.bases.filter(base => base.side === 'japan' && base.id !== id).map(base => ({ base, nmi: distanceNmi(world.data.bases[id]!.position, world.data.bases[base.id]!.position) })).sort((a, b) => a.nmi - b.nmi)
    // A flotilla that can carry something, with another of its side's bases well inside its craft's reach.
    const flotilla = state.flotillas.find(each => each.side === 'japan' && each.base !== undefined && world.data.craft[each.craft]?.carries?.cargoTons !== undefined && neighbours(each.base)[0]!.nmi < world.data.craft[each.craft]!.enduranceNmi / 2)!
    const craft = world.data.craft[flotilla.craft]!
    const from = baseOf(state, flotilla.base!)
    const others = neighbours(from.id)
    const far = others.at(-1)!
    expect(applyCommand(state, world, 'japan', { type: 'MoveFlotilla', flotillaId: flotilla.id, base: far.base.id })).toMatchObject({ ok: false })
    const near = others[0]!
    expect(near.nmi).toBeLessThan(craft.enduranceNmi / 2)
    from.suppliesTons = 5000
    const before = near.base.suppliesTons
    expect(applyCommand(state, world, 'japan', { type: 'MoveFlotilla', flotillaId: flotilla.id, base: near.base.id, suppliesTons: 1e6 })).toEqual({ ok: true })
    const load = craft.carries!.cargoTons! * flotilla.count
    expect(from.suppliesTons).toBe(5000 - load)
    expect(flotilla.base).toBeUndefined()
    for (let hour = 0; hour < 400 && flotilla.sea; hour++) moveFlotillas(state, world, 3600)
    expect(flotilla.base).toBe(near.base.id)
    expect(near.base.suppliesTons).toBe(before + load)
  })

  it('of torpedo boats attack what comes near their base by night', () => {
    const state = war()
    const boats = state.flotillas.find(each => each.craft === 'elco-pt-boat' && each.base === 'manila')!
    const taskForce = invaders(state, 'manila')
    const at = world.data.bases.manila!.position
    state.time = Math.ceil(state.time / 3600) * 3600
    while (lightAt(state.time, at).daylight >= 0.5) state.time += 3600
    for (let hour = 0; hour < 40 && !state.messages.some(message => message.kind === 'flotillaAttacked'); hour++) hourOfFlotillas(state, world)
    expect(state.messages.some(message => message.kind === 'flotillaAttacked' && message.side === 'allies')).toBe(true)
    expect(state.messages.some(message => message.kind === 'flotillaAttacked' && message.side === 'japan' && message.taskForceId === taskForce.id)).toBe(true)
    expect(boats.count).toBeLessThanOrEqual(6)
  })

  it('left without their task force make the nearest base, or are lost', () => {
    const state = war()
    const flotilla = state.flotillas.find(each => each.craft === 'daihatsu' && each.base !== undefined)!
    const home = flotilla.base!
    delete flotilla.base
    flotilla.taskForceId = 999_999
    hourOfFlotillas(state, world)
    expect(flotilla.taskForceId).toBeUndefined()
    expect(state.flotillas.includes(flotilla) ? flotilla.base !== undefined : true).toBe(true)
    expect(home).toBeDefined()
  })
})
