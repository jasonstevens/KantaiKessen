import { describe, expect, it } from 'vitest'
import type { ShipType } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfContests } from './contest.ts'
import { dayOfOilers, dayOfScreens, dayOfStations, gatherEscortCarriers, gatherHeavies, stationFor } from './stations.ts'
import { fitShips } from './theatre.ts'

const world = loadWorld()
const typeOf = (id: string): ShipType | undefined => classOf(world.data, id)?.type

/** The war of June 1942 with the Marines ashore on Guadalcanal, no field used and no enemy ship placed. */
function fighting(): SimState {
  const state = createWar(world, '1942-06-08', 3)
  state.squadrons = []
  for (const side of ['allies', 'japan'] as const) {
    state.estimates[side].fields = {}
    state.estimates[side].groups = []
  }
  const base = state.bases.find(each => each.id === 'guadalcanal')!
  base.side = 'japan'
  base.ashore = { side: 'allies', troops: [{ unitId: Object.keys(world.data.groundUnits)[0]!, men: 9000 }], since: state.time, suppliesTons: 4000 }
  for (const id of ['rabaul', 'espiritu-santo']) state.bases.find(each => each.id === id)!.oilTons = 80_000
  // Japan's fleet is home from Midway: her cruisers and destroyers lie at Truk.
  for (const ship of state.ships) {
    const type = typeOf(ship.id)
    if (ship.side !== 'japan' || ship.sunk || ship.laidUp || ship.elsewhere || (type !== 'destroyer' && type !== 'heavyCruiser')) continue
    for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => id !== ship.id)
    delete ship.taskForceId
    delete ship.damage
    ship.base = 'truk'
    ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
  }
  state.taskForces = state.taskForces.filter(taskForce => taskForce.shipIds.length > 0)
  dayOfContests(state, world)
  return state
}

const sent = (state: SimState, side: Side): ShipState[] => state.taskForces
  .filter(taskForce => taskForce.side === side && taskForce.name.endsWith('striking force'))
  .flatMap(taskForce => taskForce.shipIds.map(id => state.ships.find(ship => ship.id === id)!))

describe('the station of a base being fought for', () => {
  it('is Rabaul for Japan at Guadalcanal and Espiritu Santo for the Allies', () => {
    const state = fighting()
    expect(stationFor(state, world, 'japan', 'guadalcanal')?.id).toBe('rabaul')
    expect(stationFor(state, world, 'allies', 'guadalcanal')?.id).toBe('espiritu-santo')
  })

  it('is not within reach of a field the enemy is believed to use, nor short of oil', () => {
    const state = fighting()
    state.estimates.japan.fields = { gasmata: { aircraft: 20, asOf: state.time } }
    state.bases.find(each => each.id === 'gasmata')!.side = 'allies'
    expect(stationFor(state, world, 'japan', 'guadalcanal')?.id).not.toBe('rabaul')
    state.estimates.japan.fields = {}
    state.bases.find(each => each.id === 'rabaul')!.oilTons = 9000
    expect(stationFor(state, world, 'japan', 'guadalcanal')?.id).not.toBe('rabaul')
  })

  it('is sent cruisers with destroyers', () => {
    const state = fighting()
    dayOfStations(state, world, 'japan')
    const types = sent(state, 'japan').map(ship => typeOf(ship.id))
    expect(types.length).toBeGreaterThanOrEqual(3)
    expect(types).toContain('destroyer')
    for (const taskForce of state.taskForces.filter(each => each.name === 'Rabaul striking force')) expect(taskForce.mission).toEqual({ kind: 'retire', base: 'rabaul' })
    const contest = state.contests.find(each => each.side === 'japan' && each.base === 'guadalcanal')!
    expect(contest).toMatchObject({ role: 'defend', station: 'rabaul' })
  })

  it('is sent nothing by day through the reach of aircraft that have been seen to sink ships, without cover', () => {
    const state = fighting()
    dayOfStations(state, world, 'japan')
    expect(sent(state, 'japan').length).toBeGreaterThan(0)
    const held = fighting()
    held.bases.find(each => each.id === 'guadalcanal')!.side = 'allies'
    held.estimates.japan.fields = { guadalcanal: { aircraft: 40, asOf: held.time, strikers: { aircraft: 40, asOf: held.time, reachNmi: 1500 } } }
    held.bases.find(each => each.id === 'guadalcanal')!.ashore!.side = 'japan'
    dayOfContests(held, world)
    dayOfStations(held, world, 'japan')
    expect(sent(held, 'japan')).toEqual([])
  })

  it('gets no more ships than its oil would fill twice', () => {
    const state = fighting()
    const rabaul = state.bases.find(each => each.id === 'rabaul')!
    for (const ship of state.ships) if (ship.base === 'rabaul') delete ship.base
    rabaul.oilTons = 12_000
    for (let day = 0; day < 5; day++) dayOfStations(state, world, 'japan')
    const tanks = sent(state, 'japan').reduce((sum, ship) => sum + classOf(world.data, ship.id)!.fuel.tons, 0)
    expect(tanks).toBeGreaterThan(0)
    expect(tanks).toBeLessThanOrEqual(6000)
  })

  it('keeps its ships for the base, from every other call on them', () => {
    const state = fighting()
    const contest = state.contests.find(each => each.side === 'japan' && each.base === 'guadalcanal')!
    const cruiser = state.ships.find(ship => ship.side === 'japan' && ship.base !== undefined && !ship.damage && typeOf(ship.id) === 'heavyCruiser' && ship.laidUp === undefined)!
    contest.station = cruiser.base!
    contest.wanted = { cruisers: 8, destroyers: 12 }
    const cruisers = (forBase?: string): string[] => fitShips(state, world.data, cruiser.base!, 'japan', forBase).filter(each => each.type === 'heavyCruiser').map(each => each.ship.id)
    expect(cruisers('guadalcanal')).toContain(cruiser.id)
    expect(cruisers()).not.toContain(cruiser.id)
    expect(cruisers('lae')).not.toContain(cruiser.id)
  })

  it('is chosen by what the staff believes, not by where the enemy is', () => {
    const run = (moved: boolean): unknown => {
      const state = fighting()
      if (moved) for (const taskForce of state.taskForces) if (taskForce.side === 'allies') taskForce.position = { lat: -4, lon: 152.5 }
      dayOfStations(state, world, 'japan')
      return [state.contests.filter(each => each.side === 'japan'), sent(state, 'japan').map(ship => ship.id)]
    }
    expect(run(true)).toEqual(run(false))
  })
})

