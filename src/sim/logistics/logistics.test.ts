import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeOfDate } from '../data/check.ts'
import { isUnnamed } from '../data/ships.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { addAirGroup, createWar, updateShips } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfCanal } from './canal.ts'
import { hourOfAtSea } from './atSea.ts'
import { dayOfConvoys, hourOfUnloading } from './convoy.ts'
import { classOf } from './fuel.ts'
import { hasStrip } from '../land/fields.ts'
import { SECONDS_PER_DAY, dayOfSupply, fieldsWork, hourOfPort, menOf, repairDays, settleCargo } from './supply.ts'

const world = loadWorld()

/** A war with nothing flying and no staff convoys unless a test sends them, so each test sees only what it does. */
function war(scenario = '1941-12-08', human: 'allies' | 'japan' = 'japan'): SimState {
  const state = createWar(world, scenario, 5)
  state.human = human
  state.squadrons = []
  return state
}

const baseOf = (state: SimState, id: string): SimState['bases'][number] => state.bases.find(base => base.id === id)!

describe('what a war opens with', () => {
  it('has merchant ships, flotillas and garrisons where they were, and none where the enemy has since come', () => {
    const first = war('1941-12-08')
    const second = war('1942-06-08')
    expect(baseOf(first, 'moji').shipping['japanese-freighter']).toBeGreaterThan(50)
    expect(first.flotillas.some(flotilla => flotilla.base === 'takao' && flotilla.craft === 'daihatsu')).toBe(true)
    expect(baseOf(first, 'rabaul').garrison.map(each => each.unitId)).toEqual(['lark-force-2-22nd-battalion'])
    expect(baseOf(second, 'rabaul').garrison.map(each => each.unitId)).toContain('ija-south-seas-detachment-144th-regiment')
    expect(second.bases.flatMap(base => base.garrison).some(each => each.unitId === 'lark-force-2-22nd-battalion')).toBe(false)
    expect(baseOf(first, 'tokuyama').oilTons).toBe(world.data.bases.tokuyama!.oil!.depotTons)
  })

  it('brings out each ship still to commission on her day, at her base, and a carrier with an air group', () => {
    const state = war('1942-06-08', 'allies')
    const direct = state.ships.find(ship => ship.elsewhere?.arrives && !ship.elsewhere.arrives.through && ship.side === 'allies')!
    const base = direct.elsewhere!.arrives!.base
    state.time = direct.elsewhere!.arrives!.time
    updateShips(state, world.data)
    expect(direct.base).toBe(base)
    // Essex came out through the Panama Canal (`canal.ts`): she comes onto the chart at Balboa, bound for Pearl Harbor.
    const essex = state.ships.find(ship => ship.id === 'essex')!
    expect(essex.elsewhere?.arrives).toMatchObject({ base: 'pearl-harbor', through: 'canal' })
    state.time = essex.elsewhere!.arrives!.time
    for (const ship of hourOfCanal(state, world)) addAirGroup(state, world.data, ship)
    expect(state.taskForces.find(taskForce => taskForce.shipIds.includes('essex'))?.mission).toEqual({ kind: 'retire', base: 'pearl-harbor' })
    const group = state.squadrons.filter(squadron => 'shipId' in squadron.home && squadron.home.shipId === 'essex')
    expect(group.reduce((sum, squadron) => sum + squadron.strength, 0)).toBeGreaterThan(80)
  })

  it('brings out a carrier that only ferried aircraft with no squadron of her own', () => {
    const state = war('1942-06-08', 'allies')
    const activity = state.ships.find(ship => ship.id === 'activity')!
    state.time = activity.elsewhere!.arrives!.time
    updateShips(state, world.data)
    expect(activity.base).toBe('trincomalee')
    expect(state.squadrons.some(squadron => 'shipId' in squadron.home && squadron.home.shipId === 'activity')).toBe(false)
  })
})

