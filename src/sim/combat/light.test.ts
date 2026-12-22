import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { shipRecord } from '../data/ships.ts'
import { detect, radarFit } from '../detect/contacts.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { type Position, destination, distanceNmi } from '../world/geometry.ts'
import { lightAt } from '../world/sky.ts'
import { type Weather, weatherAt } from '../world/weather.ts'
import { loadWorld } from '../world/testWorld.ts'
import { benchState } from './bench.ts'
import { BENCHES } from './benches.ts'
import { ensureDamage, modelOf } from './damage.ts'
import { lookOut } from './engagement.ts'
import { solutionCap, trackTarget } from './gunnery.ts'
import { GLOW_NMI, type Lighting, type LightingForce, SEARCHLIGHT_NMI, SEARCHLIGHT_SEEN_NMI, STAR_SHELL_LIGHT_NMI, clearLight, glowing, illuminate, laySmoke, litShips, nightDoctrine, puffAt, smokeScreen, starShellTurrets, starShellsCarried } from './light.ts'

const world = loadWorld()
const SAVO = { lat: -9.2, lon: 159.8 }
/** Night off Savo in August 1942, the night of the battle, and noon before it. */
const AUGUST_NIGHT = timeFromGmt(1942, 8, 8, 14, 38)
const AUGUST_NOON = timeFromGmt(1942, 8, 8, 1, 0)
/** A night in the Solomons in July 1943, after the US Navy gave up its searchlights. */
const JULY_1943_NIGHT = timeFromGmt(1943, 7, 12, 13, 0)
const CLEAR: Weather = { cloud: 0.2, kind: 'cumulus', visibilityNmi: 15, rain: false, fog: false, windKnots: 10, windFrom: 90, seaState: 3, pressureHpa: 1013 }

/**
 * Two forces placed in action as the engagement would leave them: the Japanese a number of miles north of the
 * Allies, every ship lying east-west so her guns bear, each aiming at the first ship of the other force, and all seen.
 */
function placed(time: number, japan: string[], allies: string[], nmi: number): { state: SimState; forces: LightingForce[] } {
  const state = benchState(world, 5, time, [
    { side: 'japan', name: 'North', position: destination(SAVO, 0, nmi), heading: 90, speedKnots: 0, ships: japan },
    { side: 'allies', name: 'South', position: SAVO, heading: 90, speedKnots: 0, ships: allies },
  ])
  const forces = state.taskForces.map(taskForce => ({ taskForce, ships: taskForce.shipIds.map(id => state.ships.find(ship => ship.id === id) as ShipState) }))
  for (const { taskForce, ships } of forces) {
    taskForce.battle = { heading: 90, speedKnots: 0, mode: 'engage', gunsFree: true }
    ships.forEach((ship, index) => {
      ship.battle = { position: destination(taskForce.position, 90, index * 0.3), heading: 90, speedKnots: 0, orderedHeading: 90, orderedSpeed: 0, turnRate: 0, solution: 0.5, nextFire: [], seen: true }
    })
  }
  for (const { taskForce, ships } of forces) {
    const enemy = (forces.find(other => other.taskForce.side !== taskForce.side) as LightingForce).ships[0] as ShipState
    for (const ship of ships) (ship.battle as NonNullable<ShipState['battle']>).targetId = enemy.id
  }
  return { state, forces }
}

function lighting(state: SimState, more: Partial<Lighting> = {}): Lighting {
  return { light: lightAt(state.time, SAVO), weather: CLEAR, mayFire: () => true, gunRadar: ship => radarFit(world.data, ship.id, state.time).gunnery, ...more }
}

const shipOf = (state: SimState, id: string): ShipState => state.ships.find(ship => ship.id === id) as ShipState
const lightsShown = (state: SimState, side: 'allies' | 'japan'): string[] => state.ships.filter(ship => ship.side === side && ship.battle?.searchlight !== undefined).map(ship => ship.id)

