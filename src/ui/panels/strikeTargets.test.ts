import { describe, expect, it } from 'vitest'
import type { AircraftRole } from '../../sim/data/schema.ts'
import type { BaseView, ContactView, SquadronView } from '../../sim/view.ts'
import { type Position, destination } from '../../sim/world/geometry.ts'
import { escortLine, fillSend, judgeTarget, oneWay, shortfall, specialLine, strikeReach, strikeSquadrons, strikeTargets } from './strikeTargets.ts'

const AT: Position = { lat: 31, lon: 179 }
const NOW = 1_000_000
/** A strike at a Kate's cruise, 40 minutes about getting away. */
const PACE = { knots: 140, deckSeconds: 2400 }

function squadron(id: number, name: string, aircraftName: string, role: AircraftRole, radiusNmi: number, ready: number, shipId = 'akagi'): SquadronView {
  return { id, name, aircraft: aircraftName, aircraftName, role, home: { shipId }, homeName: shipId, strength: ready, establishment: ready, ready, aloft: 0, experience: 'veteran', radiusNmi, cruiseKnots: 140, strikes: role !== 'fighter' }
}

/** Akagi's three: Zeros reach 500, Vals 300, Kates 250. */
const ABLE = [
  squadron(1, 'Akagi fighter unit', 'Mitsubishi A6M2', 'fighter', 500, 18),
  squadron(2, 'Akagi bomber unit', 'Aichi D3A1', 'diveBomber', 300, 18),
  squadron(3, 'Akagi attack unit', 'Nakajima B5N2', 'torpedoBomber', 250, 18),
]

function contact(id: number, nmi: number, more: Partial<ContactView> = {}): ContactView {
  return { id, level: 'classified', by: 'aircraft', firstSeen: NOW - 600, lastSeen: NOW, held: true, position: destination(AT, 90, nmi), estimate: { count: 4 }, ...more }
}

function base(id: string, nmi: number, more: Partial<BaseView> = {}): BaseView {
  return { id, name: id, position: destination(AT, 120, nmi), side: 'allies', port: 'minor', navy: 'usn', airfield: { land: true, seaplanes: true }, ships: [], shipping: [], garrison: [], ...more } as BaseView
}

describe('aircraft to be flown into ships', () => {
  const zeros = { ...ABLE[0]!, specialNmi: 960 }
  const able = [zeros, ABLE[2]!]

  it('reach one way, and as the strike and not its escort, whatever they are', () => {
    const special = new Map([[1, 5]])
    const ways = [...able, ...oneWay(able, special)]
    expect(strikeReach(ways, new Map([[-1, 5]]))).toMatchObject({ nmi: 960, kind: 'bombers' })
    const [far] = strikeTargets([contact(1, 700)], [], 'japan', AT, NOW, PACE)
    expect(judgeTarget(far!, ways, strikeReach(ways, new Map([[-1, 5]]))).ok).toBe(true)
    expect(judgeTarget(far!, able, strikeReach(able, new Map([[1, 5]]))).ok).toBe(false)
    expect(oneWay(able, new Map([[3, 5]]))).toEqual([])
  })

  it('are said as what they are, with the fighters going with them', () => {
    expect(specialLine(able, new Map([[1, 4]]), new Map([[1, 5]]))).toEqual({ tone: 'good', text: '5 special aircraft and 4 fighters as escort.' })
    expect(specialLine(able, new Map(), new Map([[1, 5]])).tone).toBe('warn')
  })

  it('can be sent from a squadron with nothing else to drop, which "Fill with all ready" leaves alone', () => {
    const carriers = { ...squadron(9, '721st Air Group', 'Mitsubishi G4M2e', 'levelBomber', 580, 12), strikes: false, specialNmi: 580 }
    expect(strikeSquadrons([carriers])).toHaveLength(1)
    expect(fillSend([carriers], undefined).size).toBe(0)
  })
})

