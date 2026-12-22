import { newBase } from '../logistics/supply.ts'
import { shipRecord } from '../data/ships.ts'
import { type BenchForce, benchState } from '../combat/bench.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience, ShipType } from '../data/schema.ts'
import type { SimState, World } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { addFloatplanes } from '../war/scenario.ts'
import { type Position, destination } from '../world/geometry.ts'
import { planStrike } from './planStrike.ts'
import type { FlightTarget, Home } from './types.ts'

/**
 * The air benches (`doc/verification.md`): the forces and air groups of a recorded carrier battle put where they
 * were at dawn, each side's staff left to fly it, and what became of them counted. Used by tests and
 * `scripts/airBench.ts` only; nothing the player can open.
 */
export interface AirBench {
  name: string
  recorded: string
  /** Dawn of the day, GMT. */
  time: number
  hours: number
  forces: BenchForce[]
  /** Bases in it and who holds them. */
  bases: { id: string; side: Side }[]
  groups: { home: Home; side: Side; squadrons: [name: string, aircraft: string, count: number, experience: Experience][] }[]
  /**
   * What each side knew at dawn: a force of the other side's, by name, reported so many hours before the bench opens
   * where it stands at the opening, no better made out than that ships were there, and not held since. Too old to
   * strike on, and what a staff points its search at.
   */
  known?: { side: Side; force: string; hoursOld: number }[]
  /** Reports a side was given in the day by aircraft that are not in the bench: a force of the other side's, where it is so many hours after the opening, its ships made out and its course and speed told. */
  reports?: { side: Side; force: string; hours: number }[]
  /** Strikes already ordered when it opens: each home's squadrons by name with how many go, and where. */
  opening: { home: Home; side: Side; squadrons: [name: string, count: number][]; target: FlightTarget }[]
}

const MIDWAY: Position = { lat: 28.2, lon: -177.37 }
const V: Experience = 'veteran'
const T: Experience = 'trained'
const G: Experience = 'green'

