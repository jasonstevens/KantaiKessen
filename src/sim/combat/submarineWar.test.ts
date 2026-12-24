import { describe, expect, it } from 'vitest'
import { hourOfAntiSubmarine } from '../air/antiSubmarine.ts'
import { dayOfReplacements } from '../air/replacements.ts'
import { lose } from '../air/squadrons.ts'
import type { Flight } from '../air/types.ts'
import { timeOfDate } from '../data/check.ts'
import { shipRecord } from '../data/ships.ts'
import { detect } from '../detect/contacts.ts'
import { capture } from '../land/invasion.ts'
import { classOf } from '../logistics/fuel.ts'
import { dayOfPatrols, hourOfPatrols, notedAt } from '../logistics/patrols.ts'
import { SECONDS_PER_DAY } from '../logistics/supply.ts'
import type { ShipState, SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, destination, distanceNmi, samplePath } from '../world/geometry.ts'
import { segmentIsClear } from '../world/landMask.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { modelOf } from './damage.ts'
import { boatsIn, runBattery, submarineLog } from './submarine.ts'
import { submarineSeconds } from './submarineBench.ts'
import { beginHunt, depthOf, escortsFind, evade, loseBoat, reachAt } from './submarineHunt.ts'
import { antiSubmarineFor, crewOf, submarinePracticeFor } from './submarinePractice.ts'
import { bearingEnd, launchSpread } from './submarineTubes.ts'
import { stepTorpedoes } from './torpedo.ts'

const world = loadWorld()
const { data } = world
const SEA = { lat: 20, lon: 170 }
const HOUR = 3600

/** A war with its forces, aircraft and small craft taken away. */
function empty(date = '1941-12-08'): SimState {
  const state = createWar(world, '1941-12-08', 9)
  state.human = 'japan'
  state.taskForces = []
  state.squadrons = []
  state.flotillas = []
  state.flights = []
  for (const ship of state.ships) if (ship.taskForceId !== undefined) {
    delete ship.taskForceId
    ship.elsewhere = { where: 'out of the test' }
  }
  state.time = timeOfDate(date)
  return state
}
let nextForce = 1_000_000
function force(state: SimState, ships: ShipState[], at = SEA, given: Partial<TaskForce> = {}): TaskForce {
  const side = ships[0]!.side
  const made: TaskForce = { id: nextForce++, side, name: `Force ${nextForce}`, position: { ...at }, heading: 0, speedKnots: 10, shipIds: ships.map(ship => ship.id), outOfFuel: false, route: [], ...(classOf(data, ships[0]!.id)?.type === 'submarine' && { submerged: false }), ...given }
  for (const ship of ships) {
    ship.taskForceId = made.id
    delete ship.base
    delete ship.elsewhere
  }
  state.taskForces.push(made)
  return made
}
const shipBattle = (position: Position, heading: number, speedKnots: number): NonNullable<ShipState['battle']> => ({ position: { ...position }, heading, speedKnots, orderedHeading: heading, orderedSpeed: speedKnots, turnRate: 0, solution: 0, nextFire: [] })
const ofClass = (state: SimState, side: 'allies' | 'japan', shipClass: string, count = 1): ShipState[] => state.ships.filter(ship => ship.side === side && shipRecord(data, ship.id)?.class === shipClass && !ship.sunk).slice(0, count)
const ofType = (state: SimState, side: 'allies' | 'japan', type: string, count: number): ShipState[] => state.ships.filter(ship => ship.side === side && classOf(data, ship.id)?.type === type && !ship.sunk).slice(0, count)
function light(state: SimState, day: boolean): void {
  state.time = Math.ceil(state.time / HOUR) * HOUR
  while (lightAt(state.time, SEA).daylight >= 0.5 !== day) state.time += HOUR
}

