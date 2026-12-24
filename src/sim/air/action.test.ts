import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { rangeYards } from '../combat/kinematics.ts'
import { timeFromGmt } from '../core/clock.ts'
import { shipRecord, unnamedId } from '../data/ships.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { advanceSeconds, tick, tickSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { fixWeather } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AirBench, airBenchState } from './airBench.ts'
import { neighbourShare } from './attack.ts'
import { planFlight } from './flights.ts'
import { beginAttack } from './strike.ts'
import type { Flight } from './types.ts'

const loaded = loadWorld()
const AT: Position = { lat: 30, lon: -179 }
const FAIR = { cloud: 0.2, kind: 'cumulus' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 3 }
beforeEach(() => fixWeather(FAIR))
afterEach(() => fixWeather())

/** The world with one ship's class held to a speed. */
function worldAt(shipId: string, knots?: number): World {
  if (knots === undefined) return { ...loaded }
  const id = loaded.data.ships[shipId]!.class
  const shipClass = loaded.data.classes[id]!
  return { ...loaded, data: { ...loaded.data, classes: { ...loaded.data.classes, [id]: { ...shipClass, machinery: { ...shipClass.machinery, maxSpeedKnots: knots } } } } }
}

interface Scene {
  ship: string
  escorts?: string[]
  knots?: number
  aircraft: string
  /** The base they fly from; a carrier of their side's if unset. */
  base?: string
  /** What they carry as level bombers, each, where the record says or the type would take a torpedo. */
  bombs?: { kg: number; count: number }
  /** Aircraft in each squadron. */
  squadrons: readonly number[]
  experience: 'trained' | 'veteran'
  time: number
  seed?: number
}

/** One ship, steaming north, and a squadron over her about to go in. */
function scene({ ship, escorts = [], knots, aircraft, base, bombs, squadrons, experience, time, seed = 1 }: Scene): { world: World; state: SimState; raid: Flight; ship: ShipState } {
  const world = worldAt(ship, knots)
  if (bombs) {
    const type = { ...world.data.aircraft[aircraft]!, bombs }
    delete type.torpedo
    world.data = { ...world.data, aircraft: { ...world.data.aircraft, [aircraft]: type } }
  }
  const side: Side = shipRecord(world.data, ship)!.navy === 'japan' ? 'japan' : 'allies'
  const other: Side = side === 'japan' ? 'allies' : 'japan'
  const from = other === 'japan' ? 'zuikaku' : 'enterprise'
  const bench: AirBench = {
    name: 'test',
    recorded: '',
    time,
    hours: 0,
    forces: [
      { side, name: 'Ours', position: AT, heading: 0, speedKnots: knots ?? 25, ships: [ship, ...escorts] },
      { side: other, name: 'Theirs', position: destination(AT, 90, 100), heading: 0, speedKnots: 20, ships: [from] },
    ],
    bases: base === undefined ? [] : [{ id: base, side: other }],
    groups: [{ home: base === undefined ? { shipId: from } : { baseId: base }, side: other, squadrons: squadrons.map((count, index): [string, string, number, 'trained' | 'veteran'] => [`Raiders ${index + 1}`, aircraft, count, experience]) }],
    opening: [],
  }
  const state = airBenchState(world, seed, bench)
  // Nobody's staff sends anything else.
  state.airOrders.push({ home: { shipId: from }, cap: 0, staff: false }, { home: { shipId: ship }, cap: 0, staff: false })
  state.human = side
  const raid = planFlight(state, world, other, { mission: 'strike', parts: state.squadrons.filter(squadron => squadron.name.startsWith('Raiders')).map(squadron => ({ squadronId: squadron.id, count: squadron.strength })), target: { taskForceId: state.taskForces[0]!.id, position: AT } }) as Flight
  expect(typeof raid === 'string' ? raid : '').toBe('')
  Object.assign(raid, { phase: 'outbound', position: destination(AT, 90, 2), enduranceEnds: state.time + 9e4, detected: state.time })
  beginAttack(state, world, raid, state.taskForces[0]!)
  const found = state.ships.find(each => each.id === ship)!
  found.battle!.speedKnots = knots ?? found.battle!.speedKnots
  state.hot = true
  return { world, state, raid, ship: found }
}

