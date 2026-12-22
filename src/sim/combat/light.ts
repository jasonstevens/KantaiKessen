import { isAuto } from '../ai/battleAi.ts'
import type { SimTime } from '../core/clock.ts'
import { nextRandom } from '../core/random.ts'
import type { GameData, Navy, NightLights, ShipClass, ShipType } from '../data/schema.ts'
import { timeOfDate } from '../data/check.ts'
import { shipRecord } from '../data/ships.ts'
import { classOf } from '../logistics/fuel.ts'
import type { ShipState, SimState, SmokePuff, StarShell, World } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { type Position, destination } from '../world/geometry.ts'
import type { Light } from '../world/sky.ts'
import type { Weather } from '../world/weather.ts'
import { condition, modelOf } from './damage.ts'
import { bears, reachYards, tableAt } from './gunnery.ts'
import { YARDS_PER_NMI, bearingTo, offsetNmi, rangeYards } from './kinematics.ts'
import { secondaryBarrels, secondaryBatteries, secondaryReach, secondaryWorking } from './secondary.ts'

/**
 * The night action (`doc/simulation/engagements.md`, "The night action"): the light ships fought by, and the smoke
 * they hid in. Star shell, searchlights, gun flashes and fires light ships up so they are seen and ranged on; a ship
 * that shows a searchlight is seen from far off; smoke hides from the eye, not from radar, what lies behind it.
 *
 * Every figure here is judgement, not record, except where its note names a source.
 */

/** A star shell lights up every ship within this many nautical miles of where it bursts: about 2,000 yards. */
export const STAR_SHELL_LIGHT_NMI = 1
/** It burns under its parachute for about a minute. */
export const STAR_SHELL_BURN_SECONDS = 60
/** It is fired to burst this far beyond the target, so she shows up against the light, and lands this far off at most. */
const STAR_SHELL_BEYOND_NMI = 0.4
const STAR_SHELL_SCATTER_NMI = 0.4
/** Guns of this calibre fired star shell: a destroyer's or a light cruiser's main battery, or the secondary battery of a ship with heavier guns. */
const STAR_SHELL_CALIBRE_MM = [100, 155] as const
/** Each such gun carried this many star shell. */
const STAR_SHELLS_PER_GUN = 10
/** Star shell is fired at targets no further off than this, in yards. */
const STAR_SHELL_YARDS = 12000
/** A ship fires star shell no more often than this. */
const STAR_SHELL_INTERVAL_SECONDS = 20
/** Another is fired over a target once the last over it has less than this long to burn. */
const STAR_SHELL_RELIGHT_SECONDS = 15

/** A searchlight lights a ship this far off, the air allowing, in nautical miles: about 8,000 yards. */
export const SEARCHLIGHT_NMI = 4
/** A ship showing a searchlight is seen this far off, the air allowing: the beam gives her away. */
export const SEARCHLIGHT_SEEN_NMI = 15
/** No more than this many of a task force's ships show a searchlight at once. */
const SEARCHLIGHTS_A_FORCE = 2
/**
 * A searchlight is held on her target about this long, long enough for the guns to find her, then shut off, and
 * not switched on again for this long after: a beam held on draws every gun on the other side onto the ship showing it.
 */
const SEARCHLIGHT_HOLD_SECONDS = 60
const SEARCHLIGHT_DARK_SECONDS = 120

/** A ship that has just fired, or is lit, is seen this far off at night, the air allowing. */
export const LIT_NMI = 10
/** Her gun flashes give her away for this long after she fires. */
export const FLASH_SECONDS = 20
/** A ship burns brightly enough to be seen by her fires from this fierceness. */
const BURNING = 0.3

/** A force fighting at night is seen by the glow of it, by ships and lookouts ashore that are not in the fight, this far off. */
export const GLOW_NMI = 20
/** Gunfire this recent shows as a glow. */
const GLOW_SECONDS = 300