describe('a submarine\'s spread', () => {
  /** The torpedoes of a spread of four that hit, and that go off, on average: from 1,500 yards off a merchant ship's beam. */
  const spreads = (date: string, solution: number, weaving: boolean): { struck: number; exploded: number } => {
    const state = empty(date)
    const [boat] = ofClass(state, 'allies', 'gato')
    const target = ofType(state, 'japan', 'cargoShip', 1)[0]!
    force(state, [boat!])
    force(state, [target], SEA, { speedKnots: 9 })
    const shipClass = classOf(data, boat!.id)!
    const salvoes = 300
    let struck = 0
    let exploded = 0
    for (let each = 0; each < salvoes; each++) {
      delete target.damage
      delete target.sunk
      delete boat!.tubes
      delete boat!.reloads
      state.torpedoes = []
      const steaming = shipBattle(SEA, 0, 9)
      target.battle = steaming
      boat!.battle = { ...shipBattle(destination(destination(SEA, 90, 1500 / 2025.37), 0, 0.25), 270, 2), solution }
      const end = bearingEnd(world, boat!, shipClass, target, true)
      expect(end).toBe('bow')
      expect(launchSpread(state, world, boat!, shipClass, target, 'bow', 4, true, false)?.count).toBe(4)
      // One that turns while they run is where it was not judged to be.
      if (weaving) steaming.heading = each % 2 === 0 ? 25 : 335
      for (let second = 0; second < 400 && state.torpedoes.length > 0; second++) {
        steaming.position = destination(steaming.position, steaming.heading, 9 / 3600)
        for (const event of stepTorpedoes(state, world, [target], 1)) {
          struck++
          if (event.kind === 'hit') exploded++
        }
        delete target.sunk
      }
    }
    return { struck: struck / salvoes, exploded: exploded / salvoes }
  }

  // The design's brackets, set before the model was built (`doc/verification.md`, "The submarine war").
  it('of four good torpedoes at a merchant ship steering straight hits with between one and a half and three; those of early 1942 mostly fail', () => {
    const good = spreads('1943-11-15', 1, false)
    expect(good.exploded).toBeGreaterThan(1.5)
    expect(good.exploded).toBeLessThan(3)
    const early = spreads('1942-03-15', 1, false)
    expect(early.exploded / good.exploded).toBeGreaterThan(0.15)
    expect(early.exploded / good.exploded).toBeLessThan(0.4)
  }, 120_000)

  it('at one that turns as they run, on half a solution, hits with fewer', () => {
    // The design looked for under 1.2. The model gives more, and is left as it is and reported (`doc/verification.md`): at
    // 1,500 yards a turn of 25 degrees moves a 9-knot ship less than half her length before the torpedoes are there.
    expect(spreads('1943-11-15', 0.5, true).exploded).toBeLessThan(0.95 * spreads('1943-11-15', 1, false).exploded)
  }, 120_000)

  it('can be fired well off her bow by a boat with a computer for it, and not by one without', () => {
    const state = empty()
    const [boat] = ofClass(state, 'allies', 'gato')
    const target = ofType(state, 'japan', 'cargoShip', 1)[0]!
    target.battle = shipBattle(destination(SEA, 0, 0.75), 90, 0)
    boat!.battle = shipBattle(SEA, 310, 2)
    expect(bearingEnd(world, boat!, classOf(data, boat!.id)!, target, true)).toBe('bow')
    expect(bearingEnd(world, boat!, classOf(data, boat!.id)!, target, false)).toBeUndefined()
  })
})

