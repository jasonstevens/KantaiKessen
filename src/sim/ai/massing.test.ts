import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import type { ShipType } from '../data/schema.ts'
import { holdStrike } from '../air/planStrike.ts'
import { classOf } from '../logistics/fuel.ts'
import { raidTarget } from '../intel/staffLooks.ts'
import type { SimState } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { findRoute } from '../world/pathfinding.ts'
import { loadWorld } from '../world/testWorld.ts'
import { anotherWay, carrierGroups, carrierPracticeFor, fitForPassage, fitForward, flyingFrom, groupsWanted, screenFor, standClear } from './massing.ts'
import type { Weighing } from './risk.ts'
import { dayOfTheatre, raidHarbour, standOff, strike } from './theatre.ts'

const world = loadWorld()
const at = (baseId: string): Position => world.data.bases[baseId]!.position
const typeOf = (id: string): ShipType => classOf(world.data, id)!.type
const DECKS: readonly ShipType[] = ['fleetCarrier', 'lightCarrier']

/** The war on a day, with a side's carriers and so many of its destroyers and cruisers lying fuelled in one port. */
function massed(side: Side, day: string, base: string, carriers: number, destroyers: number): SimState {
  const state = createWar(world, '1942-06-08', 3)
  state.time = timeOfDate(day)
  state.taskForces = []
  const navy = side === 'japan' ? 'japan' : 'unitedStates'
  const left: Partial<Record<ShipType, number>> = { fleetCarrier: carriers, destroyer: destroyers, heavyCruiser: 8, lightCruiser: 4 }
  for (const ship of state.ships) {
    delete ship.taskForceId
    ship.laidUp = { until: state.time + 1e9, why: 'Under repair' }
    if (ship.side !== side || ship.sunk || world.data.ships[ship.id]?.navy !== navy) continue
    const type = DECKS.includes(typeOf(ship.id)) ? 'fleetCarrier' : typeOf(ship.id)
    if ((left[type] ?? 0) <= 0) continue
    left[type] = (left[type] as number) - 1
    delete ship.laidUp
    delete ship.elsewhere
    delete ship.damage
    ship.base = base
    ship.fuelTons = classOf(world.data, ship.id)!.fuel.tons
    if (type === 'fleetCarrier' && !flyingFrom(state, side).has(ship.id)) state.squadrons.push({ ...state.squadrons[0]!, id: state.nextId++, side, strength: 18, home: { shipId: ship.id } })
  }
  return state
}
const groupsOf = (state: SimState, side: Side, base: string) => carrierGroups(state, world, side, state.bases.find(each => each.id === base)!, flyingFrom(state, side), 500)
const count = (ships: readonly { id: string }[], type: ShipType): number => ships.filter(ship => typeOf(ship.id) === type).length

