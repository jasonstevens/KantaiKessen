import { describe, expect, it } from 'vitest'
import type { AttackView, MeetingView, SectionView } from '../../sim/air/strikeView.ts'
import type { FlightView, RaidView } from '../../sim/view.ts'
import { type Position, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { FIGHT_SECONDS, type StrikeFigure, strikeFigures } from './strikes.ts'

const FORCE: Position = { lat: 30, lon: -178 }
const HOME: Position = { lat: 31, lon: -175 }

function flight(overrides: Partial<FlightView>): FlightView {
  return {
    id: 7,
    mission: 'strike',
    phase: 'outbound',
    home: { shipId: 'enterprise' },
    homeName: 'Enterprise',
    aircraft: 33,
    parts: [{ squadronId: 1, name: 'VB-6', aircraftName: 'SBD-3', role: 'diveBomber', count: 27 }, { squadronId: 2, name: 'VF-6', aircraftName: 'F4F-4', role: 'fighter', count: 6 }],
    position: destination(FORCE, 90, 60),
    heading: 270,
    knots: 150,
    aloft: true,
    waypoints: [],
    staff: false,
    departed: { position: HOME, time: 0 },
    ...overrides,
  }
}

function section(overrides: Partial<SectionView>): SectionView {
  return { kind: 'dive', count: 3, at: 1000, from: 90, ...overrides }
}

const attackOf = (sections: SectionView[]): AttackView => ({ began: 800, approach: 90, sections })
const figuresAt = (now: number, flights: FlightView[], raids: RaidView[] = [], viewTime = now): StrikeFigure[] => strikeFigures({ now, viewTime, flights, raids, taskForces: [] })
const ofKind = <K extends StrikeFigure['kind']>(figures: StrikeFigure[], kind: K): Extract<StrikeFigure, { kind: K }>[] => figures.filter((figure): figure is Extract<StrikeFigure, { kind: K }> => figure.kind === kind)

describe('a strike drawn on its way', () => {
  it('is carried on between views at its speed, no further than the next view', () => {
    const outbound = flight({})
    for (const since of [0, 20, 60, 300]) {
      const group = ofKind(figuresAt(since, [outbound], [], 0), 'group')[0]!
      expect(distanceNmi(outbound.position, group.position)).toBeCloseTo((150 * Math.min(since, 60)) / 3600, 3)
    }
  })

  it('draws its own aircraft in the side\'s colour and a raid in the enemy\'s', () => {
    const raid: RaidView = { id: 3, position: destination(FORCE, 0, 50), heading: 180, aircraft: 30, knots: 160 }
    const groups = ofKind(figuresAt(0, [flight({})], [raid]), 'group')
    expect(groups.filter(group => group.own)).toHaveLength(1)
    expect(groups.filter(group => !group.own).map(group => group.label)).toEqual(['About 30'])
  })

  it('draws none of a flight that is not a strike', () => {
    expect(figuresAt(0, [flight({ mission: 'search' }), flight({ mission: 'cap' })])).toHaveLength(0)
  })
})

describe('a section\'s run', () => {
  const sections = [section({ kind: 'dive', at: 1000, position: FORCE, hits: 1, downed: 1, fire: 60 }), section({ kind: 'torpedo', at: 1100, from: 50, position: FORCE, hits: 2, downed: 0, fire: 20 })]
  const attacking = flight({ phase: 'attacking', position: FORCE, attack: attackOf(sections) })

  it('closes on the ship it went for, and its hits show only from its moment in the model', () => {
    let last = Infinity
    for (let now = 960; now < 1000; now += 5) {
      const planes = ofKind(figuresAt(now, [attacking]), 'plane').filter(each => distanceNmi(each.position, FORCE) < 2)
      const nearest = Math.min(...planes.map(each => distanceNmi(each.position, FORCE)))
      expect(nearest).toBeLessThan(last)
      last = nearest
    }
    expect(ofKind(figuresAt(999, [attacking]), 'hit')).toHaveLength(0)
    expect(ofKind(figuresAt(1000, [attacking]), 'hit')).toHaveLength(1)
    expect(ofKind(figuresAt(1100, [attacking]), 'hit')).toHaveLength(3)
  })

  it('shows no hits for a section the view has not had go in', () => {
    const waiting = flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ at: 1000 })]) })
    expect(ofKind(figuresAt(1050, [waiting]), 'hit')).toHaveLength(0)
  })

  it('runs its torpedoes in only between letting go and striking, toward her', () => {
    expect(ofKind(figuresAt(1100 - 60, [attacking]), 'torpedo')).toHaveLength(0)
    const early = ofKind(figuresAt(1100 - 50, [attacking]), 'torpedo')
    const late = ofKind(figuresAt(1100 - 5, [attacking]), 'torpedo')
    expect(early.length).toBeGreaterThan(0)
    expect(Math.max(...late.map(each => distanceNmi(each.to, FORCE)))).toBeLessThan(Math.min(...early.map(each => distanceNmi(each.to, FORCE))))
    expect(ofKind(figuresAt(1100, [attacking]), 'torpedo')).toHaveLength(0)
  })

  it('flies through flak as thick as the fire the model weighed for it, once the view has the run', () => {
    const thin = flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ fire: 10, position: FORCE })]) })
    const thick = flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ fire: 100, position: FORCE })]) })
    for (const now of [1000, 1010, 1020]) expect(ofKind(figuresAt(now, [thick]), 'flak').length).toBeGreaterThan(ofKind(figuresAt(now, [thin]), 'flak').length)
    expect(ofKind(figuresAt(990, [thick]), 'flak').length).toBe(ofKind(figuresAt(990, [thin]), 'flak').length)
  })

  it('brings down as many as the flak did, and only once the view has the run', () => {
    const fell = (attack: AttackView): number => {
      const seen = new Set<string>()
      for (let now = 900; now < 1200; now++) for (const each of ofKind(figuresAt(now, [flight({ phase: 'attacking', position: FORCE, attack })]), 'falling')) seen.add(`${each.position.lat},${each.position.lon}`)
      return seen.size
    }
    expect(fell(attackOf([section({ downed: 2, fire: 40, position: FORCE })]))).toBe(2)
    expect(fell(attackOf([section({})]))).toBe(0)
  })
})

describe('the fight where fighters met a strike', () => {
  const met: MeetingView = { time: 500, position: destination(FORCE, 90, 15), from: FORCE, engaged: 8, lost: 3, downed: 5 }
  const falls = (raid: RaidView): { own: number; enemy: number } => {
    const seen = new Map<string, boolean>()
    for (let now = met.time; now <= met.time + FIGHT_SECONDS; now++) for (const each of ofKind(figuresAt(now, [], [raid]), 'falling')) seen.set(`${each.position.lat},${each.position.lon}`, each.own)
    return { own: [...seen.values()].filter(own => own).length, enemy: [...seen.values()].filter(own => !own).length }
  }

  it('brings down every aircraft lost, the viewing side\'s own in its colour', () => {
    const raid: RaidView = { id: 4, position: destination(FORCE, 90, 12), heading: 270, aircraft: 25, knots: 160, met }
    expect(falls(raid)).toEqual({ own: 3, enemy: 5 })
  })

  it('is drawn only about when it happened', () => {
    const raid: RaidView = { id: 4, position: destination(FORCE, 90, 12), heading: 270, aircraft: 25, knots: 160, met }
    expect(ofKind(figuresAt(met.time + FIGHT_SECONDS + 1, [], [raid]), 'tracer')).toHaveLength(0)
    expect(ofKind(figuresAt(met.time + 30, [], [raid]), 'tracer').length).toBeGreaterThan(0)
  })
})