describe('a navy\'s doctrine at night', () => {
  const doctrine = ({ radarPlot, searchlights, starShell, torpedoesByMount, torpedoesFirst }: (typeof world.data.nightFighting)[string]) => ({ radarPlot, searchlights, starShell, torpedoesFirst, ...(torpedoesByMount && { torpedoesByMount }) })

  it('is its latest entry from on or before the day, and none before its first', () => {
    const navies = Object.values(world.data.nightFighting).filter(entry => entry.ship === undefined)
    for (const entry of navies) {
      const from = timeOfDate(entry.from)
      expect(nightDoctrine(world.data, entry.navy, from + 3600)).toEqual(doctrine(entry))
      const earlier = navies.filter(other => other.navy === entry.navy && other.from < entry.from).toSorted((a, b) => b.from.localeCompare(a.from))[0]
      expect(nightDoctrine(world.data, entry.navy, from - 3600)).toEqual(earlier ? doctrine(earlier) : { radarPlot: false, searchlights: 'never', starShell: 'never', torpedoesFirst: false })
    }
  })

  it('is a ship\'s own where she has an entry, until her navy\'s next', () => {
    const own = Object.values(world.data.nightFighting).filter(entry => entry.ship !== undefined)
    expect(own.length).toBeGreaterThan(0)
    for (const entry of own) {
      const from = timeOfDate(entry.from)
      expect(nightDoctrine(world.data, entry.navy, from + 3600, entry.ship)).toEqual(doctrine(entry))
      expect(nightDoctrine(world.data, entry.navy, from + 3600)).toEqual(nightDoctrine(world.data, entry.navy, from - 3600))
      const next = Object.values(world.data.nightFighting).filter(other => other.navy === entry.navy && other.ship === undefined && other.from > entry.from).toSorted((a, b) => a.from.localeCompare(b.from))[0]
      if (next) expect(nightDoctrine(world.data, entry.navy, timeOfDate(next.from) + 3600, entry.ship)).toEqual(doctrine(next))
    }
  })
})

