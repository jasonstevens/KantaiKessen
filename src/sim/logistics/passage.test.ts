import { describe, expect, it } from 'vitest'
import { hourOfSendingOn, threatTo } from '../ai/sendOn.ts'
import { ensureDamage, modelOf, openToSea } from '../combat/damage/state.ts'
import { applyCommand } from '../command.ts'
import { capture } from '../land/invasion.ts'
import type { ShipDamage, ShipState, SimState } from '../state.ts'
import { buildView } from '../view.ts'
import { createWar, updateShips } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { formTaskForce } from './convoy.ts'
import { classOf } from './fuel.ts'
import { CLOSE_UP_DAYS, hourOfPatching, passageOffered, patchDays, steams } from './passage.ts'
import { lightAt } from '../world/sky.ts'
import { SECONDS_PER_DAY, dock, repairDays } from './supply.ts'

const world = loadWorld()

function war(human: 'allies' | 'japan' = 'allies'): SimState {
  const state = createWar(world, '1941-12-08', 5)
  state.human = human
  state.squadrons = []
  return state
}

/** A ship put in port as she came in: a hold open to the sea and whatever else is wrong with her. */
function hurt(state: SimState, id: string, base: string, more: (damage: ShipDamage) => void = () => {}): ShipState {
  const ship = state.ships.find(each => each.id === id)!
  for (const force of state.taskForces) force.shipIds = force.shipIds.filter(each => each !== id)
  state.taskForces = state.taskForces.filter(force => force.shipIds.length > 0)
  for (const key of ['taskForceId', 'laidUp', 'elsewhere', 'settled'] as const) delete ship[key]
  ship.base = base
  const damage = ensureDamage(ship, modelOf(world.data, id)!.model)
  openToSea(damage, 0, 5)
  more(damage)
  dock(state, world, ship, base)
  return ship
}

/** So many days go by for the ships in port, an hour at a time. */
function days(state: SimState, count: number): void {
  for (let hour = 0; hour < count * 24; hour++) {
    state.time += 3600
    hourOfPatching(state, world)
    updateShips(state, world.data)
  }
}

const order = (state: SimState, id: string, patch: boolean) => applyCommand(state, world, 'allies', { type: 'PatchShip', shipId: id, patch })

