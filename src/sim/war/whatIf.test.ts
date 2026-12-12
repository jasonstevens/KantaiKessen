import { describe, expect, it } from 'vitest'
import { scenarioStart, sideOf, timeOfDate } from '../data/check.ts'
import { loadWorld } from '../world/testWorld.ts'
import { createWar } from './scenario.ts'

const world = loadWorld()
const { data } = world
const scenarios = Object.keys(data.scenarios)
const whatIfs = Object.keys(data.whatIfs)
const shipsOf = (whatIf: string): string[] => Object.keys(data.ships).filter(id => data.ships[id]!.whatIf === whatIf)

describe.each(scenarios)('a war opened from %s', scenarioId => {
  const start = scenarioStart(data.scenarios[scenarioId]!)

  it('has no ship of a what-if that was not chosen', () => {
    const state = createWar(world, scenarioId, 1)
    expect(state.whatIfs).toBeUndefined()
    expect(state.ships.filter(ship => data.ships[ship.id]?.whatIf !== undefined).map(ship => ship.id)).toEqual([])
  })

  it.each(whatIfs)('with %s chosen has its ships, and only its', whatIf => {
    const state = createWar(world, scenarioId, 1, [whatIf])
    expect(state.whatIfs).toEqual([whatIf])
    const brought = state.ships.filter(ship => data.ships[ship.id]?.whatIf !== undefined)
    expect(brought.map(ship => ship.id).sort()).toEqual(shipsOf(whatIf).sort())
    for (const ship of brought) {
      const record = data.ships[ship.id]!
      expect(ship.side).toBe(sideOf(record.navy))
      const joins = record.joins!
      if (timeOfDate(joins.date) > start) {
        // Due after the opening: on her way, with her day and base.
        expect(ship.elsewhere).toEqual({ where: 'not yet in the theatre', arrives: { time: timeOfDate(joins.date), base: joins.base } })
        expect(ship.base).toBeUndefined()
      } else {
        // Due before it: in port at a base her side holds, hers where it does.
        expect(ship.elsewhere).toBeUndefined()
        const base = state.bases.find(each => each.id === ship.base)
        expect(base?.side).toBe(ship.side)
        if (state.bases.find(each => each.id === joins.base)?.side === ship.side) expect(ship.base).toBe(joins.base)
      }
    }
  })

  it.each(whatIfs.filter(whatIf => data.whatIfs[whatIf]!.sooner))('with %s chosen brings its ships sooner, and without it they come on their own day', whatIf => {
    const chosen = createWar(world, scenarioId, 1, [whatIf])
    const not = createWar(world, scenarioId, 1)
    for (const line of data.whatIfs[whatIf]!.sooner!) {
      const ship = chosen.ships.find(each => each.id === line.ship)!
      if (timeOfDate(line.joins.date) > start) expect(ship.elsewhere?.arrives).toEqual({ time: timeOfDate(line.joins.date), base: line.joins.base })
      else expect(chosen.bases.find(each => each.id === ship.base)?.side).toBe(ship.side)
      const own = data.ships[line.ship]!.joins!
      if (timeOfDate(own.date) > start) expect(not.ships.find(each => each.id === line.ship)?.elsewhere?.arrives).toEqual({ time: timeOfDate(own.date), base: own.base })
    }
  })
})