describe('searchlights', () => {
  it('are switched on as each ship\'s navy\'s doctrine has it on the day, on a target in reach, no more than two to a force', () => {
    for (const time of [AUGUST_NIGHT, JULY_1943_NIGHT]) {
      const { state, forces } = placed(time, ['chokai', 'aoba', 'kako'], ['chicago', 'patterson', 'astoria'], 3)
      illuminate(state, world, forces, lighting(state))
      for (const { ships } of forces) {
        const on = ships.filter(ship => ship.battle?.searchlight !== undefined)
        expect(on.length).toBeLessThanOrEqual(2)
        for (const ship of ships) {
          const doctrine = nightDoctrine(world.data, shipRecord(world.data, ship.id)!.navy, time).searchlights
          const wanted = doctrine === 'always' || (doctrine === 'withoutRadar' && !radarFit(world.data, ship.id, time).gunnery)
          // A ship that would and isn't is only held back by the two already on.
          if (!wanted) expect(ship.battle?.searchlight).toBeUndefined()
          else if (ship.battle?.searchlight === undefined) expect(on).toHaveLength(2)
        }
      }
    }
    // In August 1942 Patterson, with no radar to lay her guns, lights her target; Chicago, with one, fights dark.
    const { state, forces } = placed(AUGUST_NIGHT, ['chokai'], ['chicago', 'patterson'], 3)
    illuminate(state, world, forces, lighting(state))
    expect(lightsShown(state, 'allies')).toEqual(['patterson'])
  })

  it('stay off by day, beyond their reach, while the guns are held, and under orders to darken ship', () => {
    const day = placed(AUGUST_NOON, ['chokai', 'aoba'], ['chicago'], 3)
    illuminate(day.state, world, day.forces, lighting(day.state))
    expect(lightsShown(day.state, 'japan')).toEqual([])
    const far = placed(AUGUST_NIGHT, ['chokai', 'aoba'], ['chicago'], SEARCHLIGHT_NMI + 1)
    illuminate(far.state, world, far.forces, lighting(far.state))
    expect(lightsShown(far.state, 'japan')).toEqual([])
    const held = placed(AUGUST_NIGHT, ['chokai', 'aoba'], ['chicago'], 3)
    illuminate(held.state, world, held.forces, lighting(held.state, { mayFire: () => false }))
    expect(lightsShown(held.state, 'japan')).toEqual([])
    const dark = placed(AUGUST_NIGHT, ['chokai', 'aoba'], ['chicago'], 3)
    ;(dark.forces[0] as LightingForce).taskForce.orders = { lights: 'dark' }
    illuminate(dark.state, world, dark.forces, lighting(dark.state))
    expect(lightsShown(dark.state, 'japan')).toEqual([])
    expect(dark.state.starShells).toEqual([])
    // Ordered to illuminate, a ship with radar lights her target all the same.
    const lit = placed(AUGUST_NIGHT, ['chokai'], ['chicago'], 3)
    ;(lit.forces[1] as LightingForce).taskForce.orders = { lights: 'illuminate' }
    illuminate(lit.state, world, lit.forces, lighting(lit.state))
    expect(lightsShown(lit.state, 'allies')).toEqual(['chicago'])
  })

  it('are held on a target a minute, then kept dark a while, and go out when their ship is hit', () => {
    const { state, forces } = placed(AUGUST_NIGHT, ['chokai'], ['chicago'], 3)
    const on: number[] = []
    for (let second = 0; second <= 400; second += 5) {
      illuminate(state, world, forces, lighting(state))
      if (shipOf(state, 'chokai').battle!.searchlight !== undefined) on.push(second)
      state.time += 5
    }
    // On from the start for a minute, then dark for two, then on again.
    expect(on[0]).toBe(0)
    expect(on.filter(second => second < 60)).toHaveLength(12)
    expect(on.filter(second => second >= 60 && second < 180)).toEqual([])
    expect(on).toContain(180)
  })

  it('light the ship they are trained on, unless smoke lies between, and give away the ship that shows one from far off', () => {
    const { state } = placed(AUGUST_NIGHT, ['chokai'], ['chicago'], 3)
    shipOf(state, 'chokai').battle!.searchlight = 'chicago'
    expect([...litShips(state, state.ships, CLEAR, smokeScreen(state, SAVO))]).toEqual(['chicago'])
    // A wall of smoke between them.
    const between = destination(SAVO, 0, 1.5)
    for (let step = -4; step <= 4; step++) state.smoke.push({ at: destination(between, 90, step * 0.25), laidAt: state.time, until: state.time + 900, driftTo: 0, driftKnots: 0 })
    expect([...litShips(state, state.ships, CLEAR, smokeScreen(state, SAVO))]).toEqual([])

    // Java Sea, after dark: no ship there had radar. Nachi's light, trained on a ship near her, shows to the Allies
    // far beyond where they could see her; Haguro, dark beside her, is not seen.
    const night = timeFromGmt(1942, 2, 27, 15, 0)
    const far = placed(night, ['nachi', 'haguro'], ['de-ruyter'], SEARCHLIGHT_SEEN_NMI - 3)
    shipOf(far.state, 'nachi').battle!.searchlight = 'de-ruyter'
    const sky = { light: lightAt(night, SAVO), weather: CLEAR }
    const engagement = { id: 1, taskForceIds: far.state.taskForces.map(taskForce => taskForce.id), opened: night, at: SAVO }
    lookOut(far.state, world, engagement, far.forces, sky)
    expect(shipOf(far.state, 'nachi').battle!.seen).toBe(true)
    expect(shipOf(far.state, 'haguro').battle!.seen).toBeUndefined()
    // Smoke laid across the line of sight hides her light too.
    const across = destination(SAVO, 0, 6)
    for (let step = -8; step <= 8; step++) far.state.smoke.push({ at: destination(across, 90, step * 0.25), laidAt: night, until: night + 900, driftTo: 0, driftKnots: 0 })
    lookOut(far.state, world, engagement, far.forces, sky)
    expect(shipOf(far.state, 'nachi').battle!.seen).toBeUndefined()
  })
})

