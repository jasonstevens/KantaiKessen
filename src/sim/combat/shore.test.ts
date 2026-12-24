import { describe, expect, it } from 'vitest'
import type { Base } from '../data/schema.ts'
import { gunsOf, shellGuns } from '../land/guns.ts'
import { capture } from '../land/invasion.ts'
import { classOf } from '../logistics/fuel.ts'
import { newTaskForce, stopShort } from '../logistics/convoy.ts'
import { dayOfSupply } from '../logistics/supply.ts'
import type { BaseState, SimState, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { loadWorld } from '../world/testWorld.ts'
import { hourOfShoreWatch, minuteOfShore } from './shore.ts'

const real = loadWorld()

/** Wake with one battery of two 5-inch guns in open pits, and nothing else. */
const guns: NonNullable<Base['guns']> = [{ battery: 'Peacock Point', navy: 'unitedStates', gun: 'usn-5in-51-mark-8', mounts: 2, barrels: 1, role: 'coast', emplacement: 'open', fix: 'recorded' }]
const world: World = { ...real, data: { ...real.data, bases: { ...real.data.bases, wake: { ...real.data.bases['wake']!, guns } } } }
const opening = createWar(world, '1941-12-08', 1)

/** A Japanese force of one type so far off Wake, in sight of it, by day or by night. */
function off(nmi: number, { type = 'destroyer', count = 3, night = false, sighted = true, seed = 1 } = {}): { state: SimState; base: BaseState; force: TaskForce } {
  const state = structuredClone(opening)
  Object.assign(state, { seed, squadrons: [], taskForces: [] })
  const base = state.bases.find(each => each.id === 'wake')!
  const at = world.data.bases['wake']!.marker ?? world.data.bases['wake']!.position
  while ((lightAt(state.time, at).daylight < 0.5) !== night) state.time += 3600
  // Four hours on, so that it is well into the day or the night.
  state.time += 4 * 3600
  const ships = state.ships.filter(ship => ship.side === 'japan' && !ship.sunk && !ship.elsewhere && classOf(world.data, ship.id)?.type === type).slice(0, count)
  for (const ship of ships) delete ship.base
  const force = newTaskForce(state, world, 'japan', 'Raiders', { lat: at.lat - nmi / 60, lon: at.lon }, 90, ships)
  if (sighted) state.contacts.push({ id: state.nextId++, side: 'allies', taskForceId: force.id, level: 'classified', by: 'visual', firstSeen: state.time, lastSeen: state.time, held: true, position: { ...force.position }, estimate: { count } })
  return { state, base, force }
}

function minutes(state: SimState, count: number): void {
  hourOfShoreWatch(state, world)
  for (let minute = 0; minute < count; minute++) {
    minuteOfShore(state, world)
    state.time += 60
  }
}

const hitsOn = (state: SimState): number => state.ships.reduce((sum, ship) => sum + (ship.side === 'japan' ? (ship.damage?.shellHits ?? 0) : 0), 0)

describe('coast guns against ships', () => {
  it('hit destroyers two miles off within ten minutes, and never those nine miles off', () => {
    const near = off(2)
    minutes(near.state, 10)
    expect(hitsOn(near.state)).toBeGreaterThan(0)
    expect(near.state.messages.filter(message => message.kind === 'shoreFire').map(message => message.side).sort()).toEqual(['allies', 'japan'])
    const far = off(9)
    minutes(far.state, 60)
    expect(hitsOn(far.state)).toBe(0)
    expect(far.state.messages.some(message => message.kind === 'shoreFire')).toBe(false)
  })

  it('fire by night only on what is seen, or shows itself by bombarding or landing', () => {
    const dark = off(3, { night: true, sighted: false })
    minutes(dark.state, 30)
    expect(dark.base.batteries).toBeUndefined()
    dark.force.bombarding = { base: 'wake', what: 'airfield', began: dark.state.time, minutes: 0, rounds: 0, effect: 0, dispersed: false, left: {} }
    minutes(dark.state, 5)
    expect(dark.base.batteries).toBeDefined()
  })

  it('fire on a landing on their own islet, and not on one along a coast with nothing prepared', () => {
    const hits = (kind: 'islet' | 'broken', prepared: boolean): number => {
      const ground = { ...world.data.bases['wake']!.ground, kind, ...(prepared && { prepared: [{ navy: 'unitedStates' as const, from: '1941-12-01' }] }) }
      const there: World = { ...world, data: { ...world.data, bases: { ...world.data.bases, wake: { ...world.data.bases['wake']!, ground } } } }
      const { state, force } = off(5)
      force.landing = { base: 'wake' }
      hourOfShoreWatch(state, there)
      for (let minute = 0; minute < 30; minute++) minuteOfShore(state, there)
      return hitsOn(state)
    }
    expect(hits('islet', false)).toBeGreaterThan(0)
    expect(hits('broken', true)).toBeGreaterThan(0)
    expect(hits('broken', false)).toBe(0)
  })

  it('let men by to the open coast of a neighbour, and the ships that landed them away', () => {
    const hits = (kind: 'islet' | 'open', { men = 1000, offBeach = false } = {}): number => {
      const wake = world.data.bases['wake']!
      const position = { lat: wake.position.lat + 0.35, lon: wake.position.lon }
      const near = { ...world.data.bases['manila']!, position, ground: { kind, fix: 'recorded' as const } }
      const there: World = { ...world, data: { ...world.data, bases: { ...world.data.bases, manila: near } } }
      const { state, force } = off(3)
      force.route = [position]
      if (men > 0) force.cargo = { oilTons: 0, suppliesTons: 0, troops: [{ unitId: 'ija-sakaguchi-detachment-56th-infantry-group', men }], capacity: { oilTons: 0, suppliesTons: 0, troops: men, warshipTroops: men } }
      if (offBeach) force.offBeach = state.time
      hourOfShoreWatch(state, there)
      for (let minute = 0; minute < 30; minute++) minuteOfShore(state, there)
      return hitsOn(state)
    }
    expect(hits('open')).toBe(0)
    expect(hits('islet')).toBeGreaterThan(0)
    // Warships with nobody to land are fired on, but not those that have just put men ashore along the coast.
    expect(hits('open', { men: 0 })).toBeGreaterThan(0)
    expect(hits('open', { men: 0, offBeach: true })).toBe(0)
  })

  it('are not steamed under: a force ends its way where it means to lie', () => {
    const { force } = off(40)
    const at = world.data.bases['wake']!.position
    force.route = [{ lat: at.lat - 20 / 60, lon: at.lon }, { ...at }]
    stopShort(force, at, 7.5)
    expect(force.route.length).toBe(2)
    expect(distanceNmi(force.route[1]!, at)).toBeGreaterThan(6.9)
    expect(distanceNmi(force.route[1]!, at)).toBeLessThanOrEqual(7.5)
  })

  it('run out of rounds, and have them again next day from the base\'s supplies', () => {
    const { state, base, force } = off(3, { count: 1 })
    base.batteries = [{ entry: 0, lost: 0, out: [], rounds: 0 }]
    minutes(state, 5)
    expect(hitsOn(state)).toBe(0)
    expect(force.shipIds.length).toBe(1)
    base.suppliesTons = 1000
    const before = base.suppliesTons
    dayOfSupply(state, world)
    expect(base.batteries).toBeUndefined()
    expect(base.suppliesTons).toBeLessThan(before)
    // With nothing to make them up from, they stay silent.
    base.batteries = [{ entry: 0, lost: 0, out: [], rounds: 0 }]
    base.suppliesTons = 0
    dayOfSupply(state, world)
    expect(base.batteries).toEqual([{ entry: 0, lost: 0, out: [], rounds: 0 }])
  })

  it('are answered by the ships in reach, out of their magazines, and put out in time', () => {
    const { state, base, force } = off(2, { type: 'heavyCruiser', count: 4 })
    minutes(state, 45)
    expect(gunsOf(state, world, base)[0]!.working).toBeLessThan(2)
    expect(state.ships.filter(ship => force.shipIds.includes(ship.id)).some(ship => ship.rounds !== undefined)).toBe(true)
  })

  it('never fire for the side that did not man them', () => {
    const { state, base } = off(2)
    capture(state, world, base, 'japan', [])
    minutes(state, 30)
    expect(hitsOn(state)).toBe(0)
  })

  it('do the same with the same seed', () => {
    const [one, two] = [off(2), off(2)]
    minutes(one.state, 30)
    minutes(two.state, 30)
    expect(one.state).toEqual(two.state)
  })
})

describe('fire on a base\'s guns', () => {
  it('puts mounts out for three days, some for good, and spares those in turrets longest', () => {
    const { state, base } = off(20)
    const out = shellGuns(state, world, base, 100, 1)
    expect(out).toBe(2)
    const [battery] = base.batteries!
    expect(battery!.lost + battery!.out.length).toBe(2)
    state.time += 3 * 86_400 + 1
    expect(gunsOf(state, world, base)[0]!.working).toBe(2 - battery!.lost)
    const put = (emplacement: 'field' | 'turret'): number => {
      let sum = 0
      const place: World = { ...world, data: { ...world.data, bases: { ...world.data.bases, wake: { ...world.data.bases['wake']!, guns: [{ ...guns[0]!, mounts: 20, emplacement }] } } } }
      for (let seed = 1; seed <= 10; seed++) {
        const trial = off(20, { seed })
        sum += shellGuns(trial.state, place, trial.base, 20, 1)
      }
      return sum
    }
    expect(put('turret')).toBeLessThan(put('field') / 2)
  })
})
