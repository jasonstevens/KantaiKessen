import { WAR_OPENS, navyAt, sideOf, timeOfDate } from '../data/check.ts'
import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import { recordNow } from '../data/ports.ts'
import type { Base, Emplacement, Gun } from '../data/schema.ts'
import { type Flak, gunFlak, servedBy } from '../air/flak.ts'
import { defaultRounds } from '../combat/shipModel.ts'
import type { AttackKind } from '../air/types.ts'
import { menOf } from '../logistics/supply.ts'
import type { BaseState, BatteryState, SimState, World } from '../state.ts'
import { hasStrip } from './fields.ts'

/**
 * The guns of a base's defence in the war (`doc/simulation/land.md`, "A base's guns"). What they are is the base's
 * file; what has happened to them is in its state. Each is there for the side that manned it, from its day, while that
 * side holds the base: guns are lost with the place, and a side that takes it has those the record gives it there.
 */

export type GunEntry = NonNullable<Base['guns']>[number]

/** One entry of a base's guns in effect, with the mounts of it that work. */
export interface Battery {
  /** Which entry of the base's `guns`. */
  entry: number
  record: GunEntry
  gun: Gun
  working: number
}

/** The entries of a base's guns manned now, those with every mount out among them. */
export function gunsOf(state: SimState, world: World, base: BaseState): Battery[] {
  return (world.data.bases[base.id]?.guns ?? []).flatMap((record, entry) => {
    const gun = world.data.guns[record.gun]
    if (!gun || sideOf(record.navy) !== base.side) return []
    const from = timeOfDate(record.from ?? WAR_OPENS)
    if (from > state.time || (record.until !== undefined && timeOfDate(record.until) <= state.time)) return []
    // Lost with the base, if its side has lost it since they were manned.
    if ((base.lostAt?.[base.side] ?? -Infinity) >= from) return []
    const { lost = 0, out = [] } = base.batteries?.find(each => each.entry === entry) ?? {}
    return [{ entry, record, gun, working: Math.max(0, record.mounts - lost - out.filter((until: SimTime) => until > state.time).length) }]
  })
}

/**
 * Where the record has no anti-aircraft gun for the side that holds a base, its garrison is taken to have brought some:
 * so many barrels of a 3-inch gun and of a 20 to 25 mm one for each thousand men, for so many men at most. Judgement:
 * set so that 2,400 men of the Allies' have the fire every base had before bases had their guns.
 */
const GENERATED_HEAVY = 4
const GENERATED_LIGHT = 12
const GENERATED_MEN_MOST = 10_000
const HEAVY_GUN = { calibreMm: 76, roundsPerMinute: 15 }
const LIGHT_GUN = { calibreMm: 20, roundsPerMinute: 250 }

const FLIES = new Set<GunEntry['role']>(['antiAircraft', 'dualPurpose'])

/** Whether a base's anti-aircraft guns are its garrison's, there being none on record for who holds it. */
export const generatedFlak = (guns: readonly Battery[]): boolean => !guns.some(each => FLIES.has(each.record.role))

/** A base's anti-aircraft fire from all its guns, by the same arithmetic as a ship's (`air/flak.ts`). */
export function baseFlak(state: SimState, world: World, base: BaseState): Flak {
  const total = { heavy: 0, light: 0 }
  const add = (flak: Flak): void => {
    total.heavy += flak.heavy
    total.light += flak.light
  }
  const guns = gunsOf(state, world, base)
  if (generatedFlak(guns)) {
    const thousands = Math.min(GENERATED_MEN_MOST, menOf(base.garrison)) / 1000
    const record = world.data.bases[base.id]
    const navy = (record && navyAt(record, base.side, state.time)) ?? (base.side === 'japan' ? 'japan' : 'unitedStates')
    for (const [gun, barrels] of [[HEAVY_GUN, GENERATED_HEAVY], [LIGHT_GUN, GENERATED_LIGHT]] as const) add(servedBy(navy, gunFlak(gun, barrels * thousands), state.time))
    return total
  }
  for (const { record, gun, working } of guns) if (FLIES.has(record.role)) add(servedBy(record.navy, gunFlak(gun, working * record.barrels), state.time))
  return total
}

/** The places a base's guns are spread over: its field, and its harbour unless it is an open anchorage. */
export function defendedPoints(world: World, base: BaseState, time: SimTime): number {
  const record = world.data.bases[base.id]
  if (!record) return 1
  return Math.max(1, (hasStrip(base) ? 1 : 0) + (recordNow(record, base, time).port === 'anchorage' ? 0 : 1))
}

