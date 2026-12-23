import { expect, it } from 'vitest'
import { fromChartLon } from '../world/extent.ts'
import { destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { TROPICAL_STORM_KNOTS, typhoonsAt } from '../world/typhoons.ts'
import { createWar } from '../war/scenario.ts'
import { hourOfConvoys, newTaskForce } from '../logistics/convoy.ts'
import { hourOfTyphoonAvoidance, stormOnWay } from './weatherAvoid.ts'

it('a ship about to sail sees a storm on her first day out, and not one far off', () => {
  const state = createWar(loadWorld(), '1942-06-08', 1)
  const storm = () => typhoonsAt(state.seed, state.time).filter(each => each.windKnots >= TROPICAL_STORM_KNOTS)
  while (storm().length !== 1) state.time += 86400
  const [typhoon] = storm()
  const eye = { lat: typhoon!.lat, lon: fromChartLon(typhoon!.lon) }
  const near = destination(eye, 90, 200)
  const far = destination(eye, typhoon!.heading + 180, 1500)
  expect(stormOnWay(state, near, [destination(near, 90, 100)], 10)).toBe(true)
  expect(stormOnWay(state, far, [destination(far, typhoon!.heading + 180, 100)], 10)).toBe(false)
})

it('a convoy a storm would meet puts into the nearest port, lies there till its way is clear, and then goes on; a force with no convoy stands clear', () => {
  const world = loadWorld()
  const state = createWar(world, '1942-06-08', 1)
  const shanghai = world.data.bases.shanghai!.position
  const naha = world.data.bases.naha!.position
  state.taskForces = []
  const at = destination(shanghai, 90, 120)
  const [convoy, warships] = [0, 1].map(() => {
    const taskForce = newTaskForce(state, world, 'japan', 'Test', at, 0, [])
    taskForce.speedKnots = 10
    taskForce.route = [{ ...naha }]
    taskForce.staff = true
    return taskForce
  })
  convoy!.convoy = { from: 'shanghai', to: 'naha', back: false }
  for (; !warships!.avoiding && state.time < state.startTime + 200 * 86400; state.time += 3600) hourOfTyphoonAvoidance(state, world)
  expect(warships!.sheltering).toBeUndefined()
  expect(warships!.avoiding).toBeDefined()
  state.time -= 3600
  expect(convoy!.sheltering).toEqual({ base: 'shanghai' })
  expect(convoy!.route.at(-1)).toEqual(shanghai)

  state.taskForces = [convoy!]
  convoy!.position = { ...shanghai }
  convoy!.route = []
  state.time -= state.time % 10800
  hourOfConvoys(state, world)
  expect(convoy!.sheltering).toBeDefined()
  while (convoy!.sheltering && state.time < state.startTime + 200 * 86400) {
    state.time += 10800
    hourOfConvoys(state, world)
  }
  expect(convoy!.route.at(-1)).toEqual(naha)
  expect(stormOnWay(state, convoy!.position, convoy!.route, 10)).toBe(false)
})
