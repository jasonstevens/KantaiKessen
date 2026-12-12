import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { checkData, sideOf, timeOfDate } from '../data/check.ts'
import type { GameData } from '../data/schema.ts'
import type { ShipState, SimState } from '../state.ts'
import { buildView } from '../view.ts'
import { createWar, updateShips } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { formTaskForce } from './convoy.ts'
import { classOf } from './fuel.ts'
import { syncRebuilds } from './rebuild.ts'
import { hourOfRefits, refitDue, refittedBy } from './refit.ts'

const world = loadWorld()
const { data } = world

/** An Allied ship of the data with a refit, and that refit (the orders below are the Allies'): found by the rule, not by name. */
const [shipId, line] = Object.entries(data.ships).filter(([, ship]) => sideOf(ship.navy) === 'allies').flatMap(([id, ship]) => (ship.refits ?? []).map(each => [id, each] as const))[0]!
const navy = data.ships[shipId]!.navy

function war(human: 'allies' | 'japan'): SimState {
  const state = createWar(world, '1941-12-08', 3)
  state.human = human
  return state
}

/** A base of the ship's side, with a yard or without. */
function baseOf(state: SimState, ship: ShipState, yard: boolean): string {
  const id = Object.entries(data.bases).find(([each, base]) => (base.port === 'fleetBase') === yard && state.bases.some(held => held.id === each && held.side === ship.side && !held.ashore))?.[0]
  return id!
}

/** The ship lying in a port, on a day. */
function lying(state: SimState, base: string, date: string): ShipState {
  syncRebuilds(state, world)
  const ship = state.ships.find(each => each.id === shipId)!
  if (ship.taskForceId !== undefined) {
    const taskForce = state.taskForces.find(each => each.id === ship.taskForceId)!
    taskForce.shipIds = taskForce.shipIds.filter(each => each !== shipId)
    delete ship.taskForceId
  }
  delete ship.elsewhere
  delete ship.laidUp
  ship.base = base
  state.time = timeOfDate(date)
  return ship
}

/** Runs the yard's clock on to the ship's day out. */
function comeOut(state: SimState, ship: ShipState): void {
  state.time = ship.refitting!.until
  updateShips(state, data)
  hourOfRefits(state, world)
}

const dayBefore = new Date((timeOfDate(line.from) - 86400) * 1000).toISOString().slice(0, 10)

