import type { GameData } from './data/schema.ts'
import { believedGarrison, type BelievedGarrison } from './ai/estimate.ts'
import { menTons } from './logistics/needs.ts'
import { whyNotLand } from './land/invasion.ts'
import { foughtFor, menAt } from './land/targets.ts'
import { MEN_PER_HOUR, menOffBeach, whyNotTakeOff } from './land/takeOff.ts'
import { OFF_BASE_NMI, capacityOf, menOf } from './logistics/supply.ts'
import type { BaseState, SimState, World } from './state.ts'
import type { TaskForce } from './unit/taskForce.ts'
import { distanceNmi } from './world/geometry.ts'

/** What the card of a force with troops says of a landing: only what its side knows (`doc/playability-fixes.md`, group 5). */
export interface LandingPartyView {
  /** Men aboard, and the men its ships can carry. */
  aboard: number
  room: number
  /** The base it lies off, or that its route ends at: an enemy's, or one of its own being fought for. */
  at?: {
    base: string
    name: string
    /** It is near enough to land and to take men off. */
    off: boolean
    /** The side's own men there, fighting, and the days their stores will last. */
    ours?: { men: number; storesDays: number }
    /** The enemy's men there as the staff believes them, when that was known, and how. */
    enemy?: Omit<BelievedGarrison, 'quality'>
    /** Why it can't land what it carries there now; and why it can't take men off, with the hours it would be at it. */
    landRefused?: string
    takeOffRefused?: string
    takeOffHours: number
    /** Which side's men are attacking, once there is a fight ashore. */
    attacking?: { ours: boolean; theirs: boolean }
    /** The player's order to the side's own men there: true to attack, false to hold, null for the staff to say. */
    ordered: boolean | null
  }
  /** What it is doing off the beach. */
  doing?: { what: 'landing' } | { what: 'takingOff'; men: number }
}

/** The base whose landing a force's card is about: the one it lies off, or the one its route ends at. */
function baseOf(state: SimState, world: World, taskForce: TaskForce): { base: BaseState; off: boolean } | undefined {
  const within = (at: TaskForce['position']): BaseState | undefined => state.bases.find(base => {
    const record = world.data.bases[base.id]
    // One taken while the men are still going ashore is the landing's until the last are in.
    return record !== undefined && (base.side !== taskForce.side || foughtFor(base) || base.id === taskForce.landing?.base) && distanceNmi(at, record.position) <= OFF_BASE_NMI
  })
  const here = within(taskForce.position)
  if (here) return { base: here, off: true }
  const end = taskForce.route.at(-1)
  const bound = end && within(end)
  return bound && { base: bound, off: false }
}

/** How many days the stores of a side's men fighting at a base will last them. */
export function storesDaysAshore(data: GameData, base: BaseState, side: TaskForce['side']): number {
  const tons = base.side === side ? base.suppliesTons : base.ashore?.suppliesTons ?? 0
  return Math.floor(tons / Math.max(0.001, menTons(data, menAt(base, side), 'battle')))
}

export function landingPartyView(state: SimState, world: World, taskForce: TaskForce): { landingParty?: LandingPartyView } {
  const aboard = menOf(taskForce.cargo?.troops ?? [])
  if (aboard <= 0 && !taskForce.takingOff && !menOffBeach(state, world, taskForce)) return {}
  const room = capacityOf(state, world.data, taskForce).troops
  const found = baseOf(state, world, taskForce)
  const doing = taskForce.takingOff ? { what: 'takingOff' as const, men: taskForce.takingOff.men } : taskForce.landing ? { what: 'landing' as const } : undefined
  if (!found) return { landingParty: { aboard, room, ...(doing && { doing }) } }
  const { base, off } = found
  const { side } = taskForce
  const holds = base.side === side
  const men = menOf(menAt(base, side))
  const force = holds ? base.defence : base.ashore?.side === side ? base.ashore : undefined
  const other = holds ? base.ashore : base.defence
  const enemy = holds ? state.estimates[side].ashore[base.id] : believedGarrison(state, world, side, base.id)
  const landRefused = whyNotLand(state, world, taskForce, base.id)
  const takeOffRefused = whyNotTakeOff(state, world, taskForce, base)
  return {
    landingParty: {
      aboard,
      room,
      at: {
        base: base.id,
        name: (world.data.bases[base.id]?.name ?? base.id).replace(/ \(.*/, ''),
        off,
        ...(men > 0 && { ours: { men, storesDays: storesDaysAshore(world.data, base, side) } }),
        ...(enemy && { enemy: { men: enemy.men, asOf: enemy.asOf, from: enemy.from } }),
        ...(landRefused !== undefined && { landRefused }),
        ...(takeOffRefused !== undefined && { takeOffRefused }),
        takeOffHours: Math.ceil(Math.min(men, Math.max(0, room - aboard)) / MEN_PER_HOUR),
        ...(base.ashore && (holds || base.ashore.side === side) && { attacking: { ours: force?.attacks === true, theirs: other?.attacks === true } }),
        ordered: force?.ordered ?? null,
      },
      ...(doing && { doing }),
    },
  }
}
