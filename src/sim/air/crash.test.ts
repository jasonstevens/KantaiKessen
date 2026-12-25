import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { applyCrash } from '../combat/damage.ts'
import { bombPenetrationMm } from '../combat/damage/hits.ts'
import { modelOf } from '../combat/damage.ts'
import { timeFromGmt } from '../core/clock.ts'
import { applyCommand } from '../command.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { advanceSeconds, tick } from '../step.ts'
import { type Position, bearingDegrees, destination } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { diaryView } from '../diaryView.ts'
import { buildView } from '../view.ts'
import { fixWeather } from '../world/weather.ts'
import { AIR_BENCHES, type AirBench, airBenchState, runAirBench } from './airBench.ts'
import { type Coming, type Firing, comesDown, gunfire, isEndOn, ratesOf, spreadOf, stoppedAt } from './crash.ts'
import { chooseShip, neighbourShare, shipTargets, tellOff } from './attack.ts'
import { sightOn } from './drop.ts'
import { proximityFuzed } from './flak.ts'
import { planFlight } from './flights.ts'
import { helmUnderAttack } from './helm.ts'
import { TURNS_ASIDE, specialOf } from './special.ts'
import { defenceFor } from './specialDefence.ts'
import { EXPERIENCE_FACTOR, roll } from './squadrons.ts'
import { beginAttack } from './strike.ts'
import type { Flight } from './types.ts'

const world = loadWorld()
const AT: Position = { lat: 11.5, lon: 126.4 }
const DAY = timeFromGmt(1944, 10, 25, 1, 0)
beforeEach(() => fixWeather({ cloud: 0, kind: 'clear' as const, visibilityNmi: 20, rain: false, fog: false, windKnots: 8, seaState: 2 }))
afterEach(() => fixWeather())

const bench = (ships: string[], time = DAY, squadrons: AirBench['groups'][number]['squadrons'] = [['Special', 'a6m5', 9, 'green'], ['Escort', 'a6m5', 9, 'veteran']]): AirBench => ({
  name: 'test',
  recorded: '',
  time,
  hours: 0,
  forces: [{ side: 'allies', name: 'Ours', position: AT, heading: 0, speedKnots: 16, ships }],
  bases: [{ id: 'cebu', side: 'japan' }],
  groups: [{ home: { baseId: 'cebu' }, side: 'japan', squadrons }],
  opening: [],
})

/** A flight of so many flown into ships and so many escorts, over a force and about to go in. */
function scene(ships: string[], { attackers = 5, escorts = 2, approach = 'high' as 'high' | 'low', seed = 1, seen = true, time = DAY, in: within = world as World } = {}): { state: SimState; raid: Flight } {
  const state = airBenchState(within, seed, bench(ships, time))
  state.human = 'allies'
  specialOf(state).authorised = state.time
  const [special, escort] = state.squadrons.filter(each => each.side === 'japan')
  const parts = [{ squadronId: special!.id, count: attackers, special: true as const }, ...(escorts > 0 ? [{ squadronId: escort!.id, count: escorts }] : [])]
  const raid = planFlight(state, within, 'japan', { mission: 'strike', parts, approach, target: { taskForceId: state.taskForces[0]!.id, position: AT } })
  if (typeof raid === 'string') throw new Error(raid)
  raid.sent = { count: attackers + escorts, special: attackers }
  Object.assign(raid, { phase: 'outbound', position: destination(AT, 270, 2), enduranceEnds: state.time + 9e4, ...(seen && { detected: state.time }) })
  beginAttack(state, within, raid, state.taskForces[0]!)
  state.hot = true
  return { state, raid }
}

function runOut(state: SimState, within: World, raid: Flight): void {
  for (let second = 0; second < 1200 && raid.attack!.ended === undefined; second++) tick(state, within)
}

const classOf = (id: string) => world.data.classes[id]!

/** Of so many pilots nothing stops, how many in 100 strike and how many fall close aboard. */
function flown(id: string, experience: 'green' | 'trained', { knots = 305, dive = 30, speed = 20, from = 90, trials = 3000 } = {}): { struck: number; near: number } {
  const state = airBenchState(world, 5, bench(['abbot']))
  const hull = { heading: 0, position: AT, speedKnots: speed }
  let struck = 0
  let near = 0
  for (let each = 0; each < trials; each++) {
    const met = comesDown(state, classOf(id), hull, sightOn(state, hull, 3), from, dive, spreadOf(knots, dive, EXPERIENCE_FACTOR[experience]))
    // She has run on to where she is when he strikes.
    if (met && 'onto' in met) struck++
    else if (met) near++
  }
  return { struck: (100 * struck) / trials, near: (100 * near) / trials }
}

