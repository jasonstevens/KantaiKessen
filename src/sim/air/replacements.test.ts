import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { VETERAN_IN_ACTIONS, WORKING_UP_DAYS, dayOfReplacements, replacementRate, successor } from './replacements.ts'
import { rehome } from './flights.ts'
import { available, sawAction } from './squadrons.ts'
import type { Flight } from './types.ts'

const world = loadWorld()

function war(): SimState {
  return createWar(world, '1941-12-08', 4)
}

/** A squadron on a base of its own side that has supplies. */
function ashore(state: SimState, side: 'allies' | 'japan'): SimState['squadrons'][number] {
  return state.squadrons.find(squadron => squadron.side === side && squadron.strength >= 12 && 'baseId' in squadron.home && state.bases.some(base => 'baseId' in squadron.home && base.id === squadron.home.baseId && base.side === side && base.suppliesTons > 0))!
}

describe('replacements', () => {
  it('come faster to the Allies as the war goes on, and to Japan never as fast', () => {
    let last = 0
    for (const date of ['1941-12-08', '1942-08-01', '1943-08-01', '1944-08-01', '1945-08-01']) {
      const allies = replacementRate('allies', timeOfDate(date)).perDay
      expect(allies).toBeGreaterThanOrEqual(last)
      expect(replacementRate('japan', timeOfDate(date)).perDay).toBeLessThanOrEqual(allies)
      last = allies
    }
  })

  it('give every squadron the strength it began with to be brought back up to', () => {
    const state = war()
    for (const squadron of state.squadrons) expect(squadron.establishment).toBe(squadron.strength)
  })

  it('fill a squadron a little a day, never past its establishment', () => {
    const state = war()
    const squadron = ashore(state, 'japan')
    const establishment = squadron.strength
    squadron.strength = Math.floor(establishment / 2)
    const began = squadron.strength
    dayOfReplacements(state, world)
    expect(squadron.strength).toBeGreaterThan(began)
    expect(squadron.strength - began).toBeLessThanOrEqual(Math.max(1, Math.ceil(establishment * 0.1)))
    for (let day = 0; day < 60; day++) dayOfReplacements(state, world)
    expect(squadron.strength).toBe(establishment)
  })

  it('draw on what the side has made, and no more', () => {
    const state = war()
    for (const squadron of state.squadrons) if (squadron.side === 'japan') squadron.strength = Math.floor(squadron.strength / 2)
    const before = state.squadrons.filter(squadron => squadron.side === 'japan').reduce((sum, squadron) => sum + squadron.strength, 0)
    dayOfReplacements(state, world)
    const after = state.squadrons.filter(squadron => squadron.side === 'japan').reduce((sum, squadron) => sum + squadron.strength, 0)
    expect(after - before).toBeGreaterThan(0)
    expect(after - before).toBeLessThanOrEqual(replacementRate('japan', state.time).perDay)
  })

  it('keep what is not wanted, up to a month of it', () => {
    const state = war()
    // With no squadron there, nothing draws on it: any there is loses an aircraft now and then (`wear.ts`).
    state.squadrons = []
    for (let day = 0; day < 90; day++) dayOfReplacements(state, world)
    expect(state.airPool.allies).toBe(replacementRate('allies', state.time).perDay * 30)
  })

  it('leave a carrier her squadron where part of it came down ashore, and give her those first in port', () => {
    const state = war()
    const carrier = state.ships.find(ship => ship.base === 'pearl-harbor' && state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === ship.id && squadron.strength >= 12)) ?? state.ships.find(ship => state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === ship.id && squadron.strength >= 12 && squadron.side === 'allies'))!
    const force = state.taskForces.find(each => each.shipIds.includes(carrier.id))
    if (force) force.shipIds = force.shipIds.filter(id => id !== carrier.id)
    delete carrier.taskForceId
    delete carrier.laidUp
    carrier.base = 'pearl-harbor'
    const squadron = state.squadrons.find(each => 'shipId' in each.home && each.home.shipId === carrier.id && each.strength >= 12)!
    const full = squadron.strength
    // Nine are out, and their ship can take nobody when they are short of fuel.
    const flight: Flight = { id: state.nextId++, side: 'allies', mission: 'strike', parts: [{ squadronId: squadron.id, count: 9 }], home: { shipId: carrier.id }, phase: 'returning', position: { ...world.data.bases['pearl-harbor']!.position }, knots: 120, altitudeFt: 1000, enduranceEnds: state.time + 600 } as unknown as Flight
    rehome(state, flight, { baseId: 'pearl-harbor' })
    const stray = state.squadrons.find(each => each.id === flight.parts[0]!.squadronId)!
    expect([squadron.strength, squadron.establishment, stray.strength, stray.establishment]).toEqual([full - 9, full, 9, 0])
    state.airPool.allies = 0
    const before = squadron.strength + stray.strength
    dayOfReplacements(state, world)
    expect(squadron.strength).toBeGreaterThanOrEqual(before - 1)
    expect(state.squadrons.filter(each => each.name === squadron.name).reduce((sum, each) => sum + (each.establishment ?? 0), 0)).toBe(full)
    // One whose ship is lost belongs to the field.
    squadron.strength -= 9
    stray.strength = 9
    carrier.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Bombed' }
    state.squadrons = state.squadrons.filter(each => each !== squadron)
    state.airPool.allies = 0
    dayOfReplacements(state, world)
    expect(stray.establishment).toBeGreaterThanOrEqual(8)
  })

  it('reach no squadron on a base with the enemy ashore or without supplies', () => {
    const state = war()
    const squadron = ashore(state, 'allies')
    const base = state.bases.find(each => 'baseId' in squadron.home && each.id === squadron.home.baseId)!
    base.suppliesTons = 0
    squadron.strength = 1
    dayOfReplacements(state, world)
    expect(squadron.strength).toBe(1)
  })

  it('bring a squadron that is mostly new crews down to their experience', () => {
    const state = war()
    const squadron = ashore(state, 'japan')
    squadron.experience = 'veteran'
    squadron.strength = 1
    for (let day = 0; day < 60; day++) dayOfReplacements(state, world)
    expect(squadron.experience).toBe(replacementRate('japan', state.time).crews)
  })

  it('make green crews trained with time together, and trained crews veterans only by meeting the enemy', () => {
    const state = war()
    const squadron = ashore(state, 'allies')
    squadron.experience = 'green'
    for (let day = 0; day < 30; day++) dayOfReplacements(state, world)
    expect(squadron.experience).toBe('green')
    for (let day = 0; day < 400; day++) dayOfReplacements(state, world)
    expect(squadron.experience).toBe('trained')
    for (let day = 0; day < VETERAN_IN_ACTIONS; day++) {
      state.time += 86400
      sawAction(state, squadron)
      // A second fight the same day counts no more.
      sawAction(state, squadron)
      expect(squadron.experience).toBe('trained')
      dayOfReplacements(state, world)
    }
    expect(squadron.experience).toBe('veteran')
  })
})