describe('a strike\'s targets', () => {
  it('lists contacts and enemy bases within 1,000 miles, nearest first, contacts before bases', () => {
    const targets = strikeTargets([contact(7, 400), contact(8, 200), contact(9, 1200)], [base('midway', 240), base('ours', 100, { side: 'japan' }), base('far', 1100)], 'japan', AT, NOW, PACE)
    expect(targets.map(target => target.key)).toEqual(['contact:8', 'contact:7', 'base:midway'])
    expect(targets[2]!.parts).toEqual(['airfield', 'ships', 'guns', 'stores', 'troops'])
    expect(strikeTargets([], [base('balboa', 300, { canal: {} })], 'japan', AT, NOW, PACE)[0]!.parts).toEqual(['airfield', 'ships', 'locks', 'guns', 'stores', 'troops'])
  })

  it('judges a moving contact where it will be when the strike arrives', () => {
    // 220 miles off and steaming away east at 25 knots: about 67 more by the time a strike at 140 knots could reach it.
    const [moving] = strikeTargets([contact(1, 220, { heading: 90, speedKnots: 25 })], [], 'japan', AT, NOW, PACE)
    expect(moving!.moves).toBe(true)
    expect(moving!.nmi).toBeGreaterThan(270)
    const reach = strikeReach(ABLE, new Map([[2, 18], [3, 18]]))
    expect(reach).toMatchObject({ nmi: 250, by: 'B5N2s', kind: 'bombers' })
    const verdict = judgeTarget(moving!, ABLE, reach)
    expect(verdict.ok).toBe(false)
    expect(!verdict.ok && verdict.why).toMatch(/^Beyond the B5N2s' 250 nmi at arrival: 2\d\d nmi\. The A6M2s and D3A1s reach it\.$/)
  })

  it('reaches as far as the shortest bomber sent, the fighters alone, or with nothing sent the longest bomber ready', () => {
    expect(strikeReach(ABLE, new Map([[2, 18]]))).toMatchObject({ nmi: 300, kind: 'bombers' })
    expect(strikeReach(ABLE, new Map([[1, 9]]))).toMatchObject({ nmi: 500, kind: 'fighters' })
    expect(strikeReach(ABLE, new Map())).toMatchObject({ nmi: 300, by: 'D3A1s', kind: 'ready' })
  })

  it('will not have a report more than six hours old, or one beyond every radius', () => {
    const [old] = strikeTargets([contact(4, 100, { held: false, lastSeen: NOW - 9 * 3600 })], [], 'japan', AT, NOW, PACE)
    expect(judgeTarget(old!, ABLE, strikeReach(ABLE, new Map()))).toEqual({ ok: false, tag: '9 h old', why: 'Last seen 9 hours ago: too old a report to send a strike on.' })
    const [fresh] = strikeTargets([contact(5, 100, { held: false, lastSeen: NOW - 5 * 3600 })], [], 'japan', AT, NOW, PACE)
    expect(judgeTarget(fresh!, ABLE, strikeReach(ABLE, new Map())).ok).toBe(true)
    const [far] = strikeTargets([], [base('frigate', 849)], 'japan', AT, NOW, PACE)
    expect(judgeTarget(far!, ABLE, strikeReach(ABLE, new Map()))).toMatchObject({ ok: false, why: 'Beyond every squadron\'s radius: 849 nmi.' })
  })

  it('leaves out of "Fill with all ready" what falls short, and says when the fighters can\'t go', () => {
    const [target] = strikeTargets([contact(2, 280)], [], 'japan', AT, NOW, PACE)
    expect(shortfall(ABLE[2]!, target!)).toBe(30)
    expect(shortfall(ABLE[1]!, target!)).toBe(-20)
    expect([...fillSend(ABLE, target)]).toEqual([[1, 9], [2, 18]])
    const bombers = [squadron(1, 'VF-6', 'Grumman F4F-4', 'fighter', 175, 10), squadron(2, 'VB-6', 'Douglas SBD-3', 'diveBomber', 225, 18)]
    const [further] = strikeTargets([contact(3, 200)], [], 'allies', AT, NOW, PACE)
    expect(escortLine(bombers, new Map([[2, 18]]), further)).toEqual({ tone: 'warn', text: 'No escort: the F4F-4s fall 25 nmi short.' })
    expect(escortLine(ABLE, new Map([[1, 9], [2, 18]]), target)).toEqual({ tone: 'good', text: '18 bombers and 9 fighters as escort, from 1 ship.' })
  })
})
