import type { AttackView, CrashFate, MeetingView, SectionView } from '../../sim/air/strikeView.ts'
import type { FlightView, RaidView, TaskForceView } from '../../sim/view.ts'
import { type Position, bearingDegrees, destination, distanceNmi } from '../../sim/world/geometry.ts'
import type { ChartName } from './battle.ts'
import { formatFeet } from '../format.ts'
import { type ChartView, project } from './projection.ts'

/**
 * Strikes drawn as they go (`doc/interface.md`, "Strikes drawn"): the aircraft taking off and forming up over their
 * carrier or field, the strike out along its track, the fighters meeting it, each section's run through the flak to
 * its release, the bombs and torpedoes striking (on ships at sea, on ships in harbour, or on an airfield, its aircraft
 * left burning on the ground), and the way home. Everything here is what the view gives the side: its
 * own strikes, and an enemy's as its radar, fighters and ships saw it. The times and places of the runs are the
 * simulation's (`src/sim/air/strike.ts`); how each run is drawn about them (where a section starts its dive, how long
 * a fight swirls) is for the eye only, and nothing in the war reads it.
 *
 * `strikeFigures` works out what to draw, in positions on the Earth; `drawStrikeFigures` draws it.
 */

/** How long the fight where the fighters met a strike stays drawn after it, in seconds. */
export const FIGHT_SECONDS = 180
/** Closer in than this, in pixels to a nautical mile, a strike's runs, flak and fights are drawn; further out, it is a formation. */
export const DETAIL_PER_NMI = 2
/** How long a bomb's or a torpedo's burst and its smoke stay drawn. */
const BURST_SECONDS = 45
const SMOKE_SECONDS = 150
/** Aircraft wrecked on the ground burn this long. */
export const BURNING_SECONDS = 600
/** What became of an aircraft flown into a ship stays marked this long: enough to see a whole raid's at once. */
export const FATE_SECONDS = 300
/** An aircraft shot down falls for this long. */
const FALL_SECONDS = 25

/** How each kind of run is drawn: where it begins, how far out the aircraft are when they let go, how long it takes. */
const RUNS = {
  // Down and into her from a mile and a half out: none pull away.
  crash: { startNmi: 1.5, releaseNmi: 0, seconds: 40 },
  // From the point where they tip over, about a mile and a half out, straight down onto her: at sea, for as long as the model has them in it.
  dive: { startNmi: 1.5, releaseNmi: 0.15, seconds: 45 },
  // In at wave height from two miles, dropping at under half a mile; their torpedoes are the war's own (`battle.ts`).
  torpedo: { startNmi: 2.2, releaseNmi: 0.4, seconds: 60 },
  // One pass in formation over her from four miles.
  level: { startNmi: 4, releaseNmi: 0, seconds: 100 },
  // Fighters strafing a field: down low from two and a half miles, firing across it.
  strafe: { startNmi: 2.5, releaseNmi: 0, seconds: 40 },
} as const

/** What a raid's sections go in against: ships at sea, ships in harbour, or a field or a canal's locks ashore. */
type Ground = 'harbour' | 'land' | 'sea'

/** How far round a base's position a raid's sections are spread: over its harbour, or across its field. */
const SPREAD_NMI: Record<Ground, number> = { harbour: 0.3, land: 0.4, sea: 0 }

export type StrikeFigure =
  /** A formation, drawn as a few aircraft in a vee with its count beside it; `far`, only with the chart too far out to see its runs. */
  | { kind: 'group'; position: Position; heading: number; count: number; own: boolean; label?: string; far?: boolean; /** Which of a raid's heights it is, the highest first: each is set off below the last, so all of them read. */ row?: number }
  /** Aircraft circling a place: taking off and forming up, escorts over a target, a dogfight. */
  | { kind: 'orbit'; centre: Position; radiusNmi: number; count: number; angle: number; own: boolean; /** A patrol over its force: drawn only close in, with its height by it, one kept low as a smaller ring inside. */ patrol?: { label: string } }
  | { kind: 'plane'; position: Position; heading: number; own: boolean }
  /** What became of an aircraft flown into a ship: its way in, and the mark and words where it ended. */
  | { kind: 'fate'; fate: CrashFate; from: Position; position: Position; own: boolean }
  | { kind: 'falling'; position: Position; heading: number; age: number; own: boolean }
  | { kind: 'track'; points: Position[]; own: boolean; dashed: boolean }
  | { kind: 'flak'; position: Position; age: number; heavy: boolean }
  | { kind: 'splash'; position: Position; age: number }
  | { kind: 'hit'; position: Position; age: number }
  /** An aircraft wrecked on the ground, burning. */
  | { kind: 'burning'; position: Position; age: number }
  | { kind: 'tracer'; from: Position; to: Position; own: boolean }

