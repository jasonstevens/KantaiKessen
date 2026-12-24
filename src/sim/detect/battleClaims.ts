import type { SimTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { lightAt } from '../world/sky.ts'
import { SINKS, claim, contactOn } from './claims.ts'

/**
 * What ships in a gun action believe they have done (`doc/ai.md`, "What ships in action believe"). A ship sees every
 * shell fall round her target, her own and her friends', and can't always tell a splash or a flash from a hit; and a
 * target that vanishes under her fire in the dark is taken for sunk. Both sides by the one rule.
 */

/** What a ship believes of an enemy she has fired on. */
export interface Struck {
  /** The contact she was of, where the side held one. */
  contactId?: number
  /** Where she was last seen. */
  position: { lat: number; lon: number }
  /** The hits believed made on her in the last minute of them, by all who fired, and when the last was. */
  hits: number
  hitAt: SimTime
  /** Whether she was burning or stopped when last seen. */
  doneFor: boolean
  /** When she was lost to sight, and whether she was then held sunk. */
  lostAt?: SimTime
  sunk?: true
}

/** Shells and splashes this near together in time are one burst of fire, and a ship lost this soon after a hit believed on her vanished under it. */
const UNDER_FIRE_SECONDS = 60
/** At the limit of what can be made out, a shell falling where the target lies is as likely to be taken for a hit as not; nearer, in proportion less. */
const CANT_TELL = 0.5
/** With the fall of shot followed on a radar screen as a drill, splashes stand clear of the ship's own echo. */
const ON_SCREEN = 0.25

/** How a ship sees her fire fall. */
export interface FallSeen {
  by: 'eye' | 'flash' | 'radar'
  /** Followed on a radar plot. */
  plotted: boolean
  yards: number
  /** The furthest the target can be made out by eye as she is lit. */
  reachYards: number
}

/** The chance that a shell which falls where the target lies, and doesn't hit her, is taken for a hit. */
export function mistaken({ by, plotted, yards, reachYards }: FallSeen): number {
  const byEye = by === 'eye' ? CANT_TELL * Math.min(1, yards / Math.max(1, reachYards)) : CANT_TELL
  return plotted ? Math.min(ON_SCREEN, byEye) : byEye
}

/** A ship sees a salvo, hers or a friend's, fall on the enemy she is firing at: its hits, and some of the shells that only fell close. */
export function fallOfShot(state: SimState, watcher: ShipState | undefined, target: ShipState, hits: number, close: number, chance: number): void {
  if (!watcher?.battle || watcher.sunk || watcher.side === target.side) return
  let believed = hits
  for (let shell = 0; shell < close; shell++) if (nextRandom(state.random, state.seed, 'fallOfShot') < chance) believed++
  if (believed === 0) return
  const known = watcher.battle.struck?.[target.id]
  const contactId = contactOn(state, watcher.side, target)?.id ?? known?.contactId
  const { lostAt, sunk } = known ?? {}
  ;(watcher.battle.struck ??= {})[target.id] = {
    ...(contactId !== undefined && { contactId }),
    position: { ...(target.battle?.position ?? watcher.battle.position) },
    hits: (known && state.time - known.hitAt <= UNDER_FIRE_SECONDS ? known.hits : 0) + believed,
    hitAt: state.time,
    doneFor: target.sunk !== undefined || doneFor(target),
    ...(lostAt !== undefined && { lostAt }),
    ...(sunk && { sunk }),
  }
}

/** A ship well alight, as anyone in sight of her can tell. */
export const alight = (ship: ShipState): boolean => ship.damage?.fire.some(fire => fire > 0.5) ?? false
/** Whether an enemy ship looks to be done for from the ship that fired on her: well alight, or stopped. */
const doneFor = (ship: ShipState): boolean => (ship.battle?.speedKnots ?? 0) < 2 || alight(ship)

/**
 * Whether a ship lost to sight is held sunk: burning or stopped when last seen; or gone in the dark under fire, with
 * hits enough believed on her for a ship of her type. By day she is seen to turn away or go into smoke, and a radar plot
 * follows her out.
 */
function heldSunk(world: World, target: ShipState, struck: Struck, at: SimTime, follows: boolean): boolean {
  if (struck.doneFor) return true
  if (follows || at - struck.hitAt > UNDER_FIRE_SECONDS) return false
  return struck.hits >= (SINKS[classOf(world.data, target.id)?.type ?? 'cargoShip'] ?? 1)
}

/**
 * Each look round in an action: how the ships each has fired on look while she can make them out herself, and what she
 * makes of one that vanishes. One held sunk in the dark that shows up again is taken for another ship; by day, or on a
 * radar plot (`follows`), she is known for the same.
 */
export function watchStruck(state: SimState, world: World, ships: readonly ShipState[], byId: ReadonlyMap<string, ShipState>, follows: (ship: ShipState) => boolean): void {
  for (const ship of ships) {
    const battle = ship.battle
    if (!battle?.struck) continue
    for (const [id, struck] of Object.entries(battle.struck)) {
      const target = byId.get(id)
      if (!target || (struck.sunk && !follows(ship))) continue
      const how = target.sunk ? undefined : battle.sees?.[id]
      // The flash of her guns says that she is there, and nothing of how she is.
      if (how === 'flash') continue
      if (how) {
        delete struck.lostAt
        delete struck.sunk
        struck.doneFor = how === 'eye' ? doneFor(target) : (target.battle?.speedKnots ?? 0) < 2
        struck.position = { ...(target.battle?.position ?? struck.position) }
      } else if (struck.lostAt === undefined) {
        struck.lostAt = state.time
        if (heldSunk(world, target, struck, state.time, follows(ship))) struck.sunk = true
      }
    }
  }
}

/** Ships leaving an action claim the enemies each holds sunk: one claim of a ship, however many fired on her. */
export function claimAfterAction(state: SimState, world: World, ships: readonly ShipState[]): void {
  for (const ship of ships) {
    const battle = ship.battle
    const all = battle?.struck
    if (!battle || !all) continue
    delete battle.struck
    if (ship.sunk) continue
    for (const [id, struck] of Object.entries(all)) {
      const target = state.ships.find(candidate => candidate.id === id)
      // Lost since the last look round, she is judged by how she was in it.
      const sunk = struck.sunk ?? (struck.lostAt === undefined && !battle.sees?.[id] && struck.doneFor)
      if (!target || target.sunk?.seen || !sunk) continue
      // By day a friend who has her in sight still can tell them she floats; in the dark nobody knows her for the same ship.
      if (!target.sunk && target.battle?.seen && lightAt(state.time, struck.position).daylight >= 0.5) continue
      const contact = state.contacts.find(each => each.id === struck.contactId)
      claim(state, world, ship.side, target, { by: 'ships', grounds: 'claimed', position: struck.position }, contact)
    }
  }
}
