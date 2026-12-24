/**
 * Plays the war without a browser, each side's staff against the other's, and prints what happened:
 *
 *   node scripts/headless.ts [days] [scenario] [--seed=1] [--engaged] [--log] [--causes] [--bases]
 *
 * Each month it prints how Japan stands to special attack, the bases that changed hands and the ships each side lost, beside what history has for the
 * same month (from the dates in `bases/` and the fates in `ships/`). `--log` prints the staff's landings, the
 * bases taken and the staffs' plans, each as it is made, held or ruled, as they happen. It ends with each side's losses by type of ship beside history's for the same days,
 * so runs of several seeds can be set side by side; `--causes` adds how each side's ships went down. How long the run took is printed for interest; it is held to no target.
 *
 * It ends with a fuel report: ship-hours spent dry at sea by side and year, the oilers and tankers lost by cause,
 * the ships lost to storms while their force lay adrift, and the oilers sent to forces out of fuel and how many
 * reached them.
 *
 * Then an admirals report: the commands given with a journey to the new flagship, by side, and how long the journeys
 * took; and the runs and covering forces whose arrival the staff timed by night or by day, as their admirals inclined.
 *
 * And a fleets report: the fleets each side's staff formed and when, who commanded each in turn and for how long, and
 * how many task forces were in each.
 *
 * `--bases` adds a report on the bases (`doc/bases-design.md`, 9): squadrons grounded for want of stores and where, coast guns
 * and what they were at, fields opened late, bases fought over and for how long, and hours spent unloading.
 *
 * At every tick it checks that no ship is on land (`shipsOnLand`: task forces, ships in action and flotillas, and
 * every ten minutes each ship on her station), prints the count at the end, and exits with an error if there were any.
 */
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { sideOf, timeOfDate } from '../src/sim/data/check.ts'
import { fieldsOf } from '../src/sim/land/fields.ts'
import { foughtFor, pressed } from '../src/sim/land/targets.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import { GREEN_SHARE, LEAST_SENT, LOOK_BACK_DAYS, LOSS_SHARE, specialCase, specialPractice } from '../src/sim/air/special.ts'
import { sortieTons } from '../src/sim/logistics/supply.ts'
import { tick } from '../src/sim/step.ts'
import { commanderOf } from '../src/sim/unit/admiral.ts'
import { LOST } from '../src/sim/war/comparison.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { shipsOnLand } from '../src/sim/war/onLand.ts'
import { scoreOf } from '../src/sim/war/scoreTool.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const days = Number(process.argv[2] ?? 1350)
const world = loadWorld()
const state = createWar(world, process.argv.slice(3).find(argument => !argument.startsWith('--')) ?? '1941-12-08', Number(process.argv.find(argument => argument.startsWith('--seed='))?.slice(7) ?? 1))
const log = process.argv.includes('--log')

/** With --engaged, prints the forces in action after any day spent mostly in action, to find fights that never end. */
let dumps = 0
function printEngaged(): void {
  if (!process.argv.includes('--engaged') || dumps++ >= 3) return
  console.log(`${formatTime(state.time)}: salvos ${state.salvos.length}, torpedoes ${state.torpedoes.length}`)
  for (const engagement of state.engagements) {
    for (const id of engagement.taskForceIds) {
      const taskForce = state.taskForces.find(candidate => candidate.id === id)
      if (taskForce) console.log(`In action: ${taskForce.name} (${taskForce.side}) ${JSON.stringify(taskForce.battle)}`)
    }
  }
}

const HEAVY = new Set(['battlecruiser', 'battleship', 'escortCarrier', 'fleetCarrier', 'heavyCruiser', 'lightCarrier', 'lightCruiser'])
/** A ship's column in the table: carriers, battleships and cruisers by name, the rest by number. */
function describe(ids: string[]): string {
  const heavy = ids.filter(id => HEAVY.has(classOf(world.data, id)?.type ?? '')).map(id => world.data.ships[id]?.name ?? id)
  const rest = ids.length - heavy.length
  return [...heavy, ...(rest > 0 ? [`${rest} smaller`] : [])].join(', ') || 'none'
}

