import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { hasStrip, roomNow } from '../land/fields.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import type { Weighing } from './risk.ts'
import { dayOfSquadrons, hourOfSquadrons } from './squadrons.ts'

const world = loadWorld()
const at = (id: string) => world.data.bases[id]!.position
const baseOf = (state: SimState, id: string) => state.bases.find(base => base.id === id)!
/** One with the reach to ferry from Espiritu Santo to Guadalcanal, 557 miles. */
const FIGHTER = 'p-38g'
const REACH = world.data.aircraft[FIGHTER]!.radiusNmi * 1.8

/** A war of June 1942 with no aircraft at the Allies' fields but what a test puts there, Guadalcanal theirs and being fought for. */
function war(): SimState {
  const state = createWar(world, '1942-06-08', 6)
  state.squadrons = state.squadrons.filter(each => each.side === 'japan')
  state.flights = []
  const field = baseOf(state, 'guadalcanal')
  Object.assign(field, { side: 'allies', suppliesTons: 5000 })
  for (const each of field.fields!) each.open = true
  field.garrison = [{ unitId: 'us-1st-marine-division', men: 11_000 }]
  delete field.airfieldDamage
  state.contests = [{ side: 'allies', base: 'guadalcanal', role: 'defend', since: state.time, live: state.time }]
  return state
}
function put(state: SimState, baseId: string, count: number, name = `Fighters at ${baseId}`, aircraft = FIGHTER): number {
  const id = state.nextId++
  state.squadrons.push({ id, side: 'allies', name, aircraft, home: { baseId }, strength: count, establishment: count, experience: 'trained', servicing: [] })
  return id
}
const transfers = (state: SimState) => state.flights.filter(flight => flight.mission === 'transfer').map(flight => ({ from: (flight.home as { baseId: string }).baseId, to: (flight.transferTo as { baseId: string }).baseId }))
/** The Allies' fields for land aircraft that a fighter can't go straight to Guadalcanal from, nearest first. */
function fieldsBack(state: SimState): string[] {
  const fields = state.bases.filter(base => base.side === 'allies' && base.id !== 'guadalcanal' && world.data.bases[base.id]!.airfield?.land && hasStrip(base))
    .map(base => ({ id: base.id, nmi: distanceNmi(at(base.id), at('guadalcanal')) })).sort((a, b) => a.nmi - b.nmi)
  return fields.filter(each => each.nmi > REACH).map(each => each.id)
}
/** Every flight ordered is there. */
function arrive(state: SimState): void {
  for (const flight of state.flights) for (const part of flight.parts) state.squadrons.find(each => each.id === part.squadronId)!.home = { ...flight.transferTo! }
  state.flights = []
  state.time += SECONDS_PER_DAY
}
/** A strip of the side's own within a fighter's reach, whatever the war has built there. */
function strip(state: SimState, id: string): void {
  const base = baseOf(state, id)
  Object.assign(base, { side: 'allies', suppliesTons: 5000 })
  for (const field of base.fields!) field.open = true
}

/** The staff's moves at the hour it orders them. */
function morning(state: SimState): void {
  for (let hour = 0; hour < 24; hour++) {
    hourOfSquadrons(state, world)
    state.time += 3600
  }
}

