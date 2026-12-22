import type { SimTime } from '../core/clock.ts'
import { basePressure, baseCloud, clamp, fogClimate, landShare, monsoon, northernSummer, smooth, stratusDeck, troughLat } from './climate.ts'
import { chartLon } from './extent.ts'
import type { Position } from './geometry.ts'
import { field } from './noise.ts'
import { type System, systemsAt } from './systems.ts'
import { type Typhoon, typhoonsAt, vortexWind } from './typhoons.ts'

/**
 * The weather at a time and place (`doc/simulation/weather.md`). Each war's weather is its own, made from its seed:
 * lows with their fronts and the highs between them moving over the season's climate, the equatorial trough and the
 * monsoons, stratus and fog where the cold currents run, and typhoons in their waters and months. The wind follows
 * the pressure, the sea follows the wind, and cloud, rain, fog and visibility are placed by the systems. It is a
 * function of the seed, time and place alone, so nothing of it is kept in the state, and it doesn't depend on what
 * the fleets do. No war's weather is history's (the user's call, 13 December 2026: "We're in an alternate Earth
 * anyway").
 */
export interface Weather {
  /** How much of the sky is covered, 0 to 1. */
  cloud: number
  /** What kind of cloud is most of it. */
  kind: CloudKind
  /** How far a ship can be seen through the air by day, in nautical miles. */
  visibilityNmi: number
  rain: boolean
  fog: boolean
  windKnots: number
  /** The direction the wind blows from, in degrees true. */
  windFrom: number
  /** The Douglas sea state, 0 (calm) to 9. */
  seaState: number
  /** Sea-level pressure, in hectopascals. */
  pressureHpa: number
  /** The tropical cyclone whose gales blow here, by its id (`typhoons.ts`). */
  typhoon?: string
}

/** The kinds of cloud the weather tells apart, for the chart to draw. One per line, in name order. */
export const CLOUD_KINDS = [
  'cirrus',
  'clear',
  'convective',
  'cumulus',
  'deck',
  'fog',
  'frontal',
  'showers',
  'typhoon',
] as const

export type CloudKind = (typeof CLOUD_KINDS)[number]

/** Aircraft don't fly in storm-force wind, nor anywhere in a typhoon's gales. */
export const STORM_KNOTS = 48

/** Whether aircraft can take off and land in a place's weather. */
export function flyingWeather(weather: Weather): boolean {
  return weather.windKnots < STORM_KNOTS && weather.typhoon === undefined
}

/** The Douglas sea state a steady wind raises on the open ocean. */
export function seaStateFor(windKnots: number): number {
  const upTo = [1, 4, 7, 11, 17, 22, 28, 34, 48]
  const state = upTo.findIndex(knots => windKnots < knots)
  return state === -1 ? 9 : state
}

/** The value noise's spread is not even: this table turns it into an even chance, so a threshold is a share of the time. */
const EVEN: number[] = (() => {
  const values: number[] = []
  for (let index = 0; index < 20000; index++) values.push(field(1, 99, (index % 97) * 0.731, (index * 0.377) % 279, index * 5011, 3, 7))
  values.sort((a, b) => a - b)
  const table: number[] = []
  for (let step = 0; step <= 100; step++) table.push(values[Math.min(values.length - 1, Math.floor((step / 100) * values.length))] as number)
  return table
})()

/** A noise value as an even chance, 0 to 1. */
function even(value: number): number {
  let low = 0
  let high = 100
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if ((EVEN[middle] as number) <= value) low = middle
    else high = middle
  }
  const a = EVEN[low] as number
  const b = EVEN[high] as number
  return clamp((low + (b > a ? clamp((value - a) / (b - a), 0, 1) : 0)) / 100, 0, 1)
}

const PA_PER_HPA = 100
const M_PER_DEGREE = 111320
const AIR_DENSITY = 1.2
const OMEGA = 7.292e-5
/**
 * The surface's drag on the wind, per second: it turns the wind about 20° across the isobars towards the low in the
 * middle latitudes, and lets it blow straight down the pressure gradient at the equator.
 */
const DRAG = 3.4e-5
/** The surface wind's share of the wind the pressure gradient would drive above the friction layer. */
const SURFACE = 0.75
const MS_TO_KNOTS = 1.944

