/**
 * Watches what the two staffs do in a war without a browser (`doc/theatre-staff-design.md`, step 0):
 *
 *   node scripts/staffWatch.ts [days] [scenario] [seed] [--summary] [--hold=guadalcanal,rabaul]
 *
 * It prints, as they happen: each force the staff forms (its mission, ships by type, men, from and to); each ship sunk
 * (how, her hits, the force and mission she was in, the nearest base and how far, and whether in action or in what
 * light); each fight ashore as it begins and ends (the men on each side, the days, who held). Every 60 days it prints
 * where each side's carriers, battleships, cruisers and destroyers lie: by port, laid up, or at sea by mission. At the
 * end come the engagements with fire, those without by light, the forces formed by mission, and the measures of the
 * design's section 8.1. `--summary` prints only what comes at the end, which has for every 30 days how Japan stands
 * against history on all losses (and on those it saw), the destroyers lost, and who holds the bases named by `--hold`.
 *
 * It reads the whole truth of the state and changes nothing, so a war it watches is the war `headless.ts` plays.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import type { ShipType } from '../src/sim/data/schema.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import { menOf } from '../src/sim/logistics/supply.ts'
import type { Engagement, ShipState } from '../src/sim/state.ts'
import { tick } from '../src/sim/step.ts'
import type { Side, TaskForce } from '../src/sim/unit/taskForce.ts'
import { SIDES } from '../src/sim/unit/taskForce.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { scoreOf } from '../src/sim/war/scoreTool.ts'
import { type Position, distanceNmi } from '../src/sim/world/geometry.ts'
import { type Light, lightAt } from '../src/sim/world/sky.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const given = process.argv.slice(2).filter(argument => !argument.startsWith('--'))
const days = Number(given[0] ?? 150)
const scenario = given[1] ?? '1942-06-08'
const seed = Number(given[2] ?? 1)
const summary = process.argv.includes('--summary')
const holds = (process.argv.find(argument => argument.startsWith('--hold='))?.slice('--hold='.length) ?? 'guadalcanal').split(',')

const world = loadWorld()
const { data } = world
const state = createWar(world, scenario, seed)
const opened = state.time

const typeOf = (id: string): ShipType => classOf(data, id)?.type ?? 'cargoShip'
const baseName = (id: string): string => (data.bases[id]?.name ?? id).replace(/ \(.*/, '')
const line = (text: string): void => {
  if (!summary) console.log(text)
}
const day = (time: number): string => `day ${Math.floor((time - opened) / SECONDS_PER_DAY)}`
const stamp = (time: number): string => `${formatTime(time)} (${day(time)})`

const BATTLESHIPS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship'])
const CARRIERS: ReadonlySet<ShipType> = new Set(['fleetCarrier', 'lightCarrier'])
const CRUISERS: ReadonlySet<ShipType> = new Set(['heavyCruiser', 'lightCruiser'])
const HEAVY: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier'])
const MERCHANTS: ReadonlySet<ShipType> = new Set(['cargoShip', 'oiler', 'transport'])
const WARSHIPS: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship', 'destroyer', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser'])
const LISTED: readonly ShipType[] = ['fleetCarrier', 'lightCarrier', 'escortCarrier', 'battleship', 'battlecruiser', 'heavyCruiser', 'lightCruiser', 'destroyer']
/** A base is counted as contested from the first day of a fight ashore on it until so long after the last. */
const CONTEST_ENDS_SECONDS = 14 * SECONDS_PER_DAY
const CONTEST_DAYS = 30
const STATION_NMI = 700
const OFF_CONTEST_NMI = 50
/** Within this of any of these is within reach of Japan's home islands. */
const HOME_NMI = 600
const HOME_ISLANDS = ['kure', 'ominato', 'sasebo', 'yokosuka'].filter(id => data.bases[id])

function byType(ids: readonly string[]): string {
  const counts = new Map<ShipType, number>()
  for (const id of ids) counts.set(typeOf(id), (counts.get(typeOf(id)) ?? 0) + 1)
  return [...counts].sort((a, b) => a[0].localeCompare(b[0])).map(([type, count]) => `${count} ${type}`).join(', ') || 'no ships'
}

