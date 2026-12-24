import { describe, expect, it } from 'vitest'
import type { AttackView, CrashFate } from '../../sim/air/strikeView.ts'
import type { FlightView, RaidView, SideView } from '../../sim/view.ts'
import { type Position, destination } from '../../sim/world/geometry.ts'
import { CLOSE_RATE, WATCH_RATE, type WatchStage, atStage, stageOf, watchedStrike } from './strikeWatch.ts'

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
const sideView = (flights: FlightView[], raids: RaidView[] = []): SideView => ({ side: 'allies', time: 1000, flights, raids, taskForces: [], war: {}, bases: [{ id: 'midway', name: 'Midway', side: 'allies', position: MIDWAY }, { id: 'wake', name: 'Wake', side: 'japan', position: { lat: 19.3, lon: 166.6 } }] }) as unknown as SideView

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
      const speed = (stage: WatchStage): number => Math.min(compression, atStage(stage).limit)
      expect(speed('out')).toBe(Math.min(compression, WATCH_RATE))
      expect(speed('close')).toBe(Math.min(compression, CLOSE_RATE))
      expect(speed('done')).toBe(Math.min(compression, WATCH_RATE))
    }
  })
})

describe('watching aircraft flown into ships', () => {
  const crash = (id: number, fate?: CrashFate): AttackView['sections'][number] => ({ id, kind: 'crash', count: 1, at: 1000, from: 90, ...(fate && { position: FORCE, fate }) })
  const attack = (...sections: AttackView['sections']): AttackView => ({ began: 900, approach: 90, taskForceId: 4, sections })
  const raid = (sections: AttackView['sections']): RaidView => ({ id: 3, position: FORCE, heading: 270, aircraft: 9, knots: 200, levels: [{ altitudeFt: 23000, aircraft: 9, kind: 'high', attack: 'crash' }], attack: attack(...sections) })
  const view = (sections: AttackView['sections'], met = false): SideView => ({ ...sideView([], [raid(sections)]), taskForces: [{ id: 4, name: 'Taffy 3', position: FORCE }], war: met ? { special: { met: {} } } : {} }) as unknown as SideView

  it('counts what became of each', () => {
    const strike = watchedStrike(view([crash(0, 'struck'), crash(1, 'close'), crash(2, 'down'), crash(3), crash(4)]), { kind: 'raid', id: 3 })!
    expect(strike.title).toBe('Raid on Taffy 3, 9 aircraft')
    expect(strike.status).toBe('3 of 5 in: 1 struck, 1 close aboard, 1 shot down')
    expect(strike.heights).toMatch(/^Suicide aircraft at 23,000 ft/)
  })

  it('does not say what they are for before the first has gone in, unless the side has met it before', () => {
    expect(watchedStrike(view([crash(0)]), { kind: 'raid', id: 3 })!.heights).toMatch(/^Aircraft at 23,000 ft/)
    expect(watchedStrike(view([crash(0)], true), { kind: 'raid', id: 3 })!.heights).toMatch(/^Suicide aircraft/)
  })

  it('has for the side that flew them only what its crews believe', () => {
    const own = watchedStrike({ ...sideView([flight({ phase: 'attacking', attack: attack(crash(0, 'struck'), crash(1, 'down'), crash(2)) })]), war: {} } as unknown as SideView, { kind: 'flight', id: 7 })!
    expect(own.status).toBe('2 of 3 in: 1 claimed to have struck, 1 shot down')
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