describe('where one comes down', () => {
  it('strikes a carrier nearly always and a destroyer about half the time, where nothing stops it', () => {
    const lying = { speed: 0 }
    const carrier = flown('essex', 'trained', lying)
    const destroyer = flown('fletcher', 'trained', lying)
    expect(carrier.struck).toBeGreaterThan(80)
    expect(carrier.struck).toBeLessThan(92)
    expect(destroyer.struck).toBeGreaterThan(40)
    expect(destroyer.struck).toBeLessThan(55)
  })

  it('strikes less often the faster it comes, and a low one less often end on', () => {
    expect(flown('fletcher', 'green', { knots: 500, speed: 0 }).struck).toBeLessThan(flown('fletcher', 'green', { knots: 300, speed: 0 }).struck - 5)
    expect(flown('fletcher', 'green', { dive: 7, from: 0, speed: 0 }).struck).toBeLessThan(flown('fletcher', 'green', { dive: 7, from: 90, speed: 0 }).struck - 5)
  })
})

describe('the ship chosen', () => {
  it('is one of the screen in a convoy, and a carrier where there is one', () => {
    const told = (ships: string[]): Set<string | undefined> => {
      const { state, raid } = scene(ships, { attackers: 6, escorts: 0 })
      const sections = raid.attack!.sections
      tellOff(state, world, raid, sections, shipTargets(state, world, state.taskForces[0]!), state.taskForces[0]!.id)
      return new Set(sections.map(each => each.aim))
    }
    expect(told(['neosho', 'cimarron', 'abbot', 'ammen'])).toEqual(new Set(['abbot', 'ammen']))
    expect(told(['neosho', 'essex', 'abbot'])).toEqual(new Set(['essex']))
  })

  it('is the nearest for as many as their crews turn aside, though a carrier is there', () => {
    for (const experience of ['green', 'veteran'] as const) {
      const { state, raid } = scene(['essex', 'fletcher', 'abbot'], { attackers: 1, escorts: 0 })
      state.squadrons.find(each => each.id === raid.parts[0]!.squadronId)!.experience = experience
      const targets = shipTargets(state, world, state.taskForces[0]!)
      const section = raid.attack!.sections[0]!
      section.aim = 'essex'
      const from = destination(raid.position, section.from, 5)
      const carrier = targets.find(each => each.ship.id === 'essex')!
      const screen = targets.filter(each => each !== carrier)
      carrier.position = { ...AT }
      for (const each of screen) each.position = destination(AT, bearingDegrees(AT, from), 1)
      let turned = 0
      for (let each = 0; each < 4000; each++) if (chooseShip(state, world, raid, section, targets) === screen[0]) turned++
      expect(Math.abs(turned / 4000 - TURNS_ASIDE[experience])).toBeLessThan(0.05)
    }
  })
})

