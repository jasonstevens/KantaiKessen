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
import { hourOfAntiSubmarine } from '../air/antiSubmarine.ts'
import { updateEngagements } from './engagement.ts'
import { beginHunt } from './submarineHunt.ts'
import { dayOfPatrols, hourOfPatrols } from '../logistics/patrols.ts'
import { PASSING, passingBench, submarineSeconds, submarineTick } from './submarineBench.ts'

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

/** A war with nothing in it but the ships a test forms into forces: the bases, the fields and the rest of the fleets would only be in the way. */
function alone(state: SimState): SimState {
  state.flotillas = []
  return state
}

/** Readies boats and what they are after for another try: whole, loaded, charged, and with nothing known of each other. */
function afresh(state: SimState, at: ReadonlyMap<TaskForce, { position: { lat: number; lon: number }; route: { lat: number; lon: number }[]; speedKnots: number }>): void {
  for (const ship of state.ships) for (const each of ['sunk', 'damage', 'tubes', 'reloads', 'loadsAt', 'battery', 'battle', 'shaken', 'depthCharges'] as const) delete ship[each]
  for (const [taskForce, was] of at) {
    for (const each of ['approach', 'attackedAt', 'battle', 'charging', 'deep', 'gaveUp', 'hunted', 'keptDown', 'submarineAlert'] as const) delete taskForce[each]
    Object.assign(taskForce, { position: { ...was.position }, route: was.route.map(each => ({ ...each })), speedKnots: was.speedKnots })
  }
  state.taskForces = [...at.keys()]
  Object.assign(state, { contacts: [], torpedoes: [], submarineActions: [], spreads: [], engagements: [] })
  delete state.hot
}
const places = (...forces: TaskForce[]) => new Map(forces.map(each => [each, { position: { ...each.position }, route: each.route.map(point => ({ ...point })), speedKnots: each.speedKnots }]))
const HOUR = 3600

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
    // She has given up on them, and only keeps out of their sight.
    boats.gaveUp = { [enemy.id]: state.time + SECONDS_PER_DAY }
    submarineSeconds(state, world, 900)
    expect(boats.submerged).toBe(true)
    state.contacts = []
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
    boats.keptDown = state.time + 12 * HOUR
    submarineSeconds(state, world, 2 * HOUR)
    expect(boats.submerged).toBe(true)
    expect(boat.battery).toBeLessThan(1)
    boat.battery = 0.01
    submarineSeconds(state, world, 1200)
    expect(boats.submerged).toBe(false)
    submarineSeconds(state, world, HOUR)
    expect(boat.battery).toBeGreaterThan(0.1)
  })

  it('attacks what passes within her reach with a spread of torpedoes in the water, and both sides hear of it', () => {
    const state = alone(war())
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const convoy = force(state, 'allies', 'pearl-harbor', [], destination(destination(SEA, 90, 1), 180, 5), { merchants: { [Object.keys(state.bases.find(base => base.id === 'pearl-harbor')!.shipping)[0]!]: 4 } })
    convoy.speedKnots = 8
    convoy.route = [destination(SEA, 0, 100)]
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    until(state, false)
    const at = places(boats, convoy)
    let hit = false
    let ran = false
    for (let tries = 0; tries < 30 && !hit; tries++) {
      afresh(state, at)
      for (const end = state.time + 3 * HOUR; state.time < end;) {
        submarineTick(state, world)
        ran ||= state.torpedoes.some(torpedo => torpedo.firerId === boat.id)
      }
      until(state, false)
      hit = state.ships.some(ship => ship.damage !== undefined && ship.side === 'allies') || state.ships.some(ship => ship.sunk?.how !== undefined && ship.side === 'allies')
    }
    expect(ran).toBe(true)
    expect(hit).toBe(true)
    expect(state.messages.some(message => message.kind === 'submarineAttack' && message.side === 'japan' && message.shipId === boat.id)).toBe(true)
    expect(state.messages.some(message => message.kind === 'submarineAttacked' && message.side === 'allies')).toBe(true)
    // Unescorted merchant ships can't hunt her.
    expect(boat.sunk).toBeUndefined()
  }, 120_000)

  it('is hunted by the escorts of what she attacks, and lost to them often enough late in the war', () => {
    const state = alone(war())
    state.time = timeOfDate('1944-08-01')
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 6), destination(destination(SEA, 90, 1), 180, 5))
    target.speedKnots = 10
    target.route = [destination(SEA, 0, 100)]
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    until(state, false)
    const at = places(boats, target)
    for (let tries = 0; tries < 60 && !boat.sunk; tries++) {
      afresh(state, at)
      submarineSeconds(state, world, 3 * HOUR)
      if (!boat.sunk) until(state, false)
    }
    expect(boat.sunk?.how).toBe('Depth charged')
    expect(state.messages.some(message => message.kind === 'submarineLost' && message.side === 'japan' && message.shipId === boat.id)).toBe(true)
    expect(state.messages.some(message => message.kind === 'shipSunk' && message.shipId === boat.id)).toBe(false)
    expect(state.messages.some(message => message.kind === 'enemyShipSunk' && message.side === 'allies')).toBe(true)
  }, 120_000)

  it('gets one approach at a force under way: one she fails to get in on has gone by, and its screen is hard to get past', () => {
    const state = alone(war())
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const fast = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 6), { lat: SEA.lat, lon: SEA.lon + 0.03 })
    fast.speedKnots = 22
    // Under way: with nowhere to go it would lie stopped, whatever its speed.
    fast.route = [{ lat: SEA.lat + 5, lon: SEA.lon }]
    until(state, false)
    const at = places(boats, fast)
    const boat = state.ships.find(ship => ship.id === boats.shipIds[0])!
    let attacks = 0
    for (let tries = 0; tries < 200 && !boat.sunk; tries++) {
      afresh(state, at)
      const before = state.messages.filter(message => message.kind === 'submarineAttack').length
      submarineSeconds(state, world, HOUR)
      if (state.messages.filter(message => message.kind === 'submarineAttack').length > before) attacks++
      else expect(boats.gaveUp?.[fast.id]).toBeGreaterThan(state.time)
      until(state, false)
    }
    // By day against 22 knots and six destroyers she gets in a few times in a hundred.
    expect(attacks).toBeLessThan(20)
    // One she has given up on she leaves alone for hours, though it lies near her.
    afresh(state, at)
    fast.route = []
    boats.gaveUp = { [fast.id]: state.time + 6 * HOUR }
    submarineSeconds(state, world, 5 * HOUR)
    expect(boats.approach).toBeUndefined()
    expect(state.submarineActions).toEqual([])
  }, 120_000)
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
    // Each goes where most days on station are to be had for the boats already there: the Java Sea, close by, takes its second before a far one its first.
    expect(allied.map(taskForce => taskForce.name).sort()).toEqual(['K XII, Java Sea', 'K XIV, Java Sea', 'K XV, Makassar Strait', 'K XVI, Malacca Strait'])
    expect(allied.every(taskForce => taskForce.staff)).toBe(true)
    // Each navy by its own practice: the Dutch and British boats, first in turn, after merchant ships, and the Japanese after warships.
    expect(allied.every(taskForce => taskForce.patrol!.targets === 'merchants')).toBe(true)
    expect(state.taskForces.filter(taskForce => taskForce.side === 'japan' && taskForce.patrol).every(taskForce => taskForce.patrol!.targets === 'warships')).toBe(true)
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
  /** In what share of 100 hours, or of those until it is sunk, a boat fires on a force ordered to steam at 30 knots, lying dead without fuel or not. */
  const attacks = (dead: boolean): number => {
    const state = alone(war())
    const boats = force(state, 'japan', 'kwajalein', lying(state, 'kwajalein', 'submarine', 1))
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 1), { lat: SEA.lat, lon: SEA.lon + 0.03 })
    target.speedKnots = 30
    target.route = [{ lat: SEA.lat + 5, lon: SEA.lon }]
    target.outOfFuel = dead
    until(state, false)
    const at = places(boats, target)
    const ids = new Map([boats, target].map(each => [each, [...each.shipIds]]))
    let fired = 0
    const tries = 100
    for (let each = 0; each < tries; each++) {
      afresh(state, at)
      for (const [taskForce, shipIds] of ids) taskForce.shipIds = [...shipIds]
      const told = state.messages.at(-1)?.id ?? 0
      state.messages = state.messages.slice(-1)
      submarineSeconds(state, world, HOUR)
      if (state.messages.some(message => message.id > told && message.kind === 'submarineAttack')) fired++
      until(state, false)
    }
    return fired / tries
  }

  it('lying dead is one at no speed, whatever was ordered', () => {
    // Submerged by day she has next to no chance on 30 knots; one lying close by and stopped she gets in on more often than not.
    expect(attacks(false)).toBeLessThan(0.15)
    expect(attacks(true)).toBeGreaterThan(0.5)
  }, 120_000)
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
        const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 6), { lat: SEA.lat, lon: SEA.lon + 0.03 })
        until(state, false)
        if (held) detect(state, world)
        // Under their charges at once.
        beginHunt(state, world, boats, target, boats.position, 'sonar', true)
        submarineSeconds(state, world, 3 * HOUR)
        if (boat.sunk) told = state.messages.filter(message => message.side === 'allies' && message.kind === 'enemyShipSunk').length
      }
      expect(told).toBe(1)
    }
  }, 120_000)
})

