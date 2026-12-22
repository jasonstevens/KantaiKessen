import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { ShipBattle, ShipState, SimState } from '../state.ts'
import { advanceSeconds, tick, tickSeconds } from '../step.ts'
import { buildView } from '../view.ts'
import { destination } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type BenchForce, benchState, runBench } from './bench.ts'
import { BENCHES } from './benches.ts'
import { applyTorpedoHit, condition, decide, ensureDamage, modelOf, stability } from './damage.ts'
import { stations } from './formation.ts'
import { type FireControl, hitChance, mainReachYards, solutionCap, tableAt, trackTarget } from './gunnery.ts'
import { moveShip, rangeYards, turnRateLimit, turnTo } from './kinematics.ts'
import { leadCourse, reliability, settingFor } from './torpedo.ts'

const world = loadWorld()
const NIGHT = timeFromGmt(1942, 8, 8, 14, 38)
const NOON = timeFromGmt(1942, 8, 8, 1, 0)
const SAVO = { lat: -9.2, lon: 159.8 }

function found(id: string) {
  const model = modelOf(world.data, id)
  if (!model) throw new Error(`No ship "${id}".`)
  return model
}

/** Two forces a number of miles apart, the Japanese to the north, both stopped unless given a speed. */
function meeting(time: number, nmi: number, options: { speedKnots?: number; japan?: string[]; allies?: string[] } = {}): SimState {
  const forces: BenchForce[] = [
    { side: 'japan', name: 'North', position: destination(SAVO, 0, nmi), heading: 180, speedKnots: options.speedKnots ?? 0, ships: options.japan ?? ['chokai', 'aoba'] },
    { side: 'allies', name: 'South', position: SAVO, heading: 0, speedKnots: options.speedKnots ?? 0, ships: options.allies ?? ['canberra', 'chicago'] },
  ]
  return benchState(world, 7, time, forces)
}

function battleOf(state: SimState, id: string): ShipBattle {
  const battle = state.ships.find(ship => ship.id === id)?.battle
  if (!battle) throw new Error(`${id} is not in action.`)
  return battle
}

describe('the ship model', () => {
  it('gives every class compartments and the systems its data names, with a magazine under every turret', () => {
    for (const [id, shipClass] of Object.entries(world.data.classes)) {
      const ship = Object.entries(world.data.ships).find(([, entry]) => entry.class === id)?.[0]
      if (!ship) continue
      const { model } = found(ship)
      expect(model.compartments.length, id).toBeGreaterThanOrEqual(15)
      expect(model.compartments.length, id).toBeLessThanOrEqual(90)
      expect(model.systems.filter(system => system.kind === 'turret').length, id).toBe(shipClass.main.length)
      expect(model.systems.filter(system => system.kind === 'magazine').length, id).toBe(shipClass.main.length)
      expect(model.systems.some(system => system.kind === 'boiler'), id).toBe(true)
      expect(model.systems.some(system => system.kind === 'turbine'), id).toBe(true)
      expect(model.reserveTons, id).toBeGreaterThan(0)
      expect(model.gmM, id).toBeGreaterThan(0)
      for (const compartment of model.compartments) for (const neighbour of compartment.neighbours) expect(model.compartments[neighbour]?.neighbours, id).toContain(compartment.index)
    }
  })
})

describe('a class\'s machinery spaces', () => {
  it('take about the 4,500 tons that filled all four of Houston\'s', () => {
    const { model } = found('houston-cleveland')
    const tons = model.compartments.filter(c => c.level === 'hold' && c.side === 'centre' && (c.kind === 'boilerRoom' || c.kind === 'engineRoom')).reduce((sum, c) => sum + c.floodableM3 * 1.025, 0)
    expect(tons).toBeGreaterThan(4500 * 0.75)
    expect(tons).toBeLessThan(4500 * 1.25)
  })

  it('are two side by side where a centreline bulkhead divides them, each with its own boilers or engines', () => {
    const { shipClass, model } = found('atago')
    expect(shipClass.layout.centrelineBulkhead).toBe(true)
    const rooms = model.compartments.filter(c => c.kind === 'boilerRoom' || c.kind === 'engineRoom')
    expect(rooms.every(c => c.side === 'centrePort' || c.side === 'centreStarboard')).toBe(true)
    for (const room of rooms) expect(model.systems.filter(system => system.compartment === room.index && (system.kind === 'boiler' || system.kind === 'turbine')).length).toBe(1)
    const damage = ensureDamage({ id: 'atago', side: 'japan', fuelTons: 1000 }, model)
    for (const room of rooms.filter(c => c.side === 'centreStarboard')) damage.flood[room.index] = room.floodableM3
    expect(stability(model, damage).list).toBeGreaterThan(5)
  })
})