describe('the guns', () => {
  const yardsASecond = (305 * (1852 / 0.9144)) / 3600
  const one = (at: number, shipId = 'ship', seen = Infinity): Coming => ({ shipId, count: 1, at, yardsASecond, seen })
  const fletcher = (more: Partial<Firing> = {}, time = DAY): Firing => ({ shipId: 'ship', rates: ratesOf(world, classOf('fletcher')), support: 1, endOn: false, proximity: proximityFuzed('unitedStates', time), ...more })
  const near = (): boolean => true

  it('count the rounds a Fletcher fires at one coming at her beam', () => {
    const it = one(0)
    const { rounds, expected } = gunfire(it, [it], [fletcher()], near)
    expect(rounds.heavy).toBeCloseTo(65.6, 0)
    expect(Math.abs((rounds.medium ?? 0) - 233)).toBeLessThan(2)
    expect(Math.abs((rounds.close ?? 0) - 213)).toBeLessThan(5)
    expect(expected).toBeCloseTo(0.23, 1)
  })

  it('stop fewer without proximity fuzes, end on, or where no one saw it come', () => {
    const it = one(0)
    const heavy = (more: Partial<Firing>, coming = it): number => gunfire(coming, [coming], [fletcher(more)], near).stops.heavy ?? 0
    expect(heavy({ proximity: false })).toBeCloseTo(0.056, 2)
    expect(proximityFuzed('unitedStates', timeFromGmt(1942, 12, 1))).toBe(false)
    expect(heavy({ endOn: true })).toBeCloseTo(heavy({}) / 2, 5)
    expect(heavy({}, one(0, 'ship', 35))).toBeLessThan(heavy({}))
    expect([isEndOn(0, 20), isEndOn(0, 90), isEndOn(0, 175), isEndOn(350, 15)]).toEqual([true, false, true, true])
  })

  it('stop more once the fleet has the practice of months against such attack', () => {
    const it = one(0)
    const state = airBenchState(world, 1, bench(['fletcher']))
    const after = (days: number): number => {
      specialOf(state).met = state.time - days * 86400
      return gunfire(it, [it], [fletcher()], near, defenceFor(state, world, 'allies')?.gunnery).expected
    }
    expect(after(0)).toBeCloseTo(gunfire(it, [it], [fletcher()], near).expected, 10)
    expect(after(120)).toBeGreaterThan(1.3 * after(0))
    expect(after(120)).toBeLessThan(2 * after(0))
  })

  it('are shared among those that come together', () => {
    const alone = gunfire(one(0), [], [fletcher()], near).expected
    const three = [one(0), one(0), one(0)]
    for (const each of three) expect(gunfire(each, three, [fletcher()], near).expected).toBeCloseTo(alone / 3, 5)
    const [first, second] = [one(0), one(15)]
    for (const each of [first, second]) {
      const got = gunfire(each, [first, second], [fletcher()], near).expected
      expect(got).toBeLessThan(alone)
      expect(got).toBeGreaterThan(alone / 2)
    }
  })

  it('help a neighbour with what they have to spare', () => {
    const it = one(0)
    const alone = gunfire(it, [it], [fletcher()], near).expected
    const beside = (yards: number, others: Coming[] = []): number => gunfire(it, [it, ...others], [fletcher(), fletcher({ shipId: 'other', support: neighbourShare(yards) })], near).expected
    expect(beside(2000)).toBeCloseTo(1.3 * alone, 5)
    expect(beside(5000)).toBeCloseTo(alone, 5)
    // One coming at her at the same moment keeps all of hers.
    expect(beside(2000, [one(0, 'other')])).toBeCloseTo(alone, 5)
  })

  it('leave some of those the automatic weapons stop to strike or fall close aboard', () => {
    const state = airBenchState(world, 3, bench(['abbot']))
    const hull = { heading: 0, position: AT, speedKnots: 0 }
    let struck = 0
    let close = 0
    for (let each = 0; each < 2000; each++) {
      const metres = 0.3 * stoppedAt(4000, roll(state)) * 0.9144
      const met = comesDown(state, classOf('fletcher'), hull, AT, 90, 30, { across: metres, along: metres })
      if (met && 'onto' in met) struck++
      else if (met) close++
    }
    expect(struck / 20).toBeGreaterThan(12)
    expect(struck / 20).toBeLessThan(24)
    expect(close / 20).toBeGreaterThan(5)
    expect(close / 20).toBeLessThan(14)
  })

  it('stop half of them inside 300 yards', () => {
    expect(stoppedAt(4000, 0)).toBe(0)
    expect(stoppedAt(4000, 1)).toBeCloseTo(4000, 3)
    expect(stoppedAt(4000, 0.5)).toBeGreaterThan(200)
    expect(stoppedAt(4000, 0.5)).toBeLessThan(320)
  })
})

describe('what a crash does', () => {
  const zero = { weightKg: 2500, knots: 305, fuelKg: 400, bombKg: 250, diveDegrees: 30, along: 0.5, onto: 'deck' as const, from: 'port' as const, aircraft: 0 }
  function struck(id: string, hit: Partial<Parameters<typeof applyCrash>[2]> = {}, seed = 1): { state: SimState; ship: ShipState } {
    const state = airBenchState(world, seed, bench([id]))
    const ship = state.ships.find(each => each.id === id)!
    applyCrash({ state, world }, ship, { ...zero, ...hit })
    return { state, ship }
  }

  it('puts an unarmoured flight deck out of use, and not one of three inches', () => {
    const bare = { bombKg: undefined } as never
    expect(struck('essex', bare).ship.damage!.deckOutUntil).toBeDefined()
    expect(struck('formidable', bare).ship.damage!.deckOutUntil).toBeUndefined()
  })

  it('burns outside the armoured side of a hangar, and inside one of plate', () => {
    const readiness = { fireLoad: 0.8, armed: 30, loose: 0, fuelling: true, onDeck: 30 }
    const fire = (id: string): number => Math.max(...struck(id, { onto: 'side', diveDegrees: 8, aircraft: 0.8, readiness }).ship.damage!.fire)
    expect(fire('illustrious')).toBeLessThan(0.1)
    expect(fire('essex')).toBeGreaterThan(0.6)
  })

  it('feeds the fire where it struck with its petrol', () => {
    const fire = (fuelKg: number): number => Math.max(...struck('abbot', { bombKg: undefined, fuelKg } as never).ship.damage!.fire)
    expect(fire(400) - fire(0)).toBeCloseTo(0.4, 1)
  })

  it('opens her side where one that flew in low brought a bomb', () => {
    const breach = (diveDegrees: number): number => struck('abbot', { onto: 'side', diveDegrees }).ship.damage!.breach.reduce((sum, each) => sum + each, 0)
    expect(breach(7)).toBeGreaterThan(breach(30))
  })

  it('sends a piloted bomb through a thin hull, or bursts it inside as a torpedo', () => {
    const ways = Array.from({ length: 40 }, (_, seed) => struck('abbot', { bombKg: 1200, delayed: true, onto: 'side', knots: 500 }, seed + 1).ship.damage!)
    const burst = ways.filter(damage => damage.torpedoHits > 0).length
    expect(burst).toBeGreaterThan(14)
    expect(burst).toBeLessThan(34)
  })

  it('pierces less at a slant', () => {
    expect(bombPenetrationMm(250, false, Math.sin(Math.PI / 6) / Math.sin(Math.PI / 3)) / bombPenetrationMm(250, false)).toBeCloseTo(0.58, 2)
    expect(modelOf(world.data, 'abbot')).toBeDefined()
  })
})

