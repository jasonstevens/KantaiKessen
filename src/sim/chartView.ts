import type { SimTime } from './core/clock.ts'
import { crossLegNmi } from './air/flights.ts'
import { homeInfo } from './air/squadrons.ts'
import type { Home } from './air/types.ts'
import { shipRecord } from './data/ships.ts'
import { sideOf, timeOfDate } from './data/check.ts'
import type { GameData, ShipClass } from './data/schema.ts'
import { mainReachYards } from './combat/gunnery.ts'
import type { SimState, World } from './state.ts'
import type { Side } from './unit/taskForce.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST, fromChartLon } from './world/extent.ts'
import { type Position, distanceNmi } from './world/geometry.ts'
import { CLOUD_KINDS, type FrontLow, chartWeatherAt, frontLows } from './world/weather.ts'
import { TROPICAL_STORM_KNOTS, typhoonsAt } from './world/typhoons.ts'

/**
 * What a side's view carries for the chart's layers that the rest of the view doesn't: its air searches with their
 * sectors, the weather across the chart, and how far the enemy's bombers reach. Nothing in it is of the enemy's
 * that the side couldn't know.
 */

/** An air search of the side's, ordered or being flown, as the chart draws it. */
export interface SearchView {
  /** The search's own id: the flight it was ordered as. */
  id: number
  home: Home
  homeName: string
  /** The task force its ship is in, which the chart names it by. */
  taskForceId?: number
  /** Where its home is now: a task force's search moves with it. */
  origin: Position
  /** The sector's edges, in degrees true, clockwise from the first; the same twice for a search all round. */
  fromBearing: number
  toBearing: number
  rangeNmi: number
  /** Its aircraft, ordered or still in the air. */
  aircraft: number
  /** The bearing of each line out, in degrees true: one for each aircraft, or each pair where they fly in pairs. */
  legs: number[]
  /** How far each goes across at the end of its line, to its left, before it turns for home. */
  acrossNmi: number
  /** How far out its aircraft have got so far: 0 until they are off, its range once they have reached the end of their legs out. */
  reachedNmi: number
  staff: boolean
}

/** The side's air searches: each one ordered and not yet split into its aircraft, and each being flown, its aircraft together. */
export function searchViews(state: SimState, world: World, side: Side): SearchView[] {
  const searches = new Map<number, SearchView>()
  const ownTaskForce = (home: Home): number | undefined => {
    if (!('shipId' in home)) return undefined
    return state.ships.find(ship => ship.id === home.shipId && ship.side === side)?.taskForceId
  }
  const homeName = (home: Home): string => ('shipId' in home ? shipRecord(world.data, home.shipId)?.name : world.data.bases[home.baseId]?.name) ?? ''
  for (const flight of state.flights) {
    if (flight.side !== side || flight.mission !== 'search') continue
    const sector = flight.search ?? flight.sector
    const info = homeInfo(state, world, flight.home)
    if (!sector || !info) continue
    const id = flight.sector?.search ?? flight.id
    const count = flight.parts.reduce((sum, part) => sum + part.count, 0)
    const width = ((sector.toBearing - sector.fromBearing + 360) % 360) || 360
    let search = searches.get(id)
    if (!search) {
      const taskForceId = ownTaskForce(flight.home)
      search = {
        id,
        home: { ...flight.home },
        homeName: homeName(flight.home),
        ...(taskForceId !== undefined && { taskForceId }),
        origin: { ...info.position },
        fromBearing: sector.fromBearing,
        toBearing: sector.toBearing,
        rangeNmi: sector.rangeNmi,
        aircraft: 0,
        legs: [],
        acrossNmi: 0,
        reachedNmi: 0,
        staff: flight.staff === true,
      }
      searches.set(id, search)
    }
    search.aircraft += count
    if (flight.sector) {
      search.legs.push(flight.sector.bearing)
      search.acrossNmi = flight.sector.acrossNmi
      // Out on its first leg it has got as far as it is from home; past the end of it, all the way.
      const outbound = flight.phase === 'outbound' && flight.waypoints.length >= 2
      search.reachedNmi = Math.max(search.reachedNmi, outbound ? Math.min(sector.rangeNmi, distanceNmi(info.position, flight.position)) : sector.rangeNmi)
    } else {
      // Not yet split: its legs as they will be flown.
      const lines = Math.ceil(count / (flight.search?.perLine ?? 1))
      search.acrossNmi = crossLegNmi(sector.rangeNmi, flight.search?.apart ?? width / lines)
      for (let index = 0; index < lines; index++) search.legs.push(flight.search?.bearings?.[index] ?? (sector.fromBearing + (width / lines) * (index + 0.5)) % 360)
    }
  }
  return [...searches.values()].map(search => ({ ...search, legs: search.legs.toSorted((a, b) => a - b) })).sort((a, b) => a.id - b.id)
}