/** What history has for a stretch of the war: the bases that changed hands and the ships sunk, by the side that lost them. */
function history(from: number, to: number): { bases: string[]; lost: Record<'allies' | 'japan', string[]> } {
  const bases: string[] = []
  for (const record of Object.values(world.data.bases)) {
    record.owners.forEach((owner, index) => {
      const time = timeOfDate(owner.from)
      if (index > 0 && time >= from && time < to) bases.push(`${record.name.replace(/ \(.*/, '')} to ${owner.side}`)
    })
  }
  const lost: Record<'allies' | 'japan', string[]> = { allies: [], japan: [] }
  for (const [id, ship] of Object.entries(world.data.ships)) {
    if (!LOST.has(ship.fate.kind) || ship.fate.date === undefined) continue
    const time = timeOfDate(ship.fate.date)
    if (time >= from && time < to) lost[sideOf(ship.navy)].push(id)
  }
  return { bases, lost }
}

const holders = new Map(state.bases.map(base => [base.id, base.side]))
const sunk = new Set<string>()
let monthFrom = state.time
let taken: string[] = []
let lost: Record<'allies' | 'japan', string[]> = { allies: [], japan: [] }
let seenMessage = 0
/** The staffs' plans as last printed, so each is printed when it is made and when it changes. */
const seenPlans = new Map<number, string>()
let hotSeconds = 0
/** Ships found on land, tick by tick, and the first few of them. */
let onLand = 0
const firstOnLand: string[] = []

/** How Japan stands to special attack: the three things it hangs on, when it was proposed, and its account. */
function specialReport(): void {
  const practice = specialPractice(world.data, state.time)
  if (!practice) return
  const { sent, lost: gone, green, landings } = specialCase(state, world, 'japan', practice)
  console.log(`  Kamikaze attacks: ${gone} of ${sent} aircraft sent at ships lost in ${LOOK_BACK_DAYS} days (${LOSS_SHARE * 100}% of ${LEAST_SENT} wanted), ${Math.round(green * 100)}% in squadrons of new crews (${GREEN_SHARE * 100}% wanted), the enemy inside the line at ${landings.join(', ') || 'nowhere'}`)
  const special = state.special
  if (special?.proposed === undefined) return
  console.log(`    proposed ${formatTime(special.proposed).split(',')[0]} for ${special.proposedFor}${special.met === undefined ? '' : `, first met ${formatTime(special.met).split(',')[0]}`}; ${Object.entries(special.ledger).map(([what, count]) => `${what} ${count}`).join(', ')}`)
}

function month(): void {
  const was = history(monthFrom, state.time)
  console.log(`\n${formatTime(monthFrom).split(',')[0]} to ${formatTime(state.time).split(',')[0]}`)
  console.log(`  Bases taken: ${taken.join('; ') || 'none'}`)
  console.log(`    in history: ${was.bases.join('; ') || 'none'}`)
  for (const side of ['allies', 'japan'] as const) {
    console.log(`  ${side} lost: ${describe(lost[side])}`)
    console.log(`    in history: ${describe(was.lost[side])}`)
  }
  const japan = scoreOf(state, world, 'japan', true)
  const seen = scoreOf(state, world, 'japan')
  console.log(`  Japan against history, on all losses: ${japan.score} (bases ${japan.basesScore}, ships ${japan.shipsScore}); on those it saw: ${seen.score} (ships ${seen.shipsScore}); merchant ships lost: allies ${japan.enemy.merchants}, japan ${japan.own.merchants}`)
  specialReport()
  monthFrom = state.time
  taken = []
  lost = { allies: [], japan: [] }
}