describe('squadrons sent forward', () => {
  it('go to a strip finished at a base being fought for, from the nearest field within reach', () => {
    const state = war()
    strip(state, 'espiritu-santo')
    put(state, 'espiritu-santo', 24)
    dayOfSquadrons(state, world, 'allies')
    expect(transfers(state)).toEqual([{ from: 'espiritu-santo', to: 'guadalcanal' }])
    expect(state.plans.find(plan => plan.kind === 'airMove')?.base).toBe('guadalcanal')
    // A strip not yet finished is no field.
    const early = war()
    strip(early, 'espiritu-santo')
    put(early, 'espiritu-santo', 24)
    for (const field of baseOf(early, 'guadalcanal').fields!) field.open = false
    dayOfSquadrons(early, world, 'allies')
    expect(transfers(early).filter(each => each.to === 'guadalcanal')).toEqual([])
  })

  it('go as many as the field has room for, where a group is too large for it', () => {
    const large = war()
    strip(large, 'espiritu-santo')
    put(large, 'espiritu-santo', 300)
    dayOfSquadrons(large, world, 'allies')
    expect(large.flights.flatMap(flight => flight.parts.map(part => part.count))).toEqual([roomNow(world, baseOf(large, 'guadalcanal'))])
  })

  it('come up in hops from a harbour further back, which keeps twelve fighters, and are not kept at a stop', () => {
    const state = war()
    strip(state, 'espiritu-santo')
    let squadron: number | undefined
    let rear = ''
    for (const id of fieldsBack(state).filter(each => world.data.bases[each]!.port !== 'anchorage')) {
      state.squadrons = state.squadrons.filter(each => each.side === 'japan')
      state.flights = []
      state.plans = []
      rear = id
      squadron = put(state, id, 24, 'Far fighters')
      // A harbour behind the front keeps its twelve.
      put(state, id, 12, 'Rear fighters')
      dayOfSquadrons(state, world, 'allies')
      if (transfers(state).length > 0) break
    }
    expect(transfers(state)).toHaveLength(1)
    expect(transfers(state)[0]!.to).not.toBe('guadalcanal')
    for (let day = 0; day < 12 && (state.squadrons.find(each => each.id === squadron)!.home as { baseId: string }).baseId !== 'guadalcanal'; day++) {
      arrive(state)
      dayOfSquadrons(state, world, 'allies')
    }
    expect(state.squadrons.find(each => each.id === squadron)!.home).toEqual({ baseId: 'guadalcanal' })
    expect(state.squadrons.find(each => each.name === 'Rear fighters')!.home).toEqual({ baseId: rear })
  })

  it('are not sent to a field out of use, and leave one where the enemy ashore is the stronger', () => {
    const state = war()
    strip(state, 'espiritu-santo')
    put(state, 'espiritu-santo', 24)
    baseOf(state, 'guadalcanal').airfieldDamage = 0.7
    dayOfSquadrons(state, world, 'allies')
    expect(transfers(state).filter(each => each.to === 'guadalcanal')).toEqual([])

    const lost = war()
    strip(lost, 'espiritu-santo')
    put(lost, 'espiritu-santo', 24)
    put(lost, 'guadalcanal', 20)
    const field = baseOf(lost, 'guadalcanal')
    field.ashore = { side: 'japan', troops: [{ unitId: 'ija-18th-division', men: 20_000 }], since: lost.time, suppliesTons: 1000 }
    lost.estimates.allies.ashore.guadalcanal = { ...lost.estimates.allies.garrisons[Object.keys(lost.estimates.allies.garrisons)[0]!]!, men: 20_000 }
    dayOfSquadrons(lost, world, 'allies')
    expect(transfers(lost)).toEqual([{ from: 'guadalcanal', to: expect.not.stringMatching('guadalcanal') }])
  })

  it('are fighters with the reach for it, where a landing is held for the want of them', () => {
    const moved = (landing: string | undefined): unknown => {
      const state = war()
      state.contests = []
      strip(state, 'espiritu-santo')
      put(state, 'espiritu-santo', 24)
      put(state, 'espiritu-santo', 12, 'Bombers', 'b-17e')
      if (landing) state.plans = [{ id: 1, side: 'allies', kind: 'landing', base: landing, standing: 'held', why: '', weighing: { wantsAir: true } as Weighing, taskForceIds: [], since: state.time, renewed: state.time }]
      dayOfSquadrons(state, world, 'allies')
      return state.flights.filter(flight => flight.mission === 'transfer' && (flight.transferTo as { baseId: string }).baseId === 'guadalcanal').map(flight => flight.parts.map(part => state.squadrons.find(each => each.id === part.squadronId)!.aircraft))
    }
    // Buin is further from Guadalcanal than fighters are thought to hold the day at, and within these ones' reach of it.
    const nmi = distanceNmi(at('buin'), at('guadalcanal'))
    expect(nmi).toBeGreaterThan(170)
    expect(nmi).toBeLessThan(world.data.aircraft[FIGHTER]!.radiusNmi)
    expect(moved('buin')).toEqual([[FIGHTER]])
    expect(moved(undefined)).toEqual([])
    // Truk is out of their reach from anywhere.
    expect(moved('truk')).toEqual([])
  })

  it('go three a day at the most', () => {
    const many = war()
    strip(many, 'espiritu-santo')
    for (let each = 0; each < 8; each++) put(many, 'espiritu-santo', 10, `Fighters ${each}`)
    dayOfSquadrons(many, world, 'allies')
    expect(transfers(many)).toHaveLength(3)
  })

  it('are the player\'s own to move until the staff is given them', () => {
    const state = war()
    state.human = 'allies'
    strip(state, 'espiritu-santo')
    put(state, 'espiritu-santo', 24)
    morning(state)
    expect(transfers(state).filter(each => each.from === 'espiritu-santo')).toEqual([])
    expect(applyCommand(state, world, 'allies', { type: 'SetStaff', what: 'airMoves', on: true })).toEqual({ ok: true })
    morning(state)
    expect(transfers(state).some(each => each.from === 'espiritu-santo')).toBe(true)
  })
})

describe('flying boats', () => {
  /** Japan at Rabaul and nowhere nearer, Tulagi the Allies' with supplies and men, and boats at Espiritu Santo. */
  function patrols(count: number, tulagi = true): SimState {
    const state = war()
    for (const id of ['espiritu-santo', 'guadalcanal', ...(tulagi ? ['tulagi'] : [])]) Object.assign(baseOf(state, id), { side: 'allies', suppliesTons: 5000, garrison: [{ unitId: 'us-1st-marine-division', men: 2000 }] })
    put(state, 'espiritu-santo', count, 'Patrol squadron', 'pby-5')
    return state
  }

  it('go forward to a base near the enemy that none search from, a squadron at a time, and leave a few in the harbour behind', () => {
    const state = patrols(24)
    dayOfSquadrons(state, world, 'allies')
    expect(transfers(state)).toEqual([{ from: 'espiritu-santo', to: 'tulagi' }])
    expect(state.flights[0]!.parts[0]!.count).toBe(12)
    expect(state.plans.find(plan => plan.kind === 'airMove' && plan.base === 'tulagi')?.why).toContain('flying boats')
    // It has them now: no more go there.
    arrive(state)
    dayOfSquadrons(state, world, 'allies')
    expect(transfers(state).filter(each => each.to === 'tulagi')).toEqual([])
  })

  it('stay where so few are left that none could be spared', () => {
    const state = patrols(8)
    dayOfSquadrons(state, world, 'allies')
    expect(transfers(state)).toEqual([])
  })
})
