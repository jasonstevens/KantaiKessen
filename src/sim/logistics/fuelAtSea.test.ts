import { describe, expect, it } from 'vitest'
import { ensureDamage, modelOf } from '../combat/damage.ts'
import { applyCommand } from '../command.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { weatherAt } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { BIG_SHIP_FUELLING_KNOTS, FUELLING_WIND_KNOTS, fuelShips, hourOfAtSea } from './atSea.ts'
import { hourOfConvoys, hourOfUnloading } from './convoy.ts'
import { decideDryShip, hourOfDryShips } from './dryShip.ts'
import { TOW_KNOTS, burnTonsPerHour, classOf, hourOfFuel, shipsById } from './fuel.ts'
import { canMake, fastestToMake, fuelWarning, hourOfFuelWatch, toGo } from './reach.ts'
import { proposeOil } from './rendezvous.ts'

const world = loadWorld()
const HOUR = 3600

/** The December war as Japan's player, nothing flying, the staff running nothing of the player's. */
function december(human: 'allies' | 'japan' = 'japan'): SimState {
  const state = createWar(world, '1941-12-08', 3)
  state.human = human
  state.squadrons = []
  return state
}

const force = (state: SimState, name: string): TaskForce => state.taskForces.find(each => each.name.startsWith(name))!
const ship = (state: SimState, id: string) => shipsById(state).get(id)!
const share = (state: SimState, id: string): number => ship(state, id).fuelTons / classOf(world.data, id)!.fuel.tons

/** A force made of some of a scenario force's ships, alone at its place: the rest go back to port. */
function only(state: SimState, name: string, ids: string[]): TaskForce {
  const taskForce = force(state, name)
  for (const id of taskForce.shipIds.filter(each => !ids.includes(each))) {
    const each = ship(state, id)
    delete each.taskForceId
    each.base = 'kure'
  }
  taskForce.shipIds = ids
  return taskForce
}

/** A place in the war's weather now with a wind strong enough to stop fuelling at sea, and one calm enough for it. */
function places(state: SimState): { gale: { lat: number; lon: number }; calm: { lat: number; lon: number } } {
  let gale: { lat: number; lon: number } | undefined
  let calm: { lat: number; lon: number } | undefined
  for (let lat = 20; lat <= 50 && (!gale || !calm); lat += 1) {
    for (let lon = 150; lon <= 200 && (!gale || !calm); lon += 1) {
      const at = { lat, lon: lon > 180 ? lon - 360 : lon }
      const wind = weatherAt(state.seed, state.time, at).windKnots
      if (wind >= FUELLING_WIND_KNOTS + 2) gale ??= at
      if (wind < 15) calm ??= at
    }
  }
  return { gale: gale!, calm: calm! }
}

describe('the December start', () => {
  it('has the striking force with historical tanks, and its two supply groups at sea with oil, Arare and Kasumi with them', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    expect(striking.shipIds).not.toContain('arare')
    expect(share(state, 'urakaze')).toBeCloseTo(0.81)
    expect(share(state, 'akagi')).toBeCloseTo(0.88)
    const first = force(state, '1st Supply Group')
    const second = force(state, '2nd Supply Group')
    expect(first.shipIds).toContain('kasumi')
    expect(second.shipIds).toContain('arare')
    expect(first.cargo?.oilTons).toBeGreaterThan(10_000)
    expect(second.cargo?.oilTons).toBeGreaterThan(10_000)
    // On the game's numbers it can't make Hashirajima at the plan's 24 knots, and can at the speed it opens at.
    const going = toGo(striking)!
    expect(canMake(state, world.data, striking, going.nmi, 24)).toBe(false)
    expect(canMake(state, world.data, striking, going.nmi, striking.speedKnots)).toBe(true)
  })

  it('warns at once a player who orders the striking force straight home at 26 knots, and still takes the order', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    const speed = applyCommand(state, world, 'japan', { type: 'SetSpeed', taskForceId: striking.id, knots: 26 })
    expect(speed.ok).toBe(true)
    expect(speed.ok && speed.warning).toMatch(/^Not enough fuel to get there at 26 knots: .* would run dry after about [\d,]+ of its [\d,]+ nautical miles\. It would make it at \d+ knots\. Nearest place to fuel: 1st Supply Group/)
    const route = applyCommand(state, world, 'japan', { type: 'SetRoute', taskForceId: striking.id, destination: world.data.bases.hashirajima!.position })
    expect(route.ok && route.warning).toMatch(/Not enough fuel/)
    expect(striking.speedKnots).toBe(26)
  })

  it('reports the force short of fuel once, with the staff\'s proposal to meet its supply group, and again only after it has cleared', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    striking.speedKnots = 26
    hourOfFuelWatch(state, world)
    hourOfFuelWatch(state, world)
    const told = state.messages.filter(message => message.kind === 'shortOfFuel' && message.taskForceId === striking.id)
    expect(told).toHaveLength(1)
    expect(told[0]!.proposal?.name).toMatch(/Supply Group/)
    striking.speedKnots = 12
    hourOfFuelWatch(state, world)
    expect(striking.shortOfFuel).toBeUndefined()
    striking.speedKnots = 26
    hourOfFuelWatch(state, world)
    expect(state.messages.filter(message => message.kind === 'shortOfFuel' && message.taskForceId === striking.id)).toHaveLength(2)
  })
})

