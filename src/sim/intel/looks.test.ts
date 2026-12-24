import { describe, expect, it } from 'vitest'
import { HEAVY_TYPES, LOOK_HOLDS_SECONDS, afloat, believedShare, dayOfEstimates, fileLook, merchantsSeen, type PlacedGroup } from '../ai/estimate.ts'
import { holdPlan, planFor } from '../ai/plans.ts'
import { STALE_SECONDS, type Weighing, doubted, weigh } from '../ai/risk.ts'
import type { Flight } from '../air/types.ts'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { ShipType } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Mission, Side } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { lightAt } from '../world/sky.ts'
import { weatherAt } from '../world/weather.ts'
import { FILM_SECONDS, type Look, lookFound, lookHome, lookerFor, orderLook, overBase, stepLooks } from './looks.ts'
import { dayOfLooks, raidTarget, thinkOfLeaving, weighStaying } from './staffLooks.ts'

const world = loadWorld()
const DAY = SECONDS_PER_DAY
const war = (scenario = '1942-06-08', seed = 3): SimState => createWar(world, scenario, seed)
const at = (baseId: string) => ({ ...world.data.bases[baseId]!.position })
const messages = (state: SimState, side: Side, kind: string) => state.messages.filter(message => message.side === side && message.kind === kind)

/** Moves the clock to a time when it is day at a base, with cloud over it between two shares. */
function dayWith(state: SimState, baseId: string, least: number, most: number): void {
  for (let hours = 0; hours < 24 * 120; hours++) {
    state.time += 3600
    const { cloud } = weatherAt(state.seed, state.time, at(baseId))
    if (lightAt(state.time, at(baseId)).level === 'day' && cloud >= least && cloud < most) return
  }
  throw new Error('No such day.')
}

/** A look sent to Rabaul from Port Moresby, as it comes over that or another base. */
function overRabaul(state: SimState, least = 0, most = 0.4, over = 'rabaul'): Flight {
  dayWith(state, over, least, most)
  const by = lookerFor(state, world, 'allies', 'rabaul')!
  const flight = orderLook(state, world, 'allies', { squadronId: by.squadronId, aircraft: 1, baseId: 'rabaul' }) as Flight
  expect(flight).toBeTypeOf('object')
  state.looks.at(-1)!.baseId = over
  flight.position = at(over)
  flight.phase = 'outbound'
  overBase(state, world, flight)
  return flight
}

/** Heavy ships of Japan's put into Rabaul, by type. */
function fill(state: SimState): Partial<Record<ShipType, number>> {
  for (const type of ['fleetCarrier', 'battleship', 'heavyCruiser', 'destroyer'] as const) {
    for (const ship of state.ships.filter(each => each.side === 'japan' && !each.sunk && classOf(world.data, each.id)?.type === type).slice(0, 3)) ship.base = 'rabaul'
  }
  const types: Partial<Record<ShipType, number>> = {}
  const add = (type: ShipType | undefined, count: number): void => { if (type) types[type] = (types[type] ?? 0) + count }
  for (const ship of state.ships) if (ship.base === 'rabaul' && !ship.sunk && !ship.elsewhere) add(classOf(world.data, ship.id)?.type, 1)
  for (const [id, count] of Object.entries(state.bases.find(base => base.id === 'rabaul')!.shipping)) add(world.data.classes[id]?.type, count)
  return types
}

const finish = (state: SimState, flight: Flight): void => {
  lookHome(state, flight)
  state.flights = state.flights.filter(each => each !== flight)
}

const total = (types: Partial<Record<ShipType, number>>): number => Object.values(types).reduce((sum, count) => sum + count, 0)
const MASKED: Partial<Record<ShipType, ShipType>> = { destroyer: 'lightCruiser', heavyCruiser: 'battleship', lightCruiser: 'heavyCruiser' }

