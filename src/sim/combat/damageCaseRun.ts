import { createState, type ShipState, type SimState, type World } from '../state.ts'
import { nextRandom } from '../core/random.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { fixWeather } from '../world/weather.ts'
import { applyBombHit, applyNearMiss, applyShellHit, applyTorpedoHit, damageStep, ensureDamage, gutted, modelOf, torpedoAlong } from './damage.ts'
import type { CaseEvent, CaseManner, DamageCase } from './damageCases.ts'
import { salvageable } from './disabled.ts'
import { tableAt } from './gunnery.ts'
import { tntKg } from './torpedo.ts'

/**
 * Runs a recorded case (`damageCases.ts`): one ship at sea in fair weather (or a heavy sea, where the record has one) with a destroyer by her, the recorded hits
 * put on her by the functions that put hits on her in the war, and damage and damage control carried forward for the
 * hours the case asks for. There is no battle and no staff: nobody tows or scuttles her. Used by the test and by
 * `scripts/damageCases.ts` only.
 */
export interface CaseRun {
  /** Sunk, or abandoned and past boarding again at the end. */
  lost: boolean
  /** Hours from the first hit to her sinking, or to her being abandoned if she never sank. */
  hours?: number
  manner?: CaseManner
  abandoned: boolean
  /** Degrees, half an hour after the first hit; unset if she had gone. */
  listAtHalfHour?: number
  /** Hours from the first hit to the fires being out for the first time; unset if she never burned, or burned to the end. */
  firesOut?: number
}

const CONSORT = { allies: 'farenholt', japan: 'yukikaze' }
const FAIR = { cloud: 0.2, kind: 'cumulus', visibilityNmi: 20, rain: false, fog: false, windKnots: 10, seaState: 3 } as const
/** The sea that `seaAt` counts as working at a ship's side as hard as it can (`damage/water.ts`). */
const HEAVY = { ...FAIR, cloud: 0.9, windKnots: 35, seaState: 7 } as const

/** The hits of a case, each at its second, in order. */
function hitsOf(events: readonly CaseEvent[]): { at: number; event: CaseEvent }[] {
  return events.flatMap(event => {
    const count = event.count ?? 1
    return Array.from({ length: count }, (_, index) => ({ at: Math.round(event.atSeconds + ((event.overSeconds ?? 0) * index) / Math.max(1, count - 1)), event }))
  }).sort((a, b) => a.at - b.at)
}

/** A weight given as "237 kg". */
const kilograms = (weapon: string): number | undefined => (weapon.endsWith(' kg') ? Number(weapon.slice(0, -3)) : undefined)

const torpedoOf = (world: World, id: string): number | undefined => {
  const torpedo = world.data.torpedoes[id]
  return torpedo && tntKg(torpedo)
}