/** The fuel report's tallies (`fuelHour`, `fuelReport`). */
const dryHours: Record<string, number> = {}
const adrift = new Set<string>()
const adriftWhenLost = new Set<string>()
const rescues = new Map<number, number>()
let rescuesSent = 0
let rescuesDone = 0
/** Rendezvous for oil ordered, and kept (the two forces met), by the force taking the oil and when it was ordered. */
const meetings = new Set<string>()
const met = new Set<string>()
/** Once an hour: the dry ships at sea, the ships in forces lying adrift, and the oilers sent out to forces out of fuel. */
function fuelHour(): void {
  const year = new Date(state.time * 1000).getUTCFullYear()
  const byId = new Map(state.ships.map(ship => [ship.id, ship]))
  // Lost within the hour while her force lay adrift.
  for (const id of adrift) if (byId.get(id)?.sunk) adriftWhenLost.add(id)
  adrift.clear()
  for (const taskForce of state.taskForces) {
    for (const id of taskForce.shipIds) {
      const ship = byId.get(id)
      if (!ship || ship.sunk) continue
      if (ship.fuelTons <= 0) dryHours[`${taskForce.side} ${year}`] = (dryHours[`${taskForce.side} ${year}`] ?? 0) + 1
      if (taskForce.outOfFuel || ship.fuelTons <= 0) adrift.add(id)
    }
    const meeting = (taskForce as { rendezvous?: { role: string; phase: string; since: number } }).rendezvous
    if (meeting?.role === 'take') {
      meetings.add(`${taskForce.id}:${meeting.since}`)
      if (meeting.phase === 'together') met.add(`${taskForce.id}:${meeting.since}`)
    }
    if (taskForce.mission?.kind === 'fuel' && !rescues.has(taskForce.id)) {
      rescues.set(taskForce.id, taskForce.mission.taskForceId)
      rescuesSent++
    }
  }
  for (const [oilerId, targetId] of [...rescues]) {
    const oiler = state.taskForces.find(each => each.id === oilerId)
    if (oiler?.mission?.kind === 'fuel') continue
    rescues.delete(oilerId)
    const target = state.taskForces.find(each => each.id === targetId)
    if (target && !target.outOfFuel && target.shipIds.every(id => (byId.get(id)?.fuelTons ?? 0) > 0)) rescuesDone++
  }
}

/** How a ship went down, in a few words: the cause as recorded, shorn of names and places, and what mostly hit her. */
function causeOf(ship: (typeof state.ships)[number]): string {
  const hits = { shells: ship.damage?.shellHits ?? 0, bombs: 4 * (ship.damage?.bombHits ?? 0), torpedoes: 10 * (ship.damage?.torpedoHits ?? 0) }
  const most = Object.entries(hits).sort((a, b) => b[1] - a[1])[0]
  if (!most || most[1] === 0) return (ship.damage?.stormDays ?? 0) > 0 || /typhoon/i.test(ship.sunk?.how ?? '') ? 'storm' : (ship.sunk?.how ?? '').replace(/ (at|off|by|in|of) .*/, '').toLowerCase()
  return `mostly ${most[0]}`
}

function fuelReport(): void {
  console.log('\nFuel:')
  const years = [...new Set(Object.keys(dryHours).map(key => key.split(' ')[1]))].sort((a, b) => (a ?? '').localeCompare(b ?? ''))
  for (const side of ['allies', 'japan'] as const) console.log(`  ${side} ship-hours dry at sea: ${years.map(year => `${year} ${dryHours[`${side} ${year}`] ?? 0}`).join(', ') || 'none'}`)
  for (const side of ['allies', 'japan'] as const) {
    const causes = new Map<string, number>()
    let lost = 0
    for (const ship of state.ships) {
      if (!ship.sunk || ship.side !== side || classOf(world.data, ship.id)?.type !== 'oiler') continue
      lost++
      const cause = causeOf(ship)
      causes.set(cause, (causes.get(cause) ?? 0) + 1)
    }
    const history = whole.lost[side].filter(id => classOf(world.data, id)?.type === 'oiler').length
    console.log(`  ${side} oilers and tankers lost: ${lost} (history, named oilers: ${history}); ${[...causes].sort((a, b) => b[1] - a[1]).map(([cause, count]) => `${cause} ${count}`).join(', ') || 'none'}`)
  }
  for (const side of ['allies', 'japan'] as const) {
    const lost = state.ships.filter(ship => ship.sunk && ship.side === side && adriftWhenLost.has(ship.id) && causeOf(ship) === 'storm')
    console.log(`  ${side} ships lost to storms while adrift: ${lost.length} (${describe(lost.map(ship => ship.id))})`)
  }
  console.log(`  Oilers sent to forces out of fuel: ${rescuesSent}, reached and fuelled them: ${rescuesDone}`)
  console.log(`  Rendezvous for oil ordered: ${meetings.size}, kept: ${met.size}`)
  const stranded = state.taskForces.filter(taskForce => taskForce.outOfFuel)
  console.log(`  Forces adrift at the end: ${stranded.length}${stranded.length > 0 ? ` (${stranded.slice(0, 6).map(each => `${each.side} ${each.name}, ${each.shipIds.length} ships at ${each.position.lat.toFixed(0)}, ${each.position.lon.toFixed(0)}`).join('; ')})` : ''}`)
}

