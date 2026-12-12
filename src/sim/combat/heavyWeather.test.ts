import { afterEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { repairDays } from '../logistics/supply.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { fromChartLon } from '../world/extent.ts'
import { destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { typhoonsAt } from '../world/typhoons.ts'
import { fixWeather, weatherAt } from '../world/weather.ts'
import { benchState } from './bench.ts'
import { HEAVY_WEATHER_SECONDS, heavyWeatherStep, stormSeverity } from './heavyWeather.ts'

const world = loadWorld()
const OPEN_SEA = { lat: 18, lon: 135 }
const TIME = timeFromGmt(1944, 12, 17, 0)
const TYPHOON = { cloud: 1, kind: 'typhoon' as const, visibilityNmi: 0.1, rain: true, fog: false, windKnots: 100, windFrom: 90, seaState: 9, typhoon: 'test' }

afterEach(() => fixWeather())

/** One ship alone at sea, her tanks so full (a share of what they hold). */
function alone(seed: number, side: Side, ship: string, fuel: number): SimState {
  const state = benchState(world, seed, TIME, [{ side, name: 'Alone', position: OPEN_SEA, heading: 0, speedKnots: 10, ships: [ship] }])
  const shipClass = classOf(world.data, ship)
  state.ships[0]!.fuelTons = (shipClass?.fuel.tons ?? 0) * fuel
  return state
}

/** Some hours of the typhoon's wind, ten minutes at a time. */
function ride(state: SimState, hours: number): void {
  for (let step = 0; step < (hours * 3600) / HEAVY_WEATHER_SECONDS; step++) {
    heavyWeatherStep(state, world)
    state.time += HEAVY_WEATHER_SECONDS
  }
}

describe('heavy weather', () => {
  it('is nothing below storm force and grows with the wind', () => {
    expect(stormSeverity(40)).toBe(0)
    expect(stormSeverity(47)).toBe(0)
    expect(stormSeverity(64)).toBeCloseTo(0.16, 2)
    expect(stormSeverity(100)).toBeCloseTo(1, 5)
    expect(stormSeverity(200)).toBe(3)
  })

  it('rolls over a destroyer light for want of fuel far more often than a full one, and never a battleship', () => {
    fixWeather(TYPHOON)
    const lost = (ship: string, fuel: number): number => {
      let sunk = 0
      for (let seed = 1; seed <= 60; seed++) {
        const state = alone(seed, 'allies', ship, fuel)
        ride(state, 6)
        if (state.ships[0]!.sunk) sunk++
      }
      return sunk / 60
    }
    const light = lost('balch', 0.05)
    const full = lost('balch', 1)
    expect(light).toBeGreaterThan(0.2)
    expect(light).toBeGreaterThan(full * 3)
    expect(full).toBeLessThan(0.15)
    expect(lost('washington', 0.05)).toBeLessThan(0.02)
  })

  it('puts the damage on her repair bill, a small ship\'s the worse, and a carrier can lose her flight deck', () => {
    fixWeather(TYPHOON)
    let destroyer = 0
    let battleship = 0
    let decks = 0
    for (let seed = 1; seed <= 20; seed++) {
      const small = alone(seed, 'allies', 'balch', 1)
      ride(small, 4)
      if (!small.ships[0]!.sunk) destroyer += small.ships[0]!.damage?.stormDays ?? 0
      const large = alone(seed, 'allies', 'washington', 1)
      ride(large, 4)
      battleship += large.ships[0]!.damage?.stormDays ?? 0
      const cruiser = alone(seed, 'allies', 'northampton', 1)
      ride(cruiser, 4)
      expect(repairDays(cruiser, world, cruiser.ships[0]!, 'pearl-harbor')).toBeGreaterThan(0)
      const carrier = alone(seed, 'allies', 'enterprise', 1)
      ride(carrier, 6)
      if ((carrier.ships[0]!.damage?.deckOutUntil ?? 0) > carrier.time) decks++
    }
    expect(destroyer).toBeGreaterThan(battleship * 2)
    expect(decks).toBeGreaterThan(0)
  })

  it('washes aircraft off a carrier\'s deck, an American one\'s far more than a Japanese one\'s, whose were in the hangar', () => {
    fixWeather(TYPHOON)
    const lostFrom = (side: Side, ship: string, aircraft: string): number => {
      let lost = 0
      for (let seed = 1; seed <= 10; seed++) {
        const state = alone(seed, side, ship, 1)
        state.squadrons.push({ id: 999, side, name: 'Air group', aircraft, home: { shipId: ship }, strength: 60, experience: 'trained', servicing: [] })
        ride(state, 6)
        lost += 60 - state.squadrons[0]!.strength
      }
      return lost / 10
    }
    const american = lostFrom('allies', 'enterprise', 'sbd-3')
    const japanese = lostFrom('japan', 'hiryu', 'd3a1')
    expect(american).toBeGreaterThan(5)
    expect(american).toBeGreaterThan(japanese * 2)
  })

  it('leaves ships in port alone in a storm, unless a typhoon\'s eye passes close', () => {
    fixWeather(TYPHOON)
    const state = alone(1, 'allies', 'balch', 1)
    const ship = state.ships[0]!
    state.taskForces = []
    delete ship.taskForceId
    ship.base = 'pearl-harbor'
    ride(state, 6)
    expect(ship.damage).toBeUndefined()
    expect(ship.sunk).toBeUndefined()
  })

  it('keeps the staff\'s forces out of a typhoon\'s gales, and tells each side of one near', () => {
    // A typhoon of seed 8's 1943, and a force a day's steaming ahead of it, bound across its path.
    let found: { time: number; typhoon: ReturnType<typeof typhoonsAt>[number] } | undefined
    for (let day = 0; day < 365 && !found; day += 2) {
      const time = timeFromGmt(1943, 1, 1) + day * 86400
      const typhoon = typhoonsAt(8, time).find(each => each.basin === 'north-western Pacific' && each.windKnots > 90 && each.lat < 20 && each.lon > 130 && each.lon < 150)
      if (typhoon) found = { time, typhoon }
    }
    expect(found).toBeDefined()
    const { time, typhoon } = found!
    const centre = { lat: typhoon.lat, lon: fromChartLon(typhoon.lon) }
    const ahead = destination(centre, typhoon.heading, typhoon.speedKnots * 24)
    const start = destination(ahead, (typhoon.heading + 90) % 360, 300)
    const end = destination(ahead, (typhoon.heading + 270) % 360, 300)
    const run = (staff: boolean): number => {
      const state = benchState(world, 8, time, [{ side: 'allies', name: 'Crossing', position: start, heading: 0, speedKnots: 14, ships: ['balch', 'northampton'] }])
      state.human = 'allies'
      const force = state.taskForces[0]!
      force.route = [end]
      if (staff) force.staff = true
      let worst = 0
      for (let hour = 0; hour < 48 && state.taskForces[0]; hour++) {
        advanceSeconds(state, world, 3600)
        if (state.taskForces[0]) worst = Math.max(worst, weatherAt(8, state.time, state.taskForces[0].position).windKnots)
      }
      if (staff) expect(state.messages.some(message => message.kind === 'staffOrder')).toBe(true)
      expect(state.messages.some(message => message.kind === 'typhoon')).toBe(true)
      return worst
    }
    const steered = run(true)
    const own = run(false)
    expect(steered).toBeLessThan(48)
    expect(own).toBeGreaterThan(steered)
  }, 120_000)
})
