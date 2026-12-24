import { type ForceShips, chooseTarget, forceAi, guideOf, isAuto, steer, torpedoTarget } from '../ai/battleAi.ts'
import { radarFit } from '../detect/contacts.ts'
import { afterBattle, claimAfterAction, fallOfShot, mistaken, watchStruck } from '../detect/battleClaims.ts'
import { tell } from '../detect/messages.ts'
import { lookoutHeightM, radarRangeNmi, sightingRanges } from '../detect/sighting.ts'
import type { ShipClass, ShipType } from '../data/schema.ts'
import { shipRecord } from '../data/ships.ts'
import { classOf, shipsById } from '../logistics/fuel.ts'
import type { Engagement, ShipBattle, ShipState, SightKind, SimState, World } from '../state.ts'
import { actionEnds, actionGoesOn, doctrineOf } from '../unit/admiral.ts'
import { type Side, type TaskForce, goBack, rejoinRoute } from '../unit/taskForce.ts'
import { type Position, distanceNmi } from '../world/geometry.ts'
import { isLand, seaRoundNmi, segmentIsClear } from '../world/landMask.ts'
import { type Light, lightAt } from '../world/sky.ts'
import { type Weather, weatherAt } from '../world/weather.ts'
import { condition, damageActive, damageStep, modelOf, struck, tellCrippled, tellStruck } from './damage.ts'
import { fittedStations } from './formation.ts'
import { type FireControl, OPEN_FIRE_SHARE, bears, landSalvo, reachYards, splashPosition, tableAt, trackTarget } from './gunnery.ts'
import { YARDS_PER_NMI, bearingTo, moveShip, offsetNmi, rangeYards, relativePosition, turnTo } from './kinematics.ts'
import { FLASH_SECONDS, nightDoctrine, LIT_NMI, type Lighting, SEARCHLIGHT_SEEN_NMI, clearLight, illuminate, laySmoke, litShips, smokeScreen } from './light.ts'
import { SECONDARY_ROUNDS, secondaryBarrels, secondaryBatteries, secondaryReach, secondaryTarget, secondaryWorking } from './secondary.ts'
import { inSubmarineAction, moveInSubmarineActions, spreadStruck } from './submarineAction.ts'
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
/** In a force caught unready, the ships not yet hit are at their guns this long after the first of them is. */
const CAUGHT_SECONDS = 900
/** And the ship hit, in the dark and with no warning, this long after she is. */
const CAUGHT_SHIP_SECONDS = 300
/**
 * Guns in action fired at this share of the rate their mounts could sustain: each salvo waited on the fall of the
 * last. Chokai's column fired about a round a gun a minute at Savo Island from guns rated at three or four.
 */
export const ACTION_RATE = 0.4
/**
 * Laid and spotted by radar as a drill, they fired on without waiting on it: rapid continuous fire. Washington fired 42
 * rounds of 16-inch in three minutes on 14 November 1942, 1.6 a gun a minute from guns rated at two.
 */
const RADAR_DRILL_RATE = 0.75
/**
 * At point-blank the shells are there before the guns are loaded, and there is nothing to wait for: Helena fired 175
 * rounds in about two minutes at 4,200 yards on 13 November 1942, 6 a gun a minute from guns rated at 8 to 10.
 */
const POINT_BLANK_RATE = 0.65
const POINT_BLANK_YARDS = 4500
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

/**
 * Whether a force is at action stations, and from when. It goes to them once its side holds a contact on an enemy
 * in the action. One that never saw him is caught unready: it learns of him when it is hit.
 */
function closeUp(state: SimState, force: ForceShips, enemies: readonly ForceShips[]): void {
  const { taskForce, ships } = force
  if (taskForce.readyAt !== undefined && taskForce.readyAt <= state.time) return
  if (taskForce.readyAt === undefined && state.contacts.some(contact => contact.side === taskForce.side && contact.held && enemies.some(enemy => enemy.taskForce.id === contact.taskForceId))) {
    taskForce.readyAt = state.time + ACTION_STATIONS_SECONDS
    return
  }
  if (!ships.some(ship => ship.readyAt !== undefined)) return
  taskForce.caughtAt ??= state.time
  taskForce.readyAt = Math.min(taskForce.readyAt ?? Infinity, state.time + CAUGHT_SECONDS)
}

