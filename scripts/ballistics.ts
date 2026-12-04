/**
 * Generates each gun's range table (`src/data/rangeTables/<gun>.json`) from its file in `src/data/guns/`:
 * `node scripts/ballistics.ts`, or `npm run build:ballistics`.
 *
 * What is published is kept in the gun's own file; this fills in the rest (`src/sim/combat/ballistics.ts`):
 * - the trajectory, with the shell's drag fitted so its greatest range comes out as published;
 * - penetration, by a rule whose two constants are fitted to the published penetration figures of every
 *   armour-piercing shell in the gun files, then scaled gun by gun: by the gun's own published figures where it
 *   has any, and otherwise, for a shell that isn't armour-piercing, by what such shells' published figures show.
 *
 * It prints how far the generated tables stand from the published lines.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { type Fall, type PenetrationRule, type Shell, elevationFor, fire, fitFormFactor, normalVelocities, penetrationMm, penetrationTerms } from '../src/sim/combat/ballistics.ts'
import { readData } from '../src/sim/data/readData.ts'
import type { Gun, RangeTable } from '../src/sim/data/schema.ts'

const OUT = new URL('../src/data/rangeTables/', import.meta.url)

/** The constants used while fewer published figures than this are on file to fit them to. */
const FEWEST_TO_FIT = 6
const DEFAULT_SIDE: PenetrationRule = { coefficient: 0.495, exponent: 1.2 }
const DEFAULT_DECK: PenetrationRule = { coefficient: 0.388, exponent: 1.2 }

const { guns } = readData()

function shellOf(gun: Gun): Shell {
  const first = gun.shells[0] as Gun['shells'][number]
  const shell = { calibreMm: gun.calibreMm, weightKg: first.weightKg, muzzleVelocityMps: first.muzzleVelocityMps }
  return { ...shell, formFactor: fitFormFactor(shell, { yards: gun.maxRange.yards, elevationDegrees: gun.maxRange.elevationDegrees }) }
}

function fallAt(gun: Gun, shell: Shell, rangeYards: number): { elevation: number; fall: Fall } | undefined {
  const elevation = elevationFor(shell, rangeYards, gun.maxRange.elevationDegrees)
  return elevation === undefined ? undefined : { elevation, fall: fire(shell, elevation) }
}

/** Fits a rule to points of (what the power law multiplies, the published thickness over calibre), by least squares on their logarithms. */
function fitRule(points: { mass: number; velocity: number; overCalibre: number }[], fallback: PenetrationRule): PenetrationRule {
  if (points.length < FEWEST_TO_FIT) return fallback
  const xs = points.map(point => Math.log(point.velocity))
  const ys = points.map(point => Math.log(point.overCalibre / point.mass))
  const meanX = xs.reduce((sum, x) => sum + x, 0) / xs.length
  const meanY = ys.reduce((sum, y) => sum + y, 0) / ys.length
  let covariance = 0
  let variance = 0
  for (let index = 0; index < xs.length; index++) {
    covariance += ((xs[index] as number) - meanX) * ((ys[index] as number) - meanY)
    variance += ((xs[index] as number) - meanX) ** 2
  }
  if (variance === 0) return fallback
  const exponent = covariance / variance
  return { coefficient: Math.exp(meanY - exponent * meanX), exponent }
}

const shells = new Map<string, Shell>()
type Point = { gun: string; piercing: boolean; calibreMm: number; weightKg: number; normal: number; mm: number; mass: number; velocity: number; overCalibre: number }
const sidePoints: Point[] = []
const deckPoints: Point[] = []
for (const [id, gun] of Object.entries(guns)) {
  const shell = shellOf(gun)
  shells.set(id, shell)
  for (const line of gun.published) {
    if (line.sidePenetrationMm === undefined && line.deckPenetrationMm === undefined) continue
    const at = fallAt(gun, shell, line.rangeYards)
    if (!at) continue
    const normal = normalVelocities(at.fall)
    const point = (velocity: number, mm: number): Point => ({
      gun: id,
      piercing: (gun.shells[0] as Gun['shells'][number]).kind === 'armourPiercing',
      calibreMm: gun.calibreMm,
      weightKg: shell.weightKg,
      normal: velocity,
      mm,
      ...penetrationTerms(gun.calibreMm, shell.weightKg, velocity),
      overCalibre: mm / gun.calibreMm,
    })
    if (line.sidePenetrationMm !== undefined) sidePoints.push(point(normal.side, line.sidePenetrationMm))
    if (line.deckPenetrationMm !== undefined) deckPoints.push(point(normal.deck, line.deckPenetrationMm))
  }
}
const sideRule = fitRule(sidePoints.filter(point => point.piercing), DEFAULT_SIDE)
const deckRule = fitRule(deckPoints.filter(point => point.piercing), DEFAULT_DECK)

