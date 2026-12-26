import { menTons } from '../logistics/needs.ts'
import { beforeEach, describe, expect, it } from 'vitest'
import { setLandOrders } from '../ai/ashore.ts'
import { applyCommand } from '../command.ts'
import { sinkShip } from '../combat/damage/state.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { berth, formTaskForce } from '../logistics/convoy.ts'
import { menOf } from '../logistics/supply.ts'
import { marchViews, siegeView } from '../marchView.ts'
import type { BaseState, March, ShipState, SimState } from '../state.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { loadWorld } from '../world/testWorld.ts'
import { dayOfLand } from './invasion.ts'
import { ROAD_NMI_A_DAY, dayOfMarches, daysOnRoad, startMarch, turnMarch } from './march.ts'
import { BLOCKADED_DAYS, RUNNING_OUT_DAYS, cutOff } from './cutOff.ts'
import { isOpen, pocketOf, roadBetween, roadsFrom, shipCalled, shipStopped } from './roads.ts'
import { dayOfSurrender } from './surrender.ts'
import { emptyWar } from './testFights.ts'

const world = loadWorld()
const war = emptyWar(world)
const { data } = world
/** A formation of each side of the first quality. */
const plain = (side: Side): string => Object.entries(data.groundUnits).find(([, unit]) => (unit.navy === 'japan') === (side === 'japan') && unit.quality === undefined)![0]
const [ALLIED, JAPANESE] = [plain('allies'), plain('japan')]
const other = (side: Side): Side => (side === 'allies' ? 'japan' : 'allies')

let state: SimState
beforeEach(() => {
  state = structuredClone(war)
})

const at = (id: string): BaseState => state.bases.find(base => base.id === id)!
/** A base of a side's with so many of its men and plenty of supplies. */
function hold(id: string, side: Side, men: number): BaseState {
  const base = at(id)
  base.side = side
  base.garrison = men > 0 ? [{ unitId: side === 'japan' ? JAPANESE : ALLIED, men }] : []
  base.suppliesTons = 1e6
  delete base.ashore
  return base
}
const ashore = (base: BaseState, men: number, byRoad?: string): void => {
  base.ashore = { side: other(base.side), troops: [{ unitId: base.side === 'japan' ? ALLIED : JAPANESE, men }], since: state.time, suppliesTons: 1e6, attacks: true, ...(byRoad !== undefined && { byRoad }) }
}
const march = (side: Side, from: string, to: string): March => {
  const sent = startMarch(state, world, side, from, to)
  if (typeof sent === 'string') throw new Error(sent)
  return sent
}
/** Days pass: the armies march, and with `fights` the fights ashore and the surrenders are settled too. */
function pass(days: number, fights = false): void {
  for (let day = 0; day < days; day++) {
    state.time += SECONDS_PER_DAY
    dayOfMarches(state, world)
    if (!fights) continue
    dayOfLand(state, world)
    dayOfSurrender(state, world)
  }
}
/** A road of each kind the data has, by what it is: the first that is so. */
const roadWith = (is: (route: (typeof data.landRoutes)[string]) => boolean): (typeof data.landRoutes)[string] => Object.values(data.landRoutes).find(is)!
const plainRoad = roadWith(route => !route.crossing && !route.track && !route.rail && (route.rivers ?? 0) > 0)
const [A, B] = plainRoad.between
const roadAB = roadBetween(data, A, B)!