/** Runs an attack out, a second at a time. `each` is called before every tick. */
function runOut(state: SimState, world: World, raid: Flight, each: () => void = () => undefined): void {
  for (let second = 0; second < 1200 && raid.attack!.ended === undefined; second++) {
    each()
    tick(state, world)
  }
}

/** Keeps a ship on her course and speed, as if her captain did nothing. */
function holdOn(ship: ShipState): () => void {
  ship.conned = true
  ship.helm = { heading: ship.battle!.heading, speedKnots: ship.battle!.speedKnots }
  return () => undefined
}

/** Hits for each torpedo dropped, over so many trials of one recorded attack: from both bows by turns, or all from one side, from between two ranges. */
function torpedoHits(trials: number, what: Omit<Scene, 'seed'>, yards: [number, number], options: { oneSide?: boolean | undefined; holding?: boolean } = {}): number {
  let hits = 0
  let dropped = 0
  for (let seed = 1; seed <= trials; seed++) {
    const { world, state, raid, ship } = scene({ ...what, seed })
    if (options.holding) holdOn(ship)
    raid.attack!.sections.forEach((section, index) => {
      section.dropYards = yards[0] + (yards[1] - yards[0]) * (((seed * 7 + index * 13) % 20) / 19)
    })
    runOut(state, world, raid, () => {
      if (!options.oneSide) return
      for (const section of raid.attack!.sections) if (section.at - 60 === state.time) section.commit = { time: state.time, shipId: ship.id, from: (ship.battle!.heading + 40) % 360 }
    })
    for (const section of raid.attack!.sections) {
      hits += section.run?.torpedoHits ?? 0
      dropped += section.run?.dropped ?? 0
    }
  }
  return hits / dropped
}

/** Hits for each bomb dropped by dive bombers at a ship, over so many trials, before any damage slows her. */
function diveHits(trials: number, what: Omit<Scene, 'seed'>, holding = false): number {
  let hits = 0
  let dropped = 0
  for (let seed = 1; seed <= trials; seed++) {
    const { world, state, raid, ship } = scene({ ...what, seed })
    if (holding) holdOn(ship)
    runOut(state, world, raid, () => {
      delete ship.damage
    })
    for (const { run } of raid.attack!.sections) {
      if (run?.shipId !== ship.id) continue
      hits += run.bombHits
      dropped += run.dropped
    }
  }
  return hits / dropped
}

// The fourteen that went for her were two carriers' squadrons, Shokaku's and Zuikaku's.
const LEXINGTON = { ship: 'lexington', knots: 30, aircraft: 'b5n2', squadrons: [8, 6], experience: 'veteran', time: timeFromGmt(1942, 5, 8, 0, 0) } as const
const ENTERPRISE = { ship: 'enterprise', knots: 28, aircraft: 'b5n2', squadrons: [9], experience: 'veteran', time: timeFromGmt(1942, 10, 26, 0, 0) } as const
const YORKTOWN = { ship: 'yorktown', knots: 19, aircraft: 'b5n2', squadrons: [5], experience: 'veteran', time: timeFromGmt(1942, 6, 4, 2, 0) } as const
const SHOKAKU = { ship: 'shokaku', knots: 34, aircraft: 'tbd-1', squadrons: [12], experience: 'trained', time: timeFromGmt(1942, 5, 8, 0, 0) } as const

/** How many trials of each. Two hundred were run when the pilots' errors were set (`doc/verification.md`); these are enough to see them move. */
const TRIALS = 60
/** The helm's worth against bombs is small, so more are needed to see it. */
const HELM_TRIALS = 200
/** Trials of each recorded dive bombing attack. */
const DIVE_TRIALS = 15

/** Hits for each aircraft that bombed from height, over so many trials, before any damage slows her. */
function levelHits(trials: number, what: Omit<Scene, 'seed'>): number {
  let hits = 0
  let dropped = 0
  for (let seed = 1; seed <= trials; seed++) {
    const { world, state, raid, ship } = scene({ ...what, seed })
    runOut(state, world, raid, () => {
      delete ship.damage
    })
    for (const { run } of raid.attack!.sections) {
      hits += run?.bombHits ?? 0
      dropped += run?.dropped ?? 0
    }
  }
  return hits / dropped
}

