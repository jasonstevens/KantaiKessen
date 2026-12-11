import type { OffPlan, Point, ShipRecord } from '../record.ts'
import { type CarrierFigures, carrierFromRecord } from './carrierFromRecord.ts'
import { unryu } from './unryu.ts'

/**
 * What Soryu and Hiryu share, so a correction to the deck or hull applies to both (`soryu.ts`, `hiryu.ts`). Hiryu
 * was laid down to Soryu's design and changed after the Tomozuru and Fourth Fleet incidents; the two are one design
 * with these differences, as the record has them (Chesneau, *Aircraft Carriers of the World* (1995), pp. 165-166;
 * Peattie, *Sunburst* (2001), pp. 239-241; Brown, *WWII Fact Files: Aircraft Carriers* (1977), pp. 18-21;
 * Jentschura, Jung and Mickel (1977), p. 47; navypedia's pages on each, read through the Wayback Machine, 11 December
 * 2026; Wikipedia, "Japanese aircraft carrier Sōryū" and "... Hiryū", which cite those books):
 *
 * The same: the flight deck's length, 216.9 metres, and its outline (parallel to about 62 per cent of her length,
 * then narrowing forward); its height, 12.8 metres above the water in both (Brown); three lifts on the centre line
 * at the same stations; the hangars (171.3 and 142.4 metres); two funnels turned down over the starboard side abaft
 * amidships; six twin 12.7 cm mounts on sponsons, three a side, two forward and one aft (both trials photographs
 * show the two forward sponsons on their side, at about 70 and 78 per cent of her length, as Katsuragi's plate draws
 * them on the Unryu class, built to Hiryu's lines); her length overall, 227.5 and 227.4 metres.
 *
 * What differs: Hiryu's beam, 22.3 metres at the waterline to Soryu's 21.3; her flight deck 27.0 metres wide to
 * Soryu's 26.0 (Peattie; navypedia: "breadth of a flight deck was increased on 1m"); her forecastle raised, her
 * freeboard "increased by one deck" (Chesneau; navypedia); her island to port, abreast the middle lift and
 * standing on the deck's edge ("encroached on the width of the flight deck"), where Soryu's is to starboard well
 * forward, on a sponson outboard of the deck; her funnels, with it, a little further aft and closer together; her
 * lifts wider (fore 16 by 13 metres to 16 by 11.5, middle 12 by 13 to 12 by 11.5, aft 11.8 by 13 to 11.8 by 10);
 * her 25 mm guns seven triple and five twin mounts to Soryu's fourteen twin (not drawn in either: the written
 * record gives no stations for them).
 */

/**
 * The flight deck's starboard half, stern to bow, as the B-17 photograph over Soryu at Midway shows it (`soryu.ts`
 * says how it was corrected and read): half of the deck's width edge to edge, station by station. Hiryu's is this,
 * widened.
 */
const DECK: Point[] = [[0.5, 0], [0.5, 5.27], [4.02, 5.71], [62.04, 5.71], [66.43, 5.25], [75.23, 4.77], [81.82, 4.42], [88.41, 4.04], [93.69, 3.76], [95.84, 3.52], [95.84, 0]]

/** The deck's half breadth amidships, as the photograph shows it: Soryu's recorded 26 metres. */
const HALF = 5.71

/**
 * The hull: the Unryu class's as traced off Katsuragi's plate (`unryu.ts`): the round stern and fine bow the plate
 * draws beyond the flight deck's ends, and her recorded beam between them. Chosen for both because it is the only
 * traced hull of this design's lines (the Unryu class was built to Hiryu's lines, at the same 746 feet), where
 * Soryu's record had the general outline every carrier without a plan is given; its half breadths are scaled to
 * each one's beam.
 */
const UNRYU_HALF = 4.84
const HULL_SOURCE = "the Unryu class's traced hull (`unryu.ts`; built on Hiryu's lines, 746 feet overall, as Soryu's were but for the beam), its breadths scaled to her beam"

/** The lifts' stations, the same in both; each gives its own sizes. */
const LIFT_X = [22, 48, 74] as const

/** The twin 12.7 cm mounts' stations, the same in both, and the same on both sides: one aft, two forward. */
const MOUNTS = [20, 71, 78]

/** The flight deck's height above the water in both: 41 feet, Soryu's trials photograph, Brown's 12.8 metres. */
const DECK_Z = 41

export interface SisterFigures {
  name: string
  lengthFt: number
  /** Her beam at the waterline, in metres. */
  beamM: number
  /** Her flight deck's breadth, in metres; the photograph's outline is widened to it. */
  deckM: number
  /** Her forecastle's height above the water, in feet. */
  sideZ: number
  /** Her lifts' sizes, aft to fore: along her and across her, in metres. */
  lifts: [[number, number], [number, number], [number, number]]
  /** Her own: island, funnels, their sources, and her heights from her own trials photograph. */
  own: Pick<CarrierFigures, 'island' | 'islandY' | 'funnels' | 'broadside' | 'funnelSource' | 'mountSource'>
  /** What the flight deck is: the photograph's own (Soryu), or marked as not hers (Hiryu). */
  deckOffPlan: OffPlan
  /** What every part with no other source is marked with. */
  mark: OffPlan
  /** What else her photograph shows painted on the deck (Soryu's only). */
  lines?: Array<[number, number]>
  asOf: string
}

/** A ship of the class: the shared deck, hull, lifts and mounts, with her own breadths, island, funnels and heights. */
export function soryuClass(ship: SisterFigures): ShipRecord {
  const unit = (ship.lengthFt * 0.3048) / 100
  const widen = ship.deckM / 26
  const half = HALF * widen
  const beam = ship.beamM / 2 / unit
  const deck = DECK.map(([x, y]): Point => [x, Math.round(y * widen * 100) / 100])
  return carrierFromRecord({
    name: ship.name,
    lengthFt: ship.lengthFt,
    beam,
    deck: { from: 0.5, to: 95.8, half, aft: deck[1]![1], fore: deck[deck.length - 2]![1] },
    sideZ: ship.sideZ,
    deckZ: DECK_Z,
    ...ship.own,
    lifts: ship.lifts.map(([along, across], i) => ({ x: LIFT_X[i]!, length: round(along / unit), width: round(across / unit) })),
    mounts: MOUNTS,
    casemates: [],
    photo: { asOf: ship.asOf, deck, deckOffPlan: ship.deckOffPlan, ...(ship.lines ? { lines: ship.lines } : {}) },
    mark: ship.mark,
    hull: { points: unryu.hull.map(([x, y]): Point => [x, round((y * beam) / UNRYU_HALF)]), source: HULL_SOURCE },
  })
}

function round(value: number): number {
  return Math.round(value * 100) / 100
}