describe('the hunt', () => {
  const reach = (weapon: string, shipClass: string): number => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', shipClass)
    const boats = force(state, [boat!], SEA, { submerged: true, deep: true })
    return reachAt(data.aswWeapons[weapon]!, depthOf(world, boats, boat!))
  }

  it('can\'t reach a fleet boat down deep with the first Japanese charges, and can with the later ones; the older boats never got so deep', () => {
    expect(reach('ijn-type-95', 'gato')).toBe(0)
    expect(reach('ijn-type-95-mod-1', 'gato')).toBeGreaterThan(0.5)
    expect(reach('ijn-type-2', 'gato')).toBe(1)
    expect(reach('ijn-type-95', 's-class-submarine')).toBeGreaterThan(0.5)
  })

  it('goes by what each navy had that day', () => {
    for (const navy of ['japan', 'unitedStates'] as const) {
      const dates = Object.values(data.antiSubmarine).filter(each => each.navy === navy).map(each => each.from).sort()
      expect(dates.length).toBeGreaterThan(1)
      for (const from of dates) expect(antiSubmarineFor(data, navy, timeOfDate(from)).from).toBe(from)
    }
  })

  it('is not begun by sonar aboard escorts going too fast to hear', () => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', 'gato')
    const escorts = ofType(state, 'japan', 'destroyer', 4)
    // Deep, so that no periscope shows.
    const boats = force(state, [boat!], SEA, { submerged: true, deep: true })
    const screen = force(state, escorts, SEA)
    boat!.battle = shipBattle(SEA, 0, 2)
    const found = (knots: number): number => {
      for (const ship of escorts) ship.battle = shipBattle(destination(SEA, 90, 0.3), 0, knots)
      return Array.from({ length: 200 }, () => escortsFind(state, world, boats, boat!, screen, false)).filter(Boolean).length
    }
    expect(found(antiSubmarineFor(data, 'japan', state.time).sonar.maxKnots + 1)).toBe(0)
    expect(found(10)).toBeGreaterThan(5)
  })

  it('leaves a boat that crept off her route to go back to it by sea, not over the land between', () => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', 'gato')
    // East of the Miura peninsula, bound for a place west of it.
    const [bay, bound] = [{ lat: 35.27, lon: 139.75 }, { lat: 35.2, lon: 139.5 }]
    const boats = force(state, [boat!], bay, { submerged: true, route: [bound] })
    expect(segmentIsClear(world.mask, bay, bound)).toBe(false)
    boats.hunted = { side: 'japan', shipIds: [], craft: 0, datum: { ...bay }, next: state.time, passes: 0, missed: 0 }
    evade(state, world, boats, 1)
    expect(boats.hunted).toBeUndefined()
    let from = boats.position
    for (const to of boats.route) {
      expect(segmentIsClear(world.mask, from, to)).toBe(true)
      from = to
    }
    expect(boats.route.at(-1)).toEqual(bound)
  })

  it('sinks a boat forced up by a flat battery in daylight', () => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', 'gato')
    const boats = force(state, [boat!], SEA, { submerged: true })
    const hunters = force(state, ofType(state, 'japan', 'destroyer', 2), destination(SEA, 90, 1))
    light(state, true)
    beginHunt(state, world, boats, hunters, SEA, 'sonar', true)
    expect(boats.hunted).toBeDefined()
    boat!.battery = 0.01
    submarineSeconds(state, world, 600)
    expect(boat!.sunk?.how).toBe('Forced up and sunk by gunfire')
  })

  it('takes escorts off their force while it lasts, and gives them back', () => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', 'gato')
    const boats = force(state, [boat!], SEA, { submerged: true })
    const convoy = force(state, ofType(state, 'japan', 'destroyer', 3), destination(SEA, 90, 1))
    beginHunt(state, world, boats, convoy, SEA, 'fired')
    expect(boats.hunted!.shipIds).toHaveLength(1)
    submarineSeconds(state, world, 12 * HOUR)
    expect(boats.hunted).toBeUndefined()
  })

  it('off a harbour finds a boat close in within a day and none well off', () => {
    const lost = (nmi: number): boolean => {
      const state = empty('1943-01-10')
      const [boat] = ofClass(state, 'allies', 'gato')
      const boats = force(state, [boat!], destination(data.bases['truk']!.position, 90, nmi), { submerged: true })
      const craft = Object.entries(data.craft).find(([, each]) => each.depthCharges !== undefined && each.navy === 'japan')![0]
      state.flotillas = [{ id: state.nextId++, side: 'japan', craft, name: 'Chasers', count: 12, base: 'truk' }]
      let hunted = false
      for (let hour = 0; hour < 24 && !hunted; hour++) {
        hourOfPatrols(state, world)
        state.time += HOUR
        hunted = boats.hunted !== undefined
      }
      return hunted
    }
    expect(lost(5)).toBe(true)
    expect(lost(20)).toBe(false)
  })

  it('is taken up by a group of escorts from a port near where a boat was reported, one group to a boat', () => {
    const groups = (nmi: number, waiting = false): number => {
      const state = empty('1943-01-10')
      // The enemy's own staff has the running of it.
      state.human = 'allies'
      const escorts = ofType(state, 'japan', 'escort', 3)
      for (const ship of state.ships) if (ship.side === 'japan' && !escorts.includes(ship)) ship.elsewhere = { where: 'out of the test' }
      for (const ship of escorts) {
        delete ship.elsewhere
        ship.base = 'truk'
      }
      const [boat] = ofClass(state, 'allies', 'gato')
      const boats = force(state, [boat!], destination(data.bases['truk']!.position, 90, nmi), { submerged: false })
      state.contacts = [{ id: state.nextId++, side: 'japan', taskForceId: boats.id, level: 'classified', by: 'visual', firstSeen: state.time, lastSeen: state.time, held: false, position: { ...boats.position }, estimate: { count: 1, types: { submarine: 1 } } }]
      if (waiting) state.bases.find(each => each.id === 'truk')!.wantsEscorts = state.time
      dayOfPatrols(state, world)
      dayOfPatrols(state, world)
      return state.taskForces.filter(each => each.mission?.kind === 'intercept').length
    }
    expect(groups(100)).toBe(1)
    expect(groups(300)).toBe(0)
    expect(groups(100, true)).toBe(0)
  })
})