/** How well a force caught unready mans its directors at first, as a share of its crews, and for how long. */
const CAUGHT_CREW = 0.3
const CAUGHT_CONFUSED_SECONDS = 2400

/**
 * How well a force has its fire control in hand. One caught unready shoots badly for the rest of a night action, its
 * stations half manned and nobody sure who is friend or enemy: as at Savo Island, where Astoria was ordered to cease
 * fire, and Cape Esperance, where Goto took the Americans for his own ships.
 */
function composed(state: SimState, taskForce: TaskForce): number {
  return taskForce.caughtAt !== undefined && state.time - taskForce.caughtAt < CAUGHT_CONFUSED_SECONDS ? CAUGHT_CREW : 1
}

/** When a ship of a force can fire: with the rest of it, or when her own crew is closed up. */
function readyFrom(taskForce: TaskForce, ship: ShipState): number {
  return Math.min(taskForce.readyAt ?? Infinity, ship.readyAt ?? Infinity)
}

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

/** The shells, bombs and torpedoes that have hit a ship. */
function hitsOn(ship: ShipState): number {
  return ship.damage ? ship.damage.shellHits + ship.damage.bombHits + ship.damage.torpedoHits : 0
}

/** Gives each ship of a task force a place and motion of her own, on her station. */
export function enterBattle(world: World, taskForce: TaskForce, ships: ShipState[]): void {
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
      ...(hitsOn(ship) > 0 && { hitsBefore: hitsOn(ship) }),
      turnRate: 0,
      solution: 0,
      nextFire: [],
    }
  }
}

function leaveBattle(world: World, taskForce: TaskForce, ships: ShipState[]): void {
  for (const ship of ships) {
    delete ship.battle
    delete ship.readyAt
  }
  delete taskForce.battle
  delete taskForce.readyAt
  delete taskForce.caughtAt
  // The fight has taken it off its route: it finds its way on from where its guide is, or stops where it can't.
  if (!rejoinRoute(world.mask, taskForce)) taskForce.route = []
  goBack(world.mask, taskForce)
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
  let hot = state.salvos.length > 0 || state.torpedoes.length > 0 || attackedFromTheAir(state)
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
      // There is no action to be fought with a hulk nobody is aboard: those who come on her sink her (`disabled.ts`). Only a force under the player's own orders fires on her by them.
      if ((a.disabled?.left !== undefined && isAuto(state, b)) || (b.disabled?.left !== undefined && isAuto(state, a))) continue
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
  const was = new Map(state.engagements.flatMap(engagement => engagement.taskForceIds.map(id => [id, engagement] as const)))
  for (const ids of groups.values()) {
    ids.sort((a, b) => a - b)
    const existing = state.engagements.find(engagement => !kept.includes(engagement) && engagement.taskForceIds.some(id => ids.includes(id)))
    const engagement = existing ?? { id: state.nextId++, taskForceIds: [], opened: state.time, at: { ...(forces.find(candidate => candidate.id === ids[0]) as TaskForce).position } }
    engagement.taskForceIds = ids
    kept.push(engagement)
    for (const id of ids) {
      engaged.add(id)
      const taskForce = forces.find(candidate => candidate.id === id) as TaskForce
      if (!taskForce.battle && taskForce.route.length === 0 && (taskForce.landing || taskForce.takingOff || taskForce.unloading)) taskForce.layAt = { ...taskForce.position }
      enterBattle(world, taskForce, shipsIn(taskForce))
    }
  }
  for (const engagement of state.engagements) {
    if (!kept.includes(engagement) && engagement.lastFire !== undefined) endBattle(state, world, engagement, ships)
  }
  // A force under air attack keeps its ships' places (`air/action.ts`).
  for (const action of state.airActions) engaged.add(action.taskForceId)
  // As does one with a submarine on it, and she (`submarineAction.ts`).
  for (const id of inSubmarineAction(state)) engaged.add(id)
  for (const taskForce of forces) if (!engaged.has(taskForce.id) && (taskForce.battle || shipsIn(taskForce).some(ship => ship.battle))) {
    const from = was.get(taskForce.id)
    const { [taskForce.side]: attacked } = claimAfterAction(state, world, shipsIn(taskForce), from?.id)
    // The others fight on: what this one has to say is kept for the report.
    if (from?.lastFire !== undefined && kept.includes(from)) {
      const left = ((from.left ??= {})[taskForce.side] ??= { taskForceIds: [], attacked: [] })
      left.taskForceIds.push(taskForce.id)
      left.attacked.push(...attacked)
    }
    leaveBattle(world, taskForce, shipsIn(taskForce))
  }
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

function endBattle(state: SimState, world: World, engagement: Engagement, ships: ReadonlyMap<string, ShipState>): void {
  const attacked = claimAfterAction(state, world, state.taskForces.flatMap(taskForce => (engagement.taskForceIds.includes(taskForce.id) ? taskForce.shipIds.flatMap(id => ships.get(id) ?? []) : [])), engagement.id)
  actionEnds(state, engagement)
  const told = new Set<Side>()
  for (const taskForce of state.taskForces) {
    if (!engagement.taskForceIds.includes(taskForce.id)) continue
    // One report for the side, whichever of its forces is told first that it is over.
    const facts = told.has(taskForce.side) ? undefined : afterBattle(state, engagement, taskForce.side, attacked[taskForce.side])
    told.add(taskForce.side)
    tell(state, { side: taskForce.side, kind: 'battleEnds', engagementId: engagement.id, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } }, facts)
  }
  delete engagement.lastFire
  delete engagement.firedFrom
  delete engagement.left
}