describe('a landing held for want of ships', () => {
  it('has heavy ships brought up to the port its cover would come from, one force at a time and never all a navy has', () => {
    const state = fighting()
    for (const ship of state.ships) {
      const type = typeOf(ship.id)
      if (ship.side !== 'japan' || ship.sunk || ship.laidUp || ship.elsewhere || (type !== 'battleship' && type !== 'heavyCruiser' && type !== 'destroyer')) continue
      for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => id !== ship.id)
      delete ship.taskForceId
      ship.base = 'hashirajima'
      ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    }
    state.taskForces = state.taskForces.filter(taskForce => taskForce.shipIds.length > 0)
    const [target, staging] = ['port-moresby', 'rabaul'].map(id => state.bases.find(each => each.id === id)!)
    const going = (): SimState['taskForces'] => state.taskForces.filter(taskForce => taskForce.side === 'japan' && taskForce.name.endsWith('heavy force'))
    gatherHeavies(state, world, 'japan', target!, staging!)
    expect(going().map(taskForce => taskForce.mission)).toEqual([{ kind: 'retire', base: 'rabaul' }])
    const types = going()[0]!.shipIds.map(typeOf)
    expect(types.filter(type => type === 'battleship')).toHaveLength(2)
    expect(types).toContain('heavyCruiser')
    expect(types).toContain('destroyer')
    gatherHeavies(state, world, 'japan', target!, staging!)
    expect(going()).toHaveLength(1)
  })

  it('and where no port near has oil for many, one with less gets those its oil would fill twice', () => {
    const state = fighting()
    for (const ship of state.ships) {
      const type = typeOf(ship.id)
      if (ship.side !== 'japan' || ship.sunk || ship.laidUp || ship.elsewhere || (type !== 'battleship' && type !== 'heavyCruiser' && type !== 'destroyer')) continue
      for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => id !== ship.id)
      delete ship.taskForceId
      ship.base = 'hashirajima'
      ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    }
    state.taskForces = state.taskForces.filter(taskForce => taskForce.shipIds.length > 0)
    for (const base of state.bases) base.oilTons = base.id === 'hashirajima' ? 200_000 : base.id === 'rabaul' ? 12_000 : 0
    const [target, staging] = ['port-moresby', 'rabaul'].map(id => state.bases.find(each => each.id === id)!)
    gatherHeavies(state, world, 'japan', target!, staging!)
    const [force] = state.taskForces.filter(taskForce => taskForce.side === 'japan' && taskForce.name.endsWith('heavy force'))
    const heavies = force!.shipIds.filter(id => typeOf(id) === 'battleship' || typeOf(id) === 'heavyCruiser')
    expect(heavies.length).toBeGreaterThan(0)
    expect(heavies.reduce((sum, id) => sum + classOf(world.data, id)!.fuel.tons, 0)).toBeLessThanOrEqual(6000)
  })
})

