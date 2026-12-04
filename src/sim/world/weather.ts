import type { SimTime } from '../core/clock.ts'
import type { Position } from './geometry.ts'

/**
 * The weather at a time and place. For now it is generated: smooth fields made from the war's seed, shaped by a
 * rough climate (trade winds and showers in the tropics, westerlies, cloud and fog in high latitudes). It stands in
 * for the war's recorded weather, which replaces it (`doc/simulation/weather.md`, `doc/build-order.md`). It is a
 * function of the seed, time and place alone, so nothing of it is kept in the state, and it doesn't depend on what
 * the fleets do.
 */
export interface Weather {
  /** How much of the sky is covered, 0 to 1. */
  cloud: number
  /** How far a ship can be seen through the air by day, in nautical miles. */
  visibilityNmi: number
  rain: boolean
  fog: boolean
  windKnots: number
  /** The direction the wind blows from, in degrees true. */
  windFrom: number
  /** The Douglas sea state, 0 (calm) to 9. */
  seaState: number
}

/** A weather system is about this far across, and lasts about this long. */
const SYSTEM_DEGREES = 12
const SYSTEM_HOURS = 36
/** Squalls and fog banks are smaller and shorter-lived. */
const PATCH_DEGREES = 2.5
const PATCH_HOURS = 6

function hash(seed: number, x: number, y: number, z: number, field: number): number {
  let h = (seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(field, 1274126177)) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0
  h = (h ^ (h >>> 16)) >>> 0
  return h / 4294967296
}

const ease = (t: number): number => t * t * (3 - 2 * t)

/** A smooth field from 0 to 1 over place and time: the same seed, field, place and time always give the same value. */
function field(seed: number, id: number, at: Position, time: SimTime, degrees: number, hours: number): number {
  // Longitude from 0 to 360, so the field has no seam at the date line, which the chart is centred on.
  const x = (((at.lon % 360) + 360) % 360) / degrees
  const y = (at.lat + 90) / degrees
  const z = time / 3600 / hours
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const z0 = Math.floor(z)
  const fx = ease(x - x0)
  const fy = ease(y - y0)
  const fz = ease(z - z0)
  let value = 0
  for (let dz = 0; dz <= 1; dz++) {
    for (let dy = 0; dy <= 1; dy++) {
      for (let dx = 0; dx <= 1; dx++) {
        const weight = (dx ? fx : 1 - fx) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz)
        value += weight * hash(seed, x0 + dx, y0 + dy, z0 + dz, id)
      }
    }
  }
  return value
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

/** The Douglas sea state a steady wind raises on the open ocean. */
function seaStateFor(windKnots: number): number {
  const upTo = [1, 4, 7, 11, 17, 22, 28, 34, 48]
  const state = upTo.findIndex(knots => windKnots < knots)
  return state === -1 ? 9 : state
}

export function weatherAt(seed: number, time: SimTime, at: Position): Weather {
  const latitude = Math.abs(at.lat)
  // Cloudier towards the poles, and in the doldrums near the equator.
  const cloudiness = 0.35 + 0.3 * clamp((latitude - 30) / 25, 0, 1) + 0.15 * clamp(1 - latitude / 8, 0, 1)
  const system = field(seed, 1, at, time, SYSTEM_DEGREES, SYSTEM_HOURS)
  const cloud = clamp(cloudiness + (system - 0.5) * 1.3, 0, 1)

  const patch = field(seed, 2, at, time, PATCH_DEGREES, PATCH_HOURS)
  const rain = cloud > 0.62 && patch > 0.55
  // Fog where warm air meets cold water: the Aleutians, the Kuriles and the northern approaches to Japan.
  const fog = at.lat > 40 && field(seed, 3, at, time, PATCH_DEGREES * 2, PATCH_HOURS * 2) > 0.72 - 0.15 * clamp((at.lat - 40) / 15, 0, 1)

  // The trades blow from the east between about 5° and 25°, the westerlies beyond 35°; between and at the equator the wind is light.
  const trades = clamp(1 - Math.abs(latitude - 15) / 12, 0, 1)
  const westerlies = clamp((latitude - 32) / 10, 0, 1)
  const gust = field(seed, 4, at, time, SYSTEM_DEGREES, SYSTEM_HOURS)
  const windKnots = Math.round(4 + 11 * trades + 14 * westerlies + (gust - 0.4) * 22 * (0.5 + westerlies) + (rain ? 6 : 0))
  const prevailing = westerlies > trades ? 270 : at.lat >= 0 ? 60 : 120
  const windFrom = (prevailing + (field(seed, 5, at, time, SYSTEM_DEGREES, SYSTEM_HOURS) - 0.5) * 140 + 360) % 360

  const clear = 14 + 10 * field(seed, 6, at, time, SYSTEM_DEGREES, SYSTEM_HOURS)
  const visibilityNmi = fog ? 0.3 + 2.5 * patch : rain ? 1 + 5 * (1 - patch) / 0.4 * 0.6 : clear * (1 - 0.25 * clamp((cloud - 0.8) / 0.2, 0, 1))
  return { cloud, visibilityNmi: Math.round(visibilityNmi * 10) / 10, rain, fog, windKnots: Math.max(0, windKnots), windFrom: Math.round(windFrom), seaState: seaStateFor(Math.max(0, windKnots)) }
}