/** A smoking ship lays a puff this often. */
const SMOKE_EVERY_SECONDS = 20
/** A puff is this wide when laid and when spread, in nautical miles of radius, and takes this long to spread. */
const SMOKE_START_NMI = 0.1
const SMOKE_FULL_NMI = 0.35
const SMOKE_SPREAD_SECONDS = 300
/** It hangs this long in a light wind, and three fifths of it in a wind over 20 knots. */
const SMOKE_SECONDS = 900
/** It drifts at this share of the wind's speed. */
const SMOKE_DRIFT = 0.8
/** It hides what is behind it inside this share of its radius: its thin edge does not. */
const SMOKE_DENSE = 0.85
/** The state keeps no more puffs than this, the oldest going first. */
const SMOKE_PUFFS = 600

/** The ship types that carried searchlights to fight by. One per line, in name order. */
const SEARCHLIGHT_TYPES: ReadonlySet<ShipType> = new Set<ShipType>([
  'battlecruiser',
  'battleship',
  'destroyer',
  'escort',
  'heavyCruiser',
  'lightCruiser',
])

/** The ship types that laid smoke screens, with their smoke generators and their funnels. One per line, in name order. */
const SMOKE_TYPES: ReadonlySet<ShipType> = new Set<ShipType>([
  'destroyer',
  'escort',
])

/** The light a ship shows at night. */
export interface NightLighting {
  searchlights: NightLights
  starShell: NightLights
}

export interface NightDoctrine extends NightLighting {
  /** Its forces fight from a plot kept off surface radar: they keep the picture longer, and fight from further off. */
  radarPlot: boolean
  /** Guns are held until the torpedoes have run. */
  torpedoesFirst: boolean
  /** Close in, a ship fires a mount of tubes at a time and keeps the rest. */
  torpedoesByMount?: true
}

const NO_DOCTRINE: NightDoctrine = { radarPlot: false, searchlights: 'never', starShell: 'never', torpedoesFirst: false }
const NO_LIGHTS: NightLighting = { searchlights: 'never', starShell: 'never' }
const ALL_LIGHTS: NightLighting = { searchlights: 'always', starShell: 'always' }

/**
 * How a navy's ships fought at night on a day: its latest entry in `nightFighting/` from on or before it, or a ship's
 * own entry where she has one and her navy has none since.
 */
export function nightDoctrine(data: GameData, navy: Navy, time: SimTime, shipId?: string): NightDoctrine {
  let best: { from: number; doctrine: NightDoctrine } | undefined
  for (const entry of Object.values(data.nightFighting)) {
    if (entry.navy !== navy || (entry.ship !== undefined && entry.ship !== shipId)) continue
    const from = timeOfDate(entry.from)
    if (from <= time && (!best || from > best.from)) best = { from, doctrine: { radarPlot: entry.radarPlot, searchlights: entry.searchlights, starShell: entry.starShell, torpedoesFirst: entry.torpedoesFirst, ...(entry.torpedoesByMount && { torpedoesByMount: true as const }) } }
  }
  return best?.doctrine ?? NO_DOCTRINE
}

/** The light a ship shows by her force's orders, or where it has none, by her navy's doctrine. */
export function lightsOf(state: SimState, world: World, taskForce: TaskForce, ship: ShipState): NightLighting {
  if (taskForce.orders?.lights === 'dark') return NO_LIGHTS
  if (taskForce.orders?.lights === 'illuminate') return ALL_LIGHTS
  const navy = shipRecord(world.data, ship.id)?.navy
  return navy ? nightDoctrine(world.data, navy, state.time, ship.id) : NO_LIGHTS
}

/** Whether a doctrine has a ship light up: always, or only when no radar of hers can lay her guns. */
function wants(lights: NightLights, ship: ShipState, lighting: Lighting): boolean {
  if (lights === 'always') return true
  if (lights === 'never') return false
  return !lighting.gunRadar(ship)
}

/** The main turrets of a class that fire star shell. */
export function starShellTurrets(data: GameData, shipClass: ShipClass): number[] {
  const turrets: number[] = []
  shipClass.main.forEach((turret, index) => {
    const calibre = data.guns[turret.gun]?.calibreMm ?? 0
    if (calibre >= STAR_SHELL_CALIBRE_MM[0] && calibre <= STAR_SHELL_CALIBRE_MM[1]) turrets.push(index)
  })
  return turrets
}

