import { type ForceShips, chooseTarget, forceAi, shouldLaunch, steer } from '../ai/battleAi.ts'
import { radarFit } from '../detect/contacts.ts'
import { tell } from '../detect/messages.ts'
import { lookoutHeightM, radarRangeNmi, sightingRanges } from '../detect/sighting.ts'
import type { ShipClass } from '../data/schema.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { Engagement, ShipState, SimState, World } from '../state.ts'
import { actionEnds, actionGoesOn, doctrineOf } from '../unit/admiral.ts'
import { type TaskForce, rejoinRoute } from '../unit/taskForce.ts'
import { distanceNmi } from '../world/geometry.ts'
import { segmentIsClear } from '../world/landMask.ts'
import { type Light, lightAt } from '../world/sky.ts'
import { type Weather, weatherAt } from '../world/weather.ts'
import { condition, damageActive, damageStep, modelOf } from './damage.ts'
import { fittedStations } from './formation.ts'
import { type FireControl, OPEN_FIRE_SHARE, bears, landSalvo, reachYards, splashPosition, tableAt, trackTarget } from './gunnery.ts'
import { YARDS_PER_NMI, bearingTo, moveShip, rangeYards, relativePosition, turnTo } from './kinematics.ts'
import { FLASH_SECONDS, LIT_NMI, type Lighting, SEARCHLIGHT_SEEN_NMI, clearLight, illuminate, laySmoke, litShips, smokeScreen } from './light.ts'
import { launchTorpedoes, reloadTubes, stepTorpedoes, tubesOf } from './torpedo.ts'

/**
 * Engagements (`doc/simulation/engagements.md`): where opposing task forces are close and one knows of the other,
 * every ship moves and fights on her own. Elsewhere ships ride on their task force's position.
 */

/** Task forces come into an engagement inside this range and leave it beyond the second, in nautical miles. */
export const ENGAGE_NMI = 50
export const RELEASE_NMI = 60
/** The war goes on stepping a second at a time for this long after the last shot of an engagement. */
const HOT_AFTER_FIRE_SECONDS = 600
/** Things drawn for a few seconds are kept this long. */
const EFFECT_SECONDS = 12
/** Ships take this long to close up at action stations from the first report of an enemy, or the first hit. */
export const ACTION_STATIONS_SECONDS = 180
/**
 * Guns in action fired at this share of the rate their mounts could sustain: each salvo waited on the fall of the
 * last. Chokai's column fired about a round a gun a minute at Savo Island from guns rated at three or four.
 */
const ACTION_RATE = 0.4
/** Each shell that hits a ship takes this much off her own fire control solution. */
const HIT_SHAKES_SOLUTION = 0.08
/** A battle is over when no one has fired for this long. */
const QUIET_SECONDS = 30 * 60
/**
 * An action is broken off when for this long no one has fired, no ship has an enemy she could fire on and no
 * force is closing: the forces go back to steaming as task forces, though still near each other.
 */
const BREAK_OFF_SECONDS = 2 * 3600
/** Forces that have broken off are in action again when one has closed the other by this much, in nautical miles. */
const CLOSED_BY_NMI = 5

const pairKey = (a: number, b: number): string => (a < b ? `${a}-${b}` : `${b}-${a}`)

/** Breaks off the actions in which nobody is fighting or means to, and forgets the pairs that have drawn apart or gone. */
function breakOff(state: SimState): void {
  const forces = new Map(state.taskForces.map(taskForce => [taskForce.id, taskForce]))
  for (const key of Object.keys(state.brokenOff)) {
    const [a, b] = key.split('-').map(id => forces.get(Number(id)))
    if (!a || !b || distanceNmi(a.position, b.position) > RELEASE_NMI) delete state.brokenOff[key]
  }
  if (state.engagements.length === 0) return
  const ships = shipsById(state)
  for (const engagement of state.engagements) {
    if (state.time - Math.max(engagement.opened, engagement.lastFire ?? engagement.opened) < BREAK_OFF_SECONDS) continue
    const inIt = engagement.taskForceIds.flatMap(id => forces.get(id) ?? [])
    const fighting = inIt.some(taskForce => taskForce.battle?.mode === 'close' || taskForce.battle?.mode === 'engage' || taskForce.orders?.targetTaskForceId !== undefined || taskForce.shipIds.some(id => ships.get(id)?.battle?.targetId !== undefined || ships.get(id)?.conned))
    if (fighting) continue
    for (const a of inIt) for (const b of inIt) if (a.side !== b.side && a.id < b.id) state.brokenOff[pairKey(a.id, b.id)] = distanceNmi(a.position, b.position)
  }
}