export interface StrikeInput {
  /** The war's time to draw for: the view's, carried on by the clock between views. */
  now: number
  /** The flights, raids and task forces where they are drawn: carried on between views by the chart (`glide.ts`). */
  flights: readonly FlightView[]
  raids: readonly RaidView[]
  taskForces: readonly TaskForceView[]
  /** Where the side's own ships lying in a harbour under a raid are drawn, by ship (`berths.ts`), so its runs on them go in on them. */
  berths?: ReadonlyMap<string, Position>
}

/** A number from 0 to 1 that is always the same for the same seed: for where the eye's details fall, never for the war. */
export function scatter(seed: number): number {
  const value = Math.sin(seed * 12.9898 + 78.233) * 43758.5453
  return value - Math.floor(value)
}

/** Whether a flight of the side's own is a strike, drawn here rather than as a lone aircraft. */
export function isStrike(flight: FlightView): boolean {
  return flight.mission === 'strike' || flight.mission === 'baseAttack'
}

/** The fighters' fight where they met a strike, while it is drawn. */
function fight(figures: StrikeFigure[], met: MeetingView, now: number, ownStrike: boolean, seed: number): void {
  const since = now - met.time
  if (since < -60 || since > FIGHT_SECONDS) return
  // The patrol's way out to the strike, from over the force it covers.
  figures.push({ kind: 'track', points: [met.from, met.position], own: !ownStrike, dashed: true })
  if (since < 0) return
  const turning = (since / 20) * Math.PI
  figures.push({ kind: 'orbit', centre: met.position, radiusNmi: 0.8, count: Math.min(met.engaged, 12), angle: turning, own: !ownStrike })
  figures.push({ kind: 'orbit', centre: met.position, radiusNmi: 1.2, count: Math.min(6, Math.max(2, Math.round(met.engaged / 2))), angle: -turning * 0.8, own: ownStrike })
  // Bursts of fire between them, a few at a time.
  for (let each = 0; each < 3; each++) {
    const flick = Math.floor(since / 2) * 7 + each
    const from = destination(met.position, scatter(seed + flick) * 360, 0.3 + scatter(seed + flick + 1) * 1.1)
    figures.push({ kind: 'tracer', from, to: destination(from, scatter(seed + flick + 2) * 360, 0.35), own: scatter(seed + flick + 3) < 0.5 })
  }
  // Those lost go down one after another through the fight: the strike's own, and what it saw of the other side's.
  const falls: { own: boolean }[] = []
  for (let each = 0; each < Math.min(met.lost, 10); each++) falls.push({ own: true })
  for (let each = 0; each < Math.min(met.downed ?? 0, 10); each++) falls.push({ own: false })
  falls.forEach((fall, index) => {
    const at = ((index + 0.5) / falls.length) * (FIGHT_SECONDS - FALL_SECONDS)
    const age = (since - at) / FALL_SECONDS
    if (age < 0 || age > 1) return
    // The viewing side's own losses are drawn in its colour: a strike's own aircraft, or a raid's view of the patrol's.
    figures.push({ kind: 'falling', position: destination(met.position, scatter(seed + index * 3) * 360, scatter(seed + index * 3 + 1) * 1.2), heading: scatter(seed + index * 3 + 2) * 360, age, own: fall.own })
  })
}

/**
 * One section's run as it is drawn at a moment: the aircraft going in and away, the flak about them, what they drop and
 * what it does. The model works out the run at the section's moment (`src/sim/air/strike.ts`), and the view has what
 * came of it only from then: until then the flak is drawn light, and none are seen to fall; from then it is drawn as
 * thick as the fire the model weighed, those it brought down fall as the section pulls away, and the hits show.
 */