describe('a formation made from others', () => {
  const division = world.data.groundUnits['6th-marine-division']!
  const brigade = world.data.groundUnits['1st-provisional-marine-brigade']!
  const menIn = (state: SimState, unitId: string): number =>
    state.bases.flatMap(base => base.garrison).reduce((sum, each) => (each.unitId === unitId ? sum + each.men : sum), 0)

  /** The day the division comes, with the brigade at a base, both held by the Allies. */
  function dayOfDivision(at: string): SimState {
    const state = war('1942-06-08', 'allies')
    for (const id of [division.stations[0]!.base, at]) baseOf(state, id).side = 'allies'
    baseOf(state, at).garrison.push({ unitId: '1st-provisional-marine-brigade', men: brigade.men })
    state.time = timeOfDate(division.stations[0]!.from)
    dayOfSupply(state, world)
    return state
  }

  it('takes in their men where the war had them, and says so', () => {
    const state = dayOfDivision(brigade.stations[0]!.base)
    expect(menIn(state, '6th-marine-division')).toBe(division.men)
    expect(menIn(state, '1st-provisional-marine-brigade')).toBe(0)
    expect(state.messages.some(message => message.kind === 'reinforcementArrived' && message.detail === `${division.name}, with men of ${brigade.name},`)).toBe(true)
  })

  it('leaves those the player has shipped elsewhere, and comes without their men', () => {
    const state = dayOfDivision('pearl-harbor')
    expect(menIn(state, '1st-provisional-marine-brigade')).toBe(brigade.men)
    expect(menIn(state, '6th-marine-division')).toBe(division.men - brigade.men)
  })

  it('has a battalion\'s batteries where they had been sent, and the rest of it where it was: Midway on 8 June 1942', () => {
    const state = war('1942-06-08', 'allies')
    const midway = baseOf(state, 'midway').garrison
    expect(midway.reduce((sum, each) => sum + each.men, 0)).toBe(1700)
    const [battalion, batteries] = ['3rd-defense-battalion', '3rd-defense-battalion-midway-detachment'].map(id => world.data.groundUnits[id]!.men) as [number, number]
    expect(midway.find(each => each.unitId === '3rd-defense-battalion-midway-detachment')?.men).toBe(batteries)
    expect(baseOf(state, 'pearl-harbor').garrison.find(each => each.unitId === '3rd-defense-battalion')?.men).toBe(battalion - batteries)
  })
})