function forcesOf(state: SimState, engagement: Engagement): ForceShips[] {
  const ships = shipsById(state)
  return engagement.taskForceIds.flatMap(id => {
    const taskForce = state.taskForces.find(candidate => candidate.id === id)
    return taskForce ? [{ taskForce, ships: taskForce.shipIds.flatMap(shipId => ships.get(shipId) ?? []) }] : []
  })
}

/** Gives each ship of a task force a place and motion of her own, on her station. */
function enterBattle(state: SimState, world: World, taskForce: TaskForce, ships: ShipState[]): void {
  taskForce.readyAt ??= state.time + ACTION_STATIONS_SECONDS
  // On stations fitted to the water about the guide, so no ship starts on land.
  const places = new Map(fittedStations(world.data, world.mask, taskForce, taskForce.position, taskForce.heading).map(station => [station.shipId, station]))
  const moving = taskForce.route.length > 0 && !taskForce.outOfFuel
  for (const ship of ships) {
    if (ship.battle) continue
    const place: { ahead: number; right: number; heading?: number } = places.get(ship.id) ?? { ahead: 0, right: 0 }
    const heading = place.heading ?? taskForce.heading
    ship.battle = {
      position: relativePosition(taskForce.position, taskForce.heading, place.ahead, place.right),
      heading,
      speedKnots: moving ? taskForce.speedKnots : 0,
      orderedHeading: heading,
      orderedSpeed: moving ? taskForce.speedKnots : 0,
      turnRate: 0,
      solution: 0,
      nextFire: [],
    }
  }
}

function leaveBattle(world: World, taskForce: TaskForce, ships: ShipState[]): void {
  for (const ship of ships) delete ship.battle
  delete taskForce.battle
  delete taskForce.readyAt
  // The fight has taken it off its route: it finds its way on from where its guide is, or stops where it can't.
  if (!rejoinRoute(world.mask, taskForce)) taskForce.route = []
}