/** The typical share of the rule's figure that published figures come to: the geometric mean of their ratios. */
function scaleOf(points: Point[], rule: PenetrationRule): number | undefined {
  if (points.length === 0) return undefined
  const logs = points.map(point => Math.log(point.mm / penetrationMm(rule, point.calibreMm, point.weightKg, point.normal)))
  return Math.exp(logs.reduce((sum, log) => sum + log, 0) / logs.length)
}

/** How a gun's penetration is scaled from the rule's: by its own published figures, else by its kind of shell. */
function scalesFor(id: string, gun: Gun): { side: number; deck: number } {
  const piercing = (gun.shells[0] as Gun['shells'][number]).kind === 'armourPiercing'
  const other = (points: Point[], rule: PenetrationRule): number => (piercing ? 1 : (scaleOf(points.filter(point => !point.piercing), rule) ?? 1))
  return {
    side: scaleOf(sidePoints.filter(point => point.gun === id), sideRule) ?? other(sidePoints, sideRule),
    deck: scaleOf(deckPoints.filter(point => point.gun === id), deckRule) ?? other(deckPoints, deckRule),
  }
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const round = (value: number, places: number): number => Number(value.toFixed(places))
/** How far generated stands from published, as shares of the published figure, by what was compared. */
const errors: Record<string, number[]> = { timeOfFlight: [], angleOfFall: [], strikingVelocity: [], sidePenetration: [], deckPenetration: [] }

for (const [id, gun] of Object.entries(guns)) {
  const shell = shells.get(id) as Shell
  const scales = scalesFor(id, gun)
  const step = gun.maxRange.yards >= 10000 ? 1000 : gun.maxRange.yards >= 3000 ? 500 : 250
  const lineAt = (rangeYards: number): RangeTable['lines'][number] | undefined => {
    const at = fallAt(gun, shell, rangeYards)
    if (!at) return undefined
    const normal = normalVelocities(at.fall)
    return {
      rangeYards,
      elevationDegrees: round(at.elevation, 2),
      timeOfFlightSeconds: round(at.fall.timeOfFlightSeconds, 2),
      angleOfFallDegrees: round(at.fall.angleOfFallDegrees, 2),
      strikingVelocityMps: round(at.fall.strikingVelocityMps, 1),
      sidePenetrationMm: round(scales.side * penetrationMm(sideRule, gun.calibreMm, shell.weightKg, normal.side), 0),
      deckPenetrationMm: round(scales.deck * penetrationMm(deckRule, gun.calibreMm, shell.weightKg, normal.deck), 0),
    }
  }
  const lines: RangeTable['lines'] = []
  for (let range = step; range <= gun.maxRange.yards; range += step) {
    const line = lineAt(range)
    if (line) lines.push(line)
  }
  const table: RangeTable = { formFactor: round(shell.formFactor, 4), lines }
  writeFileSync(new URL(`${id}.json`, OUT), `${JSON.stringify(table, null, 2)}\n`)

  for (const published of gun.published) {
    const line = lineAt(published.rangeYards)
    if (!line) continue
    const compare = (key: string, was: number | undefined, is: number): void => {
      if (was !== undefined) (errors[key] as number[]).push(Math.abs(is - was) / was)
    }
    compare('timeOfFlight', published.timeOfFlightSeconds, line.timeOfFlightSeconds)
    compare('angleOfFall', published.angleOfFallDegrees, line.angleOfFallDegrees)
    compare('strikingVelocity', published.strikingVelocityMps, line.strikingVelocityMps)
    compare('sidePenetration', published.sidePenetrationMm, line.sidePenetrationMm)
    compare('deckPenetration', published.deckPenetrationMm, line.deckPenetrationMm)
  }
}

console.log(`${readdirSync(OUT).length} range tables written.`)
console.log(`Side penetration rule: ${sideRule.coefficient.toFixed(3)} × v^${sideRule.exponent.toFixed(2)} from ${sidePoints.filter(point => point.piercing).length} published figures for armour-piercing shells; deck: ${deckRule.coefficient.toFixed(3)} × v^${deckRule.exponent.toFixed(2)} from ${deckPoints.filter(point => point.piercing).length}.`)
for (const [key, shares] of Object.entries(errors)) {
  if (shares.length === 0) continue
  const sorted = shares.toSorted((a, b) => a - b)
  const percent = (share: number): string => `${(share * 100).toFixed(1)}%`
  console.log(`${key}: ${shares.length} published figures; off by ${percent(sorted[Math.floor(sorted.length / 2)] as number)} at the median, ${percent(sorted[Math.floor(sorted.length * 0.9)] as number)} at the ninth decile, ${percent(sorted.at(-1) as number)} at worst.`)
}
