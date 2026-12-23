import { dayOfOrdersAshore } from '../ai/ashore.ts'
import { dayOfEstimates } from '../ai/estimate.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { timeOfDate } from '../data/check.ts'
import { addTroops, menOf } from '../logistics/supply.ts'
import type { BaseState, SimState, Troops, World } from '../state.ts'
import type { Side } from '../unit/taskForce.ts'
import { capture, dayOfLand } from './invasion.ts'
import { dayOfMarches, openMarch, startMarch } from './march.ts'
import { shipCalled, shipStopped } from './roads.ts'
import { dayOfSurrender } from './surrender.ts'
import { shellTroops } from './targets.ts'

/**
 * The land campaigns of the war's first six months, for the tests and `scripts/marchBench.ts` to play out by the rules
 * of the road, the fight ashore and giving up alone (`doc/overland-design.md`, section 7). Landings come on the day the
 * record has them, attacks are kept up, and Japan has the air. What each army is told to do is written out here, as a
 * staff would order it; the war's own staff has its say in the war itself.
 */
export interface Campaign {
  name: string
  /** Where each formation is as it opens, by base; every other garrison is empty. */
  garrisons: Record<string, string[]>
  /** Formations as they come, by the day: landed at an enemy's base, or in at one of their own. */
  come: { on: string; base: string; units: string[] }[]
  /** Marches ordered: as soon as those named are at the base they start from and, where a base is given, it is its holder's no more. */
  marches: { units: string[]; from: string; to: string; after?: string; on?: string }[]
  /** The last day a ship of the garrison's side calls, by base. */
  ships?: { base: string; until: string }[]
  /** The army already on the road as the war opens. */
  open?: { road: string; from: string; doneNmi: number; units: string[] }
  /** Where the staff's own rule has Japan's men attack or hold (`ai/ashore.ts`); elsewhere they keep attacking. */
  staff?: string[]
  /** The days' food a base has for its men from a day. */
  food?: { base: string; days: number; from: string }
  opens: string
  /** What is looked for, with the days the design worked out by hand and those of the record, and whether a constant was fitted to it. */
  events: { what: string; is: { taken?: string; before?: string; surrenders?: string; armyGivesUp?: string }; hand: readonly [string, string?]; record: string; fitted?: true }[]
}