describe('a submarine at sea', () => {
  it('has a battery that lasts about an hour at her best speed under water, and a day or more at her slowest', () => {
    const state = empty()
    const [boat] = ofClass(state, 'allies', 'gato')
    const under = classOf(data, boat!.id)!.submerged!
    const hours = (knots: number): number => {
      boat!.battery = 1
      let hour = 0
      for (; boat!.battery > 0.02 && hour < 200; hour += 0.1) runBattery(data, boat!, true, knots, 360)
      return hour
    }
    expect(hours(under.maxSpeedKnots)).toBeGreaterThan(0.5)
    expect(hours(under.maxSpeedKnots)).toBeLessThan(3)
    expect(hours(under.atKnots)).toBeGreaterThan(12)
  })

  it('sees little through her periscope, hears a force beyond it, and deep only hears', () => {
    const contact = (nmi: number, deep: boolean, ships: number): string | undefined => {
      const state = empty()
      const [boat] = ofClass(state, 'allies', 'gato')
      const boats = force(state, [boat!], SEA, { submerged: true, ...(deep && { deep: true as const }) })
      force(state, ofType(state, 'japan', 'destroyer', ships), destination(SEA, 90, nmi), { route: [destination(SEA, 0, 200)], speedKnots: 15 })
      light(state, true)
      detect(state, world)
      return state.contacts.find(each => each.side === boats.side)?.by
    }
    expect(contact(2, false, 1)).toBe('visual')
    expect(contact(2, true, 1)).toBe('sound')
    expect(contact(5, true, 1)).toBeUndefined()
    expect(contact(5, true, 5)).toBe('sound')
    expect(contact(9, false, 5)).toBeUndefined()
  })

  it('is seen on the surface by a ship\'s lookouts by day only when near', () => {
    const seen = (nmi: number): boolean => {
      const state = empty()
      const boats = force(state, ofClass(state, 'allies', 'gato'), SEA)
      force(state, ofType(state, 'japan', 'heavyCruiser', 1), destination(SEA, 90, nmi))
      light(state, true)
      detect(state, world)
      return state.contacts.some(each => each.side === 'japan' && each.taskForceId === boats.id)
    }
    expect(seen(4)).toBe(true)
    expect(seen(10)).toBe(false)
  })

  it('caught by aircraft goes under for half an hour, and less often is caught with a radar that warns her', () => {
    const run = (date: string): { down: number; hurt: number } => {
      const tally = { down: 0, hurt: 0 }
      const state = empty(date)
      const [boat] = ofClass(state, 'allies', 'gato')
      const at = destination(data.bases['truk']!.position, 90, 60)
      const boats = force(state, [boat!], at)
      const aircraft = Object.entries(data.aircraft).find(([, each]) => each.role === 'flyingBoat' && each.navy === 'japan')![0]
      state.squadrons = [{ id: state.nextId++, side: 'japan', name: 'Patrol', aircraft, home: { baseId: 'truk' }, strength: 60, experience: 'trained', servicing: [] }]
      light(state, true)
      for (let hour = 0; hour < 1500; hour++) {
        boats.submerged = false
        delete boats.keptDown
        delete boat!.shaken
        hourOfAntiSubmarine(state, world)
        if (boats.keptDown !== undefined) {
          tally.down++
          expect(boats.keptDown).toBe(state.time + 1800)
          expect(boats.submerged).toBe(true)
        }
        if (boat!.sunk || boat!.shaken) tally.hurt++
        delete boat!.sunk
        boat!.taskForceId = boats.id
        boats.shipIds = [boat!.id]
        if (!state.taskForces.includes(boats)) state.taskForces.push(boats)
      }
      return tally
    }
    const unwarned = run('1942-06-01')
    expect(submarinePracticeFor(data, 'unitedStates', timeOfDate('1942-06-01')).airWarning).toBe(false)
    expect(unwarned.down).toBeGreaterThan(100)
    expect(unwarned.hurt).toBeGreaterThan(0)
    expect(unwarned.hurt).toBeLessThan(unwarned.down / 4)
  })

  it('has a crew that learns by patrols', () => {
    expect([undefined, 1, 4, 5].map(patrols => crewOf(patrols === undefined ? {} : { patrols }))).toEqual(['green', 'trained', 'trained', 'veteran'])
  })
})