function fired(state: SimState, engagement: Engagement, forces: ForceShips[], by: TaskForce): void {
  if (engagement.lastFire === undefined) {
    engagement.firedFrom = state.time
    for (const { taskForce } of forces) {
      // The side fired on knows of it only when the shells or torpedoes arrive; told now, it would be warned.
      if (taskForce.side === by.side) tell(state, { side: taskForce.side, kind: 'battleBegins', engagementId: engagement.id, taskForceId: taskForce.id, taskForceName: taskForce.name, position: { ...taskForce.position } })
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

/** With land this close behind a ship on a radar's line, she is lost against it but near in: this share of the range. */
const LAND_BEHIND_NMI = 1.5
const LAND_BLINDS = 0.4

/** Whether land lies close behind a target as a radar looks at her. */
function landBehind(world: World, from: Position, target: Position): boolean {
  const bearing = bearingTo(from, target)
  for (const nmi of [0.5, 1, LAND_BEHIND_NMI]) {
    const at = relativePosition(target, bearing, nmi, 0)
    if (isLand(world.mask, at.lat, at.lon)) return true
  }
  return false
}

/**
 * Works out what each ship can make out of the other side, for herself: by eye, by the flash of its guns alone, or on
 * her own gunnery radar. A ship fires on nothing she can't make out, whatever others see. At night a ship is seen by
 * the light on her (star shell, a searchlight, her own fires) and from much further while she shows a searchlight
 * herself. Smoke hides from the eye, not from radar, what is behind it; land close behind a ship hides her from radar.
 */
export function lookOut(state: SimState, world: World, engagement: Engagement, forces: ForceShips[], sky: Sky): void {
  const night = sky.light.daylight < 0.5
  const screen = smokeScreen(state, engagement.at)
  const lit = night ? litShips(state, forces.flatMap(force => force.ships), sky.weather, screen) : new Set<string>()
  const seen = new Map<string, 'eye' | 'radar'>()
  for (const force of forces) {
    const enemies = forces.filter(other => other.taskForce.side !== force.taskForce.side).flatMap(other => other.ships).filter(ship => ship.battle && !ship.sunk)
    for (const watcher of force.ships) {
      const watcherClass = classOf(world.data, watcher.id)
      if (!watcherClass || !watcher.battle) continue
      const radar = radarFit(world.data, watcher.id, state.time)
      const radarWorks = radar.gunnery && !(watcher.damage && !condition(watcherClass, modelOf(world.data, watcher.id)!.model, watcher.damage).radar)
      const height = lookoutHeightM(watcherClass.type)
      const sees: Record<string, SightKind> = {}
      const reaches = new Map<ShipType, number>()
      for (const ship of enemies) {
        const battle = ship.battle as ShipBattle
        const shipClass = classOf(world.data, ship.id)
        if (!shipClass) continue
        const nmi = rangeYards(battle.position, watcher.battle.position) / YARDS_PER_NMI
        let how: SightKind | undefined
        let reach = reaches.get(shipClass.type)
        if (reach === undefined) reaches.set(shipClass.type, (reach = fireRange(sightingRanges(height, watcher.side, shipClass.type, sky.light, sky.weather))))
        if (nmi <= reach) how = 'eye'
        else if (night && lit.has(ship.id) && nmi <= Math.min(LIT_NMI, sky.weather.visibilityNmi)) how = 'eye'
        // Behind a searchlight only the light can be seen: something to fire at, and nothing to range on.
        else if (night && battle.searchlight !== undefined && nmi <= Math.min(SEARCHLIGHT_SEEN_NMI, sky.weather.visibilityNmi)) how = 'flash'
        else if (night && battle.firedAt !== undefined && state.time - battle.firedAt <= FLASH_SECONDS && nmi <= Math.min(LIT_NMI, sky.weather.visibilityNmi)) how = 'flash'
        // Smoke hides her: asked last, of the few near enough to be seen at all.
        if (how && screen.blocks(watcher.battle.position, battle.position)) how = undefined
        if (how !== 'eye' && radarWorks) {
          const reach = Math.min(15, radarRangeNmi(radar.rangeNmi, shipClass.type))
          if (nmi <= reach && (nmi <= reach * LAND_BLINDS || !landBehind(world, watcher.battle.position, battle.position))) how = 'radar'
        }
        if (!how) continue
        sees[ship.id] = how
        if (how === 'radar') {
          if (!seen.has(ship.id)) seen.set(ship.id, 'radar')
        } else seen.set(ship.id, 'eye')
      }
      if (Object.keys(sees).length > 0) watcher.battle.sees = sees
      else delete watcher.battle.sees
    }
  }
  for (const force of forces) {
    for (const ship of force.ships) {
      const battle = ship.battle
      if (!battle) continue
      const how = seen.get(ship.id)
      if (how) battle.seen = true
      else delete battle.seen
      if (how === 'radar') battle.seenByRadar = true
      else delete battle.seenByRadar
      if (lit.has(ship.id)) battle.lit = true
      else delete battle.lit
    }
  }
}

/** A friend this near the line of fire of a flat shot, or at night this near the target, holds a ship's fire, in yards. */
const FOULED_LINE_YARDS = 250
const FOULED_TARGET_YARDS = 900
/** Shells from nearer than this fly low enough to hit a ship on the way. */
const FLAT_FIRE_YARDS = 7000

/** Whether a ship of her own side is in the way of a ship's fire: on the line of a flat shot, or, at night, too near the target to tell from her. */
function fouled(ship: ShipState, target: ShipState, friends: readonly ShipState[], yards: number, night: boolean): boolean {
  const from = (ship.battle as ShipBattle).position
  const at = (target.battle as ShipBattle).position
  const line = offsetNmi(from, at)
  const length = Math.max(1e-6, Math.hypot(line.east, line.north))
  for (const friend of friends) {
    if (friend === ship || !friend.battle || friend.sunk) continue
    if (night && rangeYards(friend.battle.position, at) < FOULED_TARGET_YARDS) return true
    if (yards > FLAT_FIRE_YARDS) continue
    const to = offsetNmi(from, friend.battle.position)
    const along = (to.east * line.east + to.north * line.north) / length
    if (along <= 0 || along >= length) continue
    if (Math.abs(to.east * line.north - to.north * line.east) / length < FOULED_LINE_YARDS / YARDS_PER_NMI) return true
  }
  return false
}

/** How a ship's radar serves her guns: with a set made for it or not, and as her navy's drill. */
function radarGunnery(state: SimState, world: World, ship: ShipState, laying: boolean): Pick<FireControl, 'radarDrill' | 'searchSet'> {
  if (!laying) return { searchSet: true }
  const navy = shipRecord(world.data, ship.id)?.navy
  return navy && nightDoctrine(world.data, navy, state.time, ship.id).radarPlot ? { radarDrill: true } : {}
}

/** Secondary guns fire on a target of their own (`secondary.ts`). */
function fireSecondary(state: SimState, world: World, engagement: Engagement, forces: ForceShips[], force: ForceShips, ship: ShipState, shipClass: ShipClass, enemies: readonly ShipState[], friends: readonly ShipState[], sky: Sky, choose: boolean): void {
  const battle = ship.battle
  const batteries = secondaryBatteries(world.data, shipClass)
  const found = modelOf(world.data, ship.id)
  if (!battle || !found || batteries.length === 0) return
  if (choose) {
    const targetId = secondaryTarget(world.data, ship, shipClass, enemies, enemy => (modelOf(world.data, enemy.id)?.model.displacementTons ?? 10000) < 4000)
    if (targetId === undefined) delete battle.secondary
    else if (battle.secondary?.targetId !== targetId) battle.secondary = { targetId, solution: 0.1, nextFire: battle.secondary?.nextFire ?? [] }
  }
  const second = battle.secondary
  const target = second && enemies.find(enemy => enemy.id === second.targetId)
  const how = target && battle.sees?.[target.id]
  if (!second || !target?.battle || !how || target.sunk) return
  const working = secondaryWorking(shipClass, found.model, ship.damage)
  if (working <= 0) return
  const yards = rangeYards(battle.position, target.battle.position)
  const now = condition(shipClass, found.model, ship.damage)
  const fit = radarFit(world.data, ship.id, state.time)
  const radar = fit.gunnery && now.radar
  const holder = { solution: second.solution, turnRate: battle.turnRate }
  trackTarget(holder, target.battle, { light: sky.light, radar, ...radarGunnery(state, world, ship, fit.laying), directors: now.directors, othersFiring: 0, crew: now.crew * composed(state, force.taskForce), ...(target.battle.lit && { lit: true }), ...(how === 'flash' && { flash: true }) }, yards)
  second.solution = holder.solution
  const relative = (bearingTo(battle.position, target.battle.position) - battle.heading + 360) % 360
  const night = sky.light.daylight < 0.5
  if (fouled(ship, target, friends, yards, night)) return
  for (const index of batteries) {
    const battery = shipClass.batteries[index]
    const gun = battery && world.data.guns[battery.gun]
    const table = battery && world.data.rangeTables[battery.gun]
    if (!battery || !gun || !table || (second.nextFire[index] ?? -Infinity) > state.time || yards > secondaryReach(table)) continue
    const shells = Math.round(secondaryBarrels(battery, relative) * working)
    ship.secondaryRounds ??= shipClass.batteries.map(() => SECONDARY_ROUNDS)
    const line = tableAt(table, yards)
    if (shells === 0 || !line || (ship.secondaryRounds[index] as number) < 1) continue
    // Counted by the gun across both sides: half of them fired.
    ship.secondaryRounds[index]! -= battery.placing === 'sides' ? 0.5 : 1
    second.nextFire[index] = state.time + Math.ceil((60 / (gun.roundsPerMinute * (yards < POINT_BLANK_YARDS ? POINT_BLANK_RATE : ACTION_RATE))) * (second.solution < 0.3 ? 1.5 : 1) * (night ? 1.2 : 1) / (now.crew * composed(state, force.taskForce)))
    state.salvos.push({ landsAt: state.time + Math.max(1, Math.round(line.timeOfFlightSeconds)), firerId: ship.id, targetId: target.id, gun: battery.gun, shells, rangeYards: yards, solution: second.solution, targetHeading: target.battle.heading, ...(radar && { radar: true as const }), firedAt: state.time, from: { ...battle.position } })
    battle.firedAt = state.time
    fired(state, engagement, forces, force.taskForce)
  }
}

/** A ship fires what main guns bear on her target. */
function fireGuns(state: SimState, world: World, engagement: Engagement, forces: ForceShips[], force: ForceShips, ship: ShipState, shipClass: ShipClass, target: ShipState, friends: readonly ShipState[], sky: Sky, othersFiring: number): void {
  const battle = ship.battle
  const enemy = target.battle
  const found = modelOf(world.data, ship.id)
  if (!battle || !enemy || !found) return
  const now = condition(shipClass, found.model, ship.damage)
  const yards = rangeYards(battle.position, enemy.position)
  const radar = radarFit(world.data, ship.id, state.time)
  const manned = composed(state, force.taskForce)
  const control: FireControl = { light: sky.light, radar: radar.gunnery && now.radar, ...radarGunnery(state, world, ship, radar.laying), directors: now.directors, othersFiring, crew: now.crew * manned, ...(enemy.lit && { lit: true }), ...(battle.sees?.[target.id] === 'flash' && { flash: true }) }
  trackTarget(battle, enemy, control, yards)
  const drill = control.radar && control.radarDrill === true
  const relative = (bearingTo(battle.position, enemy.position) - battle.heading + 360) % 360
  const night = sky.light.daylight < 0.5
  if (fouled(ship, target, friends, yards, night)) return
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
    battle.nextFire[index] = state.time + Math.ceil((60 / (gun.roundsPerMinute * (drill ? RADAR_DRILL_RATE : yards < POINT_BLANK_YARDS ? POINT_BLANK_RATE : ACTION_RATE))) * (battle.solution < 0.3 ? 1.5 : 1) * (night && !drill ? 1.2 : 1) / (now.crew * manned))
  })
  for (const [gun, shells] of byGun) {
    const line = tableAt(world.data.rangeTables[gun] as NonNullable<(typeof world.data.rangeTables)[string]>, yards)
    if (!line) continue
    state.salvos.push({ landsAt: state.time + Math.max(1, Math.round(line.timeOfFlightSeconds)), firerId: ship.id, targetId: target.id, gun, shells, rangeYards: yards, solution: battle.solution, targetHeading: enemy.heading, ...(control.radar && { radar: true as const }), firedAt: state.time, from: { ...battle.position } })
    battle.firedAt = state.time
    fired(state, engagement, forces, force.taskForce)
  }
}

/** Whether a ship has her fight on a radar plot, by a set that works and her navy's drill. */
function plots(state: SimState, world: World, ship: ShipState): boolean {
  const found = modelOf(world.data, ship.id)
  const radar = radarFit(world.data, ship.id, state.time)
  return found !== undefined && radar.gunnery && radarGunnery(state, world, ship, radar.laying).radarDrill === true && condition(found.shipClass, found.model, ship.damage).radar
}

/** A ship that has fired on a target this lately watches the shells that fall on her. */
const WATCHES_SECONDS = 30
/** An explosion at the target within this of when a ship's torpedoes should reach her is taken for theirs. */
const DUE_SECONDS = 15

/**
 * Shells or a torpedo reach a ship: what the ships fighting her make of it (`detect/battleClaims.ts`). They are the one that
 * fired, all who are firing on the same target, whose hits can't be told from their own, and any whose torpedoes should be
 * reaching her just then. How well each sees it goes by the range, the light on the target, and her radar.
 */
function watchFall(state: SimState, world: World, inBattle: readonly ShipState[], firer: ShipState | undefined, target: ShipState, hits: number, close: number, what: 'shells' | 'torpedoes' = 'shells'): void {
  if (!firer || !target.battle || hits + close === 0) return
  const engagement = state.engagements.find(each => target.taskForceId !== undefined && each.taskForceIds.includes(target.taskForceId))
  const type = classOf(world.data, target.id)?.type
  if (!engagement || !type) return
  const sky = skyOf(state, engagement)
  for (const ship of inBattle) {
    const battle = ship.battle
    if (!battle || ship.side !== firer.side) continue
    const by = battle.sees?.[target.id] ?? (ship === firer ? 'flash' : undefined)
    const firing = (battle.targetId === target.id || battle.secondary?.targetId === target.id) && battle.firedAt !== undefined && state.time - battle.firedAt <= WATCHES_SECONDS
    const due = battle.torpedoesDue?.[target.id]
    if (!by || !(ship === firer || firing || (due !== undefined && Math.abs(state.time - due) <= DUE_SECONDS))) continue
    const unlit = fireRange(sightingRanges(lookoutHeightM(classOf(world.data, ship.id)?.type ?? 'destroyer'), ship.side, type, sky.light, sky.weather))
    const reach = target.battle.lit ? Math.max(unlit, Math.min(LIT_NMI, sky.weather.visibilityNmi)) : unlit
    fallOfShot(state, ship, target, hits, close, mistaken({ by, plotted: plots(state, world, ship), yards: rangeYards(battle.position, target.battle.position), reachYards: reach * YARDS_PER_NMI }), what)
  }
}

/** Tells a ship's side she has been hit, and when she is crippled, without a message for every shell. */
function report(state: SimState, world: World, ship: ShipState, what: string): void {
  const damage = ship.damage
  if (!damage || ship.sunk) return
  const position = ship.battle?.position
  if (damage.toldHit === undefined || state.time - damage.toldHit >= 300) {
    damage.toldHit = state.time
    const heavy = struck({ state, world }, ship) !== undefined
    tell(state, { side: ship.side, kind: 'shipHit', ...(heavy && { alertKind: 'capitalShipHit' }), shipId: ship.id, detail: what, ...(position && { position: { ...position } }) })
  }
  const found = modelOf(world.data, ship.id)
  if (found && !damage.toldCrippled) tellCrippled({ state, world }, ship, found.shipClass, condition(found.shipClass, found.model, damage))
}

/** An air torpedo's hit, into the run of the section that dropped it. */
function countAirHit(state: SimState, air: { flightId: number; section: number }, at: Position): void {
  const run = state.flights.find(flight => flight.id === air.flightId)?.attack?.sections[air.section]?.run
  if (!run) return
  run.torpedoHits++
  run.claimed++
  run.struck = at
}

/** Whether a raid is going in on a force whose ships have places of their own for it: that is stepped by the second. */
function attackedFromTheAir(state: SimState): boolean {
  return state.airActions.length > 0 && state.flights.some(flight => flight.attack?.taskForceId !== undefined && flight.attack.ended === undefined && state.airActions.some(action => action.taskForceId === flight.attack?.taskForceId))
}

/** Moves the ships of the forces under air attack that are in no engagement, which moves its own. No guns: the fire at aircraft is `air/attack.ts`'s. */
function moveUnderAirAttack(state: SimState, world: World, seconds: number, ships: ReadonlyMap<string, ShipState>, inBattle: ShipState[]): void {
  for (const { taskForceId } of state.airActions) {
    const taskForce = state.taskForces.find(candidate => candidate.id === taskForceId)
    if (!taskForce || state.engagements.some(engagement => engagement.taskForceIds.includes(taskForceId))) continue
    sailTogether(state, world, { taskForce, ships: taskForce.shipIds.flatMap(id => ships.get(id) ?? []) }, seconds, inBattle)
  }
}

/** Moves the ships of one force that is in no engagement, each on her station. */
function sailTogether(state: SimState, world: World, force: ForceShips, seconds: number, inBattle: ShipState[]): void {
  const { taskForce } = force
  if (force.ships.some(ship => !ship.battle)) enterBattle(world, taskForce, force.ships)
  steer(state, world, force)
  for (const ship of force.ships) {
    const battle = ship.battle
    const found = modelOf(world.data, ship.id)
    if (!battle || !found) continue
    inBattle.push(ship)
    const now = condition(found.shipClass, found.model, ship.damage)
    const before = battle.position
    moveShip(battle, found.shipClass, ship.fuelTons > 0 ? now.maxSpeedKnots : 0, now.steering, seconds)
    if (battle.position !== before && distanceNmi(before, battle.position) >= seaRoundNmi(world.mask, before) && !segmentIsClear(world.mask, before, battle.position)) {
      battle.position = before
      battle.speedKnots = 0
    }
  }
  const guide = guideOf(world, force)
  if (guide?.battle) {
    taskForce.position = { ...guide.battle.position }
    taskForce.heading = guide.battle.heading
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
      if (force.ships.some(ship => !ship.battle)) enterBattle(world, force.taskForce, force.ships)
    }
    const lighting: Lighting = {
      light: sky.light,
      weather: sky.weather,
      mayFire: (force, ship) => {
        const orders = force.taskForce.orders
        const readyAt = readyFrom(force.taskForce, ship)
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
      for (const force of forces) watchStruck(state, world, force.ships, ships, ship => sky.light.daylight >= 0.5 || plots(state, world, ship))
    }
    for (const force of forces) closeUp(state, force, forces.filter(other => other.taskForce.side !== force.taskForce.side))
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
      const friends = forces.filter(other => other.taskForce.side === force.taskForce.side).flatMap(other => other.ships)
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
        if (battle.position !== before && distanceNmi(before, battle.position) >= seaRoundNmi(world.mask, before) && !segmentIsClear(world.mask, before, battle.position)) {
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
        // A ship hit before her crew is closed up has them there five minutes later, whatever she had been told.
        // The rest of a force caught unready take longer to know what is on them (`closeUp`). Old damage tells her nothing.
        if (hitsOn(ship) > (battle.hitsBefore ?? 0) && (force.taskForce.readyAt ?? Infinity) > state.time) ship.readyAt ??= state.time + CAUGHT_SHIP_SECONDS
        const readyAt = readyFrom(force.taskForce, ship)
        if (seconds > 1 || ship.damage?.abandoned !== undefined || readyAt > state.time) continue
        if ((state.time + ship.id.length) % 5 === 0) {
          const aim = torpedoTarget(state, world, force.taskForce, ship, found.shipClass, now, enemies, night)
          if (aim) tubesOf(ship, found.shipClass)
          if (aim && !fouled(ship, aim, friends, 0, night) && launchTorpedoes(state, world, ship, found.shipClass, now, aim, night) > 0) {
            fired(state, engagement, forces, force.taskForce)
            if (force.taskForce.battle) force.taskForce.battle.torpedoesAt ??= state.time
          }
        }
        if (!force.taskForce.orders?.holdFire && (force.taskForce.orders?.holdFireUntil ?? -Infinity) <= state.time && (force.taskForce.battle?.gunsFree ?? true)) {
          fireSecondary(state, world, engagement, forces, force, ship, found.shipClass, enemies, friends, sky, choose)
          if (!target?.battle || !battle.sees?.[target.id] || target.sunk) continue
          fireGuns(state, world, engagement, forces, force, ship, found.shipClass, target, friends, sky, Math.max(0, (firingOn.get(target.id) ?? 1) - 1))
        }
      }
      // The task force is where its guide is.
      const guide = guideOf(world, force)
      if (guide?.battle) {
        force.taskForce.position = { ...guide.battle.position }
        force.taskForce.heading = guide.battle.heading
      }
    }
    if (engagement.lastFire !== undefined && state.time - engagement.lastFire > QUIET_SECONDS) endBattle(state, world, engagement, ships)
  }
  moveUnderAirAttack(state, world, seconds, ships, inBattle)
  if (state.submarineActions.length > 0) moveInSubmarineActions(state, world, seconds, new Set([...state.engagements.flatMap(engagement => engagement.taskForceIds), ...state.airActions.map(action => action.taskForceId)]), force => sailTogether(state, world, force, seconds, inBattle))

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
      // One laid by radar as a drill as well in the dark as by day.
      const drill = salvo.radar === true && firer !== undefined && radarFit(world.data, firer.id, state.time).laying && radarGunnery(state, world, firer, true).radarDrill === true
      const night = lightAt(state.time, at).daylight < 0.5 && !target.battle.lit && !drill
      const result = landSalvo(state, world, salvo, firer, target, night)
      const calibreMm = world.data.guns[salvo.gun]?.calibreMm ?? 127
      const side = firer?.side ?? (target.side === 'japan' ? 'allies' : 'japan')
      watchFall(state, world, inBattle, firer, target, result.hits, result.close)
      if (result.hits > 0) {
        // Hits shake a ship's own shooting: smoke, shock and men down at the directors and guns.
        // A searchlight is shot out, or put out under fire.
        if (target.battle) {
          target.battle.solution = Math.max(0.1, target.battle.solution - HIT_SHAKES_SOLUTION * result.hits)
          if (target.battle.secondary) target.battle.secondary.solution = Math.max(0.1, target.battle.secondary.solution - HIT_SHAKES_SOLUTION * result.hits)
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
      if (event.kind === 'spent') {
        // An explosion out there as a ship's own torpedoes are due at an enemy is taken for a hit as a shell's burst is.
        const firer = event.firerId === undefined ? undefined : ships.get(event.firerId)
        for (const [id, due] of Object.entries(firer?.battle?.torpedoesDue ?? {})) {
          const target = ships.get(id)
          if (target && !target.sunk && Math.abs(state.time - due) <= DUE_SECONDS) watchFall(state, world, inBattle, firer, target, 0, 1, 'torpedoes')
        }
        continue
      }
      const struck = ships.get(event.shipId)
      if (event.kind === 'hit') {
        if (event.spread !== undefined) spreadStruck(state, event)
        else if (struck && event.firerId !== undefined) watchFall(state, world, inBattle, ships.get(event.firerId), struck, 1, 0, 'torpedoes')
        if (event.air) countAirHit(state, event.air, event.position)
        state.effects.push({ time: state.time, kind: 'torpedoHit', position: event.position, side: event.side })
        if (struck && event.spread === undefined) report(state, world, struck, 'by a torpedo')
      } else if (event.spread !== undefined) spreadStruck(state, event)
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
  for (const ship of state.ships) {
    if (!ship.damage) continue
    tellStruck({ state, world }, ship)
    if (damageActive(ship)) damageStep({ state, world }, ship, seconds)
  }
}