describe('stability and condition', () => {
  it('lists towards the flooded side, trims by the flooded end, and stays upright flooded evenly', () => {
    const { model } = found('canberra')
    const ship: ShipState = { id: 'canberra', side: 'allies', fuelTons: 1000 }
    const damage = ensureDamage(ship, model)
    expect(stability(model, damage)).toMatchObject({ list: 0, floodTons: 0 })
    const starboard = model.compartments.filter(compartment => compartment.level === 'hold' && compartment.side === 'starboard')
    for (const compartment of starboard.slice(0, 4)) damage.flood[compartment.index] = compartment.floodableM3
    const listing = stability(model, damage)
    expect(listing.list).toBeGreaterThan(1)
    expect(listing.trimM).toBeGreaterThan(0)
    const port = model.compartments.filter(compartment => compartment.level === 'hold' && compartment.side === 'port')
    for (const compartment of port.slice(0, 4)) damage.flood[compartment.index] = compartment.floodableM3
    expect(Math.abs(stability(model, damage).list)).toBeLessThan(listing.list / 2)
    // A space part full of water costs stability that a full one doesn't.
    const full = stability(model, damage).gmM
    for (const compartment of port.slice(0, 4)) damage.flood[compartment.index] = compartment.floodableM3 / 2
    expect(stability(model, damage).gmM).toBeLessThan(full)
  })

  it('stops a ship with no steam, and silences her turrets with no power', () => {
    const { shipClass, model } = found('chokai')
    const ship: ShipState = { id: 'chokai', side: 'japan', fuelTons: 1000 }
    const damage = ensureDamage(ship, model)
    const whole = condition(shipClass, model, damage)
    expect(whole.maxSpeedKnots).toBeCloseTo(shipClass.machinery.maxSpeedKnots, 0)
    expect(whole.turrets.every(Boolean)).toBe(true)
    for (const system of model.systems) if (system.kind === 'boiler') damage.systems[system.index] = 0
    const cold = condition(shipClass, model, damage)
    expect(cold.steam).toBe(0)
    expect(cold.maxSpeedKnots).toBe(0)
    // The emergency diesels still give some power.
    expect(cold.power).toBeGreaterThan(0)
    for (const system of model.systems) if (system.kind === 'dieselGenerator') damage.systems[system.index] = 0
    const dead = condition(shipClass, model, damage)
    expect(dead.power).toBe(0)
    expect(dead.turrets.some(Boolean)).toBe(false)
    expect(dead.fireMain).toBe(false)
  })

  it('floods and lists a ship a torpedo hits, and lets her captain turn down what the damage control officer asks', () => {
    const state = meeting(NIGHT, 300)
    const ship = state.ships.find(candidate => candidate.id === 'canberra')!
    const { model } = found('canberra')
    for (let hit = 0; hit < 2 && !ship.sunk; hit++) applyTorpedoHit({ state, world }, ship, { warheadKg: 490, along: 0.5 + hit * 0.1, from: 'starboard' })
    const damage = ship.damage!
    // The sea comes in over minutes, not at once.
    advanceSeconds(state, world, 600)
    expect(damage.torpedoHits).toBe(2)
    expect(damage.floodTons).toBeGreaterThan(500)
    expect(damage.list).toBeGreaterThan(0)
    expect(damage.crewLost).toBeGreaterThan(0)
    expect(condition(found('canberra').shipClass, model, damage).maxSpeedKnots).toBeLessThan(31)
    // Whatever is put to her captain can be declined, and isn't put again at once.
    damage.decisions.push({ id: 999, kind: 'counterFlood', compartments: [], reason: 'A test', raised: state.time, deadline: state.time + 600 })
    expect(decide({ state, world }, ship, 999, false)).toBe(true)
    expect(damage.decisions.some(decision => decision.id === 999)).toBe(false)
    expect(damage.declined.some(declined => declined.kind === 'counterFlood')).toBe(true)
    expect(decide({ state, world }, ship, 999, true)).toBe(false)
  })
})