describe('roads', () => {
  it('lead from a base to the other end of each, both ways', () => {
    for (const [id, route] of Object.entries(data.landRoutes)) for (const [from, to] of [route.between, route.between.toReversed()] as [string, string][]) expect(roadsFrom(data, from)).toContainEqual({ id, route, to })
  })

  it('are open to the side that has their other end, while no enemy is on them', () => {
    hold(A, 'allies', 1000)
    hold(B, 'allies', 1000)
    expect(isOpen(state, 'allies', roadAB)).toBe(true)
    expect(pocketOf(state, world, 'allies', A)).toContain(B)
    state.marches.push({ id: 1, side: 'japan', road: roadAB.id, from: B, to: A, troops: [{ unitId: JAPANESE, men: 100 }], suppliesTons: 1, doneNmi: 1, began: state.time })
    expect(isOpen(state, 'allies', roadAB)).toBe(false)
    state.marches = []
    at(B).side = 'japan'
    expect(isOpen(state, 'allies', roadAB)).toBe(false)
  })

  /** A and B of a side's, joined to each other and to nothing else, and a month without a ship. */
  function pocket(side: Side): void {
    hold(A, side, 1000)
    hold(B, side, 1000)
    for (const id of [A, B]) for (const road of roadsFrom(data, id)) if (road.to !== A && road.to !== B) at(road.to).side = other(side)
    // Nothing of the enemy's is believed to be about.
    state.estimates[side].fields = {}
    state.estimates[side].groups = []
    state.time += 30 * SECONDS_PER_DAY
  }

  it('leave a pocket cut off on the eighth day without a ship at any of its bases, and not on the seventh, where ships can\'t get through to any', () => {
    for (const side of ['allies', 'japan'] as const) {
      state = structuredClone(war)
      pocket(side)
      const stop = (): void => { for (const id of [A, B]) shipStopped(state, id, side, 'turnedBack') }
      stop()
      expect(cutOff(state, world, side, at(A))).toMatchObject({ why: 'ships' })
      expect(cutOff(state, world, side, at(A))).not.toHaveProperty('since')
      state.time += SECONDS_PER_DAY
      shipCalled(state, at(B), side)
      state.time += BLOCKADED_DAYS * SECONDS_PER_DAY
      stop()
      expect(cutOff(state, world, side, at(A))).toBeUndefined()
      state.time += SECONDS_PER_DAY
      expect(cutOff(state, world, side, at(A))).toMatchObject({ why: 'ships', since: state.time - (BLOCKADED_DAYS + 1) * SECONDS_PER_DAY })
      // One of its two ports open is enough.
      delete at(B).shipStopped
      expect(cutOff(state, world, side, at(A))).toBeUndefined()
    }
  })

  it('leave no base cut off that no ship has been sent to, while its supplies last', () => {
    pocket('allies')
    expect(cutOff(state, world, 'allies', at(A))).toBeUndefined()
    // On short stores: food, and nothing else.
    const day = menTons(data, at(A).garrison, 'short')
    at(A).suppliesTons = day * RUNNING_OUT_DAYS
    expect(cutOff(state, world, 'allies', at(A))).toBeUndefined()
    at(A).suppliesTons = day * (RUNNING_OUT_DAYS - 1)
    expect(cutOff(state, world, 'allies', at(A))).toMatchObject({ why: 'stores' })
    expect(cutOff(state, world, 'allies', at(A))!.daysLeft).toBeCloseTo(RUNNING_OUT_DAYS - 1)
    at(A).suppliesTons = 1e6
    at(A).waterCut = state.time
    expect(cutOff(state, world, 'allies', at(A))).toMatchObject({ why: 'stores' })
  })

  it('leave a base cut off that a ship was stopped on the way to in the last week and none has come to since, or that the staff holds sailings to', () => {
    pocket('allies')
    at(B).side = 'japan'
    shipStopped(state, A, 'allies', 'sunk')
    state.time += BLOCKADED_DAYS * SECONDS_PER_DAY
    expect(cutOff(state, world, 'allies', at(A))?.why).toBe('ships')
    state.time += SECONDS_PER_DAY
    expect(cutOff(state, world, 'allies', at(A))).toBeUndefined()
    const weighing = { ours: 1, theirs: 9, aircraft: 0, daylightHours: 0, go: false, why: 'x' }
    state.plans.push({ id: 1, side: 'allies', kind: 'convoy', base: A, standing: 'held', why: 'x', weighing, taskForceIds: [], since: state.time, renewed: state.time })
    expect(cutOff(state, world, 'allies', at(A))?.why).toBe('ships')
    // Held by the player's own order it is not the enemy who keeps them out.
    state.plans[0]!.ruling = 'hold'
    expect(cutOff(state, world, 'allies', at(A))).toBeUndefined()
    state.plans = []
    // The enemy's heavy ships lie off it, as the staff has them.
    state.estimates.allies.groups.push({ at: { ...data.bases[A]!.position }, types: { battleship: 2 }, from: 'contact', asOf: state.time })
    expect(cutOff(state, world, 'allies', at(A))?.why).toBe('ships')
    // With a convoy on its way, and not turned back, it isn't given up yet; one going home is no help.
    const convoy = { id: 1, side: 'allies', convoy: { from: 'pearl-harbor', to: A }, cargo: { oilTons: 0, suppliesTons: 5000, troops: [] } } as unknown as TaskForce
    state.taskForces = [convoy]
    expect(cutOff(state, world, 'allies', at(A))).toBeUndefined()
    // Nor is a hulk left adrift.
    convoy.disabled = { shipId: 'x', left: state.time } as unknown as TaskForce['disabled']
    expect(cutOff(state, world, 'allies', at(A))?.why).toBe('ships')
    delete convoy.disabled
    convoy.convoy!.back = true
    expect(cutOff(state, world, 'allies', at(A))?.why).toBe('ships')
  })

  it('note a convoy stopped once the last ship carrying anything is sunk, and not while one is left or on its way home', () => {
    for (const back of [false, true]) {
      state = structuredClone(war)
      const pearl = at('pearl-harbor')
      const classId = Object.keys(pearl.shipping).find(id => pearl.shipping[id]! >= 2 && data.classes[id]!.type === 'cargoShip')!
      const escort = state.ships.find(ship => ship.base === pearl.id && !ship.laidUp && !ship.damage && data.classes[data.ships[ship.id]!.class]!.type === 'destroyer')!
      const force = formTaskForce(state, world, 'allies', pearl.id, [escort], 'Convoy', { merchants: { [classId]: 2 }, suppliesTons: 2000 })
      if (typeof force === 'string') throw new Error(force)
      force.convoy = { from: pearl.id, to: 'midway', ...(back && { back }) }
      const [first, second] = force.shipIds.filter(id => id !== escort.id).map(id => state.ships.find(ship => ship.id === id)!)
      sinkShip({ state, world }, first!, 'torpedoed')
      expect(at('midway').shipStopped).toBeUndefined()
      sinkShip({ state, world }, second!, 'torpedoed')
      expect(at('midway').shipStopped?.allies).toEqual(back ? undefined : { time: state.time, how: 'sunk' })
    }
  })

  it('count a ship that leaves or comes in, not one lying there, and not a submarine', () => {
    const pearl = at('pearl-harbor')
    const lying = (submarine: boolean): ShipState => state.ships.find(ship => ship.base === pearl.id && !ship.laidUp && !ship.damage && (data.classes[data.ships[ship.id]!.class]!.type === 'submarine') === submarine)!
    delete pearl.lastShip
    state.time += SECONDS_PER_DAY
    expect(typeof formTaskForce(state, world, 'allies', pearl.id, [lying(true)], 'Boat')).toBe('object')
    expect(pearl.lastShip).toBeUndefined()
    const force = formTaskForce(state, world, 'allies', pearl.id, [lying(false)], 'Ship')
    expect(at(pearl.id).lastShip?.allies).toBe(state.time)
    state.time += SECONDS_PER_DAY
    if (typeof force === 'object') berth(state, world, force, pearl)
    expect(at(pearl.id).lastShip?.allies).toBe(state.time)
  })
})

