import { describe, expect, it } from 'vitest'
import { sideOf, timeOfDate } from '../data/check.ts'
import { classOf } from '../logistics/fuel.ts'
import { classInHistory, syncRebuilds } from '../logistics/rebuild.ts'
import { tick } from '../step.ts'
import { loadWorld } from '../world/testWorld.ts'
import { createWar } from './scenario.ts'
import { LOST, RESULTS, WAR_ENDS, beaten, dayOfWar, historyAt, ledgersNow, resultOf, standing } from './score.ts'

const world = loadWorld()
const START = timeOfDate('1941-12-08')
const CAPITAL = new Set(['battlecruiser', 'battleship', 'fleetCarrier', 'lightCarrier'])

describe('history, for the score', () => {
  it('has each side holding on the first day what the war opens with, and nothing yet lost', () => {
    const state = createWar(world, '1941-12-08', 1)
    const then = historyAt(world.data, START, START)
    const now = ledgersNow(state, world).ledgers
    for (const side of ['allies', 'japan'] as const) {
      expect(then[side].bases).toBe(now[side].bases)
      expect(then[side].basePoints).toBe(now[side].basePoints)
      expect(then[side].lost.points).toBe(0)
    }
  })

  it('has Japan holding more a year on, and both sides\' losses by type', () => {
    const first = historyAt(world.data, START, START)
    const later = historyAt(world.data, START, timeOfDate('1942-12-08'))
    expect(later.japan.bases).toBeGreaterThan(first.japan.bases)
    expect(later.japan.bases + later.allies.bases).toBe(first.japan.bases + first.allies.bases)
    expect(later.japan.lost.byType.fleetCarrier).toBe(4)
    expect(later.allies.lost.byType.fleetCarrier).toBe(4)
    expect(later.allies.lost.points).toBeGreaterThan(0)
  })

  it('counts only the losses since the war opened', () => {
    const whole = historyAt(world.data, START, timeOfDate('1942-12-08'))
    const fromMidway = historyAt(world.data, timeOfDate('1942-06-08'), timeOfDate('1942-12-08'))
    expect(fromMidway.japan.lost.points).toBeLessThan(whole.japan.lost.points)
    // Ryujo alone, after Midway.
    expect(fromMidway.japan.lost.byType.fleetCarrier).toBeUndefined()
  })

  it('counts no ship lost after she had left for another sea', () => {
    const gone = Object.entries(world.data.ships).filter(([, ship]) => ship.leaves !== undefined && ship.fate.date !== undefined && ship.fate.date > ship.leaves && timeOfDate(ship.leaves) > START)
    expect(gone.map(([id]) => id)).toEqual(expect.arrayContaining(['laforey', 'lightning', 'nestor', 'panther']))
    for (const [index, [id, ship]] of gone.entries()) {
      // A start of its own each time, a second apart, so that no answer is one remembered from another ship.
      const lost = timeOfDate(ship.fate.date!)
      const type = world.data.classes[classInHistory(world.data, id, lost)!]!.type
      const others = Object.entries(world.data.ships).filter(([other, each]) => other !== id && each.whatIf === undefined && each.fate.date === ship.fate.date && LOST.has(each.fate.kind) && !(each.leaves !== undefined && each.fate.date! > each.leaves) && sideOf(each.navy) === sideOf(ship.navy) && world.data.classes[classInHistory(world.data, other, lost)!]!.type === type).length
      const side = sideOf(ship.navy)
      const before = historyAt(world.data, START + 10 + index, lost - 86400)[side].lost.byType[type] ?? 0
      const after = historyAt(world.data, START + 10 + index, lost)[side].lost.byType[type] ?? 0
      expect(after - before, id).toBe(others)
    }
  })

  it('counts a converted ship as what she was when she was lost, whatever a war has made of her', () => {
    const record = world.data.ships.chitose!
    const lost = timeOfDate(record.fate.date!)
    const before = historyAt(world.data, START, lost - 86400).japan.lost.byType
    const after = historyAt(world.data, START, lost).japan.lost.byType
    // Chitose and Chiyoda, seaplane carriers made light carriers, went down on one day with Zuiho.
    expect((after.lightCarrier ?? 0) - (before.lightCarrier ?? 0)).toBe(3)
    expect(after.seaplaneCarrier).toBe(before.seaplaneCarrier)
    // A ship lost before she could be converted counts as she was, and every loss is counted as one of the classes she had.
    for (const [id, ship] of Object.entries(world.data.ships)) {
      if (!ship.fate.date || !ship.rebuilds) continue
      const type = world.data.classes[classInHistory(world.data, id, timeOfDate(ship.fate.date))!]!.type
      const last = ship.rebuilds.filter(line => timeOfDate(line.from) + line.days * 86400 <= timeOfDate(ship.fate.date!)).at(-1)
      expect(type).toBe(world.data.classes[last?.class ?? ship.class]!.type)
    }
    // A war that has not converted her, or has, leaves the record of history alone.
    const state = createWar(world, '1941-12-08', 1)
    state.rebuilt = { chitose: 'chitose-carrier', chiyoda: 'chitose-carrier' }
    syncRebuilds(state, world)
    const converted = historyAt(world.data, START + 1, timeOfDate('1943-01-01')).japan.lost
    state.rebuilt = {}
    syncRebuilds(state, world)
    expect(historyAt(world.data, START + 2, timeOfDate('1943-01-01')).japan.lost).toEqual(converted)
    expect(classInHistory(world.data, 'chitose', timeOfDate('1943-01-01'))).toBe('chitose')
  })
})

