import type { Home } from '../air/types.ts'
import type { SimTime } from '../core/clock.ts'
import type { ShipType } from '../data/schema.ts'
import type { ShipDamage, ShipState } from '../state.ts'
import type { Estimate } from './messages.ts'

/**
 * What a side can report of an action once it is over, for the player's report of it (`doc/interface.md`, "Being told what
 * happened"). It goes with the message to what is kept for the player alone, so nothing in the war reads it. All of it is what the side's men
 * saw or believed, but for `of`, which is only to know one ship's hits from another's and never leaves the simulation.
 */

/** How an enemy ship was when she was last seen. */
export type Looked = 'burning' | 'stopped' | 'sunk' | 'underWay'

/** An enemy ship fired on or attacked, as those who did it tell of her. */
export interface EnemyAttacked {
  /** Which she truly is. The view leaves it out. */
  of: string
  type: ShipType
  /** Her id, where she had been identified. */
  shipId?: string
  /** The hits believed to have been made on her. */
  bombs: number
  /** Aircraft of the side's believed flown into her. */
  crashes?: number
  shells: number
  torpedoes: number
  /** How many ships fired on her and saw it. */
  by?: number
  seen: SimTime
  looked: Looked
  /** She was seen to sink, or is held sunk on what was seen of her. */
  claim?: 'claimed' | 'seen'
}

/** An enemy force as the side had made it out when the action ended. */
export interface EnemyMadeOut {
  contactId: number
  estimate: Estimate
  lastSeen: SimTime
  held: boolean
}

/** A strike of the side's, by what its crews say. */
export interface StrikeReport {
  time: SimTime
  from: Home
  aircraft: number
  /** But for those flown into ships. */
  lost: number
  /** Those sent to be flown into ships that went in, and whether nobody came back to tell of it. */
  special?: { wentIn: number; silent?: true }
  attacked: EnemyAttacked[]
}

/** A raid on the side's own ships, which it knows the truth of. */
export interface RaidReport {
  time: SimTime
  aircraft: number
  shotDown: number
  /** Fighters of the side's that met it, and those of them lost. */
  met: number
  fightersLost: number
  /** Suicide aircraft among them, once the side knows of such attacks. */
  special?: number
  hits: { shipId: string; bombs: number; torpedoes: number; crashes?: number }[]
}

export interface AfterAction {
  enemy: EnemyMadeOut[]
  /** Of a gun action: when it was first fired in and last, the side's forces in it, and the enemy ships fired on. */
  battle?: { began: SimTime; ended: SimTime; taskForceIds: number[]; attacked: EnemyAttacked[] }
  strike?: StrikeReport
  raid?: RaidReport
}

/** A ship well alight, as anyone in sight of her can tell. */
export const alight = (ship: ShipState): boolean => ship.damage?.fire.some(fire => fire > 0.5) ?? false

/** The enemy's hits on a ship, since she was last mended. An aircraft flown into her is one of those, whatever the repair bill counts it as. */
export function hitsOn({ bombHits, shellHits, torpedoHits, crashHits, ownHits }: ShipDamage): { bombs: number; crashes: number; shells: number; torpedoes: number } {
  const { bombs = 0, torpedoes = 0 } = crashHits ?? {}
  return { bombs: bombHits - bombs, crashes: bombs + torpedoes, shells: shellHits - (ownHits?.shells ?? 0), torpedoes: torpedoHits - torpedoes - (ownHits?.torpedoes ?? 0) }
}

/** How a ship looks from near enough to see her; by radar only whether she moves. */
export function looks(ship: ShipState, by: 'eye' | 'radar' = 'eye'): Looked {
  if (ship.sunk?.seen) return 'sunk'
  if (by === 'eye' && alight(ship)) return 'burning'
  return ship.battle && ship.battle.speedKnots < 2 ? 'stopped' : 'underWay'
}

/** Two accounts of one ship as one: the most hits seen on her, and how she was when last seen. */
export function oneAccount(a: EnemyAttacked, b: EnemyAttacked): EnemyAttacked {
  const last = b.seen > a.seen ? b : a
  const claim = a.claim === 'seen' || b.claim === 'seen' ? 'seen' : (a.claim ?? b.claim)
  const crashes = Math.max(a.crashes ?? 0, b.crashes ?? 0)
  const by = (a.by ?? 0) + (b.by ?? 0)
  return { ...last, bombs: Math.max(a.bombs, b.bombs), shells: Math.max(a.shells, b.shells), torpedoes: Math.max(a.torpedoes, b.torpedoes), ...(crashes > 0 && { crashes }), ...(by > 0 && { by }), ...(claim && { claim }) }
}

/** Accounts of enemy ships, one to a ship. */
export function oneEach(accounts: readonly EnemyAttacked[]): EnemyAttacked[] {
  const by = new Map<string, EnemyAttacked>()
  for (const account of accounts) {
    const known = by.get(account.of)
    by.set(account.of, known ? oneAccount(known, account) : account)
  }
  return [...by.values()]
}