/** The battery of a class that fires its star shell, where its main guns are too heavy to. */
export function starShellBattery(data: GameData, shipClass: ShipClass): number | undefined {
  if (starShellTurrets(data, shipClass).length > 0) return undefined
  return secondaryBatteries(data, shipClass).find(index => {
    const calibre = data.guns[shipClass.batteries[index]?.gun ?? '']?.calibreMm ?? 0
    return calibre >= STAR_SHELL_CALIBRE_MM[0] && calibre <= STAR_SHELL_CALIBRE_MM[1]
  })
}

/** The star shell a ship of a class carries. */
export function starShellsCarried(data: GameData, shipClass: ShipClass): number {
  const battery = starShellBattery(data, shipClass)
  const secondary = battery === undefined ? undefined : shipClass.batteries[battery]
  return starShellTurrets(data, shipClass).reduce((sum, index) => sum + (shipClass.main[index]?.barrels ?? 0) * STAR_SHELLS_PER_GUN, 0) + (secondary ? secondary.mounts * secondary.barrels * STAR_SHELLS_PER_GUN : 0)
}

export function hasSearchlight(shipClass: ShipClass): boolean {
  return SEARCHLIGHT_TYPES.has(shipClass.type) && shipClass.main.length > 0
}

/** Whether a star shell is burning at a time. */
export function burning(shell: StarShell, time: SimTime): boolean {
  return shell.burstAt <= time && time < shell.burnsOutAt
}

/** Where a puff of smoke is at a time, and how wide. */
export function puffAt(puff: SmokePuff, time: SimTime): { position: Position; radiusNmi: number } {
  const age = Math.max(0, time - puff.laidAt)
  return {
    position: puff.driftKnots > 0 ? destination(puff.at, puff.driftTo, (puff.driftKnots * age) / 3600) : puff.at,
    radiusNmi: SMOKE_START_NMI + (SMOKE_FULL_NMI - SMOKE_START_NMI) * Math.min(1, age / SMOKE_SPREAD_SECONDS),
  }
}

/** The smoke over a battle at one moment, laid flat round a place, to tell what it hides. */
export interface SmokeScreen {
  /** Whether smoke lies across the line between two places. */
  blocks: (from: Position, to: Position) => boolean
}

const CLEAR: SmokeScreen = { blocks: () => false }

export function smokeScreen(state: SimState, origin: Position): SmokeScreen {
  if (state.smoke.length === 0) return CLEAR
  // Each puff's middle and its reach, one after another: every pair of ships is asked about against them all.
  const puffs = new Float64Array(state.smoke.length * 3)
  for (const [index, puff] of state.smoke.entries()) {
    const { position, radiusNmi } = puffAt(puff, state.time)
    const { east, north } = offsetNmi(origin, position)
    puffs[index * 3] = east
    puffs[index * 3 + 1] = north
    puffs[index * 3 + 2] = radiusNmi * SMOKE_DENSE
  }
  return {
    blocks: (from, to) => {
      const a = offsetNmi(origin, from)
      const b = offsetNmi(origin, to)
      const dx = b.east - a.east
      const dy = b.north - a.north
      const length = dx * dx + dy * dy
      // Most smoke is nowhere near the line: told by the box round each, a hair's breadth over so nothing touching is lost.
      const [west, east] = a.east < b.east ? [a.east - 1e-6, b.east + 1e-6] : [b.east - 1e-6, a.east + 1e-6]
      const [south, north] = a.north < b.north ? [a.north - 1e-6, b.north + 1e-6] : [b.north - 1e-6, a.north + 1e-6]
      for (let index = 0; index < puffs.length; index += 3) {
        const x = puffs[index] as number
        const r = puffs[index + 2] as number
        if (x + r < west || x - r > east) continue
        const y = puffs[index + 1] as number
        if (y + r < south || y - r > north) continue
        // The nearest point of the line to the puff's middle.
        const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.east) * dx + (y - a.north) * dy) / length))
        const px = a.east + dx * t - x
        const py = a.north + dy * t - y
        if (px * px + py * py <= r * r) return true
      }
      return false
    },
  }
}