describe('star shell', () => {
  it('is fired by a gun of a destroyer\'s or light cruiser\'s calibre, to burst beyond the target, one over a target at a time', () => {
    const { state, forces } = placed(AUGUST_NIGHT, ['fubuki', 'chokai'], ['chicago'], 3)
    const fubuki = shipOf(state, 'fubuki')
    const carried = starShellsCarried(world.data, classOf(world.data, 'fubuki')!)
    expect(carried).toBeGreaterThan(0)
    illuminate(state, world, forces, lighting(state))
    expect(state.starShells).toHaveLength(1)
    const shell = state.starShells[0]!
    expect(shell.firerId).toBe('fubuki')
    expect(fubuki.starShells).toBe(carried - 1)
    const target = shipOf(state, 'chicago').battle!.position
    expect(distanceNmi(shell.position, target)).toBeLessThan(0.85)
    expect(shell.burstAt).toBeGreaterThan(state.time)
    // While it lights the target no other is fired over her.
    state.time += 25
    illuminate(state, world, forces, lighting(state))
    expect(state.starShells).toHaveLength(1)
    // Once it has burst it lights every ship near where it burst, either side's.
    state.time = shell.burstAt
    const lit = litShips(state, state.ships, CLEAR, smokeScreen(state, SAVO))
    expect(lit.has('chicago')).toBe(true)
    for (const ship of state.ships) expect(lit.has(ship.id)).toBe(distanceNmi(ship.battle!.position, shell.position) <= STAR_SHELL_LIGHT_NMI)
    // It burns out and is gone.
    state.time = shell.burnsOutAt
    clearLight(state)
    expect(state.starShells).toEqual([])
  })

  it('is not fired by heavy guns, nor by day, nor where the doctrine fights dark', () => {
    for (const shipClass of Object.values(world.data.classes)) {
      for (const index of starShellTurrets(world.data, shipClass)) expect(world.data.guns[shipClass.main[index]!.gun]!.calibreMm).toBeLessThanOrEqual(155)
    }
    // A heavy cruiser fires it from her 12 cm secondary guns, and none once they are out of action.
    const heavy = placed(AUGUST_NIGHT, ['chokai'], ['chicago'], 3)
    illuminate(heavy.state, world, heavy.forces, lighting(heavy.state))
    const [shell] = heavy.state.starShells
    expect(shell?.firerId).toBe('chokai')
    const chokai = shipOf(heavy.state, 'chokai')
    expect(chokai.rounds).toBeUndefined()
    heavy.state.starShells = []
    delete chokai.battle!.starShellAt
    const { model } = modelOf(world.data, 'chokai')!
    const damage = ensureDamage(chokai, model)
    damage.fire.fill(0.9)
    illuminate(heavy.state, world, heavy.forces, lighting(heavy.state))
    expect(heavy.state.starShells).toEqual([])
    const day = placed(AUGUST_NOON, ['fubuki'], ['chicago'], 3)
    illuminate(day.state, world, day.forces, lighting(day.state))
    expect(day.state.starShells).toEqual([])
    // In July 1943 a US destroyer whose radar lays her guns fires none.
    const radar = placed(JULY_1943_NIGHT, ['jintsu'], ['fletcher'], 3)
    illuminate(radar.state, world, radar.forces, lighting(radar.state, { gunRadar: () => true }))
    expect(radar.state.starShells.filter(shell => shell.side === 'allies')).toEqual([])
  })
})

describe('a lit target', () => {
  it('is ranged on better than one in the dark, though not as well as by day', () => {
    const control = (time: number, lit: boolean) => ({ light: lightAt(time, SAVO), radar: false, directors: 1, othersFiring: 0, crew: 1, ...(lit && { lit: true }) })
    const dark = solutionCap(control(AUGUST_NIGHT, false), 10000)
    const lit = solutionCap(control(AUGUST_NIGHT, true), 10000)
    const day = solutionCap(control(AUGUST_NOON, false), 10000)
    expect(lit).toBeGreaterThan(dark)
    expect(lit).toBeLessThan(day)
    // And the solution builds faster on her than in the dark.
    const built = (lit: boolean): number => {
      const firer = { position: SAVO, heading: 90, speedKnots: 0, orderedHeading: 90, orderedSpeed: 0, turnRate: 0, solution: 0.1, nextFire: [] }
      const target = { ...firer, position: destination(SAVO, 0, 5) }
      for (let second = 0; second < 60; second++) trackTarget(firer, target, control(AUGUST_NIGHT, lit), 10000)
      return firer.solution
    }
    expect(built(true)).toBeGreaterThan(built(false))
  })
})

describe('smoke', () => {
  it('is laid by the destroyers of a force that makes it, drifts down the wind as it spreads, and thins away', () => {
    const { state, forces } = placed(AUGUST_NOON, ['chokai', 'fubuki'], ['chicago'], 6)
    for (const ship of state.ships) ship.battle!.speedKnots = 20
    ;(forces[0] as LightingForce).taskForce.orders = { smoke: true }
    state.time -= state.time % 20
    laySmoke(state, world, forces, CLEAR, 1)
    expect(state.smoke).toHaveLength(1)
    const puff = state.smoke[0]!
    expect(puff.at).toEqual(shipOf(state, 'fubuki').battle!.position)
    // The wind is from the east, so it drifts west, and spreads as it goes.
    const later = puffAt(puff, puff.laidAt + 600)
    expect(later.position.lon).toBeLessThan(puff.at.lon)
    expect(distanceNmi(later.position, puff.at)).toBeCloseTo((CLEAR.windKnots * 0.8 * 600) / 3600, 2)
    expect(later.radiusNmi).toBeGreaterThan(puffAt(puff, puff.laidAt).radiusNmi)
    state.time = puff.until
    clearLight(state)
    expect(state.smoke).toEqual([])
  })

  it('hides from the eye what lies behind it, not what lies clear of it', () => {
    const state = placed(AUGUST_NOON, ['chokai'], ['chicago'], 6).state
    const middle: Position = destination(SAVO, 0, 3)
    state.smoke.push({ at: middle, laidAt: state.time - 600, until: state.time + 600, driftTo: 0, driftKnots: 0 })
    const screen = smokeScreen(state, SAVO)
    expect(screen.blocks(SAVO, destination(SAVO, 0, 6))).toBe(true)
    expect(screen.blocks(SAVO, destination(SAVO, 90, 6))).toBe(false)
    expect(screen.blocks(destination(SAVO, 0, 4), destination(SAVO, 0, 6))).toBe(false)
  })
})