describe('a force lying idle', () => {
  it('is told of at a quarter of a ship\'s tanks, or when twice the way to oil is out of its reach, once', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    // Beside its oilers, with full tanks, there is nothing to say.
    striking.position = { ...force(state, '1st Supply Group').position }
    striking.route = []
    delete striking.shortOfFuel
    const ships = state.ships.filter(ship => striking.shipIds.includes(ship.id))
    const fill = (share: number): void => { for (const ship of ships) ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons * share }
    const told = () => state.messages.filter(message => message.kind === 'shortOfFuel' && message.taskForceId === striking.id)
    fill(1)
    hourOfFuelWatch(state, world)
    expect(told()).toHaveLength(0)
    fill(0.24)
    hourOfFuelWatch(state, world)
    hourOfFuelWatch(state, world)
    expect(told()).toHaveLength(1)
    expect(told()[0]!.detail).toMatch(/^Fuel is running low as it lies: .+ has 24% of hers\. The force could go about [\d,]+ nautical miles at \d+ knots\. Nearest place to fuel: 1st Supply Group/)
    // Half its tanks, and oil further than half of what they would take it.
    fill(1)
    hourOfFuelWatch(state, world)
    expect(striking.shortOfFuel).toBeUndefined()
    state.taskForces = [striking]
    striking.position = { lat: -30, lon: -120 }
    fill(0.5)
    hourOfFuelWatch(state, world)
    expect(told()).toHaveLength(2)
  })

  it('is not told of for a ship that can\'t steam, alone or with company that has its fuel', () => {
    const state = december()
    const striking = only(state, 'Carrier Striking Force', ['akagi', 'urakaze'])
    striking.route = []
    striking.position = { ...force(state, '1st Supply Group').position }
    const told = () => state.messages.filter(message => message.kind === 'shortOfFuel' && message.taskForceId === striking.id)
    ship(state, 'urakaze').fuelTons = classOf(world.data, 'urakaze')!.fuel.tons
    ship(state, 'akagi').fuelTons = classOf(world.data, 'akagi')!.fuel.tons * 0.1
    ensureDamage(ship(state, 'akagi'), modelOf(world.data, 'akagi')!.model).abandoned = state.time
    hourOfFuelWatch(state, world)
    expect(told()).toHaveLength(0)
    // Her company is still told of when its own tanks are low.
    ship(state, 'urakaze').fuelTons = classOf(world.data, 'urakaze')!.fuel.tons * 0.2
    hourOfFuelWatch(state, world)
    expect(told()).toHaveLength(1)
    expect(told()[0]!.detail).toMatch(/Urakaze has 20% of hers/)
    striking.shipIds = ['akagi']
    delete striking.shortOfFuel
    hourOfFuelWatch(state, world)
    expect(told()).toHaveLength(1)
  })
})