/** Whether a ship's own fires light her up. */
export function burningShip(ship: ShipState): boolean {
  return ship.damage?.fire.some(fire => fire > BURNING) ?? false
}

/**
 * The ships lit up at night by star shell burning near them, a searchlight trained on them that smoke doesn't
 * hide, or their own fires. Gun flashes are not here: they give a ship away but light her too briefly to range on.
 */
export function litShips(state: SimState, ships: readonly ShipState[], weather: Weather, screen: SmokeScreen): Set<string> {
  const lit = new Set<string>()
  const shells = state.starShells.filter(shell => burning(shell, state.time))
  const byId = new Map(ships.map(ship => [ship.id, ship]))
  for (const ship of ships) {
    const battle = ship.battle
    if (!battle || ship.sunk) continue
    if (burningShip(ship) || shells.some(shell => rangeYards(shell.position, battle.position) <= STAR_SHELL_LIGHT_NMI * YARDS_PER_NMI)) lit.add(ship.id)
    const target = battle.searchlight === undefined ? undefined : byId.get(battle.searchlight)
    if (target?.battle && rangeYards(battle.position, target.battle.position) <= Math.min(SEARCHLIGHT_NMI, weather.visibilityNmi) * YARDS_PER_NMI && !screen.blocks(battle.position, target.battle.position)) lit.add(target.id)
  }
  return lit
}

/** A force's ships and the questions the engagement answers about them, for the lights to be worked out. */
export interface LightingForce {
  taskForce: TaskForce
  ships: ShipState[]
}

export interface Lighting {
  light: Light
  weather: Weather
  /** Whether a ship may open fire now: her force's guns free and she closed up at action stations. */
  mayFire: (force: LightingForce, ship: ShipState) => boolean
  /** Whether a ship has a working radar that can lay her guns. */
  gunRadar: (ship: ShipState) => boolean
}

/**
 * Switches searchlights on and off, and fires star shell over the targets that want it, for every force in an
 * engagement. Returns the forces that fired star shell, which counts as opening fire.
 */
export function illuminate(state: SimState, world: World, forces: readonly LightingForce[], lighting: Lighting): Set<LightingForce> {
  const fired = new Set<LightingForce>()
  const night = lighting.light.daylight < 0.5
  const all = new Map(forces.flatMap(force => force.ships).map(ship => [ship.id, ship]))
  for (const force of forces) {
    let lightsOn = force.ships.filter(ship => ship.battle?.searchlight !== undefined).length
    for (const ship of force.ships) {
      const battle = ship.battle
      if (!battle) continue
      const found = modelOf(world.data, ship.id)
      const doctrine = lightsOf(state, world, force.taskForce, ship)
      const target = battle.targetId === undefined ? undefined : all.get(battle.targetId)
      const able = night && found !== undefined && hasSearchlight(found.shipClass) && !ship.sunk && ship.damage?.abandoned === undefined && condition(found.shipClass, found.model, ship.damage).power >= 0.5 && lighting.mayFire(force, ship)
      const inReach = target?.battle?.seen === true && !target.sunk && rangeYards(battle.position, target.battle.position) <= Math.min(SEARCHLIGHT_NMI, lighting.weather.visibilityNmi) * YARDS_PER_NMI
      const on = able && inReach && wants(doctrine.searchlights, ship, lighting)
      const since = battle.searchlightAt === undefined ? Infinity : state.time - battle.searchlightAt
      if (battle.searchlight !== undefined) {
        if (on && battle.searchlight === target?.id && since < SEARCHLIGHT_HOLD_SECONDS) continue
        delete battle.searchlight
        lightsOn--
      }
      if (on && target && lightsOn < SEARCHLIGHTS_A_FORCE && since >= SEARCHLIGHT_HOLD_SECONDS + SEARCHLIGHT_DARK_SECONDS) {
        battle.searchlight = target.id
        battle.searchlightAt = state.time
        lightsOn++
      }
    }
    if (!night) continue
    // Star shell over each target the force fires on that a ship of it wants lit and no star shell of its side lights.
    const targets = new Set(force.ships.flatMap(ship => (ship.battle?.targetId !== undefined && lighting.mayFire(force, ship) && wants(lightsOf(state, world, force.taskForce, ship).starShell, ship, lighting) ? [ship.battle.targetId] : [])))
    for (const targetId of [...targets].sort()) {
      const target = all.get(targetId)
      if (!target?.battle?.seen || target.sunk) continue
      const at = target.battle.position
      const lightingIt = state.starShells.some(shell => shell.side === force.taskForce.side && shell.burnsOutAt - state.time > STAR_SHELL_RELIGHT_SECONDS && rangeYards(shell.position, at) <= STAR_SHELL_LIGHT_NMI * 0.8 * YARDS_PER_NMI)
      if (lightingIt) continue
      const firer = starShellFirer(state, world, force, target, lighting)
      if (firer && fireStarShell(state, world, force, firer.ship, firer.mount, target)) fired.add(force)
    }
  }
  return fired
}