describe('a side\'s standing', () => {
  it('is level with history as the war opens, for both sides', () => {
    const state = createWar(world, '1941-12-08', 1)
    for (const side of ['allies', 'japan'] as const) {
      const war = standing(state, world, side)
      expect(war.score).toBe(0)
      expect(war.result).toBe('draw')
    }
  })

  it('gains by a base taken and by an enemy ship sunk, and the other side loses as much', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.bases.find(base => base.id === 'singapore')!.side = 'japan'
    expect(standing(state, world, 'japan').basesScore).toBeGreaterThan(0)
    expect(standing(state, world, 'allies').basesScore).toBe(-standing(state, world, 'japan').basesScore)
    const ship = state.ships.find(each => each.id === 'enterprise')!
    ship.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test', seen: true }
    expect(standing(state, world, 'japan').shipsScore).toBe(10)
    expect(standing(state, world, 'allies').shipsScore).toBe(-10)
  })

  it('counts an enemy ship the side did not see go down only once the war is over', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.find(each => each.id === 'enterprise')!.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    expect(standing(state, world, 'japan').shipsScore).toBe(0)
    expect(standing(state, world, 'allies').shipsScore).toBe(-10)
    state.ended = { time: state.time }
    expect(standing(state, world, 'japan').shipsScore).toBe(10)
  })

  it('counts every loss for the tools, seen or not, so that the two sides\' ships come to nought between them', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.find(each => each.id === 'enterprise')!.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    expect(standing(state, world, 'japan', true).shipsScore).toBe(10)
    expect(standing(state, world, 'allies', true).shipsScore).toBe(-10)
  })

  it('counts merchant ships apart, with no figure from history', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.push({ ...state.ships.find(each => each.side === 'japan')!, id: 'japanese-transport~1', sunk: { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' } })
    const war = standing(state, world, 'japan')
    expect(war.merchantsLost).toBe(1)
    expect(war.shipsScore).toBe(0)
  })

  it('reads as one of five results, the better the score the better', () => {
    const order = [200, 60, 0, -60, -200].map(resultOf)
    expect(order).toEqual([...RESULTS])
  })
})

describe('the war\'s ending', () => {
  it('comes on 15 August 1945, and the clock stops there', () => {
    const state = createWar(world, '1941-12-08', 1)
    dayOfWar(state, world)
    expect(state.ended).toBeUndefined()
    state.time = WAR_ENDS
    dayOfWar(state, world)
    expect(state.ended).toEqual({ time: WAR_ENDS })
    tick(state, world)
    expect(state.time).toBe(WAR_ENDS)
  })

  it('comes sooner for a side with no capital ship afloat or to come and half its ports lost', () => {
    const state = createWar(world, '1941-12-08', 1)
    for (const ship of state.ships) {
      if (ship.side === 'japan' && CAPITAL.has(classOf(world.data, ship.id)?.type ?? '')) ship.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    }
    // Its fleet gone, but its ports its own: not beaten.
    expect(beaten(state, world)).toBeUndefined()
    for (const base of state.bases) if (base.side === 'japan' && world.data.bases[base.id]!.port !== 'anchorage') base.side = 'allies'
    expect(beaten(state, world)).toBe('japan')
    dayOfWar(state, world)
    expect(state.ended).toEqual({ time: state.time, beaten: 'japan' })
    expect(standing(state, world, 'japan').result).toBe('decisiveDefeat')
    expect(standing(state, world, 'allies').result).toBe('decisiveVictory')
  })
})
