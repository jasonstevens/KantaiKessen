import { describe, expect, it } from 'vitest'
import type { LandingPartyView } from '../../sim/landingView.ts'
import type { BaseView, TaskForceView } from '../../sim/view.ts'
import { aboardWords, ashoreWords, enemyWords, forceOff, placeOf } from './landingWords.ts'
import { landFrom, landWith } from './landHere.ts'

const DAY = 86_400
const at = (more: Partial<NonNullable<LandingPartyView['at']>> = {}): NonNullable<LandingPartyView['at']> => ({ base: 'guadalcanal', name: 'Guadalcanal', off: true, takeOffHours: 0, ordered: null, ...more })
const party = (more: Partial<LandingPartyView> = {}): LandingPartyView => ({ aboard: 1713, room: 3000, at: at(), ...more })
const ours = { men: 1800, storesDays: 12 }

describe('the words of a landing', () => {
  it('say who is aboard, and what is known of the enemy, how and how long ago', () => {
    expect(aboardWords(party())).toBe('1,713 men aboard, with room for 3,000.')
    expect(aboardWords(party({ aboard: 0 }))).toBe('No men aboard, with room for 3,000.')
    expect(aboardWords(undefined)).toBe('No force of yours lies off here.')
    expect(enemyWords(at(), 0)).toBe('no men known there.')
    expect(enemyWords(at({ enemy: { men: 2500, asOf: 0, from: 'record' } }), 9 * DAY)).toBe('about 2,500 men (from the lists as the war opened).')
    expect(enemyWords(at({ enemy: { men: 0, asOf: 0, from: 'record' } }), 9 * DAY)).toBe('no men known there (from the lists as the war opened).')
    expect(enemyWords(at({ enemy: { men: 2500, asOf: 0, from: 'landingSeen' } }), 3 * DAY)).toMatch(/^about 2,500 men \(from what was seen to go in, 3 d.* ago\)\.$/)
  })

  it('say how those ashore stand, with their stores and an order still to be followed', () => {
    const fight = (attacking: { ours: boolean; theirs: boolean }, ordered: boolean | null = null, storesDays = 12) => ashoreWords(party(), at({ ours: { ...ours, storesDays }, attacking, ordered }))
    expect(fight({ ours: false, theirs: false })).toBe('1,800 men ashore, with stores for 12 days. Neither side is attacking.')
    expect(fight({ ours: true, theirs: false }, null, 1)).toBe('1,800 men ashore, with stores for 1 day. They are attacking, and the enemy is dug in.')
    expect(fight({ ours: false, theirs: true }, null, 0)).toBe('1,800 men ashore, with no stores left. The enemy is attacking, and they are dug in.')
    expect(fight({ ours: false, theirs: false }, true)).toBe('1,800 men ashore, with stores for 12 days. They attack from 00:00 GMT, as ordered.')
    expect(fight({ ours: true, theirs: true }, false)).toBe('1,800 men ashore, with stores for 12 days. They leave off attacking at 00:00 GMT, as ordered.')
  })

  it('say when men are going in or coming off, and what is wanted before they can', () => {
    expect(ashoreWords(party({ doing: { what: 'landing' } }), at())).toBe('The men are going ashore.')
    expect(ashoreWords(party({ aboard: 0, doing: { what: 'landing' } }), at({ ours }))).toBe('1,800 men ashore, with stores for 12 days. The stores are going ashore.')
    expect(ashoreWords(party({ at: at({ takeOffHours: 3 }), doing: { what: 'takingOff', men: 600 } }), at({ ours }))).toBe('Taking the men off, 600 an hour: 600 men so far, about 3 hours to go.')
    expect(ashoreWords(party({ at: at({ off: false }) }), at({ off: false }))).toBe('They can land once it lies within 10 nmi.')
    expect(ashoreWords(party(), at())).toBe('None of your men are ashore there.')
    expect(ashoreWords({ aboard: 100, room: 100 }, undefined)).toBe('Men are landed within 10 nmi of an enemy base.')
  })
})

const base = (id: string, side: 'allies' | 'japan', lon: number, men: number, lift = 0): BaseView =>
  ({ id, name: `${id} (Harbour)`, side, position: { lat: 0, lon }, garrison: men ? [{ men }] : [], shipping: lift ? [{ count: 2, troops: lift / 2 }] : [], believed: {} }) as unknown as BaseView
const force = (name: string, landingParty: LandingPartyView | undefined, more = {}): TaskForceView => ({ id: name.length, name, position: { lat: 0, lon: 1 }, landingParty, ...more }) as unknown as TaskForceView

describe('a landing seen from the base', () => {
  it('has its own side\'s men and attacks the right way round, whoever holds the base', () => {
    const fought = { side: 'allies', men: 900, storesDays: 4, attacks: true, sallies: false, ordered: true }
    const enemys = { ...base('Tulagi', 'japan', 0, 0), ashore: fought, believed: { garrison: { men: 500, asOf: 0, from: 'fought' } } } as unknown as BaseView
    expect(placeOf(enemys, 'allies')).toEqual({ base: 'Tulagi', name: 'Tulagi', ordered: true, ours: { men: 900, storesDays: 4 }, enemy: { men: 500, asOf: 0, from: 'fought' }, attacking: { ours: true, theirs: false } })
    const held = { ...base('Tulagi', 'allies', 0, 700), ashore: { side: 'japan', storesDays: 9, attacks: true, sallies: false } } as unknown as BaseView
    expect(placeOf(held, 'allies')).toMatchObject({ ours: { men: 700, storesDays: 9 }, attacking: { ours: false, theirs: true } })
    expect(placeOf(base('Tulagi', 'japan', 0, 0), 'allies').ours).toBeUndefined()
  })

  it('goes to the force lying off with men aboard before an empty one', () => {
    const [empty, full, far] = [force('A', party({ aboard: 0 })), force('B', party()), force('C', party({ at: at({ off: false }) }))]
    expect(forceOff('guadalcanal', [empty!, far!, full!])).toBe(full)
    expect(forceOff('guadalcanal', [empty!, far!])).toBe(empty)
    expect(forceOff('guadalcanal', [far!])).toBeUndefined()
  })

  it('lists the nearest bases with men and with transports, nearest first, and the player\'s own forces with men aboard', () => {
    const target = base('Target', 'japan', 0, 0)
    const bases = [target, base('Far', 'allies', 60, 9000, 4000), base('Near', 'allies', 5, 6000), base('Atoll', 'allies', 2, 100), base('Next', 'allies', 10, 6000), base('Third', 'allies', 15, 6000), base('Fourth', 'allies', 20, 6000), base('Foe', 'japan', 1, 9000, 9000)]
    expect(landFrom(target, bases, 'allies').map(({ id, men, lift }) => [id, men, lift])).toEqual([['Near', 6000, 0], ['Next', 6000, 0], ['Third', 6000, 0], ['Far', 9000, 4000]])
    const forces = [force('Mine', party()), force('Staff', party(), { staff: true }), force('Empty', party({ aboard: 0 })), force('None', undefined)]
    expect(landWith(target, forces).map(each => [each.taskForce.name, each.men])).toEqual([['Mine', 1713]])
  })
})
