import { describe, expect, it } from 'vitest'
import { applyCommand } from '../../sim/command.ts'
import { type BaseView, buildView } from '../../sim/view.ts'
import { createWar } from '../../sim/war/scenario.ts'
import { destination } from '../../sim/world/geometry.ts'
import { loadWorld } from '../../sim/world/testWorld.ts'
import { boundOf, reachLine } from './bound.ts'

const base = (id: string, name: string, side: 'allies' | 'japan', lat: number, lon: number): BaseView => ({ id, name, side, position: { lat, lon } }) as BaseView
const bases = [base('hilo', 'Hilo', 'allies', 19.7, -155), base('palau', 'Palau (Malakal Harbour)', 'japan', 7.3, 134.5), base('wake', 'Wake Island', 'japan', 19.3, 166.6)]
const wake = bases[2]!.position
const force = { side: 'allies', standOffNmi: 170 } as const

describe('where a force is bound', () => {
  it('is a base by name, a distance off an enemy\'s, or a position at sea', () => {
    expect(boundOf({ ...force, route: [] }, bases)).toBeUndefined()
    expect(boundOf({ ...force, route: [{ lat: 21, lon: -156 }, { lat: 19.7, lon: -155 }] }, bases)).toMatchObject({ where: 'Hilo' })
    expect(boundOf({ ...force, route: [destination(wake, 90, 169.8)] }, bases)).toMatchObject({ where: '170 nmi off Wake Island', offNmi: 170 })
    expect(boundOf({ ...force, route: [wake] }, bases)).toMatchObject({ where: 'Wake Island' })
    expect(boundOf({ ...force, route: [{ lat: 7.3, lon: 134.5 }] }, bases)!.where).toBe('Palau')
    expect(boundOf({ ...force, route: [destination(wake, 90, 150)] }, bases)!.where).toMatch(/°/)
    // One that carries troops stands off nothing.
    expect(boundOf({ ...force, standOffNmi: 0, route: [destination(wake, 90, 169.8)] }, bases)!.where).toMatch(/°/)
  })
})

it('is found again from the route the war gives a force sent to an enemy base', () => {
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 4)
  state.human = 'allies'
  const enterprise = state.taskForces.find(taskForce => taskForce.shipIds.includes('enterprise'))!
  for (const id of ['wotje', 'truk', 'kwajalein', 'yokosuka', 'palau']) {
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: enterprise.id, destination: world.data.bases[id]!.position, base: id }).ok).toBe(true)
    const view = buildView(state, world, 'allies')
    expect(boundOf(view.taskForces.find(each => each.id === enterprise.id)!, view.bases)).toMatchObject({ base: { id }, offNmi: 170 })
  }
}, 60_000)

describe('the enemy\'s bombers over the way', () => {
  const air = { radiusNmi: 650, baseIds: ['wake'] }
  const out = destination(wake, 90, 1300)

  it('are told of for as long as the way is in their reach', () => {
    expect(reachLine(destination(wake, 90, 1000), [out], 10, air, bases)).toBeUndefined()
    expect(reachLine(wake, [out], 13, air, bases)).toBe('Within reach of bombers from Wake Island (650 nmi) for the first 2 days 2 hours at 13 knots.')
    expect(reachLine(out, [wake], 13, air, bases)).toBe('Within reach of bombers from Wake Island (650 nmi) for the last 2 days 2 hours at 13 knots.')
    expect(reachLine(destination(wake, 0, 100), [destination(wake, 180, 100)], 13, air, bases)).toBe('Within reach of bombers from Wake Island (650 nmi) all the way.')
    expect(reachLine(destination(wake, 270, 1300), [out], 13, air, bases)).toBe('Within reach of bombers from Wake Island (650 nmi) for 4 days 4 hours of the way at 13 knots.')
  })

  it('are told of by distance to a force that is stopped, and not at all where none is known', () => {
    expect(reachLine(wake, [out], 0, air, bases)).toBe('Within reach of bombers from Wake Island (650 nmi) for the first 650 nmi.')
    expect(reachLine(wake, [out], 13, undefined, bases)).toBeUndefined()
    expect(reachLine(wake, [out], 13, { radiusNmi: 650, baseIds: [] }, bases)).toBeUndefined()
  })
})
