import type { ShipState, SimState, World } from '../state.ts'
import { fixWeather } from '../world/weather.ts'
import { damageTick } from './engagement.ts'
import { DAMAGE_CASES } from './damageCases.ts'
import { runCase } from './damageCaseRun.ts'
import { DISABLED_EVERY_SECONDS, decideDisabled, disabledShips } from './disabled.ts'

/**
 * Six hulks of the record, hurt as `damageCases.ts` has them and then ordered sunk by the ships that did it, or that were by her: the
 * check on sinking a hulk (`scuttling.ts`). Nothing is set by them. Used by `scripts/scuttleCases.ts` and a test.
 *
 * Sources opened 23 December 2026: War Damage Report No. 30 (Hornet: nine hits reported, "apparently not all of the torpedoes detonated",
 * 369 rounds, 19:05 to 21:40); the Combined Fleet's records of Makigumo and Akigumo (Hiryu: two torpedoes, one hit, sank about four
 * hours after; Hornet: four torpedoes, three hits claimed); Wikipedia on Princeton, Chevalier, Akagi and Northampton.
 */
export interface ScuttleCase {
  /** The case in `damageCases.ts`. */
  id: string
  /** Hours after the first hit. */
  atHours: number
  by: string[]
  recorded: string
}

export const SCUTTLE_CASES: readonly ScuttleCase[] = [
  { id: 'akagi', atHours: 18, by: ['arashi', 'hagikaze', 'maikaze', 'nowaki'], recorded: 'four destroyers, a torpedo each; sank in half an hour' },
  { id: 'chevalier', atHours: 3.6, by: ['la-vallette'], recorded: 'one torpedo; sank' },
  { id: 'hiryu', atHours: 12, by: ['makigumo'], recorded: 'two torpedoes, one hit; sank about four hours after' },
  { id: 'hornet', atHours: 10.9, by: ['mustin', 'anderson'], recorded: 'nine hits reported and 369 rounds in 2.6 hours; still afloat' },
  { id: 'northampton', atHours: 2, by: ['fletcher'], recorded: 'not scuttled; capsized by herself at 3.2 hours' },
  { id: 'princeton', atHours: 8, by: ['reno'], recorded: 'Reno\'s torpedoes; blew up and sank' },
]

export interface ScuttleRun {
  /** She had gone by herself before the order. */
  goneBefore: boolean
  /** Sunk by the ships by her, and how many hours after the order. */
  sunk: boolean
  hours?: number
  torpedoes: number
  worked: number
  rounds: number
  /** Goes after which she was still afloat. */
  failed: number
  /** Left afloat when the staff had done with her. */
  left: boolean
}

/** One run: her hits, the order at its hour, and then the staff's own choices for a day, with no port to tow her to and no enemy about. */
export function runScuttle(world: World, item: ScuttleCase, seed: number): ScuttleRun {
  const run: ScuttleRun = { goneBefore: false, sunk: false, torpedoes: 0, worked: 0, rounds: 0, failed: 0, left: false }
  const recorded = DAMAGE_CASES.find(each => each.id === item.id)
  if (!recorded) throw new Error(`There is no case "${item.id}".`)
  let state: SimState | undefined
  let hull: ShipState | undefined
  runCase(world, { ...recorded, hours: item.atHours }, seed, (_, ship, now) => {
    state = now
    hull = ship
  })
  const force = state?.taskForces[0]
  if (!state || !hull?.damage || hull.sunk || !force) return { ...run, goneBefore: true }
  const { side } = hull
  state.human = side === 'japan' ? 'allies' : 'japan'
  state.ships = [hull, ...item.by.map(id => ({ id, side, fuelTons: 300, taskForceId: force.id }))]
  force.shipIds = state.ships.map(ship => ship.id)
  force.staff = true
  force.disabled = { id: state.nextId++, shipId: hull.id, since: state.time, deadline: state.time }
  const asked = force.disabled
  const ordered = state.time
  state.time += DISABLED_EVERY_SECONDS - (state.time % DISABLED_EVERY_SECONDS)
  const refused = decideDisabled(state, world, force, 'scuttle')
  if (refused !== undefined) throw new Error(`${item.id}: ${refused}`)
  fixWeather({ cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 3 })
  try {
    while (!hull.sunk && asked.left === undefined && state.time - ordered < 86400) {
      state.time += 60
      damageTick(state, world, 60)
      if (state.time % DISABLED_EVERY_SECONDS === 0) disabledShips(state, world)
    }
  } finally {
    fixWeather()
  }
  for (const { means, fired, worked, failed } of asked.tries ?? []) {
    if (means === 'torpedoes') {
      run.torpedoes += fired
      run.worked += worked
    }
    if (means === 'guns') run.rounds += fired
    if (failed) run.failed++
  }
  const { sunk } = hull as ShipState
  run.sunk = sunk?.how.startsWith('Scuttled') ?? false
  if (sunk) run.hours = (sunk.time - ordered) / 3600
  run.left = asked.left !== undefined
  return run
}