describe('the march', () => {
  it('makes fifteen miles a day on road', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    const army = march('japan', A, B)
    pass(1)
    expect(army.doneNmi).toBeCloseTo(ROAD_NMI_A_DAY)
    pass(1)
    expect(army.doneNmi).toBeCloseTo(2 * ROAD_NMI_A_DAY)
  })

  it('makes seven on a foot track, at the end its road has it', () => {
    const route = roadWith(each => each.track?.at !== undefined && each.track.nmi < each.nmi - 30 && !each.rail)
    const near = route.track!.at!
    const far = route.between.find(id => id !== near)!
    hold(near, 'japan', 5000)
    hold(far, 'japan', 5000)
    const from = march('japan', near, far)
    const back = march('japan', far, near)
    pass(1)
    expect(from.doneNmi).toBeCloseTo(Math.min(7, route.track!.nmi + 15))
    expect(back.doneNmi).toBeCloseTo(15)
  })

  it('goes by rail between two bases of its own, and never towards the enemy', () => {
    const route = roadWith(each => each.rail === true)
    const [from, to] = route.between
    hold(from, 'japan', 5000)
    hold(to, 'japan', 5000)
    const own = daysOnRoad(state, world, 'japan', from, roadBetween(data, from, to)!)
    at(to).side = 'allies'
    const against = daysOnRoad(state, world, 'japan', from, roadBetween(data, from, to)!)
    expect(against / own).toBeGreaterThan(5)
  })

  it('waits for the rivers of a road an enemy has blown and goes slower on it, once: the next army pays nothing', () => {
    hold(A, 'allies', 1000)
    hold(B, 'allies', 1000)
    ashore(at(A), 5000)
    expect(typeof startMarch(state, world, 'allies', A, B)).toBe('object')
    // The enemy ashore has the base at once, and follows.
    expect(at(A).side).toBe('japan')
    expect(state.roads[roadAB.id]?.blown.by).toBe('allies')
    const army = march('japan', A, B)
    const wait = (plainRoad.rivers ?? 0) * 0.75
    expect(daysOnRoad(state, world, 'japan', A, roadAB)).toBeCloseTo(wait + plainRoad.nmi / 12, 1)
    pass(1)
    expect(army.doneNmi).toBeCloseTo(Math.max(0, 1 - wait) * 12, 1)
    pass(Math.ceil(wait + plainRoad.nmi / 12))
    expect(state.roads[roadAB.id]).toBeUndefined()
    expect(daysOnRoad(state, world, 'japan', A, roadAB)).toBeCloseTo(plainRoad.nmi / 15, 1)
  })

  it('goes at half pace, and wastes, with nothing to eat', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    const army = march('japan', A, B)
    army.suppliesTons = 0
    at(A).suppliesTons = 0
    pass(1)
    expect(army.doneNmi).toBeCloseTo(ROAD_NMI_A_DAY / 2)
    expect(menOf(army.troops)).toBeLessThan(5000)
  })

  it('halts, goes on and turns back as it is told', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    const army = march('japan', A, B)
    pass(1)
    expect(applyCommand(state, world, 'japan', { type: 'TurnMarch', marchId: army.id, order: 'halt' })).toEqual({ ok: true })
    pass(1)
    expect(army.doneNmi).toBeCloseTo(15)
    expect(turnMarch(state, world, 'japan', army.id, 'on')).toBeUndefined()
    pass(1)
    expect(army.doneNmi).toBeCloseTo(30)
    expect(applyCommand(state, world, 'allies', { type: 'TurnMarch', marchId: army.id, order: 'back' })).toMatchObject({ ok: false })
    expect(turnMarch(state, world, 'japan', army.id, 'back')).toBeUndefined()
    pass(3)
    expect(state.marches).toEqual([])
    expect(menOf(at(A).garrison)).toBe(5000)
  })

  it('is refused where no road goes, to men not there, and to the enemy\'s', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    const refused = (command: Parameters<typeof applyCommand>[3], side: Side = 'japan') => expect(applyCommand(state, world, side, command)).toMatchObject({ ok: false })
    refused({ type: 'March', base: A, to: 'pearl-harbor' })
    refused({ type: 'March', base: A, to: B, units: [ALLIED] })
    refused({ type: 'March', base: A, to: B, units: [] })
    refused({ type: 'March', base: A, to: B, units: [JAPANESE, JAPANESE] })
    refused({ type: 'March', base: A, to: B }, 'allies')
    expect(menOf(at(A).garrison)).toBe(5000)
  })
})