function run(figures: StrikeFigure[], section: SectionView, centre: Position, now: number, ownStrike: boolean, seed: number, ground: Ground, berths: ReadonlyMap<string, Position> | undefined): void {
  const shape = RUNS[section.kind]
  // Over a base each section goes for its own part of the harbour or the field: at a ship of the side's own lying
  // there, where she is drawn at her berth.
  const spread = SPREAD_NMI[ground]
  const aim = section.position ?? section.aim ?? centre
  const berth = section.shipId === undefined ? undefined : berths?.get(section.shipId)
  const target = berth ?? (spread > 0 ? destination(aim, scatter(seed + 5) * 360, spread * Math.sqrt(scatter(seed + 6))) : aim)
  // At a ship under way, from when it settled on her: her turning turns its line with her.
  const begins = section.began ?? section.at - shape.seconds
  if (section.fate && now >= section.at && now <= section.at + FATE_SECONDS) figures.push(fateFigure(section, section.fate, target, ownStrike, seed))
  const lets = section.at
  if (now < begins || now > section.at + (ground === 'land' ? BURNING_SECONDS : SMOKE_SECONDS)) return
  const known = section.position !== undefined && now >= section.at
  const start = destination(target, section.from, shape.startNmi)
  const release = section.dropped ?? (shape.releaseNmi > 0 ? destination(target, section.from, shape.releaseNmi) : target)
  const inbound = (section.from + 180) % 360
  const downed = known ? (section.downed ?? 0) : 0
  /** Where the section is at a moment of its run: in from where it begins to where it lets go, then away past her. */
  const where = (time: number): Position => (time < lets ? interpolateNmi(start, release, (time - begins) / (lets - begins)) : destination(release, inbound, Math.min(1, (time - lets) / 40) * 1.2))
  const left = section.count - downed
  if (now < section.at + (section.kind === 'crash' ? 0 : 30)) {
    const at = where(now)
    for (let plane = 0; plane < Math.max(0, left); plane++) figures.push({ kind: 'plane', position: destination(at, inbound + 90, (plane - (left - 1) / 2) * 0.12), heading: inbound, own: ownStrike })
    const bursts = known ? Math.max(1, Math.min(24, Math.round((section.fire ?? 0) / 5))) : 4
    for (let burst = 0; burst < bursts; burst++) {
      const flick = Math.floor(now / 2) * 31 + burst
      // The war's times are before 1970, below nought: the fraction is taken so it is never negative.
      const phase = now / 2 + scatter(seed + flick)
      const age = phase - Math.floor(phase)
      figures.push({ kind: 'flak', position: destination(at, scatter(seed + flick + 1) * 360, scatter(seed + flick + 2) * 0.6), age, heavy: section.kind === 'level' || scatter(seed + flick + 3) < 0.5 })
    }
    // Strafing fighters fire ahead of them across the field as they come.
    if (section.kind === 'strafe' && now >= begins + shape.seconds / 3 && now < section.at) {
      for (let plane = 0; plane < left; plane++) {
        const from = destination(at, inbound + 90, (plane - (left - 1) / 2) * 0.12)
        figures.push({ kind: 'tracer', from, to: destination(from, inbound, 0.3 + scatter(seed + Math.floor(now) + plane) * 0.2), own: ownStrike })
      }
    }
  }
  // Those the flak brought down, one after another as the section pulls away.
  for (let each = 0; each < Math.min(downed, 3); each++) {
    const at = section.at + each * 4
    const age = (now - at) / FALL_SECONDS
    if (age < 0 || age > 1) continue
    figures.push({ kind: 'falling', position: destination(where(at), inbound + 90, (each - 1) * 0.15), heading: inbound, age, own: ownStrike })
  }
  // What they drop strikes at the section's moment, once the view has it: hits, and the rest wide.
  if (!known) return
  if (ground === 'land' && section.wrecked !== undefined) {
    // On a field every bomb bursts ashore, and the aircraft they or the strafing wrecked burn where they stood.
    if (section.kind !== 'strafe' && now - section.at <= SMOKE_SECONDS) for (let each = 0; each < Math.min(Math.max(0, section.count - downed), 6); each++) figures.push({ kind: 'hit', position: destination(target, scatter(seed + 50 + each) * 360, 0.05 + scatter(seed + 60 + each) * 0.25), age: (now - section.at) / SMOKE_SECONDS })
    for (let each = 0; each < Math.min(section.wrecked, 8); each++) figures.push({ kind: 'burning', position: destination(target, scatter(seed + 90 + each) * 360, 0.05 + scatter(seed + 100 + each) * 0.3), age: (now - section.at) / BURNING_SECONDS })
    return
  }
  if (now > section.at + SMOKE_SECONDS) return
  const age = (now - section.at) / SMOKE_SECONDS
  const hits = section.hits ?? 0
  // Torpedoes that miss run on; bombs that do burst about her.
  const wide = section.kind === 'torpedo' ? 0 : Math.max(0, Math.min(6, section.count - downed - hits))
  const struck = section.struck ?? target
  for (let each = 0; each < Math.min(hits, 6); each++) figures.push({ kind: 'hit', position: destination(struck, scatter(seed + 50 + each) * 360, 0.03), age })
  if (now - section.at <= BURST_SECONDS) {
    for (let each = 0; each < wide; each++) figures.push({ kind: 'splash', position: destination(target, scatter(seed + 70 + each) * 360, 0.08 + scatter(seed + 80 + each) * 0.25), age: (now - section.at) / BURST_SECONDS })
  }
}