describe('torpedoes from the air, against four recorded attacks', () => {
  it('hit Lexington, 8 May 1942: two hits, from both bows at 500 to 1,200 yards', () => {
    const rate = torpedoHits(TRIALS, LEXINGTON, [500, 1200])
    expect(rate).toBeGreaterThan(0.08)
    expect(rate).toBeLessThan(0.3)
  })

  it('miss Enterprise, 26 October 1942: none of nine, at 1,000 to 2,000 yards', () => {
    expect(torpedoHits(TRIALS, ENTERPRISE, [1000, 2000])).toBeLessThan(0.08)
  })

  it('hit Yorktown, slowed to 19 knots, 4 June 1942: two of four or five, at 500 to 900 yards', () => {
    const rate = torpedoHits(TRIALS, YORKTOWN, [500, 900])
    expect(rate).toBeGreaterThan(0.15)
    expect(rate).toBeLessThan(0.6)
  })

  it('miss Shokaku, 8 May 1942: all from one side at 900 to 1,100 yards', () => {
    expect(torpedoHits(TRIALS, SHOKAKU, [900, 1100], { oneSide: true })).toBeLessThan(0.08)
  })
})

/**
 * Attacks on carriers by torpedo planes in 1942: how many dropped and how many hit (`doc/simulation/carrier-battles-record.md`,
 * "Torpedo attack, attack by attack").
 */
const DROPS: readonly { what: Omit<Scene, 'seed'>; dropped: number; hit: number; yards: [number, number]; oneSide?: true }[] = [
  { what: LEXINGTON, dropped: 10, hit: 2, yards: [500, 1200] },
  { what: { ...YORKTOWN, knots: 30, squadrons: [4], time: LEXINGTON.time }, dropped: 4, hit: 0, yards: [1000, 2000] },
  { what: YORKTOWN, dropped: 4.5, hit: 2, yards: [500, 900] },
  { what: { ...ENTERPRISE, ship: 'hornet', squadrons: [12] }, dropped: 12, hit: 2, yards: [300, 1200] },
  { what: ENTERPRISE, dropped: 9, hit: 0, yards: [1000, 2000] },
  { what: { ...ENTERPRISE, ship: 'hornet', knots: 3, squadrons: [7] }, dropped: 7, hit: 1, yards: [250, 700], oneSide: true },
  { what: { ...SHOKAKU, squadrons: [11, 9] }, dropped: 20, hit: 0, yards: [900, 1100], oneSide: true },
  { what: { ...SHOKAKU, ship: 'shoho', knots: 28, squadrons: [12] }, dropped: 12, hit: 5, yards: [400, 800] },
  { what: { ...SHOKAKU, ship: 'shoho', knots: 2, squadrons: [10] }, dropped: 10, hit: 2, yards: [300, 600] },
  { what: { ...SHOKAKU, ship: 'kaga', knots: 27, squadrons: [10], time: timeFromGmt(1942, 6, 4, 20, 0) }, dropped: 11, hit: 0, yards: [600, 1000], oneSide: true },
]

describe('torpedoes from the air, against ten recorded attacks', () => {
  let here: number[] = []
  beforeEach(() => {
    if (here.length === 0) here = DROPS.map(({ what, dropped, yards, oneSide }) => dropped * torpedoHits(TRIALS / 2, what, yards, { oneSide }))
  })
  const sum = (list: readonly number[]): number => list.reduce((total, each) => total + each, 0)

  it('hit with about as many of those dropped as did, all together: 14 of a hundred', () => {
    const recorded = sum(DROPS.map(drop => drop.hit))
    expect(sum(here)).toBeGreaterThan(recorded * 0.65)
    expect(sum(here)).toBeLessThan(recorded * 1.35)
  })

  it('hit a ship lying almost still with half at most: three of seventeen did', () => {
    const still = DROPS.map(drop => (drop.what.knots ?? 30) < 5)
    expect(sum(here.filter((_, index) => still[index])) / sum(DROPS.filter((_, index) => still[index]).map(drop => drop.dropped))).toBeLessThan(0.5)
  })
})