describe('two armies on one road', () => {
  it('that go the same way do not pass, an enemy falling back in front of the one behind', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    const ahead: March = { id: state.nextId++, side: 'allies', road: roadAB.id, from: A, to: B, troops: [{ unitId: ALLIED, men: 900 }], suppliesTons: 0, doneNmi: 2, began: state.time, beaten: true }
    state.marches.push(ahead)
    const behind = march('japan', A, B)
    for (let day = 0; day < 4; day++) {
      pass(1)
      expect(behind.doneNmi).toBeLessThanOrEqual(ahead.doneNmi)
      expect(ahead.doneNmi).toBeGreaterThan(2 + day * 7)
    }
  })

  it('that meet head on: the weaker turns back', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 2000)
    const strong = march('japan', A, B)
    const weak = march('allies', B, A)
    pass(Math.ceil(plainRoad.nmi / 30) + 1)
    expect(state.marches).toContain(strong)
    expect(strong.to).toBe(B)
    // It is on its way back, or back already.
    expect(state.marches.includes(weak) ? weak.to : B).toBe(B)
  })

  it('that meet head on, the weaker beaten with its base lost: it gives up if its army does, and is lost if not', () => {
    for (const side of ['allies', 'japan'] as const) {
      state = structuredClone(war)
      hold(A, other(side), 0)
      hold(B, other(side), 5000)
      state.marches.push({ id: state.nextId++, side, road: roadAB.id, from: A, to: B, troops: [{ unitId: side === 'japan' ? JAPANESE : ALLIED, men: 1000 }], suppliesTons: 1e3, doneNmi: 1, began: state.time, beaten: true })
      march(other(side), B, A)
      pass(Math.ceil(plainRoad.nmi / 25) + 1)
      expect(state.marches.every(each => each.side !== side)).toBe(true)
      expect(state.prisoners[side]).toBe(side === 'allies' ? 1000 : 10)
    }
  })
})

