import { newBase } from '../logistics/supply.ts'
import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { type SimState, createState } from '../state.ts'
import { advance } from '../step.ts'
import type { Side, TaskForce } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { type Position, destination } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { weatherAt } from '../world/weather.ts'
import { lookoutHeightM, sightingRanges } from './sighting.ts'

const world = loadWorld()
const SEED = 11
/** Open ocean in the trades, far from any base, where there is no fog. */
const HERE: Position = { lat: 8, lon: -150 }
const NOON = timeFromGmt(1942, 6, 10, 22)
const MIDNIGHT = timeFromGmt(1942, 8, 12, 10)

function force(state: SimState, side: Side, position: Position, shipIds: string[]): TaskForce {
  const taskForce: TaskForce = { id: state.nextId++, side, name: `${side} force`, position, heading: 0, speedKnots: 0, shipIds, outOfFuel: false, route: [] }
  state.taskForces.push(taskForce)
  return taskForce
}

/** A war with an Allied cruiser force here and a Japanese one a distance to the north, played for some minutes. */
function meet(time: number, nmi: number, minutes: number, allied = ['northampton', 'chester']): { state: SimState; japanese: TaskForce } {
  const state = createState(SEED, time)
  force(state, 'allies', HERE, allied)
  const japanese = force(state, 'japan', destination(HERE, 0, nmi), ['chokai', 'aoba', 'kako'])
  advance(state, world, minutes)
  return { state, japanese }
}

function dayRanges(): ReturnType<typeof sightingRanges> {
  return sightingRanges(lookoutHeightM('heavyCruiser'), 'allies', 'heavyCruiser', lightAt(NOON, HERE), weatherAt(SEED, NOON, HERE))
}

describe('contacts', () => {
  it('shows a side nothing of an enemy it has not seen', () => {
    const { state } = meet(NOON, 200, 60)
    expect(state.contacts).toEqual([])
    const view = buildView(state, world, 'allies')
    expect(view.contacts).toEqual([])
    expect(JSON.stringify(view)).not.toContain('chokai')
    expect(view.taskForces.every(taskForce => taskForce.side === 'allies')).toBe(true)
  })

  it('sights a force hull down as a count only, and tells of it', () => {
    const ranges = dayRanges()
    const { state } = meet(NOON, (ranges.detected + ranges.classified) / 2, 10)
    const view = buildView(state, world, 'allies')
    expect(view.contacts).toHaveLength(1)
    const contact = view.contacts[0]!
    expect(contact.level).toBe('detected')
    expect(contact.held).toBe(true)
    expect(contact.estimate.types).toBeUndefined()
    expect(contact.ships).toBeUndefined()
    expect(contact.heading).toBeUndefined()
    expect(JSON.stringify(view)).not.toContain('chokai')
    expect(JSON.stringify(view)).not.toContain('taskForceId":2')
    expect(view.messages.map(message => message.kind)).toEqual(['contactSighted'])
  })

  it('tells types nearer in, and the ships themselves nearer still', () => {
    const ranges = dayRanges()
    const classified = buildView(meet(NOON, (ranges.classified + ranges.identified) / 2, 10).state, world, 'allies').contacts[0]!
    expect(classified.level).toBe('classified')
    expect(classified.estimate).toEqual({ count: 3, types: { heavyCruiser: 3 } })
    expect(classified.ships).toBeUndefined()
    const identified = buildView(meet(NOON, ranges.identified / 2, 10).state, world, 'allies').contacts[0]!
    expect(identified.level).toBe('identified')
    expect(identified.ships?.map(ship => ship.name)).toEqual(['Chokai', 'Aoba', 'Kako'])
  })

  it('reports a position near the truth, nearer the better the look', () => {
    const ranges = dayRanges()
    const { state, japanese } = meet(NOON, ranges.identified / 2, 10)
    const contact = state.contacts.find(candidate => candidate.side === 'allies')!
    expect(Math.abs(contact.position.lat - japanese.position.lat) * 60).toBeLessThan(0.2)
  })

  it('loses a contact that goes out of sight, keeps where it was last seen, and forgets it after three days', () => {
    const ranges = dayRanges()
    const { state, japanese } = meet(NOON, ranges.identified / 2, 10)
    const seenAt = { ...state.contacts.find(contact => contact.side === 'allies')!.position }
    japanese.position = destination(HERE, 0, 300)
    advance(state, world, 20)
    const lost = buildView(state, world, 'allies').contacts[0]!
    expect(lost.held).toBe(false)
    expect(lost.position).toEqual(seenAt)
    expect(lost.level).toBe('identified')
    expect(buildView(state, world, 'allies').messages.map(message => message.kind)).toEqual(['contactSighted', 'contactLost'])
    advance(state, world, 72 * 60)
    expect(state.contacts).toEqual([])
  })

  it('finds by radar at night what lookouts cannot see', () => {
    // A moonless night. Northampton carried a CXAM, good for a large ship at 14 miles; Allied lookouts saw a cruiser at 3.
    const nmi = 10.5
    const blind = meet(MIDNIGHT, nmi, 10, ['houston']).state
    expect(blind.contacts.filter(contact => contact.side === 'allies')).toEqual([])
    const { state } = meet(MIDNIGHT, nmi, 10)
    const contact = state.contacts.find(candidate => candidate.side === 'allies')!
    expect(contact.by).toBe('radar')
    expect(contact.level).toBe('detected')
    // The Japanese, with no radar, have not seen the Allied cruisers at that range either.
    expect(state.contacts.filter(candidate => candidate.side === 'japan')).toEqual([])
  })

  it('does not give a ship a radar before it was fitted', () => {
    // Hornet took over California's CXAM in the summer of 1942.
    const before = createState(SEED, timeFromGmt(1942, 4, 12, 10))
    force(before, 'allies', HERE, ['hornet'])
    force(before, 'japan', destination(HERE, 0, 10.5), ['chokai'])
    advance(before, world, 10)
    expect(before.contacts.filter(contact => contact.side === 'allies' && contact.by === 'radar')).toEqual([])
  })

  it('sights from a base as from a ship', () => {
    const state = createState(SEED, NOON)
    state.bases.push(newBase(world.data, 'truk', 'japan'))
    const truk = world.data.bases.truk!.position
    force(state, 'allies', destination(truk, 90, 4), ['northampton'])
    advance(state, world, 10)
    expect(state.contacts.filter(contact => contact.side === 'japan')).toHaveLength(1)
  })
})