/** Attacks from height on ships under way: how many aircraft bombed and how many hits (`doc/simulation/carrier-battles-record.md`, "Level bombing, attack by attack"). Langley, which made 13 knots and was bracketed on a third pass, is left out: five hits, where the model gives about half of one. */
const FORTRESSES = { aircraft: 'b-17e', base: 'midway', squadrons: [9, 6], experience: 'trained', time: timeFromGmt(1942, 6, 4, 20, 0) } as const
// The scene lies off Midway, so they fly from there.
const NELLS = { aircraft: 'g3m2', base: 'midway', bombs: { kg: 250, count: 2 }, squadrons: [9, 9, 9], experience: 'veteran', time: timeFromGmt(1942, 2, 15, 4, 0) } as const
const BETTYS = { ...NELLS, aircraft: 'g4m1', bombs: { kg: 250, count: 3 } } as const
const LEVEL: readonly { what: Omit<Scene, 'seed'>; bombed: number; hit: number }[] = [
  { what: { ...FORTRESSES, ship: 'hiryu', knots: 30 }, bombed: 55, hit: 0 },
  { what: { ...FORTRESSES, ship: 'shokaku', knots: 30, squadrons: [7] }, bombed: 7, hit: 0 },
  { what: { ...NELLS, ship: 'repulse', knots: 27, bombs: { kg: 250, count: 1 }, squadrons: [8] }, bombed: 8, hit: 1 },
  { what: { ...NELLS, ship: 'tenedos', knots: 30, bombs: { kg: 500, count: 1 }, squadrons: [9] }, bombed: 9, hit: 0 },
  { what: { ...BETTYS, ship: 'marblehead', knots: 28 }, bombed: 36, hit: 2 },
  { what: { ...NELLS, ship: 'houston', knots: 28 }, bombed: 24, hit: 1 },
  { what: { ...NELLS, ship: 'exeter', knots: 28 }, bombed: 50, hit: 0 },
  { what: { ...BETTYS, ship: 'exeter', knots: 28, squadrons: [9, 8] }, bombed: 17, hit: 0 },
  { what: { ...NELLS, ship: 'australia', knots: 28, squadrons: [10, 9] }, bombed: 19, hit: 0 },
]

describe('level bombing of ships under way, against nine recorded attacks', () => {
  const expected = (attacks: typeof LEVEL): number => attacks.reduce((sum, { what, bombed }) => sum + bombed * levelHits(TRIALS * 2, what), 0)

  it('hits about as seldom as it did, all together: four of 225 aircraft', () => {
    const hits = expected(LEVEL)
    expect(hits).toBeGreaterThan(2)
    expect(hits).toBeLessThan(7)
  })

  it("seldom hits from the Army's 20,000 feet: none of Midway's 62 Fortresses did, which must stay likely enough", () => {
    // At 2.5 expected, none is a one in twelve chance.
    expect(expected(LEVEL.filter(({ what }) => what.aircraft === 'b-17e'))).toBeLessThan(2.5)
  })
})

const MAY_8 = timeFromGmt(1942, 5, 8, 0, 0)
const JUNE_4 = timeFromGmt(1942, 6, 4, 0, 0)
const AUGUST_24 = timeFromGmt(1942, 8, 24, 5, 30)
const OCTOBER_26 = timeFromGmt(1942, 10, 26, 0, 0)
/**
 * Attacks on carriers by dive bombers in 1942: how many went in and how many hit (`doc/simulation/carrier-battles-record.md`,
 * "Dive bombing, attack by attack"). Where counts of hits differ, the middle.
 */