describe('a look into a harbour', () => {
  it('is counted by eye at once and exactly on the film, both with the same types taken for the class above', () => {
    for (let seed = 1; seed <= 4; seed++) {
      const state = war('1942-06-08', seed)
      const there = fill(state)
      const flight = overRabaul(state)
      const [eye] = state.estimates.allies.looks.rabaul!
      expect(eye!.film).toBeUndefined()
      expect(messages(state, 'allies', 'look')).toHaveLength(1)
      finish(state, flight)
      stepLooks(state, world)
      expect(state.estimates.allies.looks.rabaul![0]).toEqual(eye)
      state.time += FILM_SECONDS
      stepLooks(state, world)
      const [film, ...rest] = state.estimates.allies.looks.rabaul!
      expect(rest).toEqual([])
      expect(film).toMatchObject({ id: eye!.id, film: true, count: total(there) })
      expect(total(film!.types)).toBe(total(there))
      // Each type is as many as there were, but for whole types put up a class.
      const moved: Partial<Record<ShipType, number>> = {}
      for (const type of Object.keys(film!.types) as ShipType[]) {
        const from = (Object.keys(there) as ShipType[]).filter(each => each === type || MASKED[each] === type)
        expect(from.length).toBeGreaterThan(0)
        moved[type] = film!.types[type]
      }
      for (const type of Object.keys(there) as ShipType[]) expect((moved[type] ?? 0) + (MASKED[type] ? (moved[MASKED[type]] ?? 0) : 0)).toBeGreaterThanOrEqual(there[type]!)
      expect(Object.keys(eye!.types)).toEqual(HEAVY_TYPES.filter(type => (film!.types[type] ?? 0) > 0))
      expect(state.looks).toEqual([])
    }
  })

  it('counts the aircraft on the fields to within a tenth, and the staff takes them for those there', () => {
    const state = war()
    const flight = overRabaul(state)
    finish(state, flight)
    state.time += FILM_SECONDS
    stepLooks(state, world)
    const there = state.squadrons.filter(each => each.side === 'japan' && 'baseId' in each.home && each.home.baseId === 'rabaul').reduce((sum, each) => sum + each.strength, 0)
    const { aircraft } = state.estimates.allies.looks.rabaul![0]!
    expect(Math.abs(aircraft! - there)).toBeLessThanOrEqual(there * 0.1 + 1)
    expect(state.estimates.allies.fields.rabaul).toMatchObject({ aircraft, counted: true })
  })

  it('sees nothing through thick cloud, and part of what is there through broken cloud', () => {
    const thick = war()
    const flight = overRabaul(thick, 0.7, 2, 'truk')
    expect(thick.estimates.allies.looks.truk).toBeUndefined()
    expect(messages(thick, 'allies', 'look')[0]!.detail).toContain('under cloud')
    finish(thick, flight)
    thick.time += FILM_SECONDS
    stepLooks(thick, world)
    expect(thick.looks).toEqual([])
    expect(thick.estimates.allies.looks.truk).toBeUndefined()

    const broken = war()
    const there = fill(broken)
    overRabaul(broken, 0.4, 0.7)
    expect(broken.looks[0]!.film!.partial).toBe(true)
    expect(broken.looks[0]!.film!.count).toBeLessThan(total(there))
  })

  it('that does not come home leaves the count its crew made by eye and no film', () => {
    const state = war()
    const flight = overRabaul(state)
    const before = structuredClone(state.estimates.allies.looks.rabaul)
    state.flights = state.flights.filter(each => each !== flight)
    stepLooks(state, world)
    expect(state.estimates.allies.looks.rabaul).toEqual(before)
    expect(state.looks).toEqual([])
    expect(messages(state, 'allies', 'look').at(-1)!.detail).toContain('did not come home')
  })

  it("is refused at a base of the side's own, out of reach, for too many aircraft and for another side's squadron", () => {
    const state = war()
    const { squadronId } = lookerFor(state, world, 'allies', 'rabaul')!
    const order = (more: object) => applyCommand(state, world, 'allies', { type: 'OrderLook', squadronId, aircraft: 1, baseId: 'rabaul', ...more })
    expect(order({ baseId: 'port-moresby' })).toMatchObject({ ok: false, reason: 'That is not an enemy base.' })
    expect(order({ baseId: 'truk' })).toMatchObject({ ok: false, reason: expect.stringContaining('radius') })
    expect(order({ aircraft: 4 }).ok).toBe(false)
    expect(order({ aircraft: 0 }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'OrderLook', squadronId, aircraft: 1, baseId: 'port-moresby' }).ok).toBe(false)
    expect(state.looks).toEqual([])
    expect(order({}).ok).toBe(true)
    expect(state.looks).toHaveLength(1)
  })

  it('leaves in time to be over the base by day, whenever it is ordered, and is forgotten if it is called off', () => {
    const state = war()
    for (let hour = 0; hour < 24; hour += 6) {
      const by = lookerFor(state, world, 'allies', 'rabaul')!
      const flight = orderLook(state, world, 'allies', { squadronId: by.squadronId, aircraft: 1, baseId: 'rabaul' }) as Flight
      const arrives = flight.phaseEnds! + (by.nmi / flight.knots) * 3600
      expect(lightAt(arrives + 900, at('rabaul')).level).toBe('day')
      expect(applyCommand(state, world, 'allies', { type: 'CancelFlight', flightId: flight.id }).ok).toBe(true)
      expect(state.looks).toEqual([])
      state.time += 6 * 3600
    }
  })

  it('is found out only by a side that finds the aircraft, once it has passed over', () => {
    const state = war()
    const flight = overRabaul(state)
    expect(state.estimates.japan.lookedAt).toEqual({})
    expect(messages(state, 'japan', 'lookedAt')).toEqual([])
    lookFound(state, world, 'japan', flight)
    lookFound(state, world, 'japan', flight)
    expect(state.estimates.japan.lookedAt).toEqual({ rabaul: state.time })
    expect(messages(state, 'japan', 'lookedAt')).toHaveLength(1)
  })

  it("is in the looking side's view without what its film will show, and not in the other's", () => {
    const state = war()
    fill(state)
    overRabaul(state)
    const film = state.looks[0]!.film!
    const own = buildView(state, world, 'allies')
    const base = own.bases.find(each => each.id === 'rabaul')!
    expect(base.believed.looking).toEqual({})
    expect(base.believed.looks!.every(look => !look.film && look.aircraft === undefined)).toBe(true)
    expect('looks' in own).toBe(false)
    expect(JSON.stringify(own)).not.toContain(JSON.stringify(film.types))
    state.estimates.japan.lookedAt = { rabaul: state.time }
    expect(JSON.stringify(buildView(state, world, 'allies'))).not.toContain('lookedAt":')
    const theirs = buildView(state, world, 'japan')
    expect(theirs.bases.some(each => each.believed.looks || each.believed.looking)).toBe(false)
    expect(theirs.bases.find(each => each.id === 'rabaul')!.believed.lookedAt).toBe(state.time)
  })

  it('goes the same from a save as played on', () => {
    const state = war()
    const by = lookerFor(state, world, 'allies', 'rabaul')!
    orderLook(state, world, 'allies', { squadronId: by.squadronId, aircraft: 1, baseId: 'rabaul' })
    advanceSeconds(state, world, 3 * 3600)
    const saved = JSON.parse(JSON.stringify(state)) as SimState
    advanceSeconds(state, world, 30 * 3600)
    advanceSeconds(saved, world, 30 * 3600)
    expect(state.looks).toEqual([])
    expect(messages(state, 'allies', 'look').length).toBeGreaterThan(0)
    expect(JSON.stringify(saved)).toBe(JSON.stringify(state))
  }, 120_000)
})

