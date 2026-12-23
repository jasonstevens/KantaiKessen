import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeOfDate } from '../data/check.ts'
import { detect } from '../detect/contacts.ts'
import { capture } from '../land/invasion.ts'
import { burnTonsPerHour, classOf, hourOfFuel, rangeNmi } from '../logistics/fuel.ts'
import { SECONDS_PER_DAY } from '../logistics/supply.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { lightAt } from '../world/sky.ts'
import { destination } from '../world/geometry.ts'
import { routeLengthNmi } from '../world/pathfinding.ts'
import { updateEngagements } from './engagement.ts'
import { type SubmarineEvent, dayOfPatrols, hourOfPatrols, hourOfSubmarines, submarineLog } from './submarine.ts'
import { PASSING, passingBench } from './submarineBench.ts'

const world = loadWorld()
/** Open sea north of the Marshalls, far from any base. */
const SEA = { lat: 20, lon: 170 }

function war(human: 'allies' | 'japan' = 'allies'): SimState {
  const state = createWar(world, '1941-12-08', 9)
  state.human = human
  state.squadrons = []
  state.taskForces = []
  for (const ship of state.ships) {
    if (ship.taskForceId === undefined) continue
    delete ship.taskForceId
    ship.elsewhere = { where: 'out of the test' }
  }
  return state
}

/** Forms a task force from ships lying at a base and puts it where the test wants it. */
function force(state: SimState, side: 'allies' | 'japan', base: string, ids: string[], at = SEA, loading = {}): TaskForce {
  const name = `Force ${state.nextId}`
  expect(applyCommand(state, world, side, { type: 'FormTaskForce', base, shipIds: ids, name, loading })).toEqual({ ok: true })
  const taskForce = state.taskForces.find(each => each.name === name)!
  taskForce.position = { ...at }
  return taskForce
}

const lying = (state: SimState, base: string, type: string, count: number): string[] =>
  state.ships.filter(ship => ship.base === base && !ship.laidUp && classOf(world.data, ship.id)?.type === type).slice(0, count).map(ship => ship.id)

/** Sets the clock to the next hour that is light, or dark, at a place. */
function until(state: SimState, dark: boolean): void {
  state.time = Math.ceil(state.time / 3600) * 3600
  while (lightAt(state.time, SEA).daylight < 0.5 !== dark) state.time += 3600
}