const DIVES: readonly { ship: string; by: string; went: number; hit: number; time: number; knots: number }[] = [
  { ship: 'lexington', by: 'd3a1', went: 19, hit: 2, time: MAY_8, knots: 30 },
  { ship: 'yorktown', by: 'd3a1', went: 14, hit: 1, time: MAY_8, knots: 30 },
  { ship: 'shokaku', by: 'sbd-3', went: 26, hit: 3, time: MAY_8, knots: 30 },
  { ship: 'akagi', by: 'sbd-3', went: 3, hit: 1, time: JUNE_4, knots: 30 },
  { ship: 'hiryu', by: 'sbd-3', went: 24, hit: 4, time: JUNE_4, knots: 30 },
  { ship: 'kaga', by: 'sbd-3', went: 25, hit: 4, time: JUNE_4, knots: 27 },
  { ship: 'soryu', by: 'sbd-3', went: 13, hit: 3, time: JUNE_4, knots: 30 },
  { ship: 'yorktown', by: 'd3a1', went: 8, hit: 3, time: JUNE_4, knots: 30 },
  { ship: 'enterprise', by: 'd3a1', went: 27, hit: 3, time: AUGUST_24, knots: 30 },
  { ship: 'enterprise', by: 'd3a1', went: 17, hit: 2, time: OCTOBER_26, knots: 28 },
  { ship: 'enterprise', by: 'd3a1', went: 17, hit: 0, time: OCTOBER_26, knots: 28 },
  { ship: 'hornet', by: 'd3a1', went: 21, hit: 3, time: OCTOBER_26, knots: 28 },
  { ship: 'shokaku', by: 'sbd-3', went: 15, hit: 4.5, time: OCTOBER_26, knots: 30 },
]

describe('dive bombing, against thirteen recorded attacks', () => {
  it('hits with about as many of those that went in as did, all together: 33 or 34 of 229', () => {
    const went = DIVES.reduce((sum, dive) => sum + dive.went, 0)
    const recorded = DIVES.reduce((sum, dive) => sum + dive.hit, 0) / went
    const here = DIVES.reduce((sum, { ship, by, went: count, time, knots }) => {
      const japan = by === 'sbd-3'
      return sum + count * diveHits(DIVE_TRIALS, { ship, knots, aircraft: by, squadrons: [count], experience: japan ? 'trained' : 'veteran', time, escorts: japan ? ['tone', 'chikuma', 'kazagumo', 'yugumo'] : ['northampton', 'pensacola', 'balch', 'maury'] })
    }, 0) / went
    expect(here).toBeGreaterThan(recorded * 0.75)
    expect(here).toBeLessThan(recorded * 1.25)
  })

  it('hits merchantmen, which are only counts and have no names, by the same bombs', () => {
    for (const [classId, aircraft, experience] of [['japanese-transport', 'sbd-3', 'trained'], ['attack-transport', 'd3a1', 'veteran']] as const) {
      const rate = diveHits(DIVE_TRIALS, { ship: unnamedId(classId, 1), aircraft, squadrons: [18], experience, time: AUGUST_24 })
      expect(rate, classId).toBeGreaterThan(0.03)
      expect(rate, classId).toBeLessThan(0.2)
    }
  })
})

describe('the helm', () => {
  it('halves the torpedo hits on a 28-knot carrier attacked from both bows, or better', () => {
    expect(torpedoHits(TRIALS, ENTERPRISE, [1000, 1500], { holding: true })).toBeGreaterThan(2 * torpedoHits(TRIALS, ENTERPRISE, [1000, 1500]))
  })

  /**
   * The record gives no share of bombs the helm saves, and what it has says it is small. In HMS Glorious's trials of 1939
   * dive bombers' mean error was 49 yards at a ship lying still and 44 at one manoeuvring (Smith, Dive Bomber!, p. 66, as
   * Wikipedia, "Dive bomber", quotes it). She moves about ten metres off her course in a bomb's eight seconds.
   */
  it('saves her some of the dive bombers\' bombs, and not most', () => {
    const what = { ship: 'enterprise', knots: 30, aircraft: 'sbd-3', squadrons: [18], experience: 'trained', time: ENTERPRISE.time } as const
    const evading = diveHits(HELM_TRIALS, what)
    const holding = diveHits(HELM_TRIALS, what, true)
    expect(holding).toBeGreaterThan(evading)
    expect(holding).toBeLessThan(2 * evading)
  })

  it('is left alone by her staff when the player has the conn', () => {
    const { world, state, raid, ship } = scene({ ...ENTERPRISE })
    runOut(state, world, raid, () => undefined)
    expect(raid.attack!.ended).toBeDefined()
    const conned = scene({ ...ENTERPRISE })
    expect(applyCommand(conned.state, conned.world, 'allies', { type: 'TakeConn', shipId: 'enterprise' })).toEqual({ ok: true })
    expect(applyCommand(conned.state, conned.world, 'allies', { type: 'SetHelm', shipId: 'enterprise', heading: 90, speedKnots: 20 })).toEqual({ ok: true })
    runOut(conned.state, conned.world, conned.raid)
    expect(conned.ship.battle!.heading).toBeCloseTo(90, 0)
    expect(ship.battle!.heading).not.toBeCloseTo(90, 0)
  })
})