describe('a submarine and a force that passes her', () => {
  /** What a boat makes of a force, so many times over, each begun afresh: in what share she goes for it, gets to it, and fires. */
  const watch = (state: SimState, boats: TaskForce, target: TaskForce, tries: number, hours: number, minute?: () => void): { found: number; reached: number; fired: number } => {
    const tally = { found: 0, reached: 0, fired: 0 }
    const at = places(boats, target)
    const [boatIds, targetIds] = [[...boats.shipIds], [...target.shipIds]]
    const start = state.time
    for (let each = 0; each < tries; each++) {
      afresh(state, at)
      boats.shipIds = [...boatIds]
      target.shipIds = [...targetIds]
      const did = { found: false, reached: false, fired: false }
      state.time = start + each * SECONDS_PER_DAY
      for (const end = state.time + hours * HOUR; state.time < end;) {
        submarineTick(state, world)
        if (state.time % 60 === 0) minute?.()
        did.found ||= boats.approach !== undefined
        did.reached ||= state.submarineActions.length > 0
        did.fired ||= state.torpedoes.length > 0
      }
      for (const key of ['found', 'reached', 'fired'] as const) if (did[key]) tally[key] += 1 / tries
    }
    return tally
  }
  const onStation = (state: SimState, side: 'allies' | 'japan' = 'japan', at = SEA): TaskForce => {
    const base = side === 'japan' ? 'kwajalein' : 'pearl-harbor'
    const boats = force(state, side, base, lying(state, base, 'submarine', 1), at)
    boats.patrol = { centre: { ...at }, radiusNmi: 60, targets: side === 'japan' ? 'warships' : 'merchants', onStation: true }
    return boats
  }

  it('does not attack one lying in port', () => {
    const state = alone(war())
    const port = world.data.bases['pearl-harbor']!.position
    const boats = onStation(state, 'japan', destination(port, 200, 4))
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 2), port)
    until(state, false)
    expect(watch(state, boats, target, 10, 1).found).toBe(0)
    // Lying stopped as near her out at sea, it is one she finds.
    target.position = destination(port, 200, 8)
    expect(watch(state, boats, target, 10, 1).found).toBeGreaterThan(0.5)
  }, 120_000)

  it('makes nothing of one that goes by out of her sight', () => {
    const state = alone(war())
    const boats = onStation(state)
    const target = force(state, 'allies', 'pearl-harbor', lying(state, 'pearl-harbor', 'destroyer', 4), destination(destination(SEA, 90, 30), 180, 10))
    target.speedKnots = 16
    target.route = [destination(target.position, 0, 100)]
    until(state, false)
    expect(watch(state, boats, target, 20, 2).found).toBe(0)
  }, 120_000)

  /** How often a boat gets to a force that passes so far off, her being down by day or not. */
  const passes = (side: 'allies' | 'japan', offNmi: number, knots: number, merchants: boolean, down: boolean, hours: number, date?: string): { found: number; reached: number; fired: number } => {
    const state = alone(war())
    if (date !== undefined) state.time = timeOfDate(date)
    const boats = onStation(state, side)
    const [enemy, port] = side === 'japan' ? ['allies' as const, 'pearl-harbor'] : ['japan' as const, 'kure']
    const kind = Object.keys(state.bases.find(base => base.id === port)!.shipping)[0]!
    const start = destination(destination(SEA, 90, offNmi), 180, offNmi > 4 ? 2 : 6)
    const target = force(state, enemy, port, merchants ? [] : lying(state, port, 'destroyer', 6), start, merchants ? { merchants: { [kind]: 4 } } : {})
    target.speedKnots = knots
    target.route = [destination(start, 0, 200)]
    until(state, false)
    return watch(state, boats, target, 20, hours, () => {
      if (down && !boats.approach && !boats.hunted) boats.submerged = true
    })
  }

  it('gets to a fast one only where it comes nearly over her, and to a slow one that will pass near', () => {
    expect(passes('japan', 0.5, 25, false, true, 1).reached).toBeGreaterThan(0.8)
    expect(passes('japan', 5, 25, false, true, 1).reached).toBeLessThan(0.1)
    expect(passes('allies', 3, 9, true, true, 2).reached).toBeGreaterThan(0.8)
  }, 120_000)

  it('runs round a slow one on the surface by day where her navy did that, and not where it didn\'t', () => {
    // It has gone by her already, 8 miles off.
    expect(passes('allies', 8, 9, true, false, 8, '1942-02-01').reached).toBeLessThan(0.2)
    expect(passes('allies', 8, 9, true, false, 8, '1944-02-01').reached).toBeGreaterThan(0.6)
  }, 120_000)

  it('is kept under by a carrier\'s aircraft by day, and by none without', () => {
    const under = (flying: boolean): number => {
      const state = createWar(world, '1941-12-08', 9)
      const carrier = state.ships.find(ship => ship.id === 'enterprise-cv-6') ?? state.ships.find(ship => ship.side === 'allies' && classOf(world.data, ship.id)?.type === 'fleetCarrier' && state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === ship.id))!
      const target = state.taskForces.find(each => each.shipIds.includes(carrier.id))!
      const boat = state.taskForces.find(each => each.side === 'japan' && each.submerged !== undefined)!
      state.taskForces = [target, boat]
      if (!flying) state.squadrons = []
      boat.position = { ...SEA }
      target.position = destination(SEA, 90, 9)
      target.route = []
      until(state, false)
      let down = 0
      for (let hour = 0; hour < 40; hour++) {
        Object.assign(boat, { submerged: false })
        delete boat.keptDown
        for (const ship of state.ships) delete ship.sunk
        hourOfAntiSubmarine(state, world)
        if (boat.keptDown !== undefined) down++
      }
      return down
    }
    expect(under(false)).toBe(0)
    expect(under(true)).toBeGreaterThan(25)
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
    // A convoy is fired on over more than twice the width of sea. No more: she finds one over some 10 to 15 miles
    // (Operations Evaluation Group, Report No. 51: 9.8 submerged by day, 9.4 and 14.5 on the surface by night and day).
    const convoy = passingBench(world, PASSING[2]!, 600)
    expect(convoy.firedOnNmi).toBeGreaterThan(2 * carriers.firedOnNmi)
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