describe('convoys and cargo', () => {
  it('take merchant ships out of those lying at a base, load them from its stocks, and put both ashore where they enter port', () => {
    const state = war()
    const opened = state.ships.map(ship => ship.id)
    const from = baseOf(state, 'tokuyama')
    const tankers = from.shipping['japanese-tanker']!
    const oil = from.oilTons
    expect(applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'tokuyama', shipIds: [], name: 'Oil for Kure', loading: { merchants: { 'japanese-tanker': 3 }, oilTons: 1e9 } })).toEqual({ ok: true })
    const convoy = state.taskForces.find(taskForce => taskForce.name === 'Oil for Kure')!
    expect(convoy.shipIds.every(isUnnamed)).toBe(true)
    expect(convoy.cargo?.oilTons).toBe(30_000)
    expect(from.shipping['japanese-tanker']).toBe(tankers - 3)
    expect(from.oilTons).toBe(oil - 30_000)
    // One is sunk on the way, and takes her oil with her.
    state.ships.find(ship => ship.id === convoy.shipIds[0])!.sunk = { time: state.time, position: convoy.position, how: 'Torpedoed' }
    settleCargo(state, world.data, convoy)
    expect(convoy.cargo?.oilTons).toBeCloseTo(20_000)
    const kure = baseOf(state, 'kure')
    const before = kure.oilTons
    const lying = kure.shipping['japanese-tanker'] ?? 0
    convoy.position = { ...world.data.bases.kure!.position }
    // It lies off while the oil is pumped ashore, a thousand tons an hour, and then goes in.
    expect(applyCommand(state, world, 'japan', { type: 'EnterPort', taskForceId: convoy.id, base: 'kure' })).toMatchObject({ ok: true, warning: expect.stringContaining('about 20 hours') })
    for (let hour = 0; hour < 19; hour++) hourOfUnloading(state, world)
    expect(state.taskForces).toContain(convoy)
    hourOfUnloading(state, world)
    expect(state.taskForces).not.toContain(convoy)
    expect(kure.oilTons).toBeCloseTo(before + 20_000)
    expect(kure.shipping['japanese-tanker']).toBe(lying + 2)
    // The convoy's are gone from the war's ships; those the war opened with at sea are still there.
    const forces = new Set(opened)
    expect(state.ships.filter(ship => isUnnamed(ship.id) && !ship.sunk && !forces.has(ship.id))).toEqual([])
  })

  it('keep their cargo when ships are detached or two task forces join', () => {
    const state = war()
    expect(applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'tokuyama', shipIds: [], name: 'Oil', loading: { merchants: { 'japanese-tanker': 3 }, oilTons: 1e9 } })).toEqual({ ok: true })
    const convoy = state.taskForces.find(taskForce => taskForce.name === 'Oil')!
    const all = convoy.cargo!.oilTons
    expect(applyCommand(state, world, 'japan', { type: 'DetachShips', taskForceId: convoy.id, shipIds: [convoy.shipIds[0]!], name: 'One tanker' })).toEqual({ ok: true })
    const one = state.taskForces.find(taskForce => taskForce.name === 'One tanker')!
    expect(one.cargo?.oilTons).toBeCloseTo(all / 3)
    expect(convoy.cargo?.oilTons).toBeCloseTo((all * 2) / 3)
    expect(convoy.cargo!.capacity.oilTons + one.cargo!.capacity.oilTons).toBeCloseTo(all)
    expect(applyCommand(state, world, 'japan', { type: 'JoinTaskForce', taskForceId: one.id, intoId: convoy.id })).toEqual({ ok: true })
    expect(convoy.cargo?.oilTons).toBeCloseTo(all)
    expect(convoy.cargo?.capacity.oilTons).toBeCloseTo(all)
    expect(state.taskForces).not.toContain(one)
  })

  it('refuse more ships than lie there, and troops there is no room for', () => {
    const state = war()
    expect(applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'tokuyama', shipIds: [], name: 'Too many', loading: { merchants: { 'japanese-tanker': 999 } } })).toEqual({ ok: false, reason: 'There are not that many merchant ships of that class there.' })
    const order = applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'palau', shipIds: [], name: 'No room', loading: { merchants: { 'japanese-transport': 1 }, units: ['ija-sakaguchi-detachment-56th-infantry-group'] } })
    expect(order).toEqual({ ok: false, reason: `There is room for 2,500 men, and those troops are ${world.data.groundUnits['ija-sakaguchi-detachment-56th-infantry-group']!.men.toLocaleString('en-GB')}.` })
    expect(baseOf(state, 'palau').garrison.some(each => each.unitId === 'ija-sakaguchi-detachment-56th-infantry-group')).toBe(true)
  })

  it('are sent by the staff to a base being fought for, but not onto beaches under fire, nor by day where stores go in by night', () => {
    const sent = (men: number, runs = false): boolean => {
      const state = war('1941-12-08', 'allies')
      const truk = baseOf(state, 'truk')
      truk.oilTons = 0
      for (const base of state.bases) if (base !== truk) Object.assign(base, { suppliesTons: 1e7, oilTons: Math.max(base.oilTons, 1e6) })
      const unitId = Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === 'unitedStates')!
      truk.ashore = { side: 'allies', troops: [{ unitId, men }], since: state.time, suppliesTons: 100 }
      if (runs) state.contests.push({ side: 'japan', base: 'truk', since: state.time, runs: true } as SimState['contests'][number])
      dayOfConvoys(state, world)
      return state.taskForces.some(taskForce => taskForce.convoy?.to === 'truk')
    }
    expect(sent(20)).toBe(true)
    expect(sent(50_000)).toBe(false)
    expect(sent(20, true)).toBe(false)
  })

  it('that take men away from an attack ashore are no loss to it', () => {
    const state = war()
    const palau = baseOf(state, 'palau')
    const men = menOf(palau.garrison)
    palau.defence = { began: men }
    const unit = palau.garrison[0]!
    expect(applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'palau', shipIds: [], name: 'Away', loading: { merchants: { 'japanese-transport': Math.ceil(unit.men / 2500) }, units: [unit.unitId] } })).toEqual({ ok: true })
    expect(palau.defence.began).toBeCloseTo(menOf(palau.garrison))
  })

  it('are sent by the staff to a base that has run short, unload there, and come home', () => {
    const state = war('1941-12-08', 'allies')
    const truk = baseOf(state, 'truk')
    truk.oilTons = 0
    // Only Truk is short, so only Truk is sent to.
    for (const base of state.bases) if (base !== truk) base.suppliesTons = 1e7
    state.time = Math.ceil(state.time / SECONDS_PER_DAY) * SECONDS_PER_DAY
    dayOfConvoys(state, world)
    const convoy = state.taskForces.find(taskForce => taskForce.convoy?.to === 'truk')!
    expect(convoy.cargo!.oilTons).toBeGreaterThan(10_000)
    const home = convoy.convoy!.from
    const ships = convoy.shipIds.length
    const classId = convoy.shipIds[0]!.split('~')[0]!
    const left = baseOf(state, home).shipping[classId]!
    // The staff has sent the one convoy; the rest of its work is left undone, to follow this one.
    state.human = 'japan'
    state.staff.convoys = false
    for (const base of state.bases) base.oilTons = Math.max(base.oilTons, base === truk ? 0 : 1e7)
    for (let day = 0; day < 30 && !state.messages.some(message => message.kind === 'convoyArrived' && message.baseId === 'truk'); day++) advanceSeconds(state, world, SECONDS_PER_DAY)
    expect(truk.oilTons).toBeGreaterThan(10_000)
    for (let day = 0; day < 30 && state.taskForces.includes(convoy); day++) advanceSeconds(state, world, SECONDS_PER_DAY)
    expect(state.taskForces.some(taskForce => taskForce.id === convoy.id)).toBe(false)
    expect(baseOf(state, home).shipping[classId]).toBe(left + ships)
  }, 120_000)
})