function seasonPressure(lat: number, lon: number, time: SimTime): number {
  return basePressure(lat, lon, northernSummer(time))
}

/** The pressure the lows and highs add at a place. */
function systemsPressure(systems: readonly System[], lat: number, lon: number): number {
  let pressure = 0
  const cos = Math.cos((lat * Math.PI) / 180)
  for (const system of systems) {
    const dy = lat - system.lat
    const dx = (lon - system.lon) * cos
    const reach = 3.5 * system.size
    if (Math.abs(dy) > reach || Math.abs(dx) > reach) continue
    const bump = system.strength * system.envelope * Math.exp(-(dx * dx + dy * dy) / (2 * system.size * system.size))
    pressure += system.kind === 'low' ? -bump : bump
  }
  return pressure
}

function pressureAt(systems: readonly System[], lat: number, lon: number, time: SimTime): number {
  return seasonPressure(lat, lon, time) + systemsPressure(systems, lat, lon)
}

/**
 * The surface wind the pressure drives, in knots east and north: balanced against the earth's turning and the
 * surface's drag, so it circles a low anticlockwise in the north and clockwise in the south, crosses the isobars
 * towards the low, and near the equator blows down the gradient.
 */
export function pressureWind(seed: number, time: SimTime, lat: number, lon: number): { east: number; north: number } {
  const systems = systemsAt(seed, time)
  const step = 0.5
  const cos = Math.max(0.2, Math.cos((lat * Math.PI) / 180))
  const gx = ((pressureAt(systems, lat, lon + step, time) - pressureAt(systems, lat, lon - step, time)) * PA_PER_HPA) / (2 * step * M_PER_DEGREE * cos) / AIR_DENSITY
  const gy = ((pressureAt(systems, lat + step, lon, time) - pressureAt(systems, lat - step, lon, time)) * PA_PER_HPA) / (2 * step * M_PER_DEGREE) / AIR_DENSITY
  const f = 2 * OMEGA * Math.sin((lat * Math.PI) / 180)
  const denominator = DRAG * DRAG + f * f
  const east = (-(DRAG * gx + f * gy) / denominator) * SURFACE * MS_TO_KNOTS
  const north = ((f * gx - DRAG * gy) / denominator) * SURFACE * MS_TO_KNOTS
  return { east, north }
}

interface Cover {
  cloud: number
  kind: CloudKind
  /** The strongest single contribution so far, which names the kind. */
  most: number
  rain: boolean
  rainKind?: CloudKind
  /** How much the warm sector's moist air lies over the place, for drizzle and fog. */
  moist: number
  /** The cold fronts' cloud, added over the rest once it is all laid (`frontCloud`), so the chart can draw it as a line. */
  front: number
  /** How much dry air is drawn in behind a low's cold front and round its centre, clearing the sky. */
  dry: number
  /** How much a cold sector's air is over the place, whose showery cumulus stands in open cells. */
  open: number
}

/** A low's cold front as the chart draws it: the low's centre, spread and hemisphere, and how grown its fronts are. */
export interface FrontLow {
  lat: number
  /** Chart longitude. */
  lon: number
  /** Its spread, in degrees of latitude. */
  size: number
  hemisphere: 1 | -1
  /** How grown its fronts are, 0 to 1. */
  fronts: number
  /** Where along its length its tail breaks into clumps, in radians: each low's own (`frontPhase`). */
  phase: number
}

/**
 * The cold front's cloud band's half-width where it leaves the shield, in degrees: its standard deviation across the
 * front on the leading side. It narrows towards the tail and is softer behind.
 */
export const FRONT_WIDTH = 0.6

/** A front's cloud and shield firmed up: thin at the fringe, solid over most of it, so its edge is a clear line. */
function firm(value: number): number {
  return smooth(0.22, 0.62, value)
}

/**
 * Where a low's cold front runs, east of its centre in spreads, at `y` spreads poleward of it: an arc from the shield
 * just east of the centre, bowed out towards the warm side about a spread equatorward, and trailing back west.
 */
export function frontAt(y: number): number {
  return 0.58 - 0.78 * y - 0.31 * y * y
}

/** The arc's slope, spreads east for each spread poleward. */
function frontSlope(y: number): number {
  return -0.78 - 0.62 * y
}