const YARDS_A_NMI = 2025.4

/** Where one ended: on her, by her side, or short of her where her guns stopped it. */
function fateFigure(section: SectionView, fate: CrashFate, target: Position, own: boolean, seed: number): StrikeFigure {
  // How far off it was stopped where that is known; one that fell clear is drawn a little beyond her side.
  const off = fate === 'struck' ? 0 : fate === 'close' ? 0.04 : fate === 'clear' ? 0.12 : section.stoppedYards !== undefined ? section.stoppedYards / YARDS_A_NMI : 0.3 + scatter(seed + 40) * 0.2
  return { kind: 'fate', fate, from: destination(target, section.from, RUNS.crash.startNmi), position: destination(target, section.from, Math.min(off, RUNS.crash.startNmi)), own }
}

/** A point part of the way along a short line. */
function interpolateNmi(from: Position, to: Position, share: number): Position {
  const nmi = distanceNmi(from, to)
  return nmi < 1e-6 ? from : destination(from, bearingDegrees(from, to), nmi * Math.max(0, Math.min(1, share)))
}

/** What an attack went in against, for how its runs are drawn. */
function groundOf(attack: AttackView): Ground {
  if (!attack.base) return 'sea'
  return attack.base.what === 'airfield' ? 'land' : 'harbour'
}

/** A strike's attack, while it is drawn: its escort over the force or the base, and each section's run. */
function attackFigures(figures: StrikeFigure[], attack: AttackView, centre: Position, now: number, ownStrike: boolean, escorts: number, seed: number, berths?: ReadonlyMap<string, Position>): void {
  const ground = groundOf(attack)
  const last = Math.max(attack.began, ...attack.sections.map(section => section.at))
  if (now < attack.began - 60 || now > last + (ground === 'land' ? BURNING_SECONDS : SMOKE_SECONDS)) return
  if (escorts > 0 && (attack.ended === undefined || now < attack.ended)) figures.push({ kind: 'orbit', centre, radiusNmi: 2, count: Math.min(escorts, 8), angle: ((now - attack.began) / 40) * Math.PI, own: ownStrike })
  attack.sections.forEach(section => run(figures, section, centre, now, ownStrike, seed + section.id * 97, ground, berths))
}

/** The side's patrols: those over one place at one height together, those kept low inside the rest, and those drawn down off their station at the height they are at. */
function patrolFigures({ now, flights }: StrikeInput): StrikeFigure[] {
  interface Ring { centre: Position; count: number; altitudeFt: number; low: boolean; down: boolean }
  const rings = new Map<string, Ring>()
  const add = (flight: FlightView, count: number, altitudeFt: number, low: boolean, down: boolean): void => {
    if (count <= 0) return
    const key = `${flight.position.lat.toFixed(2)},${flight.position.lon.toFixed(2)}:${altitudeFt}:${low}:${down}`
    const ring = rings.get(key) ?? { centre: flight.position, count: 0, altitudeFt, low, down }
    ring.count += count
    rings.set(key, ring)
  }
  for (const flight of flights) {
    if (flight.mission !== 'cap' || flight.phase !== 'onStation' || flight.altitudeFt === undefined) continue
    const drawn = flight.drawn ?? []
    add(flight, flight.aircraft - drawn.reduce((sum, each) => sum + each.count, 0), flight.altitudeFt, flight.low === true, false)
    for (const each of drawn) add(flight, each.count, each.altitudeFt, false, true)
  }
  return [...rings.values()].map(({ centre, count, altitudeFt, low, down }): StrikeFigure => ({
    kind: 'orbit',
    centre,
    radiusNmi: down ? 2.6 : low ? 1.4 : 3.6,
    count: Math.min(count, 12),
    angle: ((now / (down ? 40 : 90)) % 2) * Math.PI * (low ? -1 : 1),
    own: true,
    patrol: { label: `${count} ${down ? 'drawn down to' : low ? 'low at' : 'at'} ${formatFeet(altitudeFt)}` },
  }))
}