describe('minor refits', () => {
  it('are taken without an order in port at a yard from their day, not before, not at a base without a yard, not at sea', () => {
    const state = war('allies')
    let ship = lying(state, baseOf(state, state.ships.find(each => each.id === shipId)!, true), dayBefore)
    hourOfRefits(state, world)
    expect(ship.refitting).toBeUndefined()
    ship = lying(state, baseOf(state, ship, false), line.from)
    hourOfRefits(state, world)
    expect(ship.refitting).toBeUndefined()
    expect(refitDue(state, data, ship)?.class).toBe(line.class)
    ship = lying(state, baseOf(state, ship, true), line.from)
    hourOfRefits(state, world)
    expect(ship.refitting?.class).toBe(line.class)
    expect(ship.laidUp?.until).toBe(state.time + line.days * 86400)
    // She can't sail while in hand.
    expect(applyCommand(state, world, 'allies', { type: 'FormTaskForce', base: ship.base!, shipIds: [shipId], name: 'Out' }).ok).toBe(false)
  })

  it('bring her out as the new class, with word to her side', () => {
    const state = war('allies')
    const ship = lying(state, baseOf(state, state.ships.find(each => each.id === shipId)!, true), line.from)
    expect(classOf(data, shipId)?.asOf).not.toBe(data.classes[line.class]?.asOf)
    hourOfRefits(state, world)
    comeOut(state, ship)
    expect(ship.refitting).toBeUndefined()
    expect(ship.laidUp).toBeUndefined()
    expect(data.ships[shipId]?.class).toBe(line.class)
    expect(refitDue(state, data, ship)).toBeUndefined()
    expect(state.messages.some(message => message.kind === 'shipRefitted' && message.shipId === shipId)).toBe(true)
    expect(state.messages.some(message => message.kind === 'shipFit' && message.shipId === shipId)).toBe(false)
  })

  it('run alongside a repair: she comes out when the longer is done', () => {
    const state = war('allies')
    const ship = lying(state, baseOf(state, state.ships.find(each => each.id === shipId)!, true), line.from)
    const repaired = state.time + (line.days + 30) * 86400
    ship.laidUp = { until: repaired, why: 'Under repair' }
    hourOfRefits(state, world)
    expect(ship.laidUp?.until).toBe(repaired)
  })

  it('can be put off until she next sails from port, and the putting off taken back', () => {
    const state = war('allies')
    const yard = baseOf(state, state.ships.find(each => each.id === shipId)!, true)
    const ship = lying(state, yard, line.from)
    ship.laidUp = { until: state.time + 2 * 86400, why: 'Under repair' }
    hourOfRefits(state, world)
    expect(ship.refitting).toBeDefined()
    // Put off in hand, she comes out as she was, laid up only for her repair.
    expect(applyCommand(state, world, 'allies', { type: 'DeferRefit', shipId, defer: true }).ok).toBe(true)
    expect(ship.refitting).toBeUndefined()
    expect(ship.laidUp?.why).toBe('Under repair')
    hourOfRefits(state, world)
    expect(ship.refitting).toBeUndefined()
    expect(buildView(state, world, 'allies').bases.flatMap(base => base.ships).find(each => each.id === shipId)?.refit).toMatchObject({ class: line.class, deferred: true })
    // Taken back, she goes in hand at once.
    expect(applyCommand(state, world, 'allies', { type: 'DeferRefit', shipId, defer: false }).ok).toBe(true)
    hourOfRefits(state, world)
    expect(ship.refitting).toBeDefined()
    // Put off again, it lasts until she sails, and she takes it the next time she lies at a yard.
    applyCommand(state, world, 'allies', { type: 'DeferRefit', shipId, defer: true })
    delete ship.laidUp
    expect(formTaskForce(state, world, 'allies', yard, [ship], 'Out')).toBeTypeOf('object')
    expect(ship.refitDeferred).toBeUndefined()
    // Put off at sea, it holds through her next stay in port.
    applyCommand(state, world, 'allies', { type: 'DeferRefit', shipId, defer: true })
    lying(state, yard, line.from)
    hourOfRefits(state, world)
    expect(ship.refitting).toBeUndefined()
    // The other side can't put it off.
    expect(applyCommand(state, world, 'japan', { type: 'DeferRefit', shipId, defer: false }).ok).toBe(false)
  })

  it('are taken for a side the staff runs, which never puts one off', () => {
    const human = navy === 'japan' ? 'allies' : 'japan'
    const state = war(human)
    const ship = lying(state, baseOf(state, state.ships.find(each => each.id === shipId)!, true), line.from)
    hourOfRefits(state, world)
    expect(ship.refitting?.class).toBe(line.class)
    expect(ship.refitDeferred).toBeUndefined()
  })

  it('are done already in a war that opens after history finished them, and open in one before', () => {
    const late = Object.keys(data.scenarios).find(id => createWar(world, id, 1).startTime >= refittedBy(line))
    const early = Object.keys(data.scenarios).find(id => createWar(world, id, 1).startTime < timeOfDate(line.from))
    if (late) {
      createWar(world, late, 1)
      expect(data.ships[shipId]?.class).toBe(line.class)
    }
    if (early) {
      const state = createWar(world, early, 1)
      expect(state.rebuilt?.[shipId]).toBeUndefined()
      expect(data.ships[shipId]?.class).not.toBe(line.class)
    }
    expect(late ?? early).toBeDefined()
  })

  it('are done already in a ship that comes into the theatre after history finished them outside it', () => {
    let found = 0
    for (const id of Object.keys(data.scenarios)) {
      const state = createWar(world, id, 1)
      for (const ship of state.ships) {
        const arrives = ship.elsewhere?.arrives?.time
        const lines = data.ships[ship.id]?.refits ?? []
        if (arrives === undefined || !lines.some(each => refittedBy(each) > state.startTime && refittedBy(each) <= arrives)) continue
        found++
        expect(data.ships[ship.id]?.class, ship.id).toBe(lines.filter(each => refittedBy(each) <= arrives).at(-1)!.class)
      }
    }
    expect(found).toBeGreaterThan(0)
  })

  it('every one in the data passes the checks, and a refit out of order or to another hull is caught', () => {
    for (const ship of Object.values(data.ships)) for (const each of ship.refits ?? []) expect(data.classes[each.class]).toBeDefined()
    const record = data.ships[shipId]!
    const wrong = (refits: NonNullable<typeof record.refits>): GameData => ({ ...data, ships: { ...data.ships, [shipId]: { ...record, refits } } })
    expect(checkData(wrong([line, { ...line, from: line.from }]), world.mask).some(problem => problem.includes(shipId))).toBe(true)
    const otherHull = Object.entries(data.classes).find(([, each]) => each.navy === record.navy && each.type !== data.classes[line.class]?.type)?.[0]
    if (otherHull) expect(checkData(wrong([{ ...line, class: otherHull }]), world.mask).some(problem => problem.includes('another type or hull'))).toBe(true)
  })
})