describe('kinematics and formations', () => {
  it('turns no faster than a ship of her length can, and loses way in the turn', () => {
    expect(turnTo(350, 10)).toBe(20)
    expect(turnTo(10, 350)).toBe(-20)
    const { shipClass } = found('chokai')
    const battle: ShipBattle = { position: SAVO, heading: 0, speedKnots: 30, orderedHeading: 180, orderedSpeed: 30, turnRate: 0, solution: 0, nextFire: [], seen: false }
    const limit = turnRateLimit(shipClass.dimensions.lengthM, 30)
    expect(limit).toBeGreaterThan(1)
    expect(limit).toBeLessThan(4)
    let last = battle.heading
    for (let second = 0; second < 60; second++) {
      moveShip(battle, shipClass, 34, true, 1)
      expect(Math.abs(turnTo(last, battle.heading))).toBeLessThanOrEqual(limit + 1e-9)
      last = battle.heading
    }
    const inTurn = battle.speedKnots
    expect(inTurn).toBeLessThan(28)
    for (let second = 0; second < 240; second++) moveShip(battle, shipClass, 34, true, 1)
    expect(battle.heading).toBeCloseTo(180, 5)
    expect(battle.speedKnots).toBeGreaterThan(inTurn)
    // She took a tactical diameter of some hundreds of yards to come round, not none.
    expect(rangeYards(SAVO, battle.position)).toBeGreaterThan(500)
  })

  it('gives every ship of a task force a station of her own', () => {
    const state = meeting(NIGHT, 20, { japan: ['chokai', 'aoba', 'kako', 'kinugasa', 'furutaka', 'tenryu', 'yubari'] })
    const taskForce = state.taskForces[0]!
    for (const formation of ['abreast', 'column', 'screen'] as const) {
      taskForce.formation = formation
      const places = stations(world.data, taskForce)
      expect(places.map(place => place.shipId).toSorted()).toEqual([...taskForce.shipIds].toSorted())
      const keys = new Set(places.map(place => `${place.ahead.toFixed(3)},${place.right.toFixed(3)}`))
      expect(keys.size).toBe(places.length)
    }
    taskForce.formation = 'column'
    const column = stations(world.data, taskForce)
    expect(column.every(place => place.right === 0)).toBe(true)
    expect(column.every(place => place.ahead <= 0)).toBe(true)
  })
})