const look = (state: SimState, baseId: string, types: Look['types'], more: Partial<Look> = {}): Look => ({ id: state.nextId++, baseId, time: state.time, by: 'aircraft', count: total(types), types, film: true, ...more })
const placedAt = (state: SimState, baseId: string, from: PlacedGroup['from']) => state.estimates.allies.groups.find(group => group.baseId === baseId && group.from === from)
const placed = (state: SimState, type: ShipType): number => state.estimates.allies.groups.reduce((sum, group) => sum + (group.types[type] ?? 0), 0)

describe('what a look does to the picture of the enemy', () => {
  it('places what it counted there for a week, and gives that base no share of the rest', () => {
    const state = war()
    dayOfEstimates(state, world, false)
    expect(placedAt(state, 'truk', 'list')).toBeDefined()
    fileLook(state, world, 'allies', look(state, 'truk', { battleship: 2 }))
    expect(placedAt(state, 'truk', 'look')).toMatchObject({ types: { battleship: 2 }, asOf: state.time })
    expect(placedAt(state, 'truk', 'list')).toBeUndefined()
    state.time += LOOK_HOLDS_SECONDS - 3600
    dayOfEstimates(state, world, false)
    expect(placedAt(state, 'truk', 'list')).toBeUndefined()
    state.time += DAY
    dayOfEstimates(state, world, false)
    expect(placedAt(state, 'truk', 'look')).toBeUndefined()
    expect(placedAt(state, 'truk', 'list')).toBeDefined()
  })

  it('leaves a harbour that cloud hid part of its share of the rest', () => {
    const state = war()
    fileLook(state, world, 'allies', look(state, 'truk', {}, { partial: true }))
    expect(placedAt(state, 'truk', 'list')).toBeDefined()
  })

  it('never places more ships than are believed afloat, whatever the looks say', () => {
    const state = war()
    const all = structuredClone(afloat(state, world, 'allies'))
    // By eye: a film would strike claims.
    for (const baseId of ['truk', 'kure', 'yokosuka', 'rabaul']) {
      fileLook(state, world, 'allies', { ...look(state, baseId, { battleship: 7, fleetCarrier: 5, heavyCruiser: 9 }), film: undefined } as unknown as Look)
      for (const type of HEAVY_TYPES) expect(placed(state, type)).toBeLessThanOrEqual((all[type] ?? 0) + 1e-6)
    }
  })

  it('puts nobody at a port by a sighting older than the look into it', () => {
    const state = war()
    state.contacts.push({ id: state.nextId++, side: 'allies', taskForceId: -1, level: 'classified', by: 'visual', firstSeen: state.time, lastSeen: state.time, held: false, position: at('truk'), estimate: { count: 2, types: { fleetCarrier: 2 } } })
    state.time += DAY
    dayOfEstimates(state, world, false)
    expect(placedAt(state, 'truk', 'lastSeen')).toBeDefined()
    fileLook(state, world, 'allies', look(state, 'truk', {}))
    expect(placedAt(state, 'truk', 'lastSeen')).toBeUndefined()
  })

  it('says so when every harbour has been looked into and they were in none', () => {
    const state = war()
    dayOfEstimates(state, world, false)
    const ports = state.estimates.allies.groups.filter(group => group.from === 'list').map(group => group.baseId!)
    for (const id of ports) fileLook(state, world, 'allies', look(state, id, {}))
    const left = state.estimates.allies.groups.filter(group => group.from === 'list')
    expect(left.length).toBeGreaterThan(0)
    expect(left.every(group => group.notFound)).toBe(true)
  })

  it('strikes the claims a film shows to be wrong, those only claimed before those seen', () => {
    const state = war()
    const all = afloat(state, world, 'allies').battleship!
    for (const grounds of ['seen', 'claimed', 'claimed'] as const) state.estimates.allies.claims.push({ id: state.nextId++, time: state.time, position: at('midway'), by: 'aircraft', of: '', type: 'battleship', grounds })
    const struck = () => state.estimates.allies.claims.filter(claim => claim.struck).map(claim => claim.grounds)
    fileLook(state, world, 'allies', { ...look(state, 'kure', { battleship: all }), film: undefined } as unknown as Look)
    expect(struck()).toEqual([])
    fileLook(state, world, 'allies', look(state, 'truk', { battleship: all - 1 }))
    expect(struck()).toEqual(['claimed', 'claimed'])
    fileLook(state, world, 'allies', look(state, 'truk', { battleship: all }))
    expect(struck()).toHaveLength(3)
  })
})