describe('a base\'s stocks', () => {
  it('fill a ship\'s tanks and magazines while there is oil and there are supplies, and not when there are none', () => {
    const state = war()
    const kure = baseOf(state, 'kure')
    const ship = state.ships.find(each => each.base === 'kure' && !each.laidUp && classOf(world.data, each.id)!.fuel.tons > 400)!
    ship.fuelTons = 100
    ship.rounds = [0]
    kure.oilTons = 0
    kure.suppliesTons = 0
    hourOfPort(state, world.data)
    expect(ship.fuelTons).toBe(100)
    expect(ship.rounds).toEqual([0])
    kure.oilTons = 250
    kure.suppliesTons = 10_000
    hourOfPort(state, world.data)
    expect(ship.fuelTons).toBe(350)
    expect(kure.oilTons).toBe(0)
    expect(ship.rounds).toBeUndefined()
    expect(kure.suppliesTons).toBeLessThan(10_000)
  })

  it('grow by what a field or a hinterland gives, feed the garrison, and leave it to starve when nothing comes', () => {
    const state = war('1942-06-08')
    const palembang = baseOf(state, 'palembang')
    const oil = palembang.oilTons
    const rabaul = baseOf(state, 'rabaul')
    const men = menOf(rabaul.garrison)
    rabaul.suppliesTons = 0
    state.time = Math.ceil(state.time / SECONDS_PER_DAY) * SECONDS_PER_DAY
    state.staff.convoys = false
    dayOfSupply(state, world)
    expect(palembang.oilTons).toBe(oil + world.data.bases.palembang!.oil!.perDay! * fieldsWork(state, world.data.bases.palembang!, palembang))
    expect(menOf(rabaul.garrison)).toBeLessThan(men)
    const truk = baseOf(state, 'truk')
    const supplies = truk.suppliesTons
    dayOfSupply(state, world)
    expect(truk.suppliesTons).toBeLessThan(supplies)
  })

  it('build a field where there is a site, men and supplies, in the days it takes and not before its day', () => {
    // The day's work of `land/fields.ts` (`doc/bases-design.md`, 4.7), in place of a side's flat 30 or 60 days.
    const state = war('1942-06-08')
    const base = baseOf(state, 'guadalcanal')
    expect(hasStrip(base)).toBe(false)
    base.garrison.push({ unitId: 'kure-3rd-special-naval-landing-force', men: 1000 })
    base.suppliesTons = 50_000
    const day = (date: string): void => {
      while (state.time < timeOfDate(date)) {
        state.time += SECONDS_PER_DAY
        dayOfSupply(state, world)
      }
    }
    state.time = timeOfDate('1942-06-09')
    day('1942-08-19')
    expect(hasStrip(base)).toBe(false)
    day('1942-08-20')
    expect(hasStrip(base)).toBe(true)
    expect(state.messages.some(message => message.kind === 'airfieldBuilt' && message.baseId === 'guadalcanal')).toBe(true)
  })
})

