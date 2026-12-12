import type { SimTime } from '../core/clock.ts'
import { CHART_NORTH, CHART_WEST } from './extent.ts'
import { LAND_COVER_BASE64 } from './landCover.ts'

/**
 * The climate the weather's systems move over (`doc/simulation/weather.md`): the seasons, the sea-level pressure of
 * the semi-permanent highs and lows, where the equatorial trough lies, how warm the sea is, and where fog and stratus
 * lie. Each figure is a rounded reading of the published climatology named beside it (`doc/data/sources.md`,
 * "Weather"). Places are in chart longitude (15 to 294, `extent.ts`).
 */

export const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))

export function smooth(low: number, high: number, value: number): number {
  const t = clamp((value - low) / (high - low), 0, 1)
  return t * t * (3 - 2 * t)
}

/** A bell over a place: 1 at its centre, falling off over so many degrees of latitude and of longitude. */
export function bell(lat: number, lon: number, centreLat: number, centreLon: number, spreadLat: number, spreadLon: number): number {
  const y = (lat - centreLat) / spreadLat
  const x = (lon - centreLon) / spreadLon
  return Math.exp(-0.5 * (x * x + y * y))
}

const YEAR_DAYS = 365.2422

/** How far through the year a time is, 0 at the start of January to 1 at its end. */
export function yearPhase(time: SimTime): number {
  const days = time / 86400
  return (((days % YEAR_DAYS) + YEAR_DAYS) % YEAR_DAYS) / YEAR_DAYS
}

/** The northern summer: 0 in mid-January, 1 in mid-July, the southern winter with it. */
export function northernSummer(time: SimTime): number {
  return 0.5 - 0.5 * Math.cos(2 * Math.PI * (yearPhase(time) - 0.04))
}

/** A figure for each month, read smoothly between the months' middles. */
export function monthly(values: readonly number[], time: SimTime): number {
  const at = yearPhase(time) * 12 - 0.5
  const from = Math.floor(at)
  const t = at - from
  const a = values[((from % 12) + 12) % 12] as number
  const b = values[(((from + 1) % 12) + 12) % 12] as number
  return a + (b - a) * t
}

/**
 * The latitude of the equatorial trough (the ITCZ, and the monsoon trough west of about 150°E) at a longitude and
 * season: over the Indian Ocean and the western Pacific it swings from about 10°S in January to 20°N in July; over the
 * central and eastern Pacific it stays north of the equator, 5° to 12°N.
 */
export function troughLat(lon: number, summer: number): number {
  const west = -10 + 30 * summer
  const central = 5 + 5 * summer
  const east = 4 + 8 * summer
  const toCentral = smooth(140, 168, lon)
  const toEast = smooth(248, 262, lon)
  return west + (central - west) * toCentral + (east - central) * toEast
}

/**
 * Sea-level pressure, in hectopascals, as the season has it with no weather system about: the subtropical highs, the
 * Aleutian low of the winter, the Siberian high and the Asian summer low that drive the monsoons, the circumpolar
 * trough beyond 55°S and the equatorial trough.
 */
export function basePressure(lat: number, lon: number, summer: number): number {
  const winter = 1 - summer
  let pressure = 1013
  // The subtropical ridges, and the troughs poleward of them.
  pressure += 5 * Math.exp(-0.5 * ((lat - (28 + 6 * summer)) / 9) ** 2)
  pressure += 7 * Math.exp(-0.5 * ((lat + (28 + 6 * winter)) / 9) ** 2)
  pressure -= 26 * Math.exp(-0.5 * ((lat + 64) / 10) ** 2)
  pressure -= 4 * Math.exp(-0.5 * ((lat - 60) / 8) ** 2)
  pressure -= 3 * Math.exp(-0.5 * ((lat - troughLat(lon, summer)) / 5) ** 2)
  // The North Pacific high, strongest and furthest north in summer.
  pressure += (5 + 7 * summer) * bell(lat, lon, 32 + 6 * summer, 215, 9, 30)
  // The Aleutian low of the winter.
  pressure -= (2 + 14 * winter) * bell(lat, lon, 52, 185, 8, 24)
  // The Siberian high of the winter and the Asian summer low: the monsoons' engines.
  pressure += 22 * winter * bell(lat, lon, 50, 100, 10, 20)
  pressure -= 12 * summer * bell(lat, lon, 28, 72, 9, 24)
  pressure -= 5 * summer * bell(lat, lon, 26, 108, 8, 14)
  // The Mascarene and South Pacific highs, and Australia's winter high and summer heat low.
  pressure += (5 + 5 * summer) * bell(lat, lon, -30, 65, 8, 25)
  pressure += (6 + 3 * summer) * bell(lat, lon, -30, 265, 9, 25)
  pressure += 6 * summer * bell(lat, lon, -28, 135, 8, 15)
  pressure -= 6 * winter * bell(lat, lon, -20, 130, 7, 12)
  // North America: the summer heat low of the south-west and the winter high of the Great Basin.
  pressure -= 5 * summer * bell(lat, lon, 32, 247, 6, 10)
  pressure += 6 * winter * bell(lat, lon, 40, 245, 6, 10)
  return pressure
}

