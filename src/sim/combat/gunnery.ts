import { nextRandom } from '../core/random.ts'
import type { GameData, RangeTable, ShipClass } from '../data/schema.ts'
import type { Salvo, ShipBattle, ShipState, SimState, World } from '../state.ts'
import type { Light } from '../world/sky.ts'
import { type HitResult, applyShellHit, modelOf } from './damage.ts'
import { bearingTo, rangeYards, relativePosition, turnTo } from './kinematics.ts'

/**
 * Gunnery (`doc/simulation/gunnery.md`). A firing ship holds a fire control solution on her target, 0 to 1, which
 * builds while both steer steadily and falls when either turns. Salvoes are events: fired at the mount's rate,
 * landing after the time of flight, with hits drawn from the pattern's error against the target's danger space.
 */

type Line = RangeTable['lines'][number]

/** A gun's range table read at a range, between its lines. Undefined beyond its last line. */
export function tableAt(table: RangeTable, yards: number): Line | undefined {
  const lines = table.lines
  const last = lines.at(-1) as Line
  if (yards > last.rangeYards) return undefined
  const upper = lines.findIndex(line => line.rangeYards >= yards)
  const high = lines[upper] as Line
  const low = lines[upper - 1]
  if (!low) return { ...high, rangeYards: yards, timeOfFlightSeconds: (high.timeOfFlightSeconds * yards) / high.rangeYards }
  const t = (yards - low.rangeYards) / (high.rangeYards - low.rangeYards)
  const mix = (a: number, b: number): number => a + (b - a) * t
  return {
    rangeYards: yards,
    elevationDegrees: mix(low.elevationDegrees, high.elevationDegrees),
    timeOfFlightSeconds: mix(low.timeOfFlightSeconds, high.timeOfFlightSeconds),
    angleOfFallDegrees: mix(low.angleOfFallDegrees, high.angleOfFallDegrees),
    strikingVelocityMps: mix(low.strikingVelocityMps, high.strikingVelocityMps),
    sidePenetrationMm: mix(low.sidePenetrationMm, high.sidePenetrationMm),
    deckPenetrationMm: mix(low.deckPenetrationMm, high.deckPenetrationMm),
  }
}

/** The greatest range a gun reaches in a mount that elevates so far. */
export function reachYards(table: RangeTable, maxElevationDegrees: number): number {
  let reach = 0
  for (const line of table.lines) if (line.elevationDegrees <= maxElevationDegrees) reach = line.rangeYards
  return reach
}

/** The furthest a ship's main guns reach. */
export function mainReachYards(data: GameData, shipClass: ShipClass): number {
  let reach = 0
  for (const turret of shipClass.main) {
    const table = data.rangeTables[turret.gun]
    if (table) reach = Math.max(reach, reachYards(table, turret.maxElevationDegrees))
  }
  return reach
}

/** Whether a turret bears on a relative bearing (0 ahead, 90 to starboard, 180 astern, 270 to port). */
export function bears(turret: ShipClass['main'][number], relativeBearing: number): boolean {
  const off = Math.abs(turnTo(0, relativeBearing))
  if (turret.side === 'starboard') return relativeBearing > 10 && relativeBearing < 170
  if (turret.side === 'port') return relativeBearing > 190 && relativeBearing < 350
  // A turret forward can't fire right aft through the bridge, nor one aft right ahead.
  return turret.station < 0.5 ? off < 145 : off > 35
}

/** Guns open fire inside this share of their greatest range. */
export const OPEN_FIRE_SHARE = 0.8

/** How long a steady, well-found solution takes to build by day at short range, in seconds. */
const SOLUTION_SECONDS = 150
/** A solution falls this much a second while firer or target is turning. */
const SOLUTION_DECAY = 0.015
/** Turning faster than this spoils a solution, in degrees a second. */
const STEADY_TURN = 0.3
/** A radar plot holds a target through her turn: the solution falls at this share of the rate, and builds again the sooner. */
const PLOTTED_DECAY = 0.4
/** Her own turn she can allow for herself, her course being fed to the table: only a hard one loses the solution. */
const OWN_TURN = 0.6

/** What governs how fast and how far a solution builds. */
export interface FireControl {
  light: Light
  /** A radar that can give the guns a range, working. */
  radar: boolean
  /** That radar is only a surface search set, which gives a range and a rough bearing. */
  searchSet?: boolean
  /**
   * The guns are laid by radar as a drill, in a navy that fights from a radar plot: the fall of shot is spotted on the
   * screen, so nobody else's splashes confuse it and the dark makes no odds.
   */
  radarDrill?: boolean
  directors: number
  /** Other ships whose splashes are falling round the same target. */
  othersFiring: number
  /** How well the guns and directors are manned, 1 with a whole crew. */
  crew: number
  /**
   * The target is lit at night, by star shell, a searchlight or her own fires: seen plainly enough to range on,
   * better than in the dark, though the light flickers and shifts and is not daylight (`combat/light.ts`).
   */
  lit?: boolean
  /** She is known only by the flash of her own guns: an aim at a flash, gone before it can be ranged on. */
  flash?: boolean
}