describe('a submarine force', () => {
  it('is one from the moment it forms, dives by day near the enemy, and is neither seen nor brought to a gun action while it is down', () => {
    const state = war()
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    expect(boats.submerged).toBe(false)
    const enemy = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 2), { lat: SEA.lat, lon: SEA.lon + 0.1 })
    until(state, false)
    boats.attackedAt = state.time
    hourOfSubmarines(state, world)
    expect(boats.submerged).toBe(true)
    detect(state, world)
    expect(state.contacts.some(contact => contact.side === 'allies' && contact.taskForceId === boats.id)).toBe(false)
    updateEngagements(state, world)
    expect(state.engagements).toEqual([])
    // On the surface she can be seen, and still does not fight with guns.
    boats.submerged = false
    detect(state, world)
    expect(state.contacts.some(contact => contact.side === 'allies' && contact.taskForceId === boats.id)).toBe(true)
    updateEngagements(state, world)
    expect(state.engagements).toEqual([])
    expect(enemy.submerged).toBeUndefined()
  })

  it('drains her battery under water and must come up when it is flat', () => {
    const state = war()
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    boats.patrol = { centre: { ...SEA }, radiusNmi: 60, targets: 'warships', onStation: true }
    until(state, false)
    hourOfSubmarines(state, world)
    expect(boats.submerged).toBe(true)
    hourOfSubmarines(state, world)
    expect(boat.battery).toBeLessThan(1)
    boat.battery = 0.01
    hourOfSubmarines(state, world)
    expect(boats.submerged).toBe(false)
    hourOfSubmarines(state, world)
    expect(boat.battery).toBeGreaterThan(0.1)
  })

  it('attacks what passes within her reach with a spread, and both sides hear of it', () => {
    const state = war()
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const convoy = force(state, 'allies', 'pearl-harbor', [], { lat: SEA.lat, lon: SEA.lon + 0.03 }, { merchants: { [Object.keys(state.bases.find(base => base.id === 'pearl-harbor')!.shipping)[0]!]: 4 } })
    convoy.speedKnots = 8
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    until(state, false)
    let hit = false
    for (let tries = 0; tries < 60 && !hit; tries++) {
      delete boats.attackedAt
      for (const each of state.taskForces) delete each.submarineAlert
      delete boats.passedBy
      delete boat.tubes
      delete boat.reloads
      hourOfSubmarines(state, world)
      hit = state.ships.some(ship => convoy.shipIds.includes(ship.id) && ship.damage !== undefined) || state.ships.some(ship => ship.sunk?.how !== undefined && ship.side === 'allies')
    }
    expect(hit).toBe(true)
    expect(state.messages.some(message => message.kind === 'submarineAttack' && message.side === 'japan' && message.shipId === boat.id)).toBe(true)
    expect(state.messages.some(message => message.kind === 'submarineAttacked' && message.side === 'allies')).toBe(true)
    // Unescorted merchant ships can't hunt her.
    expect(boat.sunk).toBeUndefined()
    expect(boats.submerged).toBe(true)
  })

  it('is hunted by the escorts of what she attacks, and lost to them often enough late in the war', () => {
    const state = war()
    state.time = timeOfDate('1944-08-01')
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 6), { lat: SEA.lat, lon: SEA.lon + 0.03 }).speedKnots = 10
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    until(state, false)
    for (let tries = 0; tries < 400 && !boat.sunk; tries++) {
      delete boats.attackedAt
      for (const each of state.taskForces) delete each.submarineAlert
      delete boats.passedBy
      delete boat.tubes
      delete boat.reloads
      hourOfSubmarines(state, world)
    }
    expect(boat.sunk?.how).toBe('Depth charged')
    expect(state.messages.some(message => message.kind === 'submarineLost' && message.side === 'japan' && message.shipId === boat.id)).toBe(true)
    expect(state.messages.some(message => message.kind === 'shipSunk' && message.shipId === boat.id)).toBe(false)
    expect(state.messages.some(message => message.kind === 'enemyShipSunk' && message.side === 'allies')).toBe(true)
  })

  it('gets one approach at a force under way: one she fails to get in on has gone by, and its screen is hard to get past', () => {
    const state = war()
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const fast = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 6), { lat: SEA.lat, lon: SEA.lon + 0.03 })
    fast.speedKnots = 22
    // Under way: with nowhere to go it would lie stopped, whatever its speed.
    fast.route = [{ lat: SEA.lat + 5, lon: SEA.lon }]
    until(state, false)
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    let attacks = 0
    for (let tries = 0; tries < 200 && !boat.sunk; tries++) {
      delete boats.attackedAt
      for (const each of state.taskForces) delete each.submarineAlert
      delete boats.passedBy
      delete boat.tubes
      delete boat.reloads
      const before = state.messages.length
      hourOfSubmarines(state, world)
      if (state.messages.length > before) attacks++
      else expect(boats.passedBy).toEqual({ taskForceId: fast.id, time: state.time })
    }
    // By day against 22 knots and six destroyers she gets in a few times in a hundred.
    expect(attacks).toBeLessThan(20)
    delete boats.attackedAt
    boats.passedBy = { taskForceId: fast.id, time: state.time }
    const before = state.messages.length
    for (let hour = 0; hour < 5; hour++) hourOfSubmarines(state, world)
    expect(state.messages.length).toBe(before)
  })
})

