import { describe, expect, it } from 'vitest'
import type { AttackView, MeetingView, SectionView } from '../../sim/air/strikeView.ts'
import type { FlightView, RaidView } from '../../sim/view.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'
import { clearLine, FATE_SECONDS, FIGHT_SECONDS, type StrikeFigure, strikeFigures } from './strikes.ts'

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
  return { id: 0, kind: 'dive', count: 3, at: 1000, from: 90, ...overrides }
}

const numbered = (sections: SectionView[]): SectionView[] => sections.map((each, id) => ({ ...each, id }))
const attackOf = (sections: SectionView[]): AttackView => ({ began: 800, approach: 90, sections: numbered(sections) })
const figuresAt = (now: number, flights: FlightView[], raids: RaidView[] = []): StrikeFigure[] => strikeFigures({ now, flights, raids, taskForces: [] })
const ofKind = <K extends StrikeFigure['kind']>(figures: StrikeFigure[], kind: K): Extract<StrikeFigure, { kind: K }>[] => figures.filter((figure): figure is Extract<StrikeFigure, { kind: K }> => figure.kind === kind)

describe('aircraft flown into ships', () => {
  it('leave a mark each where they ended: on her, by her side, or short of her where they were stopped', () => {
    const gone = { kind: 'crash' as const, count: 1, position: FORCE }
    const raid: RaidView = { id: 3, position: FORCE, heading: 270, aircraft: 4, knots: 200, levels: [], attack: attackOf([section({ ...gone, fate: 'struck' }), section({ ...gone, fate: 'close' }), section({ ...gone, fate: 'down', stoppedYards: 1000 }), section({ kind: 'crash', count: 1, at: 1100 })]) }
    const marks = ofKind(figuresAt(1010, [], [raid]), 'fate')
    expect(marks.map(mark => mark.fate)).toEqual(['struck', 'close', 'down'])
    const off = marks.map(mark => distanceNmi(FORCE, mark.position))
    expect(off[0]).toBeCloseTo(0)
    expect(off[1]).toBeLessThan(0.1)
    expect(off[2]).toBeCloseTo(0.494, 2)
    expect(ofKind(figuresAt(1001 + FATE_SECONDS, [], [raid]), 'fate')).toHaveLength(0)
  })
})