describe('a rendezvous for oil', () => {
  it('sends both forces to a meeting point; together they sail on along the taker\'s way at fuelling speed until it is fuelled, then each goes back to what it was doing', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    const first = force(state, '1st Supply Group')
    const home = striking.route.at(-1)!
    const result = applyCommand(state, world, 'japan', { type: 'Rendezvous', taskForceId: striking.id, withId: first.id })
    expect(result.ok).toBe(true)
    expect(striking.rendezvous).toMatchObject({ role: 'take', withId: first.id, phase: 'closing' })
    expect(first.rendezvous).toMatchObject({ role: 'give', withId: striking.id })
    // The oiler waits where it lies, so they meet there.
    expect(distanceNmi(striking.rendezvous!.at, first.position)).toBeLessThan(1)
    const oil = first.cargo!.oilTons
    advanceSeconds(state, world, 40 * HOUR)
    expect(striking.rendezvous?.phase ?? 'ended').not.toBe('closing')
    advanceSeconds(state, world, 30 * HOUR)
    expect(striking.rendezvous).toBeUndefined()
    expect(first.cargo!.oilTons).toBeLessThan(oil)
    expect(share(state, 'urakaze')).toBeGreaterThan(0.9)
    // On its way home again.
    expect(distanceNmi(striking.route.at(-1)!, home)).toBeLessThan(1)
    expect(state.messages.some(message => message.kind === 'rendezvous' && /has fuelled from 1st Supply Group/.test(message.detail ?? ''))).toBe(true)
  }, 120_000)

  it('sends an oiler force to wait at a point, and refuses it for a force without one', () => {
    const state = december()
    const second = force(state, '2nd Supply Group')
    const at = { lat: 35, lon: 175 }
    expect(applyCommand(state, world, 'japan', { type: 'Rendezvous', taskForceId: second.id, at })).toEqual({ ok: true })
    expect(second.rendezvous).toMatchObject({ role: 'give', phase: 'closing' })
    expect(second.route.at(-1)).toEqual(at)
    const striking = force(state, 'Carrier Striking Force')
    expect(applyCommand(state, world, 'japan', { type: 'Rendezvous', taskForceId: striking.id, at })).toMatchObject({ ok: false })
    // A route from the player calls it off.
    applyCommand(state, world, 'japan', { type: 'SetRoute', taskForceId: second.id, destination: { lat: 30, lon: 165 } })
    expect(second.rendezvous).toBeUndefined()
  })

  it('is not proposed to a force already as full as a meeting would leave it', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    expect(proposeOil(state, world, striking)?.name).toMatch(/Supply Group/)
    for (const id of striking.shipIds) ship(state, id).fuelTons = classOf(world.data, id)!.fuel.tons
    expect(proposeOil(state, world, striking)).toBeUndefined()
  })

  it('can send an oiler from a base to meet a force', () => {
    const state = december()
    const main = force(state, 'Main Body')
    const result = applyCommand(state, world, 'japan', { type: 'Rendezvous', taskForceId: main.id, fromBase: 'kure' })
    expect(result.ok).toBe(true)
    const oiler = state.taskForces.find(each => each.name === `Oiler for ${main.name}`)!
    expect(oiler.rendezvous?.withId).toBe(main.id)
    expect(oiler.cargo!.oilTons).toBeGreaterThan(0)
  })
})

describe('fuelling at sea', () => {
  it('passes oil from a big ship to a destroyer of her force at 12 knots or less, and never below her own way to oil', () => {
    const state = december()
    const group = only(state, 'Carrier Striking Force', ['kirishima', 'urakaze'])
    const { calm } = places(state)
    group.position = calm
    ship(state, 'urakaze').fuelTons = 50
    group.speedKnots = 20
    hourOfAtSea(state, world)
    expect(ship(state, 'urakaze').fuelTons).toBe(50)
    expect(group.fuelling?.held).toBe('speed')
    group.speedKnots = BIG_SHIP_FUELLING_KNOTS
    const before = ship(state, 'kirishima').fuelTons
    hourOfAtSea(state, world)
    expect(ship(state, 'urakaze').fuelTons).toBeGreaterThan(50)
    expect(ship(state, 'kirishima').fuelTons).toBeLessThan(before)
    expect(group.fuelling?.from).toBe('Kirishima')
    // A big ship with only her own way home gives nothing.
    ship(state, 'kirishima').fuelTons = classOf(world.data, 'kirishima')!.fuel.tons * 0.3
    const was = ship(state, 'urakaze').fuelTons
    hourOfAtSea(state, world)
    expect(ship(state, 'urakaze').fuelTons).toBe(was)
  })

  it('stops in heavy weather, and says so', () => {
    const state = december()
    const first = force(state, '1st Supply Group')
    const { gale } = places(state)
    first.position = gale
    ship(state, 'kasumi').fuelTons = 100
    hourOfAtSea(state, world)
    expect(ship(state, 'kasumi').fuelTons).toBe(100)
    expect(first.fuelling).toMatchObject({ held: 'sea' })
    expect(first.fuelling!.windKnots).toBeGreaterThanOrEqual(FUELLING_WIND_KNOTS)
  })

  it('tops up oilers and tankers from the cargo too', () => {
    const state = december()
    const first = force(state, '1st Supply Group')
    ship(state, 'kyokuto-maru').fuelTons = 100
    fuelShips(state, world, first.cargo!, first.shipIds, 0.7)
    expect(ship(state, 'kyokuto-maru').fuelTons).toBeGreaterThan(100)
  })
})