describe('gunnery', () => {
  const control = (time: number, changes: Partial<FireControl> = {}): FireControl => ({ light: lightAt(time, SAVO), radar: false, directors: 2, othersFiring: 0, crew: 1, ...changes })

  it('reads a range table between its lines, and not beyond it', () => {
    const table = world.data.rangeTables['ijn-20cm-50-3rd-year-type-no-2']!
    const near = tableAt(table, 10000)!
    const far = tableAt(table, 20000)!
    const between = tableAt(table, 15500)!
    expect(far.timeOfFlightSeconds).toBeGreaterThan(near.timeOfFlightSeconds)
    expect(between.timeOfFlightSeconds).toBeGreaterThan(near.timeOfFlightSeconds)
    expect(between.timeOfFlightSeconds).toBeLessThan(far.timeOfFlightSeconds)
    expect(far.angleOfFallDegrees).toBeGreaterThan(near.angleOfFallDegrees)
    expect(tableAt(table, 100000)).toBeUndefined()
    expect(mainReachYards(world.data, found('chokai').shipClass)).toBeGreaterThan(25000)
  })

  it('builds a solution on a steady target, slower and less far at night, and loses it when either ship turns', () => {
    const steady = (time: number, changes: Partial<FireControl> = {}): number => {
      const firer: ShipBattle = { position: SAVO, heading: 0, speedKnots: 20, orderedHeading: 0, orderedSpeed: 20, turnRate: 0, solution: 0.1, nextFire: [], seen: true }
      const target: ShipBattle = { ...firer }
      for (let second = 0; second < 240; second++) trackTarget(firer, target, control(time, changes), 10000)
      return firer.solution
    }
    expect(steady(NOON)).toBeCloseTo(solutionCap(control(NOON), 10000), 5)
    expect(steady(NIGHT)).toBeLessThan(steady(NOON))
    expect(steady(NIGHT, { radar: true })).toBeGreaterThan(steady(NIGHT))
    expect(steady(NOON, { directors: 0 })).toBeLessThan(steady(NOON))
    const firer: ShipBattle = { position: SAVO, heading: 0, speedKnots: 20, orderedHeading: 0, orderedSpeed: 20, turnRate: 0, solution: 0.8, nextFire: [], seen: true }
    const turning: ShipBattle = { ...firer, turnRate: 2 }
    for (let second = 0; second < 20; second++) trackTarget(firer, turning, control(NOON), 10000)
    expect(firer.solution).toBeLessThan(0.6)
  })

  it('hits more often closer, with a better solution, by day and on a broadside target', () => {
    const { shipClass } = found('canberra')
    const chance = (yards: number, solution: number, night = false, angle = 90): number => hitChance(shipClass, yards, 10 + yards / 1500, angle, solution, night)
    expect(chance(5000, 0.8)).toBeGreaterThan(chance(15000, 0.8))
    expect(chance(15000, 0.8)).toBeGreaterThan(chance(25000, 0.8))
    expect(chance(10000, 0.8)).toBeGreaterThan(chance(10000, 0.2))
    expect(chance(10000, 0.8)).toBeGreaterThan(chance(10000, 0.8, true))
    // Recorded hit rates in action ran from a fraction of a per cent at long range to about a tenth close in.
    expect(chance(20000, 0.6)).toBeLessThan(0.03)
    expect(chance(5000, 0.8, true)).toBeGreaterThan(0.03)
    expect(chance(5000, 0.8, true)).toBeLessThan(0.3)
  })
})

describe('torpedoes', () => {
  it('aims off for a target holding her course, and knows one that cannot be caught', () => {
    const target = destination(SAVO, 0, 4)
    const course = leadCourse(SAVO, target, 90, 20, 40)!
    // Thirty degrees ahead of a beam target at half the torpedo's speed.
    expect(course).toBeCloseTo(30, 0)
    expect(leadCourse(SAVO, target, 0, 30, 20)).toBeUndefined()
  })

  it('sets the fastest speed that reaches, and fails more while its recorded faults stand', () => {
    const type93 = world.data.torpedoes['ijn-61cm-type-93']!
    const fastest = Math.max(...type93.settings.map(setting => setting.knots))
    expect(settingFor(type93, 5000)?.knots).toBe(fastest)
    expect(settingFor(type93, 30000)?.knots).toBeLessThan(fastest)
    expect(settingFor(type93, 100000)).toBeUndefined()
    const mark15 = world.data.torpedoes['usn-21in-mark-15']!
    expect(reliability(mark15, timeFromGmt(1942, 8, 8, 0, 0))).toBeLessThan(reliability(mark15, timeFromGmt(1944, 8, 8, 0, 0)))
    // The Mark 15 had more wrong with it in 1942 than the Type 93 did.
    expect(reliability(type93, timeFromGmt(1942, 8, 8, 0, 0))).toBeGreaterThan(reliability(mark15, timeFromGmt(1942, 8, 8, 0, 0)))
  })
})