describe('repairs and fuelling at sea', () => {
  it('take a damaged ship in hand when she enters port, for longer the worse she is hit and the smaller the port', () => {
    const state = war()
    const ship = state.ships.find(each => each.id === 'haruna')!
    const damage = { flood: [], breach: [], leak: [], riddled: [], riddledPort: [], torn: {}, tunnel: [], boundary: [], risersCut: {}, smokedOut: [], readings: [], fireWaterTons: 0, girder: [], fire: [], burnt: [], heat: [], systems: [], deliberate: [], shut: [], parties: [], crewLost: 0, shellHits: 4, torpedoHits: 1, bombHits: 0, bombsInside: 0, opened: 1, drowned: [], list: 0, trimM: 0, floodTons: 0, decisions: [], declined: [], jettisoned: false, log: [] }
    ship.damage = damage
    const yard = repairDays(state, world, ship, 'kure')
    // A hold laid open by a torpedo is three months' work and more: La Vallette's was 114 days, New Orleans's about 120.
    expect(yard).toBeGreaterThan(90)
    expect(yard).toBeLessThan(120)
    expect(repairDays(state, world, ship, 'truk')).toBeGreaterThanOrEqual(yard)
    expect(repairDays(state, world, ship, 'jaluit')).toBe(365)
    ship.damage = { ...damage, torpedoHits: 3, opened: 3 }
    expect(repairDays(state, world, ship, 'kure')).toBeGreaterThan(yard)
  })

  it('pass oil from an oiler\'s cargo to the ships in company that are low', () => {
    const state = war('1941-12-08', 'allies')
    const ships = ['neosho', 'enterprise'].map(id => state.ships.find(ship => ship.id === id)!)
    for (const ship of ships) {
      delete ship.taskForceId
      ship.base = 'pearl-harbor'
    }
    for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => !ships.some(ship => ship.id === id))
    expect(applyCommand(state, world, 'allies', { type: 'FormTaskForce', base: 'pearl-harbor', shipIds: ships.map(ship => ship.id), name: 'Fuelling group', loading: { oilTons: 10_000 } })).toEqual({ ok: true })
    const group = state.taskForces.find(taskForce => taskForce.name === 'Fuelling group')!
    group.speedKnots = 10
    const carrier = ships[1]!
    carrier.fuelTons = 1000
    hourOfAtSea(state, world)
    expect(carrier.fuelTons).toBe(1150)
    expect(group.cargo!.oilTons).toBe(9850)
    expect(timeOfDate('1942-01-01')).toBeGreaterThan(state.time)
  })
})
