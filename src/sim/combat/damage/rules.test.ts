import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../../core/clock.ts'
import { createState, type ShipDamage, type ShipState, type SimState } from '../../state.ts'
import { fixWeather } from '../../world/weather.ts'
import { loadWorld } from '../../world/testWorld.ts'
import { damageStep, ensureDamage, modelOf } from '../damage.ts'
import { type Compartment, type ShipModel, deckOf } from '../shipModel.ts'
import { flow } from './water.ts'

/** The rules of `doc/simulation/damage.md`, one at a time, each on one ship at sea by herself with no enemy. */

const world = loadWorld()
const TIME = timeFromGmt(1942, 11, 13)

interface Hull {
  state: SimState
  ship: ShipState
  model: ShipModel
  damage: ShipDamage
}

function hull(id: string, seed = 1, time = TIME): Hull {
  const side = world.data.ships[id]?.navy === 'japan' ? 'japan' : 'allies'
  const state = createState(seed, time)
  state.taskForces.push({ id: state.nextId++, side, name: 'Test', position: { lat: 10, lon: 160 }, heading: 0, speedKnots: 0, shipIds: [id], outOfFuel: false, route: [] })
  const ship: ShipState = { id, side, fuelTons: 1000, taskForceId: state.taskForces[0]!.id }
  state.ships.push(ship)
  const model = modelOf(world.data, id)!.model
  return { state, ship, model, damage: ensureDamage(ship, model) }
}

/** Runs a ship's damage for a time, or until she is gone. */
function run({ state, ship }: Hull, seconds: number, step = 10): void {
  for (let at = 0; at < seconds && !ship.sunk; at += step) {
    state.time += step
    damageStep({ state, world }, ship, step)
  }
}

const water = ({ damage }: Hull, c: Compartment): number => damage.flood[c.index] as number

beforeEach(() => fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 5, seaState: 1 }))
afterEach(() => fixWeather())

describe('water', () => {
  it('comes in by a hole above the waterline only once she heels it under', () => {
    const upright = hull('san-francisco')
    const c = deckOf(upright.model, 6)
    upright.damage.riddled[c.index] = 2
    flow({ state: upright.state, world }, upright.ship, upright.model, upright.damage, 0, 600)
    const slopped = water(upright, c)
    const heeled = hull('san-francisco')
    heeled.damage.riddled[c.index] = 2
    heeled.damage.list = 20
    flow({ state: heeled.state, world }, heeled.ship, heeled.model, heeled.damage, 0, 600)
    // Upright it takes a splash of a calm sea; heeled, the sea itself.
    expect(slopped).toBeLessThan(c.floodableM3 * 0.15)
    expect(water(heeled, c)).toBeGreaterThan(slopped * 3)
  })

  it('takes over half an hour to fill a cruiser\'s fireroom by a shell\'s hole, and under three minutes by a torpedo\'s', () => {
    const time = (m2: number): number => {
      const { state, ship, model, damage } = hull('san-francisco')
      const room = model.compartments.find(c => c.kind === 'boilerRoom') as Compartment
      damage.breach[room.index] = m2
      let seconds = 0
      while ((damage.flood[room.index] as number) < room.floodableM3 * 0.95 && seconds < 86400) {
        flow({ state, world }, ship, model, damage, 0, 10)
        seconds += 10
      }
      return seconds
    }
    expect(time(2 * 0.203 ** 2)).toBeGreaterThan(1800)
    expect(time(8)).toBeLessThan(180)
  })

  it('seeps from a flooded space to the next until a party has made the bulkhead tight', () => {
    const left = hull('yubari')
    const minded = hull('yubari')
    for (const each of [left, minded]) {
      const room = each.model.compartments.find(c => c.kind === 'boilerRoom') as Compartment
      each.damage.breach[room.index] = 5
      // With power her pumps would keep up with it.
      for (const system of each.model.systems) if (system.kind === 'generator' || system.kind === 'dieselGenerator') each.damage.systems[system.index] = 0
    }
    left.damage.parties = []
    run(left, 6 * 3600, 60)
    run(minded, 6 * 3600, 60)
    expect(left.damage.floodTons).toBeGreaterThan(minded.damage.floodTons * 1.3)
    expect(minded.ship.sunk).toBeUndefined()
  })
})