describe('engagements', () => {
  it('puts forces in action only once one knows of the other, and steps by the second only while ships can fire', () => {
    const apart = meeting(NOON, 120, { speedKnots: 0 })
    advanceSeconds(apart, world, 600)
    expect(apart.engagements).toEqual([])
    expect(tickSeconds(apart)).toBe(60)
    expect(apart.ships.every(ship => ship.battle === undefined)).toBe(true)

    // In sight of each other by day, but far outside gun range.
    const sighted = meeting(NOON, 13)
    advanceSeconds(sighted, world, 600)
    expect(sighted.engagements).toHaveLength(1)
    expect(sighted.ships.every(ship => ship.battle !== undefined)).toBe(true)
    expect(sighted.messages.some(message => message.kind === 'battleBegins')).toBe(true)

    const close = meeting(NOON, 6)
    advanceSeconds(close, world, 900)
    expect(close.hot).toBe(true)
    expect(tickSeconds(close)).toBe(1)
    expect(close.ships.some(ship => (ship.damage?.shellHits ?? 0) > 0)).toBe(true)
  })

  it('lets a force leave an action by drawing off, its ships riding on its position again', () => {
    const state = meeting(NOON, 13)
    advanceSeconds(state, world, 600)
    expect(state.engagements).toHaveLength(1)
    state.taskForces[0]!.position = destination(SAVO, 0, 400)
    for (const ship of state.ships) if (ship.taskForceId === state.taskForces[0]!.id && ship.battle) ship.battle.position = destination(SAVO, 0, 400)
    advanceSeconds(state, world, 600)
    expect(state.engagements).toEqual([])
    expect(state.ships.every(ship => ship.battle === undefined)).toBe(true)
  })

  it('breaks off an action in which nobody fights, until one force closes the other', () => {
    // Two oilers in sight of each other: neither can fire, and both turn away.
    const state = meeting(NOON, 13, { japan: ['erimo'], allies: ['brazos'] })
    advanceSeconds(state, world, 600)
    expect(state.engagements).toHaveLength(1)
    // Two hours of that, told short: left to it they would draw right apart.
    state.engagements[0]!.opened -= 2 * 3600
    advanceSeconds(state, world, 120)
    expect(state.engagements).toEqual([])
    expect(state.ships.every(ship => ship.battle === undefined)).toBe(true)
    expect(Object.keys(state.brokenOff)).toHaveLength(1)
    const apart = Object.values(state.brokenOff)[0]!
    // Still near each other, and still not in action.
    advanceSeconds(state, world, 600)
    expect(state.engagements).toEqual([])
    // One closes the other: they are in action again.
    const [north, south] = state.taskForces as [typeof state.taskForces[number], typeof state.taskForces[number]]
    north.position = destination(south.position, 0, Math.max(1, apart - 8))
    advanceSeconds(state, world, 120)
    expect(state.engagements).toHaveLength(1)
    expect(state.brokenOff).toEqual({})
    // And drawn right apart, the pair is forgotten.
    state.engagements[0]!.opened -= 2 * 3600
    advanceSeconds(state, world, 120)
    expect(Object.keys(state.brokenOff)).toHaveLength(1)
    north.position = destination(south.position, 0, 400)
    advanceSeconds(state, world, 120)
    expect(state.brokenOff).toEqual({})
  })

  it('keeps an action going while ships are fighting', () => {
    const state = meeting(NOON, 6)
    advanceSeconds(state, world, 900)
    expect(state.engagements).toHaveLength(1)
    expect(state.brokenOff).toEqual({})
  })

  it('plays the same battle from the same seed, and carries on the same from a save made in the middle of it', () => {
    const play = (state: SimState, seconds: number): SimState => {
      advanceSeconds(state, world, seconds)
      return state
    }
    const bench = BENCHES.savoIsland!
    const first = play(benchState(world, 5, bench.time, bench.forces), 3600)
    const second = play(benchState(world, 5, bench.time, bench.forces), 3600)
    expect(second).toEqual(first)
    expect(first.ships.some(ship => (ship.damage?.shellHits ?? 0) > 0)).toBe(true)
    const half = play(benchState(world, 5, bench.time, bench.forces), 1500)
    expect(half.salvos.length + half.torpedoes.length).toBeGreaterThan(0)
    const loaded = play(structuredClone(half), 2100)
    expect(loaded).toEqual(first)
    const other = play(benchState(world, 6, bench.time, bench.forces), 3600)
    expect(other).not.toEqual(first)
  })
})

