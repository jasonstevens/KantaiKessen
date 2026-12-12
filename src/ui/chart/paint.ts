import { timeOfDate } from '../../sim/data/check.ts'
import type { Navy, ShipType } from '../../sim/data/schema.ts'

/**
 * What a ship was painted, as she shows from above: mostly deck. Each navy's by the kind of ship and the date
 * (`doc/data/sources.md`, "Paint"). The colours are screen approximations of the paints named, from memory and
 * to be checked against a second source; they are not measured chips.
 */
export interface Paint {
  /** Her weather deck. */
  deck: string
  /** Turrets, bridge, deckhouses and mounts: her vertical paint. */
  upper: string
  /** A carrier's flight deck. */
  flight: string
  /** Linoleum on a steel deck. Only Japanese records lay it; another navy's is her steel deck's paint. */
  linoleum: string
  /** Lines drawn on the deck: lifts, tubes, catapults, hatches. */
  trim: string
  /** Aircraft on a carrier's deck. */
  aircraft: string
}

const MERCHANT: ReadonlySet<ShipType> = new Set(['armedMerchantCruiser', 'cargoShip', 'oiler', 'repairShip', 'seaplaneTender', 'tender', 'transport'])
const CAPITAL: ReadonlySet<ShipType> = new Set(['battlecruiser', 'battleship'])
const CRUISER: ReadonlySet<ShipType> = new Set(['heavyCruiser', 'lightCruiser'])

/** The paints, by the name they went by. One per line, in name order. */
const COLOUR = {
  /** Royal Navy Admiralty Pattern 507B, medium grey: the Eastern Fleet and the Australian and New Zealand ships. */
  admiralty507B: '#6f7780',
  /** Scrubbed teak or pine planking, weathered at sea. */
  bleachedWood: '#a99b7d',
  /** A submarine's black: US boats in Measure 9, and the upper works of the others'. */
  boatBlack: '#232629',
  /** Canvas hatch covers. */
  canvas: '#b3a585',
  /** US Navy Deck Blue 20-B, on every deck, wood or steel, from 1941. */
  deckBlue20B: '#44525e',
  /** Netherlands light grey, the East Indies squadron. */
  dutchGrey: '#8a9195',
  /** US Navy Flight Deck Stain 21. */
  flightDeckStain21: '#4a5762',
  /** Kriegsmarine Hellgrau 50, the light grey of the German ships' upperworks. */
  hellgrau50: '#a3a7a8',
  /** Japanese carriers' late-war deck camouflage green. */
  ijnDeckGreen: '#4c5a40',
  /** The grey of the Japanese naval arsenals (Kure, Sasebo, Yokosuka, Maizuru: near enough alike at this size). */
  ijnGrey: '#5f6468',
  /** The brown linoleum of Japanese cruisers' and destroyers' decks. */
  ijnLinoleum: '#7b4a33',
  /** Unpainted Japanese cypress planking: battleships' decks and carriers' flight decks. */
  ijnPlanking: '#a8946c',
  /** A merchant ship's wartime grey. */
  merchantGrey: '#70757a',
  /** A merchant ship's steel deck, worn. */
  merchantDeck: '#6a6259',
  /** US Navy Dark Gray 5-D, Measure 1: the Pacific Fleet in December 1941. */
  usDarkGray5D: '#4d5257',
  /** US Navy Navy Blue 5-N, Measure 21: from mid-1942. */
  usNavyBlue5N: '#3f4a5a',
  /** US Navy Sea Blue 5-S, Measure 11: early 1942. */
  usSeaBlue5S: '#4f5d6a',
  /** A steel deck painted dark grey: British destroyers, escorts and flight decks. */
  steelDeck: '#50565c',
} as const

const US_SEA_BLUE_FROM = timeOfDate('1942-02-01')
const US_NAVY_BLUE_FROM = timeOfDate('1942-07-01')
const IJN_DECK_GREEN_FROM = timeOfDate('1944-07-01')

const LIGHT_TRIM = 'rgba(255, 255, 255, 0.55)'
const DARK_TRIM = 'rgba(20, 24, 28, 0.6)'

/** A ship's paint on a day. */
export function paintOf(navy: Navy, type: ShipType, time: number): Paint {
  if (MERCHANT.has(type)) return { deck: COLOUR.merchantDeck, upper: COLOUR.merchantGrey, flight: COLOUR.merchantDeck, linoleum: COLOUR.merchantDeck, trim: COLOUR.canvas, aircraft: '#c9cdd0' }
  if (navy === 'unitedStates') {
    if (type === 'submarine') return { deck: COLOUR.boatBlack, upper: '#34383c', flight: COLOUR.boatBlack, linoleum: COLOUR.boatBlack, trim: LIGHT_TRIM, aircraft: '#c9cdd0' }
    const upper = time >= US_NAVY_BLUE_FROM ? COLOUR.usNavyBlue5N : time >= US_SEA_BLUE_FROM ? COLOUR.usSeaBlue5S : COLOUR.usDarkGray5D
    // Aircraft in blue-grey over light grey, and from 1943 sea blue: light enough either way to stand off the deck.
    return { deck: COLOUR.deckBlue20B, upper: lighter(upper), flight: COLOUR.flightDeckStain21, linoleum: COLOUR.deckBlue20B, trim: LIGHT_TRIM, aircraft: '#8fa0ad' }
  }
  if (navy === 'japan') {
    if (type === 'submarine') return { deck: '#3a3d40', upper: COLOUR.boatBlack, flight: '#3a3d40', linoleum: '#3a3d40', trim: LIGHT_TRIM, aircraft: '#c9cdd0' }
    const deck = CAPITAL.has(type) ? COLOUR.ijnPlanking : type === 'fleetCarrier' || type === 'lightCarrier' || type === 'escortCarrier' ? COLOUR.ijnGrey : COLOUR.ijnLinoleum
    return { deck, upper: COLOUR.ijnGrey, flight: time >= IJN_DECK_GREEN_FROM ? COLOUR.ijnDeckGreen : COLOUR.ijnPlanking, linoleum: COLOUR.ijnLinoleum, trim: DARK_TRIM, aircraft: '#d6d6c8' }
  }
  if (type === 'submarine') return { deck: '#33373a', upper: COLOUR.boatBlack, flight: '#33373a', linoleum: '#33373a', trim: LIGHT_TRIM, aircraft: '#c9cdd0' }
  const upper = navy === 'netherlands' ? COLOUR.dutchGrey : navy === 'germany' ? COLOUR.hellgrau50 : COLOUR.admiralty507B
  const planked = CAPITAL.has(type) || CRUISER.has(type)
  return { deck: planked ? COLOUR.bleachedWood : COLOUR.steelDeck, upper, flight: COLOUR.steelDeck, linoleum: COLOUR.steelDeck, trim: planked ? DARK_TRIM : LIGHT_TRIM, aircraft: '#8d9488' }
}

/** A paint a little lighter, for upperworks that would otherwise be lost against a deck of nearly the same colour. */
function lighter(hex: string): string {
  const part = (from: number): number => Math.min(255, Math.round(parseInt(hex.slice(from, from + 2), 16) * 1.3 + 14))
  return `#${[part(1), part(3), part(5)].map(each => each.toString(16).padStart(2, '0')).join('')}`
}