export const CAMPAIGNS: readonly Campaign[] = [
  {
    name: 'Luzon', opens: '1941-12-08',
    garrisons: { lingayen: ['11th-division-philippine-army', '21st-division-philippine-army'], manila: ['41st-division-philippine-army', '51st-division-philippine-army', '71st-division-philippine-army', '91st-division-philippine-army', 'philippine-division'], corregidor: ['harbor-defenses-of-manila-and-subic-bays', '4th-marine-regiment'] },
    come: [{ on: '1941-12-22', base: 'lingayen', units: ['ija-48th-division'] }, { on: '1942-01-04', base: 'lingayen', units: ['ija-65th-brigade', 'ija-16th-division'] }],
    marches: [
      { units: ['41st-division-philippine-army', '51st-division-philippine-army', '71st-division-philippine-army', '91st-division-philippine-army', 'philippine-division'], from: 'manila', to: 'bataan', on: '1941-12-24' },
      { units: ['ija-48th-division'], from: 'lingayen', to: 'manila', after: 'lingayen' },
      { units: ['ija-65th-brigade', 'ija-16th-division'], from: 'lingayen', to: 'bataan', after: 'lingayen' },
      { units: ['ija-65th-brigade', 'ija-16th-division'], from: 'bataan', to: 'corregidor', after: 'bataan' },
    ],
    ships: [{ base: 'bataan', until: '1941-12-31' }],
    staff: ['bataan'],
    food: { base: 'bataan', days: 60, from: '1941-12-31' },
    events: [
      { what: 'Manila taken', is: { taken: 'manila' }, hand: ['1942-01-03'], record: '1942-01-02', fitted: true },
      { what: 'Bataan gives up', is: { surrenders: 'bataan' }, hand: ['1942-03-31'], record: '1942-04-09' },
      { what: 'Corregidor gives up', is: { surrenders: 'corregidor' }, hand: ['1942-04-06'], record: '1942-05-06' },
    ],
  },
  {
    name: 'Hong Kong', opens: '1941-12-08',
    garrisons: { 'hong-kong': ['hong-kong-garrison'] },
    open: { road: 'canton--hong-kong', from: 'canton', doneNmi: 45.3, units: ['ija-38th-division'] },
    come: [], marches: [],
    events: [{ what: 'Hong Kong gives up', is: { surrenders: 'hong-kong' }, hand: ['1941-12-21'], record: '1941-12-25', fitted: true }],
  },
  ...([false, true] as const).map((guards): Campaign => ({
    name: guards ? 'Malaya, the Guards by rail' : 'Malaya', opens: '1941-12-08',
    garrisons: { penang: ['11th-indian-division'], 'port-swettenham': ['12th-indian-brigade'], singapore: ['8th-australian-division', 'singapore-fortress'], singora: ['ija-5th-division'], bangkok: ['ija-imperial-guards-division'] },
    come: [{ on: '1942-01-24', base: 'singora', units: ['ija-18th-division'] }, { on: '1942-01-29', base: 'singapore', units: ['18th-division'] }],
    marches: [
      { units: ['ija-5th-division'], from: 'singora', to: 'penang', on: '1941-12-08' },
      ...(guards ? [{ units: ['ija-imperial-guards-division'], from: 'bangkok', to: 'singora', on: '1941-12-08' }, { units: ['ija-imperial-guards-division'], from: 'singora', to: 'penang', on: '1941-12-10' }] : [{ units: ['ija-imperial-guards-division'], from: 'bangkok', to: 'singora', on: '1942-01-06' }, { units: ['ija-imperial-guards-division'], from: 'singora', to: 'penang', on: '1942-01-10' }]),
      { units: ['ija-18th-division'], from: 'singora', to: 'penang', on: '1942-01-24' },
      { units: ['ija-5th-division', 'ija-imperial-guards-division', 'ija-18th-division'], from: 'penang', to: 'port-swettenham', after: 'penang' },
      { units: ['ija-5th-division', 'ija-imperial-guards-division', 'ija-18th-division'], from: 'port-swettenham', to: 'singapore', after: 'port-swettenham' },
    ],
    ships: [{ base: 'singapore', until: '1942-01-29' }],
    events: [
      { what: 'North-west Malaya lost', is: { taken: 'penang' }, hand: ['1941-12-19'], record: '1941-12-17' },
      { what: 'Port Swettenham taken', is: { taken: 'port-swettenham' }, hand: ['1942-01-05', '1942-01-16'], record: '1942-01-11' },
      { what: 'At the Johore strait', is: { before: 'singapore' }, hand: ['1942-01-22', '1942-02-02'], record: '1942-01-31' },
      { what: 'Singapore gives up', is: { surrenders: 'singapore' }, hand: ['1942-02-05', '1942-02-14'], record: '1942-02-15' },
    ],
  })),
  {
    name: 'Burma', opens: '1941-12-08',
    garrisons: { bangkok: ['ija-55th-division'], rangoon: ['1st-burma-division'] },
    come: [{ on: '1942-01-10', base: 'bangkok', units: ['ija-33rd-division'] }, { on: '1942-01-16', base: 'moulmein', units: ['17th-indian-division'] }],
    marches: [
      { units: ['ija-55th-division'], from: 'bangkok', to: 'moulmein', on: '1941-12-25' }, { units: ['ija-33rd-division'], from: 'bangkok', to: 'moulmein', on: '1942-01-10' },
      { units: ['ija-55th-division', 'ija-33rd-division'], from: 'moulmein', to: 'rangoon', after: 'moulmein' },
    ],
    ships: [{ base: 'rangoon', until: '1942-03-01' }],
    events: [
      { what: 'Moulmein taken', is: { taken: 'moulmein' }, hand: ['1942-02-01'], record: '1942-01-31' },
      { what: 'Rangoon taken', is: { taken: 'rangoon' }, hand: ['1942-02-16'], record: '1942-03-08' },
    ],
  },
  {
    name: 'Java', opens: '1941-12-08',
    garrisons: { batavia: ['1st-division-knil'], surabaya: ['3rd-division-knil'], tjilatjap: ['2nd-division-knil'] },
    come: [{ on: '1942-03-01', base: 'batavia', units: ['ija-2nd-division'] }, { on: '1942-03-01', base: 'surabaya', units: ['ija-48th-division'] }],
    marches: [{ units: ['ija-2nd-division'], from: 'batavia', to: 'tjilatjap', after: 'batavia' }],
    ships: [{ base: 'tjilatjap', until: '1942-03-01' }],
    events: [
      { what: 'Batavia taken', is: { taken: 'batavia' }, hand: ['1942-03-02'], record: '1942-03-05' },
      { what: 'Java\'s field army gives up', is: { armyGivesUp: 'tjilatjap' }, hand: ['1942-03-08'], record: '1942-03-08' },
    ],
  },
]