describe('the conn and battle orders', () => {
  function inAction(): SimState {
    const state = meeting(NOON, 13)
    state.human = 'japan'
    advanceSeconds(state, world, 600)
    return state
  }

  it('gives the conn of one ship at a time, only in action, and steers her as ordered', () => {
    const quiet = meeting(NOON, 200)
    expect(applyCommand(quiet, world, 'japan', { type: 'TakeConn', shipId: 'chokai' }).ok).toBe(false)
    const state = inAction()
    expect(applyCommand(state, world, 'japan', { type: 'SetHelm', shipId: 'chokai', heading: 90, speedKnots: 20 }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'TakeConn', shipId: 'chokai' }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'TakeConn', shipId: 'chokai' }).ok).toBe(true)
    expect(applyCommand(state, world, 'japan', { type: 'TakeConn', shipId: 'aoba' }).ok).toBe(true)
    expect(state.ships.filter(ship => ship.conned).map(ship => ship.id)).toEqual(['aoba'])
    expect(applyCommand(state, world, 'japan', { type: 'SetHelm', shipId: 'aoba', heading: 400, speedKnots: 20 }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'SetHelm', shipId: 'aoba', heading: 90, speedKnots: 20 }).ok).toBe(true)
    for (let second = 0; second < 300; second++) tick(state, world)
    expect(battleOf(state, 'aoba').heading).toBeCloseTo(90, 0)
    expect(battleOf(state, 'aoba').speedKnots).toBeCloseTo(20, 0)
    expect(buildView(state, world, 'japan').taskForces[0]!.ships.find(ship => ship.id === 'aoba')).toMatchObject({ conned: true, battle: { orderedHeading: 90, orderedSpeed: 20 } })
    expect(applyCommand(state, world, 'japan', { type: 'ReleaseConn', shipId: 'aoba' }).ok).toBe(true)
    expect(state.ships.some(ship => ship.conned)).toBe(false)
  })

  it('takes a task force where its battle orders say, and holds its fire when told to', () => {
    const state = inAction()
    const id = state.taskForces[0]!.id
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { heading: 360 } }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { speedKnots: 99 } }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'SetBattleOrders', taskForceId: id, orders: { heading: 90 } }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { heading: 180, speedKnots: 30, holdFire: true, formation: 'column' } }).ok).toBe(true)
    // It closes to point-blank range without firing another shot; the enemy fires on it.
    const shells = (): number[] => state.ships.filter(ship => ship.side === 'japan').flatMap(ship => ship.rounds ?? [])
    const alliedHits = (): number => state.ships.filter(ship => ship.side === 'allies').reduce((sum, ship) => sum + (ship.damage?.shellHits ?? 0), 0)
    const before = { shells: shells(), hits: alliedHits() }
    for (let second = 0; second < 1500; second++) tick(state, world)
    expect(battleOf(state, 'chokai').heading).toBeCloseTo(180, 0)
    const japanese = state.ships.filter(ship => ship.side === 'japan')
    expect(shells()).toEqual(before.shells)
    expect(alliedHits()).toBe(before.hits)
    expect(japanese.some(ship => (ship.damage?.shellHits ?? 0) > 0)).toBe(true)
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { heading: null, speedKnots: null, holdFire: false, formation: null } }).ok).toBe(true)
    expect(state.taskForces[0]!.orders).not.toHaveProperty('heading')
    expect(state.taskForces[0]!.formation).toBeUndefined()
  })
})

