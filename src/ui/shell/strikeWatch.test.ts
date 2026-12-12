import { describe, expect, it } from 'vitest'
import type { FlightView, RaidView, SideView } from '../../sim/view.ts'
import { type Position, destination } from '../../sim/world/geometry.ts'
import { CLOSE_RATE, WATCH_RATE, atStage, stageOf, watchedStrike } from './strikeWatch.ts'

const FORCE: Position = { lat: 30, lon: -178 }

const flight = (overrides: Partial<FlightView>): FlightView => ({
  id: 7,
  mission: 'strike',
  phase: 'outbound',
  home: { shipId: 'enterprise' },
  homeName: 'Enterprise',
  aircraft: 33,
  parts: [],
  position: destination(FORCE, 90, 120),
  heading: 270,
  knots: 150,
  aloft: true,
  waypoints: [],
  target: { contactId: 1, position: FORCE },
  staff: false,
  ...overrides,
})

const sideView = (flights: FlightView[], raids: RaidView[] = []): SideView => ({ time: 1000, flights, raids, taskForces: [] }) as unknown as SideView

describe('watching a strike', () => {
  it('follows it out, comes in close as it nears its target, and is done once its attack is over', () => {
    const watched = { kind: 'flight' as const, id: 7 }
    expect(stageOf(watchedStrike(sideView([flight({})]), watched)!)).toBe('out')
    expect(stageOf(watchedStrike(sideView([flight({ position: destination(FORCE, 90, 20) })]), watched)!)).toBe('close')
    expect(stageOf(watchedStrike(sideView([flight({ phase: 'attacking', attack: { began: 900, approach: 90, sections: [] } })]), watched)!)).toBe('close')
    expect(stageOf(watchedStrike(sideView([flight({ phase: 'returning', attack: { began: 900, ended: 990, approach: 90, sections: [] } })]), watched)!)).toBe('done')
  })

  it('ends when the strike is no longer in the view', () => {
    expect(watchedStrike(sideView([]), { kind: 'flight', id: 7 })).toBeUndefined()
    expect(watchedStrike(sideView([flight({})]), { kind: 'raid', id: 7 })).toBeUndefined()
  })

  it('only ever slows the clock while the strike goes in, and puts it back no faster than a minute a second', () => {
    for (const compression of [1, 10, 60, 600, 3600, 28800]) {
      expect(atStage('out', compression, compression).compression).toBe(Math.min(compression, WATCH_RATE))
      expect(atStage('close', compression, compression).compression).toBe(Math.min(compression, CLOSE_RATE))
      expect(atStage('done', compression, CLOSE_RATE).compression).toBe(Math.min(compression, WATCH_RATE))
    }
  })
})
