import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import { loadWorld } from '../world/testWorld.ts'
import { historyAt, ledgersNow } from './comparison.ts'
import { createWar } from './scenario.ts'
import { RESULTS, basePoints, lossPoints, resultOf, scoreOf } from './scoreTool.ts'

const world = loadWorld()
const START = timeOfDate('1941-12-08')

describe('a side\'s score, for the tools', () => {
  it('is out of the game\'s reach: only a script or a test may import it', () => {
    const importers = readdirSync('src', { recursive: true, encoding: 'utf8' })
      .filter(path => /\.tsx?$/.test(path) && !path.endsWith('.test.ts') && /from '[^']*scoreTool/.test(readFileSync(`src/${path}`, 'utf8')))
    expect(importers).toEqual([])
  })

  it('is level with history as the war opens, for both sides', () => {
    const state = createWar(world, '1941-12-08', 1)
    for (const side of ['allies', 'japan'] as const) {
      const war = scoreOf(state, world, side)
      expect(war.score).toBe(0)
      expect(war.result).toBe('draw')
    }
  })

  it('gains by a base taken and by an enemy ship sunk, and the other side loses as much', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.bases.find(base => base.id === 'singapore')!.side = 'japan'
    expect(scoreOf(state, world, 'japan').basesScore).toBeGreaterThan(0)
    expect(scoreOf(state, world, 'allies').basesScore).toBe(-scoreOf(state, world, 'japan').basesScore)
    const ship = state.ships.find(each => each.id === 'enterprise')!
    ship.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test', seen: true }
    expect(scoreOf(state, world, 'japan').shipsScore).toBe(10)
    expect(scoreOf(state, world, 'allies').shipsScore).toBe(-10)
  })

  it('counts an enemy ship the side did not see go down only once the war is over', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.find(each => each.id === 'enterprise')!.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    expect(scoreOf(state, world, 'japan').shipsScore).toBe(0)
    expect(scoreOf(state, world, 'allies').shipsScore).toBe(-10)
    state.ended = { time: state.time }
    expect(scoreOf(state, world, 'japan').shipsScore).toBe(10)
  })

  it('counts every loss for the tools, seen or not, so that the two sides\' ships come to nought between them', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.find(each => each.id === 'enterprise')!.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    expect(scoreOf(state, world, 'japan', true).shipsScore).toBe(10)
    expect(scoreOf(state, world, 'allies', true).shipsScore).toBe(-10)
  })

  it('counts merchant ships apart, with no figure from history', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ships.push({ ...state.ships.find(each => each.side === 'japan')!, id: 'japanese-transport~1', sunk: { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' } })
    const war = scoreOf(state, world, 'japan')
    expect(war.own.merchants).toBe(1)
    expect(war.shipsScore).toBe(0)
  })

  it('reads as one of five results, the better the score the better', () => {
    const order = [200, 60, 0, -60, -200].map(resultOf)
    expect(order).toEqual([...RESULTS])
  })

  it('counts history\'s bases and losses in points, more as the war goes on', () => {
    const first = historyAt(world.data, START, START)
    const later = historyAt(world.data, START, timeOfDate('1942-12-08'))
    const now = ledgersNow(createWar(world, '1941-12-08', 1), world)
    for (const side of ['allies', 'japan'] as const) {
      expect(basePoints(first[side])).toBe(basePoints(now[side]))
      expect(lossPoints(first[side])).toBe(0)
      expect(lossPoints(later[side])).toBeGreaterThan(0)
    }
    expect(lossPoints(historyAt(world.data, timeOfDate('1942-06-08'), timeOfDate('1942-12-08')).japan)).toBeLessThan(lossPoints(later.japan))
  })

  it('gives a side beaten outright a decisive defeat, and its enemy a decisive victory, whatever the points', () => {
    const state = createWar(world, '1941-12-08', 1)
    state.ended = { time: state.time, beaten: 'japan' }
    expect(scoreOf(state, world, 'japan').result).toBe('decisiveDefeat')
    expect(scoreOf(state, world, 'allies').result).toBe('decisiveVictory')
  })
})
