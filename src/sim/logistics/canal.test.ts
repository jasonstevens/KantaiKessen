import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeOfDate } from '../data/check.ts'
import type { ShipState, SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { findRoute, routeLengthNmi } from '../world/pathfinding.ts'
import { loadWorld } from '../world/testWorld.ts'
import { HORN_DAYS, HORN_EDGE, canalArrival, canalBaseId, canalChoice, hitLocks, hourOfCanal, recallByCanal, shutDays } from './canal.ts'
import { dayOfRecalls } from './recall.ts'

const world = loadWorld()
const { data } = world
const DAY = 86400
const BALBOA = canalBaseId(data)!

function war(): SimState {
  const state = createWar(world, '1941-12-08', 5)
  state.human = 'allies'
  return state
}

/** A ship still to come through the canal with no day of passage on record: found by the rule, not by name. */
function workedOut(state: SimState): ShipState {
  return state.ships.find(ship => ship.elsewhere?.arrives?.through === 'canal' && data.ships[ship.id]?.canal?.date === undefined && data.ships[ship.id]?.joins !== undefined)!
}

describe('the Panama Canal', () => {
  it('is held at Balboa, a base of the data', () => {
    expect(BALBOA).toBe('balboa')
  })

  it('shuts for two weeks for a hit, longer with more, and six months once the lake is drained', () => {
    expect(shutDays(0)).toBe(0)
    expect(shutDays(1)).toBe(14)
    expect(shutDays(4)).toBeGreaterThan(shutDays(2))
    expect(shutDays(12)).toBe(180)
    expect(shutDays(40)).toBe(180)
  })

  it('has a ship due through it wait up to the days round Cape Horn, and go round past them', () => {
    expect(canalChoice(0)).toBe('come')
    expect(canalChoice((HORN_DAYS - 1) * DAY)).toBe('wait')
    expect(canalChoice(HORN_DAYS * DAY)).toBe('wait')
    expect(canalChoice((HORN_DAYS + 1) * DAY)).toBe('horn')
  })

  it('works a ship\'s day at Balboa back from her joining, at her cruising speed by sea', () => {
    const state = war()
    const ship = workedOut(state)
    const record = data.ships[ship.id]!
    const joins = record.joins!
    const from = data.bases[BALBOA]!.position
    const to = data.bases[joins.base]!.position
    const nmi = routeLengthNmi(from, findRoute(world.mask, from, to)!)
    const expected = timeOfDate(joins.date) - Math.round((nmi / data.classes[record.class]!.fuel.atKnots) * 3600)
    expect(canalArrival(world, record, { time: timeOfDate(joins.date), base: joins.base }, new Map())).toBe(expected)
    expect(ship.elsewhere?.arrives?.time).toBe(Math.max(state.startTime + 3600, expected))
  })

  it('takes a ship\'s day of passage where it is on record', () => {
    const [id, record] = Object.entries(data.ships).find(([, each]) => each.canal?.date !== undefined && each.joins !== undefined)!
    const time = canalArrival(world, record, { time: timeOfDate(record.joins!.date), base: record.joins!.base }, new Map())
    expect(time, id).toBe(timeOfDate(record.canal!.date!))
  })

  it('brings a ship onto the chart at Balboa on her day, bound for her base under the staff', () => {
    const state = war()
    const ship = workedOut(state)
    const bound = ship.elsewhere!.arrives!.base
    state.time = ship.elsewhere!.arrives!.time
    hourOfCanal(state, world)
    expect(ship.elsewhere).toBeUndefined()
    const force = state.taskForces.find(each => each.shipIds.includes(ship.id))!
    expect(force.staff).toBe(true)
    expect(force.mission).toEqual({ kind: 'retire', base: bound })
    expect(force.position).toEqual(data.bases[BALBOA]!.position)
    expect(force.route.length).toBeGreaterThan(0)
  })

  it('has her wait while it is shut a little, and go round Cape Horn while it is shut long', () => {
    const state = war()
    const balboa = state.bases.find(base => base.id === BALBOA)!
    const ship = workedOut(state)
    const due = ship.elsewhere!.arrives!.time
    state.time = due
    hitLocks(state, world, balboa, 1)
    hourOfCanal(state, world)
    expect(ship.elsewhere?.arrives?.through).toBe('canal')
    expect(ship.elsewhere?.arrives?.time).toBe(balboa.canalShut!.until)

    hitLocks(state, world, balboa, 11)
    state.time = ship.elsewhere!.arrives!.time
    hourOfCanal(state, world)
    expect(ship.elsewhere?.arrives?.through).toBe('horn')
    const round = state.time + HORN_DAYS * DAY
    expect(ship.elsewhere?.arrives?.time).toBe(round)
    state.time = round
    hourOfCanal(state, world)
    const force = state.taskForces.find(each => each.shipIds.includes(ship.id))!
    expect(force.position).toEqual(HORN_EDGE)
    expect(force.route.length).toBeGreaterThan(0)
  })

  it('opens again by itself, and says so', () => {
    const state = war()
    const balboa = state.bases.find(base => base.id === BALBOA)!
    hitLocks(state, world, balboa, 2)
    expect(state.messages.at(-1)?.kind).toBe('canalShut')
    state.time = balboa.canalShut!.until
    hourOfCanal(state, world)
    expect(balboa.canalShut).toBeUndefined()
    expect(state.messages.some(message => message.kind === 'canalOpen')).toBe(true)
  })

  it('sends a recalled American ship to Balboa, through the canal there, or round the Horn while it is shut', () => {
    const state = war()
    const ship = state.ships.find(each => each.base === 'pearl-harbor' && !each.laidUp && data.ships[each.id]?.navy === 'unitedStates')!
    expect(recallByCanal(state, world, ship)).toBe(true)
    const force = state.taskForces.find(each => each.shipIds.includes(ship.id))!
    expect(force.mission).toEqual({ kind: 'retire', base: BALBOA })

    const there = state.ships.find(each => each.base === 'pearl-harbor' && !each.laidUp && each !== ship && data.ships[each.id]?.navy === 'unitedStates')!
    there.base = BALBOA
    expect(recallByCanal(state, world, there)).toBe(false)
    hitLocks(state, world, state.bases.find(base => base.id === BALBOA)!, 12)
    expect(recallByCanal(state, world, there)).toBe(true)
    const leaving = state.taskForces.find(each => each.shipIds.includes(there.id))!
    expect(leaving.mission).toEqual({ kind: 'leave', at: HORN_EDGE, by: 'round Cape Horn' })
  })

  it('withdraws a recalled ship at Balboa through the canal on her day', () => {
    const state = war()
    // No American ship's record has her recalled yet: one is given a day here.
    const ship = state.ships.find(each => each.base === 'pearl-harbor' && data.ships[each.id]?.navy === 'unitedStates')!
    const leaves = '1942-03-01'
    const recalled = { ...world, data: { ...data, ships: { ...data.ships, [ship.id]: { ...data.ships[ship.id]!, leaves } } } }
    if (ship.taskForceId !== undefined) {
      const taskForce = state.taskForces.find(each => each.id === ship.taskForceId)!
      taskForce.shipIds = taskForce.shipIds.filter(each => each !== ship.id)
      delete ship.taskForceId
    }
    ship.base = BALBOA
    delete ship.laidUp
    state.time = timeOfDate(leaves)
    dayOfRecalls(state, recalled)
    expect(ship.elsewhere?.where).toBe('withdrawn from the theatre')
    expect(state.messages.some(message => message.kind === 'shipWithdrawn' && message.shipId === ship.id && message.detail === 'through the Panama Canal')).toBe(true)
  })

  it('has locks only at Balboa to bomb', () => {
    const state = war()
    state.human = 'japan'
    const result = applyCommand(state, world, 'japan', { type: 'OrderBaseAttack', squadrons: [], baseId: 'pearl-harbor', what: 'locks' })
    expect(result.ok).toBe(false)
  })
})