describe('ships placed where nobody has seen them', () => {
  it('count for less in a weighing as weeks go by, down to a third, and one seen counts in full', () => {
    const state = war()
    const listed: PlacedGroup = { at: at('truk'), baseId: 'truk', types: { battleship: 3 }, from: 'list' }
    expect(believedShare(state, listed)).toBe(1)
    state.time = state.startTime + 14 * DAY
    expect(believedShare(state, listed)).toBe(1)
    let last = 1
    for (let day = 15; day < 80; day += 7) {
      state.time = state.startTime + day * DAY
      const share = believedShare(state, listed)
      expect(share).toBeLessThanOrEqual(last)
      last = share
    }
    expect(last).toBeCloseTo(1 / 3)
    expect(believedShare(state, { ...listed, asOf: state.time - 3 * DAY })).toBe(1)
    expect(believedShare(state, { ...listed, from: 'look', asOf: state.time - 6 * DAY })).toBe(1)
  })
})

/** An Allied landing at Tulagi, weighed with the enemy placed as given. */
function heldAtTulagi(state: SimState, groups: PlacedGroup[]): Weighing {
  state.estimates.allies.groups = groups
  // A few of his scouts at Rabaul find it, and no more of his aircraft are believed near.
  state.estimates.allies.fields = { rabaul: { aircraft: 5, asOf: state.time } }
  const weighing = weigh(state, world, { side: 'allies', at: at('tulagi'), from: at('noumea'), arrive: state.time + 4 * DAY, leave: state.time + 6 * DAY, ships: { heavyCruiser: 3, destroyer: 6, transport: 4 }, speedKnots: 14, risk: 'medium' })
  holdPlan(state, world, 'allies', 'landing', 'tulagi', 'the landing on Tulagi', weighing)
  return weighing
}