describe('an air action', () => {
  it('gives the ships places of their own, steps by the second while sections go in, and puts the force back on its route', () => {
    const { world, state, raid } = scene({ ...ENTERPRISE, escorts: ['northampton', 'balch'] })
    const force = state.taskForces[0]!
    force.route = [destination(AT, 0, 200)]
    expect(state.airActions.map(action => action.taskForceId)).toEqual([force.id])
    advanceSeconds(state, world, 60)
    expect(tickSeconds(state)).toBe(1)
    const places = force.shipIds.map(id => state.ships.find(ship => ship.id === id)!.battle!.position)
    expect(distanceNmi(places[0]!, places[1]!)).toBeGreaterThan(0.2)
    runOut(state, world, raid)
    state.flights = []
    advanceSeconds(state, world, 600)
    expect(state.airActions).toEqual([])
    expect(force.battle).toBeUndefined()
    expect(state.ships.every(ship => ship.battle === undefined)).toBe(true)
    expect(force.route.length).toBeGreaterThan(0)
  })

  it('puts torpedoes in the water, which run at their own speed and hit a ship that holds on', () => {
    const { world, state, raid, ship } = scene({ ...ENTERPRISE, squadrons: [3], seed: 2 })
    holdOn(ship)
    raid.attack!.sections[0]!.dropYards = 600
    while (state.torpedoes.length === 0 && raid.attack!.ended === undefined) tick(state, world)
    const torpedo = state.torpedoes[0]!
    expect(torpedo).toMatchObject({ knots: 42, sighted: true, air: { flightId: raid.id, section: 0 } })
    expect(rangeYards(torpedo.position, ship.battle!.position)).toBeLessThan(800)
    // The strike has turned for home; its report waits for them.
    expect(raid.phase).toBe('returning')
    expect(raid.attack!.ended).toBeUndefined()
    runOut(state, world, raid)
    expect(raid.attack!.sections[0]!.run!.torpedoHits).toBe(ship.damage?.torpedoHits ?? 0)
    expect(state.messages.find(message => message.kind === 'strikeAttacked')!.time).toBe(raid.attack!.ended)
  })

  it('launches nothing from a carrier that is dodging', () => {
    const { world, state, raid, ship } = scene({ ...ENTERPRISE })
    state.squadrons.push({ id: state.nextId++, side: 'allies', name: 'VF-10', aircraft: 'f4f-4', home: { shipId: ship.id }, strength: 8, experience: 'trained', servicing: [] })
    const patrol = planFlight(state, world, 'allies', { mission: 'cap', parts: [{ squadronId: state.squadrons.at(-1)!.id, count: 8 }] }) as Flight
    patrol.phase = 'ready'
    patrol.phaseEnds = state.time
    let away = 0
    runOut(state, world, raid, () => {
      if (Math.abs(ship.battle!.turnRate) > 0.3 && patrol.phase === 'launching') away = Math.max(away, patrol.moved)
    })
    expect(away).toBeLessThan(8)
  })

  it('goes the same way, second by second, from the same seed', () => {
    const played = (): string => {
      const { world, state, raid } = scene({ ...LEXINGTON, seed: 7 })
      runOut(state, world, raid)
      return JSON.stringify(state)
    }
    expect(played()).toBe(played())
  })
})

describe('the neighbours\' guns', () => {
  it('cover a ship within 2,500 yards, less further off, and not at all from 5,000', () => {
    expect(neighbourShare(2000)).toBe(0.3)
    expect(neighbourShare(2500)).toBe(0.3)
    expect(neighbourShare(3750)).toBeCloseTo(0.15, 5)
    expect(neighbourShare(5000)).toBe(0)
  })
})
