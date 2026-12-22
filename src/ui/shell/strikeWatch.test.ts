import { describe, expect, it } from 'vitest'
import type { AttackView } from '../../sim/air/strikeView.ts'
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

const MIDWAY: Position = { lat: 28.2, lon: -177.37 }
const sideView = (flights: FlightView[], raids: RaidView[] = []): SideView => ({ side: 'allies', time: 1000, flights, raids, taskForces: [], bases: [{ id: 'midway', name: 'Midway', side: 'allies', position: MIDWAY }, { id: 'wake', name: 'Wake', side: 'japan', position: { lat: 19.3, lon: 166.6 } }] }) as unknown as SideView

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

describe('watching a raid on a base', () => {
  const field = (sections: AttackView['sections'], ended?: number): AttackView => ({ began: 900, approach: 320, base: { id: 'midway', position: MIDWAY, what: 'airfield' }, sections, ...(ended !== undefined && { ended }) })

  it('comes in close and slows the clock as a raid nears one of the side\'s own bases', () => {
    const watched = { kind: 'raid' as const, id: 3 }
    const far: RaidView = { id: 3, position: destination(MIDWAY, 320, 60), heading: 140, aircraft: 30, knots: 160, levels: [] }
    const near: RaidView = { ...far, position: destination(MIDWAY, 320, 25) }
    expect(watchedStrike(sideView([], [far]), watched)!.status).toBe('60 nmi from Midway')
    expect(stageOf(watchedStrike(sideView([], [far]), watched)!)).toBe('out')
    expect(stageOf(watchedStrike(sideView([], [near]), watched)!)).toBe('close')
  })

  it('counts its sections in over the field and what they wrecked, as each side sees it, and is done when its attack is over', () => {
    const sections = [{ id: 0, kind: 'dive' as const, count: 3, at: 1020, from: 320, position: MIDWAY, downed: 1, wrecked: 2 }, { id: 1, kind: 'dive' as const, count: 3, at: 1050, from: 300 }]
    const raid: RaidView = { id: 3, position: MIDWAY, heading: 140, aircraft: 30, knots: 0, levels: [], attack: field(sections) }
    const theirs = watchedStrike(sideView([], [raid]), { kind: 'raid', id: 3 })!
    expect(theirs.status).toBe('attacking the airfield at Midway, 1 of 2 sections in: 2 aircraft wrecked on the ground, 1 shot down')
    expect(theirs.position).toEqual(MIDWAY)
    expect(stageOf(theirs)).toBe('close')
    const own = flight({ mission: 'baseAttack', phase: 'attacking', position: MIDWAY, target: { baseId: 'midway', position: MIDWAY }, attack: field(sections) })
    expect(watchedStrike(sideView([own]), { kind: 'flight', id: 7 })!.status).toBe('1 of 2 sections in: 2 aircraft claimed on the ground, 1 lost to flak')
    expect(stageOf(watchedStrike(sideView([], [{ ...raid, attack: field(sections, 1000) }]), { kind: 'raid', id: 3 })!)).toBe('done')
  })
})

describe('the heights of a watched strike', () => {
  const raid: RaidView = { id: 3, position: FORCE, heading: 140, aircraft: 30, knots: 160, levels: [] }
  const heights = (overrides: Partial<RaidView>): string => watchedStrike(sideView([], [{ ...raid, ...overrides }]), { kind: 'raid', id: 3 })!.heights
  const met = { time: 900, position: FORCE, from: FORCE, engaged: 6, lost: 0 }
  const attack: AttackView = { began: 900, approach: 90, sections: [] }

  it('says a raid only radar holds has no height known', () => {
    expect(heights({})).toBe('Height not known')
  })

  it('names each height seen and what met it, and says which came over unseen', () => {
    const levels: RaidView['levels'] = [{ altitudeFt: 17000, aircraft: 18, kind: 'high', attack: 'dive' }, { altitudeFt: 5000, aircraft: 12, kind: 'low', attack: 'torpedo' }]
    expect(heights({ levels, attack, met: { ...met, levels: [{ altitudeFt: 5000, kind: 'torpedo', engaged: 6, when: 'approach' }] } })).toBe('dive bombers at 17,000 ft, not seen until they came down; torpedo planes at 5,000 ft, met on the way in by 6 fighters')
    expect(heights({ levels, attack, met: { ...met, levels: [{ altitudeFt: 17000, kind: 'dive', engaged: 1, when: 'retiring' }] } })).toContain('dive bombers at 17,000 ft, met in retirement by 1 fighter;')
  })
})