describe('what a plan held back rests on', () => {
  it('is said with it, and it would go if they were absent exactly where weighing without them says go', () => {
    const near = (from: PlacedGroup['from'], age: number, battleships: number): PlacedGroup => ({ at: at('rabaul'), baseId: 'rabaul', types: { battleship: battleships }, from, ...(from !== 'list' && { asOf: -age }) })
    let would = 0
    let wouldNot = 0
    for (const listed of [0, 4, 12]) {
      for (const [from, age, count] of [['look', DAY, 0], ['look', DAY, 12], ['look', STALE_SECONDS + 1, 12], ['lastSeen', DAY, 12]] as const) {
        const state = war()
        const groups = [...(listed > 0 ? [near('list', 0, listed)] : []), ...(count > 0 ? [{ ...near(from, age, count), asOf: state.time - age }] : [])]
        const weighing = heldAtTulagi(state, groups)
        if (weighing.go) continue
        const without = heldAtTulagi(war(), groups.filter(group => !doubted(state.time, group)))
        const doubts = groups.some(group => doubted(state.time, group))
        expect(weighing.goIfAbsent === true).toBe(doubts && weighing.wantsShips === true && without.go)
        if (weighing.goIfAbsent) would++
        else wouldNot++
        const { why } = planFor(state, 'allies', 'landing', 'tulagi')!
        expect(why.includes('If they are not there the staff would go.')).toBe(weighing.goIfAbsent === true)
        expect(weighing.rests!.length).toBeGreaterThan(0)
      }
    }
    expect(would).toBeGreaterThan(0)
    expect(wouldNot).toBeGreaterThan(0)
  })

  it('has the staff look there, once in three days, and the player\'s staff only where looks are left to it', () => {
    const state = war()
    const hold = (): void => { heldAtTulagi(state, [{ at: at('rabaul'), baseId: 'rabaul', types: { battleship: 12 }, from: 'list' }]) }
    const looks = (): number => state.looks.filter(out => out.side === 'allies' && out.baseId === 'rabaul').length
    state.human = 'allies'
    hold()
    dayOfLooks(state, world)
    expect(looks()).toBe(0)
    expect(applyCommand(state, world, 'allies', { type: 'SetStaff', what: 'looks', on: true }).ok).toBe(true)
    const start = state.time
    for (let day = 0; day < 7; day++) {
      state.time = start + day * DAY
      hold()
      dayOfLooks(state, world)
      expect(looks()).toBe(1 + Math.floor(day / 3))
    }
    expect(state.looks.every(out => out.staff)).toBe(true)
  })

  it('has the staff count the aircraft on a field that keeps the carriers out of a fleet base of its own', () => {
    const looks = (his: number, ours: number, oilTons = 100_000): number => {
      const state = war()
      state.time = timeOfDate('1944-03-01')
      Object.assign(state.bases.find(base => base.id === 'majuro')!, { side: 'allies', taken: timeOfDate('1944-01-31'), oilTons })
      const boats = state.squadrons.find(each => each.side === 'allies' && world.data.aircraft[each.aircraft]?.role === 'flyingBoat')!
      const fighters = state.squadrons.find(each => each.side === 'allies' && world.data.aircraft[each.aircraft]?.role === 'fighter')!
      state.squadrons.push({ ...boats, id: state.nextId++, home: { baseId: 'majuro' }, strength: 6, servicing: [] }, { ...fighters, id: state.nextId++, home: { baseId: 'majuro' }, strength: ours, servicing: [] })
      state.estimates.allies.fields = { maloelap: { aircraft: his, asOf: state.time } }
      dayOfLooks(state, world)
      return state.looks.filter(out => out.side === 'allies' && out.baseId === 'maloelap').length
    }
    expect(looks(40, 0)).toBe(1)
    // Not where nothing is thought to be, where our own hold the air, or for a base with no oil for carriers.
    expect(looks(0, 0)).toBe(0)
    expect(looks(40, 60)).toBe(0)
    expect(looks(40, 0, 1000)).toBe(0)
  })

  it('is not looked for where nothing can reach it', () => {
    const state = war()
    state.squadrons = state.squadrons.filter(each => each.side === 'japan')
    heldAtTulagi(state, [{ at: at('rabaul'), baseId: 'rabaul', types: { battleship: 12 }, from: 'list' }])
    dayOfLooks(state, world)
    expect(state.looks.filter(out => out.side === 'allies')).toEqual([])
  })
})