/** Opens, joins and closes engagements as task forces come within range of an enemy that one of them knows of. */
export function updateEngagements(state: SimState, world: World): void {
  const forces = state.taskForces
  const group = new Map<number, number>()
  const find = (id: number): number => {
    let root = id
    while (group.get(root) !== undefined && group.get(root) !== root) root = group.get(root) as number
    return root
  }
  const together = (a: number, b: number): boolean => state.engagements.some(engagement => engagement.taskForceIds.includes(a) && engagement.taskForceIds.includes(b))
  breakOff(state)
  let hot = state.salvos.length > 0 || state.torpedoes.length > 0
  // Each side's forces against the other's. Submarines fight their own way (`submarine.ts`), never in a gun action.
  const first = forces[0]?.side
  const ours: TaskForce[] = []
  const theirs: TaskForce[] = []
  for (const taskForce of forces) if (taskForce.submerged === undefined) (taskForce.side === first ? ours : theirs).push(taskForce)
  for (const a of ours) {
    const lat = a.position.lat
    for (const b of theirs) {
      if (Math.abs(lat - b.position.lat) > 1.1) continue
      const nmi = distanceNmi(a.position, b.position)
      if (nmi > (together(a.id, b.id) ? RELEASE_NMI : ENGAGE_NMI)) continue
      const brokenAt = state.brokenOff[pairKey(a.id, b.id)]
      if (brokenAt !== undefined) {
        if (nmi > brokenAt - CLOSED_BY_NMI) continue
        delete state.brokenOff[pairKey(a.id, b.id)]
      }
      if (!state.contacts.some(contact => contact.held && ((contact.side === a.side && contact.taskForceId === b.id) || (contact.side === b.side && contact.taskForceId === a.id)))) continue
      const rootA = find(a.id)
      const rootB = find(b.id)
      group.set(a.id, rootA)
      group.set(rootB, rootA)
      group.set(b.id, rootA)
    }
  }
  // Nothing near anything, and nothing to close: the usual case, and the cheap one.
  if (group.size === 0 && state.engagements.length === 0 && !forces.some(taskForce => taskForce.battle)) {
    if (hot) state.hot = true
    else delete state.hot
    return
  }
  const groups = new Map<number, number[]>()
  for (const id of group.keys()) {
    const root = find(id)
    groups.set(root, [...(groups.get(root) ?? []), id])
  }
  const ships = shipsById(state)
  const shipsIn = (taskForce: TaskForce): ShipState[] => taskForce.shipIds.flatMap(id => ships.get(id) ?? [])
  const kept: Engagement[] = []
  const engaged = new Set<number>()
  for (const ids of groups.values()) {
    ids.sort((a, b) => a - b)
    const existing = state.engagements.find(engagement => !kept.includes(engagement) && engagement.taskForceIds.some(id => ids.includes(id)))
    const engagement = existing ?? { id: state.nextId++, taskForceIds: [], opened: state.time, at: { ...(forces.find(candidate => candidate.id === ids[0]) as TaskForce).position } }
    engagement.taskForceIds = ids
    kept.push(engagement)
    for (const id of ids) {
      engaged.add(id)
      const taskForce = forces.find(candidate => candidate.id === id) as TaskForce
      enterBattle(state, world, taskForce, shipsIn(taskForce))
    }
  }
  for (const engagement of state.engagements) {
    if (!kept.includes(engagement) && engagement.lastFire !== undefined) endBattle(state, engagement)
  }
  for (const taskForce of forces) if (!engaged.has(taskForce.id) && (taskForce.battle || shipsIn(taskForce).some(ship => ship.battle))) leaveBattle(world, taskForce, shipsIn(taskForce))
  state.engagements = kept
  // The war steps by the second while anything is fired or in flight, or any ship has an enemy she could fire on.
  for (const engagement of kept) {
    if (engagement.lastFire !== undefined && state.time - engagement.lastFire < HOT_AFTER_FIRE_SECONDS) hot = true
    for (const id of engagement.taskForceIds) {
      const taskForce = forces.find(candidate => candidate.id === id)
      if (taskForce && shipsIn(taskForce).some(ship => ship.battle?.targetId !== undefined)) hot = true
    }
  }
  if (hot) state.hot = true
  else delete state.hot
}