/** A task force as it was last seen. */
interface Watched {
  id: number
  name: string
  side: Side
  shipIds: string[]
  /** What it is about, and what it was first sent to do (a force going home keeps that). */
  about: string
  sent: string
  /** For a force sent with oil: the force it goes to is a submarine. */
  toSubmarine: boolean
}

/** What a force is about, by the kind of its mission: `none` where the staff has given it nothing. */
function kindOf(taskForce: TaskForce): string {
  return taskForce.mission?.kind ?? (taskForce.convoy ? 'convoy' : taskForce.patrol ? 'patrol' : taskForce.rendezvous ? 'rendezvous' : 'none')
}

function whereTo(taskForce: TaskForce): string {
  const mission = taskForce.mission
  if (taskForce.convoy) return `from ${baseName(taskForce.convoy.from)} to ${baseName(taskForce.convoy.to)}`
  if (!mission) return ''
  const from = 'home' in mission ? `from ${baseName(mission.home)} ` : ''
  if ('base' in mission && mission.base !== undefined) return `${from}to ${baseName(mission.base)}`
  if (mission.kind === 'picket') return `${from}toward ${baseName(mission.toward)}`
  if ('contactId' in mission) return `${from}after contact ${mission.contactId}`
  if ('taskForceId' in mission) return `${from}to ${watched.get(mission.taskForceId)?.name ?? 'a force'}`
  return from
}

const watched = new Map<number, Watched>()
const formed: { side: Side; kind: string; time: number; ships: string[]; men: number }[] = []
/** Where each ship at sea was last seen, by the force's record: a ship detached still knows what she had sailed to do. */
const inForce = new Map<string, Watched>()

function watchForces(opening = false): void {
  for (const taskForce of state.taskForces) {
    const kind = kindOf(taskForce)
    let seen = watched.get(taskForce.id)
    if (!seen) {
      const from = taskForce.shipIds.map(id => inForce.get(id)).find(each => each !== undefined)
      const target = taskForce.mission?.kind === 'fuel' ? taskForce.mission.taskForceId : undefined
      const toSubmarine = target !== undefined && state.taskForces.find(each => each.id === target)?.submerged !== undefined
      seen = { id: taskForce.id, name: taskForce.name, side: taskForce.side, shipIds: [], about: kind, sent: kind === 'none' && from ? from.sent : kind, toSubmarine }
      watched.set(taskForce.id, seen)
      if (!opening && kind !== 'none') {
        const men = menOf(taskForce.cargo?.troops ?? [])
        formed.push({ side: taskForce.side, kind, time: state.time, ships: [...taskForce.shipIds], men })
        line(`${stamp(state.time)} ${taskForce.side} FORMED ${taskForce.name}: ${kind} ${whereTo(taskForce)}; ${byType(taskForce.shipIds)}${men > 0 ? `; ${men} men` : ''}${toSubmarine ? '; to a submarine' : ''}`)
      }
    } else if (seen.about !== kind) {
      seen.about = kind
      if (kind !== 'retire' && kind !== 'none' && kind !== 'rendezvous') seen.sent = kind
    }
    if (seen.shipIds.length !== taskForce.shipIds.length || seen.shipIds.some((id, index) => id !== taskForce.shipIds[index])) {
      seen.shipIds = [...taskForce.shipIds]
      for (const id of seen.shipIds) inForce.set(id, seen)
    }
  }
}

interface Loss {
  ship: ShipState
  type: ShipType
  force?: Watched
  torpedoesOnly: boolean
  homeNmi: number
}
const lost: Loss[] = []
const down = new Set<string>()

function nearestBase(at: Position): { id: string; nmi: number; side: Side } | undefined {
  let best: { id: string; nmi: number; side: Side } | undefined
  for (const base of state.bases) {
    const position = data.bases[base.id]?.position
    if (!position) continue
    const nmi = distanceNmi(at, position)
    if (!best || nmi < best.nmi) best = { id: base.id, nmi, side: base.side }
  }
  return best
}