describe('patrols', () => {
  it('are for submarines only, and a route from the admiral ends one', () => {
    const state = war()
    const destroyers = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 2), { lat: 21, lon: -158.5 })
    const patrol = { centre: { lat: 22, lon: -160 }, radiusNmi: 60, targets: 'warships' as const }
    expect(applyCommand(state, world, 'allies', { type: 'SetPatrol', taskForceId: destroyers.id, patrol })).toEqual({ ok: false, reason: 'Only a task force of submarines can be given a patrol.' })
    const boats = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'submarine', 1), { lat: 21, lon: -158.5 })
    expect(applyCommand(state, world, 'allies', { type: 'SetPatrol', taskForceId: boats.id, patrol })).toEqual({ ok: true })
    expect(boats.route.length).toBeGreaterThan(0)
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: boats.id, destination: { lat: 21, lon: -159 } })).toEqual({ ok: true })
    expect(boats.patrol).toBeUndefined()
  })

  it('are sailed by the staff for the stations least watched, kept for their time, and brought home', () => {
    const state = war('japan')
    state.time = Math.ceil(state.time / SECONDS_PER_DAY) * SECONDS_PER_DAY
    for (const base of state.bases) base.shipping = {}
    dayOfPatrols(state, world)
    const allied = state.taskForces.filter(taskForce => taskForce.side === 'allies' && taskForce.patrol)
    expect(allied).toHaveLength(4)
    expect(new Set(allied.map(taskForce => `${taskForce.patrol!.centre.lat},${taskForce.patrol!.centre.lon}`)).size).toBe(4)
    expect(allied.every(taskForce => taskForce.patrol!.targets === 'merchants' && taskForce.staff)).toBe(true)
    // The player's own boats stay in port once they take them from the staff.
    expect(state.taskForces.filter(taskForce => taskForce.side === 'japan' && taskForce.patrol)).toHaveLength(4)
    expect(applyCommand(state, world, 'japan', { type: 'SetStaff', what: 'submarines', on: false })).toEqual({ ok: true })
    const before = state.taskForces.filter(taskForce => taskForce.side === 'japan').length
    dayOfPatrols(state, world)
    expect(state.taskForces.filter(taskForce => taskForce.side === 'japan')).toHaveLength(before)
    // One of them is put on her station, keeps it, and is sent home when her time is up.
    const boats = allied[0]!
    boats.position = { ...boats.patrol!.centre }
    hourOfPatrols(state, world)
    expect(boats.patrol!.onStation).toBe(true)
    expect(state.messages.some(message => message.kind === 'submarineOnStation' && message.taskForceId === boats.id)).toBe(true)
    boats.patrol!.until = state.time
    hourOfPatrols(state, world)
    expect(boats.patrol!.back).toBe(true)
    expect(boats.route.length).toBeGreaterThan(0)
    const home = world.data.bases[boats.patrol!.home!]!
    boats.position = { ...home.position }
    boats.route = []
    hourOfPatrols(state, world)
    expect(state.taskForces.includes(boats)).toBe(false)
    expect(state.ships.find(ship => ship.id === boats.shipIds[0])!.base).toBe(boats.patrol!.home)
  })

  it('run in a whole war without stopping it', () => {
    const state = createWar(world, '1941-12-08', 3)
    advanceSeconds(state, world, 3 * SECONDS_PER_DAY)
    expect(state.taskForces.filter(taskForce => taskForce.patrol).length).toBeGreaterThan(10)
  }, 120_000)
})

describe('a boat whose home port falls', () => {
  const homeless = (): { state: SimState; boats: TaskForce } => {
    const state = war()
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    boats.staff = true
    boats.patrol = { centre: { ...SEA }, radiusNmi: 60, targets: 'warships', home: 'kwajalein', onStation: true, until: state.time - 1 }
    return { state, boats }
  }
  const lose = (state: SimState, ids: (id: string) => boolean): void => {
    for (const base of state.bases) if (base.side === 'japan' && ids(base.id)) base.side = 'allies'
  }

  it('goes to the nearest port of her side\'s left that can take her, whether it fell before she turned for home or after', () => {
    for (const turned of [false, true]) {
      const { state, boats } = homeless()
      if (turned) hourOfPatrols(state, world)
      lose(state, id => id === 'kwajalein')
      hourOfPatrols(state, world)
      const home = boats.patrol!.home!
      expect(home).not.toBe('kwajalein')
      expect(state.bases.find(base => base.id === home)!.side).toBe('japan')
      expect(world.data.bases[home]!.port).not.toBe('anchorage')
      expect(boats.route.length).toBeGreaterThan(0)
      boats.position = { ...world.data.bases[home]!.position }
      hourOfPatrols(state, world)
      expect(state.taskForces).not.toContain(boats)
    }
  })

  it('lies where she is with none left, and makes for one as soon as there is', () => {
    const { state, boats } = homeless()
    lose(state, () => true)
    hourOfPatrols(state, world)
    expect(boats.patrol).toMatchObject({ back: true })
    expect(boats.route).toEqual([])
    state.bases.find(base => base.id === 'truk')!.side = 'japan'
    hourOfPatrols(state, world)
    expect(boats.patrol!.home).toBe('truk')
    expect(boats.route.length).toBeGreaterThan(0)
  })

  it('and who was lying in it is bound for another', () => {
    const state = war()
    const inPort = lying(state, 'kwajalein', 'submarine', 2)
    for (const ship of state.ships) if (ship.base === 'kwajalein' && !inPort.includes(ship.id)) ship.elsewhere = { where: 'out of the test' }
    capture(state, world, state.bases.find(base => base.id === 'kwajalein')!, 'allies', [])
    const fled = state.taskForces.find(each => each.shipIds.includes(inPort[0]!))!
    expect(fled.patrol).toMatchObject({ back: true })
    fled.position = { ...world.data.bases[fled.patrol!.home!]!.position }
    hourOfPatrols(state, world)
    expect(state.ships.find(ship => ship.id === inPort[0])!.base).toBe(fled.patrol!.home)
  })
})