/** The bases report's tallies (`basesHour`, `basesReport`). */
const flying = { allies: { days: 0, grounded: 0 }, japan: { days: 0, grounded: 0 } }
const groundedAt = new Map<string, { grounded: number; days: number }>()
const contested = new Map<string, { days: number; heldOut: number; pressed: number; longest: number; run: number }>()
let shoreActions = 0
let unloadingHours = 0
let seenShore = 0
function basesHour(): void {
  unloadingHours += state.taskForces.filter(taskForce => taskForce.unloading).length
  for (const message of state.messages) {
    if (message.id <= seenShore || message.kind !== 'shoreFire') continue
    seenShore = message.id
    if (message.taskForceId === undefined) shoreActions++
  }
  if (state.time % SECONDS_PER_DAY !== 0) return
  for (const squadron of state.squadrons) {
    const id = 'baseId' in squadron.home ? squadron.home.baseId : undefined
    const base = state.bases.find(each => each.id === id)
    const aircraft = world.data.aircraft[squadron.aircraft]
    if (!base || !aircraft || squadron.strength <= 0) continue
    const at = groundedAt.get(base.id) ?? { grounded: 0, days: 0 }
    groundedAt.set(base.id, at)
    at.days++
    flying[squadron.side].days++
    if (base.suppliesTons >= sortieTons(world.data, aircraft, false)) continue
    at.grounded++
    flying[squadron.side].grounded++
  }
  for (const base of state.bases) {
    const fight = contested.get(base.id) ?? { days: 0, heldOut: 0, pressed: 0, longest: 0, run: 0 }
    fight.run = foughtFor(base) ? fight.run + 1 : 0
    if (!base.ashore && fight.days === 0 && fight.heldOut === 0) continue
    if (foughtFor(base)) fight.days++
    else if (base.ashore) fight.heldOut++
    if (pressed(world.data, base)) fight.pressed++
    fight.longest = Math.max(fight.longest, fight.run)
    contested.set(base.id, fight)
  }
}
function basesReport(): void {
  const name = (id: string): string => (world.data.bases[id]?.name ?? id).replace(/ \(.*/, '')
  console.log('\nBases:')
  for (const side of ['allies', 'japan'] as const) console.log(`  ${side} squadron-days at bases: ${flying[side].days}, grounded for want of stores: ${flying[side].grounded} (${((100 * flying[side].grounded) / Math.max(1, flying[side].days)).toFixed(1)}%)`)
  const worst = [...groundedAt].filter(([, at]) => at.grounded > 0).sort((a, b) => b[1].grounded - a[1].grounded).slice(0, 12)
  console.log(`  Grounded most: ${worst.map(([id, at]) => `${name(id)} ${at.grounded} of ${at.days}`).join('; ') || 'nowhere'}`)
  console.log(`  Coast guns opened fire: ${shoreActions} actions; force-hours spent unloading: ${unloadingHours}`)
  console.log(`  Bases fought over: ${[...contested].sort((a, b) => b[1].days - a[1].days).slice(0, 15).map(([id, fight]) => `${name(id)} ${fight.days} days, ${fight.pressed} pressed, longest ${fight.longest}, beaten men inland ${fight.heldOut}`).join('; ') || 'none'}`)
  let due = 0
  const late: string[] = []
  for (const base of state.bases) {
    const record = world.data.bases[base.id]
    if (!record || base.taken !== undefined) continue
    for (const field of fieldsOf(record)) {
      const opens = field.from === undefined ? undefined : timeOfDate(field.from)
      if (opens === undefined || opens <= state.startTime || opens > state.time - 3 * SECONDS_PER_DAY || sideOf(field.navy) !== base.side) continue
      due++
      if (!base.fields?.some(each => each.name === field.name && each.open)) late.push(`${field.name} (${name(base.id)})`)
    }
  }
  console.log(`  Fields due to open at bases held throughout: ${due}, not open: ${late.length}${late.length > 0 ? ` (${late.slice(0, 12).join(', ')})` : ''}`)
}

/** The admirals report's tallies (`admiralsHour`, `admiralsReport`): journeys by admiral and arrival, and timed operations by force. */
const journeys = new Map<string, { side: string; hours: number; ashore: boolean }>()
const timedOps = new Map<number, { side: string; timed: string; kind: string }>()
function admiralsHour(): void {
  for (const admiral of state.admirals) {
    const travel = admiral.travel
    if (!travel) continue
    const key = `${admiral.id}:${travel.arrives}`
    if (!journeys.has(key)) journeys.set(key, { side: admiral.side, hours: Math.max(0, (travel.arrives - state.time) / 3600), ashore: 'base' in travel })
  }
  for (const taskForce of state.taskForces) {
    const mission = taskForce.mission
    if (mission && (mission.kind === 'cover' || mission.kind === 'reinforce') && mission.timed && !timedOps.has(taskForce.id)) timedOps.set(taskForce.id, { side: taskForce.side, timed: mission.timed, kind: mission.kind })
  }
}

/** Who commanded a force at some time, how many forces each, and what the killed were commanding when they went down (`admiralsTick`). */
const commanded = new Map<string, Set<number>>()
const lastForce = new Map<string, string>()
const deaths: string[] = []
function admiralsTick(): void {
  if (state.time % 600 === 0) {
    for (const taskForce of state.taskForces) {
      const commander = commanderOf(state, taskForce)
      if (!commander) continue
      const forces = commanded.get(commander.id) ?? new Set<number>()
      forces.add(taskForce.id)
      commanded.set(commander.id, forces)
    }
  }
  for (const admiral of state.admirals) {
    if (admiral.killed) {
      if (lastForce.has(admiral.id) && !deaths.some(each => each.startsWith(`${admiral.id} `))) deaths.push(`${admiral.id} ${formatTime(admiral.killed.time).split(',')[0]}: ${lastForce.get(admiral.id)}`)
      continue
    }
    if (admiral.flagship === undefined || state.time % 60 !== 0) continue
    const ship = state.ships.find(each => each.id === admiral.flagship)
    const taskForce = ship?.taskForceId === undefined ? undefined : state.taskForces.find(each => each.id === ship.taskForceId)
    if (!taskForce) continue
    const mission = taskForce.mission?.kind ?? 'none'
    const previous = lastForce.get(admiral.id)
    // A force that retires keeps the mission it was on before, for the tally.
    const kind = mission === 'retire' && previous?.startsWith(`${taskForce.name} (`) ? previous.slice(taskForce.name.length + 2).split(',')[0] : mission
    const heavy = taskForce.shipIds.filter(id => HEAVY.has(classOf(world.data, id)?.type ?? '')).length
    lastForce.set(admiral.id, `${taskForce.name} (${kind}, ${taskForce.shipIds.length} ships, ${heavy} heavy, flagship ${admiral.flagship}, ${commanderOf(state, taskForce) === admiral ? 'commanding' : 'second'})`)
  }
}

function admiralsReport(): void {
  console.log('\nAdmirals:')
  for (const side of ['allies', 'japan'] as const) {
    const mine = [...journeys.values()].filter(each => each.side === side && !each.ashore)
    const hours = mine.map(each => each.hours).sort((a, b) => a - b)
    const median = hours[Math.floor(hours.length / 2)] ?? 0
    console.log(`  ${side} commands given with a journey: ${mine.length}${mine.length > 0 ? ` (median ${median.toFixed(0)} hours, longest ${(hours[hours.length - 1] ?? 0).toFixed(0)})` : ''}; flags flown ashore: ${[...journeys.values()].filter(each => each.side === side && each.ashore).length}`)
    const ops = [...timedOps.values()].filter(each => each.side === side)
    const count = (timed: string, kind: string): number => ops.filter(each => each.timed === timed && each.kind === kind).length
    console.log(`  ${side} operations timed by night: ${count('night', 'reinforce')} runs, ${count('night', 'cover')} covering forces; by day: ${count('day', 'reinforce')} runs, ${count('day', 'cover')} covering forces`)
    const commanders = state.admirals.filter(admiral => admiral.side === side)
    console.log(`  ${side} admirals at the end: ${commanders.filter(admiral => admiral.flagship !== undefined).length} with a flag afloat, ${commanders.filter(admiral => admiral.killed).length} killed, ${commanders.filter(admiral => admiral.leave).length} on leave or away, of ${commanders.length}`)
    const ever = commanders.filter(admiral => commanded.has(admiral.id))
    console.log(`  ${side} admirals who commanded a force: ${ever.length} of ${commanders.length}: ${ever.map(admiral => `${admiral.id} ${commanded.get(admiral.id)?.size}`).join(', ')}`)
    console.log(`  ${side} never: ${commanders.filter(admiral => !commanded.has(admiral.id)).map(admiral => `${admiral.id}${admiral.killed ? ' (killed)' : admiral.leave ? ` (${admiral.leave.until === undefined ? 'gone' : 'on leave'})` : ''}`).join(', ') || 'none'}`)
  }
  const notYet = Object.keys(world.data.admirals).filter(id => !state.admirals.some(admiral => admiral.id === id))
  console.log(`  Not in this war: ${notYet.join(', ') || 'none'}`)
  console.log(`  Killed, and what each was in when he went down:${deaths.length > 0 ? '' : ' none'}`)
  for (const death of deaths) console.log(`    ${death}`)
}

/** The fleets report's tallies (`fleetsHour`, `fleetsReport`): each fleet's commanders in turn, and the forces that were in it. */
const fleetsSeen = new Map<number, { side: string; formed: number; turns: { name: string; admiral: string; since: number; until: number }[]; forces: Set<number> }>()
function fleetsHour(): void {
  for (const fleet of state.fleets) {
    const seen = fleetsSeen.get(fleet.id) ?? { side: fleet.side, formed: state.time, turns: [], forces: new Set<number>() }
    fleetsSeen.set(fleet.id, seen)
    for (const taskForce of state.taskForces) if (taskForce.fleetId === fleet.id) seen.forces.add(taskForce.id)
    if (!fleet.commander) continue
    const turn = seen.turns.at(-1)
    const admiral = `${fleet.commander.admiral}${fleet.commander.acting ? ' (acting)' : ''}`
    if (turn?.admiral === admiral && turn.since === fleet.commander.since) turn.until = state.time
    else seen.turns.push({ name: fleet.name, admiral, since: fleet.commander.since, until: state.time })
  }
}

function fleetsReport(): void {
  console.log(`\nFleets:${fleetsSeen.size === 0 ? ' none' : ''}`)
  for (const seen of fleetsSeen.values()) {
    console.log(`  ${seen.side}, formed ${formatTime(seen.formed).split(',')[0]}, ${seen.forces.size} task forces in it: ${seen.turns.map(turn => `${turn.name} under ${turn.admiral} ${Math.round((turn.until - turn.since) / SECONDS_PER_DAY)} days`).join(', ')}`)
  }
}

const began = performance.now()
const startedAt = state.time
for (let day = 0; day < days; day++) {
  const until = state.time + SECONDS_PER_DAY
  let hot = 0
  while (state.time < until && !state.ended) {
    if (state.hot) hot++
    tick(state, world)
    admiralsTick()
    if (state.time % 3600 === 0) {
      fuelHour()
      if (process.argv.includes('--bases')) basesHour()
      admiralsHour()
      fleetsHour()
    }
    const aground = shipsOnLand(state, world, state.time % 600 === 0)
    onLand += aground.length
    for (const each of aground.slice(0, 5 - firstOnLand.length)) firstOnLand.push(`${formatTime(state.time)}: ${each}`)
  }
  hotSeconds += hot
  if (hot > SECONDS_PER_DAY / 2) printEngaged()
  for (const base of state.bases) {
    if (holders.get(base.id) === base.side) continue
    holders.set(base.id, base.side)
    taken.push(`${(world.data.bases[base.id]?.name ?? base.id).replace(/ \(.*/, '')} to ${base.side}`)
    if (log) console.log(`${formatTime(state.time)}: ${world.data.bases[base.id]?.name ?? base.id} falls to ${base.side}`)
  }
  for (const ship of state.ships) {
    if (!ship.sunk || sunk.has(ship.id) || ship.id.includes('~')) continue
    sunk.add(ship.id)
    lost[ship.side].push(ship.id)
  }
  if (log) {
    for (const plan of state.plans) {
      const stands = `${plan.standing}${plan.ruling ? `, ruled ${plan.ruling}` : ''}`
      if (seenPlans.get(plan.id) === stands) continue
      seenPlans.set(plan.id, stands)
      console.log(`${formatTime(state.time)}: ${plan.side} plan, ${plan.kind} at ${world.data.bases[plan.base]?.name ?? plan.base}, ${stands}: ${plan.why}`)
    }
    for (const taskForce of state.taskForces) {
      if (taskForce.id <= seenMessage || !taskForce.mission || taskForce.mission.kind === 'retire') continue
      console.log(`${formatTime(state.time)}: ${taskForce.side} ${taskForce.name} (${taskForce.mission.kind}, ${taskForce.shipIds.length} ships${taskForce.cargo ? `, ${taskForce.cargo.troops.reduce((sum, each) => sum + each.men, 0)} men` : ''})`)
    }
    seenMessage = Math.max(seenMessage, ...state.taskForces.map(taskForce => taskForce.id))
  }
  if ((day + 1) % 30 === 0 || day === days - 1 || state.ended) month()
  if (state.ended) {
    console.log(`\nThe war ended on ${formatTime(state.ended.time)}${state.ended.beaten ? `, ${state.ended.beaten} beaten outright` : ''}: allies ${scoreOf(state, world, 'allies').result} (${scoreOf(state, world, 'allies').score}), japan ${scoreOf(state, world, 'japan').result} (${scoreOf(state, world, 'japan').score}).`)
    break
  }
}
const seconds = (performance.now() - began) / 1000
const held = { allies: 0, japan: 0 }
for (const base of state.bases) held[base.side]++
console.log(`\n${days} days to ${formatTime(state.time)} in ${seconds.toFixed(1)} s (${hotSeconds} s of it in action): Allies hold ${held.allies} bases and Japan ${held.japan}; ${state.taskForces.length} task forces at sea.`)
console.log(`Ships found on land: ${onLand}${firstOnLand.length > 0 ? `, the first ${firstOnLand.join('; ')}` : ''}.`)
if (onLand > 0) process.exitCode = 1

/** Each side's losses over the whole run by type of ship, beside history's for the same days. */
const whole = history(startedAt, state.time)
const typeOf = (id: string): string => classOf(world.data, id)?.type ?? 'unknown'
for (const side of ['allies', 'japan'] as const) {
  const mine = [...sunk].filter(id => state.ships.find(ship => ship.id === id)?.side === side)
  const types = [...new Set([...mine, ...whole.lost[side]].map(typeOf))].sort()
  console.log(`${side} lost by type (history): ${types.map(type => `${type} ${mine.filter(id => typeOf(id) === type).length} (${whole.lost[side].filter(id => typeOf(id) === type).length})`).join(', ')}`)
}

fuelReport()
if (process.argv.includes('--bases')) basesReport()
admiralsReport()
fleetsReport()

/** How each side's ships went down, with --causes: the cause as the sinking recorded it, shorn of names and places. */
if (process.argv.includes('--causes')) {
  for (const side of ['allies', 'japan'] as const) {
    const causes = new Map<string, number>()
    for (const ship of state.ships) {
      if (!ship.sunk || ship.side !== side || ship.id.includes('~')) continue
      // What hit her: whichever of shells, bombs and torpedoes she took, a torpedo counting as ten shells and a bomb as four.
      const hits = { shells: ship.damage?.shellHits ?? 0, bombs: 4 * (ship.damage?.bombHits ?? 0), torpedoes: 10 * (ship.damage?.torpedoHits ?? 0) }
      const most = Object.entries(hits).sort((a, b) => b[1] - a[1])[0]
      const from = most && most[1] > 0 ? `, mostly ${most[0]}` : ''
      const key = `${typeOf(ship.id) === 'submarine' ? 'submarine' : HEAVY.has(typeOf(ship.id)) ? 'heavy ship' : 'light ship'}: ${ship.sunk.how.replace(/ (at|off|by|in|of) .*/, '')}${from}`
      causes.set(key, (causes.get(key) ?? 0) + 1)
    }
    console.log(`${side} lost by cause: ${[...causes].sort((a, b) => b[1] - a[1]).map(([cause, count]) => `${cause} ${count}`).join('; ')}`)
  }
}