/** Japan's fleet in Truk, looked at, with so many Allied carriers just seen 900 miles off. */
function atTruk(state: SimState, carriers: number): void {
  for (const type of ['battleship', 'heavyCruiser', 'destroyer'] as const) for (const ship of state.ships.filter(each => each.side === 'japan' && !each.sunk && !each.laidUp && classOf(world.data, each.id)?.type === type).slice(0, 4)) {
    ship.base = 'truk'
    delete ship.elsewhere
  }
  state.taskForces = state.taskForces.filter(each => each.side !== 'japan')
  state.estimates.japan.groups = carriers > 0 ? [{ at: destination(at('truk'), 90, 900), types: { fleetCarrier: carriers }, asOf: state.time, from: 'contact' }] : []
  state.estimates.japan.lookedAt = { truk: state.time }
}

describe('a harbour the enemy has looked at', () => {
  it('is to be left only where staying is refused by the weighing', () => {
    let left = 0
    let stayed = 0
    for (const carriers of [0, 1, 4, 15, 40]) {
      const state = war()
      atTruk(state, carriers)
      const weighing = weighStaying(state, world, 'japan', 'truk')!
      thinkOfLeaving(state, world, 'japan', 'truk')
      const plan = planFor(state, 'japan', 'withdraw', 'truk')
      expect(plan !== undefined).toBe(!weighing.go)
      if (plan) left++
      else stayed++
    }
    expect(left).toBeGreaterThan(0)
    expect(stayed).toBeGreaterThan(0)
  })

  it('frightens nobody for carriers only supposed to be in port somewhere, or seen too far off to come', () => {
    for (const group of [
      { at: at('noumea'), baseId: 'noumea', types: { fleetCarrier: 40 }, from: 'list' as const },
      { at: at('pearl-harbor'), types: { fleetCarrier: 40 }, from: 'contact' as const },
    ]) {
      const state = war()
      atTruk(state, 0)
      state.estimates.japan.groups = [{ ...group, asOf: state.time - 3600 }]
      expect(weighStaying(state, world, 'japan', 'truk')!.theirs).toBe(0)
      thinkOfLeaving(state, world, 'japan', 'truk')
      expect(planFor(state, 'japan', 'withdraw', 'truk')).toBeUndefined()
    }
  })

  it("is left by the computer's fleet the next day, for a port out of reach, and it is not sent back", () => {
    const state = war()
    atTruk(state, 40)
    thinkOfLeaving(state, world, 'japan', 'truk')
    state.time += DAY
    dayOfLooks(state, world)
    const plan = planFor(state, 'japan', 'withdraw', 'truk')!
    expect(plan.standing).toBe('ordered')
    const force = state.taskForces.find(each => each.id === plan.taskForceIds[0])!
    expect(force.mission).toMatchObject({ kind: 'retire' })
    expect(distanceNmi(at('truk'), at((force.mission as { base: string }).base))).toBeGreaterThanOrEqual(300)
    expect(state.estimates.japan.vacated.truk).toBeGreaterThan(state.time)
  })

  it("is the player's to say: the staff proposes it, and it sails on Go and not on Hold", () => {
    for (const ruling of ['go', 'hold', undefined] as const) {
      const state = war()
      state.human = 'japan'
      atTruk(state, 40)
      thinkOfLeaving(state, world, 'japan', 'truk')
      const [message, ...more] = messages(state, 'japan', 'leavingAdvised')
      expect(more).toEqual([])
      const plan = planFor(state, 'japan', 'withdraw', 'truk')!
      expect(message!.planId).toBe(plan.id)
      if (ruling) expect(applyCommand(state, world, 'japan', { type: 'RulePlan', planId: plan.id, ruling }).ok).toBe(true)
      state.time += DAY
      dayOfLooks(state, world)
      expect(state.plans.find(each => each.id === plan.id)!.standing === 'ordered').toBe(ruling === 'go')
    }
  })
})