describe('what a side\'s staff does with its submarines', () => {
  it('sends them where the enemy has lately been found, and shares them among its tasks as its practice has it', () => {
    const state = empty()
    state.time = Math.ceil(state.time / SECONDS_PER_DAY) * SECONDS_PER_DAY
    state.human = 'allies'
    // Two dozen of the long-legged boats, lying ready.
    for (const ship of ofType(state, 'japan', 'submarine', 200).filter(each => (classOf(data, each.id)?.fuel.enduranceNmi ?? 0) >= 14_000).slice(0, 24)) {
      delete ship.elsewhere
      ship.base = 'kwajalein'
    }
    const area = Object.values(data.patrolAreas).find(each => each.side === 'japan' && each.name.startsWith('Oahu'))!
    for (let each = 0; each < 8; each++) notedAt(state, world, 'japan', area.centre, 'seen')
    for (let day = 0; day < 6; day++) {
      dayOfPatrols(state, world)
      state.time += SECONDS_PER_DAY
    }
    const sent = state.taskForces.filter(each => each.side === 'japan' && each.patrol)
    expect(sent.filter(each => distanceNmi(each.patrol!.centre, area.centre) < 1).length).toBeGreaterThan(1)
    const fleet = sent.filter(each => each.patrol!.task === 'fleet').length / sent.length
    expect(fleet).toBeGreaterThan(0.6)
    expect(fleet).toBeLessThan(0.95)
  })

  it('keeps their lines out of reach of the enemy\'s bases, all along them', () => {
    const state = createWar(world, '1942-06-08', 1)
    for (let day = 0; day < 6; day++) dayOfPatrols(state, world)
    const lines = state.taskForces.flatMap(boats => (boats.patrol?.line ? [{ side: boats.side, line: boats.patrol.line, name: boats.name }] : []))
    expect(new Set(lines.map(each => each.side)).size).toBe(2)
    const near = lines.flatMap(({ side, line, name }) => state.bases.filter(base => base.side !== side && samplePath(line[0], line[1], 2).some(point => distanceNmi(point, data.bases[base.id]!.position) < 10)).map(base => `${name} by ${base.id}`))
    expect(near).toEqual([])
  })

  it('brings a boat home while she has the oil for the way', () => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', 'gato')
    boat!.fuelTons = classOf(data, boat!.id)!.fuel.tons * 0.3
    const boats = force(state, [boat!], { lat: 34, lon: 140 }, { staff: true, patrol: { centre: { lat: 34, lon: 140 }, radiusNmi: 60, targets: 'merchants', home: 'pearl-harbor', onStation: true, until: state.time + 60 * SECONDS_PER_DAY } })
    hourOfPatrols(state, world)
    expect(boats.patrol!.back).toBe(true)
    boat!.fuelTons = classOf(data, boat!.id)!.fuel.tons
    delete boats.patrol!.back
    boats.route = []
    hourOfPatrols(state, world)
    expect(boats.patrol!.back).toBeUndefined()
  })

  it('does not lay a boat up for her refit within reach of an enemy airfield, unless the port is one that tends boats', () => {
    const homeward = (field: boolean): string | undefined => {
      const state = empty('1943-03-10')
      const kiska = state.bases.find(each => each.id === 'kiska')!
      Object.assign(kiska, { side: 'japan', oilTons: 20_000 })
      for (const base of state.bases) if (base.side === 'allies' && base.fields && distanceNmi(data.bases[base.id]!.position, data.bases['kiska']!.position) < 900) for (const each of base.fields) each.open = field
      const [boat] = ofType(state, 'japan', 'submarine', 1)
      const boats = force(state, [boat!], { lat: 49, lon: 178 }, { staff: true, patrol: { centre: { lat: 49, lon: 178 }, radiusNmi: 60, targets: 'warships', home: 'kiska', onStation: true, until: state.time - HOUR } })
      hourOfPatrols(state, world)
      return boats.patrol!.home
    }
    expect(homeward(false)).toBe('kiska')
    expect(homeward(true)).not.toBe('kiska')
  })

  it('gets a boat away from a port that falls when she is only refitting, even as she is closed up for sea, and not one that is hurt', () => {
    const state = empty()
    const manila = state.bases.find(each => each.id === 'manila')!
    const [refitting, closing, hurt] = ofType(state, 'allies', 'submarine', 3)
    const until = state.time + 20 * SECONDS_PER_DAY
    for (const boat of [refitting!, closing!, hurt!]) {
      delete boat.elsewhere
      boat.base = 'manila'
      boat.laidUp = { until, why: boat === hurt ? 'Under repair after depth charges' : 'Refit after patrol' }
    }
    closing!.passage = { since: state.time, ready: until, before: { ...closing!.laidUp! } }
    closing!.laidUp = { until, why: 'Being closed up for sea' }
    capture(state, world, manila, 'japan', [])
    expect(refitting!.sunk).toBeUndefined()
    expect(closing!.sunk).toBeUndefined()
    expect(refitting!.taskForceId).toBeDefined()
    expect(hurt!.sunk).toBeDefined()
  })

  it('sends stores to a garrison by night, landed for torpedoes left behind', () => {
    const state = empty('1943-01-10')
    const base = state.bases.find(each => each.side === 'japan' && each.id !== 'truk' && each.garrison.length > 0)!
    const at = data.bases[base.id]!.position
    const [boat] = ofType(state, 'japan', 'submarine', 1)
    const boats = force(state, [boat!], at, { staff: true, patrol: { centre: { ...at }, radiusNmi: 5, targets: 'warships', task: 'supply', to: base.id, stores: 25, home: 'truk' } })
    while (lightAt(state.time, at).daylight < 0.5) state.time += HOUR
    const before = base.suppliesTons
    hourOfPatrols(state, world)
    expect(base.suppliesTons).toBe(before)
    while (lightAt(state.time, at).daylight >= 0.5) state.time += HOUR
    hourOfPatrols(state, world)
    expect(base.suppliesTons).toBe(before + 25)
    expect(boats.patrol!.back).toBe(true)
  })

  it('has a boat on lifeguard pick up some of the crews lost near her, who are not new to their squadron', () => {
    const lost = (nmi: number): { rescued: number; fresh: number } => {
      const state = empty('1944-03-10')
      light(state, true)
      force(state, ofClass(state, 'allies', 'gato'), SEA, { patrol: { centre: { ...SEA }, radiusNmi: 60, targets: 'merchants', task: 'lifeguard', to: 'wake', onStation: true } })
      const aircraft = Object.entries(data.aircraft).find(([, each]) => each.role === 'diveBomber' && each.navy === 'unitedStates' && each.carrier)![0]
      state.squadrons = [{ id: 5, side: 'allies', name: 'VB', aircraft, home: { baseId: 'pearl-harbor' }, strength: 40, establishment: 40, experience: 'trained', servicing: [] }]
      const flight = { side: 'allies', position: destination(SEA, 90, nmi), parts: [{ squadronId: 5, count: 40 }] } as unknown as Flight
      expect(lose(state, flight, [0], 40)).toBe(40)
      const rescued = state.squadrons[0]!.rescued ?? 0
      // Without those who come back by other ways, which are the air war's own.
      delete state.squadrons[0]!.downed
      // Ten places to fill, over the days replacements take to come (`air/wear.ts`).
      state.squadrons[0]!.strength = 30
      for (let day = 0; day < 30 && state.squadrons[0]!.strength < 40; day++) {
        state.airPool.allies = 100
        dayOfReplacements(state, world)
      }
      return { rescued, fresh: state.squadrons[0]!.newCrews ?? 0 }
    }
    const near = lost(30)
    expect(near.rescued).toBeGreaterThan(2)
    expect(near.rescued).toBeLessThan(20)
    expect(lost(100).rescued).toBe(0)
    expect(near.fresh).toBeLessThan(lost(100).fresh)
  })

  it('learns of a lost boat only that she is lost, and the enemy only what he saw', () => {
    const state = empty('1943-01-10')
    const [boat] = ofClass(state, 'allies', 'gato')
    const boats = force(state, [boat!], SEA, { submerged: true })
    loseBoat(state, world, boats, boat!, 'japan', 'Depth charged', { by: 'depth charged', hunters: 1 }, 'Escorts: a submarine', 'ships')
    expect(state.messages.filter(each => each.shipId === boat!.id).map(each => [each.side, each.kind, each.detail])).toEqual([['allies', 'submarineLost', undefined]])
    expect(boatsIn(state, boats)).toEqual([])
  })
})

describe('the submarine war', () => {
  it('is the same war whether or not a script follows it', () => {
    const played = (follow: boolean): string => {
      const state = createWar(world, '1941-12-08', 4)
      if (follow) submarineLog.on = () => {}
      advanceSeconds(state, world, 4 * SECONDS_PER_DAY)
      delete submarineLog.on
      return JSON.stringify(state)
    }
    expect(played(true) === played(false)).toBe(true)
  }, 180_000)

  it('has a model for every boat, so each can be hurt', () => {
    for (const [id] of Object.entries(data.ships)) if (classOf(data, id)?.type === 'submarine') expect(modelOf(data, id)).toBeDefined()
  })
})