describe('a submarine\'s target', () => {
  /** In what share of 200 hours, or of those until it is sunk, a boat fires on a force ordered to steam at 30 knots, lying dead without fuel or not. */
  const attacks = (dead: boolean): number => {
    const state = war()
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 1), { lat: SEA.lat, lon: SEA.lon + 0.03 })
    target.speedKnots = 30
    target.route = [{ lat: SEA.lat + 5, lon: SEA.lon }]
    target.outOfFuel = dead
    until(state, false)
    let fired = 0
    let tries = 0
    while (tries < 200) {
      tries++
      delete boats.attackedAt
      delete boats.passedBy
      delete target.submarineAlert
      const told = state.messages.at(-1)?.id ?? 0
      state.messages = state.messages.slice(-1)
      for (const ship of state.ships) {
        delete ship.sunk
        delete ship.damage
        delete ship.tubes
        delete ship.reloads
      }
      hourOfSubmarines(state, world)
      if (state.messages.some(message => message.id > told && message.kind === 'submarineAttack')) fired++
      if (!state.taskForces.includes(target) || target.shipIds.length === 0 || boats.shipIds.length === 0) break
    }
    return fired / tries
  }

  it('lying dead is one at no speed, whatever was ordered', () => {
    // Submerged by day she has next to no chance on 30 knots; one lying close by and stopped she gets in on more often than not.
    expect(attacks(false)).toBeLessThan(0.15)
    expect(attacks(true)).toBeGreaterThan(0.5)
  })
})

describe('a submarine sunk by the escorts', () => {
  it('is told of once, whether or not they held a contact on her', () => {
    for (const held of [true, false]) {
      let told: number | undefined
      for (let seed = 1; seed <= 60 && told === undefined; seed++) {
        const state = war()
        state.seed = seed
        state.time = timeOfDate('1944-08-01')
        const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
        const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
        force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 6), { lat: SEA.lat, lon: SEA.lon + 0.03 }).speedKnots = 5
        until(state, false)
        if (held) detect(state, world)
        for (let tries = 0; tries < 10 && !boat.sunk; tries++) {
          delete boats.attackedAt
          delete boats.passedBy
          hourOfSubmarines(state, world)
        }
        if (boat.sunk) told = state.messages.filter(message => message.side === 'allies' && message.kind === 'enemyShipSunk').length
      }
      expect(told).toBe(1)
    }
  })
})