function watchLosses(): void {
  for (const ship of state.ships) {
    if (!ship.sunk || down.has(ship.id)) continue
    down.add(ship.id)
    const force = inForce.get(ship.id)
    const at = ship.sunk.position
    const { shellHits = 0, bombHits = 0, torpedoHits = 0 } = ship.damage ?? {}
    const home = Math.min(...HOME_ISLANDS.map(id => distanceNmi(at, data.bases[id]!.position)))
    lost.push({ ship, type: typeOf(ship.id), ...(force && { force }), torpedoesOnly: torpedoHits > 0 && shellHits === 0 && bombHits === 0, homeNmi: home })
    const near = nearestBase(at)
    const fighting = force && state.engagements.some(engagement => engagement.lastFire !== undefined && engagement.taskForceIds.includes(force.id))
    line(`${stamp(ship.sunk.time)} ${ship.side} SUNK ${data.ships[ship.id]?.name ?? 'unnamed'} (${typeOf(ship.id)}): ${ship.sunk.how}; ${shellHits} shells, ${bombHits} bombs, ${torpedoHits} torpedoes; ${force ? `in ${force.name} (${force.about}${force.sent === force.about ? '' : `, sent to ${force.sent}`})` : 'in port'}; ${near ? `${near.nmi.toFixed(0)} nmi from ${baseName(near.id)} (${near.side})` : 'far from any base'}; ${fighting ? 'in action, ' : ''}${lightAt(ship.sunk.time, at).level}`)
  }
}

interface Fight {
  base: string
  attacker: Side
  since: number
  until?: number
  /** Men landed at most at one time, and the garrison as it began and at its most. */
  men: number
  garrison: number
  garrisonMost: number
  end?: string
}
const fights: Fight[] = []
const holders = new Map(state.bases.map(base => [base.id, base.side]))
/** When the first man was put ashore on each base, by either side. */
const ashoreFirst = new Map<string, { time: number; side: Side }>()

function watchLand(): void {
  for (const base of state.bases) {
    const open = fights.find(fight => fight.base === base.id && fight.until === undefined)
    const men = menOf(base.ashore?.troops ?? [])
    const garrison = menOf(base.garrison)
    if (base.ashore && !open) {
      fights.push({ base: base.id, attacker: base.ashore.side, since: state.time, men, garrison, garrisonMost: garrison })
      if (!ashoreFirst.has(base.id)) ashoreFirst.set(base.id, { time: state.time, side: base.ashore.side })
      line(`${stamp(state.time)} ${base.ashore.side} LANDED on ${baseName(base.id)}: ${men} men in the first wave, against ${garrison}`)
    } else if (base.ashore && open) {
      open.men = Math.max(open.men, men)
      open.garrisonMost = Math.max(open.garrisonMost, garrison)
    } else if (open) {
      open.until = state.time
      open.end = base.side === open.attacker ? 'taken' : 'thrown back'
      line(`${stamp(state.time)} ${open.attacker} at ${baseName(base.id)}: ${open.end} after ${((state.time - open.since) / SECONDS_PER_DAY).toFixed(1)} days; ${open.men} men at most, against ${open.garrison} rising to ${open.garrisonMost}`)
    }
    if (holders.get(base.id) !== base.side) {
      holders.set(base.id, base.side)
      if (!ashoreFirst.has(base.id)) ashoreFirst.set(base.id, { time: state.time, side: base.side })
      if (!open) line(`${stamp(state.time)} ${base.side} TOOK ${baseName(base.id)} without a fight, with ${garrison} men`)
    }
  }
}

interface Action {
  engagement: Engagement
  light: Light['level']
  last: number
  /** Whether anyone has fired in it: the war forgets once it is over. */
  fired: boolean
  forces: Map<number, { force: Watched; ships: string[]; about: string }>
}
const actions = new Map<number, Action>()

function watchActions(): void {
  for (const engagement of state.engagements) {
    let action = actions.get(engagement.id)
    if (!action) {
      action = { engagement, light: lightAt(engagement.opened, engagement.at).level, last: state.time, fired: false, forces: new Map() }
      actions.set(engagement.id, action)
    }
    action.last = state.time
    if (engagement.lastFire !== undefined) action.fired = true
    for (const id of engagement.taskForceIds) {
      const force = watched.get(id)
      if (force && !action.forces.has(id)) action.forces.set(id, { force, ships: [...force.shipIds], about: force.about })
    }
  }
}