describe('a strike drawn on its way', () => {
  it('is drawn where the chart has carried it to', () => {
    const outbound = flight({})
    const group = ofKind(figuresAt(20, [outbound]), 'group')[0]!
    expect(distanceNmi(outbound.position, group.position)).toBe(0)
  })

  it('draws its own aircraft in the side\'s colour and a raid in the enemy\'s', () => {
    const raid: RaidView = { id: 3, position: destination(FORCE, 0, 50), heading: 180, aircraft: 30, knots: 160, levels: [] }
    const groups = ofKind(figuresAt(0, [flight({})], [raid]), 'group')
    expect(groups.filter(group => group.own)).toHaveLength(1)
    expect(groups.filter(group => !group.own).map(group => group.label)).toEqual(['About 30'])
  })

  it('marks each height of a raid that has been seen, the low one set off from the high', () => {
    const raid: RaidView = { id: 3, position: destination(FORCE, 0, 50), heading: 180, aircraft: 30, knots: 160, levels: [{ altitudeFt: 17000, aircraft: 18, kind: 'high', attack: 'dive' }, { altitudeFt: 5000, aircraft: 12, kind: 'low', attack: 'torpedo' }] }
    expect(ofKind(figuresAt(0, [], [raid]), 'group').map(group => [group.label, group.row])).toEqual([['About 18 at 17,000 ft', 0], ['About 12 at 5,000 ft', 1]])
  })

  it('draws a patrol with its height, the part kept low inside it, and those drawn down where they are', () => {
    const patrol = flight({ mission: 'cap', phase: 'onStation', position: FORCE, aircraft: 8, altitudeFt: 15000 })
    const rings = ofKind(figuresAt(0, [patrol, { ...patrol, id: 8 }, flight({ id: 9, mission: 'cap', phase: 'onStation', position: FORCE, aircraft: 6, altitudeFt: 2000, low: true, drawn: [{ count: 2, altitudeFt: 500 }] })]), 'orbit')
    expect(rings.map(ring => ring.patrol?.label)).toEqual(['16 at 15,000 ft', '4 low at 2,000 ft', '2 drawn down to 500 ft'])
    expect(rings[1]!.radiusNmi).toBeLessThan(rings[0]!.radiusNmi)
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

  it('brings a torpedo section in from when it settles on its ship to where it drops, and leaves the torpedoes to the war\'s own', () => {
    const drop = destination(FORCE, 50, 0.35)
    const run = (now: number, extra: Partial<SectionView>): { nmi: number; bearing: number }[] => ofKind(figuresAt(now, [flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ kind: 'torpedo', at: 1100, from: 50, began: 1040, ...extra })]) })]), 'plane').map(each => ({ nmi: distanceNmi(each.position, FORCE), bearing: bearingDegrees(FORCE, each.position) }))
    expect(run(1039, { aim: FORCE })).toHaveLength(0)
    const nearest = (now: number, extra: Partial<SectionView>): number => Math.min(...run(now, extra).map(each => each.nmi))
    expect(nearest(1041, { aim: FORCE })).toBeGreaterThan(1.5)
    expect(nearest(1095, { aim: FORCE })).toBeLessThan(0.7)
    expect(nearest(1100, { position: FORCE, dropped: drop, hits: 0 })).toBeCloseTo(0.35, 1)
    // A torpedo that hits is seen where it struck her, not where she was when it was dropped.
    const struck = destination(FORCE, 0, 0.3)
    const hits = ofKind(figuresAt(1130, [flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ kind: 'torpedo', at: 1100, from: 50, began: 1040, position: FORCE, dropped: drop, hits: 1, struck })]) })]), 'hit')
    expect(hits).toHaveLength(1)
    expect(distanceNmi(hits[0]!.position, struck)).toBeLessThan(0.05)
  })

  it('flies through flak as thick as the fire the model weighed for it, once the view has the run', () => {
    const thin = flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ fire: 10, position: FORCE })]) })
    const thick = flight({ phase: 'attacking', position: FORCE, attack: attackOf([section({ fire: 100, position: FORCE })]) })
    for (const now of [1000, 1010, 1020]) expect(ofKind(figuresAt(now, [thick]), 'flak').length).toBeGreaterThan(ofKind(figuresAt(now, [thin]), 'flak').length)
    expect(ofKind(figuresAt(990, [thick]), 'flak').length).toBe(ofKind(figuresAt(990, [thin]), 'flak').length)
  })

  it('draws its flak bursts growing from nothing at the war\'s own times, which are before 1970', () => {
    const at = -870_000_000
    const war = flight({ phase: 'attacking', position: FORCE, attack: { began: at - 200, approach: 90, sections: [section({ at, fire: 100, position: FORCE })] } })
    for (let now = at - 30; now < at + 20; now += 0.7) for (const burst of ofKind(figuresAt(now, [war]), 'flak')) {
      expect(burst.age).toBeGreaterThanOrEqual(0)
      expect(burst.age).toBeLessThan(1)
    }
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
  const met: MeetingView = { time: 500, position: destination(FORCE, 90, 15), from: FORCE, engaged: 8, lost: 3, downed: 5, levels: [] }
  const falls = (raid: RaidView): { own: number; enemy: number } => {
    const seen = new Map<string, boolean>()
    for (let now = met.time; now <= met.time + FIGHT_SECONDS; now++) for (const each of ofKind(figuresAt(now, [], [raid]), 'falling')) seen.set(`${each.position.lat},${each.position.lon}`, each.own)
    return { own: [...seen.values()].filter(own => own).length, enemy: [...seen.values()].filter(own => !own).length }
  }

  it('brings down every aircraft lost, the viewing side\'s own in its colour', () => {
    const raid: RaidView = { id: 4, position: destination(FORCE, 90, 12), heading: 270, aircraft: 25, knots: 160, levels: [], met }
    expect(falls(raid)).toEqual({ own: 3, enemy: 5 })
  })

  it('is drawn only about when it happened', () => {
    const raid: RaidView = { id: 4, position: destination(FORCE, 90, 12), heading: 270, aircraft: 25, knots: 160, levels: [], met }
    expect(ofKind(figuresAt(met.time + FIGHT_SECONDS + 1, [], [raid]), 'tracer')).toHaveLength(0)
    expect(ofKind(figuresAt(met.time + 30, [], [raid]), 'tracer').length).toBeGreaterThan(0)
  })
})