describe('a ship running dry', () => {
  it('puts the question to the player, and a tow slows the force and costs the tower fuel', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    striking.speedKnots = 24
    const urakaze = ship(state, 'urakaze')
    urakaze.fuelTons = burnTonsPerHour(classOf(world.data, 'urakaze')!, 24) * 5
    hourOfDryShips(state, world)
    const decision = striking.dryShip!
    expect(decision).toMatchObject({ shipId: 'urakaze' })
    expect(decision.towerId).toBeDefined()
    expect(decision.fuelFromId).toBeDefined()
    expect(state.messages.at(-1)).toMatchObject({ kind: 'shipRunningDry', shipId: 'urakaze' })
    expect(applyCommand(state, world, 'japan', { type: 'DecideDryShip', taskForceId: striking.id, decisionId: decision.id, choice: 'tow' }).ok).toBe(true)
    expect(striking.tows).toEqual([{ shipId: 'urakaze', byId: decision.towerId, speedKnots: 24 }])
    expect(striking.speedKnots).toBe(TOW_KNOTS)
    const tower = ship(state, decision.towerId!)
    const before = tower.fuelTons
    const towedBefore = urakaze.fuelTons
    hourOfFuel(state, world.data)
    expect(before - tower.fuelTons).toBeGreaterThan(burnTonsPerHour(classOf(world.data, tower.id)!, TOW_KNOTS))
    expect(urakaze.fuelTons).toBe(towedBefore)
    expect(applyCommand(state, world, 'japan', { type: 'SetSpeed', taskForceId: striking.id, knots: 20 })).toMatchObject({ ok: false })
  })

  it('can be fuelled by slowing, or left with an escort to wait for oil', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    striking.speedKnots = 24
    ship(state, 'urakaze').fuelTons = 5
    hourOfDryShips(state, world)
    expect(decideDryShip(state, world, striking, 'fuel')).toBeUndefined()
    expect(striking.speedKnots).toBe(BIG_SHIP_FUELLING_KNOTS)
    expect(striking.slowedToFuel).toEqual({ speedKnots: 24 })
    striking.speedKnots = 24
    delete striking.slowedToFuel
    ship(state, 'isokaze').fuelTons = 0
    hourOfDryShips(state, world)
    expect(striking.dryShip?.shipId).toBe('isokaze')
    expect(decideDryShip(state, world, striking, 'leave')).toBeUndefined()
    const behind = force(state, 'Isokaze, waiting for oil')
    expect(behind.shipIds).toHaveLength(2)
    expect(behind.awaitingOil).toBe(true)
    expect(striking.shipIds).not.toContain('isokaze')
  })

  it('is decided at once by the staff for a force it runs', () => {
    const state = december('allies')
    const striking = force(state, 'Carrier Striking Force')
    striking.speedKnots = 24
    ship(state, 'urakaze').fuelTons = 5
    hourOfDryShips(state, world)
    expect(striking.dryShip).toBeUndefined()
    expect(striking.speedKnots).toBe(BIG_SHIP_FUELLING_KNOTS)
    expect(state.messages.some(message => message.kind === 'shipRunningDry')).toBe(false)
  })
})

describe('the staff and fuel', () => {
  it('slows a force it runs to the speed that makes its way, and meets an oiler force rather than crawl', () => {
    const state = december('allies')
    const striking = force(state, 'Carrier Striking Force')
    striking.speedKnots = 26
    advanceSeconds(state, world, 2 * HOUR)
    expect(striking.rendezvous?.withId).toBe(force(state, '1st Supply Group').id)
    expect(striking.speedKnots).toBeLessThanOrEqual(fastestToMake(state, world.data, striking, distanceNmi(striking.position, striking.rendezvous!.at) * 1.15) ?? 26)
  })

  it('a convoy that has unloaded at a base with oil fuels there before turning back', () => {
    const state = december()
    const result = applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'kure', shipIds: [], name: 'Test convoy', loading: { merchants: { [Object.keys(state.bases.find(base => base.id === 'kure')!.shipping).find(classId => world.data.classes[classId]?.type === 'oiler')!]: 1 }, oilTons: 1000 } })
    expect(result.ok).toBe(true)
    const convoy = state.taskForces.at(-1)!
    convoy.convoy = { from: 'kure', to: 'kure' }
    const tanker = ship(state, convoy.shipIds[0]!)
    tanker.fuelTons = 100
    // One that lies off, its ships not to wait inside (`harbours.ts`).
    state.bases.find(base => base.id === 'kure')!.shunned = state.time
    hourOfConvoys(state, world)
    // Its oil goes ashore first.
    expect(convoy.unloading).toEqual({ base: 'kure' })
    hourOfUnloading(state, world)
    hourOfConvoys(state, world)
    expect(convoy.convoy.topUp).toBe(true)
    expect(tanker.fuelTons).toBeGreaterThan(100)
  })

  it('warns nothing for an order a force has the fuel for', () => {
    const state = december()
    const striking = force(state, 'Carrier Striking Force')
    expect(fuelWarning(state, world, striking)).toBeUndefined()
  })
})