describe('an army that arrives', () => {
  const days = Math.ceil(plainRoad.nmi / ROAD_NMI_A_DAY) + 1

  it('joins a garrison of its own side', () => {
    hold(A, 'japan', 5000)
    hold(B, 'japan', 1000)
    march('japan', A, B)
    pass(days)
    expect(menOf(at(B).garrison)).toBe(6000)
    expect(state.marches).toEqual([])
  })

  it('takes an enemy base nobody holds', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 0)
    march('japan', A, B)
    pass(days)
    expect(at(B).side).toBe('japan')
    expect(menOf(at(B).garrison)).toBe(5000)
  })

  it('is the enemy ashore at one that is held, with none lost on a beach, and its enemy learns of it', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    march('japan', A, B)
    pass(days)
    expect(at(B).ashore).toMatchObject({ side: 'japan', byRoad: A })
    expect(menOf(at(B).ashore!.troops)).toBe(5000)
    expect(state.estimates.allies.ashore[B]).toBeDefined()
    expect(state.messages.some(message => message.side === 'allies' && message.kind === 'columnArrived' && message.baseId === B)).toBe(true)
  })

  it('from Singora, is before Penang in seven and a half days', () => {
    hold('singora', 'japan', 15000)
    hold('penang', 'allies', 5000)
    march('japan', 'singora', 'penang')
    pass(7)
    expect(at('penang').ashore).toBeUndefined()
    pass(1)
    expect(at('penang').ashore?.byRoad).toBe('singora')
  })

  it('at a crossing, waits five days for boats, one if its side is over already, and goes over none while told to hold', () => {
    const route = roadWith(each => each.crossing !== undefined && !each.track)
    const to = route.crossing!.to
    const from = route.between.find(id => id !== to)!
    const waited = (setUp: (army: March) => void): number => {
      state = structuredClone(war)
      hold(from, 'japan', 8000)
      hold(to, 'allies', 4000)
      const army = march('japan', from, to)
      while (army.atWater === undefined) pass(1)
      setUp(army)
      const began = state.time
      while (state.marches.includes(army) && state.time - began < 30 * SECONDS_PER_DAY) pass(1)
      return (state.time - began) / SECONDS_PER_DAY
    }
    expect(waited(() => undefined)).toBe(5)
    expect(at(to).ashore?.byRoad).toBe(from)
    expect(waited(() => { at(to).ashore = { side: 'japan', troops: [{ unitId: JAPANESE, men: 100 }], since: state.time, suppliesTons: 10 } })).toBe(1)
    expect(waited(() => expect(setLandOrders(state, 'japan', to, false)).toBeUndefined())).toBe(30)
  })
})

