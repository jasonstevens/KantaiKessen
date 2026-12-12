import type { SimTime } from '../core/clock.ts'
import { CHART_EAST, CHART_NORTH, CHART_SOUTH, CHART_WEST } from './extent.ts'
import { landShare, monthly, northernSummer, warmSea } from './climate.ts'
import { hash } from './noise.ts'

/**
 * Tropical cyclones (`doc/simulation/weather.md`): typhoons, hurricanes and cyclones, born in each basin's waters at
 * its published rate by month, deepening over warm sea, steered west and then, most of them, recurving poleward and
 * east, and dying over land or cold water. Like the rest of the weather they are a function of the war's seed and
 * the time: none is the war's own, and none is kept in the state.
 */

/** A basin: where its storms are born, how many each month on average, and how they move. */
interface Basin {
  id: number
  name: string
  /** Where its storms are born. */
  south: number
  north: number
  west: number
  east: number
  /** The average number of tropical storms and stronger born each month, January first. */
  months: readonly number[]
  hemisphere: 1 | -1
  /** Their heading as they form, degrees true, and the spread about it. */
  heading: number
  /** The share that recurve, and the latitude they turn at, in the north of the season and out of it. */
  recurve: number
  turnLat: [number, number]
  /** Their potential strength, against the north-western Pacific's. */
  potential: number
  /**
   * How many disturbances are born for each storm `months` counts: fewer than one in the north-western Pacific, whose
   * counts include the South China Sea's, born apart; more than one where many die on land before they become storms;
   * set so each basin's storms come out at its published rate (`typhoons.test.ts`).
   */
  share: number
}

/**
 * One per line, by id. The numbers each month are from the basins' published climatologies (`doc/data/sources.md`,
 * "Weather"): the north-western Pacific's from the Joint Typhoon Warning Center's counts for 1959 to 2020 (26.7 a
 * year); the others' annual totals from the Climate Prediction Center, the JTWC, Météo-France La Réunion, the Bureau
 * of Meteorology and the RA V Tropical Cyclone Committee, spread over their seasons by their published peaks.
 */
const BASINS: readonly Basin[] = [
  { id: 1, name: 'north-western Pacific', south: 6, north: 20, west: 125, east: 168, months: [0.5, 0.3, 0.5, 0.6, 1.1, 1.7, 3.9, 5.6, 4.8, 4.0, 2.5, 1.2], hemisphere: 1, heading: 290, recurve: 0.6, turnLat: [16, 27], potential: 1, share: 0.84 },
  { id: 2, name: 'South China Sea', south: 10, north: 20, west: 110, east: 120, months: [0, 0, 0, 0.05, 0.2, 0.35, 0.5, 0.6, 0.6, 0.5, 0.3, 0.1], hemisphere: 1, heading: 300, recurve: 0.25, turnLat: [17, 21], potential: 0.8, share: 1.8 },
  { id: 3, name: 'north-eastern Pacific', south: 9, north: 17, west: 250, east: 266, months: [0, 0, 0, 0, 0.6, 2.2, 3.6, 4.1, 3.4, 1.8, 0.3, 0], hemisphere: 1, heading: 288, recurve: 0.2, turnLat: [18, 24], potential: 0.95, share: 1 },
  { id: 4, name: 'Bay of Bengal', south: 8, north: 18, west: 84, east: 95, months: [0.1, 0, 0.05, 0.2, 0.45, 0.3, 0.1, 0.05, 0.25, 0.7, 0.9, 0.45], hemisphere: 1, heading: 320, recurve: 0.4, turnLat: [15, 19], potential: 0.85, share: 1 },
  { id: 5, name: 'Arabian Sea', south: 8, north: 18, west: 60, east: 73, months: [0, 0, 0, 0.1, 0.3, 0.25, 0.05, 0, 0.05, 0.3, 0.4, 0.15], hemisphere: 1, heading: 315, recurve: 0.2, turnLat: [17, 21], potential: 0.8, share: 1 },
  { id: 6, name: 'south-western Indian Ocean', south: -18, north: -8, west: 50, east: 90, months: [2.2, 2.2, 1.6, 0.6, 0.1, 0, 0, 0, 0, 0.1, 0.5, 1.4], hemisphere: -1, heading: 240, recurve: 0.6, turnLat: [16, 22], potential: 0.9, share: 1 },
  { id: 7, name: 'Australian region', south: -18, north: -10, west: 105, east: 160, months: [1.7, 1.8, 1.4, 0.6, 0.1, 0, 0, 0, 0, 0, 0.3, 1.1], hemisphere: -1, heading: 235, recurve: 0.5, turnLat: [16, 22], potential: 0.9, share: 0.88 },
  { id: 8, name: 'South Pacific', south: -18, north: -8, west: 160, east: 220, months: [2.2, 2.4, 1.9, 0.7, 0.1, 0, 0, 0, 0, 0.1, 0.4, 1.2], hemisphere: -1, heading: 210, recurve: 0.75, turnLat: [17, 22], potential: 0.9, share: 0.82 },
  { id: 9, name: 'Gulf of Mexico and the western Caribbean', south: 12, north: 27, west: 262, east: 290, months: [0, 0, 0, 0, 0.05, 0.4, 0.4, 0.7, 1, 0.8, 0.2, 0], hemisphere: 1, heading: 305, recurve: 0.6, turnLat: [24, 29], potential: 0.9, share: 2 },
]

