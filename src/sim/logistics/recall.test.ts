import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeOfDate } from '../data/check.ts'
import type { ShipState, SimState } from '../state.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfRecalls, RECALL_NOTICE_DAYS } from './recall.ts'

const world = loadWorld()
const { data } = world
const DAY = 86400

function war(): SimState {
  const state = createWar(world, '1941-12-08', 3)
  state.human = 'allies'
  return state
}

/** An Allied ship in the war from its start whose record has her leaving the theatre: found by the rule, not by name. */
function recalled(state: SimState): { ship: ShipState; time: number } {
  const ship = state.ships.find(each => {
    const leaves = data.ships[each.id]?.leaves
    return each.side === 'allies' && !each.elsewhere && leaves !== undefined && timeOfDate(leaves) > state.startTime
  })!
  return { ship, time: timeOfDate(data.ships[ship.id]!.leaves!) }
}

/** The ship lying in a port of her side, out of any task force. */
function inPort(state: SimState, ship: ShipState): void {
  if (ship.taskForceId !== undefined) {
    const taskForce = state.taskForces.find(each => each.id === ship.taskForceId)!
    taskForce.shipIds = taskForce.shipIds.filter(each => each !== ship.id)
    delete ship.taskForceId
  }
  ship.base = state.bases.find(each => each.side === ship.side && !each.ashore)!.id
}

/** Her row in her base's list, as her side sees it. */
function viewOf(state: SimState, ship: ShipState) {
  return buildView(state, world, 'allies').bases.flatMap(base => base.ships).find(each => each.id === ship.id)
}

describe('recalls', () => {
  it('are heard of the notice before, and a ship not kept leaves from port on her day', () => {
    const state = war()
    const { ship, time } = recalled(state)
    inPort(state, ship)
    state.time = time - (RECALL_NOTICE_DAYS + 1) * DAY
    expect(viewOf(state, ship)?.recall).toBeUndefined()
    state.time = time - RECALL_NOTICE_DAYS * DAY
    dayOfRecalls(state, world)
    expect(state.messages.some(message => message.kind === 'shipRecalled' && message.shipId === ship.id)).toBe(true)
    expect(viewOf(state, ship)?.recall).toEqual({ time })
    expect(ship.base).toBeDefined()
    state.time = time
    dayOfRecalls(state, world)
    expect(ship.base).toBeUndefined()
    expect(ship.elsewhere?.where).toBe('withdrawn from the theatre')
  })

  it('wait for a ship at sea to come into port', () => {
    const state = war()
    const { ship, time } = recalled(state)
    inPort(state, ship)
    delete ship.base
    state.time = time + DAY
    dayOfRecalls(state, world)
    expect(ship.elsewhere).toBeUndefined()
  })

  it('pass a kept ship by for good, and a ship let go again leaves', () => {
    const state = war()
    const { ship, time } = recalled(state)
    inPort(state, ship)
    state.time = time - DAY
    expect(applyCommand(state, world, 'allies', { type: 'KeepShip', shipId: ship.id, keep: true })).toEqual({ ok: true })
    expect(viewOf(state, ship)?.recall).toEqual({ time, kept: true })
    state.time = time + 400 * DAY
    dayOfRecalls(state, world)
    expect(ship.base).toBeDefined()
    expect(applyCommand(state, world, 'allies', { type: 'KeepShip', shipId: ship.id, keep: false })).toEqual({ ok: true })
    dayOfRecalls(state, world)
    expect(ship.base).toBeUndefined()
  })

  it('can be kept only once heard of, and only by her own side', () => {
    const state = war()
    const { ship, time } = recalled(state)
    inPort(state, ship)
    state.time = time - (RECALL_NOTICE_DAYS + 1) * DAY
    expect(applyCommand(state, world, 'allies', { type: 'KeepShip', shipId: ship.id, keep: true }).ok).toBe(false)
    state.time = time
    expect(applyCommand(state, world, 'japan', { type: 'KeepShip', shipId: ship.id, keep: true }).ok).toBe(false)
    expect(ship.kept).toBeUndefined()
  })
})