/** Everything of the side's strikes and the raids on it to draw at a moment. */
export function strikeFigures(input: StrikeInput): StrikeFigure[] {
  const figures: StrikeFigure[] = patrolFigures(input)
  for (const flight of input.flights) {
    if (!isStrike(flight)) continue
    const seed = flight.id * 1009
    const label = `${flight.aircraft}`
    if (flight.phase === 'launching' && (flight.launched ?? 0) > 0) {
      figures.push({ kind: 'orbit', centre: flight.position, radiusNmi: 1, count: Math.min(flight.launched ?? 0, 16), angle: (input.now / 30) * Math.PI, own: true })
      continue
    }
    if (flight.phase === 'formingUp') {
      figures.push({ kind: 'orbit', centre: flight.position, radiusNmi: 1.6, count: Math.min(flight.aircraft, 16), angle: (input.now / 40) * Math.PI, own: true })
      continue
    }
    if (!flight.aloft || flight.phase === 'circling') continue
    const escorts = flight.parts.filter(part => part.role === 'fighter').reduce((sum, part) => sum + part.count, 0)
    if (flight.met) fight(figures, flight.met, input.now, true, seed)
    if (flight.phase === 'attacking' && flight.attack) {
      attackFigures(figures, flight.attack, flight.position, input.now, true, escorts, seed)
      figures.push({ kind: 'group', position: flight.position, heading: flight.heading, count: flight.aircraft, own: true, label, far: true })
      continue
    }
    const at = flight.position
    // Its track: out from over its home, and back from the target once it has attacked.
    const turned = flight.attack?.sections.find(section => section.position)?.position
    if (flight.phase === 'returning' && turned) figures.push({ kind: 'track', points: [turned, at], own: true, dashed: true })
    else if (flight.departed && flight.phase !== 'returning') figures.push({ kind: 'track', points: [flight.departed.position, ...(flight.met ? [flight.met.position] : []), at], own: true, dashed: true })
    if (flight.attack) attackFigures(figures, flight.attack, turned ?? flight.position, input.now, true, 0, seed)
    figures.push({ kind: 'group', position: at, heading: flight.heading, count: flight.aircraft, own: true, label })
  }
  for (const raid of input.raids) {
    const seed = raid.id * 1013
    if (raid.met) fight(figures, raid.met, input.now, false, seed)
    const force = raid.attack?.taskForceId === undefined ? undefined : input.taskForces.find(taskForce => taskForce.id === raid.attack?.taskForceId)
    const centre = force?.position ?? raid.attack?.base?.position ?? raid.position
    if (raid.attack) attackFigures(figures, raid.attack, centre, input.now, false, 0, seed, input.berths)
    const over = raid.attack !== undefined && raid.attack.ended === undefined
    const position = over ? centre : raid.position
    // Each height of it that has been seen is a mark of its own; one only its radar holds is one, with no height to give.
    if (raid.levels.length === 0) figures.push({ kind: 'group', position, heading: raid.heading, count: raid.aircraft, own: false, label: `About ${raid.aircraft}`, ...(over && { far: true }) })
    raid.levels.forEach((level, row) => figures.push({ kind: 'group', position, heading: raid.heading, count: level.aircraft, own: false, label: `About ${level.aircraft} at ${formatFeet(level.altitudeFt)}`, row, ...(over && { far: true }) }))
  }
  return figures
}

/** Whether anything of a strike is moving on the chart, so it should be drawn between views as well as at them. */
export function strikesMoving(flights: readonly FlightView[], raids: readonly RaidView[]): boolean {
  return flights.some(flight => isStrike(flight) && flight.aloft) || raids.length > 0
}

