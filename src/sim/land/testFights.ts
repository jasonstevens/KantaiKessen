import { dayOfOrdersAshore } from '../ai/ashore.ts'
import { dayOfEstimates } from '../ai/estimate.ts'
import type { GroundUnit } from '../data/schema.ts'
import { menOf } from '../logistics/supply.ts'
import type { SimState, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { createWar } from '../war/scenario.ts'
import { capture, dayOfLand } from './invasion.ts'
import { shellTroops } from './targets.ts'

/**
 * Fights ashore on record, for the tests to play out by the war's own rules on the ground its base files describe
 * (`doc/bases-design.md`, 4.11). Strengths are of the opened pages named there; a man of a labour unit is entered at
 * a half, as the ground units are, and an attacker has as much fire from the sea as is any use to it.
 */
export interface Fight {
  name: string
  base: string
  date: string
  attacker: Side
  /** Men ashore at once, and the garrison's fighting men and others. */
  attackers: number
  troops: number
  others?: number
  /** How long it took on record, until the garrison was destroyed or its fight declared over. */
  days: number
  /** Men still alive there when it was over on record, where the record's end is of organized resistance and not of the garrison. */
  left?: number
  /** Whether the pace of the ground was fitted to it; the rest are a check on it. */
  fitted?: true
}

export const FIGHTS: readonly Fight[] = [
  { name: 'Attu', base: 'attu', date: '1943-05-11', attacker: 'allies', attackers: 15_000, troops: 2600, days: 19 },
  { name: 'Betio', base: 'tarawa', date: '1943-11-20', attacker: 'allies', attackers: 12_000, troops: 2636, others: 2200, days: 3.2, fitted: true },
  { name: 'Biak', base: 'biak', date: '1944-05-27', attacker: 'allies', attackers: 12_000, troops: 4000, others: 7400, days: 56, left: 4000 },
  { name: 'Buna', base: 'buna', date: '1942-11-16', attacker: 'allies', attackers: 20_000, troops: 6000, days: 67, fitted: true },
  { name: 'Eniwetok', base: 'eniwetok', date: '1944-02-17', attacker: 'allies', attackers: 9000, troops: 3500, days: 6 },
  { name: 'Guam, 1944', base: 'guam', date: '1944-07-21', attacker: 'allies', attackers: 56_000, troops: 18_500, days: 20 },
  { name: 'Iwo Jima', base: 'iwo-jima', date: '1945-02-19', attacker: 'allies', attackers: 70_000, troops: 20_933, days: 36, fitted: true },
  { name: 'Kwajalein', base: 'kwajalein', date: '1944-01-31', attacker: 'allies', attackers: 21_000, troops: 2000, others: 3000, days: 4, fitted: true },
  { name: 'Makin', base: 'makin', date: '1943-11-20', attacker: 'allies', attackers: 6470, troops: 400, others: 400, days: 3.5 },
  { name: 'Noemfoor', base: 'noemfoor', date: '1944-07-02', attacker: 'allies', attackers: 10_000, troops: 2000, days: 60 },
  { name: 'Okinawa', base: 'naha', date: '1945-04-01', attacker: 'allies', attackers: 180_000, troops: 76_000, others: 40_000, days: 82 },
  { name: 'Peleliu', base: 'palau', date: '1944-09-15', attacker: 'allies', attackers: 28_400, troops: 10_900, days: 73 },
  { name: 'Saipan', base: 'saipan', date: '1944-06-15', attacker: 'allies', attackers: 71_034, troops: 31_629, days: 24, fitted: true },
  { name: 'Tarakan, 1945', base: 'tarakan', date: '1945-05-01', attacker: 'allies', attackers: 15_532, troops: 2200, days: 52 },
  { name: 'Tinian', base: 'tinian', date: '1944-07-24', attacker: 'allies', attackers: 40_000, troops: 9000, days: 8.5, fitted: true },
  { name: 'Tulagi', base: 'tulagi', date: '1942-08-07', attacker: 'allies', attackers: 7500, troops: 1500, days: 2.5 },
]

const GARRISON = 'test-garrison'
const OTHERS = 'test-labourers'
const LANDED = 'test-landed'
/** A garrison down to this share of its men is done for: the record's own days end at the last of the fighting, not of the men. */
const DONE_FOR = 0.03
const MOST_DAYS = 200
/** Fire enough on the garrison each day for the most that support is worth (`land/targets.ts`), a man. */
const FULL_SUPPORT = 0.003

/** The war's land rules alone, on one base: its days, the days until the base was lost, and what the attackers lost. */
export function fightOut(world: World, war: SimState, fight: Fight, seed: number): { days: number; fell: number; lost: number } {
  const state = structuredClone(war)
  state.seed = seed
  state.time = Date.parse(`${fight.date}T00:00:00Z`) / 1000
  const unit = (men: number, quality?: number): GroundUnit => ({ ...(Object.values(world.data.groundUnits)[0] as GroundUnit), men, ...(quality !== undefined && { quality }) })
  const plain = unit(1)
  delete plain.quality
  const here: World = { ...world, data: { ...world.data, groundUnits: { ...world.data.groundUnits, [GARRISON]: plain, [LANDED]: plain, [OTHERS]: unit(1, 0.5) } } }
  const base = state.bases.find(each => each.id === fight.base)
  if (!base) throw new Error(`No base ${fight.base}`)
  const holder: Side = fight.attacker === 'allies' ? 'japan' : 'allies'
  if (base.side !== holder) capture(state, here, base, holder, [])
  base.garrison = [{ unitId: GARRISON, men: fight.troops }, ...(fight.others ? [{ unitId: OTHERS, men: fight.others }] : [])]
  base.suppliesTons = 1e6
  base.ashore = { side: fight.attacker, troops: [{ unitId: LANDED, men: fight.attackers }], since: state.time, suppliesTons: 1e6 }
  const began = fight.troops + (fight.others ?? 0)
  const menLeft = (side: Side): number => (base.side === side ? menOf(base.garrison) : base.ashore?.side === side ? menOf(base.ashore.troops) : 0)
  let fell = 0
  let days = 0
  while (days < MOST_DAYS && menLeft(holder) > (fight.left ?? began * DONE_FOR) && menLeft(fight.attacker) > 0) {
    // Full support from the ships off the beach, as each of these had.
    shellTroops(base, holder, FULL_SUPPORT * menLeft(holder), 1)
    dayOfOrdersAshore(state, here)
    dayOfLand(state, here)
    dayOfEstimates(state, here)
    state.time += 86_400
    days++
    if (base.side === fight.attacker && !fell) fell = days
    // Neither side is starved out here: the record's garrisons are played for how they fought.
    if (base.ashore) base.ashore.suppliesTons = 1e6
    base.suppliesTons = 1e6
  }
  return { days, fell, lost: fight.attackers - menLeft(fight.attacker) }
}

/** An opened war with nothing else in it, to fight on. */
export function emptyWar(world: World): SimState {
  const state = createWar(world, '1941-12-08', 1)
  Object.assign(state, { squadrons: [], flotillas: [], taskForces: [], marches: [] })
  for (const base of state.bases) {
    base.garrison = []
    delete base.ashore
    delete base.defence
  }
  return state
}
