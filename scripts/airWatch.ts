import { LOSS_CAUSES, type AirBench, airBenchState, isCarrier, runAirBench, type AirOutcome } from '../src/sim/air/airBench.ts'
import { fireLoad } from '../src/sim/air/readiness.ts'
import type { SpecialLedger } from '../src/sim/air/special.ts'
import { type Flight, GUN_CLASSES, type GunClass } from '../src/sim/air/types.ts'
import type { ShipType } from '../src/sim/data/schema.ts'
import { shipRecord } from '../src/sim/data/ships.ts'
import type { SimState, World } from '../src/sim/state.ts'
import type { Side, TaskForce } from '../src/sim/unit/taskForce.ts'
import { distanceNmi } from '../src/sim/world/geometry.ts'

/**
 * What an observer saw of one seed of an air bench: when each side found the other's carriers, what its strikes met
 * and did, and what its carriers had aboard as they were hit. Read from the state alone, a minute at a time.
 */
export interface SideWatch {
  /** Hours from the opening until it first sighted a force with a carrier in it, if it did. */
  sighted?: number
  /** Strikes from its carriers that set out, by what became of them. */
  strikes: { carriers: number; lesser: number; nothing: number }
  /** Hours from the opening until it first attacked a force with a carrier in it, if it did. */
  attacked?: number
  /** Aircraft that dropped at ships at sea, and the hits, by kind of attack, at carriers and at others. */
  drops: Record<'crash' | 'dive' | 'level' | 'torpedo', { carriers: number; carrierHits: number; others: number; otherHits: number }>
  /** Its strikes' and patrols' aircraft lost to fighters, and its strikes' to gunfire. */
  lostToFighters: number
  lostToGuns: number
  /** What its own carriers had aboard to burn at each bomb or torpedo hit (0 to 1), and at each carrier's first. */
  loads: number[]
  firstLoads: number[]
  /** Bombs taken by each of its carriers that was lost, and by each hit that lived. */
  bombsOnLost: number[]
  bombsOnLiving: number[]
  /** Its forces attacked from the air, by name. */
  forcesAttacked: string[]
}

/** What became of those flown into ships in one seed (`crash.ts`). */
export interface CrashWatch {
  ledger: SpecialLedger
  /** One that reached the ships' guns: what it went for, what stopped it if anything did, and whether it struck, or fell close aboard. */
  runs: { type: ShipType; stopped?: GunClass; struck: boolean; near: boolean; bomb: boolean }[]
  /** Ships struck, and ships of the other side sunk or abandoned at the end, by type. */
  struck: number
  lost: ShipType[]
}

export interface SeedRecord {
  seed: number
  crash?: CrashWatch
  outcome: Record<Side, AirOutcome>
  watch?: Record<Side, SideWatch>
}

const other = (side: Side): Side => (side === 'allies' ? 'japan' : 'allies')

function newWatch(): SideWatch {
  const none = (): SideWatch['drops']['dive'] => ({ carriers: 0, carrierHits: 0, others: 0, otherHits: 0 })
  return { strikes: { carriers: 0, lesser: 0, nothing: 0 }, drops: { crash: none(), dive: none(), level: none(), torpedo: none() }, lostToFighters: 0, lostToGuns: 0, loads: [], firstLoads: [], bombsOnLost: [], bombsOnLiving: [], forcesAttacked: [] }
}