/** How cloudy a place is with no weather system about: trade cumulus, the subtropical highs' clear skies, the cloudy high latitudes. */
export function baseCloud(lat: number): number {
  const latitude = Math.abs(lat)
  const highs = Math.exp(-0.5 * ((latitude - 27) / 7) ** 2)
  const poleward = smooth(38, 58, latitude)
  return clamp(0.3 - 0.2 * highs + 0.35 * poleward, 0, 1)
}

/** How strongly the monsoon rains: the south-west monsoon over South and South-East Asia in the northern summer, and Australia's in the southern. */
export function monsoon(lat: number, lon: number, summer: number): number {
  const asia = Math.max(bell(lat, lon, 15, 88, 7, 12), bell(lat, lon, 16, 66, 6, 8) * 0.8, bell(lat, lon, 15, 115, 7, 10)) * smooth(0.55, 0.85, summer)
  const australia = bell(lat, lon, -11, 132, 6, 15) * smooth(0.55, 0.85, 1 - summer)
  return Math.max(asia, australia)
}

/**
 * Where the stratus and stratocumulus decks lie over the cold currents off west coasts, and how strong: off
 * California in the summer, off Peru and Chile all the year and most in the southern winter, and weaker off Western
 * Australia and Namibia.
 */
export function stratusDeck(lat: number, lon: number, summer: number): number {
  const california = bell(lat, lon, 28, 233, 7, 10) * (0.35 + 0.65 * summer)
  const peru = bell(lat, lon, -18, 276, 9, 10) * (0.7 + 0.3 * summer)
  const australia = bell(lat, lon, -28, 108, 6, 7) * 0.4
  const namibia = bell(lat, lon, -20, 15, 7, 6) * 0.8
  return Math.max(california, peru, australia, namibia)
}

/**
 * The chance of sea fog with the wind off warmer water, before the day's weather decides: over the Oyashio off the
 * Kurils and Hokkaido and on to the Aleutians in summer (fog on a third or more of July's observations), the Yellow Sea
 * in spring and early summer, the coast of California in summer, and a little off Peru and in the far south.
 */
export function fogClimate(lat: number, lon: number, summer: number): number {
  const kurils = bell(lat, lon, 47, 156, 6, 18) * 0.6 * smooth(0.35, 0.9, summer)
  const aleutians = bell(lat, lon, 53, 185, 5, 16) * 0.45 * smooth(0.4, 0.95, summer)
  const yellowSea = bell(lat, lon, 36, 123, 3, 4) * 0.3 * smooth(0.25, 0.7, summer) * (1 - smooth(0.85, 1, summer))
  const california = bell(lat, lon, 36, 237, 4, 4) * 0.3 * smooth(0.4, 0.9, summer)
  const peru = bell(lat, lon, -14, 282, 6, 4) * 0.12
  const south = Math.exp(-0.5 * ((lat + 50) / 5) ** 2) * 0.06 * (1 - summer)
  return Math.max(kurils, aleutians, yellowSea, california, peru, south)
}

/**
 * How warm the sea is for a tropical storm, 1 where it is well over 26.5°C and 0 where it is too cool to feed one:
 * warm to about 25° from the equator, and further towards the pole in each hemisphere's late summer, furthest over the
 * Kuroshio and the western Pacific warm pool.
 */
export function warmSea(lat: number, lon: number, summer: number): number {
  const north = lat >= 0
  const late = north ? smooth(0.3, 0.9, summer) : smooth(0.3, 0.9, 1 - summer)
  const western = north ? smooth(225, 150, lon) : smooth(280, 200, lon)
  const edge = 20 + 7 * late + 4 * western
  return 1 - smooth(edge - 3, edge + 4, Math.abs(lat))
}

const LAND_COLS = 279
const LAND_ROWS = 130
let landCover: Uint8Array | undefined

function decode(text: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  const bytes = new Uint8Array(Math.floor((text.replace(/=+$/, '').length * 3) / 4))
  let at = 0
  let bits = 0
  let value = 0
  for (const character of text) {
    if (character === '=') break
    value = (value << 6) | alphabet.indexOf(character)
    bits += 6
    if (bits >= 8) {
      bits -= 8
      bytes[at++] = (value >> bits) & 255
    }
  }
  return bytes
}

/** How much of the degree about a place is land, 0 to 1 (`landCover.ts`); 0 off the chart. */
export function landShare(lat: number, lon: number): number {
  landCover ??= decode(LAND_COVER_BASE64)
  const col = Math.floor(lon - CHART_WEST)
  const row = Math.floor(CHART_NORTH - lat)
  if (col < 0 || col >= LAND_COLS || row < 0 || row >= LAND_ROWS) return 0
  return (landCover[row * LAND_COLS + col] as number) / 255
}