describe('what a side is shown of a battle', () => {
  it('shows its own ships in full, the enemy only where seen and never by their damage, and its ships lost', () => {
    const bench = BENCHES.savoIsland!
    const state = benchState(world, 3, bench.time, bench.forces)
    advanceSeconds(state, world, 1500)
    const japan = buildView(state, world, 'japan', 'chokai')
    const seen = state.ships.filter(ship => ship.side === 'allies' && !ship.sunk && ship.battle?.seen)
    expect(japan.battle.marks).toHaveLength(seen.length)
    expect(japan.battle.marks.length).toBeGreaterThan(0)
    for (const mark of japan.battle.marks) {
      expect(Object.keys(mark).toSorted().filter(key => !['byRadar', 'classId', 'contactId', 'name', 'searchlight'].includes(key))).toEqual(['beamM', 'burning', 'firing', 'heading', 'lengthM', 'lit', 'mark', 'navy', 'outline', 'position', 'speedKnots', 'type'])
    }
    expect(JSON.stringify(japan.taskForces)).not.toContain('canberra')
    expect(japan.taskForces.every(taskForce => taskForce.side === 'japan')).toBe(true)
    expect(japan.detail?.shipId).toBe('chokai')
    expect(japan.detail?.compartments.length).toBe(found('chokai').model.compartments.length)
    // The other side can't open her.
    expect(buildView(state, world, 'allies', 'chokai').detail).toBeUndefined()
    // Its own torpedoes, and only those of the enemy's it has sighted.
    expect(japan.battle.torpedoes.filter(torpedo => !torpedo.own)).toHaveLength(state.torpedoes.filter(torpedo => torpedo.side === 'allies' && torpedo.sighted).length)
    expect(japan.battle.torpedoes.filter(torpedo => torpedo.own)).toHaveLength(state.torpedoes.filter(torpedo => torpedo.side === 'japan').length)

    advanceSeconds(state, world, 5700)
    const lost = state.ships.filter(ship => ship.side === 'allies' && ship.sunk).map(ship => ship.id)
    expect(buildView(state, world, 'allies').lost.map(ship => ship.id).toSorted()).toEqual(lost.toSorted())
    expect(buildView(state, world, 'japan').lost.every(ship => state.ships.find(candidate => candidate.id === ship.id)?.side === 'japan')).toBe(true)
  })
})

describe('the Savo Island bench', () => {
  it('brackets the night: the Allied cruisers wrecked by gunfire and torpedoes, the Japanese little hurt', () => {
    const bench = BENCHES.savoIsland!
    const seeds = 12
    const totals = { alliedSunk: 0, alliedOut: 0, japaneseSunk: 0, alliedHits: 0, japaneseHits: 0, torpedoHits: 0, japaneseShells: 0 }
    for (let seed = 1; seed <= seeds; seed++) {
      const outcome = runBench(world, benchState(world, seed, bench.time, bench.forces), bench.minutes)
      totals.alliedSunk += outcome.allies.sunk.length
      totals.alliedOut += outcome.allies.sunk.length + outcome.allies.crippled.length
      totals.japaneseSunk += outcome.japan.sunk.length
      totals.alliedHits += outcome.allies.shellHits
      totals.japaneseHits += outcome.japan.shellHits
      totals.torpedoHits += outcome.allies.torpedoHits
      totals.japaneseShells += outcome.japan.shells
    }
    // Recorded: four of five Allied cruisers sunk and the fifth torpedoed, by some 1,850 shells and about five torpedo hits; no Japanese ship lost.
    expect(totals.alliedSunk / seeds).toBeGreaterThan(1)
    expect(totals.alliedOut / seeds).toBeGreaterThan(2)
    expect(totals.japaneseSunk / seeds).toBeLessThan(1)
    expect(totals.alliedHits / seeds).toBeGreaterThan(100)
    expect(totals.alliedHits / seeds).toBeLessThan(400)
    expect(totals.torpedoHits / seeds).toBeGreaterThan(2)
    expect(totals.torpedoHits / seeds).toBeLessThan(10)
    expect(totals.japaneseShells / seeds).toBeGreaterThan(900)
    expect(totals.japaneseShells / seeds).toBeLessThan(3700)
    expect(totals.japaneseHits).toBeLessThan(totals.alliedHits / 2)
  }, 60000)
})

