import { describe, expect, it } from 'vitest'
import { sideOf, timeOfDate } from '../data/check.ts'
import { classInHistory, syncRebuilds } from '../logistics/rebuild.ts'
import { buildView } from '../view.ts'
import { loadWorld } from '../world/testWorld.ts'
import { LOST, type Losses, basesHeld, comparison, historyAt, ledgersNow } from './comparison.ts'
import { createWar } from './scenario.ts'

const world = loadWorld()
const START = timeOfDate('1941-12-08')

describe('history on a date', () => {
  it('has each side holding on the first day what the war opens with, and nothing yet lost', () => {
    const state = createWar(world, '1941-12-08', 1)
    const then = historyAt(world.data, START, START)
    const now = ledgersNow(state, world)
    for (const side of ['allies', 'japan'] as const) {
      expect(then[side].bases).toEqual(now[side].bases)
      expect(then[side].lost).toEqual({})
    }
  })

  it('has Japan holding more a year on, and both sides\' losses by type', () => {
    const first = historyAt(world.data, START, START)
    const later = historyAt(world.data, START, timeOfDate('1942-12-08'))
    expect(basesHeld(later.japan)).toBeGreaterThan(basesHeld(first.japan))
    expect(basesHeld(later.japan) + basesHeld(later.allies)).toBe(basesHeld(first.japan) + basesHeld(first.allies))
    expect(later.japan.lost.fleetCarrier).toBe(4)
    expect(later.allies.lost.fleetCarrier).toBe(4)
  })

  it('counts only the losses since the war opened', () => {
    const whole = historyAt(world.data, START, timeOfDate('1942-12-08'))
    const fromMidway = historyAt(world.data, timeOfDate('1942-06-08'), timeOfDate('1942-12-08'))
    const ships = (lost: Losses): number => Object.values(lost).reduce((sum, each) => sum + each, 0)
    expect(ships(fromMidway.japan.lost)).toBeLessThan(ships(whole.japan.lost))
    // Ryujo alone, after Midway.
    expect(fromMidway.japan.lost.fleetCarrier).toBeUndefined()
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
      const before = historyAt(world.data, START + 10 + index, lost - 86400)[side].lost[type] ?? 0
      const after = historyAt(world.data, START + 10 + index, lost)[side].lost[type] ?? 0
      expect(after - before, id).toBe(others)
    }
  })

  it('counts a converted ship as what she was when she was lost, whatever a war has made of her', () => {
    const record = world.data.ships.chitose!
    const lost = timeOfDate(record.fate.date!)
    const before = historyAt(world.data, START, lost - 86400).japan.lost
    const after = historyAt(world.data, START, lost).japan.lost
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

describe('men taken prisoner in history', () => {
  it('are counted from the day of each surrender on record, and only since the war opened', () => {
    const on = (date: string, side: 'allies' | 'japan', from = START): number | undefined => historyAt(world.data, from, timeOfDate(date))[side].prisoners
    const men = (id: string): number => world.data.prisoners[id]!.men
    expect(on('1941-12-09', 'allies')).toBeUndefined()
    expect(on('1942-02-15', 'allies')! - on('1942-02-14', 'allies')!).toBe(men('singapore-1942'))
    // Every entry is counted once by the war's last day, on its own side.
    for (const side of ['allies', 'japan'] as const) {
      const all = Object.values(world.data.prisoners).filter(each => each.side === side).reduce((sum, each) => sum + each.men, 0)
      expect(on('1945-08-15', side)).toBe(all)
    }
    // A war that opens after Midway has none of those taken before it.
    expect(on('1942-12-08', 'allies', timeOfDate('1942-06-08'))).toBeUndefined()
  })
})

describe('a side\'s war beside history', () => {
  it('counts an enemy ship the side did not see go down only once the war is over', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.find(each => each.id === 'enterprise')!.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    expect(comparison(state, world, 'japan').enemy.lost).toEqual({})
    expect(comparison(state, world, 'allies').own.lost).toEqual({ fleetCarrier: 1 })
    state.ended = { time: state.time }
    expect(comparison(state, world, 'japan').enemy.lost).toEqual({ fleetCarrier: 1 })
  })

  it('counts merchant ships and prisoners by side, with no figure from history for merchant ships', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.push({ ...state.ships.find(each => each.side === 'japan')!, id: 'japanese-transport~1', sunk: { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' } })
    state.prisoners = { allies: 500, japan: 3 }
    const war = comparison(state, world, 'japan')
    expect(war.own).toMatchObject({ merchants: 1, prisoners: 3, lost: {} })
    expect(war.enemy).toMatchObject({ merchants: 0, prisoners: 500 })
    expect(war.ownInHistory.merchants).toBeUndefined()
  })

  it('reaches the player with no points and no result', () => {
    const { war } = buildView(createWar(world, '1941-12-08', 1), world, 'japan')
    expect(Object.keys(war).sort()).toEqual(['enemy', 'enemyInHistory', 'own', 'ownInHistory'])
    for (const ledger of [war.own, war.enemy, war.ownInHistory, war.enemyInHistory]) for (const key of Object.keys(ledger)) expect(['bases', 'lost', 'merchants', 'prisoners']).toContain(key)
  })
})
