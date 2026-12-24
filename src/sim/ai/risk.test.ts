import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../data/check.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { lightAt } from '../world/sky.ts'
import type { PlacedGroup } from './estimate.ts'
import { type Proposal, bolder, lengthOf, strikesAt, weigh } from './risk.ts'
import { wayOf } from './theatre.ts'

const world = loadWorld()
const at = (baseId: string): Position => ({ ...world.data.bases[baseId]!.position })

/** A war in which the Allied staff believes in no enemy ship or field but those a test gives it. */
function quiet(): SimState {
  const state = createWar(world, '1942-06-08', 3)
  state.squadrons = []
  state.estimates.allies.groups = []
  state.estimates.allies.fields = {}
  return state
}

const group = (position: Position, types: PlacedGroup['types'], baseId?: string): PlacedGroup => ({ at: position, types, asOf: 0, from: 'contact', ...(baseId && { baseId }) }) as PlacedGroup

/** The first hour of night at a place from a time, or of day. */
function first(from: number, place: Position, night: boolean): number {
  for (let time = from; ; time += 3600) if (lightAt(time, place).daylight < 0.5 === night && lightAt(time - 3600, place).daylight < 0.5 !== night) return time
}

const GUADALCANAL = at('guadalcanal')
const START = timeOfDate('1942-06-08')
const HOUR = 3600

/** A cruiser force at Guadalcanal, from 200 miles south, there for so long. */
const proposal = (hours: number, more: Partial<Proposal> = {}): Proposal => {
  const arrive = more.arrive ?? START + 48 * HOUR
  return { side: 'allies', at: GUADALCANAL, from: destination(GUADALCANAL, 180, 200), arrive, leave: arrive + hours * HOUR, ships: { heavyCruiser: 2, destroyer: 4 }, speedKnots: 25, risk: 'medium', ...more }
}

