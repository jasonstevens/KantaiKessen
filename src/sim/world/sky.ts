import type { SimTime } from '../core/clock.ts'
import type { Position } from './geometry.ts'

/**
 * The sun and moon for a time and place, by the Astronomical Almanac's low-precision formulae: the sun to about a
 * hundredth of a degree and the moon to about a third, which is finer than anything here needs. Nothing is
 * generated: the night of a historical battle is as dark as it was.
 */

const RADIANS = Math.PI / 180
const sin = (degrees: number): number => Math.sin(degrees * RADIANS)
const cos = (degrees: number): number => Math.cos(degrees * RADIANS)

/** Days from noon GMT on 1 January 2000, the almanac's epoch. `SimTime` is seconds from the start of 1970. */
function daysFromEpoch(time: SimTime): number {
  return time / 86400 + 2440587.5 - 2451545
}

interface Equatorial {
  rightAscension: number
  declination: number
}

/** A body's height above the horizon in degrees, from where it is among the stars. */
function altitude(body: Equatorial, days: number, at: Position): number {
  const siderealTime = 280.46061837 + 360.98564736629 * days + at.lon
  const hourAngle = siderealTime - body.rightAscension
  return Math.asin(sin(at.lat) * sin(body.declination) + cos(at.lat) * cos(body.declination) * cos(hourAngle)) / RADIANS
}

function fromEcliptic(longitude: number, latitude: number, obliquity: number): Equatorial {
  return {
    rightAscension: Math.atan2(sin(longitude) * cos(obliquity) - Math.tan(latitude * RADIANS) * sin(obliquity), cos(longitude)) / RADIANS,
    declination: Math.asin(sin(latitude) * cos(obliquity) + cos(latitude) * sin(obliquity) * sin(longitude)) / RADIANS,
  }
}

function sunLongitude(days: number): number {
  const anomaly = 357.528 + 0.9856003 * days
  return 280.46 + 0.9856474 * days + 1.915 * sin(anomaly) + 0.02 * sin(2 * anomaly)
}

function moonEcliptic(days: number): { longitude: number; latitude: number } {
  const t = days / 36525
  return {
    longitude:
      218.32 + 481267.881 * t + 6.29 * sin(135 + 477198.87 * t) - 1.27 * sin(259.3 - 413335.36 * t) + 0.66 * sin(235.7 + 890534.22 * t) +
      0.21 * sin(269.9 + 954397.74 * t) - 0.19 * sin(357.5 + 35999.05 * t) - 0.11 * sin(186.5 + 966404.03 * t),
    latitude: 5.13 * sin(93.3 + 483202.02 * t) + 0.28 * sin(228.2 + 960400.89 * t) - 0.28 * sin(318.3 + 6003.15 * t) - 0.17 * sin(217.6 - 407332.21 * t),
  }
}

/** The sun's height above the horizon, in degrees; negative when it is below. */
export function sunAltitude(time: SimTime, at: Position): number {
  const days = daysFromEpoch(time)
  return altitude(fromEcliptic(sunLongitude(days), 0, 23.439 - 0.0000004 * days), days, at)
}

/** Where the sun is overhead at a time: the middle of the Earth's day side. */
export function sunOverhead(time: SimTime): Position {
  const days = daysFromEpoch(time)
  const sun = fromEcliptic(sunLongitude(days), 0, 23.439 - 0.0000004 * days)
  const lon = sun.rightAscension - (280.46061837 + 360.98564736629 * days)
  return { lat: sun.declination, lon: ((((lon + 180) % 360) + 360) % 360) - 180 }
}

/** Where the moon is overhead at a time, seen from the Earth's centre. */
export function moonOverhead(time: SimTime): Position {
  const days = daysFromEpoch(time)
  const { longitude, latitude } = moonEcliptic(days)
  const body = fromEcliptic(longitude, latitude, 23.439 - 0.0000004 * days)
  const lon = body.rightAscension - (280.46061837 + 360.98564736629 * days)
  return { lat: body.declination, lon: ((((lon + 180) % 360) + 360) % 360) - 180 }
}

/** The moon's height above the horizon in degrees, as seen from the surface, and how much of its face is lit, 0 to 1. */
export function moon(time: SimTime, at: Position): { altitude: number; fraction: number } {
  const days = daysFromEpoch(time)
  const { longitude, latitude } = moonEcliptic(days)
  const fromCentre = altitude(fromEcliptic(longitude, latitude, 23.439 - 0.0000004 * days), days, at)
  // The moon is near enough for the observer's place on the Earth to lower it by up to a degree.
  const seen = fromCentre - 0.95 * cos(fromCentre)
  const elongation = Math.acos(cos(latitude) * cos(longitude - sunLongitude(days)))
  return { altitude: seen, fraction: (1 - Math.cos(elongation)) / 2 }
}

export type LightLevel = 'day' | 'night' | 'twilight'

/** The sun is counted as up from here: its upper edge on the horizon, with refraction. */
const SUNRISE_ALTITUDE = -0.83
/** Below this the sky gives no light: the end of nautical twilight, when the horizon can no longer be seen. */
const DARK_ALTITUDE = -12

export interface Light {
  level: LightLevel
  /** 1 by day, 0 at night, and between through twilight. */
  daylight: number
  /** The moon's light on the sea at night, before cloud: 0 with none up, 1 under a full moon high in the sky. */
  moonlight: number
  moonFraction: number
  moonUp: boolean
}

/** How light it is at a time and place. */
export function lightAt(time: SimTime, at: Position): Light {
  const sun = sunAltitude(time, at)
  const { altitude: moonAltitude, fraction } = moon(time, at)
  const daylight = Math.min(1, Math.max(0, (sun - DARK_ALTITUDE) / (SUNRISE_ALTITUDE - DARK_ALTITUDE)))
  const moonUp = moonAltitude > 0
  return {
    level: daylight >= 1 ? 'day' : daylight <= 0 ? 'night' : 'twilight',
    daylight,
    // A low moon lights the sea less than a high one, and a crescent far less than its lit share of the disc.
    moonlight: moonUp ? fraction ** 1.5 * Math.min(1, sin(moonAltitude) * 2) : 0,
    moonFraction: fraction,
    moonUp,
  }
}