describe('the attack', () => {
  it('goes in one by one, and none comes back', () => {
    for (let seed = 1; seed <= 6; seed++) {
      const { state, raid } = scene(['kitkun-bay', 'abbot', 'ammen'], { seed })
      expect(raid.attack!.sections.map(section => [section.kind, section.count])).toEqual(Array.from({ length: 5 }, () => ['crash', 1]))
      const squadron = state.squadrons.find(each => each.name === 'Special')!
      runOut(state, world, raid)
      const runs = raid.attack!.sections.flatMap(section => section.run ?? [])
      expect(squadron.strength).toBe(9 - runs.length)
      // They are not crews shot down, of whom some come back.
      expect(squadron.downed).toBeUndefined()
      expect(raid.parts[1]!.count).toBe(2)
      const { ledger } = state.special!
      expect(ledger.expended).toBe(runs.length)
      expect(ledger.crashed).toBe(runs.filter(run => run.crashed).length)
      expect(ledger.crashed + ledger.nearMisses + ledger.shotDown).toBeLessThanOrEqual(ledger.expended)
      expect(ledger.claimed).toBeGreaterThanOrEqual(ledger.crashed)
      for (const run of runs) if (run.stoppedBy === 'heavy' || run.stoppedBy === 'threeInch') expect([run.crashed, run.nearMisses]).toEqual([0, 0])
    }
  })

  it('tells the side attacked what was done to it, and nothing of the other side\'s standing', () => {
    const { state, raid } = scene(['kitkun-bay', 'abbot'], { seed: 2, attackers: 8 })
    runOut(state, world, raid)
    const told = state.messages.find(message => message.kind === 'airAttack' && message.side === 'allies')!
    expect(told.detail).toContain('10 aircraft')
    expect(state.special!.met).toBeDefined()
    expect(told.detail).toContain('At least one aircraft was flown at a ship deliberately, the first kamikaze attack.')
    // The first stops the clock, once.
    expect(told).toMatchObject({ alertKind: 'firstSpecialAttack', flightId: raid.id })
    expect(state.messages.filter(message => message.alertKind === 'firstSpecialAttack')).toHaveLength(1)
    // Its report has them apart from the bombs, and nobody counts them twice.
    const crashed = raid.attack!.sections.reduce((sum, section) => sum + (section.run?.crashed ?? 0), 0)
    const suffered = diaryView(state, world, 'allies').find(entry => entry.kind === 'airAttack')!.report!
    expect(suffered.own.reduce((sum, ship) => sum + (ship.crashes ?? 0), 0)).toBe(crashed)
    const flown = diaryView(state, world, 'japan').find(entry => entry.kind === 'strike')!.report!.strikes[0]!
    expect(flown.special).toEqual({ wentIn: 8 })
    expect(flown.lost + 8 + raid.parts.reduce((sum, part) => sum + part.count, 0)).toBe(flown.aircraft)
    expect(buildView(state, world, 'allies').specialAttack).toBeUndefined()
    const own = state.messages.find(message => message.kind === 'strikeAttacked' && message.side === 'japan')!
    expect(own.detail).toMatch(/^Kamikaze attack: 8 aircraft went in\. .*(by (a kamikaze|kamikazes) claimed|[Nn]o hits claimed) on /)
  })

  it('claims nothing where no one is left to tell of it', () => {
    const { state, raid } = scene(['kitkun-bay', 'abbot'], { escorts: 0 })
    runOut(state, world, raid)
    expect(raid.report).toBe('Kamikaze attack: 5 aircraft went in. None returned to report.')
    expect(diaryView(state, world, 'japan').find(entry => entry.kind === 'strike')!.report!.strikes[0]).toMatchObject({ special: { wentIn: 5, silent: true }, lost: 0, attacked: [] })
    expect([state.special!.ledger.claimed, state.estimates.japan.claims.length]).toEqual([0, 0])
    advanceSeconds(state, world, 120)
    expect(state.flights).not.toContain(raid)
  })

  it('turns her beam to one from a height and her bow or stern to one coming in low, where the player has not the conn', () => {
    const headed = (approach: 'high' | 'low', conned = false): number[] => {
      const { state, raid } = scene(['abbot'], { attackers: 1, escorts: 0, approach })
      const ship = state.ships.find(each => each.id === 'abbot')!
      const section = raid.attack!.sections[0]!
      section.commit = { time: state.time, shipId: 'abbot', from: 250 }
      if (conned) ship.conned = true
      ship.battle!.orderedHeading = 0
      state.time -= state.time % 5
      helmUnderAttack(state, world, state.taskForces[0]!, [ship])
      return [ship.battle!.orderedHeading, raid.attack!.sections[0]!.diveDegrees! >= 15 ? 1 : 0]
    }
    expect(headed('high')).toEqual([340, 1])
    expect(headed('low')).toEqual([70, 0])
    expect(headed('high', true)[0]).toBe(0)
  })
})