describe('massing carriers', () => {
  it('follows each navy\'s practice of the day', () => {
    for (const navy of ['japan', 'unitedStates'] as const) {
      const entries = Object.values(world.data.carrierPractice).filter(each => each.navy === navy)
      for (const entry of entries) expect(carrierPracticeFor(world, navy, timeOfDate(entry.from))).toBe(entry)
    }
    // More of them together as the war goes on, for the Americans.
    const together = ['1942-06-08', '1943-12-01', '1944-07-01'].map(day => carrierPracticeFor(world, 'unitedStates', timeOfDate(day)).together)
    expect(together).toEqual([...together].sort((a, b) => a - b))
    expect(together[0]).toBeLessThan(together[2]!)
  })

  it('makes groups no larger than the practice, each with a screen, and no ship in two', () => {
    for (const [side, base, day] of [['japan', 'truk', '1944-06-15'], ['allies', 'pearl-harbor', '1944-07-15'], ['allies', 'pearl-harbor', '1942-08-01']] as const) {
      const state = massed(side, day, base, 7, 40)
      const practice = carrierPracticeFor(world, side === 'japan' ? 'japan' : 'unitedStates', state.time)
      const lying = state.ships.filter(ship => ship.base === base && !ship.laidUp && ship.side === side && DECKS.includes(typeOf(ship.id))).length
      const groups = groupsOf(state, side, base)
      const carriers = groups.map(group => group.carriers.length)
      expect(carriers.reduce((sum, each) => sum + each, 0)).toBe(Math.min(lying, practice.together))
      expect(Math.max(...carriers)).toBeLessThanOrEqual(practice.group)
      expect(Math.max(...carriers) - Math.min(...carriers)).toBeLessThanOrEqual(1)
      for (const group of groups) expect(count(group.ships, 'destroyer')).toBeGreaterThanOrEqual(screenFor(practice, group.carriers.length))
      const ids = groups.flatMap(group => group.ships.map(ship => ship.id))
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('shares out destroyers that are too few, and sends no carrier with none', () => {
    const state = massed('japan', '1944-06-15', 'truk', 6, 5)
    expect(groupsOf(state, 'japan', 'truk').map(group => count(group.ships, 'destroyer'))).toEqual([3, 2])
    expect(groupsOf(massed('japan', '1944-06-15', 'truk', 3, 0), 'japan', 'truk')).toEqual([])
  })

  it('gives a force round one carrier the screen of one, and whole screens to the first groups that go against the enemy', () => {
    const state = massed('allies', '1942-08-01', 'pearl-harbor', 1, 20)
    expect(groupsOf(state, 'allies', 'pearl-harbor').map(group => count(group.ships, 'destroyer'))).toEqual([6])
    const thin = massed('japan', '1944-06-15', 'truk', 6, 11)
    const truk = thin.bases.find(each => each.id === 'truk')!
    const groups = carrierGroups(thin, world, 'japan', truk, flyingFrom(thin, 'japan'), 500, { whole: true })
    expect(groups.map(group => count(group.ships, 'destroyer'))).toEqual([9, 2])
    expect(groups.map(group => fitForward(thin, world, [group]))).toEqual([true, false])
  })

  it('sends one group where it is far the stronger, and all where it is not', () => {
    const weighing = (go: boolean, odds?: number): Weighing => ({ ours: 1, theirs: 1, aircraft: 0, daylightHours: 0, go, why: '', ...(odds !== undefined && { odds }) })
    expect([groupsWanted(weighing(true), [1, 2, 3]), groupsWanted(weighing(true, 4), [1, 2, 3])]).toEqual([1, 1])
    expect([groupsWanted(weighing(true, 1.2), [1, 2, 3]), groupsWanted(weighing(false), [1, 2, 3])]).toEqual([3, 3])
    expect(groupsWanted(weighing(true), [])).toBe(0)
  })

  it('lets a whole group make a passage with half its screen, and a lone carrier only with all of hers', () => {
    const fit = (carriers: number, destroyers: number): boolean => {
      const state = massed('allies', '1944-07-15', 'pearl-harbor', carriers, destroyers)
      return fitForPassage(state, world, groupsOf(state, 'allies', 'pearl-harbor'))
    }
    expect([fit(4, 8), fit(4, 3)]).toEqual([true, false])
    expect([fit(1, 4), fit(1, 2)]).toEqual([true, false])
  })

  it('goes by different ways between two ports, none much longer than the usual', () => {
    const state = createWar(world, '1942-06-08', 3)
    const ways = Array.from({ length: 8 }, () => anotherWay(state, world, 'allies', at('pearl-harbor'), at('noumea'))).filter(way => way !== undefined)
    expect(ways.length).toBeGreaterThan(3)
    expect(new Set(ways.map(way => JSON.stringify(way))).size).toBe(ways.length)
    for (const way of ways) {
      expect(way.at(-1)).toEqual(at('noumea'))
      const nmi = [at('pearl-harbor'), ...way].reduce((sum, point, index, all) => (index === 0 ? 0 : sum + distanceNmi(all[index - 1]!, point)), 0)
      expect(nmi).toBeLessThan(distanceNmi(at('pearl-harbor'), at('noumea')) * 1.3)
    }
  })

  it('sends no carrier far forward alone, nor one short of her screen', () => {
    for (const [side, base, day] of [['japan', 'truk', '1944-06-15'], ['allies', 'pearl-harbor', '1944-07-15']] as const) {
      const goes = (carriers: number, destroyers: number, nmi: number): boolean => {
        const state = massed(side, day, base, carriers, destroyers)
        return fitForward(state, world, groupsOf(state, side, base).map(group => ({ ...group, nmi })))
      }
      expect([goes(1, 20, 600), goes(1, 20, 1800), goes(4, 40, 1800), goes(1, 2, 600)]).toEqual([true, false, true, false])
    }
  })

  it('stands off in the sea, though its port lies across land', () => {
    for (const [base, home] of [['biak', 'port-moresby'], ['hollandia', 'port-moresby'], ['biak', 'cairns'], ['port-moresby', 'rabaul'], ['aparri', 'singapore']] as const) {
      const straight = destination(at(base), bearingDegrees(at(base), at(home)), 170)
      const stand = standOff(world, base, home, 170)
      expect(isLand(world.mask, stand.lat, stand.lon), base).toBe(false)
      expect(distanceNmi(stand, at(base))).toBeCloseTo(170, 0)
      expect(findRoute(world.mask, at(home), stand), base).toBeDefined()
      // It is the straight one where that is sea.
      if (!isLand(world.mask, straight.lat, straight.lon)) expect(stand).toEqual(straight)
    }
  })

  it('stands aside from water where a submarine has torpedoed one of the side\'s heavy ships, and nowhere if it is all like that', () => {
    for (const [side, base, home] of [['allies', 'midway', 'pearl-harbor'], ['japan', 'wake', 'kwajalein']] as const) {
      const state = createWar(world, '1942-06-08', 3)
      const usual = standOff(world, base, home, 170)
      expect(standClear(state, world, side, base, home, 170)).toEqual(usual)
      state.estimates[side].torpedoed.push({ at: usual, time: state.time })
      const aside = standClear(state, world, side, base, home, 170)!
      expect(distanceNmi(aside, usual)).toBeGreaterThan(100)
      expect(distanceNmi(aside, at(base))).toBeCloseTo(170, 0)
      for (let next: Position | undefined = aside; next; next = standClear(state, world, side, base, home, 170)) state.estimates[side].torpedoed.push({ at: next, time: state.time })
      expect(standClear(state, world, side, base, home, 170)).toBeUndefined()
    }
  })

  it('goes for the fleet believed in a harbour, with a group or more, after a look into it if one can be had', () => {
    for (const [side, base, harbour, day] of [['japan', 'truk', 'noumea', '1944-06-15'], ['allies', 'espiritu-santo', 'truk', '1944-02-10']] as const) {
      const raids = (carriers: number, battleships: number, looking: boolean) => {
        const state = massed(side, day, base, carriers, 40)
        Object.assign(state.bases.find(each => each.id === base)!, { side, oilTons: 200_000, shipping: { 'american-tanker': 4 } })
        state.squadrons = state.squadrons.filter(each => 'shipId' in each.home)
        Object.assign(state.estimates[side], { fields: {}, groups: [{ at: at(harbour), baseId: harbour, types: { battleship: battleships }, asOf: state.time, from: 'lastSeen' }] })
        if (looking) state.looks.push({ flightId: -1, side, baseId: harbour })
        const comes = raidHarbour(state, world, side)
        return { comes, sent: state.taskForces.filter(each => each.mission?.kind === 'raid' && each.mission.base === harbour).length > 0, plan: state.plans.find(each => each.base === harbour)?.standing }
      }
      expect(raids(6, 2, false)).toEqual({ comes: true, sent: true, plan: 'ordered' })
      expect(raids(6, 2, true)).toEqual({ comes: true, sent: false, plan: 'held' })
      expect(raids(1, 2, false)).toEqual({ comes: false, sent: false, plan: undefined })
      expect(raids(6, 0, false)).toEqual({ comes: false, sent: false, plan: undefined })
    }
  })

  it('goes for a harbour from the port that can send the most fast carriers, not the nearest with some', () => {
    const state = massed('allies', '1944-06-15', 'noumea', 8, 60)
    for (const id of ['noumea', 'espiritu-santo']) Object.assign(state.bases.find(each => each.id === id)!, { side: 'allies', oilTons: 200_000, shipping: { 'american-tanker': 4 } })
    let carriers = 2
    let destroyers = 16
    for (const ship of state.ships) if (ship.base === 'noumea' && ship.side === 'allies' && !ship.sunk && !ship.laidUp) if ((DECKS.includes(typeOf(ship.id)) && carriers-- > 0) || (typeOf(ship.id) === 'destroyer' && destroyers-- > 0)) ship.base = 'espiritu-santo'
    state.squadrons = state.squadrons.filter(each => 'shipId' in each.home)
    Object.assign(state.estimates.allies, { fields: {}, groups: [{ at: at('truk'), baseId: 'truk', types: { battleship: 2 }, asOf: state.time, from: 'lastSeen' }] })
    raidHarbour(state, world, 'allies')
    const sent = state.taskForces.filter(each => each.mission?.kind === 'raid')
    expect(sent.length).toBeGreaterThan(0)
    for (const force of sent) expect(force.mission).toMatchObject({ base: 'truk', home: 'noumea' })
  })

  it('is weighed a fortnight after the war opens or the last raid, not before', () => {
    const sent = (days: number): boolean => {
      const state = massed('allies', '1944-02-10', 'espiritu-santo', 6, 40)
      Object.assign(state.bases.find(each => each.id === 'espiritu-santo')!, { side: 'allies', oilTons: 200_000, shipping: { 'american-tanker': 4 } })
      state.squadrons = state.squadrons.filter(each => 'shipId' in each.home)
      Object.assign(state.estimates.allies, { fields: {}, groups: [{ at: at('truk'), baseId: 'truk', types: { battleship: 2 }, asOf: state.time, from: 'lastSeen' }] })
      expect(state.lastRaid).toEqual({ allies: state.startTime, japan: state.startTime })
      state.lastRaid.allies = state.time - days * 86400
      dayOfTheatre(state, world)
      return state.taskForces.some(each => each.mission?.kind === 'raid' && each.mission.base === 'truk')
    }
    expect([sent(13), sent(14)]).toEqual([false, true])
  })

  it('sends the bombers its carriers hold armed for ships as it would those standing by, and one of them to look first', () => {
    const raid = (holding: boolean) => {
      const state = createWar(world, '1942-06-08', 3)
      const force = state.taskForces.find(each => each.side === 'allies' && each.shipIds.some(id => typeOf(id) === 'fleetCarrier'))!
      const carrier = force.shipIds.find(id => typeOf(id) === 'fleetCarrier')!
      force.shipIds = [carrier]
      force.position = destination(at('truk'), 180, 150)
      const bombers = state.squadrons.filter(each => 'shipId' in each.home && each.home.shipId === carrier && ['diveBomber', 'torpedoBomber'].includes(world.data.aircraft[each.aircraft]!.role))
      if (holding) expect(typeof holdStrike(state, world, 'allies', bombers.map(each => ({ squadronId: each.id, count: each.strength })), 'ships', true)).toBe('object')
      Object.assign(state.estimates.allies, { fields: {}, groups: [{ at: at('truk'), baseId: 'truk', types: { battleship: 2 }, asOf: state.time, from: 'lastSeen' }] })
      const what = raidTarget(state, world, force, { kind: 'raid', base: 'truk', home: 'pearl-harbor' }, state.bases.find(each => each.id === 'truk')!, 1)
      strike(state, world, force, 'truk', 150, 'ships')
      const sent = state.flights.filter(each => each.mission === 'baseAttack' && 'shipId' in each.home && each.home.shipId === carrier).flatMap(each => each.parts)
      return { what, sent: sent.filter(part => bombers.some(each => each.id === part.squadronId)).reduce((sum, part) => sum + part.count, 0) }
    }
    expect(raid(true)).toEqual(raid(false))
    expect(raid(true).what).toBe('wait')
    expect(raid(true).sent).toBeGreaterThan(20)
  })
})