/** Each day, for each base a fight ashore has been on lately: the cruisers of each side lying fit within reach of it, and its aircraft. */
const contested = new Map<string, { days: number; cruisers: Record<Side, number>; aircraft: number[] }>()
function watchContests(): void {
  for (const base of state.bases) {
    const live = fights.some(fight => fight.base === base.id && state.time - (fight.until ?? state.time) <= CONTEST_ENDS_SECONDS)
    const at = data.bases[base.id]?.position
    if (!live || !at) continue
    const kept = contested.get(base.id) ?? { days: 0, cruisers: { allies: 0, japan: 0 }, aircraft: [] }
    contested.set(base.id, kept)
    kept.days++
    kept.aircraft.push(state.squadrons.reduce((sum, squadron) => sum + ('baseId' in squadron.home && squadron.home.baseId === base.id ? squadron.strength : 0), 0))
    for (const ship of state.ships) {
      if (ship.base === undefined || ship.sunk || ship.laidUp || ship.elsewhere || !CRUISERS.has(typeOf(ship.id))) continue
      const port = data.bases[ship.base]?.position
      if (port && distanceNmi(port, at) <= STATION_NMI) kept.cruisers[ship.side]++
    }
  }
}

function whereTheyLie(): void {
  line(`\n${stamp(state.time)}: where the warships are`)
  for (const side of SIDES) {
    const places = new Map<string, string[]>()
    for (const ship of state.ships) {
      if (ship.side !== side || ship.sunk || ship.elsewhere || !LISTED.includes(typeOf(ship.id))) continue
      const place = ship.base !== undefined ? `${baseName(ship.base)}${ship.laidUp ? ', laid up' : ''}` : `at sea, ${inForce.get(ship.id)?.about ?? 'none'}`
      places.set(place, [...(places.get(place) ?? []), ship.id])
    }
    line(`  ${side}: ${[...places].sort((a, b) => b[1].length - a[1].length).map(([place, ids]) => `${place}: ${byType(ids)}`).join('; ')}`)
  }
  line('')
}

/** For every 30 days: how Japan stands, the destroyers lost since the war opened, and who holds the bases asked for. */
const months: string[] = []
function month(): void {
  const all = scoreOf(state, world, 'japan', true)
  const seen = scoreOf(state, world, 'japan')
  const destroyers = (side: Side): number => lost.filter(loss => loss.ship.side === side && loss.type === 'destroyer').length
  const held = holds.map(id => {
    const base = state.bases.find(each => each.id === id)
    return base ? `${baseName(id)} ${base.side}${base.ashore ? ` (${menOf(base.garrison)} men, ${menOf(base.ashore.troops)} ashore against them)` : ''}` : id
  })
  months.push(`Day ${Math.round((state.time - opened) / SECONDS_PER_DAY)}: Japan against history ${all.score} on all losses (bases ${all.basesScore}, ships ${all.shipsScore}), ${seen.score} on those it saw; destroyers lost: Allied ${destroyers('allies')}, Japanese ${destroyers('japan')}; ${held.join('; ')}`)
}

/** The fleet base each side's staff most wants to know about: the enemy's main one. */
const MAIN_BASE: Record<Side, string> = { allies: 'truk', japan: 'pearl-harbor' }
/** Each day: how many of the enemy's carriers and capital ships each staff has at the wrong place, and its plans held. */
const wrongly: Record<Side, { carriers: number; capitals: number; days: number }> = { allies: { carriers: 0, capitals: 0, days: 0 }, japan: { carriers: 0, capitals: 0, days: 0 } }
const heldDays = new Map<string, number>()
const heldPlans = new Map<string, Set<number>>()