describe('a submarine and a force that passes her', () => {
  /** What a boat makes of a force in so many hours, each begun afresh: it lies or steams as the test sets it before each. */
  const watch = (state: SimState, boats: TaskForce, target: TaskForce, hours: number): SubmarineEvent[] => {
    const events: SubmarineEvent[] = []
    submarineLog.on = event => events.push(event)
    const at = { ...target.position }
    const route = target.route.map(each => ({ ...each }))
    for (let hour = 0; hour < hours; hour++) {
      delete boats.attackedAt
      delete boats.passedBy
      delete target.submarineAlert
      target.position = { ...at }
      target.route = route.map(each => ({ ...each }))
      for (const ship of state.ships) {
        delete ship.sunk
        delete ship.damage
        delete ship.tubes
        delete ship.reloads
        delete ship.battery
      }
      hourOfSubmarines(state, world)
      if (!state.taskForces.includes(boats) || !state.taskForces.includes(target)) break
    }
    delete submarineLog.on
    return events
  }
  const approaches = (events: SubmarineEvent[]) => events.flatMap(event => (event.kind === 'approach' ? [event] : []))
  const onStation = (state: SimState, at = SEA): TaskForce => {
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1), at)
    boats.patrol = { centre: { ...at }, radiusNmi: 60, targets: 'warships', onStation: true }
    return boats
  }

  it('does not attack one lying in port', () => {
    const state = war()
    const port = world.data.bases['pearl-harbor']!.position
    const at = destination(port, 200, 4)
    const boats = onStation(state, at)
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 2), port)
    expect(watch(state, boats, target, 60)).toEqual([])
    // Lying stopped as near her out at sea, it is one she finds.
    target.position = destination(port, 200, 8)
    expect(approaches(watch(state, boats, target, 20)).length).toBeGreaterThan(0)
  })

  it('makes nothing of one that goes by out of her sight', () => {
    const state = war()
    const boats = onStation(state)
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 4), destination(destination(SEA, 90, 30), 180, 10))
    target.speedKnots = 16
    target.route = [destination(target.position, 0, 100)]
    until(state, false)
    expect(watch(state, boats, target, 40)).toEqual([])
  })

  it('gets to a fast one only where it comes nearly over her, and to a slow one she can follow wherever she finds it', () => {
    const reached = (offNmi: number, knots: number, merchants: boolean): number => {
      const state = war()
      const boats = onStation(state)
      const kind = Object.keys(state.bases.find(base => base.id === 'pearl-harbor')!.shipping)[0]!
      const start = destination(destination(SEA, 90, offNmi), 180, knots / 2)
      const target = force(state, 'allies', 'pearl-harbor', merchants ? [] : lying(state, 'pearl-harbor', 'destroyer', 6), start, merchants ? { merchants: { [kind]: 4 } } : {})
      target.speedKnots = knots
      target.route = [destination(start, 0, 100)]
      until(state, false)
      const found = approaches(watch(state, boats, target, 40))
      expect(found.length).toBeGreaterThan(10)
      return found.filter(event => event.reaches).length / found.length
    }
    expect(reached(0.5, 25, false)).toBe(1)
    expect(reached(5, 25, false)).toBeLessThan(0.1)
    expect(reached(5, 9, true)).toBe(1)
  })

  it('has only what she hears of a force with a carrier\'s aircraft over it by day', () => {
    const found = (flying: boolean): number => {
      const state = createWar(world, '1941-12-08', 9)
      const carrier = state.ships.find(ship => ship.id === 'enterprise-cv-6') ?? state.ships.find(ship => ship.side === 'allies' && classOf(world.data, ship.id)?.type === 'fleetCarrier' && state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === ship.id))!
      const target = state.taskForces.find(each => each.shipIds.includes(carrier.id))!
      const boat = state.taskForces.find(each => each.side === 'japan' && each.submerged !== undefined)!
      state.taskForces = [target, boat]
      if (!flying) state.squadrons = []
      boat.position = { ...SEA }
      boat.patrol = { centre: { ...SEA }, radiusNmi: 60, targets: 'warships', onStation: true }
      target.position = destination(SEA, 90, 9)
      target.route = []
      until(state, false)
      return approaches(watch(state, boat, target, 10)).length
    }
    expect(found(false)).toBeGreaterThan(5)
    expect(found(true)).toBe(0)
  })

  it('fires on, hits and is lost to fast forces about as often as the record has it', () => {
    // The record (`doc/verification.md`, "Submarines against fast forces"): of 20 sightings of carrier forces 4 led to
    // an attack; of 21 attacks on carriers under way 10 had a hit; and nearly one torpedo in five hit.
    const carriers = passingBench(world, PASSING[0]!, 1500)
    expect(carriers.firedOn / carriers.found).toBeGreaterThan(0.1)
    expect(carriers.firedOn / carriers.found).toBeLessThan(0.3)
    expect((carriers.hits + carriers.duds) / carriers.fired).toBeGreaterThan(0.12)
    expect((carriers.hits + carriers.duds) / carriers.fired).toBeLessThan(0.26)
    expect(carriers.withHit / carriers.firedOn).toBeGreaterThan(0.35)
    expect(carriers.withHit / carriers.firedOn).toBeLessThan(0.65)
    expect(carriers.boatsLost).toBeGreaterThan(0)
    // A convoy is fired on over several times the width of sea.
    const convoy = passingBench(world, PASSING[2]!, 600)
    expect(convoy.firedOnNmi).toBeGreaterThan(3 * carriers.firedOnNmi)
  }, 120_000)
})