/** Fire enough on the garrison each day for the most that support is worth (`land/targets.ts`), a man. */
const FULL_SUPPORT = 0.003
const MOST_DAYS = 170
const PLENTY_TONS = 1e6

/** The day of each of a campaign's events, by what it is, and the men taken prisoner; undefined where it did not happen. */
export function campaign(world: World, war: SimState, played: Campaign, seed: number): { on: Map<string, number>; prisoners: number; log: string[] } {
  const state = structuredClone(war)
  state.seed = seed
  state.startTime = state.time = timeOfDate(played.opens)
  const at = (id: string): BaseState => state.bases.find(base => base.id === id) as BaseState
  const whole = (units: readonly string[]): Troops[] => units.map(unitId => ({ unitId, men: world.data.groundUnits[unitId]?.men ?? 0 }))
  const sideOfUnits = (units: readonly string[]): Side => (world.data.groundUnits[units[0] as string]?.navy === 'japan' ? 'japan' : 'allies')
  for (const base of state.bases) base.suppliesTons = PLENTY_TONS
  for (const [id, units] of Object.entries(played.garrisons)) at(id).garrison = whole(units)
  if (played.open) openMarch(state, world, played.open.road, played.open.from, played.open.doneNmi, whole(played.open.units))
  const on = new Map<string, number>()
  const log: string[] = []
  const told = new Set<number>()
  for (let day = 0; day < MOST_DAYS; day++) {
    for (const { units, from, to, after, on: when } of played.marches) {
      if ((when !== undefined && timeOfDate(when) > state.time) || (after !== undefined && at(after).side !== sideOfUnits(units))) continue
      const there = at(from).side === sideOfUnits(units) ? units.filter(unit => at(from).garrison.some(each => each.unitId === unit)) : []
      if (there.length > 0) startMarch(state, world, sideOfUnits(units), from, to, there)
    }
    for (const base of state.bases) {
      const until = played.ships?.find(each => each.base === base.id)?.until
      if (until !== undefined && timeOfDate(until) >= state.time) shipCalled(state, base, 'allies')
      // From then on, as wherever the record has none calling, the enemy's ships and aircraft kept them out.
      else shipStopped(state, base.id, 'allies', 'held')
      if (base.ashore && !played.staff?.includes(base.id)) base.ashore.ordered = base.ashore.side === 'japan'
      if (base.side === 'allies' && base.ashore) shellTroops(base, 'allies', FULL_SUPPORT * menOf(base.garrison), 1)
      if (played.food?.base !== base.id || base.side !== 'allies') base.suppliesTons = PLENTY_TONS
      else if (state.time >= timeOfDate(played.food.from) + played.food.days * SECONDS_PER_DAY) base.suppliesTons = 0
    }
    dayOfMarches(state, world)
    dayOfOrdersAshore(state, world)
    dayOfLand(state, world)
    dayOfSurrender(state, world)
    dayOfEstimates(state, world)
    // A landing is made in the day's hours, and its first fight is the next day's.
    for (const { on: when, base: id, units } of played.come) {
      if (timeOfDate(when) !== state.time) continue
      const [base, side] = [at(id), sideOfUnits(units)]
      if (base.side === side) addTroops(base.garrison, whole(units))
      else if (menOf(base.garrison) === 0) capture(state, world, base, side, whole(units))
      else base.ashore = { side, troops: whole(units), since: state.time, suppliesTons: PLENTY_TONS }
    }
    for (const message of state.messages) {
      if (told.has(message.id)) continue
      told.add(message.id)
      if (message.side === 'allies') log.push(`${new Date(message.time * 1000).toISOString().slice(0, 10)} ${message.kind} ${message.baseId ?? ''} ${message.detail ?? ''}`)
      for (const { what, is } of played.events) {
        const happened = message.side === 'allies' && ((message.kind === 'baseLost' && message.baseId === is.taken) || (message.kind === 'columnArrived' && message.baseId === is.before) || (message.kind === 'garrisonSurrendered' && message.baseId === (message.detail?.startsWith('The army') ? is.armyGivesUp : is.surrenders)))
        if (happened && !on.has(what)) on.set(what, state.time)
      }
    }
    if (on.size === played.events.length) break
    state.time += SECONDS_PER_DAY
  }
  return { on, prisoners: state.prisoners.allies, log }
}