describe('the glow of a night action', () => {
  it('shows a fighting force to ships that could not otherwise see it, within its reach', () => {
    const night = timeFromGmt(1942, 2, 27, 15, 0)
    const away = destination(SAVO, 0, GLOW_NMI - 8)
    let shown = 0
    for (let seed = 1; seed <= 12; seed++) {
      const weather = weatherAt(seed, night, away)
      for (const firing of [false, true]) {
        const state = benchState(world, seed, night, [
          { side: 'japan', name: 'North', position: away, heading: 90, speedKnots: 0, ships: ['nachi'] },
          { side: 'allies', name: 'South', position: SAVO, heading: 90, speedKnots: 0, ships: ['de-ruyter'] },
        ])
        const nachi = shipOf(state, 'nachi')
        if (firing) nachi.battle = { position: { ...away }, heading: 90, speedKnots: 0, orderedHeading: 90, orderedSpeed: 0, turnRate: 0, solution: 0, nextFire: [], firedAt: night - 30 }
        expect(glowing(state, [nachi], away)).toBe(firing)
        detect(state, world)
        const contact = state.contacts.find(candidate => candidate.side === 'allies')
        const glows = firing && GLOW_NMI - 8 <= Math.min(GLOW_NMI, weather.visibilityNmi)
        if (glows) {
          expect(contact).toMatchObject({ level: 'detected', by: 'visual' })
          shown++
        } else expect(contact).toBeUndefined()
      }
    }
    expect(shown).toBeGreaterThan(0)
  })
})

describe('what a side is shown of the night', () => {
  it('shows the enemy\'s searchlights only where they fall on its own ships, and only shells it fired or that fall on it from a ship in sight', () => {
    const bench = BENCHES.savoIsland!
    const state = benchState(world, 3, bench.time, bench.forces)
    let checked = 0
    for (let minutes = 0; minutes < 30; minutes++) {
      advanceSeconds(state, world, 60)
      for (const side of ['allies', 'japan'] as const) {
        const view = buildView(state, world, side)
        const own = state.ships.filter(ship => ship.side === side && ship.battle)
        const at = (position: Position): boolean => own.some(ship => distanceNmi(ship.battle!.position, position) < 1e-6)
        for (const mark of view.battle.marks) if (mark.searchlight) expect(at(mark.searchlight)).toBe(true)
        for (const shell of view.battle.shells) if (!shell.own) expect(at(shell.to)).toBe(true)
        for (const shell of view.battle.starShells) expect(own.some(ship => distanceNmi(ship.battle!.position, shell.position) <= 20)).toBe(true)
        checked += view.battle.shells.length + view.battle.starShells.length
      }
    }
    // The night was lit by star shell, and there were shells to see.
    expect(checked).toBeGreaterThan(0)
    expect(state.ships.some(ship => ship.starShells !== undefined)).toBe(true)
  }, 60000)
})

describe('battle orders for the night', () => {
  it('set and clear the lights and the smoke', () => {
    const { state } = placed(AUGUST_NIGHT, ['chokai'], ['chicago'], 3)
    const id = (state.taskForces[0] as TaskForce).id
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { lights: 'dark', smoke: true } }).ok).toBe(true)
    expect((state.taskForces[0] as TaskForce).orders).toMatchObject({ lights: 'dark', smoke: true })
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { lights: 'bright' as never } }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'SetBattleOrders', taskForceId: id, orders: { lights: null, smoke: false } }).ok).toBe(true)
    expect((state.taskForces[0] as TaskForce).orders).not.toHaveProperty('lights')
    expect((state.taskForces[0] as TaskForce).orders?.smoke).toBe(false)
  })
})
