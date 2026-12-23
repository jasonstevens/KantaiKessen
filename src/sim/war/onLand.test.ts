import { describe, expect, it, onTestFinished } from 'vitest'
import { applyCommand } from '../command.ts'
import { benchState } from '../combat/bench.ts'
import { timeFromGmt } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { formTaskForce } from '../logistics/convoy.ts'
import type { SimState } from '../state.ts'
import { tick } from '../step.ts'
import { moveTaskForce, rejoinRoute } from '../unit/taskForce.ts'
import { type Position, samplePath } from '../world/geometry.ts'
import { isLand, segmentIsClear } from '../world/landMask.ts'
import { findRoute, isOpenSea } from '../world/pathfinding.ts'
import { loadWorld } from '../world/testWorld.ts'
import { fixWeather } from '../world/weather.ts'
import { shipsOnLand } from './onLand.ts'
import { createWar } from './scenario.ts'

const world = loadWorld()
const { mask } = world

/** Plays a war for a time, checking at every tick that no ship is on land, and every ten minutes each on her station. */
function playAfloat(state: SimState, seconds: number, until: () => boolean = () => false): string[] {
  const found: string[] = []
  const end = state.time + seconds
  while (state.time < end && !state.ended && !until()) {
    tick(state, world)
    found.push(...shipsOnLand(state, world, state.time % 600 === 0).slice(0, 5))
    if (found.length >= 5) break
  }
  return found
}