/** A low's own phase for where its front's tail breaks up: from its id, the same every time. */
export function frontPhase(id: string): number {
  let phase = phases.get(id)
  if (phase === undefined) {
    let hash = 0
    for (let at = 0; at < id.length; at++) hash = (hash * 31 + id.charCodeAt(at)) % 1000003
    phase = (hash / 1000003) * 2 * Math.PI
    if (phases.size > 4000) phases.clear()
    phases.set(id, phase)
  }
  return phase
}

const phases = new Map<string, number>()

/**
 * A low's cold front at a place: how far across it the place is, in degrees east of its line (square to it), and the
 * cloud of its band there, 0 to 0.95. The band grows out of the shield broad and solid, narrows along the arc and
 * breaks into clumps towards its tail, then fades; across it, cloud falls away more quickly ahead (the leading edge's
 * convection) than behind, over a fringe wide enough for the cloud's texture to fray it. The chart's shader works out
 * the same (`cloudMaths.ts`, `frontCloud`), so it is drawn where the war has it, finer than the weather's grid.
 */
export function coldFront(low: FrontLow, lat: number, lon: number): { off: number; cloud: number } {
  const cos = Math.cos((lat * Math.PI) / 180)
  const x = ((lon - low.lon) * cos) / low.size
  const y = (low.hemisphere * (lat - low.lat)) / low.size
  if (y >= 0.45 || y <= -3.3 || Math.abs(x) > 4.5) return { off: Infinity, cloud: 0 }
  const slope = frontSlope(y)
  const off = ((x - frontAt(y)) * low.size) / Math.sqrt(1 + slope * slope)
  // How far along the arc, 0 at the shield to 1 at the tail; and how clumped it is there.
  const along = Math.min(1, Math.max(0, -y / 3.1))
  const reach = y * low.size
  const clump = Math.min(1, Math.max(0, 0.5 + 0.32 * (Math.sin(reach * 1.7 + low.phase) + 0.6 * Math.sin(reach * 3.9 + 2.3 * low.phase))))
  const strength = (1 - 0.75 * along ** 1.2 * (1 - clump)) * (1 - smooth(2.2, 3.1, -y)) * (1 - smooth(-0.15, 0.4, y)) * low.fronts
  const width = FRONT_WIDTH * (1.4 - 0.8 * along) * (off > 0 ? 0.8 : 1.3)
  const band = Math.exp(-(off * off) / (2 * width * width)) * strength
  return { off, cloud: 0.95 * smooth(0, 0.8, band) }
}

/** How grown a low's fronts are: they form as it deepens, after the first part of its life. */
function frontsOf(low: System): number {
  return low.envelope * smooth(0.08, 0.3, low.age)
}

/** The lows' cold fronts at a time, for the chart. */
export function frontLows(seed: number, time: SimTime): (FrontLow & { id: string })[] {
  return systemsAt(seed, time)
    .filter(system => system.kind === 'low' && frontsOf(system) > 0)
    .map(low => ({ id: low.id, lat: low.lat, lon: low.lon, size: low.size, hemisphere: low.hemisphere, fronts: frontsOf(low), phase: frontPhase(low.id) }))
}

function add(cover: Cover, amount: number, kind: CloudKind): void {
  if (amount <= 0) return
  cover.cloud = 1 - (1 - cover.cloud) * (1 - Math.min(1, amount))
  if (amount > cover.most) {
    cover.most = amount
    cover.kind = kind
  }
}

/**
 * A low's fronts and cloud, the comma seen from orbit: the shield about its centre and poleward of it curling round
 * to the west (the comma's head), the cold front trailing equatorward as a narrow band with a dry slot of clear air
 * behind it curling into the centre, the cold air's showers in open cells beyond, the warm sector's low cloud, the
 * warm front's rain and the cirrus ahead of it. In the low's own frame, x east and y poleward in its spreads, so the
 * south's lows are the north's in a mirror.
 */