describe('boats at sea when the war opens', () => {
  it('leave their stations on the record\'s day, for home or for where they were sent on to', () => {
    const state = createWar(world, '1941-12-08', 1)
    const forces = world.data.scenarios['1941-12-08']!.forces
    const opening = [...state.taskForces]
    for (const [index, given] of forces.entries()) {
      if (given.patrolUntil === undefined) continue
      const boats = opening[index]!
      state.taskForces = [boats]
      hourOfPatrols(state, world)
      state.time = state.startTime
      expect(boats.patrol!.until).toBe(timeOfDate(given.patrolUntil))
      state.time = timeOfDate(given.patrolUntil)
      hourOfPatrols(state, world)
      if (given.patrolThen) {
        expect(boats.patrol!.centre).toEqual(given.patrolThen.position)
        expect(boats.patrol!.back).toBeUndefined()
        boats.position = { ...given.patrolThen.position }
        hourOfPatrols(state, world)
        expect(boats.patrol!.until).toBe(given.patrolThen.until === undefined ? state.time + 30 * SECONDS_PER_DAY : timeOfDate(given.patrolThen.until))
      } else expect(boats.patrol!.back).toBe(true)
      state.time = state.startTime
    }
  })
})

describe('a boat far from home', () => {
  it('starts back while she has the fuel for the way, and gets there on it', () => {
    const state = war()
    const boat = lying(state, 'pearl-harbor', 'submarine', 1)
    const ship = state.ships.find(each => each.id === boat[0])
    const shipClass = classOf(world.data, ship!.id)!
    const home = world.data.bases['pearl-harbor']!.position
    const at = destination(home, 270, 2500)
    const boats = force(state, 'allies', 'pearl-harbor', boat, at)
    boats.staff = true
    boats.speedKnots = shipClass.fuel.atKnots + 2
    boats.patrol = { centre: { ...at }, radiusNmi: 60, targets: 'merchants', home: 'pearl-harbor', onStation: true, until: state.time + 30 * SECONDS_PER_DAY }
    const range = () => rangeNmi(shipClass, ship!.fuelTons, shipClass.fuel.atKnots)
    // With twice the way in her tanks she stays; with a little over the way she goes, no faster than it lasts.
    ship!.fuelTons = shipClass.fuel.tons * (5000 / shipClass.fuel.enduranceNmi)
    hourOfPatrols(state, world)
    expect(boats.patrol.back).toBeUndefined()
    ship!.fuelTons = shipClass.fuel.tons * (3300 / shipClass.fuel.enduranceNmi)
    hourOfPatrols(state, world)
    expect(boats.patrol.back).toBe(true)
    expect(range()).toBeGreaterThan(2500)
    expect(rangeNmi(shipClass, ship!.fuelTons, boats.speedKnots)).toBeGreaterThan(routeLengthNmi(boats.position, boats.route))
  })

  it('burns under water what the speed her battery gives costs, not what the speed she was ordered would', () => {
    const state = war()
    const boat = lying(state, 'pearl-harbor', 'submarine', 1)
    const ship = state.ships.find(each => each.id === boat[0])!
    const shipClass = classOf(world.data, ship.id)!
    const boats = force(state, 'allies', 'pearl-harbor', boat, SEA)
    boats.route = [destination(SEA, 90, 200)]
    boats.speedKnots = shipClass.fuel.atKnots
    const burnt = (submerged: boolean): number => {
      ship.fuelTons = shipClass.fuel.tons
      boats.submerged = submerged
      hourOfFuel(state, world.data)
      return shipClass.fuel.tons - ship.fuelTons
    }
    expect(burnt(false)).toBeCloseTo(burnTonsPerHour(shipClass, shipClass.fuel.atKnots))
    expect(burnt(true)).toBeCloseTo(burnTonsPerHour(shipClass, shipClass.submerged!.atKnots))
  })
})
