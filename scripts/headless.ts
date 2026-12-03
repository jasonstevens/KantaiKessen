/**
 * Plays the war without a browser and prints how fast it ran:
 *
 *   node scripts/headless.ts [days]
 *
 * Until the scenarios and the AI exist it sails a handful of task forces back and forth across the Pacific; it
 * becomes the AI-against-AI war of `doc/verification.md`.
 */
import { applyCommand } from '../src/sim/command.ts'
import { SECONDS_PER_DAY, formatTime, timeFromGmt } from '../src/sim/core/clock.ts'
import { createState } from '../src/sim/state.ts'
import { THEATRE_TICK_SECONDS, advance } from '../src/sim/step.ts'
import type { Side } from '../src/sim/unit/taskForce.ts'
import { type Position, distanceNmi } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

const days = Number(process.argv[2] ?? 1350)
const world = loadWorld()
const state = createState(1, timeFromGmt(1941, 12, 8))

const voyages: { side: Side; name: string; ends: [Position, Position] }[] = [
  { side: 'allies', name: 'Oahu and the Coral Sea', ends: [{ lat: 21, lon: -158 }, { lat: -15, lon: 155 }] },
  { side: 'allies', name: 'San Diego and Sydney', ends: [{ lat: 32.5, lon: -118 }, { lat: -33.9, lon: 151.6 }] },
  { side: 'japan', name: 'Tokyo Bay and Truk', ends: [{ lat: 34.5, lon: 140.2 }, { lat: 7, lon: 152.2 }] },
  { side: 'japan', name: 'The South China Sea and the Bay of Bengal', ends: [{ lat: 12, lon: 114 }, { lat: 12, lon: 88 }] },
]

for (const voyage of voyages) {
  const added = applyCommand(state, world, voyage.side, { type: 'AddTaskForce', side: voyage.side, name: voyage.name, position: voyage.ends[0] })
  if (!added.ok) throw new Error(added.reason)
}

const began = performance.now()
const ticksPerDay = SECONDS_PER_DAY / THEATRE_TICK_SECONDS
let routes = 0
for (let day = 0; day < days; day++) {
  // A task force that has arrived turns round for its other end.
  for (const [index, taskForce] of state.taskForces.entries()) {
    if (taskForce.route.length > 0) continue
    const voyage = voyages[index]
    if (!voyage) continue
    const atFirst = distanceNmi(taskForce.position, voyage.ends[0]) < 1
    const routed = applyCommand(state, world, voyage.side, { type: 'SetRoute', taskForceId: taskForce.id, destination: voyage.ends[atFirst ? 1 : 0] })
    if (!routed.ok) throw new Error(`${voyage.name}: ${routed.reason}`)
    routes++
  }
  advance(state, world, ticksPerDay)
}
const seconds = (performance.now() - began) / 1000

console.log(`${days} days to ${formatTime(state.time)} GMT in ${seconds.toFixed(2)} s, ${routes} routes found`)