/** The enemy's carriers and capital ships lying at each base, and as a side's staff has them. */
function placed(side: Side, types: ReadonlySet<ShipType>): Map<string, { believed: number; there: number }> {
  const at = new Map<string, { believed: number; there: number }>()
  const of = (id: string): { believed: number; there: number } => {
    const known = at.get(id) ?? { believed: 0, there: 0 }
    at.set(id, known)
    return known
  }
  for (const group of state.estimates[side].groups) if (group.baseId !== undefined) for (const [type, count] of Object.entries(group.types)) if (types.has(type as ShipType)) of(group.baseId).believed += count
  for (const ship of state.ships) if (ship.side !== side && ship.base !== undefined && !ship.sunk && !ship.elsewhere && types.has(typeOf(ship.id))) of(ship.base).there++
  return at
}

function watchBeliefs(): void {
  for (const side of SIDES) {
    const kept = wrongly[side]
    kept.days++
    // Only what is placed where it does not lie: a ship at sea is nowhere to be counted.
    for (const { believed, there } of placed(side, CARRIERS).values()) kept.carriers += Math.max(0, believed - there)
    for (const { believed, there } of placed(side, BATTLESHIPS).values()) kept.capitals += Math.max(0, believed - there)
  }
  for (const plan of state.plans) {
    if (plan.standing !== 'held') continue
    const key = `${plan.side} ${plan.kind}`
    heldDays.set(key, (heldDays.get(key) ?? 0) + 1)
    heldPlans.set(key, (heldPlans.get(key) ?? new Set()).add(plan.id))
  }
}

const beliefs: string[] = []
function monthOfBeliefs(): void {
  const parts = SIDES.map(side => {
    const id = MAIN_BASE[side]
    const [carriers, capitals] = [CARRIERS, BATTLESHIPS].map(types => placed(side, types).get(id) ?? { believed: 0, there: 0 }) as [{ believed: number; there: number }, { believed: number; there: number }]
    return `${side} have at ${baseName(id)} ${carriers.believed.toFixed(1)} carriers (${carriers.there} there) and ${capitals.believed.toFixed(1)} capital ships (${capitals.there} there)`
  })
  beliefs.push(`Day ${Math.round((state.time - opened) / SECONDS_PER_DAY)}: ${parts.join('; ')}`)
}

/** Looks into harbours, by their flights, as last seen, and how each came out. */
const looksOut = new Map<number, { out: (typeof state.looks)[number]; flew: boolean; aboard: boolean }>()
const looksDone: { side: Side; base: string; time: number; end: 'called off' | 'film' | 'lost' | 'saw nothing'; told: boolean; aboard: boolean }[] = []
/** Plans held back whose ships a look has since told of, and those that then went; and plans going that a look stopped. */
const lookedFor = new Map<number, { side: Side; what: string; time: number; freed?: true }>()
const stopped: { side: Side; what: string; time: number }[] = []
const stood = new Map<number, string>()
const left = new Map<number, string>()
const RESULT_SECONDS = 3 * SECONDS_PER_DAY

function watchLooks(): void {
  const now = new Set(state.looks.map(out => out.flightId))
  for (const out of state.looks) {
    const flight = state.flights.find(each => each.id === out.flightId)
    const kept = looksOut.get(out.flightId) ?? { out, flew: false, aboard: flight !== undefined && 'shipId' in flight.home }
    kept.out = out
    if (!kept.flew) kept.flew = !['arming', 'ready', 'spotting'].includes(flight?.phase ?? 'outbound')
    looksOut.set(out.flightId, kept)
  }
  for (const [id, { out, flew, aboard }] of looksOut) {
    if (now.has(id)) continue
    looksOut.delete(id)
    const end = !flew ? 'called off' : out.landed === undefined ? 'lost' : out.film ? 'film' : 'saw nothing'
    looksDone.push({ side: out.side, base: out.baseId, time: state.time, end, told: out.told === true, aboard })
    line(`${stamp(state.time)} ${out.side} LOOK at ${baseName(out.baseId)}: ${end}${out.told ? ', seen by the enemy' : ''}`)
  }
}