describe('weighing an operation', () => {
  it('reads what the staff believes, never where the enemy is', () => {
    const state = createWar(world, '1942-06-08', 3)
    const before = weigh(state, world, proposal(48))
    for (const taskForce of state.taskForces) if (taskForce.side === 'japan') taskForce.position = { ...GUADALCANAL }
    for (const squadron of state.squadrons) if (squadron.side === 'japan' && 'baseId' in squadron.home) squadron.strength *= 3
    expect(weigh(state, world, proposal(48))).toEqual(before)
  })

  it('counts a group in port 500 miles off against a stay of two days, not of eight hours', () => {
    const state = quiet()
    state.estimates.allies.groups = [group(destination(GUADALCANAL, 300, 500), { heavyCruiser: 4 }, 'rabaul')]
    expect(weigh(state, world, proposal(48)).theirs).toBe(12)
    expect(weigh(state, world, proposal(8)).theirs).toBe(0)
  })

  it('leaves out an enemy too far off to come once he can tell where the force is bound, however long it is in his sight', () => {
    const state = quiet()
    // His field at Tulagi has the whole of a slow landing's way under search, for days.
    state.estimates.allies.fields = { tulagi: { aircraft: 1, asOf: state.time } }
    const landing = (): Proposal => ({ ...proposal(48), from: destination(GUADALCANAL, 180, 1000), arrive: START + 100 * HOUR, leave: START + 148 * HOUR, speedKnots: 10 })
    state.estimates.allies.groups = [group(destination(GUADALCANAL, 300, 1300), { battleship: 4 }, 'truk')]
    expect(weigh(state, world, landing()).theirs).toBe(24)
    state.estimates.allies.groups = [group(destination(GUADALCANAL, 300, 1600), { battleship: 4 }, 'truk')]
    expect(weigh(state, world, landing())).toMatchObject({ theirs: 0 })
  })

  it('counts its own aircraft ashore that can sink ships, by day and where they reach, for either side', () => {
    const state = quiet()
    const dawn = first(START + 48 * HOUR, GUADALCANAL, false)
    const dusk = first(START + 48 * HOUR, GUADALCANAL, true)
    for (const [side, aircraft] of [['allies', 'sbd-3'], ['japan', 'g4m1']] as const) {
      state.estimates[side].groups = [group(GUADALCANAL, { battleship: 2 })]
      state.estimates[side].fields = {}
      const squadron = { ...createWar(world, '1942-06-08', 3).squadrons[0]!, side, aircraft, strength: 45, home: { baseId: 'tulagi' } }
      state.squadrons = [squadron]
      expect(weigh(state, world, proposal(24, { side, arrive: dawn }))).toMatchObject({ ourAir: 10, ours: 18, go: true })
      expect(weigh(state, world, proposal(8, { side, arrive: dusk }))).toMatchObject({ ours: 8, go: false, wantsShips: true })
      // Bombers that only drop bombs from a height, and those that don't reach, count for nothing.
      state.squadrons = [{ ...squadron, aircraft: 'b-17e' }]
      expect(weigh(state, world, proposal(24, { side, arrive: dawn })).ours).toBe(8)
      state.squadrons = [{ ...squadron, home: { baseId: 'pearl-harbor' } }]
      expect(weigh(state, world, proposal(24, { side, arrive: dawn })).ours).toBe(8)
    }
  })

  it('counts any number of merchantmen as one', () => {
    const state = quiet()
    const worth = (cargoShip: number): number => weigh(state, world, proposal(24, { ships: { cargoShip, destroyer: 4 } })).ours
    expect(worth(40)).toBe(worth(1))
  })

  it('counts carriers for nothing against a force there only in the dark', () => {
    const state = quiet()
    state.estimates.allies.groups = [group(destination(GUADALCANAL, 300, 60), { fleetCarrier: 2 })]
    const dusk = first(START + 48 * HOUR, GUADALCANAL, true)
    expect(weigh(state, world, proposal(8, { arrive: dusk })).theirs).toBe(0)
    const dawn = first(START + 48 * HOUR, GUADALCANAL, false)
    expect(weigh(state, world, proposal(8, { arrive: dawn })).theirs).toBe(20)
  })

  it('refuses transports an hour of daylight under a field believed in use, but not with fighters of its own there', () => {
    const state = createWar(world, '1942-06-08', 3)
    const fighter = structuredClone(state.squadrons.find(squadron => squadron.side === 'allies' && world.data.aircraft[squadron.aircraft]?.role === 'fighter')!)
    state.squadrons = []
    state.estimates.allies.groups = []
    state.estimates.allies.fields = { guadalcanal: { ...Object.values(state.estimates.allies.fields)[0], aircraft: 20, asOf: state.time } }
    const landing = proposal(24, { ships: { transport: 4, destroyer: 6 } })
    const held = weigh(state, world, landing)
    expect(held.daylightHours).toBeGreaterThan(0)
    expect(held).toMatchObject({ go: false, wantsAir: true, aircraft: 20 })
    state.squadrons = [{ ...fighter, home: { baseId: 'tulagi' }, strength: 12 }]
    expect(weigh(state, world, landing).go).toBe(true)
    state.squadrons[0]!.strength = 11
    expect(weigh(state, world, landing).go).toBe(false)
    // Nor is a dozen cover against more than twice as many: a hundred were not, for the convoy to Lae, against 336.
    state.squadrons[0]!.strength = 12
    state.estimates.allies.fields.guadalcanal!.aircraft = 24
    expect(weigh(state, world, landing).go).toBe(true)
    state.estimates.allies.fields.guadalcanal!.aircraft = 25
    expect(weigh(state, world, landing).go).toBe(false)
    // Fewer than a dozen aircraft do not hold the day, and stop nobody.
    state.squadrons = []
    state.estimates.allies.fields.guadalcanal!.aircraft = 11
    expect(weigh(state, world, landing).go).toBe(true)
    state.estimates.allies.fields.guadalcanal!.aircraft = 12
    expect(weigh(state, world, landing).go).toBe(false)
  })

  it('fears a field as far as the ship-killers seen from it reach, and less the further it is', () => {
    const state = quiet()
    const dawn = first(START + 24 * HOUR, GUADALCANAL, false)
    // At Rabaul, 561 miles off, for two days.
    const day = (): ReturnType<typeof weigh> => weigh(state, world, proposal(36, { arrive: dawn }))
    state.estimates.allies.fields = { rabaul: { aircraft: 40, asOf: state.time } }
    expect(day()).toMatchObject({ go: true, aircraft: 0, daylightHours: 0 })
    state.estimates.allies.fields.rabaul!.strikers = { aircraft: 27, asOf: state.time, reachNmi: 580 }
    const far = day()
    expect(far).toMatchObject({ go: false, wantsAir: true, aircraft: 27 })
    expect(far.daylightHours).toBeLessThan(15)
    state.estimates.allies.fields.rabaul!.strikers.reachNmi = 500
    expect(weigh(state, world, proposal(12, { arrive: dawn, from: GUADALCANAL })).daylightHours).toBe(0)
    // A night there costs little, however far they reach.
    state.estimates.allies.fields.rabaul!.strikers.reachNmi = 690
    expect(weigh(state, world, proposal(6, { arrive: first(START + 24 * HOUR, GUADALCANAL, true) + HOUR })).go).toBe(true)
    const shares = [100, 169, 200, 400, 580, 581].map(nmi => strikesAt(nmi, 580))
    expect(shares.slice(0, 2)).toEqual([1, 1])
    expect(shares.at(-1)).toBe(0)
    for (let index = 2; index < shares.length; index++) expect(shares[index]).toBeLessThan(shares[index - 1]!)
  })

  it('sets a carrier force\'s fighters against what ashore can sink ships, for either side', () => {
    for (const side of ['allies', 'japan'] as const) {
      const state = quiet()
      state.estimates.japan.groups = []
      const field = side === 'allies' ? 'tulagi' : 'suva'
      const place = destination(at(field), 180, 100)
      if (side === 'japan') state.estimates.japan.fields = {}
      const day = (killers: number | undefined, fighters: number, aircraft = 60): ReturnType<typeof weigh> => {
        state.estimates[side].fields = { [field]: { aircraft, asOf: state.time, ...(killers !== undefined && { strikers: { aircraft: killers, asOf: state.time, reachNmi: 500 } }) } }
        return weigh(state, world, proposal(48, { side, at: place, from: destination(place, 180, 200), ships: { fleetCarrier: 2, heavyCruiser: 2, destroyer: 6 }, carrierFighters: fighters }))
      }
      // Fighters ashore sink nothing, however many; those that can sink ships are stopped by the half of its fighters that stay.
      expect(day(30, 60, 300)).toMatchObject({ go: true, theirs: 0 })
      expect(day(60, 60)).toMatchObject({ go: false, wantsAir: true })
      expect(day(60, 60).ashore).toBeGreaterThan(0)
      expect(day(60, 120).ashore).toBeUndefined()
      // Enough of them outweigh the force itself, as as many aboard his carriers would.
      expect(day(300, 60, 300)).toMatchObject({ go: false, wantsShips: true })
      // Where no kind has been seen, any may be one that sinks ships.
      expect(day(undefined, 60, 60).ashore).toEqual(day(60, 60).ashore)
    }
  })

  it('weighs a way into port for the way alone', () => {
    const state = quiet()
    // Four cruisers a day and a half off would be there in the two days a landing lies off, and not before ships are in.
    state.estimates.allies.groups = [group(destination(GUADALCANAL, 300, 600), { heavyCruiser: 4 }, 'rabaul')]
    state.estimates.allies.fields = { tulagi: { aircraft: 1, asOf: state.time } }
    const from = destination(GUADALCANAL, 180, 200)
    const arrive = START + 14 * HOUR
    expect(weigh(state, world, proposal(48, { arrive })).theirs).toBe(12)
    expect(weigh(state, world, proposal(0, { arrive, way: [from, GUADALCANAL], stays: true })).theirs).toBe(0)
  })

  it('counts what lies by the way, not only what lies by the place', () => {
    const state = createWar(world, '1941-12-08', 3)
    state.squadrons = []
    // From Saigon to Victoria Point is across the neck of Malaya by a straight line, and past Singapore by sea.
    state.estimates.japan.groups = [group(at('singapore'), { battleship: 4 }, 'singapore')]
    state.estimates.japan.fields = { singapore: { aircraft: 1, asOf: state.time } }
    const [from, to] = [at('saigon'), at('victoria-point')]
    const way = wayOf(state, world, 'japan', from, to)
    const arrive = state.time + (lengthOf(way) / 12) * HOUR
    const convoy: Proposal = { side: 'japan', at: to, from, arrive, leave: arrive + HOUR, ships: { transport: 1 }, speedKnots: 12, risk: 'medium' }
    expect(weigh(state, world, convoy)).toMatchObject({ go: true, theirs: 0 })
    const by = weigh(state, world, { ...convoy, way })
    expect(by).toMatchObject({ go: false, wantsShips: true })
    expect(by.why).toContain('On its way the enemy is believed to have four battleships at Singapore')
  })

  it('counts fighters ashore as cover for transports near the beach, and for none of the way there', () => {
    for (const [side, fighter, field] of [['allies', 'p-38g', 'rabaul'], ['japan', 'a6m2', 'espiritu-santo']] as const) {
      const state = quiet()
      state.estimates[side].groups = []
      state.squadrons = [{ ...createWar(world, '1942-06-08', 3).squadrons[0]!, side, aircraft: fighter, strength: 60, home: { baseId: 'tulagi' } }]
      // It sails from 60 miles off his field, by day: the side's fighters have the radius, and are over nothing there.
      const from = destination(at(field), bearingDegrees(at(field), GUADALCANAL), 60)
      const go = (bombers: number, ships: Proposal['ships']): boolean => {
        state.estimates[side].fields = { [field]: { aircraft: bombers, strikers: { aircraft: bombers, reachNmi: 250, asOf: state.time }, asOf: state.time } }
        const arrive = first(START, from, false) + (distanceNmi(from, GUADALCANAL) / 12) * HOUR
        return weigh(state, world, proposal(24, { side, ships, speedKnots: 12, arrive, from, way: [from, GUADALCANAL] })).go
      }
      expect(go(80, { transport: 1 })).toBe(false)
      expect(go(80, { heavyCruiser: 2 })).toBe(true)
      // A few of his aircraft are not the danger that many are.
      expect(go(13, { transport: 1 })).toBe(true)
    }
  })

  it('counts fighters ashore as no cover for warships by themselves, but under the field they fly from', () => {
    for (const [side, fighter, field, home] of [['allies', 'p-38g', 'rabaul', 'tulagi'], ['japan', 'a6m2', 'espiritu-santo', 'tulagi']] as const) {
      const state = quiet()
      state.estimates[side].groups = []
      state.squadrons = [{ ...createWar(world, '1942-06-08', 3).squadrons[0]!, side, aircraft: fighter, strength: 60, home: { baseId: home } }]
      state.estimates[side].fields = { [field]: { aircraft: 80, strikers: { aircraft: 80, reachNmi: 600, asOf: state.time }, asOf: state.time } }
      // A day and a half where they lie, in reach of his ship-killers: a hundred miles from their own field, then over it.
      const go = (place: Position, ships: Proposal['ships']): boolean => weigh(state, world, proposal(36, { side, ships, at: place, from: place })).go
      const off = destination(at(home), bearingDegrees(at(home), at(field)), 100)
      expect(go(off, { destroyer: 4 })).toBe(false)
      expect(go(at(home), { destroyer: 4 })).toBe(true)
      expect(go(off, { destroyer: 4, transport: 1 })).toBe(true)
    }
  })

  it('counts the fighters of a force\'s own carriers as its cover on the way, where they leave too few to hold the day', () => {
    for (const [side, fighter, field] of [['allies', 'p-38g', 'rabaul'], ['japan', 'a6m2', 'espiritu-santo']] as const) {
      const state = quiet()
      state.estimates[side].groups = []
      state.squadrons = [{ ...createWar(world, '1942-06-08', 3).squadrons[0]!, side, aircraft: fighter, strength: 60, home: { baseId: 'tulagi' } }]
      state.estimates[side].fields = { [field]: { aircraft: 80, strikers: { aircraft: 80, reachNmi: 250, asOf: state.time }, asOf: state.time } }
      const from = destination(at(field), bearingDegrees(at(field), GUADALCANAL), 60)
      const arrive = first(START, from, false) + (distanceNmi(from, GUADALCANAL) / 12) * HOUR
      const go = (carrierFighters: number): boolean => weigh(state, world, proposal(24, { side, ships: { transport: 1, fleetCarrier: 4 }, carrierFighters, speedKnots: 12, arrive, from, way: [from, GUADALCANAL] })).go
      expect([go(0), go(40), go(150)]).toEqual([false, false, true])
    }
  })

  it('answers each risk order its own way', () => {
    const state = quiet()
    // Worth 8 against 8, then 10.
    const go = (types: PlacedGroup['types']): boolean[] => {
      state.estimates.allies.groups = [group(GUADALCANAL, types)]
      return (['low', 'medium', 'high'] as const).map(risk => weigh(state, world, proposal(24, { risk })).go)
    }
    expect(go({ heavyCruiser: 2, lightCruiser: 1 })).toEqual([false, true, true])
    expect(go({ heavyCruiser: 2, lightCruiser: 2 })).toEqual([false, false, true])
    expect(go({ heavyCruiser: 4 })).toEqual([false, false, false])
    expect([bolder('low'), bolder('medium'), bolder('high')]).toEqual(['medium', 'high', 'high'])
  })

  it('says what is believed there, where, and what each side is worth', () => {
    const state = quiet()
    state.estimates.allies.groups = [group(at('rabaul'), { heavyCruiser: 5 }, 'rabaul')]
    const { why } = weigh(state, world, proposal(48))
    expect(why).toContain('five heavy cruisers at Rabaul')
    expect(why).toContain('worth 15')
    expect(why).toContain('worth 8')
  })
})