/** The weather across the chart, sampled on a grid. */
export interface WeatherChart {
  /** The hour it is for. */
  time: SimTime
  /** The grid's first column and row (its north-west corner), in chart longitude and latitude, and its spacing in degrees. */
  west: number
  north: number
  step: number
  cols: number
  rows: number
  /** Each point's cloud, 0 to 255 for none to overcast, row by row from the north. */
  cloud: Uint8Array
  /** Its visibility, in tenths of a nautical mile, 255 for 25.5 or more. */
  visibility: Uint8Array
  /** 1 where it rains, 2 in fog. */
  wet: Uint8Array
  windKnots: Uint8Array
  /** Where the wind blows from, in units of two degrees true. */
  windFrom: Uint8Array
  /** What kind of cloud is most of it, by its place in `CLOUD_KINDS`. */
  kind: Uint8Array
  /** The tropical storms and typhoons there are (34 knots and more), which the chart draws round their eyes. */
  storms: StormMark[]
  /** How much of each point's cumulus is a cold sector's open cells, 0 to 255. */
  open: Uint8Array
  /**
   * The lows whose cold fronts the chart draws as lines, finer than its grid: `cloud` and `kind` leave their bands
   * out, and the chart adds them as the war does (`coldFront`).
   */
  fronts: FrontMark[]
}

/** A low with a cold front, as the chart draws its band. */
export type FrontMark = FrontLow & { id: string }

/** A tropical storm or typhoon as the chart draws it. */
export interface StormMark {
  id: string
  lat: number
  /** Chart longitude. */
  lon: number
  windKnots: number
  /** In nautical miles: its eye (0 for none yet), its strongest wind, its gales and its cloud. */
  eyeNmi: number
  maxWindNmi: number
  galeNmi: number
  cloudNmi: number
  /** 1 in the north, where it turns anticlockwise; -1 in the south. */
  hemisphere: 1 | -1
}

/** The weather on the chart is sampled this many degrees apart and once an hour of the war. */
export const WEATHER_STEP_DEGREES = 1
export const WEATHER_SECONDS = 3600

/** The hours' grids last made, the latest last: this hour's and the next's are asked for together. */
const weatherKept: { seed: number; time: SimTime; chart: WeatherChart }[] = []
const WEATHER_KEPT = 3