describe('a damaged ship patched for passage', () => {
  it('is ready in days where the mending takes months, slow, and with the work still owed', () => {
    const state = war()
    const ship = hurt(state, 'marblehead', 'surabaya')
    const whole = (ship.laidUp!.until - state.time) / SECONDS_PER_DAY
    expect(whole).toBeGreaterThan(60)
    expect(order(state, ship.id, true)).toEqual({ ok: true })
    days(state, 6)
    expect(ship.laidUp).toBeUndefined()
    expect(state.messages.filter(message => message.kind === 'shipPatched')).toMatchObject([{ shipId: 'marblehead', baseId: 'surabaya' }])
    expect(ship.damage!.patched).toBeDefined()
    expect(ship.damage!.breach.every(area => area === 0)).toBe(true)
    // A patch mends nothing for good.
    expect(repairDays(state, world, ship, 'surabaya')).toBe(whole)
    const force = formTaskForce(state, world, 'allies', 'surabaya', [ship], 'Marblehead')
    if (typeof force === 'string') throw new Error(force)
    expect(buildView(state, world, 'allies').taskForces.find(each => each.id === force.id)!.maxSpeedKnots).toBe(12)
    expect(applyCommand(state, world, 'allies', { type: 'SetSpeed', taskForceId: force.id, knots: 25 }).ok).toBe(false)
  })

  it('leaves a thrown shaft stopped and its engines dead, with the tunnel it opened shut', () => {
    const state = war()
    const { model } = modelOf(world.data, 'houston')!
    const room = model.compartments.find(each => each.kind === 'engineRoom')!
    const ship = hurt(state, 'houston', 'surabaya', damage => {
      openToSea(damage, room.index, 0.5)
      damage.tunnel.push(room.index)
      for (const system of model.systems) if (system.kind === 'turbine' && system.compartment === room.index) damage.systems[system.index] = 0
    })
    order(state, ship.id, true)
    days(state, 8)
    expect(ship.damage!.patched).toBeDefined()
    expect(ship.damage!.tunnel).toEqual([])
    expect(ship.damage!.breach[room.index]).toBe(0)
    expect(model.systems.filter(each => each.kind === 'turbine' && each.compartment === room.index).every(each => ship.damage!.systems[each.index] === 0)).toBe(true)
    // The other shafts take her home.
    expect(steams(world, ship)).toBe(true)
  })

  it('takes longer the worse she is hurt, and longer at a bare anchorage than with a repair ship there', () => {
    const state = war()
    const ship = hurt(state, 'marblehead', 'surabaya')
    const { damage } = ship.repair!
    const plain = patchDays(state, world, ship, damage, 'surabaya')
    expect(patchDays(state, world, ship, { ...damage, ends: { bow: 1 } }, 'surabaya')).toBeGreaterThan(plain)
    expect(patchDays(state, world, ship, { ...damage, ends: { bow: 1 } }, 'tulagi')).toBeGreaterThan(patchDays(state, world, ship, { ...damage, ends: { bow: 1 } }, 'surabaya'))
    const helper = state.ships.find(each => classOf(world.data, each.id)?.type === 'repairShip' && each.side === 'allies')!
    helper.base = 'tulagi'
    delete helper.laidUp
    delete helper.elsewhere
    expect(patchDays(state, world, ship, { ...damage, ends: { bow: 1 } }, 'tulagi')).toBe(patchDays(state, world, ship, { ...damage, ends: { bow: 1 } }, 'surabaya'))
  })

  it('must be closed up again once the yard has opened her, for as long as that has gone on and a week at most', () => {
    const state = war()
    const ship = hurt(state, 'marblehead', 'surabaya')
    days(state, 40)
    const offer = passageOffered(state, world, ship)
    if ('refused' in offer) throw new Error(offer.refused)
    expect((offer.ready - state.time) / SECONDS_PER_DAY).toBeCloseTo(CLOSE_UP_DAYS, 0)
    order(state, ship.id, true)
    days(state, 8)
    // The month's work done on her is to her credit.
    expect(ship.damage!.owed!.days).toBeLessThan(90 * 0.8)
  })

  it('can be given back to the yard, losing nothing while the patch would have come first anyway', () => {
    const state = war()
    const ship = hurt(state, 'marblehead', 'surabaya')
    const { until } = ship.laidUp!
    order(state, ship.id, true)
    days(state, 1)
    expect(order(state, ship.id, false)).toEqual({ ok: true })
    expect(ship.laidUp).toEqual({ until, why: 'Under repair' })
    expect(order(state, ship.id, false).ok).toBe(false)
  })

  it('is refused with a reason for one that is being rebuilt, aground, not laid up, or as soon mended', () => {
    const state = war()
    expect(order(state, 'nevada', true)).toMatchObject({ ok: false, reason: 'She is aground.' })
    expect(order(state, 'houston', true)).toMatchObject({ ok: false, reason: 'She is not laid up.' })
    const ship = hurt(state, 'marblehead', 'surabaya')
    ship.laidUp!.until = state.time + SECONDS_PER_DAY
    expect(order(state, ship.id, true)).toMatchObject({ ok: false, reason: 'She will be mended as soon as she could be patched.' })
  })

  it('goes in tow if she was in pieces for a long refit, as Vendetta was from Singapore', () => {
    const state = war()
    const ship = state.ships.find(each => each.id === 'vendetta')!
    expect(passageOffered(state, world, ship)).toMatchObject({ knots: 0 })
    expect(order(state, ship.id, true)).toEqual({ ok: true })
    days(state, CLOSE_UP_DAYS + 0.1)
    expect(ship.damage!.patched).toBeDefined()
    expect(steams(world, ship)).toBe(false)
  })

  it('goes in tow when she can\'t steam, and not without a ship to tow her', () => {
    const state = war()
    const model = modelOf(world.data, 'marblehead')!.model
    const ship = hurt(state, 'marblehead', 'surabaya', damage => {
      for (const system of model.systems) if (system.kind === 'boiler') damage.systems[system.index] = 0
    })
    order(state, ship.id, true)
    days(state, 8)
    expect(steams(world, ship)).toBe(false)
    expect(formTaskForce(state, world, 'allies', 'surabaya', [ship], 'Marblehead')).toMatch(/can't steam/)
    const tower = state.ships.find(each => each.id === 'houston')!
    delete tower.taskForceId
    tower.base = 'surabaya'
    const force = formTaskForce(state, world, 'allies', 'surabaya', [ship, tower], 'Marblehead')
    if (typeof force === 'string') throw new Error(force)
    expect(force.tows).toEqual([{ shipId: 'marblehead', byId: 'houston', speedKnots: 8, disabled: true }])
    expect(force.speedKnots).toBeLessThanOrEqual(8)
  })

  it('is hit again in port: the new damage is taken in hand on top of the old once the fires are out', () => {
    const state = war()
    const ship = hurt(state, 'marblehead', 'surabaya')
    const before = ship.laidUp!.until
    ensureDamage(ship, modelOf(world.data, ship.id)!.model).bombsInside = 2
    ship.damage!.toldHit = state.time
    days(state, 0.5)
    expect(ship.damage).toBeUndefined()
    expect(ship.laidUp!.until).toBeGreaterThan(before)
    const fit = state.ships.find(each => each.id === 'pope')!
    delete fit.taskForceId
    fit.base = 'surabaya'
    ensureDamage(fit, modelOf(world.data, fit.id)!.model).bombsInside = 1
    days(state, 0.1)
    expect(fit.laidUp?.why).toBe('Under repair')
  })
})

describe('a port that falls', () => {
  const fall = (state: SimState): void => capture(state, world, state.bases.find(base => base.id === 'surabaya')!, 'japan', [{ unitId: 'ija-48th-division', men: 5000 }])

  it('loses the ships the yard has opened up, and not one only just come in that can steam', () => {
    const state = war()
    const opened = hurt(state, 'marblehead', 'surabaya')
    days(state, 20)
    const arrived = hurt(state, 'houston', 'surabaya')
    fall(state)
    expect(opened.sunk?.how).toContain('Scuttled')
    expect(arrived.sunk).toBeUndefined()
    expect(arrived.taskForceId).toBeDefined()
    // Her holes are as they were.
    expect(arrived.damage?.breach[0]).toBe(5)
  })

  it('has its damaged ships patched and sent on by the staff before it does, on either side', () => {
    const state = war('japan')
    const ship = hurt(state, 'marblehead', 'surabaya')
    const base = state.bases.find(each => each.id === 'surabaya')!
    base.ashore = { side: 'japan', troops: [{ unitId: 'ija-48th-division', men: 1000 }], since: state.time, suppliesTons: 100 }
    state.estimates.allies.ashore.surabaya = { men: 200_000, quality: 1, asOf: state.time, from: 'landingSeen' }
    expect(threatTo(state, world, 'allies', base)).toBe('falling')
    for (let hour = 0; hour < 8 * 24 && ship.taskForceId === undefined; hour++) {
      state.time += 3600
      hourOfPatching(state, world)
      updateShips(state, world.data)
      hourOfSendingOn(state, world)
    }
    const force = state.taskForces.find(each => each.id === ship.taskForceId)
    expect(force?.mission?.kind).toBe('retire')
  })

  it('is left for one under his aircraft where there is no better in reach', () => {
    const state = war('japan')
    const base = state.bases.find(each => each.id === 'manila')!
    base.ashore = { side: 'japan', troops: [{ unitId: 'ija-48th-division', men: 1000 }], since: state.time, suppliesTons: 100 }
    state.estimates.allies.ashore.manila = { men: 200_000, quality: 1, asOf: state.time, from: 'landingSeen' }
    // Only Cebu is left to the side, with sixty of his aircraft across the strait at Iloilo.
    state.estimates.allies.fields.iloilo = { aircraft: 60, asOf: state.time, strikers: { aircraft: 40, asOf: state.time, reachNmi: 400 } }
    for (const other of state.bases) if (other.side === 'allies' && other.id !== 'manila' && other.id !== 'cebu') other.side = 'japan'
    const ship = state.ships.find(each => each.id === 'pope')!
    for (const force of state.taskForces) force.shipIds = force.shipIds.filter(each => each !== ship.id)
    state.taskForces = state.taskForces.filter(force => force.shipIds.length > 0)
    for (const key of ['taskForceId', 'laidUp', 'elsewhere'] as const) delete ship[key]
    ship.base = 'manila'
    expect(threatTo(state, world, 'allies', state.bases.find(each => each.id === 'cebu')!)).toBe('air')
    for (let hour = 0; hour < 24 && ship.taskForceId === undefined; hour++) {
      state.time += 3600
      hourOfSendingOn(state, world)
    }
    expect(state.taskForces.find(each => each.id === ship.taskForceId)?.mission).toMatchObject({ kind: 'retire', base: 'cebu' })
  })

  it('under his aircraft, with no fighters over it, sends a ship on that would lie in their reach longer than the way out does', () => {
    const state = war('japan')
    const ship = hurt(state, 'marblehead', 'surabaya')
    state.estimates.allies.groups = []
    state.bases.find(each => each.id === 'makassar')!.side = 'japan'
    state.estimates.allies.fields.makassar = { aircraft: 60, asOf: state.time, strikers: { aircraft: 40, asOf: state.time, reachNmi: 500 } }
    expect(threatTo(state, world, 'allies', state.bases.find(each => each.id === 'surabaya')!)).toBe('air')
    for (let hour = 0; hour < 8 * 24 && ship.taskForceId === undefined; hour++) {
      state.time += 3600
      state.estimates.allies.fields.makassar.asOf = state.time
      hourOfPatching(state, world)
      hourOfSendingOn(state, world)
    }
    const force = state.taskForces.find(each => each.id === ship.taskForceId)
    expect(force?.mission?.kind).toBe('retire')
    // She goes as it gets dark, as Seadragon left Manila Bay.
    expect(lightAt(state.time + 3600, world.data.bases.surabaya!.position).daylight).toBeLessThan(0.5)
  })

  it('does not send a carrier on by herself: she waits for a destroyer or escort to go with her', () => {
    const state = war('japan')
    const ship = hurt(state, 'enterprise', 'surabaya')
    const base = state.bases.find(each => each.id === 'surabaya')!
    base.oilTons = 50_000
    state.estimates.allies.groups = []
    state.bases.find(each => each.id === 'makassar')!.side = 'japan'
    for (const other of state.ships) if (other.base === 'surabaya' && other !== ship) other.sunk = { time: state.time, position: { lat: 0, lon: 0 }, how: 'Test' }
    const wait = (): void => {
      for (let hour = 0; hour < 8 * 24 && ship.taskForceId === undefined; hour++) {
        state.time += 3600
        state.estimates.allies.fields.makassar = { aircraft: 60, asOf: state.time, strikers: { aircraft: 40, asOf: state.time, reachNmi: 500 } }
        hourOfPatching(state, world)
        hourOfSendingOn(state, world)
      }
    }
    wait()
    expect(ship.damage?.patched).toBeDefined()
    expect(ship.taskForceId).toBeUndefined()
    const pope = state.ships.find(each => each.id === 'pope')!
    for (const force of state.taskForces) force.shipIds = force.shipIds.filter(each => each !== 'pope')
    for (const key of ['taskForceId', 'laidUp', 'elsewhere', 'sunk'] as const) delete pope[key]
    pope.base = 'surabaya'
    pope.fuelTons = 300
    wait()
    expect(state.taskForces.find(each => each.id === ship.taskForceId)?.shipIds.toSorted()).toEqual(['enterprise', 'pope'])
  })

  it('leaves the player\'s ships to the player, unless the staff runs their operations', () => {
    const state = war('allies')
    const ship = hurt(state, 'marblehead', 'surabaya')
    state.estimates.allies.ashore.surabaya = { men: 200_000, quality: 1, asOf: state.time, from: 'landingSeen' }
    state.bases.find(each => each.id === 'surabaya')!.ashore = { side: 'japan', troops: [{ unitId: 'ija-48th-division', men: 1000 }], since: state.time, suppliesTons: 100 }
    state.time -= state.time % 10_800
    hourOfSendingOn(state, world)
    expect(ship.passage).toBeUndefined()
  })
})

describe('the days of repair shown before an order', () => {
  it('are those a yard then takes, and the ways to mend her those the staff reckons with', () => {
    const state = war()
    const ship = hurt(state, 'marblehead', 'surabaya')
    const before = JSON.stringify(state)
    const shown = buildView(state, world, 'allies').bases.find(base => base.id === 'surabaya')!.ships.find(each => each.id === 'marblehead')!.passage!
    // Looking changes nothing in the war.
    expect(JSON.stringify(state)).toBe(before)
    if ('refused' in shown) throw new Error(shown.refused)
    expect(shown.here).toBe(Math.ceil((ship.laidUp!.until - state.time) / SECONDS_PER_DAY))
    // Cruisers of her side went from Java to better yards; the staff's own reckoning includes the way there.
    expect(shown.onward!.base).not.toBe('surabaya')
    expect(shown.onward!.days).toBeGreaterThan((shown.ready - state.time) / SECONDS_PER_DAY)
    expect(shown.staff).toBe(state.staff.operations ? 'sends' : undefined)
  })

  it('are given for each port of the side\'s to a force with a ship that wants a yard, and to no other', () => {
    const state = war()
    const force = state.taskForces.find(each => each.side === 'allies' && each.shipIds.includes('enterprise'))!
    expect(buildView(state, world, 'allies').taskForces.find(each => each.id === force.id)!.repairs).toBeUndefined()
    const ship = state.ships.find(each => each.id === 'enterprise')!
    const damage = ensureDamage(ship, modelOf(world.data, ship.id)!.model)
    for (const at of [0, 1, 2, 3, 4, 5]) openToSea(damage, at, 5)
    const later = structuredClone(state)
    const { repairs } = buildView(later, world, 'allies').taskForces.find(each => each.id === force.id)!
    expect(repairs!['pearl-harbor']).toBe(repairDays(state, world, ship, 'pearl-harbor'))
    expect(repairs!['pearl-harbor']).toBeGreaterThan(0)
    expect(repairs!.truk).toBeUndefined()
  })
})