function lowCover(cover: Cover, low: System, lat: number, lon: number, cos: number, rainChance: number, showerChance: number): void {
  const x = ((lon - low.lon) * cos) / low.size
  const y = (low.hemisphere * (lat - low.lat)) / low.size
  if (Math.abs(x) > 4.5 || Math.abs(y) > 4) return
  const strength = low.envelope
  const fronts = frontsOf(low)
  // The shield about the centre and poleward of it, curling round to the west and south of the centre: the comma's head.
  const head = Math.exp(-((x - 0.15) ** 2 + (y - 0.55) ** 2) / (2 * 0.7 * 0.7))
  const curl = 0.97 * Math.exp(-((x + 0.75) ** 2 + (y - 0.1) ** 2) / (2 * 0.4 * 0.4))
  const hookEnd = 0.9 * Math.exp(-((x + 0.55) ** 2 + (y + 0.45) ** 2) / (2 * 0.3 * 0.3))
  const shield = Math.max(head, curl, hookEnd) * strength
  add(cover, 0.98 * firm(shield), 'frontal')
  if (shield > 0.5 && rainChance < 0.55 * shield) {
    cover.rain = true
    cover.rainKind = 'frontal'
  }
  // The cold front, an arc from the shield east of the centre bowed out and trailing round to the south-west, a
  // narrow band: its cloud is added once the rest is laid, so the chart can draw it finer than its grid.
  const frontX = frontAt(y)
  const warmY = -0.1 + 0.3 * Math.max(0, x - 0.8)
  const front = coldFront({ lat: low.lat, lon: low.lon, size: low.size, hemisphere: low.hemisphere, fronts, phase: frontPhase(low.id) }, lat, lon)
  cover.front = 1 - (1 - cover.front) * (1 - front.cloud)
  if (front.cloud > 0.45 && Math.abs(front.off) < 0.5 && rainChance < 0.75) {
    cover.rain = true
    cover.rainKind = 'frontal'
  }
  // Its fronts' air masses reach about a spread and a half from the centre, and fade to nothing within its box.
  const near = Math.exp(-(x * x + y * y) / (2 * 1.6 * 1.6)) * (1 - smooth(3.2, 4.4, Math.abs(x))) * (1 - smooth(2.8, 3.9, Math.abs(y)))
  // Behind the cold front, the cold air's showery cumulus.
  const cold = smooth(0, 1.2, frontX - x) * near * fronts
  add(cover, 0.55 * cold, 'showers')
  cover.open = Math.max(cover.open, cold)
  if (cold > 0.35 && showerChance < 0.16 * cold) {
    cover.rain = true
    cover.rainKind = 'showers'
  }
  // The warm sector between the fronts: moist air, low stratus and stratocumulus, drizzle and fog over cold water.
  const warm = smooth(0, 0.8, x - frontX) * (1 - smooth(-0.3, 0.3, y - warmY)) * near * fronts
  add(cover, 0.72 * warm, 'deck')
  cover.moist = Math.max(cover.moist, warm)
  // The warm front's broad shield poleward of it, its rain nearest the front, and cirrus far ahead.
  if (x > 0.5) {
    const ahead = y - warmY
    const shieldWarm = Math.exp(-((ahead - 0.5) ** 2) / (2 * 0.6 * 0.6)) * (1 - smooth(2.2, 3, x)) * fronts
    add(cover, 0.92 * shieldWarm, 'frontal')
    if (shieldWarm > 0.5 && ahead > -0.1 && ahead < 0.7 && rainChance < 0.6) {
      cover.rain = true
      cover.rainKind = 'frontal'
    }
    const cirrus = Math.exp(-((ahead - 0.4) ** 2) / (2 * 1.1 * 1.1)) * smooth(1.6, 2.4, x) * (1 - smooth(3.4, 4.3, x)) * fronts
    add(cover, 0.5 * cirrus, 'cirrus')
  }
  // Dry air drawn down behind the cold front and curled into the centre: the comma's notch, the dry slot.
  const tongue = Math.exp(-((frontX - x - 0.42) ** 2) / (2 * 0.2 * 0.2)) * smooth(-2.6, -1.2, y) * (1 - smooth(0, 0.35, y))
  const hook = Math.exp(-((x - 0.05) ** 2 + (y + 0.05) ** 2) / (2 * 0.27 * 0.27))
  cover.dry = Math.max(cover.dry, Math.max(tongue, hook) * fronts)
}

