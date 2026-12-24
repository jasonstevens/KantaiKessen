import { describe, expect, it } from 'vitest'
import { loadWorld } from '../world/testWorld.ts'
import { portSeen } from '../ai/estimate.ts'
import { ensureDamage, modelOf } from '../combat/damage/state.ts'
import { dayOfConvoys } from '../logistics/convoy.ts'
import { SECONDS_PER_DAY, dayOfSupply, newBase, repairDays, stockRoom } from '../logistics/supply.ts'
import type { BaseState, SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { buildView } from '../view.ts'
import { sideOf, timeOfDate } from './check.ts'
import { begunOn, grewSince, nextPort, portNow, recordNow, repairsAs } from './ports.ts'

const world = loadWorld()
const { data } = world
const opening = createWar(world, '1941-12-08', 1)
const growing = Object.entries(data.bases).filter(([, record]) => record.ports)
const DAY = SECONDS_PER_DAY

/** The war on a day with a base in a side's hands since a day. */
function held(id: string, side: BaseState['side'], since: string | undefined, today: number): { state: SimState; base: BaseState } {
  const state = structuredClone(opening)
  state.time = today
  const base = state.bases.find(each => each.id === id)!
  Object.assign(base, { side, oilTons: 0, suppliesTons: 0 })
  if (since !== undefined) base.taken = timeOfDate(since)
  return { state, base }
}

describe('a base that grew during the war', () => {
  it('has what the record gives it from the day it had it, and not the day before', () => {
    for (const [id, record] of growing) {
      for (const grown of record.ports!) {
        const side = sideOf(grown.navy)
        const from = timeOfDate(grown.from)
        expect(recordNow(record, { side }, from).port, id).toBe(grown.port)
        const before = recordNow(record, { side }, from - 1)
        expect(before === record || record.ports!.some(each => each !== grown && each.from < grown.from), id).toBe(true)
      }
    }
  })

  it('is what it was when the war opened in the other side\'s hands', () => {
    for (const [id, record] of growing) {
      for (const side of ['allies', 'japan'] as const) {
        if (record.ports!.some(grown => sideOf(grown.navy) === side)) continue
        expect(recordNow(record, { side }, timeOfDate('1945-08-01')), id).toBe(record)
      }
    }
  })

  it('takes as long after a late capture as it did in history, and is no sooner for an early one', () => {
    for (const [id, record] of growing) {
      for (const grown of record.ports!) {
        const side = sideOf(grown.navy)
        const from = timeOfDate(grown.from)
        const begun = timeOfDate(begunOn(record, grown)!)
        const late = begun + 100 * DAY
        const port = (taken: number, time: number): unknown => recordNow(record, { side, taken }, time)
        expect(port(late, from + 100 * DAY), id).toEqual(recordNow(record, { side }, from))
        if (from > begun) expect(port(late, from + 100 * DAY - 1), id).not.toEqual(recordNow(record, { side }, from))
        expect(port(begun - 100 * DAY, from - 1), id).toEqual(recordNow(record, { side }, from - 1))
      }
    }
  })

  it('says what it is to become next, and that it has when it does', () => {
    const record = data.bases['majuro']!
    const from = timeOfDate('1944-02-13')
    expect(nextPort(record, { side: 'allies' }, from - DAY)).toEqual({ port: 'fleetBase', time: from })
    expect(nextPort(record, { side: 'japan' }, from - DAY)).toBeUndefined()
    expect(nextPort(record, { side: 'allies' }, from)).toBeUndefined()
    expect(grewSince(record, { side: 'allies' }, from - DAY, from)).toBe('fleetBase')
    expect(grewSince(record, { side: 'allies' }, from, from + DAY)).toBeUndefined()
    const { state, base } = held('majuro', 'allies', '1944-01-31', from)
    dayOfSupply(state, world)
    const told = state.messages.filter(message => message.kind === 'baseGrown' && message.baseId === base.id)
    expect(told).toHaveLength(1)
    expect(told[0]).toMatchObject({ side: 'allies' })
    // The day it grows brings room and not a ton of stock.
    expect(base.oilTons).toBe(0)
  })

  it('has the room of a base for the fleet, and is stocked by convoys', () => {
    const { state, base } = held('majuro', 'allies', '1944-01-31', timeOfDate('1944-03-01'))
    base.garrison = []
    expect(stockRoom(state, data, base).oilTons).toBeGreaterThan(100_000)
    const oilFor = (id: string): number => state.taskForces.reduce((sum, force) => sum + (force.convoy?.to === id ? force.cargo?.oilTons ?? 0 : 0), 0)
    const from = state.bases.find(each => each.id === 'pearl-harbor')!
    // Nobody else is short, so the day's convoys show whether this one is asked for.
    for (const each of state.bases) if (each !== base && each.side === 'allies') Object.assign(each, { oilTons: 5_000_000, suppliesTons: 5_000_000 })
    from.shipping = { ...from.shipping, ...Object.fromEntries(Object.entries(data.classes).filter(([, each]) => each.type === 'oiler').slice(0, 1).map(([id]) => [id, 6])) }
    const tanks = from.oilTons
    dayOfConvoys(state, world)
    expect(oilFor(base.id)).toBeGreaterThan(0)
    const sources = state.bases.filter(each => each.side === 'allies' && each !== base).reduce((sum, each) => sum + 5_000_000 - each.oilTons, 0)
    expect(sources).toBeGreaterThanOrEqual(oilFor(base.id))
    expect(tanks).toBe(5_000_000)
  })

  it('opens a later war with the stocks of the port it had grown to', () => {
    expect(newBase(data, 'majuro', 'allies', timeOfDate('1944-06-06')).oilTons).toBeGreaterThan(newBase(data, 'majuro', 'allies', timeOfDate('1944-02-01')).oilTons)
  })

  it('repairs no better than its docks and repair ships did', () => {
    const at = (id: string, day: string) => recordNow(data.bases[id]!, { side: sideOf(data.bases[id]!.ports![0]!.navy) }, timeOfDate(day))
    expect(repairsAs(at('majuro', '1944-05-01'))).toBe('harbour')
    expect(repairsAs(at('manus', '1944-09-10'))).toBe('harbour')
    expect(repairsAs(at('manus', '1944-11-01'))).toBe('fleetBase')
    expect(repairsAs(at('tawi-tawi', '1944-06-01'))).toBe('anchorage')
  })

  it('never repairs a ship slower for having grown', () => {
    const state = structuredClone(opening)
    const ship = state.ships.find(each => each.id === 'enterprise')!
    ensureDamage(ship, modelOf(data, ship.id)!.model).opened = 2
    for (const [id, record] of growing) {
      const side = sideOf(record.ports![0]!.navy)
      Object.assign(state.bases.find(each => each.id === id)!, { side })
      const days = ['1942-06-01', ...record.ports!.map(grown => grown.from)].map(day => {
        state.time = timeOfDate(day)
        return repairDays(state, world, ship, id)
      })
      expect(days.every((each, index) => index === 0 || each <= days[index - 1]!), `${id}: ${days.join(', ')}`).toBe(true)
    }
  })

  it('is no more than it was to an enemy who has not looked into it since', () => {
    const { state, base } = held('majuro', 'allies', '1944-01-31', timeOfDate('1944-03-01'))
    expect(portNow(data, base, state.time)).toBe('fleetBase')
    expect(portSeen(state, world, 'allies', base)).toBe('fleetBase')
    expect(portSeen(state, world, 'japan', base)).toBe('anchorage')
    const seen = buildView(state, world, 'japan').bases.find(each => each.id === base.id)!
    expect(seen.port).toBe('anchorage')
    expect(seen).not.toHaveProperty('grows')
    expect(seen).not.toHaveProperty('repairs')
    state.estimates.japan.looks[base.id] = [{ id: 1, baseId: base.id, time: state.time - 30 * DAY, types: {} } as never]
    expect(portSeen(state, world, 'japan', base)).toBe('anchorage')
    state.estimates.japan.looks[base.id] = [{ id: 1, baseId: base.id, time: state.time - DAY, types: {} } as never]
    expect(portSeen(state, world, 'japan', base)).toBe('fleetBase')
  })
})