describe('newer aircraft', () => {
  const data = world.data
  const at = (date: string): number => timeOfDate(date)

  it('follow every type on in its own work, from its own side, later than it', () => {
    for (const [id, aircraft] of Object.entries(data.aircraft)) {
      for (const date of ['1941-12-08', '1943-01-01', '1944-06-01', '1945-08-01']) {
        for (const deck of [false, true]) {
          const newer = successor(data, id, at(date), deck)
          if (newer === undefined) continue
          const next = data.aircraft[newer]!
          expect(next.role, `${id} to ${newer}`).toBe(aircraft.role)
          expect(next.from > aircraft.from && at(next.from) <= at(date), `${id} to ${newer}`).toBe(true)
          if (deck) expect(next.carrier, `${id} to ${newer}`).toBe(true)
        }
      }
    }
  })

  it('are none before their day, the newest after it, and only deck aircraft for a carrier', () => {
    expect(successor(data, 'f4f-4', at('1942-06-08'), true)).toBeUndefined()
    expect(successor(data, 'f4f-4', at('1943-03-01'), true)).toBeUndefined()
    expect(successor(data, 'f4f-4', at('1943-03-01'), false)).toBe('f4u-1')
    expect(successor(data, 'f4f-3', at('1943-09-01'), true)).toBe('f6f-3')
    expect(successor(data, 'a5m4', at('1942-01-01'), true)).toBe('a6m2')
  })

  it('reach a squadron from what its side has to spare, and keep it out of the line while it learns them', () => {
    const state = war()
    const squadron = state.squadrons.find(each => each.aircraft === 'a5m4' && 'baseId' in each.home)!
    const base = state.bases.find(each => 'baseId' in squadron.home && each.id === squadron.home.baseId)!
    base.suppliesTons = Math.max(base.suppliesTons, 1000)
    // Nothing is spare on the first day: what there is is kept for losses.
    dayOfReplacements(state, world)
    expect(squadron.aircraft).toBe('a5m4')
    let days = 0
    while (squadron.aircraft === 'a5m4' && days < 200) {
      state.time += 86400
      dayOfReplacements(state, world)
      days++
    }
    expect(squadron.aircraft).toBe('a6m2')
    expect(available(state, squadron)).toBe(0)
    expect(state.messages.some(message => message.kind === 'squadronReequipped' && message.side === 'japan')).toBe(true)
    state.time += WORKING_UP_DAYS * 86400
    expect(available(state, squadron)).toBe(squadron.strength)
  })
})