function strike(state: SimState, world: World, ship: ShipState, item: DamageCase, event: CaseEvent): void {
  const context = { state, world }
  const random = (): number => nextRandom(state.random, state.seed, 'case')
  // How her petrol stood is the record's, where it says.
  const model = modelOf(world.data, ship.id)?.model
  if (item.before?.fuel && model) ensureDamage(ship, model).fuel ??= item.before.fuel === 'empty' ? { state: 'secured', vapour: 0, spent: true } : { state: item.before.fuel, vapour: 0 }
  const from = event.from ?? (random() < 0.5 ? 'port' : 'starboard')
  const before = item.before ?? {}
  const readiness = { fireLoad: before.fireLoad ?? 0, armed: before.armed ?? 0, loose: 0, fuelling: before.fuel === 'inUse' }
  if (event.kind === 'shells') {
    const table = world.data.rangeTables[event.weapon]
    const line = table && tableAt(table, event.rangeYards ?? 6000)
    if (!line) throw new Error(`${item.id}: no range table for "${event.weapon}" at that range.`)
    applyShellHit(context, ship, { gun: event.weapon, along: event.along ?? (random() + random()) / 2, from, angleOfFallDegrees: line.angleOfFallDegrees, sidePenetrationMm: line.sidePenetrationMm, deckPenetrationMm: line.deckPenetrationMm, obliquityDegrees: 45 * random() })
    return
  }
  if (event.kind === 'torpedo' || event.kind === 'mine') {
    const warheadKg = kilograms(event.weapon) ?? torpedoOf(world, event.weapon)
    if (warheadKg === undefined) throw new Error(`${item.id}: no torpedo "${event.weapon}".`)
    applyTorpedoHit(context, ship, { along: event.along ?? (event.kind === 'torpedo' ? torpedoAlong(random()) : 0.1 + 0.8 * random()), from, readiness, warheadKg, ...(event.shaft !== undefined && { shaft: event.shaft }), ...(event.tunnel !== undefined && { tunnel: event.tunnel }), ...(event.kind === 'mine' && { mine: true as const }) })
    return
  }
  const bombKg = kilograms(event.weapon)
  if (bombKg === undefined) throw new Error(`${item.id}: "${event.weapon}" is no weight.`)
  const along = event.along ?? 0.05 + 0.9 * random()
  if (event.kind === 'nearMiss') {
    applyNearMiss(context, ship, bombKg, along, from, event.metresOff)
    return
  }
  applyBombHit(context, ship, { bombKg, along, level: false, aircraft: readiness.fireLoad, readiness, warned: before.fuel === 'purged' })
}

function mannerOf(world: World, ship: ShipState): CaseManner | undefined {
  const how = ship.sunk?.how ?? ''
  if (how.startsWith('Blown up')) return 'blownUp'
  const damage = ship.damage
  const model = modelOf(world.data, ship.id)?.model
  if (damage?.abandoned !== undefined && model && gutted(model, damage)) return 'burned'
  if (how.startsWith('Broken')) return 'brokeInTwo'
  if (how.startsWith('Capsized')) return 'capsized'
  if (how.startsWith('Sank by')) return 'plunged'
  if (how.startsWith('Foundered')) return 'foundered'
  return undefined
}

/** One run of a case; `watch`, for looking into one, is shown the ship after every step. */
export function runCase(world: World, item: DamageCase, seed: number, watch?: (seconds: number, ship: ShipState, state: SimState) => void): CaseRun {
  const record = world.data.ships[item.ship]
  if (!record) throw new Error(`${item.id}: no ship "${item.ship}" in the data.`)
  const side = record.navy === 'japan' ? 'japan' : 'allies'
  const state = createState(seed, item.time)
  const taskForce: TaskForce = { id: state.nextId++, side, name: 'Case', position: { lat: 10, lon: 160 }, heading: 0, speedKnots: 0, shipIds: [item.ship, CONSORT[side]], outOfFuel: false, route: [], readyAt: item.before?.unready ? Infinity : item.time }
  state.taskForces.push(taskForce)
  for (const id of taskForce.shipIds) state.ships.push({ id, side, fuelTons: 1000, taskForceId: taskForce.id })
  const ship = state.ships[0] as ShipState
  fixWeather({ ...(item.before?.heavySea ? HEAVY : FAIR) })
  try {
    const hits = hitsOf(item.events)
    const run: CaseRun = { lost: false, abandoned: false }
    let lastFire = 0
    let seconds = 0
    let lastHit = 0
    let next = 0
    while (seconds <= item.hours * 3600 && !ship.sunk) {
      for (; next < hits.length && (hits[next] as { at: number }).at <= seconds; next++) {
        lastHit = seconds
        strike(state, world, ship, item, (hits[next] as { event: CaseEvent }).event)
      }
      if (ship.sunk) break
      const damage = ship.damage
      if (damage && item.before?.alongsideFrom !== undefined) {
        if (seconds >= item.before.alongsideFrom && seconds < (item.before.alongsideUntil ?? Infinity)) damage.alongside = true
        else delete damage.alongside
      }
      const step = seconds - lastHit < 3600 ? 10 : 60
      state.time += step
      seconds += step
      damageStep({ state, world }, ship, step)
      watch?.(seconds, ship, state)
      if (ship.sunk) break
      if (run.firesOut === undefined) {
        if (ship.damage?.fire.some(fire => fire > 0.05)) lastFire = seconds
        else if (lastFire > 0 && seconds - Math.max(lastFire, lastHit) > 300) run.firesOut = lastFire / 3600
      }
      if (run.listAtHalfHour === undefined && seconds >= 1800) run.listAtHalfHour = Math.abs(ship.damage?.list ?? 0)
    }
    const damage = ship.damage
    run.abandoned = damage?.abandoned !== undefined
    run.lost = ship.sunk !== undefined || (run.abandoned && !salvageable(world, ship))
    const gone = ship.sunk?.time ?? damage?.abandoned
    if (run.lost && gone !== undefined) run.hours = (gone - item.time) / 3600
    const manner = run.lost ? mannerOf(world, ship) : undefined
    if (manner) run.manner = manner
    return run
  } finally {
    fixWeather()
  }
}