/** The South Pacific Convergence Zone, from the Solomons south-east past Samoa, strongest in the southern summer. */
function spcz(lat: number, lon: number, summer: number): number {
  const ax = 155
  const ay = -5
  const bx = 215
  const by = -28
  const t = clamp(((lon - ax) * (bx - ax) + (lat - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1)
  const dx = lon - (ax + (bx - ax) * t)
  const dy = lat - (ay + (by - ay) * t)
  return Math.exp(-(dx * dx + dy * dy) / (2 * 3 * 3)) * (0.4 + 0.6 * (1 - summer))
}

/** How far a place is from a storm's centre, east and north, in nautical miles: near enough over a few hundred miles. */
function fromCentre(lat: number, lon: number, typhoon: Typhoon): { nmi: number; east: number; north: number } {
  const north = (lat - typhoon.lat) * 60
  const east = (lon - typhoon.lon) * 60 * Math.cos((((lat + typhoon.lat) / 2) * Math.PI) / 180)
  return { nmi: Math.sqrt(east * east + north * north), east, north }
}

/** Weather set in place of a seed's: the same everywhere, or by time and place, undefined where the seed's stands. */
export type FixedWeather = Partial<Weather> | ((time: SimTime, at: Position) => Partial<Weather> | undefined)

let fixed: FixedWeather | undefined

/**
 * For a test that needs the weather it sets, or a bench that has its day's, not the seed's: these figures, over
 * whatever the seed would give, until it is called again with none.
 */
export function fixWeather(weather?: FixedWeather): void {
  fixed = weather
}

const fixedAt = (time: SimTime, at: Position): Partial<Weather> | undefined => (typeof fixed === 'function' ? fixed(time, at) : fixed)

export function weatherAt(seed: number, time: SimTime, at: Position): Weather {
  const { weather } = seedWeather(seed, time, at)
  return fixed ? { ...weather, ...fixedAt(time, at) } : weather
}

/**
 * The weather at a place as the chart's grid carries it: the weather, and besides it the cloud and its kind without
 * the cold fronts' bands (which the chart draws as lines from `frontLows`, finer than its grid, and adds as the war
 * does), and how much of a cold sector's open cells is there, 0 to 1.
 */
export function chartWeatherAt(seed: number, time: SimTime, at: Position): { weather: Weather; under: number; kindUnder: CloudKind; open: number } {
  const parts = seedWeather(seed, time, at)
  const set = fixedAt(time, at)
  if (!set) return parts
  return { ...parts, weather: { ...parts.weather, ...set }, under: set.cloud ?? parts.under, kindUnder: set.kind ?? parts.kindUnder }
}

function seedWeather(seed: number, time: SimTime, at: Position): { weather: Weather; under: number; kindUnder: CloudKind; open: number } {
  const lat = at.lat
  const lon = chartLon(at.lon)
  const summer = northernSummer(time)
  const cos = Math.cos((lat * Math.PI) / 180)
  const systems = systemsAt(seed, time)
  const typhoons = typhoonsAt(seed, time)

  // Chances for rain, showers, fog and the rest, each even from 0 to 1 over time and place.
  const rainChance = even(field(seed, 21, lat, lon, time, 1.6, 5))
  const showerChance = even(field(seed, 22, lat, lon, time, 0.9, 3))
  const clusters = even(field(seed, 23, lat, lon, time, 5, 14))
  const fair = even(field(seed, 24, lat, lon, time, 7, 20))
  const fogChance = even(field(seed, 25, lat, lon, time, 2.5, 9))
  const clarity = even(field(seed, 26, lat, lon, time, 6, 12))
  const gust = even(field(seed, 27, lat, lon, time, 4, 6))
  const veer = even(field(seed, 28, lat, lon, time, 6, 10))
  const jet = even(field(seed, 29, lat, lon, time, 9, 30))

  const cover: Cover = { cloud: 0, kind: 'clear', most: 0, rain: false, moist: 0, front: 0, dry: 0, open: 0 }

  // The highs clear the sky about them.
  let clearing = 0
  for (const system of systems) {
    if (system.kind !== 'high') continue
    const dy = lat - system.lat
    const dx = (lon - system.lon) * cos
    clearing = Math.max(clearing, system.envelope * Math.exp(-(dx * dx + dy * dy) / (2 * system.size * system.size)))
  }
  // Fair-weather cumulus and the cloudy high latitudes, and the decks over the cold currents.
  add(cover, baseCloud(lat) * (0.35 + 1.3 * fair * fair) * (1 - 0.8 * clearing), 'cumulus')
  const deck = stratusDeck(lat, lon, summer)
  add(cover, deck * (0.7 + 0.35 * fair) * (1 - 0.4 * clearing), 'deck')
  // The equatorial trough's clusters of thunderstorms, the South Pacific Convergence Zone and the monsoons.
  const trough = Math.exp(-0.5 * ((lat - troughLat(lon, summer)) / 3.5) ** 2)
  const tropical = Math.max(trough, spcz(lat, lon, summer))
  add(cover, tropical * (0.12 + 0.85 * smooth(0.45, 0.8, clusters)), 'convective')
  if (tropical > 0.45 && showerChance < 0.3 * tropical * smooth(0.3, 0.7, clusters)) {
    cover.rain = true
    cover.rainKind = 'convective'
  }
  const wet = monsoon(lat, lon, summer)
  add(cover, wet * (0.25 + 0.7 * smooth(0.3, 0.75, clusters)), 'convective')
  if (wet > 0.35 && showerChance < 0.4 * wet * smooth(0.2, 0.6, clusters)) {
    cover.rain = true
    cover.rainKind = 'convective'
  }
  // Cirrus on the subtropical jet, most in each hemisphere's winter.
  const winter = lat >= 0 ? 1 - summer : summer
  add(cover, 0.42 * Math.exp(-0.5 * ((Math.abs(lat) - (27 + 6 * (1 - winter))) / 5) ** 2) * smooth(0.6, 0.85, jet) * (0.5 + 0.5 * winter), 'cirrus')
  // The lows' fronts and shields.
  for (const system of systems) if (system.kind === 'low') lowCover(cover, system, lat, lon, cos, rainChance, showerChance)
  // The dry slots clear what lies under them, and no rain falls there.
  if (cover.dry > 0) {
    cover.cloud *= 1 - 0.92 * cover.dry
    if (cover.dry > 0.5 && cover.rain) cover.rain = false
  }

  // The wind the pressure drives, with its gusts and shifts.
  const pressure = pressureAt(systems, lat, lon, time)
  const driven = pressureWind(seed, time, lat, lon)
  const gusting = 0.82 + 0.36 * gust
  const shift = ((veer - 0.5) * 40 * Math.PI) / 180
  let east = gusting * (driven.east * Math.cos(shift) + driven.north * Math.sin(shift))
  let north = gusting * (-driven.east * Math.sin(shift) + driven.north * Math.cos(shift))

  // Tropical cyclones: their own winds about the eye, their cloud and rain.
  let typhoonId: string | undefined
  let stormVisibility = Infinity
  // The storms' own winds, which take the place of the rest where they blow strongly.
  let stormEast = 0
  let stormNorth = 0
  let stormShare = 0
  for (const typhoon of typhoons) {
    const near = fromCentre(lat, lon, typhoon)
    if (near.nmi > Math.max(typhoon.cloudNmi, typhoon.galeNmi * 1.5)) continue
    const own = vortexWind(typhoon, near.nmi)
    if (near.nmi > 0.5) {
      // Round the eye anticlockwise in the north and clockwise in the south, turned 20° in towards it, and
      // stronger on the side where it is carried along.
      const radialEast = near.east / near.nmi
      const radialNorth = near.north / near.nmi
      const tangentEast = -radialNorth * typhoon.hemisphere
      const tangentNorth = radialEast * typhoon.hemisphere
      const inflow = (20 * Math.PI) / 180
      const share = clamp(own / 50, 0, 1)
      const heading = (typhoon.heading * Math.PI) / 180
      const carried = 0.5 * typhoon.speedKnots * clamp(own / typhoon.windKnots, 0, 1)
      stormEast += own * (Math.cos(inflow) * tangentEast - Math.sin(inflow) * radialEast) + carried * Math.sin(heading)
      stormNorth += own * (Math.cos(inflow) * tangentNorth - Math.sin(inflow) * radialNorth) + carried * Math.cos(heading)
      stormShare = Math.max(stormShare, share)
    }
    const growth = smooth(25, 45, typhoon.windKnots)
    // Overcast out to its dense disc, then falling away quickly: its outer bands are broken, not a sheet.
    const dense = 90 + 2 * typhoon.maxWindNmi
    let amount = growth * (near.nmi < dense ? 1 : 0.9 - 0.62 * smooth(dense, 0.6 * typhoon.cloudNmi, near.nmi)) * (1 - smooth(0.8 * typhoon.cloudNmi, typhoon.cloudNmi, near.nmi))
    const inEye = typhoon.eyeNmi > 0 && near.nmi < typhoon.eyeNmi
    if (inEye) amount *= 0.08
    if (amount > 0.05 || inEye) {
      cover.cloud = inEye ? amount : 1 - (1 - cover.cloud) * (1 - amount)
      if (inEye || amount > 0.3 || amount >= cover.most) cover.kind = 'typhoon'
      cover.most = Math.max(cover.most, amount)
    }
    const rainy = Math.max(120, 0.55 * typhoon.cloudNmi)
    if (!inEye && growth > 0.3 && near.nmi < rainy && rainChance < 0.95 - 0.5 * (near.nmi / rainy)) {
      cover.rain = true
      cover.rainKind = 'typhoon'
    }
    if (typhoon.windKnots >= 34 && near.nmi < typhoon.galeNmi) {
      typhoonId = typhoon.id
      stormVisibility = Math.min(stormVisibility, inEye ? 5 : 0.1 + 2.5 * (near.nmi / Math.max(80, typhoon.galeNmi)) ** 2)
    }
  }

  east = east * (1 - stormShare) + stormEast
  north = north * (1 - stormShare) + stormNorth
  let windKnots = Math.sqrt(east * east + north * north)
  if (cover.rain && cover.rainKind !== 'typhoon') windKnots += cover.rainKind === 'showers' || cover.rainKind === 'convective' ? 6 : 3
  windKnots = Math.round(Math.max(0, windKnots))
  const windFrom = Math.round(((((Math.atan2(-east, -north) * 180) / Math.PI) % 360) + 360) % 360) % 360

  // Sea fog: over cold water where its climate has it, in a light or moderate wind off warmer water (from the
  // equator's side) and most of all in a warm sector's moist air; never with rain falling or over land.
  const fromEquator = lat >= 0 ? north > 0 : north < 0
  const fogWanted = Math.max(0, fogClimate(lat, lon, summer) - 0.03) * (fromEquator ? 1.5 : 0.45) * (1 + 1.2 * cover.moist) * (1 - smooth(16, 26, windKnots))
  const fog = !cover.rain && typhoonId === undefined && landShare(lat, lon) < 0.5 && fogChance < fogWanted
  if (fog) cover.cloud = Math.max(cover.cloud, 0.85)
  const under = clamp(cover.cloud, 0, 1)
  const kindUnder: CloudKind = fog ? 'fog' : under < 0.08 ? 'clear' : cover.kind
  // The cold fronts' bands, over everything else.
  const cloud = clamp(1 - (1 - under) * (1 - cover.front), 0, 1)
  const kind: CloudKind = fog ? 'fog' : cloud < 0.08 ? 'clear' : cover.front > cover.most ? 'frontal' : cover.kind

  let visibilityNmi = (12 + 14 * clarity) * (1 - 0.2 * smooth(0.8, 1, cloud))
  if (cover.moist > 0.4) visibilityNmi = Math.min(visibilityNmi, 4 + 6 * clarity)
  if (cover.rain) {
    const heavy = cover.rainKind === 'typhoon' ? 0.6 : cover.rainKind === 'convective' ? 0.8 : cover.rainKind === 'showers' ? 1 : 2
    visibilityNmi = Math.min(visibilityNmi, heavy + 3 * rainChance)
  }
  if (fog) visibilityNmi = 0.1 + 1.3 * (fogChance / Math.max(0.01, fogWanted))
  visibilityNmi = Math.min(visibilityNmi, stormVisibility)
  const weather: Weather = {
    cloud,
    kind,
    visibilityNmi: Math.max(0.1, Math.round(visibilityNmi * 10) / 10),
    rain: cover.rain,
    fog,
    windKnots,
    windFrom,
    seaState: seaStateFor(windKnots),
    pressureHpa: Math.round(pressure * 10) / 10,
    ...(typhoonId !== undefined && { typhoon: typhoonId }),
  }
  return { weather, under, kindUnder, open: cover.open }
}
