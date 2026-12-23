import { expect, it } from 'vitest'
import { fromChartLon } from '../world/extent.ts'
import { destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { TROPICAL_STORM_KNOTS, typhoonsAt } from '../world/typhoons.ts'
import { createWar } from '../war/scenario.ts'
import { stormOnWay } from './weatherAvoid.ts'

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