const COLOURS = {
  own: '#ffffff',
  enemy: '#ff8f7a',
  halo: 'rgba(12, 36, 54, 0.85)',
  flakHeavy: 'rgba(38, 38, 42, ',
  flakLight: 'rgba(255, 214, 120, ',
  fates: { clear: '#a3acb3', close: '#e3b64a', down: '#a3acb3', struck: '#ff8f7a' } satisfies Record<CrashFate, string>,
  splash: 'rgba(235, 248, 255, ',
  hit: 'rgba(255, 170, 60, ',
  smoke: 'rgba(60, 56, 54, ',
}

/** An aircraft seen from above, nose up the screen, about ten pixels long: the chart's own. */
const AIRCRAFT = 'M0 -6 L1.2 -1.5 L6 0.5 L6 2 L1.2 1.2 L0.8 4.5 L2.5 5.6 L2.5 6.4 L0 5.8 L-2.5 6.4 L-2.5 5.6 L-0.8 4.5 L-1.2 1.2 L-6 2 L-6 0.5 L-1.2 -1.5 Z'
/** Made when first drawn, so what is worked out here can be read without a canvas. */
let aircraftPath: Path2D | undefined

/** The angle on the screen of a bearing at a place. */
function screenAngle(view: ChartView, position: Position, bearing: number): number {
  const at = project(view, position)
  const ahead = project(view, destination(position, bearing, (60 * 20) / view.camera.scale))
  return at && ahead ? Math.atan2(ahead.x - at.x, at.y - ahead.y) : 0
}

function plane(context: CanvasRenderingContext2D, x: number, y: number, angle: number, colour: string, size: number): void {
  context.save()
  context.translate(x, y)
  context.rotate(angle)
  context.scale(size, size)
  context.fillStyle = colour
  context.strokeStyle = COLOURS.halo
  context.lineWidth = 1.5 / size
  aircraftPath ??= new Path2D(AIRCRAFT)
  context.stroke(aircraftPath)
  context.fill(aircraftPath)
  context.restore()
}

/** The words beside each mark, for the side attacked and for the side that flew them, which has only what its crews believe. */
const FATE_WORDS: Record<CrashFate, { ours: string; theirs: string }> = {
  clear: { ours: 'missed', theirs: 'missed' },
  close: { ours: 'fell close aboard', theirs: 'fell close aboard' },
  down: { ours: 'shot down', theirs: 'shot down' },
  struck: { ours: 'claimed to have struck', theirs: 'struck her' },
}

/** Words this near each other would be written over each other, in pixels: along the line, and from line to line. */
const WORDS_APART = { x: 130, y: 14 }

/** The first line at a height or below it that is clear of the words already written. */
export function clearLine(written: readonly { x: number; y: number }[], x: number, y: number): number {
  for (const each of [...written].sort((one, other) => one.y - other.y)) if (Math.abs(each.x - x) < WORDS_APART.x && Math.abs(each.y - y) < WORDS_APART.y) y = each.y + WORDS_APART.y
  return y
}

/** A mark for one aircraft flown into a ship: a ring where it fell close aboard, a cross where it was lost clear of her, both where it struck her. Its words go below those already written there. */
function drawFate(context: CanvasRenderingContext2D, view: ChartView, figure: Extract<StrikeFigure, { kind: 'fate' }>, written: { x: number; y: number }[]): void {
  const at = project(view, figure.position)
  const from = project(view, figure.from)
  if (!at) return
  if (from) {
    context.beginPath()
    context.moveTo(from.x, from.y)
    context.lineTo(at.x, at.y)
    context.setLineDash([5, 4])
    context.lineWidth = 1.4
    context.strokeStyle = figure.own ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 143, 122, 0.8)'
    context.stroke()
    context.setLineDash([])
  }
  const { fate } = figure
  context.beginPath()
  if (fate === 'close' || fate === 'struck') context.arc(at.x, at.y, 8, 0, Math.PI * 2)
  if (fate !== 'close') {
    context.moveTo(at.x - 6, at.y - 6)
    context.lineTo(at.x + 6, at.y + 6)
    context.moveTo(at.x + 6, at.y - 6)
    context.lineTo(at.x - 6, at.y + 6)
  }
  context.lineWidth = 4.5
  context.strokeStyle = COLOURS.halo
  context.stroke()
  context.lineWidth = 2.2
  context.strokeStyle = COLOURS.fates[fate]
  context.stroke()
  // Away from her, on the side it came in from.
  const right = from !== undefined && from.x > at.x
  context.font = '12px system-ui, sans-serif'
  context.textAlign = right ? 'left' : 'right'
  context.lineWidth = 3
  context.lineJoin = 'round'
  context.strokeStyle = COLOURS.halo
  context.fillStyle = '#e9ecee'
  const words = FATE_WORDS[fate][figure.own ? 'ours' : 'theirs']
  const x = at.x + (right ? 12 : -12)
  const y = clearLine(written, x, at.y + 18)
  written.push({ x, y })
  context.strokeText(words, x, y)
  context.fillText(words, x, y)
  context.textAlign = 'left'
}