export interface CaseResult {
  item: DamageCase
  /** The share of seeds she was lost in. */
  p: number
  /** The middle time to her loss, in the seeds that lose her. */
  hours?: number
  manners: [manner: string, count: number][]
  abandoned: number
  /** Middle figures over the seeds that have one. */
  list?: number
  firesOut?: number
}

function median(values: number[]): number | undefined {
  return values.toSorted((a, b) => a - b)[Math.floor(values.length / 2)]
}

/** A case over a number of seeds. */
export function resultOf(world: World, item: DamageCase, seeds: number): CaseResult {
  const runs = Array.from({ length: seeds }, (_, index) => runCase(world, item, index + 1))
  const counts = new Map<string, number>()
  for (const run of runs) if (run.lost) counts.set(run.manner ?? 'abandoned', (counts.get(run.manner ?? 'abandoned') ?? 0) + 1)
  const hours = median(runs.flatMap(run => (run.lost && run.hours !== undefined ? [run.hours] : [])))
  const list = median(runs.flatMap(run => run.listAtHalfHour ?? []))
  const firesOut = median(runs.flatMap(run => run.firesOut ?? []))
  return {
    item,
    p: runs.filter(run => run.lost).length / seeds,
    manners: [...counts].sort((a, b) => b[1] - a[1]),
    abandoned: runs.filter(run => run.abandoned).length / seeds,
    ...(hours !== undefined && { hours }),
    ...(list !== undefined && { list }),
    ...(firesOut !== undefined && { firesOut }),
  }
}

export interface Scores {
  cases: number
  /** The mean over cases of the square of the chance of loss less what happened: 0.25 is saying "even chance" of every ship. */
  loss: number
  /** Of the ships lost in the record at a known time, the share lost here within a third to three times it. */
  time: number
  /** Of the ships lost in a known manner, the share whose commonest manner here is that one. */
  manner: number
}

/** Whether a case's time to loss agrees with the record; undefined where the record gives none. */
export function timeAgrees({ item, hours }: CaseResult): boolean | undefined {
  const recorded = item.recorded.hours
  if (!item.recorded.lost || !recorded) return undefined
  return hours !== undefined && hours >= recorded[0] / 3 && hours <= recorded[1] * 3
}

/** Whether a case's commonest manner of loss agrees with the record; undefined where the record gives none. */
export function mannerAgrees({ item, manners }: CaseResult): boolean | undefined {
  if (!item.recorded.lost || !item.recorded.manner) return undefined
  return manners[0]?.[0] === item.recorded.manner
}

const shareTrue = (values: (boolean | undefined)[]): number => {
  const known = values.filter(value => value !== undefined)
  return known.filter(Boolean).length / Math.max(1, known.length)
}

export function scoresOf(results: readonly CaseResult[]): Scores {
  return {
    cases: results.length,
    loss: results.reduce((sum, { p, item }) => sum + (p - Number(item.recorded.lost)) ** 2, 0) / Math.max(1, results.length),
    time: shareTrue(results.map(timeAgrees)),
    manner: shareTrue(results.map(mannerAgrees)),
  }
}

