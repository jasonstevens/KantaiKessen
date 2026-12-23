import type { ShipType } from '../data/schema.ts'
import type { Side } from '../unit/taskForce.ts'
import type { Light } from '../world/sky.ts'
import type { Weather } from '../world/weather.ts'

/**
 * How far off a lookout sights a ship. By day it is geometry and the air: her masts show over the horizon first,
 * then her upperworks, and nothing shows further than the visibility. At night it is the eye: a range for a
 * cruiser on a clear dark night, more for a larger ship, more under a moon, and more for a navy trained and
 * equipped to fight at night.
 */

/** How well a ship can be made out: that something is there, what types, which ships. */
export type ContactLevel = 'classified' | 'detected' | 'identified'

export const LEVEL_RANK: Record<ContactLevel, number> = { detected: 1, classified: 2, identified: 3 }

export interface SightingRanges {
  /** Nautical miles within which the target is seen at all, its types are told, and its ships are known. */
  detected: number
  classified: number
  identified: number
}

interface Profile {
  /** The height of her highest lookout position above the water, and of her mastheads, in metres. */
  lookoutM: number
  mastheadM: number
  /** How large she looms at night, a cruiser being 1. */
  nightSize: number
}

/**
 * What a ship of each type shows and sees from. Heights are typical of the type, not of each class: a class's own
 * are not in its data yet. One per line, in name order.
 */
const PROFILES: Record<ShipType, Profile> = {
  armedMerchantCruiser: { lookoutM: 18, mastheadM: 30, nightSize: 0.95 },
  battlecruiser: { lookoutM: 33, mastheadM: 45, nightSize: 1.3 },
  battleship: { lookoutM: 35, mastheadM: 45, nightSize: 1.35 },
  cargoShip: { lookoutM: 15, mastheadM: 28, nightSize: 0.9 },
  destroyer: { lookoutM: 14, mastheadM: 24, nightSize: 0.6 },
  escort: { lookoutM: 11, mastheadM: 20, nightSize: 0.5 },
  escortCarrier: { lookoutM: 18, mastheadM: 28, nightSize: 1.1 },
  fleetCarrier: { lookoutM: 26, mastheadM: 38, nightSize: 1.4 },
  heavyCruiser: { lookoutM: 28, mastheadM: 38, nightSize: 1 },
  lightCarrier: { lookoutM: 18, mastheadM: 26, nightSize: 1.15 },
  lightCruiser: { lookoutM: 22, mastheadM: 32, nightSize: 0.85 },
  minelayer: { lookoutM: 12, mastheadM: 22, nightSize: 0.6 },
  oiler: { lookoutM: 15, mastheadM: 28, nightSize: 0.95 },
  repairShip: { lookoutM: 15, mastheadM: 28, nightSize: 0.9 },
  seaplaneCarrier: { lookoutM: 18, mastheadM: 30, nightSize: 1 },
  seaplaneTender: { lookoutM: 16, mastheadM: 28, nightSize: 0.9 },
  submarine: { lookoutM: 6, mastheadM: 9, nightSize: 0.15 },
  tender: { lookoutM: 15, mastheadM: 28, nightSize: 0.9 },
  transport: { lookoutM: 16, mastheadM: 30, nightSize: 0.95 },
}

/** A lookout post ashore: a signal station or a hill above the anchorage. */
export const BASE_LOOKOUT_M = 30

export function lookoutHeightM(type: ShipType): number {
  return PROFILES[type].lookoutM
}

/** The distance to the sea horizon from a height, in nautical miles, with the usual allowance for refraction. */
export function horizonNmi(heightM: number): number {
  return 2.08 * Math.sqrt(heightM)
}

/**
 * The range at which Japanese lookouts made out a cruiser on a clear, dark night in 1942, in nautical miles: at Savo
 * Island Chokai's sighted the Allied cruisers at about 12,500 metres.
 */
export const NIGHT_CRUISER_NMI = 6.7

/**
 * How a navy's lookouts and night glasses compare at night. Japan's were trained and equipped for night action;
 * the Allies' in 1942 sighted at well under half the range. It becomes each navy's rating by date in `crews/`.
 */
export const NIGHT_LOOKOUT: Record<Side, number> = { allies: 0.45, japan: 1 }

/** A full moon high in a clear sky about doubles the range at which a ship is seen. */
export const MOONLIGHT_GAIN = 1

/** A ship's types are told at this share of the range she is first seen at night, and her identity at this. */
export const NIGHT_CLASSIFIED = 0.6
export const NIGHT_IDENTIFIED = 0.35
/** By day a ship is known for what she is at this share of the range her types are told. */
const DAY_IDENTIFIED = 0.6
/** Her upperworks, which tell her type, stand at about this share of her masthead height. */
const UPPERWORKS = 0.35

/** The ranges at which a lookout at a height sights a ship of a type. */
export function sightingRanges(lookoutM: number, observer: Side, target: ShipType, light: Light, weather: Weather): SightingRanges {
  const profile = PROFILES[target]
  const dayDetected = Math.min(weather.visibilityNmi, horizonNmi(lookoutM) + horizonNmi(profile.mastheadM))
  const dayClassified = Math.min(weather.visibilityNmi * 0.8, horizonNmi(lookoutM) + horizonNmi(profile.mastheadM * UPPERWORKS))
  const moonlight = light.moonlight * (1 - 0.8 * weather.cloud)
  const nightDetected = Math.min(weather.visibilityNmi, NIGHT_CRUISER_NMI * profile.nightSize * NIGHT_LOOKOUT[observer] * (1 + MOONLIGHT_GAIN * moonlight))
  const mix = (night: number, day: number): number => night + (day - night) * light.daylight
  return {
    detected: mix(nightDetected, dayDetected),
    classified: mix(nightDetected * NIGHT_CLASSIFIED, dayClassified),
    identified: mix(nightDetected * NIGHT_IDENTIFIED, dayClassified * DAY_IDENTIFIED),
  }
}

/** How much of a radar set's range against a large ship it has against a ship of a type. One per line, in name order. */
const RADAR_SIZE: Record<ShipType, number> = {
  armedMerchantCruiser: 0.8,
  battlecruiser: 1,
  battleship: 1,
  cargoShip: 0.75,
  destroyer: 0.55,
  escort: 0.45,
  escortCarrier: 0.9,
  fleetCarrier: 1,
  heavyCruiser: 0.85,
  lightCarrier: 0.9,
  lightCruiser: 0.75,
  minelayer: 0.5,
  oiler: 0.8,
  repairShip: 0.75,
  seaplaneCarrier: 0.85,
  seaplaneTender: 0.75,
  submarine: 0.25,
  tender: 0.75,
  transport: 0.8,
}

/** The range at which a radar set with a range against a large ship finds a ship of a type. */
export function radarRangeNmi(largeShipRangeNmi: number, target: ShipType): number {
  return largeShipRangeNmi * RADAR_SIZE[target]
}