/** Draws the figures, and names its formations among the chart's other names. */
export function drawStrikeFigures(context: CanvasRenderingContext2D, view: ChartView, figures: readonly StrikeFigure[], names: ChartName[]): void {
  const perNmi = view.camera.scale / 60
  const colour = (own: boolean): string => (own ? COLOURS.own : COLOURS.enemy)
  // Further out, a strike is its formation and its track, and a hit a flash; the runs would be a smudge.
  const detail = perNmi >= DETAIL_PER_NMI
  // Tracks first, under everything else.
  for (const figure of figures) {
    if (figure.kind !== 'track') continue
    const points = figure.points.flatMap(point => project(view, point) ?? [])
    if (points.length < 2) continue
    context.beginPath()
    points.forEach((point, index) => (index === 0 ? context.moveTo(point.x, point.y) : context.lineTo(point.x, point.y)))
    context.setLineDash(figure.dashed ? [5, 5] : [])
    context.lineWidth = 1.2
    context.strokeStyle = figure.own ? 'rgba(255, 255, 255, 0.55)' : 'rgba(255, 143, 122, 0.6)'
    context.stroke()
    context.setLineDash([])
  }
  const written: { x: number; y: number }[] = []
  for (const figure of figures) {
    switch (figure.kind) {
      case 'track':
        break
      case 'fate':
        if (detail) drawFate(context, view, figure, written)
        break
      case 'burning': {
        const at = project(view, figure.position)
        if (!at) break
        const grow = Math.max(1, Math.min(3, perNmi / 40))
        if (!detail) {
          // Further out, a field's fires are a glow among its smoke.
          context.beginPath()
          context.arc(at.x, at.y, 2.5, 0, Math.PI * 2)
          context.fillStyle = `${COLOURS.hit}${0.7 * (1 - figure.age)})`
          context.fill()
          break
        }
        // Flame at the foot of a column of smoke leaning away downwind, both dying down.
        const flicker = 0.75 + 0.25 * Math.sin(figure.age * 400)
        context.beginPath()
        context.arc(at.x + 5 * grow, at.y - 7 * grow, (3 + 4 * figure.age) * grow, 0, Math.PI * 2)
        context.fillStyle = `${COLOURS.smoke}${0.5 * (1 - figure.age)})`
        context.fill()
        context.beginPath()
        context.arc(at.x, at.y, 2.2 * grow * flicker, 0, Math.PI * 2)
        context.fillStyle = `${COLOURS.hit}${(1 - figure.age) * 0.95})`
        context.fill()
        break
      }
      case 'flak':
      case 'splash':
      case 'hit': {
        const at = project(view, figure.position)
        if (!at || (!detail && figure.kind !== 'hit')) break
        const grow = Math.max(1, Math.min(3, perNmi / 40))
        if (figure.kind === 'flak') {
          context.beginPath()
          context.arc(at.x, at.y, (figure.heavy ? 2.5 : 1.4) * grow * (0.6 + figure.age), 0, Math.PI * 2)
          context.fillStyle = `${figure.heavy ? COLOURS.flakHeavy : COLOURS.flakLight}${(1 - figure.age) * 0.85})`
          context.fill()
        } else if (figure.kind === 'splash') {
          context.beginPath()
          context.arc(at.x, at.y, (2 + 6 * figure.age) * grow, 0, Math.PI * 2)
          context.lineWidth = 1.5
          context.strokeStyle = `${COLOURS.splash}${1 - figure.age})`
          context.stroke()
        } else {
          // A flash, then smoke drifting off it.
          const flash = Math.max(0, 1 - figure.age * (SMOKE_SECONDS / BURST_SECONDS))
          if (flash > 0) {
            context.beginPath()
            context.arc(at.x, at.y, (4 + 6 * (1 - flash)) * grow, 0, Math.PI * 2)
            context.fillStyle = `${COLOURS.hit}${flash})`
            context.fill()
          }
          context.beginPath()
          context.arc(at.x + 6 * figure.age * grow, at.y - 4 * figure.age * grow, (3 + 7 * figure.age) * grow, 0, Math.PI * 2)
          context.fillStyle = `${COLOURS.smoke}${0.6 * (1 - figure.age)})`
          context.fill()
        }
        break
      }
      case 'tracer': {
        const from = project(view, figure.from)
        const to = project(view, figure.to)
        if (!from || !to || !detail) break
        context.beginPath()
        context.moveTo(from.x, from.y)
        context.lineTo(to.x, to.y)
        context.lineWidth = 1
        context.strokeStyle = figure.own ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255, 190, 150, 0.8)'
        context.stroke()
        break
      }
      case 'plane': {
        const at = project(view, figure.position)
        if (at && detail) plane(context, at.x, at.y, screenAngle(view, figure.position, figure.heading), colour(figure.own), 0.7)
        break
      }
      case 'falling': {
        const at = project(view, figure.position)
        if (!at || !detail) break
        // Down in a curl of smoke, smaller as it falls, and a splash where it goes in.
        const angle = screenAngle(view, figure.position, figure.heading) + figure.age * 2.5
        context.beginPath()
        context.moveTo(at.x, at.y)
        context.quadraticCurveTo(at.x - 8, at.y - 6, at.x - 14 * (1 - figure.age * 0.5), at.y - 14)
        context.lineWidth = 2
        context.strokeStyle = `${COLOURS.smoke}${0.7 * (1 - figure.age)})`
        context.stroke()
        if (figure.age < 0.9) plane(context, at.x, at.y, angle, colour(figure.own), 0.7 * (1 - figure.age * 0.6))
        else {
          context.beginPath()
          context.arc(at.x, at.y, 5 * (figure.age - 0.9) * 10, 0, Math.PI * 2)
          context.strokeStyle = `${COLOURS.splash}0.8)`
          context.stroke()
        }
        break
      }
      case 'orbit': {
        const at = project(view, figure.centre)
        // A patrol sits over its own force, so further out it is left to her mark.
        if (!at || figure.count <= 0 || (figure.patrol && !detail)) break
        if (!detail) {
          // Too far out to see them circle: one aircraft where they are.
          plane(context, at.x, at.y, figure.angle, colour(figure.own), 0.8)
          break
        }
        // Never so tight the aircraft sit on one another, whatever the zoom.
        const radius = Math.max(figure.patrol ? 10 * figure.radiusNmi : 10, figure.radiusNmi * perNmi)
        if (figure.patrol) names.push({ text: figure.patrol.label, x: at.x + 6, y: at.y - radius - 6, font: '11px system-ui, sans-serif', rank: 3 })
        for (let each = 0; each < figure.count; each++) {
          const angle = figure.angle + (each / figure.count) * Math.PI * 2
          plane(context, at.x + Math.cos(angle) * radius, at.y + Math.sin(angle) * radius, angle + Math.PI, colour(figure.own), 0.6)
        }
        break
      }
      case 'group': {
        const middle = project(view, figure.position)
        if (!middle || (figure.far === true && detail)) break
        const at = { x: middle.x + (figure.row ?? 0) * 14, y: middle.y + (figure.row ?? 0) * 26 }
        const angle = screenAngle(view, figure.position, figure.heading)
        // A vee of up to seven, the leader at its point: its size on the screen, at any zoom.
        const shown = Math.max(1, Math.min(7, Math.ceil(figure.count / 4)))
        for (let each = shown - 1; each >= 0; each--) {
          const rank = Math.ceil(each / 2)
          const side = each === 0 ? 0 : each % 2 === 1 ? -1 : 1
          const back = rank * 7
          const across = side * rank * 7
          const x = at.x - Math.sin(angle) * back + Math.cos(angle) * across
          const y = at.y + Math.cos(angle) * back + Math.sin(angle) * across
          plane(context, x, y, angle, colour(figure.own), each === 0 ? 1 : 0.7)
        }
        if (figure.label) names.push({ text: figure.label, x: at.x + 11, y: at.y + 4, font: '11px system-ui, sans-serif', rank: 3, ...(figure.own ? {} : { colour: COLOURS.enemy }) })
        break
      }
    }
  }
}