describe('a carrier raid on ships in harbour', () => {
  /** A carrier force 200 miles off Rabaul, where battleships are supposed to be, once it has asked what to strike and its look is over. */
  function offRabaul(found: Look['types'] | undefined, field: number, more: Partial<Extract<Mission, { kind: 'raid' }>> = {}) {
    const state = war()
    const force = state.taskForces.find(each => each.side === 'allies' && each.shipIds.some(id => classOf(world.data, id)?.type === 'fleetCarrier'))!
    force.position = destination(at('rabaul'), 135, 150)
    const mission: Extract<Mission, { kind: 'raid' }> = { kind: 'raid', base: 'rabaul', home: 'pearl-harbor', ...more }
    const target = state.bases.find(base => base.id === 'rabaul')!
    state.estimates.allies.groups = [{ at: at('rabaul'), baseId: 'rabaul', types: { battleship: 4 }, from: 'list' }]
    const first = raidTarget(state, world, force, mission, target, 1)
    const [out] = state.looks
    const home = out && state.flights.find(flight => flight.id === out.flightId)!.home
    const again = raidTarget(state, world, force, mission, target, 1)
    state.looks = []
    if (found) fileLook(state, world, 'allies', { ...look(state, 'rabaul', found), film: undefined } as unknown as Look)
    state.estimates.allies.fields = field > 0 ? { rabaul: { aircraft: field, asOf: state.time } } : {}
    return { first, again, fromShip: home !== undefined && 'shipId' in home, then: raidTarget(state, world, force, mission, target, 1) }
  }

  it('waits for one of its own aircraft to look, and strikes the ships only if they are there', () => {
    expect(offRabaul({ battleship: 3 }, 10)).toEqual({ first: 'wait', again: 'wait', fromShip: true, then: 'ships' })
    expect(offRabaul({}, 10).then).toBe('airfield')
    expect(offRabaul({}, 0).then).toBe('home')
    // Nothing was made out: the field, as if it had not looked.
    expect(offRabaul(undefined, 10).then).toBe('airfield')
  })

  it('goes for merchantmen seen in the harbour when they are worth more than the field, or the day after it has been at the field', () => {
    const what = (merchants: number, field: number, more: Partial<Extract<Mission, { kind: 'raid' }>> = {}): string => {
      const state = war()
      const force = state.taskForces.find(each => each.side === 'allies' && each.shipIds.some(id => classOf(world.data, id)?.type === 'fleetCarrier'))!
      state.estimates.allies.groups = []
      state.estimates.allies.fields = { rabaul: { aircraft: field, asOf: state.time } }
      if (merchants > 0) merchantsSeen(state, 'allies', 'rabaul', { cargoShip: merchants })
      return raidTarget(state, world, force, { kind: 'raid', base: 'rabaul', home: 'pearl-harbor', ...more }, state.bases.find(base => base.id === 'rabaul')!, 5)
    }
    expect(what(0, 40)).toBe('airfield')
    expect(what(40, 5)).toBe('ships')
    expect(what(8, 200)).toBe('airfield')
    expect(what(8, 200, { struck: 4, field: 4 })).toBe('ships')
    expect(what(8, 200, { struck: 4, field: 3 })).toBe('airfield')
    expect(what(0, 200, { struck: 4, field: 4 })).toBe('airfield')
  })

  it('stays for the landing it came to cover, whatever is in the harbour', () => {
    expect(offRabaul({}, 0, { on: 1 }).then).toBe('airfield')
  })
})