/** The rest of a base's heavy guns reach a raid on one place of it with this share of their fire, as a ship's neighbours do. */
const NEIGHBOUR_SHARE = 0.3

/** What a raid on one place of a base meets: that place's share of its guns, and what the rest can reach. */
export interface PointFlak {
  /** The heavy fire that reaches it, its own and the rest's. */
  heavy: number
  light: number
}

/** `whole`: the raid is on the guns themselves, and meets them all. */
export function flakAt(state: SimState, world: World, base: BaseState, whole = false): PointFlak {
  const { heavy, light } = baseFlak(state, world, base)
  const share = whole ? 1 : 1 / defendedPoints(world, base, state.time)
  return { heavy: heavy * share + NEIGHBOUR_SHARE * heavy * (1 - share), light: light * share }
}

/** The fire a section meets there, by how it attacks: level bombers fly above the light guns, strafing fighters under the heavy. */
export function fireOn(flak: PointFlak, kind: AttackKind): number {
  if (kind === 'strafe') return flak.light
  return kind === 'level' ? 0.5 * flak.heavy : flak.heavy + flak.light
}

/** A mount shared a unit of effect is put out with a chance of 1 − exp(−this ÷ its hardness): fitted to the battery sixty 16-inch shells destroyed on Tinian. */
const GUN_OUT = 1
const HARDNESS: Readonly<Record<Emplacement, number>> = { casemate: 3, field: 1, open: 1.5, turret: 6 }
/** This share of the mounts put out are destroyed; the rest are back in so many days, if the base has supplies. */
const GUN_LOST_SHARE = 0.25
const GUN_MEND_DAYS = 3

/** What has happened to one entry of a base's guns, begun if nothing has yet. */
export function batteryState(base: BaseState, entry: number): BatteryState {
  const there = base.batteries?.find(each => each.entry === entry)
  if (there) return there
  const fresh: BatteryState = { entry, lost: 0, out: [] }
  base.batteries = [...(base.batteries ?? []), fresh].sort((a, b) => a.entry - b.entry)
  return fresh
}

/**
 * Shells or bombs fall on a base's guns: on the entries named, or on every one that works. `effect` is in bombers that
 * bomb well, `aim` the share of it that falls where it was meant. Returns the mounts put out.
 */
export function shellGuns(state: SimState, world: World, base: BaseState, effect: number, aim: number, entries?: readonly number[]): number {
  const under = gunsOf(state, world, base).filter(each => each.working > 0 && (!entries || entries.includes(each.entry)))
  const mounts = under.reduce((sum, each) => sum + each.working, 0)
  if (mounts === 0 || effect <= 0) return 0
  const roll = (): number => nextRandom(state.random, state.seed, 'shore')
  let put = 0
  for (const { entry, record, working } of under) {
    const chance = 1 - Math.exp((-(effect / mounts) * aim * GUN_OUT) / HARDNESS[record.emplacement])
    for (let mount = 0; mount < working; mount++) {
      if (roll() >= chance) continue
      put++
      const battery = batteryState(base, entry)
      if (roll() < GUN_LOST_SHARE) battery.lost++
      else battery.out.push(state.time + GUN_MEND_DAYS * SECONDS_PER_DAY)
    }
  }
  return put
}

/** Rounds a barrel has beside it: no battery's magazine is on record, so what a ship's gun of its calibre carries. */
export const roundsOf = (gun: Gun): number => defaultRounds(gun.calibreMm)

/** Once a day: a base with supplies makes up its guns' rounds and mends its mounts; without, both wait. */
export function dayOfGuns(world: World, base: BaseState, time: SimTime): void {
  if (!base.batteries) return
  const fed = base.suppliesTons > 0
  for (const battery of base.batteries) {
    battery.out = battery.out.filter(until => until > time).map(until => (fed ? until : until + SECONDS_PER_DAY))
    const record = world.data.bases[base.id]?.guns?.[battery.entry]
    const gun = record && world.data.guns[record.gun]
    if (!gun || battery.rounds === undefined) continue
    const short = roundsOf(gun) - battery.rounds
    const tons = (short * record.mounts * record.barrels * (gun.shells[0]?.weightKg ?? 0)) / 1000
    const share = tons > 0 ? Math.min(1, base.suppliesTons / tons) : 1
    base.suppliesTons -= tons * share
    if (share >= 1) delete battery.rounds
    else battery.rounds += short * share
  }
  base.batteries = base.batteries.filter(each => each.lost > 0 || each.out.length > 0 || each.rounds !== undefined)
  if (base.batteries.length === 0) delete base.batteries
}