describe('a beaten garrison', () => {
  /** Beaten at A by many ashore, with its neighbours the enemy's but those named. */
  function beaten(side: Side, open: readonly string[], byRoad?: string, supplied = false): void {
    hold(A, side, 1000)
    for (const road of roadsFrom(data, A)) hold(road.to, open.includes(road.to) ? side : other(side), 1000)
    ashore(at(A), 10_000, byRoad)
    state.time += 20 * SECONDS_PER_DAY
    // The place it can fall back on is not cut off; and ships can't get through to the rest.
    if (!supplied) for (const id of [A, ...roadsFrom(data, A).map(road => road.to)]) shipStopped(state, id, side, 'turnedBack')
    for (const id of open) shipCalled(state, at(id), side)
    dayOfLand(state, world)
    dayOfSurrender(state, world)
  }

  it('falls back by an open road, some left behind, and breaks the bridges of every road out but the enemy\'s own', () => {
    for (const side of ['allies', 'japan'] as const) {
      state = structuredClone(war)
      const enemys = roadsFrom(data, A).map(road => road.to).find(id => id !== B)
      beaten(side, [B], enemys)
      expect(at(A).side).toBe(other(side))
      expect(at(A).ashore).toBeUndefined()
      const [army] = state.marches
      expect(army).toMatchObject({ side, from: A, to: B, beaten: true })
      const left = 1000 - menOf(army!.troops)
      expect(left).toBeGreaterThan(150)
      expect(left).toBeLessThan(400)
      // Prisoners are the men left behind, by what each army let be taken, and none are counted twice.
      expect(state.prisoners[side]).toBeGreaterThan(0)
      expect(state.prisoners[side]).toBeLessThanOrEqual(side === 'allies' ? 200 : 5)
      for (const road of roadsFrom(data, A)) expect(state.roads[road.id] !== undefined, road.id).toBe(road.to !== enemys)
    }
  })

  it('gives up with no road open and no ship, if its army does, and holds out inland if not', () => {
    beaten('allies', [])
    expect(at(A)).toMatchObject({ side: 'japan' })
    expect(at(A).ashore).toBeUndefined()
    expect(state.messages.some(message => message.kind === 'garrisonSurrendered' && message.baseId === A)).toBe(true)
    state = structuredClone(war)
    beaten('japan', [])
    expect(at(A)).toMatchObject({ side: 'allies', ashore: { side: 'japan', fellBack: true } })
    expect(state.messages.some(message => message.kind === 'garrisonSurrendered')).toBe(false)
  })

  it('holds out inland, and does not give up, where it has supplies and ships could have come but none was sent', () => {
    beaten('allies', [], undefined, true)
    expect(at(A)).toMatchObject({ side: 'japan', ashore: { side: 'allies', fellBack: true } })
    expect(state.messages.some(message => message.kind === 'garrisonSurrendered')).toBe(false)
  })

  it('has no way back over water without a causeway', () => {
    const route = roadWith(each => each.crossing !== undefined && !each.crossing.causeway)
    const [to] = [route.crossing!.to]
    const from = route.between.find(id => id !== to)!
    hold(from, 'allies', 1000)
    for (const road of roadsFrom(data, from)) hold(road.to, road.to === to ? 'allies' : 'japan', 1000)
    ashore(at(from), 10_000)
    dayOfLand(state, world)
    expect(state.marches).toEqual([])
  })
})

describe('the ground against men who came by road', () => {
  it('is no cover but in prepared works', () => {
    /** The attackers' losses in a day against so many who hold. */
    const lost = (byRoad: boolean): number => {
      state = structuredClone(war)
      hold(A, 'japan', 10_000)
      hold(B, 'allies', 10_000)
      ashore(at(B), 10_000, byRoad ? A : undefined)
      dayOfLand(state, world)
      return 10_000 - menOf(at(B).ashore?.troops ?? [])
    }
    expect(lost(false) / lost(true)).toBeCloseTo(1.5, 1)
  })
})

describe('supply by road', () => {
  const fed = (setUp: () => void): number => {
    state = structuredClone(war)
    hold(A, 'japan', 1000)
    hold(B, 'allies', 1000)
    ashore(at(B), 1000, A)
    at(B).ashore!.suppliesTons = 0
    setUp()
    dayOfMarches(state, world)
    return at(B).ashore!.suppliesTons
  }

  it('comes from the base behind, while it is their side\'s and no enemy is between', () => {
    expect(fed(() => undefined)).toBeGreaterThan(4)
    expect(fed(() => { at(A).side = 'allies' })).toBe(0)
    expect(fed(() => state.marches.push({ id: 1, side: 'allies', road: roadAB.id, from: B, to: A, troops: [{ unitId: ALLIED, men: 100 }], suppliesTons: 1, doneNmi: 5, began: state.time }))).toBe(0)
  })
})