/** What fires a star shell: a main turret, or a mount of a secondary battery. */
type StarShellMount = { battery: number } | { turret: number }

/** The ship of a force to fire star shell over a target: one already firing on her if any can, else the nearest that can. */
function starShellFirer(state: SimState, world: World, force: LightingForce, target: ShipState, lighting: Lighting): { ship: ShipState; mount: StarShellMount } | undefined {
  let best: { ship: ShipState; mount: StarShellMount; score: number } | undefined
  const at = (target.battle as NonNullable<ShipState['battle']>).position
  for (const ship of force.ships) {
    const battle = ship.battle
    const shipClass = classOf(world.data, ship.id)
    if (!battle || !shipClass || ship.sunk || ship.damage?.abandoned !== undefined || !lighting.mayFire(force, ship)) continue
    if (lightsOf(state, world, force.taskForce, ship).starShell === 'never') continue
    if (battle.starShellAt !== undefined && state.time - battle.starShellAt < STAR_SHELL_INTERVAL_SECONDS) continue
    if ((ship.starShells ?? starShellsCarried(world.data, shipClass)) < 1) continue
    const yards = rangeYards(battle.position, at)
    if (yards > STAR_SHELL_YARDS) continue
    const relative = (bearingTo(battle.position, at) - battle.heading + 360) % 360
    const found = modelOf(world.data, ship.id)
    const working = found ? condition(found.shipClass, found.model, ship.damage).turrets : []
    const turret = starShellTurrets(world.data, shipClass).find(index => {
      const mount = shipClass.main[index]
      const table = mount && world.data.rangeTables[mount.gun]
      return mount && table && working[index] && (battle.nextFire[index] ?? -Infinity) <= state.time && bears(mount, relative) && yards <= reachYards(table, mount.maxElevationDegrees) * 0.8
    })
    const battery = turret === undefined && found ? starShellBattery(world.data, shipClass) : undefined
    const secondary = battery === undefined ? undefined : shipClass.batteries[battery]
    const batteryTable = secondary && world.data.rangeTables[secondary.gun]
    const batteryBears = found && secondary && batteryTable && secondaryBarrels(secondary, relative) > 0 && secondaryWorking(found.shipClass, found.model, ship.damage) > 0 && yards <= secondaryReach(batteryTable)
    const mount: StarShellMount | undefined = turret !== undefined ? { turret } : battery !== undefined && batteryBears ? { battery } : undefined
    if (!mount) continue
    const score = yards * (battle.targetId === target.id ? 0.5 : 1)
    if (!best || score < best.score) best = { ship, mount, score }
  }
  return best && { ship: best.ship, mount: best.mount }
}

