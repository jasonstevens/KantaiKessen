import { describe, expect, it } from 'vitest'
import type { Flight } from '../air/types.ts'
import { applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import type { ShipType } from '../data/schema.ts'
import type { Contact } from '../detect/contacts.ts'
import type { SimState } from '../state.ts'
import { createWar } from '../war/scenario.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { loadWorld } from '../world/testWorld.ts'
import { buildView } from '../view.ts'
import { afloat, baseFell, believedGarrison, believedStrength, dayOfEstimates, fieldsInUse, hourOfEstimates, listed, raidedFrom } from './estimate.ts'

const world = loadWorld()
const war = (scenario = '1942-06-08'): SimState => createWar(world, scenario, 3)
const at = (baseId: string): Position => ({ ...world.data.bases[baseId]!.position })

/** A report an Allied side holds, of ships by type. */
function report(state: SimState, position: Position, types: Partial<Record<ShipType, number>>, more: Partial<Contact> = {}): Contact {
  const contact: Contact = { id: state.nextId++, side: 'allies', taskForceId: -1, level: 'classified', by: 'visual', firstSeen: state.time, lastSeen: state.time, held: false, position, estimate: { count: Object.values(types).reduce((sum, count) => sum + count, 0), types }, ...more }
  state.contacts.push(contact)
  return contact
}

const claimed = (state: SimState, type: ShipType, grounds: 'claimed' | 'seen' = 'claimed', shipId?: string): void => {
  state.estimates.allies.claims.push({ id: state.nextId++, time: state.time, position: at('midway'), by: 'aircraft', of: shipId ?? '', type, grounds, ...(shipId && { shipId }) })
}

describe('the enemy\'s list', () => {
  const start = timeOfDate('1942-06-08')

  it('has the ships the scenario has in the theatre, whatever has become of them', () => {
    const state = war()
    const before = afloat(state, world, 'allies')
    expect(before.fleetCarrier).toBeGreaterThan(0)
    for (const ship of state.ships) if (ship.side === 'japan') ship.sunk = { time: state.time, position: at('truk'), how: 'Unseen' }
    expect(afloat(state, world, 'allies')).toEqual(before)
  })

  it('has a new ship from sixty days after she joins, and none from the day she leaves', () => {
    const joining = Object.values(world.data.ships).filter(ship => ship.navy === 'japan' && ship.whatIf === undefined && world.data.classes[ship.class]?.type === 'destroyer')
      .map(ship => timeOfDate(ship.joins?.date ?? ship.commissioned)).filter(time => time > start).sort((a, b) => a - b)
    const day = joining[0]! + 60 * SECONDS_PER_DAY
    const count = (time: number): number => listed(world.data, '1942-06-08', 'allies', time).destroyer ?? 0
    expect(count(day - SECONDS_PER_DAY)).toBeLessThan(count(day))
    const [, leaver] = Object.entries(world.data.ships).find(([id, ship]) => ship.leaves !== undefined && ship.navy !== 'japan' && timeOfDate(ship.leaves) > start + 90 * SECONDS_PER_DAY && world.data.scenarios['1942-06-08']!.ports.some(port => port.ships.includes(id)))!
    const type = world.data.classes[leaver.class]!.type
    const seen = (time: number): number => listed(world.data, '1942-06-08', 'japan', time)[type] ?? 0
    expect(seen(timeOfDate(leaver.leaves!))).toBeLessThanOrEqual(seen(timeOfDate(leaver.leaves!) - SECONDS_PER_DAY))
  })
})

describe('the staff\'s count of the enemy', () => {
  it('falls by each claim, and strikes the oldest it cannot bear', () => {
    const state = war()
    const all = afloat(state, world, 'allies').fleetCarrier!
    for (let each = 0; each < all; each++) claimed(state, 'fleetCarrier', each === 0 ? 'seen' : 'claimed')
    expect(afloat(state, world, 'allies').fleetCarrier).toBe(0)
    report(state, at('truk'), { fleetCarrier: 1 })
    dayOfEstimates(state, world, false)
    const { claims } = state.estimates.allies
    expect(claims.map(claim => claim.struck)).toEqual([undefined, 'count', ...Array.from({ length: all - 2 }, () => undefined)])
    expect(afloat(state, world, 'allies').fleetCarrier).toBe(1)
  })

  it('is changed at once by the player\'s word on a claim, which the count then leaves', () => {
    const state = war()
    state.human = 'allies'
    const all = afloat(state, world, 'allies').battleship!
    claimed(state, 'battleship')
    const { id } = state.estimates.allies.claims[0]!
    expect(applyCommand(state, world, 'allies', { type: 'JudgeClaim', claimId: id, believed: false })).toEqual({ ok: true })
    expect(afloat(state, world, 'allies').battleship).toBe(all)
    applyCommand(state, world, 'allies', { type: 'JudgeClaim', claimId: id, believed: true })
    expect(afloat(state, world, 'allies').battleship).toBe(all - 1)
    report(state, at('truk'), { battleship: all })
    dayOfEstimates(state, world, false)
    expect(state.estimates.allies.claims[0]!.struck).toBeUndefined()
    expect(applyCommand(state, world, 'japan', { type: 'JudgeClaim', claimId: id, believed: false }).ok).toBe(false)
  })
})

describe('where the staff places the enemy\'s heavy ships', () => {
  const total = (state: SimState, type: ShipType): number => state.estimates.allies.groups.reduce((sum, group) => sum + (group.types[type] ?? 0), 0)

  it('is where they were seen, then in the nearest port, and the rest shared among his fleet bases', () => {
    const state = war()
    const sea = destination(at('truk'), 90, 100)
    const contact = report(state, sea, { fleetCarrier: 2, destroyer: 4 })
    dayOfEstimates(state, world, false)
    const all = afloat(state, world, 'allies').fleetCarrier!
    expect(state.estimates.allies.groups.find(group => group.from === 'contact')).toMatchObject({ at: sea, types: { fleetCarrier: 2 } })
    expect(total(state, 'fleetCarrier')).toBeCloseTo(all)
    state.time += 24 * 3600
    dayOfEstimates(state, world, false)
    expect(state.estimates.allies.groups.find(group => group.from === 'lastSeen')).toMatchObject({ baseId: 'truk', types: { fleetCarrier: 2 }, asOf: contact.lastSeen })
    // Forgotten as a contact, his heavy ships are thought the likelier to use the port they were put to, and not all to be there.
    state.contacts = []
    dayOfEstimates(state, world, false)
    const { groups } = state.estimates.allies
    const carriers = (baseId: string): number => groups.find(group => group.baseId === baseId)?.types.fleetCarrier ?? 0
    const others = groups.filter(group => group.baseId !== 'truk')
    expect(groups.every(group => group.from === 'list')).toBe(true)
    expect(others.length).toBeGreaterThan(0)
    for (const group of others) expect(carriers('truk')).toBeGreaterThan(carriers(group.baseId!))
    expect(total(state, 'fleetCarrier')).toBeCloseTo(all)
  })

  it('is at sea where they passed, for a force seen far from any port, and nowhere in particular once it is forgotten', () => {
    const state = war()
    const heavies = (baseId: string): number => Object.values(state.estimates.allies.groups.find(group => group.baseId === baseId)?.types ?? {}).reduce((sum, count) => sum + count, 0)
    dayOfEstimates(state, world, false)
    const before = heavies('truk')
    const sea = destination(at('truk'), 90, 300)
    report(state, sea, { battleship: 4, fleetCarrier: 4, heavyCruiser: 4 })
    state.time += 24 * 3600
    dayOfEstimates(state, world, false)
    const [passing, ...more] = state.estimates.allies.groups.filter(group => group.from === 'lastSeen')
    expect(more).toEqual([])
    expect(passing).toMatchObject({ at: sea, types: { fleetCarrier: 4 } })
    expect(passing!.baseId).toBeUndefined()
    state.contacts = []
    dayOfEstimates(state, world, false)
    expect(heavies('truk')).toBeCloseTo(before)
  })

  it('draws no others to a port where some were seen to go, and counts those seen there twice once', () => {
    const state = war()
    const heavies = (): number => Object.values(state.estimates.allies.groups.find(group => group.baseId === 'truk')!.types).reduce((sum, count) => sum + count, 0)
    dayOfEstimates(state, world, false)
    const before = heavies()
    const seen = (contactId: number, days: number) => ({ baseId: 'truk', contactId, time: state.time - days * 24 * 3600, ships: 8 })
    state.estimates.allies.habits = [seen(-1, 3)]
    dayOfEstimates(state, world, false)
    const once = heavies()
    expect(once).toBeGreaterThan(before)
    expect(once - before).toBeLessThan(8)
    state.estimates.allies.habits = [seen(-1, 3), seen(-2, 6), seen(-3, 9)]
    dayOfEstimates(state, world, false)
    expect(heavies()).toBeCloseTo(once)
  })

  it('is no fleet base the side\'s own bombers reach in strength, while he has another for them', () => {
    const state = war('1941-12-08')
    state.squadrons = state.squadrons.filter(each => each.side === 'japan').slice(0, 1)
    const [squadron] = state.squadrons
    Object.assign(squadron!, { aircraft: 'g4m1', strength: 12, home: { baseId: 'saigon' } })
    const heavies = (baseId: string): number => (state.estimates.japan.groups.find(group => group.from === 'list' && group.baseId === baseId)?.types.battleship ?? 0)
    const all = (): number => state.estimates.japan.groups.reduce((sum, group) => sum + (group.types.battleship ?? 0), 0)
    squadron!.strength = 11
    dayOfEstimates(state, world, false)
    const before = all()
    expect(heavies('singapore')).toBeGreaterThan(0)
    squadron!.strength = 12
    dayOfEstimates(state, world, false)
    expect(heavies('singapore')).toBe(0)
    expect(all()).toBeCloseTo(before)
  })

  it('does not change when his ships move unseen', () => {
    const state = war()
    dayOfEstimates(state, world, false)
    const before = structuredClone(state.estimates.allies)
    for (const taskForce of state.taskForces) if (taskForce.side === 'japan') taskForce.position = at('midway')
    for (const ship of state.ships) if (ship.side === 'japan' && ship.base) ship.base = 'kwajalein'
    dayOfEstimates(state, world, false)
    expect(state.estimates.allies).toEqual(before)
  })

  it('puts his carriers where signals give an operation away', () => {
    const state = war()
    state.drawOut = { base: 'midway', time: state.time, known: true }
    dayOfEstimates(state, world, false)
    expect(state.estimates.allies.groups.find(group => group.from === 'signals')?.at).toEqual(at('midway'))
    expect(state.estimates.japan.groups.some(group => group.from === 'signals')).toBe(false)
  })
})

describe('what the staff believes holds a base', () => {
  it('is what the lists had there as the war opened, each man counted once', () => {
    const state = war('1941-12-08')
    for (const base of state.bases) {
      const { men } = believedGarrison(state, world, base.side === 'japan' ? 'allies' : 'japan', base.id)
      const there = Object.values(world.data.groundUnits).reduce((sum, unit) => sum + ((unit.stations.findLast(each => timeOfDate(each.from) <= state.startTime)?.base === base.id) ? unit.men : 0), 0)
      expect(men).toBeLessThanOrEqual(there)
    }
    const data = structuredClone(world.data)
    const [oldId, old] = Object.entries(data.groundUnits).find(([, unit]) => unit.navy === 'japan' && unit.stations[0]?.base === 'truk' && timeOfDate(unit.stations[0].from) <= state.startTime) ?? []
    if (oldId && old) {
      const before = believedGarrison(state, { ...world, data }, 'allies', 'truk').men
      data.groundUnits['formed-anew'] = { ...structuredClone(old), formedFrom: [oldId] }
      expect(believedGarrison(state, { ...world, data }, 'allies', 'truk').men).toBe(before)
    }
  })

  it('does not change for men landed unseen, and rises by six hundred a transport seen going in', () => {
    const state = war()
    const before = believedGarrison(state, world, 'allies', 'rabaul').men
    state.bases.find(base => base.id === 'rabaul')!.garrison.push({ unitId: 'unseen', men: 9000 })
    hourOfEstimates(state, world)
    dayOfEstimates(state, world)
    expect(believedGarrison(state, world, 'allies', 'rabaul').men).toBe(before)
    report(state, destination(at('rabaul'), 90, 10), { transport: 3, destroyer: 2 })
    hourOfEstimates(state, world)
    hourOfEstimates(state, world)
    expect(believedGarrison(state, world, 'allies', 'rabaul')).toMatchObject({ men: before + 1800, from: 'landingSeen' })
  })

  it('counts the men of transports at the last base they came to, and not at one they passed', () => {
    const state = war('1941-12-08')
    for (const id of ['vigan', 'lingayen']) state.estimates.allies.garrisons[id] = { men: 0, quality: 1, asOf: state.time, from: 'record' }
    for (const id of ['vigan', 'lingayen']) state.bases.find(base => base.id === id)!.side = 'japan'
    const seen = report(state, destination(at('vigan'), 270, 10), { transport: 5 })
    hourOfEstimates(state, world)
    expect(believedGarrison(state, world, 'allies', 'vigan').men).toBe(3000)
    seen.position = destination(at('lingayen'), 300, 10)
    hourOfEstimates(state, world)
    expect(believedGarrison(state, world, 'allies', 'vigan').men).toBe(0)
    expect(believedGarrison(state, world, 'allies', 'lingayen').men).toBe(3000)
    // Where a landing was made after they came, they are taken to have made it.
    state.bases.find(base => base.id === 'lingayen')!.taken = state.time
    seen.position = destination(at('vigan'), 270, 10)
    hourOfEstimates(state, world)
    expect(believedGarrison(state, world, 'allies', 'lingayen').men).toBe(3000)
  })

  it('comes nearer the truth each day by patrols, where a road leads there from a garrison of the side\'s', () => {
    for (const side of ['allies', 'japan'] as const) {
      const state = war('1941-12-08')
      const enemy = side === 'allies' ? 'japan' : 'allies'
      const [from, to, far] = ['lingayen', 'vigan', 'aparri'].map(id => state.bases.find(base => base.id === id)!) as [SimState['bases'][number], SimState['bases'][number], SimState['bases'][number]]
      Object.assign(from, { side, garrison: [{ unitId: 'some', men: 3000 }] })
      for (const base of [to, far]) {
        Object.assign(base, { side: enemy, garrison: [{ unitId: 'some', men: 1000 }] })
        state.estimates[side].garrisons[base.id] = { men: 5000, quality: 1, asOf: state.time, from: 'landingSeen' }
      }
      dayOfEstimates(state, world)
      expect(believedGarrison(state, world, side, 'vigan')).toMatchObject({ men: 4000, from: 'patrols' })
      expect(believedGarrison(state, world, side, 'aparri')).toMatchObject({ men: 5000, from: 'landingSeen' })
      from.garrison = []
      dayOfEstimates(state, world)
      expect(believedGarrison(state, world, side, 'vigan').men).toBe(4000)
    }
  })

  it('comes a quarter of the way to the truth with each day\'s fighting', () => {
    const state = war()
    const base = state.bases.find(each => each.id === 'rabaul')!
    base.garrison = [{ unitId: 'some', men: 1000 }]
    base.ashore = { side: 'allies', troops: [{ unitId: 'some', men: 5000 }], since: state.time, suppliesTons: 0 }
    state.estimates.allies.garrisons.rabaul = { men: 9000, quality: 1, asOf: state.time, from: 'record' }
    dayOfEstimates(state, world)
    expect(believedGarrison(state, world, 'allies', 'rabaul')).toMatchObject({ men: 7000, from: 'fought' })
    dayOfEstimates(state, world)
    expect(believedStrength(state, world, 'allies', 'rabaul')).toBe(5500)
    // The garrison's own staff learns of those ashore the same way: a thousand where none was seen to come.
    expect(state.estimates.japan.ashore.rabaul!.men).toBe(1000 + 1000 + 750)
  })

  it('is what was seen to go in, once a base is lost', () => {
    const state = war()
    const base = state.bases.find(each => each.id === 'midway')!
    report(state, destination(at('midway'), 90, 10), { transport: 2 })
    hourOfEstimates(state, world)
    baseFell(state, base, 'japan')
    expect(state.estimates.allies.garrisons.midway).toMatchObject({ men: 1200, from: 'landingSeen' })
  })
})

describe('the enemy\'s fields the staff believes in use', () => {
  it('are the scenario\'s as the war opens, and those his raids are put down to, until they are forgotten', () => {
    const state = war('1941-12-08')
    expect(fieldsInUse(state, 'allies').map(({ base }) => base.id)).toContain('takao')
    state.estimates.allies.fields = {}
    const squadron = state.squadrons.find(each => each.side === 'japan' && 'baseId' in each.home && world.data.aircraft[each.aircraft]!.radiusNmi > 400)!
    const place = destination(at('takao'), 180, 150)
    const raid = { side: 'japan', home: { baseId: 'saigon' }, parts: [{ squadronId: squadron.id, count: 27 }] } as unknown as Flight
    raidedFrom(state, world, 'allies', raid, 27, place)
    const [field] = fieldsInUse(state, 'allies')
    const near = state.bases.filter(base => base.side === 'japan' && world.data.bases[base.id]?.airfield).map(base => distanceNmi(at(base.id), place)).sort((a, b) => a - b)[0]!
    expect(field!.aircraft).toBe(27)
    expect(distanceNmi(at(field!.base.id), place)).toBeCloseTo(near)
    state.time += 14 * SECONDS_PER_DAY
    dayOfEstimates(state, world, false)
    expect(fieldsInUse(state, 'allies')).toEqual([])
    // One already believed in use is taken to have sent them, before an empty strip that is nearer.
    state.estimates.allies.fields = { saigon: { aircraft: 24, asOf: state.time } }
    const reach = world.data.aircraft[squadron.aircraft]!.radiusNmi
    raidedFrom(state, world, 'allies', raid, 27, destination(at('saigon'), 60, reach * 0.9))
    expect(fieldsInUse(state, 'allies')).toMatchObject([{ base: { id: 'saigon' }, aircraft: 27 }])
  })

  it('are known to hold ship-killers, and how far those reach, only once some have come from there', () => {
    const state = war('1941-12-08')
    expect(fieldsInUse(state, 'allies').every(field => field.strikers === undefined)).toBe(true)
    state.estimates.allies.fields = { saigon: { aircraft: 24, asOf: state.time } }
    const place = destination(at('saigon'), 180, 100)
    const raid = (aircraft: string): Flight => ({ side: 'japan', home: { baseId: 'saigon' }, parts: [{ squadronId: state.squadrons.find(each => each.aircraft === aircraft && 'baseId' in each.home)!.id, count: 20 }] }) as unknown as Flight
    raidedFrom(state, world, 'allies', raid('ki-21-ii'), 20, place)
    expect(state.estimates.allies.fields.saigon!.strikers).toBeUndefined()
    raidedFrom(state, world, 'allies', raid('g3m2'), 20, place)
    expect(state.estimates.allies.fields.saigon!.strikers).toEqual({ aircraft: 20, asOf: state.time, reachNmi: world.data.aircraft.g3m2!.radiusNmi })
    // Fighters go on coming from it, but the others are forgotten in their turn.
    state.time += 14 * SECONDS_PER_DAY
    state.estimates.allies.fields.saigon!.asOf = state.time
    dayOfEstimates(state, world, false)
    expect(state.estimates.allies.fields.saigon).toEqual({ aircraft: 24, asOf: state.time })
  })
})

describe('a side\'s view', () => {
  it('has its own staff\'s picture and never the other\'s', () => {
    const state = war()
    claimed(state, 'battleship', 'seen', 'haruna')
    dayOfEstimates(state, world, false)
    expect(buildView(state, world, 'allies').enemyFleet.claims[0]).toMatchObject({ name: 'Haruna' })
    expect(buildView(state, world, 'japan').enemyFleet.claims).toEqual([])
    expect(JSON.stringify(buildView(state, world, 'japan'))).not.toContain('"grounds"')
  })
})