/** Each day, after the staffs have planned: what became of the plans a look bore on. */
function watchLookedPlans(): void {
  for (const plan of state.plans) {
    const what = `${plan.kind} at ${baseName(plan.base)}`
    const rests = plan.weighing?.rests ?? []
    const fresh = (baseId: string | undefined): boolean => baseId !== undefined && state.time - (state.estimates[plan.side].looks[baseId]?.[0]?.time ?? -Infinity) <= RESULT_SECONDS
    const known = lookedFor.get(plan.id)
    if (plan.standing === 'held' && plan.weighing?.goIfAbsent && !known && rests.some(rest => state.looks.some(out => out.side === plan.side && out.baseId === rest.baseId))) lookedFor.set(plan.id, { side: plan.side, what, time: state.time })
    if (plan.standing === 'ordered' && known && !known.freed && state.time - known.time <= 2 * RESULT_SECONDS) known.freed = true
    if (plan.standing === 'held' && stood.get(plan.id) !== 'held' && rests.some(rest => rest.from === 'look' && fresh(rest.baseId))) stopped.push({ side: plan.side, what, time: state.time })
    stood.set(plan.id, plan.standing)
    if (plan.kind === 'withdraw') left.set(plan.id, `${plan.side} ${baseName(plan.base)}, ${day(plan.since)}, ${plan.standing}`)
  }
}

/** The runs that sailed, and those of them that got there. */
const arrivedRuns = new Set<number>()

const began = performance.now()
watchForces(true)
watchLand()
whereTheyLie()
const until = opened + days * SECONDS_PER_DAY
while (state.time < until && !state.ended) {
  tick(state, world)
  // Losses are put down to the force as it was a minute ago, before the sunk ship was taken out of it.
  if (state.time % 60 !== 0) continue
  watchLosses()
  watchForces()
  watchActions()
  if (state.time % 3600 === 0) watchLand()
  if (state.time % 300 === 0) watchLooks()
  if (state.time % SECONDS_PER_DAY === 0) watchLookedPlans()
  for (const { id, mission } of state.taskForces) if (mission?.kind === 'run' && mission.there !== undefined) arrivedRuns.add(id)
  if ((state.time - opened) % (30 * SECONDS_PER_DAY) === 0) month()
  if ((state.time - opened) % (30 * SECONDS_PER_DAY) === 0) monthOfBeliefs()
  if (state.time % SECONDS_PER_DAY === 0) watchContests()
  if (state.time % SECONDS_PER_DAY === 0) watchBeliefs()
  if ((state.time - opened) % (60 * SECONDS_PER_DAY) === 0) whereTheyLie()
}
if ((state.time - opened) % (60 * SECONDS_PER_DAY) !== 0) whereTheyLie()

const pair = (count: (side: Side) => number): string => `Allied ${count('allies')}, Japanese ${count('japan')}`
const carried = (ships: readonly string[], types: ReadonlySet<ShipType>): number => ships.filter(id => types.has(typeOf(id))).length

console.log(`\nWatched ${days} days from ${scenario}, seed ${seed}, in ${((performance.now() - began) / 1000).toFixed(0)} s, to ${formatTime(state.time)}.`)
const fired = [...actions.values()].filter(action => action.fired)
const quiet = [...actions.values()].filter(action => !action.fired)
console.log(`\nEngagements with fire: ${fired.length} of ${actions.size}`)
for (const action of fired) {
  const near = nearestBase(action.engagement.at)
  const forces = [...action.forces.values()].map(each => `${each.force.side} ${each.force.name} (${each.about}: ${byType(each.ships)})`)
  console.log(`  ${stamp(action.engagement.opened)}, ${action.light}, ${((action.last - action.engagement.opened) / 3600).toFixed(1)} h, ${near ? `${near.nmi.toFixed(0)} nmi from ${baseName(near.id)}` : ''}: ${forces.join(' against ')}`)
}
console.log(`Engagements without fire: ${quiet.length} (${(['day', 'night', 'twilight'] as const).map(light => `${light} ${quiet.filter(action => action.light === light).length}`).join(', ')})`)
const kinds = [...new Set(formed.map(each => each.kind))].sort()
console.log(`\nForces formed by mission: ${kinds.map(kind => `${kind} ${formed.filter(each => each.kind === kind).length} (${pair(side => formed.filter(each => each.kind === kind && each.side === side).length)})`).join('; ')}`)