/** Plays one seed of a bench, watched or not. */
export function playSeed(world: World, bench: AirBench, seed: number, watched: boolean, done?: (state: SimState) => void): SeedRecord {
  const state = airBenchState(world, seed, bench)
  if (bench.authorised) {
    const flights = new Set<Flight>()
    const outcome = runAirBench(world, state, bench, () => {
      for (const flight of state.flights) if (flight.attack && flight.parts.some(part => part.special)) flights.add(flight)
    })
    done?.(state)
    const typeOf = (id: string): ShipType => world.data.classes[shipRecord(world.data, id)?.class ?? '']!.type
    const runs = [...flights].flatMap(flight => flight.attack!.sections.flatMap(({ kind, run }) => (kind === 'crash' && run?.shipId !== undefined ? [run] : [])))
    return {
      seed,
      outcome,
      crash: {
        ledger: state.special!.ledger,
        runs: runs.map(run => ({ type: typeOf(run.shipId!), ...(run.stoppedBy && { stopped: run.stoppedBy }), struck: (run.crashed ?? 0) > 0, near: run.nearMisses > 0, bomb: run.released === true })),
        struck: new Set(runs.filter(run => run.crashed).map(run => run.shipId)).size,
        lost: state.ships.filter(ship => ship.side === 'allies' && (ship.sunk || ship.damage?.abandoned !== undefined)).map(ship => typeOf(ship.id)),
      },
    }
  }
  if (!watched) {
    const record = { seed, outcome: runAirBench(world, state, bench) }
    done?.(state)
    return record
  }
  const watch: Record<Side, SideWatch> = { allies: newWatch(), japan: newWatch() }
  const opened = state.time
  const hours = (): number => (state.time - opened) / 3600
  const forces = new Map<number, { taskForce: TaskForce; carrier: boolean }>()
  for (const taskForce of state.taskForces) forces.set(taskForce.id, { taskForce, carrier: taskForce.shipIds.some(id => isCarrier(world, id)) })
  const carriers = state.ships.filter(ship => isCarrier(world, ship.id))
  const flights = new Map<number, Flight>()
  const metCarriers = new Set<number>()
  const hitsBefore = new Map<string, number>()
  const loadBefore = new Map<string, number>()
  const outcome = runAirBench(world, state, bench, () => {
    // A disabled carrier left behind is a force of her own from then on (`combat/disabled.ts`).
    for (const taskForce of state.taskForces) if (!forces.has(taskForce.id)) forces.set(taskForce.id, { taskForce, carrier: taskForce.shipIds.some(id => isCarrier(world, id)) })
    for (const contact of state.contacts) {
      if (watch[contact.side].sighted === undefined && contact.lastSeen > opened && forces.get(contact.taskForceId)?.carrier) watch[contact.side].sighted = hours()
    }
    for (const flight of state.flights) {
      if (flight.mission !== 'strike' && flight.mission !== 'baseAttack' && !flight.attack) continue
      flights.set(flight.id, flight)
      if (flight.met && !metCarriers.has(flight.id) && [...forces.values()].some(force => force.carrier && force.taskForce.side !== flight.side && distanceNmi(force.taskForce.position, flight.met?.from ?? flight.position) < 5)) metCarriers.add(flight.id)
      if (flight.attack?.taskForceId !== undefined && forces.get(flight.attack.taskForceId)?.carrier) watch[flight.side].attacked ??= hours()
    }
    for (const ship of carriers) {
      const hits = (ship.damage?.bombHits ?? 0) + (ship.damage?.torpedoHits ?? 0)
      const had = hitsBefore.get(ship.id) ?? 0
      for (let hit = had; hit < hits; hit++) {
        const load = loadBefore.get(ship.id) ?? 0
        watch[ship.side].loads.push(load)
        if (hit === 0) watch[ship.side].firstLoads.push(load)
      }
      hitsBefore.set(ship.id, hits)
      loadBefore.set(ship.id, ship.sunk ? 0 : fireLoad(state, world, ship.id, true))
    }
  })
  for (const flight of flights.values()) {
    const own = watch[flight.side]
    if (flight.met) {
      own.lostToFighters += flight.met.raidLost
      watch[other(flight.side)].lostToFighters += flight.met.patrolLost
    }
    const against = flight.attack?.taskForceId === undefined ? undefined : forces.get(flight.attack.taskForceId)
    if (flight.mission === 'strike' && 'shipId' in flight.home && flight.departed) {
      if (against ? against.carrier : metCarriers.has(flight.id)) own.strikes.carriers++
      else if (against) own.strikes.lesser++
      else own.strikes.nothing++
    }
    if (against && !watch[other(flight.side)].forcesAttacked.includes(against.taskForce.name)) watch[other(flight.side)].forcesAttacked.push(against.taskForce.name)
    for (const section of flight.attack?.sections ?? []) {
      if (!section.run) continue
      own.lostToGuns += section.run.downed
      if (section.run.shipId === undefined || !against || section.kind === 'strafe') continue
      const drops = own.drops[section.kind]
      const hits = section.run.bombHits + section.run.torpedoHits + (section.run.crashed ?? 0)
      if (isCarrier(world, section.run.shipId)) {
        drops.carriers += section.kind === 'crash' ? 1 : section.run.dropped
        drops.carrierHits += hits
      } else {
        drops.others += section.kind === 'crash' ? 1 : section.run.dropped
        drops.otherHits += hits
      }
    }
  }
  for (const ship of carriers) {
    const bombs = ship.damage?.bombHits ?? 0
    if (ship.sunk || ship.damage?.abandoned !== undefined) watch[ship.side].bombsOnLost.push(bombs)
    else if (bombs > 0) watch[ship.side].bombsOnLiving.push(bombs)
  }
  done?.(state)
  return { seed, outcome, watch }
}