describe('the other surface benches', () => {
  /** A bench over a few seeds: what each side lost (sunk or abandoned), fired and took, a seed. */
  function spread(key: string, seeds: number) {
    const bench = BENCHES[key]!
    const totals = { allies: { lost: 0, torpedoes: 0, shellHits: 0, torpedoHits: 0 }, japan: { lost: 0, torpedoes: 0, shellHits: 0, torpedoHits: 0 } }
    const lostIn = new Map<string, number>()
    for (let seed = 1; seed <= seeds; seed++) {
      const outcome = runBench(world, benchState(world, seed, bench.time, bench.forces), bench.minutes)
      for (const side of ['allies', 'japan'] as const) {
        totals[side].lost += (outcome[side].sunk.length + outcome[side].abandoned.length) / seeds
        totals[side].torpedoes += outcome[side].torpedoes / seeds
        totals[side].shellHits += outcome[side].shellHits / seeds
        totals[side].torpedoHits += outcome[side].torpedoHits / seeds
        for (const id of [...outcome[side].sunk, ...outcome[side].abandoned]) lostIn.set(id, (lostIn.get(id) ?? 0) + 1)
      }
    }
    return { ...totals, lostIn }
  }

  it('every bench names ships the data has, at sea', () => {
    for (const bench of Object.values(BENCHES)) {
      for (const force of bench.forces) {
        expect(isLand(world.mask, force.position.lat, force.position.lon), `${bench.name}: ${force.name}`).toBe(false)
        for (const id of force.ships) expect(world.data.ships[id], `${bench.name}: ${id}`).toBeDefined()
      }
    }
  })

  it('Cape Esperance: the column caught unready takes far the worse of the gunfire', () => {
    const { allies, japan } = spread('capeEsperance', 6)
    expect(japan.shellHits).toBeGreaterThan(allies.shellHits * 3)
    expect(allies.lost).toBeLessThan(1)
  }, 60000)

  it('Guadalcanal, the first night: a melee that costs both sides ships', () => {
    // Twelve seeds: thirty lose Japan over four ships each, and yet four of them can come out at one.
    const { allies, japan } = spread('guadalcanalFirst', 12)
    expect(allies.lost).toBeGreaterThan(2)
    expect(japan.lost).toBeGreaterThan(1)
  }, 90000)

  it('Guadalcanal, the second night: destroyers lost on both sides', () => {
    // Twelve seeds: at under a ship a side, four are too few to tell the average from chance.
    const { allies, japan } = spread('guadalcanalSecond', 12)
    expect(allies.lost).toBeGreaterThan(0.5)
    expect(japan.lost).toBeGreaterThan(0.5)
  }, 90000)

  it('Java Sea: the Allied force loses the more ships', () => {
    // Twelve seeds: thirty lose the Allies 1.9 ships to 0.7, and yet four of them can come out level.
    const { allies, japan } = spread('javaSea', 12)
    expect(allies.lost).toBeGreaterThan(japan.lost)
    expect(allies.lost).toBeGreaterThan(1)
  }, 90000)

  it('Surigao Strait: the destroyers attack with torpedoes and the battleships do not get through', () => {
    const { allies, japan, lostIn } = spread('surigaoStrait', 4)
    expect(allies.torpedoes).toBeGreaterThan(60)
    expect(japan.lost).toBeGreaterThan(3)
    expect(lostIn.get('yamashiro')).toBe(4)
    expect(lostIn.get('fuso')).toBe(4)
  }, 90000)

  it('Tassafaronga: destroyers breaking off fire their torpedoes, and they hit', () => {
    // Twenty seeds: six fall either side of the 44 torpedoes on record by chance alone.
    const { allies, japan } = spread('tassafaronga', 20)
    expect(japan.torpedoes).toBeGreaterThan(40)
    expect(allies.torpedoHits).toBeGreaterThan(2)
    expect(japan.lost).toBeLessThan(3)
  }, 90000)
})