/** The best solution at night, and how much slower it builds than by day: in the dark, on a lit target, and by a radar that lays the guns. */
const NIGHT_CAP = { dark: 0.6, flash: 0.3, lit: 0.75, radar: 0.75, radarDrill: 0.85, searchSet: 0.65 }
const NIGHT_SLOWER = { dark: 2, flash: 3, lit: 1.4, radar: 1.2, radarDrill: 1, searchSet: 1.6 }
/** Each other ship's splashes round the same target take this share off the best solution: whose were whose couldn't be told. */
const SPLASHES_CONFUSE = 0.06

function radarGrade(control: FireControl): 'radar' | 'radarDrill' | 'searchSet' {
  return control.searchSet ? 'searchSet' : control.radarDrill ? 'radarDrill' : 'radar'
}

/** How many other ships' splashes confuse the spotting. */
function confusing(control: FireControl): number {
  return control.radar && control.radarDrill && !control.searchSet ? 0 : control.othersFiring
}

/** The best solution to be had in the conditions. */
export function solutionCap(control: FireControl, yards: number): number {
  const night = control.light.daylight < 0.5
  let cap = night ? Math.max(control.flash ? NIGHT_CAP.flash : NIGHT_CAP.dark, control.lit ? NIGHT_CAP.lit : 0, control.radar ? NIGHT_CAP[radarGrade(control)] : 0) : 0.85
  if (yards < 6000) cap += 0.1
  if (control.directors === 0) cap -= 0.25
  return (cap * (0.5 + 0.5 * control.crew)) / (1 + SPLASHES_CONFUSE * confusing(control))
}

/** Carries a firing ship's solution on her target forward a second. */
export function trackTarget(firer: Pick<ShipBattle, 'solution' | 'turnRate'>, target: Pick<ShipBattle, 'turnRate'>, control: FireControl, yards: number): void {
  if (Math.abs(firer.turnRate) > OWN_TURN || Math.abs(target.turnRate) > STEADY_TURN) {
    firer.solution = Math.max(0.1, firer.solution - SOLUTION_DECAY * (control.radar && control.radarDrill ? PLOTTED_DECAY : 1))
    return
  }
  const night = control.light.daylight < 0.5
  const slower = Math.min(control.flash ? NIGHT_SLOWER.flash : NIGHT_SLOWER.dark, control.lit ? NIGHT_SLOWER.lit : Infinity, control.radar ? NIGHT_SLOWER[radarGrade(control)] : Infinity)
  const seconds = SOLUTION_SECONDS * (1 + yards / 20000) * (night ? slower : 1) * (control.directors > 0 ? 1 : 2.5) * (1 + 0.25 * confusing(control))
  firer.solution = Math.min(solutionCap(control, yards), firer.solution + 1 / seconds)
}

/** The pattern's own spread, as a share of the range: in range, and across the line of fire. */
const DISPERSION_RANGE = 0.006
const DISPERSION_LINE = 0.002
/** How far the centre of the pattern falls from the target, as a share of the range, with a perfect solution and with none. */
const AIM_RANGE = [0.015, 0.075] as const
const AIM_LINE = [0.003, 0.015] as const
/**
 * Shooting in action was far worse than the geometry allows: of the shells that would hit on these figures, this
 * share do by day and by night. Set against the recorded hit rates of the benches (`doc/verification.md`).
 */
const IN_ACTION = { day: 0.3, night: 0.25 }
const YARDS_PER_METRE = 1.0936
/**
 * An optical rangefinder's error grows with the square of the range, so as a share of the range the aim in range is
 * worse in proportion beyond this many yards, up to twice as bad: by then the fall of shot corrects it as well as it
 * can be seen. A radar's ranges are as good far off as near.
 */
const OPTICS_YARDS = 9000
const OPTICS_WORST = 2

/** How much worse than close in the aim in range is at a range, by eye or by radar. */
function opticsError(yards: number, radar: boolean): number {
  return radar ? 1 : Math.max(1, Math.min(OPTICS_WORST, yards / OPTICS_YARDS))
}

/** A normally distributed number from two uniform ones. */
function normal(a: number, b: number): number {
  return Math.sqrt(-2 * Math.log(Math.max(a, 1e-12))) * Math.cos(2 * Math.PI * b)
}

/** The chance that one shell of a salvo hits, for the tests and for telling what to expect; the salvo itself is drawn shell by shell. */
export function hitChance(shipClass: ShipClass, yards: number, angleOfFallDegrees: number, targetAngleDegrees: number, solution: number, night: boolean, radar = false): number {
  const space = dangerSpace(shipClass, angleOfFallDegrees, targetAngleDegrees)
  const within = (half: number, sigma: number): number => erf(half / (sigma * Math.SQRT2))
  const sigmaRange = yards * Math.hypot(DISPERSION_RANGE, AIM_RANGE[0] * opticsError(yards, radar) + (AIM_RANGE[1] - AIM_RANGE[0]) * (1 - solution))
  const sigmaLine = yards * Math.hypot(DISPERSION_LINE, AIM_LINE[0] + (AIM_LINE[1] - AIM_LINE[0]) * (1 - solution))
  return within(space.rangeYards / 2, sigmaRange) * within(space.lineYards / 2, sigmaLine) * (night ? IN_ACTION.night : IN_ACTION.day)
}