describe('giving up', () => {
  /** A garrison whose water lies outside, the enemy ashore, cut off, and what is taken away from that. */
  function besieged(over: { ashore?: number; days?: number; ship?: boolean; side?: Side; hungry?: boolean; id?: string } = {}): BaseState {
    state = structuredClone(war)
    const id = over.id ?? Object.keys(data.bases).find(each => data.bases[each]!.water === 'outside')!
    const base = hold(id, over.side ?? 'allies', 10_000)
    for (const road of roadsFrom(data, id)) at(road.to).side = other(base.side)
    ashore(base, over.ashore ?? 6000)
    state.time += 20 * SECONDS_PER_DAY
    for (let day = 0; day < (over.days ?? 7); day++) {
      state.time += SECONDS_PER_DAY
      if (over.ship) shipCalled(state, base, base.side)
      if (over.hungry) base.suppliesTons = 0
      dayOfSurrender(state, world)
    }
    return base
  }

  it('for thirst: the water cut after five days, and given up two days after', () => {
    expect(besieged({ days: 5 }).waterCut).toBeUndefined()
    const cut = besieged({ days: 6 })
    expect(cut.waterCut).toBeDefined()
    expect(cut.side).toBe('allies')
    expect(besieged({ days: 8 }).side).toBe('japan')
    expect(state.prisoners.allies).toBe(10_000)
  })

  it('not with a ship in the week, not against a few, and never by an army that does not surrender', () => {
    expect(besieged({ days: 40, ship: true }).side).toBe('allies')
    expect(besieged({ days: 40, ashore: 2000 }).side).toBe('allies')
    const japans = besieged({ days: 60, side: 'japan', hungry: true })
    expect(japans.side).toBe('japan')
    expect(menOf(japans.garrison)).toBeLessThan(10_000)
    expect(state.prisoners.japan).toBe(0)
  })

  it('counts the days of thirst afresh when the enemy ashore falls under a quarter', () => {
    const base = besieged({ days: 5 })
    base.ashore!.troops[0]!.men = 1000
    state.time += SECONDS_PER_DAY
    dayOfSurrender(state, world)
    expect(base.waterFrom).toBeUndefined()
  })

  it('for hunger: after thirty days with no supplies, where the water is its own', () => {
    const id = Object.keys(data.bases).find(each => data.bases[each]!.water !== 'outside' && data.bases[each]!.ground.kind === 'broken' && at(each).side === 'allies')!
    expect(besieged({ id, days: 30, hungry: true }).side).toBe('allies')
    expect(besieged({ id, days: 32, hungry: true }).side).toBe('japan')
    expect(besieged({ id, days: 60 }).side).toBe('allies')
  })

  it('by a beaten army on the road only when it is cut off, the enemy holds what it left, and no garrison is there to fall back on', () => {
    const run = (setUp: () => void): boolean => {
      state = structuredClone(war)
      for (const id of new Set([A, B, ...roadsFrom(data, B).map(road => road.to)])) hold(id, 'japan', 10_000)
      hold(B, 'allies', 500)
      state.marches.push({ id: state.nextId++, side: 'allies', road: roadAB.id, from: A, to: B, troops: [{ unitId: ALLIED, men: 1000 }], suppliesTons: 100, doneNmi: 5, began: state.time, beaten: true })
      state.time += 20 * SECONDS_PER_DAY
      shipStopped(state, B, 'allies', 'turnedBack')
      setUp()
      dayOfSurrender(state, world)
      return state.marches.length === 0
    }
    expect(run(() => undefined)).toBe(true)
    expect(run(() => shipCalled(state, at(B), 'allies'))).toBe(false)
    expect(run(() => { delete at(B).shipStopped })).toBe(false)
    expect(run(() => { at(A).side = 'allies' })).toBe(false)
    expect(run(() => { at(B).garrison[0]!.men = 9000 })).toBe(false)
  })
})

describe('the view', () => {
  it('says which cause a garrison is cut off for, and nothing of a base with supplies that no ship was sent to', () => {
    const base = hold(A, 'allies', 1000)
    for (const road of roadsFrom(data, A)) at(road.to).side = 'japan'
    state.time += 20 * SECONDS_PER_DAY
    expect(siegeView(state, world, 'allies', base)).toEqual({})
    base.suppliesTons = 3.5 * menTons(data, base.garrison, 'short')
    expect(siegeView(state, world, 'allies', base)?.cutOff).toMatchObject({ why: 'stores', days: 20 })
    shipStopped(state, A, 'allies', 'sunk')
    expect(siegeView(state, world, 'allies', base)?.cutOff).toMatchObject({ why: 'ships', days: 20 })
  })

  it('has the side\'s own armies, and an enemy\'s only within sight of its bases or armies', () => {
    hold(A, 'japan', 5000)
    hold(B, 'allies', 1000)
    const army = march('japan', A, B)
    army.doneNmi = plainRoad.nmi / 2
    expect(marchViews(state, world, 'japan')).toMatchObject([{ own: true, men: 5000 }])
    const near = plainRoad.nmi / 2 < 10
    expect(marchViews(state, world, 'allies')).toHaveLength(near ? 1 : 0)
    army.doneNmi = plainRoad.nmi - 5
    const [seen] = marchViews(state, world, 'allies')
    expect(seen).toMatchObject({ own: false, to: B })
    expect(seen).not.toHaveProperty('men')
  })
})