/** A tropical cyclone as it is at a time. */
export interface Typhoon {
  id: string
  basin: string
  lat: number
  /** Chart longitude. */
  lon: number
  /** Its strongest wind, in knots. */
  windKnots: number
  /** The radius of its strongest wind, and of its eye where it has one, in nautical miles. */
  maxWindNmi: number
  eyeNmi: number
  /** How far out its own winds blow at gale force, 34 knots, and how far its cloud reaches. */
  galeNmi: number
  cloudNmi: number
  /** Where it is heading, degrees true, and how fast, in knots. */
  heading: number
  speedKnots: number
  hemisphere: 1 | -1
}

const SLOT_SECONDS = 6 * 3600
const STEP_SECONDS = 3 * 3600
const LONGEST_DAYS = 18
/** A storm is a tropical storm from this wind, and a typhoon from the next. */
export const TROPICAL_STORM_KNOTS = 34
export const TYPHOON_KNOTS = 64

interface Point {
  lat: number
  lon: number
  wind: number
  heading: number
  speed: number
}

interface Track {
  born: SimTime
  points: Point[]
}

const tracks = new Map<string, Track | null>()

/** Its strongest wind's radius: smaller the stronger the storm. */
function maxWindRadius(wind: number, size: number): number {
  return Math.max(10, Math.min(40, (46 - 0.22 * wind) * size))
}

/**
 * Its own wind at a distance from its centre, in knots: rising across the eye to the strongest at the eyewall, then
 * falling away outwards (a modified Rankine vortex).
 */
export function vortexWind(typhoon: Pick<Typhoon, 'maxWindNmi' | 'windKnots'>, nmi: number): number {
  if (nmi <= typhoon.maxWindNmi) return typhoon.windKnots * (nmi / typhoon.maxWindNmi)
  return typhoon.windKnots * (typhoon.maxWindNmi / nmi) ** 0.55
}