const sideLost = (side: Side): Loss[] => lost.filter(loss => loss.ship.side === side)
console.log(`\nShips sunk: ${lost.length} (${pair(side => sideLost(side).length)})`)
for (const side of SIDES) console.log(`  ${side}: ${byType(sideLost(side).map(loss => loss.ship.id))}; heavy ships: ${sideLost(side).filter(loss => HEAVY.has(loss.type)).map(loss => `${data.ships[loss.ship.id]?.name} (${loss.force?.sent ?? 'in port'})`).join(', ') || 'none'}`)

const errands = lost.filter(loss => loss.type === 'oiler' && loss.force?.sent === 'fuel')
const sorties = formed.filter(each => each.kind === 'intercept')
const lone = sorties.filter(each => each.ships.length === 1).length
const twoBattleships = sorties.filter(each => each.ships.length === 2 && carried(each.ships, BATTLESHIPS) === 2).length
const unscreened = formed.filter(each => each.kind !== 'convoy' && carried(each.ships, HEAVY) > 0 && carried(each.ships, new Set(['destroyer'])) === 0)
const oneCarrier = formed.filter(each => (each.kind === 'raid' || each.kind === 'hunt') && carried(each.ships, CARRIERS) === 1)
const nights = fired.filter(action => {
  const ships = [...action.forces.values()]
  const armed = SIDES.every(side => ships.some(each => each.force.side === side && carried(each.ships, WARSHIPS) > 0))
  const near = [...contested.keys()].some(id => distanceNmi(data.bases[id]!.position, action.engagement.at) <= OFF_CONTEST_NMI)
  return action.light === 'night' && armed && near
})
const warshipsOnly = fired.filter(action => [...action.forces.values()].every(each => each.ships.every(id => WARSHIPS.has(typeOf(id)))))
const long = fights.map(fight => ({ ...fight, days: ((fight.until ?? state.time) - fight.since) / SECONDS_PER_DAY })).sort((a, b) => b.days - a.days)[0]
const count = (kind: string): number => formed.filter(each => each.kind === kind).length
console.log('\nMeasures (doc/theatre-staff-design.md, 8.1):')
console.log(`  Oilers and tankers sent to a force out of fuel: ${count('fuel')}; sunk on the errand: ${errands.length}, of them going to a submarine ${errands.filter(loss => loss.force?.toSubmarine).length}`)
console.log(`  Sorties after a contact: ${sorties.length} (${pair(side => sorties.filter(each => each.side === side).length)}); by one ship ${lone}, by two battleships alone ${twoBattleships}`)
console.log(`  Forces formed with a heavy ship and no destroyer: ${unscreened.length}${unscreened.length > 0 ? ` (${[...new Set(unscreened.map(each => each.kind))].sort().map(kind => `${kind} ${unscreened.filter(each => each.kind === kind).length}`).join(', ')})` : ''}`)
console.log(`  Battleships and heavy cruisers sunk by torpedoes alone on such a sortie: ${lost.filter(loss => (BATTLESHIPS.has(loss.type) || loss.type === 'heavyCruiser') && loss.torpedoesOnly && loss.force?.sent === 'intercept').length}`)
console.log(`  Landings of under 1,000 men on a base holding over 2,500: ${fights.filter(fight => fight.men < 1000 && fight.garrison > 2500).length} of ${fights.length} fights ashore`)
console.log(`  Carrier forces sent out with one carrier: ${oneCarrier.length} of ${formed.filter(each => (each.kind === 'raid' || each.kind === 'hunt') && carried(each.ships, CARRIERS) > 0).length}`)
const lasting = [...contested].filter(([, each]) => each.days >= CONTEST_DAYS)
console.log(`  Bases contested for ${CONTEST_DAYS} days or more, with the cruisers lying fit within ${STATION_NMI} miles on an average day and the aircraft based there on the ${CONTEST_DAYS}th: ${lasting.map(([id, each]) => `${baseName(id)} ${each.days} days, Allied ${(each.cruisers.allies / each.days).toFixed(1)}, Japanese ${(each.cruisers.japan / each.days).toFixed(1)}, ${each.aircraft[CONTEST_DAYS - 1] ?? 0} aircraft`).join('; ') || 'none'}`)
console.log(`  Engagements with fire between warships alone: ${warshipsOnly.length}; by night, warships on both sides, within ${OFF_CONTEST_NMI} miles of a contested base: ${nights.length}`)
console.log(`  Longest spell with men of both sides on one base: ${long ? `${long.days.toFixed(1)} days (${baseName(long.base)})` : 'none'}`)
console.log(`  Forces sailed on a run: ${count('run')}, of which got there ${arrivedRuns.size}; bombardments: ${count('bombard')}`)
console.log(`  Allied merchant ships sunk within ${HOME_NMI} miles of Japan's home islands: ${lost.filter(loss => loss.ship.side === 'allies' && MERCHANTS.has(loss.type) && loss.homeNmi <= HOME_NMI).length}`)
console.log(`  Merchant ships sunk: ${pair(side => sideLost(side).filter(loss => MERCHANTS.has(loss.type)).length)}`)
const changed = state.bases.filter(base => base.taken !== undefined)
console.log(`  Bases that changed hands and are held at the end by: ${SIDES.map(side => `${side} ${changed.filter(base => base.side === side).map(base => baseName(base.id)).join(', ') || 'none'}`).join('; ')}`)
const shown = [...ashoreFirst].sort((a, b) => a[1].time - b[1].time).slice(0, 12)
console.log(`  First men ashore: ${shown.map(([id, each]) => `${baseName(id)} ${formatTime(each.time)}`).join('; ') || 'none'}`)
console.log(`  Bases taken, by the day: ${changed.map(base => ({ base, day: Math.round((base.taken! - opened) / SECONDS_PER_DAY) })).sort((a, b) => a.day - b.day).map(({ base, day }) => `${baseName(base.id)} ${day}`).join('; ') || 'none'}`)
console.log(`\nEvery 30 days:\n${months.map(each => `  ${each}`).join('\n')}`)
console.log(`\nWhat each staff had at the enemy's main fleet base (doc/intelligence-play-design.md, 13):\n${beliefs.map(each => `  ${each}`).join('\n')}`)
console.log(`  Placed on an average day at a base where they did not lie: ${SIDES.map(side => `${side} ${(wrongly[side].carriers / Math.max(1, wrongly[side].days)).toFixed(1)} carriers and ${(wrongly[side].capitals / Math.max(1, wrongly[side].days)).toFixed(1)} capital ships`).join('; ')}`)
console.log(`  Plans held, and the days they stood so: ${[...heldDays].sort((a, b) => a[0].localeCompare(b[0])).map(([key, held]) => `${key} ${heldPlans.get(key)?.size ?? 0} (${held})`).join('; ') || 'none'}`)
for (const side of SIDES) {
  const own = looksDone.filter(each => each.side === side)
  const flown = own.filter(each => each.end !== 'called off')
  const ended = (end: string): number => own.filter(each => each.end === end).length
  console.log(`  Looks by ${side}: ${flown.length} flown (${((flown.length * 7) / days).toFixed(1)} a week, ${flown.filter(each => each.aboard).length} from ships), ${ended('film')} brought film, ${ended('saw nothing')} saw nothing, ${ended('lost')} lost, ${ended('called off')} called off, ${flown.filter(each => each.told).length} seen by the enemy; at ${[...new Set(flown.map(each => each.base))].map(id => `${baseName(id)} ${flown.filter(each => each.base === id).length}`).join(', ') || 'none'}`)
}
console.log(`  Plans held that a look was sent for: ${[...lookedFor.values()].map(each => `${each.side} ${each.what}, ${day(each.time)}${each.freed ? ', then went' : ''}`).join('; ') || 'none'}`)
console.log(`  Plans a look stopped: ${stopped.map(each => `${each.side} ${each.what}, ${day(each.time)}`).join('; ') || 'none'}`)
console.log(`  Harbours left because the enemy had looked: ${[...left.values()].join('; ') || 'none'}`)
console.log(`  First men ashore at ${holds.map(id => { const first = ashoreFirst.get(id); return `${baseName(id)}: ${first ? `${first.side}, ${day(first.time)}` : 'none'}` }).join('; ')}`)