const mean = (values: number[]): number => (values.length === 0 ? 0 : values.reduce((sum, value) => sum + value, 0) / values.length)
const median = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0
const defined = (values: (number | undefined)[]): number[] => values.filter(value => value !== undefined)
const percent = (share: number): string => `${Math.round(100 * share)}%`

/** What a bench's seeds came to, in lines to print. */
export function summary(bench: AirBench, records: SeedRecord[]): string[] {
  const seeds = records.length
  const lines = [`${bench.name}: ${seeds} seeds, ${bench.hours} hours each`, `  recorded: ${bench.recorded}`]
  const sunkCount = new Map<string, number>()
  for (const side of ['allies', 'japan'] as const) {
    const of = (key: 'carriersSunk' | 'carriersAbandoned' | 'carriersOut' | 'bombHits' | 'torpedoHits' | 'carrierBombHits' | 'carrierTorpedoHits' | 'aircraftLost'): number => mean(records.map(record => record.outcome[side][key]))
    for (const record of records) for (const id of record.outcome[side].sunk) sunkCount.set(id, (sunkCount.get(id) ?? 0) + 1)
    lines.push(`  ${side}: a seed lost ${(of('carriersSunk') + of('carriersAbandoned')).toFixed(2)} carriers (${of('carriersSunk').toFixed(2)} sunk, ${of('carriersAbandoned').toFixed(2)} abandoned), with ${of('carriersOut').toFixed(2)} more unable to fly, and ${Math.round(of('aircraftLost'))} aircraft; took ${of('bombHits').toFixed(1)} bomb hits and ${of('torpedoHits').toFixed(2)} torpedo hits, ${of('carrierBombHits').toFixed(1)} and ${of('carrierTorpedoHits').toFixed(2)} of them on carriers`)
    lines.push(`    carriers lost to: ${LOSS_CAUSES.map(cause => `${cause} ${mean(records.map(record => record.outcome[side].lostTo[cause])).toFixed(2)}`).join(', ')}`)
  }
  const crashes = records.flatMap(record => record.crash ?? [])
  if (crashes.length > 0) {
    const runs = crashes.flatMap(each => each.runs)
    const of = (key: keyof SpecialLedger): number => mean(crashes.map(each => each.ledger[key]))
    const among = (list: CrashWatch['runs'], test: (run: CrashWatch['runs'][number]) => boolean): string => percent(list.filter(test).length / Math.max(1, list.length))
    const fell = (list: CrashWatch['runs']): string => `struck ${among(list, run => run.struck)}, close aboard ${among(list, run => run.near)}, clear ${among(list, run => !run.struck && !run.near)}`
    lines.push(`  flown into ships, a seed: ${of('sorties').toFixed(1)} left, ${of('expended').toFixed(1)} reached the guns, ${of('returned').toFixed(1)} came back; ${of('crashed').toFixed(1)} struck ${mean(crashes.map(each => each.struck)).toFixed(1)} ships, ${of('nearMisses').toFixed(1)} fell close aboard; ${of('claimed').toFixed(1)} claimed`)
    lines.push(`    of those that reached the guns: ${fell(runs)}; stopped ${among(runs, run => run.stopped !== undefined)}`)
    const stopped = runs.filter(run => run.stopped)
    lines.push(`    stopped by: ${GUN_CLASSES.map(name => `${name} ${among(stopped, run => run.stopped === name)}`).join(', ')}; of those stopped, did damage ${among(stopped, run => run.struck || run.near)}; of those that did not strike, close aboard ${among(runs.filter(run => !run.struck), run => run.near)}`)
    const bombs = runs.filter(run => run.bomb)
    if (bombs.length > 0) lines.push(`    piloted bombs let go: ${(bombs.length / seeds).toFixed(2)} a seed, ${fell(bombs)}`)
    for (const type of new Set(runs.map(run => run.type))) {
      const at = runs.filter(run => run.type === type)
      lines.push(`    at ${type}: ${among(runs, run => run.type === type)} of them, ${fell(at)}`)
    }
    const types = new Map<ShipType, number>()
    for (const each of crashes) for (const type of each.lost) types.set(type, (types.get(type) ?? 0) + 1)
    lines.push(`    ships lost, a seed: ${[...types].map(([type, count]) => `${type} ${(count / seeds).toFixed(2)}`).join(', ') || 'none'}; seeds with an escort carrier lost ${percent(crashes.filter(each => each.lost.includes('escortCarrier')).length / seeds)}`)
  }
  lines.push(`  sunk, by share of seeds: ${[...sunkCount].sort((a, b) => b[1] - a[1]).map(([id, count]) => `${id} ${percent(count / seeds)}`).join(', ')}`)
  const watched = records.flatMap(record => record.watch ?? [])
  if (watched.length === 0) return lines
  for (const side of ['allies', 'japan'] as const) {
    const own = watched.map(watch => watch[side])
    const sighted = defined(own.map(watch => watch.sighted))
    const attacked = defined(own.map(watch => watch.attacked))
    const strikes = (key: keyof SideWatch['strikes']): number => mean(own.map(watch => watch.strikes[key]))
    const flown = strikes('carriers') + strikes('lesser') + strikes('nothing')
    const share = (value: number): string => (flown === 0 ? '0%' : percent(value / flown))
    lines.push(`  ${side}, watched:`)
    lines.push(`    sighted a carrier force in ${percent(sighted.length / seeds)} of seeds, at ${median(sighted).toFixed(1)} hours (median; mean ${mean(sighted).toFixed(1)}); first attacked one in ${percent(attacked.length / seeds)}, at ${median(attacked).toFixed(1)} (mean ${mean(attacked).toFixed(1)})`)
    lines.push(`    carrier strikes ${flown.toFixed(2)}: at a carrier force ${strikes('carriers').toFixed(2)} (${share(strikes('carriers'))}), at a lesser force ${strikes('lesser').toFixed(2)} (${share(strikes('lesser'))}), found nothing ${strikes('nothing').toFixed(2)} (${share(strikes('nothing'))})`)
    for (const kind of ['crash', 'dive', 'torpedo', 'level'] as const) {
      const of = (key: keyof SideWatch['drops']['dive']): number => mean(own.map(watch => watch.drops[kind][key]))
      if (of('carriers') + of('others') > 0) lines.push(`    ${kind}: ${of('carriers').toFixed(1)} dropped at carriers (${of('carrierHits').toFixed(2)} hits), ${of('others').toFixed(1)} at other ships (${of('otherHits').toFixed(2)} hits), ${percent(of('others') / (of('carriers') + of('others')))} at others`)
    }
    lines.push(`    aircraft lost to fighters ${mean(own.map(watch => watch.lostToFighters)).toFixed(1)}, to gunfire ${mean(own.map(watch => watch.lostToGuns)).toFixed(1)}`)
    const loads = own.flatMap(watch => watch.loads)
    const firsts = own.flatMap(watch => watch.firstLoads)
    lines.push(`    its carriers' fire load at a hit ${mean(loads).toFixed(2)}, at the first ${mean(firsts).toFixed(2)}, above 0.6 at ${percent(firsts.filter(load => load > 0.6).length / Math.max(1, firsts.length))} of first hits; bombs on those lost ${mean(own.flatMap(watch => watch.bombsOnLost)).toFixed(1)}, on those that lived ${mean(own.flatMap(watch => watch.bombsOnLiving)).toFixed(1)}`)
    const forces = new Map<string, number>()
    for (const watch of own) for (const name of watch.forcesAttacked) forces.set(name, (forces.get(name) ?? 0) + 1)
    if (forces.size > 0) lines.push(`    its forces attacked, by share of seeds: ${[...forces].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} ${percent(count / seeds)}`).join(', ')}`)
  }
  return lines
}