function trackOf(seed: number, basin: Basin, slot: number): Track | undefined {
  const key = `${seed}:${basin.id}:${slot}`
  const kept = tracks.get(key)
  if (kept !== undefined) return kept ?? undefined
  if (tracks.size > 4000) tracks.clear()
  const born = slot * SLOT_SECONDS + hash(seed, slot, basin.id, 1, 21) * SLOT_SECONDS
  const perDay = (basin.share * monthly(basin.months, born)) / 30.44
  if (hash(seed, slot, basin.id, 2, 21) >= perDay * (SLOT_SECONDS / 86400)) {
    tracks.set(key, null)
    return undefined
  }
  const u = (n: number): number => hash(seed, slot, basin.id, n, 22)
  const summer = northernSummer(born)
  const season = basin.hemisphere === 1 ? summer : 1 - summer
  // Its potential strength: about three in five storms of the north-western Pacific reach typhoon strength, and a
  // fifth 130 knots and more.
  const potential = Math.max(42, (35 + 120 * u(1) ** 1.3) * basin.potential)
  const recurves = u(2) < basin.recurve
  const turnLat = basin.turnLat[0] + (basin.turnLat[1] - basin.turnLat[0]) * season + (u(3) - 0.5) * 6
  const initialHeading = basin.heading + (u(4) - 0.5) * 30
  const initialSpeed = 8 + 5 * u(5)
  // Born over the sea: the first of a few places hashed in its waters that is.
  let start = { lat: 0, lon: 0 }
  for (let attempt = 0; attempt < 6; attempt++) {
    start = { lat: basin.south + (basin.north - basin.south) * u(6 + 2 * attempt), lon: basin.west + (basin.east - basin.west) * u(7 + 2 * attempt) }
    if (landShare(start.lat, start.lon) < 0.3) break
  }
  const points: Point[] = [{ ...start, wind: 25, heading: initialHeading, speed: initialSpeed }]
  for (let step = 1; step * STEP_SECONDS < LONGEST_DAYS * 86400; step++) {
    const last = points[points.length - 1] as Point
    const latitude = Math.abs(last.lat)
    // Its heading: west-north-west (west-south-west in the south) until, where it recurves, it nears the ridge's
    // latitude and turns poleward and then east, speeding up into the westerlies.
    let heading = initialHeading
    let speed = initialSpeed
    if (recurves) {
      const turn = Math.max(0, Math.min(1, (latitude - (turnLat - 4)) / 9))
      // Clockwise through north to the north-east in the north, anticlockwise through south to the south-east in the south.
      heading = basin.hemisphere === 1 ? initialHeading + (405 - initialHeading) * turn : initialHeading - (initialHeading - 135) * turn
      speed = initialSpeed + 16 * turn * turn
    } else {
      // A straight runner drifts a little poleward as it goes.
      heading = initialHeading + basin.hemisphere * Math.min(15, latitude - Math.abs(points[0]?.lat ?? 0))
    }
    heading = ((heading % 360) + 360) % 360
    const hours = STEP_SECONDS / 3600
    const radians = (heading * Math.PI) / 180
    const lat = last.lat + (speed * Math.cos(radians) * hours) / 60
    const lon = last.lon + (speed * Math.sin(radians) * hours) / (60 * Math.cos((last.lat * Math.PI) / 180))
    // Its strength: it deepens over warm sea by up to 36 knots a day towards its potential, and dies over land within
    // half a day or so, and more slowly over cool water.
    const land = landShare(lat, lon)
    const warm = warmSea(lat, lon, northernSummer(born + step * STEP_SECONDS))
    let wind = last.wind
    if (land > 0.5) wind = 20 + (wind - 20) * Math.exp(-hours / 9)
    else {
      const target = potential * warm
      wind += Math.max(-7, Math.min(4.5, target - wind))
    }
    points.push({ lat, lon, wind, heading, speed })
    const outside = lon < CHART_WEST - 5 || lon > CHART_EAST + 5 || lat > CHART_NORTH || lat < CHART_SOUTH
    if (outside || (wind < 24 && step >= 8)) break
  }
  // A disturbance that never became a tropical storm isn't counted as one: it is no storm at all.
  if (!points.some(point => point.wind >= TROPICAL_STORM_KNOTS)) {
    tracks.set(key, null)
    return undefined
  }
  const track: Track = { born, points }
  tracks.set(key, track)
  return track
}

let kept: { seed: number; time: SimTime; typhoons: Typhoon[] } | undefined

/** Every tropical cyclone there is at a time, from a depression just formed to a dying storm. */
export function typhoonsAt(seed: number, time: SimTime): Typhoon[] {
  if (kept && kept.seed === seed && kept.time === time) return kept.typhoons
  const typhoons: Typhoon[] = []
  for (const basin of BASINS) {
    for (let slot = Math.floor((time - LONGEST_DAYS * 86400) / SLOT_SECONDS) - 1; slot <= Math.floor(time / SLOT_SECONDS); slot++) {
      const track = trackOf(seed, basin, slot)
      if (!track || time < track.born) continue
      const along = (time - track.born) / STEP_SECONDS
      const index = Math.floor(along)
      if (index >= track.points.length - 1) continue
      const t = along - index
      const a = track.points[index] as Point
      const b = track.points[index + 1] as Point
      const wind = a.wind + (b.wind - a.wind) * t
      const size = 0.8 + 0.5 * hash(seed, slot, basin.id, 30, 22)
      const maxWindNmi = maxWindRadius(wind, size)
      typhoons.push({
        id: `${basin.id}-${slot}`,
        basin: basin.name,
        lat: a.lat + (b.lat - a.lat) * t,
        lon: a.lon + (b.lon - a.lon) * t,
        windKnots: wind,
        maxWindNmi,
        eyeNmi: wind >= TYPHOON_KNOTS ? 0.55 * maxWindNmi : 0,
        galeNmi: wind > TROPICAL_STORM_KNOTS ? maxWindNmi * (wind / TROPICAL_STORM_KNOTS) ** (1 / 0.55) : 0,
        cloudNmi: (180 + 2.2 * wind) * size * Math.min(1, wind / 34),
        heading: b.heading,
        speedKnots: b.speed,
        hemisphere: basin.hemisphere,
      })
    }
  }
  kept = { seed, time, typhoons }
  return typhoons
}

/** The basins, for the tests' counts by basin. */
export const BASIN_NAMES: readonly string[] = BASINS.map(basin => basin.name)
