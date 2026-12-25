import { describe, expect, it } from 'vitest'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfConvoys, hourOfConvoys, hourOfUnloading } from './convoy.ts'
import { classOf } from './fuel.ts'
import { comingTo, roomAhead, shipsFor } from './roomAhead.ts'
import { dailyUse, stockRoom, suppliesRoom } from './supply.ts'

const world = loadWorld()
const war = (): SimState => createWar(world, '1942-06-08', 1)
const baseOf = (state: SimState, id: string): SimState['bases'][number] => state.bases.find(base => base.id === id)!

describe('the room a base will have', () => {
  it('is what it holds and what is at sea for it, less what it uses on the way', () => {
    const state = war()
    const rabaul = baseOf(state, 'rabaul')
    const room = suppliesRoom(state, world.data, world.data.bases.rabaul, rabaul)
    rabaul.suppliesTons = room - 1000
    const now = roomAhead(state, world, rabaul, 'supplies', 0, 0)
    expect(now).toBeCloseTo(1000)
    expect(roomAhead(state, world, rabaul, 'supplies', 400, 0)).toBeCloseTo(600)
    expect(roomAhead(state, world, rabaul, 'supplies', 400, 10)).toBeCloseTo(600 + 10 * (dailyUse(state, world.data, rabaul) - (world.data.bases.rabaul!.suppliesPerDay ?? 0)))
    // However long the way, no more than it can hold.
    expect(roomAhead(state, world, rabaul, 'supplies', 0, 1e6)).toBeLessThanOrEqual(room)
  })

  it('counts what the ships lying there want to fill their tanks', () => {
    const state = war()
    const truk = baseOf(state, 'truk')
    for (const ship of state.ships) if (ship.base === 'truk') ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    truk.oilTons = stockRoom(state, world.data, truk).oilTons
    expect(roomAhead(state, world, truk, 'oil', 0, 0)).toBe(0)
    state.ships.find(ship => ship.base === 'truk' && !ship.sunk && !ship.elsewhere)!.fuelTons -= 100
    expect(roomAhead(state, world, truk, 'oil', 0, 0)).toBeCloseTo(100)
  })

  it('is filled by the biggest ships a load fills, or the smallest that carries it, and not by the troopships', () => {
    const lying = { 'attack-transport': 5, 'c2-cargo-ship': 5, 'empire-cargo-ship': 5 }
    const of = (room: number): ReturnType<typeof shipsFor> => shipsFor(world.data, lying, 'supplies', { need: 50_000, room, spare: 1e6, most: 10, needsNmi: 2000 })
    expect(of(40_000)).toEqual({ classId: 'empire-cargo-ship', ships: 4, tons: 38_000 })
    expect(of(6000)).toEqual({ classId: 'c2-cargo-ship', ships: 1, tons: 4895 })
    expect(of(2000)).toEqual({ classId: 'c2-cargo-ship', ships: 1, tons: 2000 })
    expect(of(0)).toBeUndefined()
    expect(shipsFor(world.data, { 'attack-transport': 5 }, 'supplies', { need: 2000, room: 2000, spare: 1e6, most: 10, needsNmi: 2000 })?.classId).toBe('attack-transport')
  })

  it('is all the staff loads for, so that none of its convoys comes with more than there is room for', () => {
    const state = war()
    state.time = Math.ceil(state.time / SECONDS_PER_DAY) * SECONDS_PER_DAY
    dayOfConvoys(state, world)
    const convoys = state.taskForces.filter(taskForce => taskForce.staff && taskForce.convoy && !taskForce.convoy.trade)
    expect(convoys.length).toBeGreaterThan(0)
    for (const side of ['allies', 'japan'] as const) for (const kind of ['oil', 'supplies'] as const) {
      for (const [id, tons] of comingTo(state, side, kind)) {
        const base = baseOf(state, id)
        const room = kind === 'oil' ? stockRoom(state, world.data, base).oilTons - base.oilTons : suppliesRoom(state, world.data, world.data.bases[id], base) - base.suppliesTons
        // Forty days is longer than any convoy is at sea.
        expect(tons).toBeLessThanOrEqual(room + 40 * dailyUse(state, world.data, base) + 1)
      }
    }
  })

  it('leaves the oil that is over the tanks in the ships, which take it home', () => {
    const state = war()
    state.time = Math.ceil(state.time / SECONDS_PER_DAY) * SECONDS_PER_DAY
    for (const base of state.bases) if (base.id !== 'rabaul') base.oilTons = Math.max(base.oilTons, 1e6)
    const rabaul = baseOf(state, 'rabaul')
    rabaul.oilTons = 0
    dayOfConvoys(state, world)
    const convoy = state.taskForces.find(taskForce => taskForce.convoy?.to === 'rabaul' && (taskForce.cargo?.oilTons ?? 0) > 0)!
    const loaded = convoy.cargo!.oilTons
    const room = stockRoom(state, world.data, rabaul).oilTons
    rabaul.oilTons = room - 500
    // It lies off: its ships are not to wait inside (`harbours.ts`).
    rabaul.shunned = state.time
    convoy.position = { ...world.data.bases.rabaul!.position }
    convoy.route = []
    hourOfConvoys(state, world)
    expect(convoy.unloading).toEqual({ base: 'rabaul' })
    for (let hour = 0; hour < 24 && convoy.unloading; hour++) hourOfUnloading(state, world)
    expect(rabaul.oilTons).toBeCloseTo(room)
    expect(convoy.cargo!.oilTons).toBeCloseTo(loaded - 500)
    expect(state.messages.find(message => message.kind === 'landingOver')?.detail).toContain('the tanks are full')
    rabaul.oilTons = room
    hourOfConvoys(state, world)
    expect(convoy.convoy!.back ?? convoy.convoy!.topUp).toBe(true)
  })
})
