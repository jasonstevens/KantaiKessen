/**
 * Plays the war without a browser and prints how fast it ran:
 *
 *   node scripts/headless.ts [days] [scenario]
 *
 * Until the AI exists it runs a shuttle: at every base, each side's able ships form a task force, sail to another
 * of the side's bases, enter port to fuel, and sail on the next day. It becomes the AI-against-AI war of
 * `doc/verification.md`.
 */
import { applyCommand } from '../src/sim/command.ts'
import { SECONDS_PER_DAY, formatTime } from '../src/sim/core/clock.ts'
import { classOf, rangeNmi } from '../src/sim/logistics/fuel.ts'
import { tick } from '../src/sim/step.ts'
import { distanceNmi } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { createWar } from '../src/sim/war/scenario.ts'

/** Every class in the data makes this, and it is near most classes' cruising speed. */
const SHUTTLE_KNOTS = 14

const days = Number(process.argv[2] ?? 1350)
const world = loadWorld()
const state = createWar(world, process.argv[3] ?? '1941-12-08', 1)

/** Where each task force is bound, by its id. */
const boundFor = new Map<number, string>()
let routes = 0
let formed = 0
let docked = 0

/** With --engaged, prints the forces in action after any day spent mostly in action, to find fights that never end. */
let dumps = 0
function printEngaged(): void {
  if (!process.argv.includes('--engaged') || dumps++ >= 3) return
  console.log(`${formatTime(state.time)}: salvos ${state.salvos.length}, torpedoes ${state.torpedoes.length}`)
  for (const engagement of state.engagements) {
    for (const id of engagement.taskForceIds) {
      const taskForce = state.taskForces.find(candidate => candidate.id === id)
      if (!taskForce) continue
      console.log(`In action: ${taskForce.name} (${taskForce.side}) ${JSON.stringify(taskForce.battle)} ready ${taskForce.readyAt !== undefined && taskForce.readyAt <= state.time}`)
      for (const ship of state.ships) if (ship.taskForceId === id) console.log(`  ${ship.id}: target ${ship.battle?.targetId ?? '-'}, seen ${ship.battle?.seen ?? false}, rounds ${ship.rounds?.map(Math.round).join('/') ?? 'full'}, tubes ${ship.tubes?.join('/') ?? 'full'}, ${ship.battle?.speedKnots.toFixed(0)} knots, fuel ${Math.round(ship.fuelTons)}, hits ${ship.damage?.shellHits ?? 0}`)
    }
  }
}

/** Seconds of the war stepped one at a time, with ships in action. */
let hotSeconds = 0
const began = performance.now()
for (let day = 0; day < days; day++) {
  for (const taskForce of [...state.taskForces]) {
    if (taskForce.route.length > 0) continue
    const base = boundFor.get(taskForce.id)
    if (base !== undefined) {
      // Task forces that have arrived enter port.
      if (applyCommand(state, world, taskForce.side, { type: 'EnterPort', taskForceId: taskForce.id, base }).ok) docked++
      boundFor.delete(taskForce.id)
      continue
    }
    // The forces the scenario opened with, once they are where they were bound: home to the side's nearest base.
    let nearest: { id: string; nmi: number } | undefined
    for (const held of state.bases) {
      const position = world.data.bases[held.id]?.position
      if (held.side !== taskForce.side || !position) continue
      const nmi = distanceNmi(taskForce.position, position)
      if (!nearest || nmi < nearest.nmi) nearest = { id: held.id, nmi }
    }
    const destination = nearest && world.data.bases[nearest.id]?.position
    // Some open stopped, off a landing beach.
    if (taskForce.speedKnots === 0) applyCommand(state, world, taskForce.side, { type: 'SetSpeed', taskForceId: taskForce.id, knots: SHUTTLE_KNOTS })
    if (nearest && destination && applyCommand(state, world, taskForce.side, { type: 'SetRoute', taskForceId: taskForce.id, destination }).ok) {
      routes++
      boundFor.set(taskForce.id, nearest.id)
    }
  }
  // Ships in port sail for the side's next base along.
  for (const [index, held] of state.bases.entries()) {
    // Only ships that have filled their tanks since they came in.
    const shipIds = state.ships
      .filter(ship => ship.base === held.id && ship.side === held.side && !ship.laidUp && ship.fuelTons >= (classOf(world.data, ship.id)?.fuel.tons ?? Infinity))
      .map(ship => ship.id)
    if (shipIds.length === 0) continue
    // Bound for one of the side's bases its shortest-legged ship can reach with fuel to spare, a different one by turns.
    const from = world.data.bases[held.id]?.position
    if (!from) continue
    const reach = Math.min(...shipIds.map(id => {
      const shipClass = classOf(world.data, id)
      return shipClass ? rangeNmi(shipClass, shipClass.fuel.tons, SHUTTLE_KNOTS) : 0
    }))
    const within = state.bases.filter(base => {
      const to = world.data.bases[base.id]?.position
      return base.side === held.side && base !== held && to !== undefined && distanceNmi(from, to) < reach * 0.5
    })
    const next = within[day % Math.max(1, within.length)]
    if (!next) continue
    if (!applyCommand(state, world, held.side, { type: 'FormTaskForce', base: held.id, shipIds, name: `Shuttle ${index}` }).ok) continue
    formed++
    const taskForce = state.taskForces.at(-1)
    const destination = world.data.bases[next.id]?.position
    if (!taskForce || !destination) continue
    applyCommand(state, world, held.side, { type: 'SetSpeed', taskForceId: taskForce.id, knots: SHUTTLE_KNOTS })
    if (applyCommand(state, world, held.side, { type: 'SetRoute', taskForceId: taskForce.id, destination }).ok) {
      routes++
      boundFor.set(taskForce.id, next.id)
    }
  }
  const until = state.time + SECONDS_PER_DAY
  const hotBefore = hotSeconds
  while (state.time < until) {
    if (state.hot) hotSeconds++
    tick(state, world)
  }
  if (hotSeconds - hotBefore > SECONDS_PER_DAY / 2) printEngaged()
}
const seconds = (performance.now() - began) / 1000
const dry = state.taskForces.filter(taskForce => taskForce.outOfFuel).length

const sightings = state.messages.filter(message => message.kind === 'contactSighted').length
const lost = state.ships.filter(ship => ship.sunk)
console.log(`${(hotSeconds / 3600).toFixed(1)} hours in action; ${lost.filter(ship => ship.side === 'allies').length} Allied and ${lost.filter(ship => ship.side === 'japan').length} Japanese ships sunk`)
console.log(`${sightings} sightings in the log; ${state.contacts.length} contacts held or remembered at the end`)
for (const taskForce of state.taskForces) if (taskForce.outOfFuel) console.log(`Out of fuel: ${taskForce.name} at ${taskForce.position.lat.toFixed(1)}, ${taskForce.position.lon.toFixed(1)}`)
console.log(`${days} days to ${formatTime(state.time)} GMT in ${seconds.toFixed(2)} s: ${formed} task forces formed, ${routes} routes found, ${docked} entered port, ${state.taskForces.length} at sea at the end (${dry} out of fuel)`)