describe('no ship is ever on land', () => {
  it('along any route: a force sailing it, tick by tick, never touches land', () => {
    // Voyages between places on the sea in the coasts' worst tangles, and from every base to others.
    const random = {}
    const draw = (stream: string): number => nextRandom(random, 7, stream)
    const regions = [
      { lat: [30, 40], lon: [128, 142] }, // Japan's coasts and Inland Sea
      { lat: [5, 19], lon: [117, 127] }, // the Philippines
      { lat: [-10, 6], lon: [103, 125] }, // the Indies
      { lat: [-12, -4], lon: [148, 163] }, // New Guinea and the Solomons
      { lat: [18, 23], lon: [-161, -154] }, // Hawaii
    ]
    const somewhere = (region: (typeof regions)[number]): Position => {
      for (;;) {
        const at = { lat: region.lat[0]! + draw('lat') * (region.lat[1]! - region.lat[0]!), lon: region.lon[0]! + draw('lon') * (region.lon[1]! - region.lon[0]!) }
        if (isOpenSea(mask, at)) return at
      }
    }
    const bases = Object.values(world.data.bases).map(base => base.position)
    const voyages: [Position, Position][] = []
    for (const region of regions) for (let each = 0; each < 16; each++) voyages.push([somewhere(region), somewhere(region)])
    for (let each = 0; each < 40; each++) voyages.push([bases[Math.floor(draw('from') * bases.length)]!, bases[Math.floor(draw('to') * bases.length)]!])
    const aground: string[] = []
    for (const [from, to] of voyages) {
      const route = findRoute(mask, from, to)
      expect(route, `${JSON.stringify(from)} to ${JSON.stringify(to)}`).toBeDefined()
      const taskForce = { position: { ...from }, heading: 0, speedKnots: 30, route: route ?? [] }
      // Each leg, finely, and the force's place at each theatre tick as it sails them.
      let previous = from
      for (const waypoint of taskForce.route) {
        for (const point of samplePath(previous, waypoint, 0.05)) if (isLand(mask, point.lat, point.lon)) aground.push(`leg ${JSON.stringify(previous)} to ${JSON.stringify(waypoint)} at ${JSON.stringify(point)}`)
        previous = waypoint
      }
      for (let ticks = 0; taskForce.route.length > 0 && ticks < 100000; ticks++) {
        moveTaskForce(taskForce, 60)
        if (isLand(mask, taskForce.position.lat, taskForce.position.lon)) aground.push(`${JSON.stringify(from)} to ${JSON.stringify(to)} at ${JSON.stringify(taskForce.position)}`)
      }
    }
    expect(aground.slice(0, 5)).toEqual([])
  }, 300000)

  it('a force put off its route finds its way on by sea, not across the land between', () => {
    // In Tokyo Bay, east of Yokosuka, with its route's next waypoint in Sagami Bay beyond the Miura peninsula.
    const taskForce = { position: { lat: 35.3, lon: 139.75 }, route: [{ lat: 35.2, lon: 139.5 }] }
    expect(segmentIsClear(mask, taskForce.position, taskForce.route[0]!)).toBe(false)
    expect(rejoinRoute(mask, taskForce)).toBe(true)
    let previous = taskForce.position
    for (const waypoint of taskForce.route) {
      expect(segmentIsClear(mask, previous, waypoint)).toBe(true)
      previous = waypoint
    }
    expect(previous).toEqual({ lat: 35.2, lon: 139.5 })
  })

  it('a force whose action has just ended does not go on by its old route before it has found its way back to it', () => {
    const state = createWar(world, '1941-12-08', 1)
    const taskForce = state.taskForces.find(each => each.side === 'japan' && !each.patrol)!
    // The action left it close in to the east side of the Miura peninsula, its route's next waypoint beyond it, and the war was stepped by the second.
    const beyond = { lat: 35.2, lon: 139.5 }
    const way = samplePath({ lat: 35.3, lon: 139.75 }, beyond, 0.1)
    const position = way[way.findIndex(point => isLand(mask, point.lat, point.lon)) - 1]!
    Object.assign(taskForce, { position: { ...position }, route: [beyond], speedKnots: 24, battle: { heading: 90, speedKnots: 24, mode: 'orders', gunsFree: true } })
    taskForce.outOfFuel = false
    delete taskForce.mission
    state.hot = true
    state.time += 59
    tick(state, world)
    expect(Math.abs(state.time % 60)).toBe(0)
    expect(taskForce.position).toEqual(position)
    for (let minute = 0; minute < 60; minute++) {
      tick(state, world)
      expect(isLand(mask, taskForce.position.lat, taskForce.position.lon)).toBe(false)
    }
    expect(taskForce.battle).toBeUndefined()
  })

  it('an American task force ordered into Tokyo Bay to Yokosuka: no ship of it on land on the way, there, or in action there', () => {
    // In fair weather, so the two forces see each other and fight there.
    fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 3 })
    onTestFinished(() => fixWeather())
    const state = createWar(world, '1941-12-08', 1)
    state.human = 'allies'
    // No merchant ships sail in the home trade, so nothing is met on the way in but what the test sends out.
    for (const base of state.bases) if (base.side === 'japan') base.shipping = {}
    // Task Force 8, the largest at sea, its tanks kept full so it can make the passage at speed.
    const taskForce = state.taskForces.filter(each => each.side === 'allies').toSorted((a, b) => b.shipIds.length - a.shipIds.length)[0]!
    for (const ship of state.ships) if (taskForce.shipIds.includes(ship.id)) ship.fuelTons = 1e9
    const yokosuka = world.data.bases.yokosuka!.position
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: taskForce.id, destination: yokosuka })).toEqual({ ok: true })
    expect(applyCommand(state, world, 'allies', { type: 'SetSpeed', taskForceId: taskForce.id, knots: 25 })).toEqual({ ok: true })
    const arrived = (): boolean => taskForce.route.length === 0 && taskForce.battle === undefined
    expect(playAfloat(state, 12 * 86400, arrived)).toEqual([])
    expect(arrived()).toBe(true)
    expect(taskForce.position).toEqual(yokosuka)

    // The Japanese ships lying at Yokosuka sail to meet it.
    const there = state.ships.filter(ship => ship.base === 'yokosuka' && ship.side === 'japan' && !ship.laidUp)
    expect(there.length).toBeGreaterThan(0)
    const defenders = formTaskForce(state, world, 'japan', 'yokosuka', there, 'Yokosuka defence force')
    expect(typeof defenders).not.toBe('string')
    // They fight there at some time in the two hours, however soon it is over.
    let fought = false
    expect(playAfloat(state, 2 * 3600, () => {
      fought ||= state.engagements.length + state.taskForces.filter(each => each.battle).length > 0
      return false
    })).toEqual([])
    expect(fought).toBe(true)
  }, 300000)

  it('a ship conned at the shore is stopped short of it, at a second\'s steps and at a minute\'s', () => {
    for (const seconds of [1, 60]) {
      // Off the Miura peninsula, lying stopped (a bench's route runs on regardless of land), the enemy close enough for an action.
      const state = benchState(world, 3, timeFromGmt(1942, 8, 8, 14, 0), [
        { side: 'allies', name: 'Inshore', position: { lat: 35.2, lon: 139.72 }, heading: 270, speedKnots: 0, ships: ['astoria', 'quincy'] },
        { side: 'japan', name: 'Offshore', position: { lat: 35.2, lon: 139.8 }, heading: 270, speedKnots: 0, ships: ['chokai', 'aoba'] },
      ])
      state.human = 'allies'
      for (let second = 0; second < 300 && !state.ships.some(ship => ship.battle); second++) tick(state, world)
      const ship = state.ships.find(each => each.id === 'astoria')!
      expect(ship.battle).toBeDefined()
      expect(applyCommand(state, world, 'allies', { type: 'TakeConn', shipId: 'astoria' })).toEqual({ ok: true })
      // Hard for the shore to the west at full speed.
      expect(applyCommand(state, world, 'allies', { type: 'SetHelm', shipId: 'astoria', heading: 270, speedKnots: 30 })).toEqual({ ok: true })
      for (let step = 0; step < 1200 / seconds; step++) {
        if (seconds === 1) tick(state, world)
        else {
          // The engagement's minute steps, as when the war isn't hot.
          delete state.hot
          tick(state, world)
        }
        const battle = ship.battle!
        expect(isLand(mask, battle.position.lat, battle.position.lon), JSON.stringify(battle.position)).toBe(false)
      }
      // She got as far as the shore, and stopped there.
      expect(ship.battle!.position.lon).toBeLessThan(139.69)
    }
  }, 120000)

  it('in weeks of war from each opening, no ship is on land at any tick', () => {
    for (const [scenario, days] of [['1941-12-08', 20], ['1942-06-08', 10]] as const) {
      const state = createWar(world, scenario, 2)
      expect(playAfloat(state, days * 86400), scenario).toEqual([])
    }
  }, 900000)
})