/** The weather across the whole chart at a time, from the same weather the war is fought in; the hour's grid is kept for whoever asks again. */
export function weatherChart(seed: number, time: SimTime): WeatherChart {
  const hour = Math.floor(time / WEATHER_SECONDS) * WEATHER_SECONDS
  const kept = weatherKept.find(each => each.seed === seed && each.time === hour)
  if (kept) return kept.chart
  const step = WEATHER_STEP_DEGREES
  const cols = Math.round((CHART_EAST - CHART_WEST) / step) + 1
  const rows = Math.round((CHART_NORTH - CHART_SOUTH) / step) + 1
  const chart: WeatherChart = {
    time: hour,
    west: CHART_WEST,
    north: CHART_NORTH,
    step,
    cols,
    rows,
    cloud: new Uint8Array(cols * rows),
    visibility: new Uint8Array(cols * rows),
    wet: new Uint8Array(cols * rows),
    windKnots: new Uint8Array(cols * rows),
    windFrom: new Uint8Array(cols * rows),
    kind: new Uint8Array(cols * rows),
    open: new Uint8Array(cols * rows),
    fronts: frontLows(seed, hour),
    storms: typhoonsAt(seed, hour).filter(typhoon => typhoon.windKnots >= TROPICAL_STORM_KNOTS).map(typhoon => ({ id: typhoon.id, lat: typhoon.lat, lon: typhoon.lon, windKnots: Math.round(typhoon.windKnots), eyeNmi: typhoon.eyeNmi, maxWindNmi: typhoon.maxWindNmi, galeNmi: typhoon.galeNmi, cloudNmi: typhoon.cloudNmi, hemisphere: typhoon.hemisphere })),
  }
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const { weather, under, kindUnder, open } = chartWeatherAt(seed, hour, { lat: CHART_NORTH - row * step, lon: fromChartLon(CHART_WEST + col * step) })
      const at = row * cols + col
      chart.cloud[at] = Math.round(under * 255)
      chart.open[at] = Math.round(open * 255)
      chart.visibility[at] = Math.min(255, Math.round(weather.visibilityNmi * 10))
      chart.wet[at] = weather.fog ? 2 : weather.rain ? 1 : 0
      chart.windKnots[at] = Math.min(255, weather.windKnots)
      chart.windFrom[at] = Math.round(weather.windFrom / 2) % 180
      chart.kind[at] = CLOUD_KINDS.indexOf(kindUnder)
    }
  }
  weatherKept.push({ seed, time: hour, chart })
  if (weatherKept.length > WEATHER_KEPT) weatherKept.shift()
  return chart
}

/**
 * The enemy's airfields as the side may fairly reckon them: those enemy bases with a strip for land aircraft that it
 * had when the war opened (a strip built since is not known), and how far bombers reach from them: the longest radius
 * of the enemy's bomber types in service on the date, flown from land. The reach is the same for every one and says
 * nothing of what any of them holds. Undefined while the enemy has no such bombers.
 */
export function enemyAir(state: SimState, data: GameData, side: Side): { radiusNmi: number; baseIds: string[] } | undefined {
  let radiusNmi: number | undefined
  for (const aircraft of Object.values(data.aircraft)) {
    if (sideOf(aircraft.navy) === side || timeOfDate(aircraft.from) > state.time) continue
    if (aircraft.role !== 'levelBomber' && aircraft.role !== 'diveBomber' && aircraft.role !== 'torpedoBomber') continue
    if (aircraft.floats || (!aircraft.bombs && !aircraft.torpedo)) continue
    radiusNmi = Math.max(radiusNmi ?? 0, aircraft.radiusNmi)
  }
  if (radiusNmi === undefined) return undefined
  const baseIds = state.bases.filter(base => {
    const strip = data.bases[base.id]?.airfield
    return base.side !== side && strip?.land === true && (strip.landFrom === undefined || timeOfDate(strip.landFrom) <= state.startTime)
  }).map(base => base.id)
  return { radiusNmi, baseIds }
}

/** Yards in a nautical mile. */
const YARDS_PER_NMI = 2025.37

const gunReach = new WeakMap<ShipClass, number>()

/** How far a class's main guns reach, in nautical miles; 0 for a ship with none. */
export function gunRangeNmi(data: GameData, shipClass: ShipClass): number {
  let reach = gunReach.get(shipClass)
  if (reach === undefined) {
    reach = mainReachYards(data, shipClass) / YARDS_PER_NMI
    gunReach.set(shipClass, reach)
  }
  return reach
}

/** A base's air warning radar on a day, in nautical miles; 0 where it has none yet. */
export function baseRadarNmi(data: GameData, baseId: string, time: SimTime): number {
  const warning = data.bases[baseId]?.airWarning
  return warning && timeOfDate(warning.from) <= time ? warning.rangeNmi : 0
}
