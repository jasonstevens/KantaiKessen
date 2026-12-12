import { fittedStations } from '../combat/formation.ts'
import { relativePosition } from '../combat/kinematics.ts'
import type { SimState, World } from '../state.ts'
import { isLand } from '../world/landMask.ts'

/**
 * The check that no ship is ever on land (`doc/simulation/engagements.md`, "Land"): every task force's position,
 * every ship in action where she is, every flotilla on passage and, with `stations`, every other ship at sea on her
 * station in her task force's formation as it is drawn. Returns a line for each found on land, so the headless war
 * and the tests can count them; empty when all are afloat.
 */
export function shipsOnLand(state: SimState, world: World, stations = false): string[] {
  const { mask } = world
  const found: string[] = []
  const where = (position: { lat: number; lon: number }): string => `${position.lat.toFixed(4)}, ${position.lon.toFixed(4)}`
  for (const taskForce of state.taskForces) {
    if (isLand(mask, taskForce.position.lat, taskForce.position.lon)) found.push(`task force ${taskForce.name} at ${where(taskForce.position)}`)
  }
  for (const ship of state.ships) {
    const battle = ship.battle
    if (battle && !ship.sunk && isLand(mask, battle.position.lat, battle.position.lon)) found.push(`${ship.id} in action at ${where(battle.position)}`)
  }
  for (const flotilla of state.flotillas) {
    const at = flotilla.sea?.position
    if (at && isLand(mask, at.lat, at.lon)) found.push(`flotilla ${flotilla.id} at ${where(at)}`)
  }
  if (!stations) return found
  const inAction = new Set(state.ships.filter(ship => ship.battle).map(ship => ship.id))
  for (const taskForce of state.taskForces) {
    if (taskForce.shipIds.every(id => inAction.has(id))) continue
    for (const station of fittedStations(world.data, mask, taskForce, taskForce.position, taskForce.heading)) {
      if (inAction.has(station.shipId)) continue
      const at = relativePosition(taskForce.position, taskForce.heading, station.ahead, station.right)
      if (isLand(mask, at.lat, at.lon)) found.push(`${station.shipId} on her station in ${taskForce.name} at ${where(at)}`)
    }
  }
  return found
}