/** A ship fires one star shell, to burst beyond a target. */
function fireStarShell(state: SimState, world: World, force: LightingForce, ship: ShipState, from: StarShellMount, target: ShipState): boolean {
  const battle = ship.battle
  const enemy = target.battle
  const shipClass = classOf(world.data, ship.id)
  const mount = 'turret' in from ? shipClass?.main[from.turret] : shipClass?.batteries[from.battery]
  const table = mount && world.data.rangeTables[mount.gun]
  const gun = mount && world.data.guns[mount.gun]
  if (!battle || !enemy || !shipClass || !mount || !table || !gun) return false
  const random = (): number => nextRandom(state.random, state.seed, 'illumination')
  const bearing = bearingTo(battle.position, enemy.position)
  const beyond = destination(enemy.position, bearing, STAR_SHELL_BEYOND_NMI)
  const position = destination(beyond, random() * 360, STAR_SHELL_SCATTER_NMI * random())
  const line = tableAt(table, rangeYards(battle.position, position))
  const flight = Math.max(1, Math.round(line?.timeOfFlightSeconds ?? 10))
  state.starShells.push({ side: force.taskForce.side, firerId: ship.id, position, firedAt: state.time, burstAt: state.time + flight, burnsOutAt: state.time + flight + STAR_SHELL_BURN_SECONDS })
  ship.starShells = (ship.starShells ?? starShellsCarried(world.data, shipClass)) - 1
  battle.starShellAt = state.time
  battle.firedAt = state.time
  // The turret that fired it waits its reload before it fires again; one mount of a battery is not missed.
  if ('turret' in from) battle.nextFire[from.turret] = state.time + Math.ceil(60 / gun.roundsPerMinute / 0.4)
  return true
}

/** Whether a force lays smoke: ordered to, or left to fight on its own and drawing off from a stronger enemy. */
export function makesSmoke(state: SimState, taskForce: TaskForce): boolean {
  return taskForce.orders?.smoke ?? (isAuto(state, taskForce) && taskForce.battle?.mode === 'retire')
}

/** Lays smoke from the destroyers and escorts of each force that makes it, and lets the old smoke go. */
export function laySmoke(state: SimState, world: World, forces: readonly LightingForce[], weather: Weather, seconds: number): void {
  if (state.time % SMOKE_EVERY_SECONDS < seconds) {
    for (const force of forces) {
      if (!makesSmoke(state, force.taskForce)) continue
      for (const ship of force.ships) {
        const battle = ship.battle
        const shipClass = classOf(world.data, ship.id)
        if (!battle || !shipClass || !SMOKE_TYPES.has(shipClass.type) || ship.sunk || ship.damage?.abandoned !== undefined || battle.speedKnots < 5) continue
        state.smoke.push({
          at: { ...battle.position },
          laidAt: state.time,
          until: state.time + SMOKE_SECONDS * (weather.windKnots > 20 ? 0.6 : 1),
          driftTo: (weather.windFrom + 180) % 360,
          driftKnots: weather.windKnots * SMOKE_DRIFT,
        })
      }
    }
  }
}

/** Lets the star shell that has burnt out and the smoke that has thinned away go. */
export function clearLight(state: SimState): void {
  if (state.starShells.length > 0) state.starShells = state.starShells.filter(shell => shell.burnsOutAt > state.time)
  if (state.smoke.length > 0) {
    state.smoke = state.smoke.filter(puff => puff.until > state.time)
    if (state.smoke.length > SMOKE_PUFFS) state.smoke = state.smoke.slice(-SMOKE_PUFFS)
  }
}

/**
 * Whether a task force shows at night by the light of its fighting: gunfire in the last five minutes, a searchlight,
 * a ship on fire, or star shell burning over it. Ships and lookouts outside the fight see the glow of it.
 */
export function glowing(state: SimState, ships: readonly ShipState[], position: Position): boolean {
  for (const ship of ships) {
    if (ship.sunk) continue
    if (burningShip(ship)) return true
    const battle = ship.battle
    if (battle && ((battle.firedAt !== undefined && state.time - battle.firedAt < GLOW_SECONDS) || battle.searchlight !== undefined)) return true
  }
  return state.starShells.some(shell => burning(shell, state.time) && rangeYards(shell.position, position) <= 3 * YARDS_PER_NMI)
}