describe('heavy ships in port without a screen', () => {
  /** Every ship of the navy's put to sea or out of reach but these, each fuelled in its port. */
  function lying(side: Side, ports: Record<string, readonly [ShipType, number][]>): SimState {
    const state = createWar(world, '1942-06-08', 3)
    state.squadrons = []
    state.taskForces = []
    state.contests = []
    for (const each of ['allies', 'japan'] as const) state.estimates[each].groups = []
    const navy = side === 'japan' ? 'japan' : 'unitedStates'
    const free = state.ships.filter(ship => ship.side === side && !ship.sunk && !ship.elsewhere && world.data.ships[ship.id]?.navy === navy)
    for (const ship of state.ships) {
      delete ship.taskForceId
      ship.laidUp = { until: state.time + 1e9, why: 'Under repair' }
    }
    for (const [base, wanted] of Object.entries(ports)) {
      for (const [type, count] of wanted) {
        for (let left = count; left > 0; left--) {
          const [ship] = free.splice(free.findIndex(each => typeOf(each.id) === type), 1)
          delete ship!.laidUp
          delete ship!.damage
          ship!.base = base
          ship!.fuelTons = classOf(world.data, ship!.id)!.fuel.tons
        }
      }
    }
    return state
  }
  const screens = (state: SimState): string[][] => state.taskForces.filter(each => each.mission?.kind === 'retire').map(each => [(each.mission as { base: string }).base, ...each.shipIds.map(id => typeOf(id) ?? '')])

  it('are sent destroyers from the nearest port with some over, on both sides', () => {
    for (const [side, far, near] of [['japan', 'kobe', 'truk'], ['allies', 'auckland', 'noumea']] as const) {
      const state = lying(side, { [far]: [['battleship', 2]], [near]: [['destroyer', 12]] })
      dayOfScreens(state, world, side)
      expect(screens(state)).toEqual([[far, 'destroyer', 'destroyer', 'destroyer', 'destroyer']])
      // Those on their way are waited for.
      dayOfScreens(state, world, side)
      expect(screens(state)).toHaveLength(1)
    }
  })

  it('are sent an oiler for each group of carriers that has none, on both sides, but not from a port that needs its own', () => {
    for (const [side, far, near] of [['japan', 'kobe', 'truk'], ['allies', 'pearl-harbor', 'noumea']] as const) {
      const state = lying(side, { [near]: [['fleetCarrier', 2]], [far]: [['oiler', 3]] })
      for (const base of state.bases) base.shipping = {}
      dayOfOilers(state, world, side)
      expect(screens(state)).toEqual([[near, 'oiler']])
      // One on its way is counted: a single group wants no more.
      dayOfOilers(state, world, side)
      expect(screens(state)).toHaveLength(1)
      const kept = lying(side, { [near]: [['fleetCarrier', 2]], [far]: [['fleetCarrier', 2], ['oiler', 1]] })
      for (const base of kept.bases) base.shipping = {}
      dayOfOilers(kept, world, side)
      expect(screens(kept)).toEqual([])
    }
  })

  it('are sent none that a port needs for its own, or the last it has', () => {
    for (const [side, far, near] of [['japan', 'kobe', 'truk'], ['allies', 'auckland', 'noumea']] as const) {
      for (const [destroyers, battleships] of [[2, 0], [6, 2]] as const) {
        const state = lying(side, { [far]: [['battleship', 2]], [near]: [['destroyer', destroyers], ['battleship', battleships]] })
        dayOfScreens(state, world, side)
        expect(screens(state)).toEqual([])
      }
    }
  })

  it('are left alone where they have half the screen they want', () => {
    const state = lying('japan', { kobe: [['battleship', 2], ['destroyer', 2]], truk: [['destroyer', 12]] })
    dayOfScreens(state, world, 'japan')
    expect(screens(state)).toEqual([])
  })

  it('and escort carriers are brought up to where a landing waits for cover, until a division of them is there', () => {
    const state = lying('allies', { 'pearl-harbor': [['escortCarrier', 1], ['destroyer', 4]] })
    const [carrier] = state.ships.filter(ship => ship.base === 'pearl-harbor' && typeOf(ship.id) === 'escortCarrier')
    const squadron = createWar(world, '1942-06-08', 3).squadrons.find(each => each.side === 'allies' && 'shipId' in each.home)!
    const target = state.bases.find(each => each.id === 'tarawa')!
    state.estimates.allies.fields = {}
    state.bases.find(each => each.id === 'suva')!.oilTons = 80_000
    // One with no aircraft of its own is no cover.
    gatherEscortCarriers(state, world, 'allies', target)
    expect(state.taskForces).toEqual([])
    state.squadrons = [{ ...squadron, strength: 12, home: { shipId: carrier!.id } }]
    for (let day = 0; day < 2; day++) gatherEscortCarriers(state, world, 'allies', target)
    expect(state.taskForces.map(each => each.name.endsWith('escort carrier force'))).toEqual([true])
    const [force] = state.taskForces
    expect(force!.shipIds.map(typeOf)).toContain('destroyer')
    expect(distanceNmi(world.data.bases[(force!.mission as { base: string }).base]!.position, world.data.bases.tarawa!.position)).toBeLessThanOrEqual(1500)
  })
})