describe('a raid on a base drawn as it goes in', () => {
  const BASE: Position = { lat: 28.2, lon: -177.37 }
  const onField = (sections: SectionView[]): AttackView => ({ began: 800, approach: 320, base: { id: 'midway', position: BASE, what: 'airfield' }, sections: numbered(sections) })
  const onHarbour = (sections: SectionView[]): AttackView => ({ began: 800, approach: 320, base: { id: 'midway', position: BASE, what: 'ships' }, sections: numbered(sections) })

  it('bursts every bomb ashore on a field, with no splashes, and leaves the aircraft it wrecked burning long after', () => {
    const raid: RaidView = { id: 9, position: BASE, heading: 140, aircraft: 30, knots: 0, levels: [], attack: onField([section({ kind: 'dive', from: 320, position: BASE, downed: 0, wrecked: 2, fire: 12 })]) }
    expect(ofKind(figuresAt(999, [], [raid]), 'burning')).toHaveLength(0)
    expect(ofKind(figuresAt(1000, [], [raid]), 'hit')).toHaveLength(3)
    expect(ofKind(figuresAt(1000, [], [raid]), 'splash')).toHaveLength(0)
    const burning = ofKind(figuresAt(1300, [], [raid]), 'burning')
    expect(burning).toHaveLength(2)
    for (const each of burning) expect(distanceNmi(each.position, BASE)).toBeLessThan(1)
  })

  it('draws strafing fighters firing across the field before their moment, and what they wrecked burning after it', () => {
    const raid: RaidView = { id: 9, position: BASE, heading: 140, aircraft: 30, knots: 0, levels: [], attack: onField([section({ kind: 'strafe', from: 320, at: 1000, position: BASE, downed: 0, wrecked: 1, fire: 12 })]) }
    expect(ofKind(figuresAt(990, [], [raid]), 'tracer').length).toBeGreaterThan(0)
    expect(ofKind(figuresAt(1010, [], [raid]), 'burning')).toHaveLength(1)
    expect(ofKind(figuresAt(1010, [], [raid]), 'hit')).toHaveLength(0)
  })

  it('spreads its sections over the harbour, each striking its ship from its moment', () => {
    const sections = [0, 1, 2].map(nth => section({ kind: 'dive', at: 1000 + nth * 30, from: 320, position: BASE, hits: 1, downed: 0 }))
    const raid: RaidView = { id: 9, position: BASE, heading: 140, aircraft: 30, knots: 0, levels: [], attack: onHarbour(sections) }
    const hits = ofKind(figuresAt(1060, [], [raid]), 'hit')
    expect(hits).toHaveLength(3)
    expect(new Set(hits.map(each => `${each.position.lat},${each.position.lon}`)).size).toBe(3)
    for (const each of hits) expect(distanceNmi(each.position, BASE)).toBeLessThan(0.5)
  })

  it('goes in on a ship of the side\'s own where she is drawn at her berth', () => {
    const berth = destination(BASE, 200, 1.2)
    const raid: RaidView = { id: 9, position: BASE, heading: 140, aircraft: 30, knots: 0, levels: [], attack: onHarbour([section({ kind: 'dive', from: 320, position: BASE, shipId: 'balch', hits: 1, downed: 0 })]) }
    const hits = ofKind(strikeFigures({ now: 1000, flights: [], raids: [raid], taskForces: [], berths: new Map([['balch', berth]]) }), 'hit')
    expect(hits).toHaveLength(1)
    expect(distanceNmi(hits[0]!.position, berth)).toBeLessThan(0.05)
  })

    it('draws the raid over the base it attacks, wherever the view had it', () => {
    const raid: RaidView = { id: 9, position: destination(BASE, 0, 40), heading: 140, aircraft: 30, knots: 0, levels: [], attack: onField([section({ from: 320 })]) }
    const group = ofKind(figuresAt(900, [], [raid]), 'group')[0]!
    expect(distanceNmi(group.position, BASE)).toBeLessThan(0.01)
  })
})

describe('the words beside the marks', () => {
  it('are kept a line apart where the marks are together, and left where they are alone', () => {
    const written = [{ x: 100, y: 114 }, { x: 100, y: 100 }]
    expect(clearLine(written, 105, 106)).toBe(128)
    expect(clearLine(written, 105, 80)).toBe(80)
    expect(clearLine(written, 400, 106)).toBe(106)
  })
})