describe('the orders', () => {
  it('are refused until it is authorised, for a type that can\'t be flown so, and past its reach one way', () => {
    const state = airBenchState(world, 1, bench(['abbot'], DAY, [['Special', 'a6m5', 9, 'green'], ['Scouts', 'e13a1', 9, 'green']]))
    state.contacts.push({ id: 900, side: 'japan', taskForceId: state.taskForces[0]!.id, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...AT }, estimate: { count: 1 } })
    const [special] = state.squadrons.filter(each => each.side === 'japan')
    const order = (count = 3) => applyCommand(state, world, 'japan', { type: 'OrderStrike', contactId: 900, squadrons: [{ squadronId: special!.id, count, special: true }] })
    expect(order()).toMatchObject({ ok: false, reason: 'Kamikaze attacks have not been authorised.' })
    specialOf(state).authorised = state.time
    expect(order()).toMatchObject({ ok: true })
    // The same squadron may send some so and some as escort, but no more than it has.
    expect(applyCommand(state, world, 'japan', { type: 'OrderStrike', contactId: 900, squadrons: [{ squadronId: special!.id, count: 3, special: true }, { squadronId: special!.id, count: 4 }] })).toMatchObject({ ok: false })
    const { radiusNmi, rangeNmi } = world.data.aircraft.a6m5!
    const plan = (nmi: number, how: { special?: true }) => planFlight(state, world, 'japan', { mission: 'strike', parts: [{ squadronId: special!.id, count: 1, ...how }], target: { taskForceId: state.taskForces[0]!.id, position: destination(world.data.bases.cebu!.position, 90, nmi) } })
    expect(typeof plan(radiusNmi + 40, {})).toBe('string')
    expect(typeof plan(radiusNmi + 40, { special: true })).toBe('object')
    expect(typeof plan(0.8 * rangeNmi + 40, { special: true })).toBe('string')
  })
})

describe('the days that are recorded', () => {
  /** How those flown into ships came off, over so many seeds of a bench, in 100 of those that reached the guns. */
  function flownOver(name: string, seeds: number): { reached: number; struck: number; near: number } {
    let [reached, struck, near] = [0, 0, 0]
    for (let seed = 1; seed <= seeds; seed++) {
      const state = airBenchState(world, seed, AIR_BENCHES[name]!)
      runAirBench(world, state, AIR_BENCHES[name]!)
      const { ledger } = state.special!
      reached += ledger.expended
      struck += ledger.crashed
      near += ledger.nearMisses
    }
    return { reached, struck: (100 * struck) / reached, near: (100 * near) / reached }
  }

  // Of the five on the day two struck. That an escort carrier was lost with them is not held here: `doc/verification.md`, "Kamikaze attacks".
  it('off Samar on 25 October 1944: 25 to 60 in 100 of those that reached the guns struck', () => {
    const { reached, struck } = flownOver('taffy3', 12)
    expect(reached).toBeGreaterThan(40)
    expect(struck).toBeGreaterThan(25)
    expect(struck).toBeLessThan(60)
  })
})