function endBattle(state: SimState, engagement: Engagement): void {
  actionEnds(state, engagement)
  for (const taskForce of state.taskForces) {
    if (engagement.taskForceIds.includes(taskForce.id)) tell(state, { side: taskForce.side, kind: 'battleEnds', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
  }
  delete engagement.lastFire
}

function fired(state: SimState, engagement: Engagement, forces: ForceShips[], by: TaskForce): void {
  if (engagement.lastFire === undefined) {
    for (const { taskForce } of forces) {
      // The side fired on knows of it only when the shells or torpedoes arrive; told now, it would be warned.
      if (taskForce.side === by.side) tell(state, { side: taskForce.side, kind: 'battleBegins', taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
    }
  }
  engagement.lastFire = state.time
}

export interface Sky {
  light: Light
  weather: Weather
}

const skies = new WeakMap<Engagement, { time: number; sky: Sky }>()

/** The light and weather of an engagement, worked out afresh every five minutes of the war. */
function skyOf(state: SimState, engagement: Engagement): Sky {
  const time = state.time - (state.time % 300)
  const cached = skies.get(engagement)
  if (cached?.time === time) return cached.sky
  const sky = { light: lightAt(time, engagement.at), weather: weatherAt(state.seed, time, engagement.at) }
  skies.set(engagement, { time, sky })
  return sky
}

/** A ship can be fired on once her type can be told, or, in the dark, a little inside where she is first seen. */
function fireRange(ranges: { detected: number; classified: number }): number {
  return Math.max(ranges.classified, ranges.detected * 0.75)
}

/**
 * Works out which ships the other side can see well enough to fire on, and how: by eye, or on a radar screen alone.
 * At night a ship is seen by the light on her (star shell, a searchlight, her own fires or gun flashes) and from
 * much further while she shows a searchlight herself. Smoke hides from the eye, not from radar, what is behind it.
 */
export function lookOut(state: SimState, world: World, engagement: Engagement, forces: ForceShips[], sky: Sky): void {
  const night = sky.light.daylight < 0.5
  const screen = smokeScreen(state, engagement.at)
  const lit = night ? litShips(state, forces.flatMap(force => force.ships), sky.weather, screen) : new Set<string>()
  for (const force of forces) {
    const watchers = forces.filter(other => other.taskForce.side !== force.taskForce.side).flatMap(other => other.ships).filter(ship => ship.battle)
    for (const ship of force.ships) {
      const battle = ship.battle
      const shipClass = classOf(world.data, ship.id)
      if (!battle || !shipClass) continue
      const flash = battle.firedAt !== undefined && state.time - battle.firedAt <= FLASH_SECONDS
      const showing = battle.searchlight !== undefined
      let eye = false
      let radarOnly = false
      for (const watcher of watchers) {
        const watcherClass = classOf(world.data, watcher.id)
        if (!watcherClass || !watcher.battle) continue
        const nmi = rangeYards(battle.position, watcher.battle.position) / YARDS_PER_NMI
        if (!screen.blocks(watcher.battle.position, battle.position)) {
          if (night && showing && nmi <= Math.min(SEARCHLIGHT_SEEN_NMI, sky.weather.visibilityNmi)) eye = true
          else if (night && (lit.has(ship.id) || flash) && nmi <= Math.min(LIT_NMI, sky.weather.visibilityNmi)) eye = true
          else if (nmi <= fireRange(sightingRanges(lookoutHeightM(watcherClass.type), watcher.side, shipClass.type, sky.light, sky.weather))) eye = true
        }
        if (eye) break
        if (!radarOnly) {
          const radar = radarFit(world.data, watcher.id, state.time)
          if (radar.gunnery && nmi <= Math.min(15, radarRangeNmi(radar.rangeNmi, shipClass.type)) && !(watcher.damage && !condition(watcherClass, modelOf(world.data, watcher.id)!.model, watcher.damage).radar)) radarOnly = true
        }
      }
      if (eye || radarOnly) battle.seen = true
      else delete battle.seen
      if (radarOnly && !eye) battle.seenByRadar = true
      else delete battle.seenByRadar
      if (lit.has(ship.id)) battle.lit = true
      else delete battle.lit
    }
  }
}

/** A ship fires what main guns bear on her target. */
function fireGuns(state: SimState, world: World, engagement: Engagement, forces: ForceShips[], force: ForceShips, ship: ShipState, shipClass: ShipClass, target: ShipState, sky: Sky, othersFiring: number): void {
  const battle = ship.battle
  const enemy = target.battle
  const found = modelOf(world.data, ship.id)
  if (!battle || !enemy || !found) return
  const now = condition(shipClass, found.model, ship.damage)
  const yards = rangeYards(battle.position, enemy.position)
  const radar = radarFit(world.data, ship.id, state.time)
  const control: FireControl = { light: sky.light, radar: radar.gunnery && now.radar, directors: now.directors, othersFiring, crew: now.crew, ...(enemy.lit && { lit: true }) }
  trackTarget(battle, enemy, control, yards)
  const relative = (bearingTo(battle.position, enemy.position) - battle.heading + 360) % 360
  const night = sky.light.daylight < 0.5
  ship.rounds ??= [...found.model.roundsPerGun]
  const byGun = new Map<string, number>()
  shipClass.main.forEach((turret, index) => {
    const gun = world.data.guns[turret.gun]
    const table = world.data.rangeTables[turret.gun]
    if (!gun || !table || !now.turrets[index] || (battle.nextFire[index] ?? -Infinity) > state.time || ((ship.rounds as number[])[index] as number) < 1) return
    if (!bears(turret, relative) || yards > reachYards(table, turret.maxElevationDegrees) * OPEN_FIRE_SHARE) return
    byGun.set(turret.gun, (byGun.get(turret.gun) ?? 0) + turret.barrels)
    ;(ship.rounds as number[])[index]! -= 1
    // Ranging salvoes go slowly until the fall of shot is found; night and a list slow the loading.
    battle.nextFire[index] = state.time + Math.ceil((60 / (gun.roundsPerMinute * ACTION_RATE)) * (battle.solution < 0.3 ? 1.5 : 1) * (night ? 1.2 : 1) / now.crew)
  })
  for (const [gun, shells] of byGun) {
    const line = tableAt(world.data.rangeTables[gun] as NonNullable<(typeof world.data.rangeTables)[string]>, yards)
    if (!line) continue
    state.salvos.push({ landsAt: state.time + Math.max(1, Math.round(line.timeOfFlightSeconds)), firerId: ship.id, targetId: target.id, gun, shells, rangeYards: yards, solution: battle.solution, targetHeading: enemy.heading, firedAt: state.time, from: { ...battle.position } })
    battle.firedAt = state.time
    fired(state, engagement, forces, force.taskForce)
  }
}

/** Tells a ship's side she has been hit, and when she is crippled, without a message for every shell. */
function report(state: SimState, world: World, ship: ShipState, what: string): void {
  const damage = ship.damage
  if (!damage || ship.sunk) return
  const position = ship.battle?.position
  if (damage.toldHit === undefined || state.time - damage.toldHit >= 300) {
    damage.toldHit = state.time
    tell(state, { side: ship.side, kind: 'shipHit', shipId: ship.id, detail: what, ...(position && { position: { ...position } }) })
  }
  const found = modelOf(world.data, ship.id)
  if (!found || damage.toldCrippled) return
  const now = condition(found.shipClass, found.model, damage)
  if (now.maxSpeedKnots < found.shipClass.machinery.maxSpeedKnots * 0.5 || (now.turrets.length > 0 && !now.turrets.some(Boolean))) {
    damage.toldCrippled = true
    tell(state, { side: ship.side, kind: 'shipCrippled', shipId: ship.id, detail: now.maxSpeedKnots < 1 ? 'Dead in the water' : now.turrets.some(Boolean) ? `Best speed ${Math.round(now.maxSpeedKnots)} knots` : 'Main battery out of action', ...(position && { position: { ...position } }) })
  }
}

/** Carries every engagement forward by a number of seconds: 1 while the war is hot, a theatre tick otherwise. */
export function battleStep(state: SimState, world: World, seconds: number): void {
  const ships = shipsById(state)
  const inBattle: ShipState[] = []
  for (const engagement of state.engagements) {
    const forces = forcesOf(state, engagement)
    const sky = skyOf(state, engagement)
    for (const force of forces) {
      // Ships that joined a task force already in action take their stations.
      if (force.ships.some(ship => !ship.battle)) enterBattle(state, world, force.taskForce, force.ships)
    }
    const lighting: Lighting = {
      light: sky.light,
      weather: sky.weather,
      mayFire: (force, ship) => {
        const orders = force.taskForce.orders
        const readyAt = Math.min(force.taskForce.readyAt ?? -Infinity, ship.readyAt ?? Infinity)
        return readyAt <= state.time && !orders?.holdFire && (orders?.holdFireUntil ?? -Infinity) <= state.time && (force.taskForce.battle?.gunsFree ?? true)
      },
      gunRadar: ship => {
        const found = modelOf(world.data, ship.id)
        return radarFit(world.data, ship.id, state.time).gunnery && found !== undefined && condition(found.shipClass, found.model, ship.damage).radar
      },
    }
    if (seconds > 1 || state.time % 5 === 0) {
      for (const force of illuminate(state, world, forces, lighting)) fired(state, engagement, forces, force.taskForce)
      lookOut(state, world, engagement, forces, sky)
    }
    laySmoke(state, world, forces, sky.weather, seconds)
    if (seconds > 1 || state.time % 15 === 0 || forces.some(force => !force.taskForce.battle)) {
      for (const force of forces) forceAi(state, world, force, forces.filter(other => other.taskForce.side !== force.taskForce.side), sky.light, forces.filter(other => other !== force && other.taskForce.side === force.taskForce.side))
      // The admirals in it once it has had fire, for their records (`unit/admiral.ts`).
      if (engagement.lastFire !== undefined) actionGoesOn(state, world, engagement, forces.map(force => force.taskForce))
    }
    const night = sky.light.daylight < 0.5
    const choose = seconds > 1 || state.time % 10 === 0
    const firingOn = new Map<string, number>()
    for (const force of forces) for (const ship of force.ships) if (ship.battle?.targetId !== undefined) firingOn.set(ship.battle.targetId, (firingOn.get(ship.battle.targetId) ?? 0) + 1)
    for (const force of forces) {
      steer(state, world, force)
      const enemies = forces.filter(other => other.taskForce.side !== force.taskForce.side).flatMap(other => other.ships)
      const objectives = choose ? doctrineOf(state, world, force.taskForce).objectives : []
      for (const ship of force.ships) {
        const battle = ship.battle
        const found = modelOf(world.data, ship.id)
        if (!battle || !found) continue
        inBattle.push(ship)
        const now = condition(found.shipClass, found.model, ship.damage)
        const before = battle.position
        moveShip(battle, found.shipClass, ship.fuelTons > 0 ? now.maxSpeedKnots : 0, now.steering, seconds)
        // She would run aground: she is stopped short of the land, where she was.
        if (battle.position !== before && !segmentIsClear(world.mask, before, battle.position)) {
          battle.position = before
          battle.speedKnots = 0
        }
        reloadTubes(state, ship, found.shipClass)
        if (choose) {
          const targetId = chooseTarget(world, force.taskForce, ship, found.shipClass, enemies, firingOn, objectives)
          if (targetId !== battle.targetId) {
            if (battle.targetId !== undefined) firingOn.set(battle.targetId, (firingOn.get(battle.targetId) ?? 1) - 1)
            if (targetId === undefined) delete battle.targetId
            else {
              battle.targetId = targetId
              firingOn.set(targetId, (firingOn.get(targetId) ?? 0) + 1)
            }
            battle.solution = 0.1
          }
        }
        const target = battle.targetId === undefined ? undefined : ships.get(battle.targetId)
        // A ship hit before her crew is closed up has them there three minutes later, whatever she had been told.
        // The rest of a force caught unready stay as they were: on the nights it happened they did not know what was on them.
        if (ship.damage) ship.readyAt ??= state.time + ACTION_STATIONS_SECONDS
        const readyAt = Math.min(force.taskForce.readyAt ?? -Infinity, ship.readyAt ?? Infinity)
        if (seconds > 1 || !target?.battle?.seen || target.sunk || ship.damage?.abandoned !== undefined || readyAt > state.time) continue
        if (shouldLaunch(state, world, force.taskForce, ship, found.shipClass, now, target) && (state.time + ship.id.length) % 5 === 0) {
          tubesOf(ship, found.shipClass)
          if (launchTorpedoes(state, world, ship, found.shipClass, now, target, night) > 0) {
            fired(state, engagement, forces, force.taskForce)
            if (force.taskForce.battle) force.taskForce.battle.torpedoesAt ??= state.time
          }
        }
        if (!force.taskForce.orders?.holdFire && (force.taskForce.orders?.holdFireUntil ?? -Infinity) <= state.time && (force.taskForce.battle?.gunsFree ?? true)) {
          fireGuns(state, world, engagement, forces, force, ship, found.shipClass, target, sky, Math.max(0, (firingOn.get(target.id) ?? 1) - 1))
        }
      }
      // The task force is where its guide is.
      const guide = force.ships.find(ship => ship.battle && !ship.conned) ?? force.ships.find(ship => ship.battle)
      if (guide?.battle) {
        force.taskForce.position = { ...guide.battle.position }
        force.taskForce.heading = guide.battle.heading
      }
    }
    if (engagement.lastFire !== undefined && state.time - engagement.lastFire > QUIET_SECONDS) endBattle(state, engagement)
  }

  // Salvoes that have had their time of flight land.
  if (state.salvos.length > 0) {
    const flying: typeof state.salvos = []
    for (const salvo of state.salvos) {
      if (salvo.landsAt > state.time + seconds) {
        flying.push(salvo)
        continue
      }
      const target = ships.get(salvo.targetId)
      const firer = ships.get(salvo.firerId)
      if (!target?.battle || target.sunk) continue
      const at = target.battle.position
      // A target lit up at night is hit as often as by day.
      const night = lightAt(state.time, at).daylight < 0.5 && !target.battle.lit
      const result = landSalvo(state, world, salvo, firer, target, night)
      const calibreMm = world.data.guns[salvo.gun]?.calibreMm ?? 127
      const side = firer?.side ?? (target.side === 'japan' ? 'allies' : 'japan')
      if (result.hits > 0) {
        // Hits shake a ship's own shooting: smoke, shock and men down at the directors and guns.
        // A searchlight is shot out, or put out under fire.
        if (target.battle) {
          target.battle.solution = Math.max(0.1, target.battle.solution - HIT_SHAKES_SOLUTION * result.hits)
          delete target.battle.searchlight
        }
        state.effects.push({ time: state.time, kind: 'hit', position: { ...at }, side, calibreMm })
        report(state, world, target, `by ${result.hits === 1 ? 'a' : result.hits} ${Math.round(calibreMm)} mm ${result.hits === 1 ? 'shell' : 'shells'}`)
      } else if (target.battle) {
        state.effects.push({ time: state.time, kind: 'splash', position: splashPosition(state, target.battle, salvo), side, calibreMm })
      }
    }
    state.salvos = flying
  }

  // Torpedoes run on; sighted ones are combed.
  if (state.torpedoes.length > 0) {
    for (const event of stepTorpedoes(state, world, inBattle, seconds)) {
      const struck = ships.get(event.shipId)
      if (event.kind === 'hit') {
        state.effects.push({ time: state.time, kind: 'torpedoHit', position: event.position, side: event.side })
        if (struck) report(state, world, struck, 'by a torpedo')
      }
    }
    if (state.time % 2 === 0) {
      for (const torpedo of state.torpedoes) {
        const data = world.data.torpedoes[torpedo.torpedo]
        for (const ship of inBattle) {
          if (ship.side === torpedo.side || !ship.battle || ship.sunk) continue
          const yards = rangeYards(torpedo.position, ship.battle.position)
          if (yards > 2500) continue
          const night = lightAt(state.time, ship.battle.position).daylight < 0.5
          const sightedAt = (data?.wake === 'faint' ? 400 : 1500) * (night ? 0.35 : 1)
          if (yards <= sightedAt) torpedo.sighted = true
          if (!torpedo.sighted || ship.conned || ship.battle.combingUntil !== undefined) continue
          // She turns to run along the tracks, bow or stern on, whichever is the smaller turn.
          const along = Math.abs(turnTo(ship.battle.heading, torpedo.course)) < 90 ? torpedo.course : (torpedo.course + 180) % 360
          ship.battle.orderedHeading = along
          ship.battle.combingUntil = state.time + 60
        }
      }
    }
  }

  state.effects = state.effects.filter(effect => state.time - effect.time < EFFECT_SECONDS)
  clearLight(state)
}

/** Carries forward the flooding, fires and damage control of every ship that has any, in or out of battle. */
export function damageTick(state: SimState, world: World, seconds: number): void {
  for (const ship of state.ships) if (ship.damage && damageActive(ship)) damageStep({ state, world }, ship, seconds)
}