/** One per line, in name order. */
export const AIR_BENCHES: Record<string, AirBench> = {
  coralSea: {
    name: 'Coral Sea, 7 May 1942',
    recorded: 'Shoho sunk; Neosho and Sims sunk, taken for a carrier and a cruiser; neither carrier force found the other',
    // Dawn on the 7th in the Coral Sea (GMT+11).
    time: timeFromGmt(1942, 5, 6, 19, 30),
    hours: 14,
    forces: [
      { side: 'japan', name: 'Carrier Striking Force', position: { lat: -13.3, lon: 158 }, heading: 180, speedKnots: 20, ships: ['shokaku', 'zuikaku', 'myoko', 'haguro', 'ariake', 'yugure', 'shiratsuyu', 'shigure', 'ushio', 'akebono'] },
      { side: 'japan', name: 'Main Force', position: { lat: -10.5, lon: 152.7 }, heading: 150, speedKnots: 16, ships: ['shoho', 'aoba', 'kako', 'kinugasa', 'furutaka', 'sazanami'] },
      { side: 'allies', name: 'Task Force 17', position: { lat: -13.3, lon: 154.6 }, heading: 0, speedKnots: 16, ships: ['yorktown', 'lexington', 'minneapolis', 'new-orleans', 'astoria', 'chester', 'portland', 'phelps', 'dewey', 'aylwin', 'monaghan', 'morris', 'anderson', 'hammann', 'russell'] },
      { side: 'allies', name: 'Support Group', position: { lat: -12.6, lon: 153.3 }, heading: 315, speedKnots: 20, ships: ['australia', 'chicago', 'hobart', 'perkins', 'walke', 'farragut'] },
      { side: 'allies', name: 'Fuelling Group', position: { lat: -16, lon: 158 }, heading: 180, speedKnots: 12, ships: ['neosho', 'sims'] },
    ],
    bases: [{ id: 'port-moresby', side: 'allies' }, { id: 'rabaul', side: 'japan' }, { id: 'tulagi', side: 'japan' }],
    groups: [
      { home: { shipId: 'shokaku' }, side: 'japan', squadrons: [['Shokaku fighter unit', 'a6m2', 18, V], ['Shokaku bomber unit', 'd3a1', 21, V], ['Shokaku attack unit', 'b5n2', 19, V]] },
      { home: { shipId: 'zuikaku' }, side: 'japan', squadrons: [['Zuikaku fighter unit', 'a6m2', 20, V], ['Zuikaku bomber unit', 'd3a1', 22, V], ['Zuikaku attack unit', 'b5n2', 21, V]] },
      { home: { shipId: 'shoho' }, side: 'japan', squadrons: [['Shoho fighter unit', 'a6m2', 8, T], ['Shoho fighter unit (A5M)', 'a5m4', 4, T], ['Shoho attack unit', 'b5n2', 6, T]] },
      { home: { shipId: 'yorktown' }, side: 'allies', squadrons: [['VF-42', 'f4f-3', 17, T], ['VB-5', 'sbd-3', 18, T], ['VS-5', 'sbd-3', 17, T], ['VT-5', 'tbd-1', 13, T]] },
      { home: { shipId: 'lexington' }, side: 'allies', squadrons: [['VF-2', 'f4f-3', 21, T], ['VB-2', 'sbd-3', 18, T], ['VS-2', 'sbd-3', 17, T], ['VT-2', 'tbd-1', 12, T]] },
      { home: { baseId: 'rabaul' }, side: 'japan', squadrons: [['Tainan Air Group', 'a6m2', 18, V], ['4th Air Group', 'g4m1', 18, T], ['Genzan Air Group', 'g3m2', 18, T]] },
      { home: { baseId: 'tulagi' }, side: 'japan', squadrons: [['Yokohama Air Group', 'h6k4', 6, T]] },
      { home: { baseId: 'port-moresby' }, side: 'allies', squadrons: [['8th Pursuit Group', 'p-39d', 20, G], ['19th Bombardment Group', 'b-17e', 8, T]] },
    ],
    // Fletcher searched toward the ships "reported to be heading for Port Moresby through Jomard Passage", of which
    // there had been no word since the previous afternoon (Combat Narrative: The Battle of the Coral Sea).
    known: [{ side: 'allies', force: 'Main Force', hoursOld: 14 }],
    opening: [],
  },
  coralSea8: {
    name: 'Coral Sea, 8 May 1942',
    recorded: 'Lexington lost and Yorktown bombed; Shokaku bombed out of action; each side found the other about 08:20',
    // Six in the morning in the Coral Sea (GMT+11).
    time: timeFromGmt(1942, 5, 7, 19, 0),
    hours: 14,
    // Run back to 06:00 from the Combat Narrative's fixes: Task Force 17 at 08:00 at 14°25' S, 154°31' E on course
    // 125°; the Japanese carriers at 08:20 at 11°51' S, 156°04' E, "standing south at high speed". The speeds are
    // judgement.
    forces: [
      { side: 'japan', name: 'Carrier Striking Force', position: { lat: -10.9, lon: 156.07 }, heading: 180, speedKnots: 25, ships: ['shokaku', 'zuikaku', 'myoko', 'haguro', 'ariake', 'yugure', 'shiratsuyu', 'shigure', 'ushio', 'akebono'] },
      { side: 'allies', name: 'Task Force 17', position: { lat: -14.15, lon: 154.05 }, heading: 125, speedKnots: 15, ships: ['yorktown', 'lexington', 'minneapolis', 'new-orleans', 'astoria', 'chester', 'portland', 'phelps', 'dewey', 'aylwin', 'monaghan', 'morris', 'anderson', 'hammann', 'russell'] },
    ],
    bases: [{ id: 'port-moresby', side: 'allies' }, { id: 'rabaul', side: 'japan' }, { id: 'tulagi', side: 'japan' }],
    // The 7th's groups less its losses. No source opened gives each squadron's strength at dawn: these are judgement,
    // consistent with what flew that day (Yorktown's strike of 6 fighters, 24 dive bombers and 9 torpedo planes with
    // eight fighters more on patrol; Japan's of 18 fighters, 33 dive bombers and 18 torpedo planes after seven
    // torpedo planes had gone on search).
    groups: [
      { home: { shipId: 'shokaku' }, side: 'japan', squadrons: [['Shokaku fighter unit', 'a6m2', 18, V], ['Shokaku bomber unit', 'd3a1', 17, V], ['Shokaku attack unit', 'b5n2', 15, V]] },
      { home: { shipId: 'zuikaku' }, side: 'japan', squadrons: [['Zuikaku fighter unit', 'a6m2', 19, V], ['Zuikaku bomber unit', 'd3a1', 17, V], ['Zuikaku attack unit', 'b5n2', 16, V]] },
      { home: { shipId: 'yorktown' }, side: 'allies', squadrons: [['VF-42', 'f4f-3', 15, T], ['VB-5', 'sbd-3', 17, T], ['VS-5', 'sbd-3', 16, T], ['VT-5', 'tbd-1', 12, T]] },
      { home: { shipId: 'lexington' }, side: 'allies', squadrons: [['VF-2', 'f4f-3', 19, T], ['VB-2', 'sbd-3', 17, T], ['VS-2', 'sbd-3', 16, T], ['VT-2', 'tbd-1', 12, T]] },
      { home: { baseId: 'rabaul' }, side: 'japan', squadrons: [['Tainan Air Group', 'a6m2', 18, V], ['4th Air Group', 'g4m1', 14, T], ['Genzan Air Group', 'g3m2', 16, T]] },
      { home: { baseId: 'tulagi' }, side: 'japan', squadrons: [['Yokohama Air Group', 'h6k4', 5, T]] },
      { home: { baseId: 'port-moresby' }, side: 'allies', squadrons: [['8th Pursuit Group', 'p-39d', 20, G], ['19th Bombardment Group', 'b-17e', 8, T]] },
    ],
    // Each had struck at or searched for the other the day before.
    known: [{ side: 'allies', force: 'Carrier Striking Force', hoursOld: 12 }, { side: 'japan', force: 'Task Force 17', hoursOld: 12 }],
    opening: [],
  },
  easternSolomons: {
    name: 'Eastern Solomons, 24 August 1942',
    recorded: 'Ryujo sunk; Enterprise hit by three bombs and sent home; Japan lost about 75 aircraft and the United States about 20',
    // Dawn east of the Solomons (GMT+11).
    time: timeFromGmt(1942, 8, 23, 19, 0),
    // Until two hours after sunset. A bench's forces hold their courses, and by midnight these would run into each other
    // and fight with guns, which nobody did that day.
    hours: 14,
    // Worked back to 06:00 from the Combat Narrative's fixes: Ryujo's force at 09:35 at 04°40' S, 161°15' E on course
    // 180°, 281 miles from the American carriers; their course made good of 347°; and two large carriers at 15:00
    // bearing 340°, 198 miles off. The speeds made good are judgement. Enterprise's force is run back from the
    // American carriers' own fix at 08:00 (09°06' S, 162°51' E), since it loses way here, as it did, turning into the
    // wind for its searches: it was at 08°56' S, 163°03' E at 13:15. The big carriers open where 15 knots brings them to
    // their fix at 15:00. (Until 23 December 2026 they were 40 miles short of it; until the 22nd they opened 250 miles off
    // and closing at 35 knots, and the fleets were at point-blank by noon.)
    forces: [
      { side: 'japan', name: 'Carrier Striking Force', position: { lat: -3.6, lon: 161.5 }, heading: 170, speedKnots: 15, ships: ['shokaku', 'zuikaku', 'hiei', 'kirishima', 'kumano', 'suzuya', 'chikuma', 'nagara', 'akigumo', 'yugumo', 'makigumo', 'kazagumo', 'hatsukaze', 'akizuki'] },
      { side: 'japan', name: 'Detached Force', position: { lat: -3.83, lon: 161.25 }, heading: 180, speedKnots: 14, ships: ['ryujo', 'tone', 'amatsukaze', 'tokitsukaze'] },
      { side: 'allies', name: 'Task Force 11', position: { lat: -9.73, lon: 162.77 }, heading: 347, speedKnots: 10, ships: ['saratoga', 'minneapolis', 'new-orleans', 'australia', 'hobart', 'phelps', 'farragut', 'worden', 'macdonough', 'dale'] },
      { side: 'allies', name: 'Task Force 16', position: { lat: -9.42, lon: 162.93 }, heading: 347, speedKnots: 10, ships: ['enterprise', 'north-carolina', 'portland', 'atlanta', 'balch', 'maury', 'benham', 'ellet', 'grayson', 'monssen'] },
    ],
    bases: [{ id: 'guadalcanal', side: 'allies' }, { id: 'rabaul', side: 'japan' }],
    // The transports of the day before, last seen north of Guadalcanal by a flying boat at 13:00 (the report reached
    // Saratoga at 01:00), toward which the dawn search went, 290° to 070°. They are not in the bench: Ryujo's force,
    // on the same bearing, stands for them.
    known: [{ side: 'allies', force: 'Detached Force', hoursOld: 17 }],
    // Two patrol planes of Air Forces, South Pacific, which are not in the bench, reported Ryujo's force: one at 09:35, and
    // another whose report Saratoga had at 11:58 (Combat Narrative).
    reports: [{ side: 'allies', force: 'Detached Force', hours: 3.58 }, { side: 'allies', force: 'Detached Force', hours: 5.97 }],
    groups: [
      { home: { shipId: 'shokaku' }, side: 'japan', squadrons: [['Shokaku fighter unit', 'a6m2', 27, V], ['Shokaku bomber unit', 'd3a1', 27, V], ['Shokaku attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'zuikaku' }, side: 'japan', squadrons: [['Zuikaku fighter unit', 'a6m2', 27, V], ['Zuikaku bomber unit', 'd3a1', 27, V], ['Zuikaku attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'ryujo' }, side: 'japan', squadrons: [['Ryujo fighter unit', 'a6m2', 24, T], ['Ryujo attack unit', 'b5n2', 9, T]] },
      { home: { shipId: 'saratoga' }, side: 'allies', squadrons: [['VF-5', 'f4f-4', 28, T], ['VB-3', 'sbd-3', 17, V], ['VS-3', 'sbd-3', 15, T], ['VT-8', 'tbf-1', 13, T]] },
      { home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VF-6', 'f4f-4', 29, V], ['VB-6', 'sbd-3', 17, V], ['VS-5', 'sbd-3', 18, V], ['VT-3', 'tbf-1', 15, T]] },
      { home: { baseId: 'guadalcanal' }, side: 'allies', squadrons: [['VMF-223', 'f4f-4', 19, T], ['VMSB-232', 'sbd-3', 12, T]] },
      { home: { baseId: 'rabaul' }, side: 'japan', squadrons: [['Tainan Air Group', 'a6m2', 24, V], ['4th Air Group', 'g4m1', 24, T]] },
    ],
    opening: [],
  },
  midway: {
    name: 'Midway, 4 June 1942',
    recorded: 'Akagi, Kaga, Soryu and Hiryu sunk for Yorktown crippled (and sunk by a submarine three days on); Japan lost every aircraft it had there, the United States about 150',
    time: timeFromGmt(1942, 6, 4, 16, 30),
    hours: 20,
    forces: [
      { side: 'japan', name: 'First Carrier Striking Force', position: destination(MIDWAY, 320, 240), heading: 135, speedKnots: 24, ships: ['akagi', 'kaga', 'soryu', 'hiryu', 'haruna', 'kirishima', 'tone', 'chikuma', 'nagara', 'kazagumo', 'yugumo', 'makigumo', 'akigumo', 'isokaze', 'urakaze', 'hamakaze', 'tanikaze', 'arashi', 'nowaki', 'hagikaze', 'maikaze'] },
      { side: 'allies', name: 'Task Force 16', position: destination(MIDWAY, 15, 210), heading: 230, speedKnots: 15, ships: ['enterprise', 'hornet', 'minneapolis', 'new-orleans', 'vincennes', 'northampton', 'pensacola', 'atlanta', 'phelps', 'worden', 'monaghan', 'aylwin', 'balch', 'conyngham', 'benham', 'ellet', 'maury'] },
      { side: 'allies', name: 'Task Force 17', position: destination(MIDWAY, 18, 215), heading: 230, speedKnots: 15, ships: ['yorktown', 'astoria', 'portland', 'hammann', 'hughes', 'morris', 'anderson', 'russell'] },
    ],
    bases: [{ id: 'midway', side: 'allies' }],
    groups: [
      { home: { shipId: 'akagi' }, side: 'japan', squadrons: [['Akagi fighter unit', 'a6m2', 24, V], ['Akagi bomber unit', 'd3a1', 18, V], ['Akagi attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'kaga' }, side: 'japan', squadrons: [['Kaga fighter unit', 'a6m2', 27, V], ['Kaga bomber unit', 'd3a1', 18, V], ['Kaga attack unit', 'b5n2', 27, V]] },
      { home: { shipId: 'soryu' }, side: 'japan', squadrons: [['Soryu fighter unit', 'a6m2', 21, V], ['Soryu bomber unit', 'd3a1', 16, V], ['Soryu attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu fighter unit', 'a6m2', 21, V], ['Hiryu bomber unit', 'd3a1', 18, V], ['Hiryu attack unit', 'b5n2', 18, V]] },
      { home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VF-6', 'f4f-4', 27, T], ['VB-6', 'sbd-3', 19, T], ['VS-6', 'sbd-3', 19, T], ['VT-6', 'tbd-1', 14, T]] },
      { home: { shipId: 'hornet' }, side: 'allies', squadrons: [['VF-8', 'f4f-4', 27, G], ['VB-8', 'sbd-3', 19, G], ['VS-8', 'sbd-3', 18, G], ['VT-8', 'tbd-1', 15, G]] },
      { home: { shipId: 'yorktown' }, side: 'allies', squadrons: [['VF-3', 'f4f-4', 25, V], ['VB-3', 'sbd-3', 18, T], ['VS-5', 'sbd-3', 19, T], ['VT-3', 'tbd-1', 13, T]] },
      { home: { baseId: 'midway' }, side: 'allies', squadrons: [['VMF-221', 'f2a-3', 20, T], ['VMF-221 (F4F)', 'f4f-3', 6, T], ['VMSB-241', 'sbd-3', 16, G], ['VMSB-241 (SB2U)', 'sb2u-3', 11, G], ['VT-8 detachment', 'tbf-1', 6, G], ['69th Bombardment Squadron', 'b-26', 4, G], ['7th Air Force detachment', 'b-17e', 17, T], ['Patrol Wings 1 and 2 detachment', 'pby-5', 31, T]] },
    ],
    opening: [
      { home: { shipId: 'akagi' }, side: 'japan', squadrons: [['Akagi bomber unit', 18], ['Akagi fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'kaga' }, side: 'japan', squadrons: [['Kaga bomber unit', 18], ['Kaga fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'soryu' }, side: 'japan', squadrons: [['Soryu attack unit', 18], ['Soryu fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu attack unit', 18], ['Hiryu fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
    ],
  },
  santaCruz: {
    name: 'Santa Cruz, 26 October 1942',
    recorded: 'Hornet lost and Enterprise bombed; Shokaku and Zuiho bombed out of action; Japan lost about 100 aircraft and the United States about 80',
    // Dawn north of the Santa Cruz Islands (GMT+11).
    time: timeFromGmt(1942, 10, 25, 18, 0),
    hours: 20,
    forces: [
      { side: 'japan', name: 'Carrier Group', position: { lat: -7.1, lon: 163.5 }, heading: 150, speedKnots: 20, ships: ['shokaku', 'zuikaku', 'zuiho', 'kumano', 'amatsukaze', 'hatsukaze', 'tokitsukaze', 'yukikaze', 'arashi', 'maikaze', 'teruzuki', 'hamakaze'] },
      { side: 'japan', name: 'Vanguard Group', position: { lat: -7.8, lon: 164.1 }, heading: 150, speedKnots: 20, ships: ['hiei', 'kirishima', 'tone', 'chikuma', 'suzuya', 'nagara', 'isokaze', 'tanikaze', 'urakaze', 'akigumo', 'makigumo', 'kazagumo', 'yugumo'] },
      { side: 'japan', name: 'Advance Force', position: { lat: -7.3, lon: 162.2 }, heading: 150, speedKnots: 20, ships: ['junyo', 'kongo', 'haruna', 'atago', 'takao', 'myoko', 'maya', 'kuroshio', 'oyashio', 'hayashio'] },
      { side: 'allies', name: 'Task Force 16', position: { lat: -8.75, lon: 166.6 }, heading: 330, speedKnots: 20, ships: ['enterprise', 'south-dakota', 'portland', 'san-juan', 'porter', 'mahan', 'cushing', 'preston', 'smith', 'maury', 'conyngham', 'shaw'] },
      { side: 'allies', name: 'Task Force 17', position: { lat: -8.85, lon: 166.75 }, heading: 330, speedKnots: 20, ships: ['hornet', 'northampton', 'pensacola', 'san-diego', 'juneau', 'morris', 'anderson', 'hughes', 'mustin', 'russell', 'barton-benson'] },
    ],
    bases: [{ id: 'espiritu-santo', side: 'allies' }],
    groups: [
      { home: { shipId: 'shokaku' }, side: 'japan', squadrons: [['Shokaku fighter unit', 'a6m2', 20, V], ['Shokaku bomber unit', 'd3a1', 21, V], ['Shokaku attack unit', 'b5n2', 24, V]] },
      { home: { shipId: 'zuikaku' }, side: 'japan', squadrons: [['Zuikaku fighter unit', 'a6m2', 20, V], ['Zuikaku bomber unit', 'd3a1', 23, V], ['Zuikaku attack unit', 'b5n2', 20, V]] },
      { home: { shipId: 'zuiho' }, side: 'japan', squadrons: [['Zuiho fighter unit', 'a6m2', 20, T], ['Zuiho attack unit', 'b5n2', 6, T]] },
      { home: { shipId: 'junyo' }, side: 'japan', squadrons: [['Junyo fighter unit', 'a6m2', 20, T], ['Junyo bomber unit', 'd3a1', 18, T], ['Junyo attack unit', 'b5n2', 7, T]] },
      { home: { shipId: 'enterprise' }, side: 'allies', squadrons: [['VF-10', 'f4f-4', 34, T], ['VB-10', 'sbd-3', 18, T], ['VS-10', 'sbd-3', 18, T], ['VT-10', 'tbf-1', 12, T]] },
      { home: { shipId: 'hornet' }, side: 'allies', squadrons: [['VF-72', 'f4f-4', 36, T], ['VB-8', 'sbd-3', 18, T], ['VS-8', 'sbd-3', 18, T], ['VT-6', 'tbf-1', 15, T]] },
      { home: { baseId: 'espiritu-santo' }, side: 'allies', squadrons: [['VP-11', 'pby-5', 12, T], ['11th Bombardment Group', 'b-17e', 12, T]] },
    ],
    // At 01:11 a patrol plane reported "the enemy" by its position alone, with no course, speed or make-up, toward
    // which Enterprise's dawn search went (Combat Narrative: The Battle of Santa Cruz Islands).
    known: [{ side: 'allies', force: 'Carrier Group', hoursOld: 5 }],
    opening: [],
  },
}

export function airBenchState(world: World, seed: number, bench: AirBench): SimState {
  const state = benchState(world, seed, bench.time, bench.forces)
  for (const base of bench.bases) state.bases.push(newBase(world.data, base.id, base.side))
  for (const group of bench.groups) {
    for (const [name, aircraft, count, experience] of group.squadrons) state.squadrons.push({ id: state.nextId++, side: group.side, name, aircraft, home: { ...group.home }, strength: count, experience, servicing: [] })
  }
  addFloatplanes(state, world.data)
  for (const report of bench.known ?? []) {
    const taskForce = state.taskForces.find(candidate => candidate.name === report.force)
    if (!taskForce) throw new Error(`The bench knows of a force it doesn't have: "${report.force}".`)
    const seen = bench.time - report.hoursOld * 3600
    state.contacts.push({ id: state.nextId++, side: report.side, taskForceId: taskForce.id, level: 'detected', by: 'aircraft', firstSeen: seen, lastSeen: seen, held: false, position: { ...taskForce.position }, estimate: { count: taskForce.shipIds.length } })
  }
  for (const strike of bench.opening) {
    const parts = strike.squadrons.map(([name, count]) => ({ squadronId: state.squadrons.find(squadron => squadron.name === name)?.id ?? -1, count }))
    const flight = planStrike(state, world, strike.side, { mission: strike.target.baseId === undefined ? 'strike' : 'baseAttack', parts, target: strike.target })
    if (typeof flight === 'string') throw new Error(`The bench's opening strike can't be flown: ${flight}`)
  }
  return state
}

export interface AirOutcome {
  sunk: string[]
  carriersSunk: number
  /** Carriers afloat and abandoned: lost, though nothing here scuttles them. */
  carriersAbandoned: number
  /** Carriers still manned that can't work aircraft. */
  carriersOut: number
  bombHits: number
  torpedoHits: number
  /** Of those, the hits on ships with a flight deck. */
  carrierBombHits: number
  carrierTorpedoHits: number
  aircraftLost: number
}

function noOutcome(aircraft: number): AirOutcome {
  return { sunk: [], carriersSunk: 0, carriersAbandoned: 0, carriersOut: 0, bombHits: 0, torpedoHits: 0, carrierBombHits: 0, carrierTorpedoHits: 0, aircraftLost: aircraft }
}

/** Whether a ship is a carrier: one with a flight deck. */
export function isCarrier(world: World, shipId: string): boolean {
  return world.data.classes[shipRecord(world.data, shipId)?.class ?? '']?.aircraft.flightDeck !== undefined
}

/** A side is given a report of a force: its ships by type, where it is, its course and its speed. */
function report(world: World, state: SimState, side: Side, force: string): void {
  const taskForce = state.taskForces.find(candidate => candidate.name === force)
  // Sunk, or gone in with another.
  if (!taskForce) return
  const types: Partial<Record<ShipType, number>> = {}
  for (const id of taskForce.shipIds) {
    const type = world.data.classes[shipRecord(world.data, id)?.class ?? '']?.type
    if (type) types[type] = (types[type] ?? 0) + 1
  }
  const seen = { level: 'classified' as const, by: 'aircraft' as const, lastSeen: state.time, position: { ...taskForce.position }, heading: taskForce.heading, speedKnots: taskForce.speedKnots, estimate: { count: taskForce.shipIds.length, types } }
  const known = state.contacts.find(contact => contact.side === side && contact.taskForceId === taskForce.id)
  if (known) Object.assign(known, seen)
  else state.contacts.push({ id: state.nextId++, side, taskForceId: taskForce.id, firstSeen: state.time, held: false, ...seen })
}

/** Plays an air bench through and counts what became of each side. `watch` is called once a minute of the war, if given. */
export function runAirBench(world: World, state: SimState, bench: AirBench, watch?: () => void): Record<Side, AirOutcome> {
  const before: Record<Side, number> = { allies: 0, japan: 0 }
  for (const squadron of state.squadrons) before[squadron.side] += squadron.strength
  const opened = state.time
  const due = (bench.reports ?? []).toSorted((a, b) => a.hours - b.hours)
  const ends = opened + bench.hours * 3600
  while (state.time < ends) {
    for (let next = due[0]; next && opened + next.hours * 3600 <= state.time; next = due[0]) {
      report(world, state, next.side, next.force)
      due.shift()
    }
    const next = due[0] ? Math.min(ends, Math.ceil((opened + due[0].hours * 3600) / 60) * 60) : ends
    advanceSeconds(state, world, watch ? 60 : next - state.time)
    watch?.()
  }
  const outcome: Record<Side, AirOutcome> = { allies: noOutcome(before.allies), japan: noOutcome(before.japan) }
  for (const squadron of state.squadrons) outcome[squadron.side].aircraftLost -= squadron.strength
  for (const ship of state.ships) {
    const carrier = isCarrier(world, ship.id)
    const side = outcome[ship.side]
    side.bombHits += ship.damage?.bombHits ?? 0
    side.torpedoHits += ship.damage?.torpedoHits ?? 0
    if (carrier) {
      side.carrierBombHits += ship.damage?.bombHits ?? 0
      side.carrierTorpedoHits += ship.damage?.torpedoHits ?? 0
    }
    if (ship.sunk) {
      side.sunk.push(ship.id)
      if (carrier) side.carriersSunk++
    } else if (carrier && ship.damage?.abandoned !== undefined) side.carriersAbandoned++
    else if (carrier && ship.damage && (ship.damage.deckOutUntil ?? -Infinity) > state.time) side.carriersOut++
  }
  return outcome
}