function erf(x: number): number {
  const t = 1 / (1 + 0.3275911 * Math.abs(x))
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
  return x >= 0 ? y : -y
}

/**
 * The space a shell must fall in to hit: along the line of fire, the ship's depth as she lies to it and the length
 * of water her height shadows from a shell falling at that angle; across it, her width as she lies.
 */
export function dangerSpace(shipClass: ShipClass, angleOfFallDegrees: number, targetAngleDegrees: number): { rangeYards: number; lineYards: number } {
  const { lengthM, beamM, draughtM } = shipClass.dimensions
  const angle = (targetAngleDegrees * Math.PI) / 180
  const heightM = 0.8 * draughtM + 4
  const depthM = Math.abs(lengthM * Math.cos(angle)) + Math.abs(beamM * Math.sin(angle))
  const widthM = Math.abs(lengthM * Math.sin(angle)) + Math.abs(beamM * Math.cos(angle))
  const shadowM = heightM / Math.tan((Math.max(angleOfFallDegrees, 0.5) * Math.PI) / 180)
  return { rangeYards: (depthM + shadowM) * YARDS_PER_METRE, lineYards: widthM * YARDS_PER_METRE }
}

export interface SalvoResult {
  hits: number
  /** Shells that fell where she lay and did not hit her: bursts and splashes that can be taken for hits. */
  close: number
  results: HitResult[]
}

/** A salvo lands: how many of its shells hit, and what each does. */
export function landSalvo(state: SimState, world: World, salvo: Salvo, firer: ShipState | undefined, target: ShipState, night: boolean): SalvoResult {
  const result: SalvoResult = { hits: 0, close: 0, results: [] }
  const found = modelOf(world.data, target.id)
  const table = world.data.rangeTables[salvo.gun]
  const line = table && tableAt(table, salvo.rangeYards)
  if (!found || !line || !target.battle || target.sunk) return result
  const random = (): number => nextRandom(state.random, state.seed, 'gunnery')
  const from = firer?.battle?.position
  // The angle between the line of fire and the target's keel: 0 end on, 90 beam on.
  const lineOfFire = from ? bearingTo(from, target.battle.position) : salvo.targetHeading + 90
  const targetAngle = turnTo(target.battle.heading, lineOfFire)
  const space = dangerSpace(found.shipClass, line.angleOfFallDegrees, targetAngle)
  // A target that has turned since the salvo was fired is no longer where it was aimed.
  const turned = Math.min(1, Math.abs(turnTo(salvo.targetHeading, target.battle.heading)) / 20)
  const aimRange = salvo.rangeYards * (AIM_RANGE[0] * opticsError(salvo.rangeYards, salvo.radar === true) + (AIM_RANGE[1] - AIM_RANGE[0]) * (1 - salvo.solution) + 0.01 * turned)
  const aimLine = salvo.rangeYards * (AIM_LINE[0] + (AIM_LINE[1] - AIM_LINE[0]) * (1 - salvo.solution) + 0.004 * turned)
  const centreRange = normal(random(), random()) * aimRange
  const centreLine = normal(random(), random()) * aimLine
  const inAction = night ? IN_ACTION.night : IN_ACTION.day
  for (let shell = 0; shell < salvo.shells; shell++) {
    const over = centreRange + normal(random(), random()) * salvo.rangeYards * DISPERSION_RANGE
    const across = centreLine + normal(random(), random()) * salvo.rangeYards * DISPERSION_LINE
    if (Math.abs(over) > space.rangeYards / 2 || Math.abs(across) > space.lineYards / 2) continue
    if (random() > inAction) {
      result.close++
      continue
    }
    if (target.sunk) break
    result.hits++
    // The side towards the firer takes it: the line of fire comes from her starboard side when it bears between 180 and 360 relative.
    const hit = applyShellHit({ state, world }, target, {
      gun: salvo.gun,
      along: (random() + random()) / 2,
      from: turnTo(target.battle?.heading ?? salvo.targetHeading, lineOfFire) > 0 ? 'port' : 'starboard',
      angleOfFallDegrees: line.angleOfFallDegrees,
      sidePenetrationMm: line.sidePenetrationMm,
      deckPenetrationMm: line.deckPenetrationMm,
      obliquityDegrees: Math.abs(90 - Math.abs(targetAngle)),
    })
    if (hit) result.results.push(hit)
  }
  return result
}

/** Where a salvo that missed fell, to draw. */
export function splashPosition(state: SimState, target: ShipBattle, salvo: Salvo): { lat: number; lon: number } {
  const random = (): number => nextRandom(state.random, state.seed, 'splash')
  const spread = (salvo.rangeYards * 0.03 * (1.2 - salvo.solution)) / 2025.37
  return relativePosition(target.position, random() * 360, spread * (0.3 + random()), 0)
}

export { rangeYards }
