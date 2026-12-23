import { timeFromGmt } from '../core/clock.ts'
import type { SimTime } from '../core/clock.ts'

/**
 * Ninety-eight ships that were really hit, and what became of them: the record the damage model is set by and tried
 * against (`doc/damage-design.md`, sections 3 and 8.2, where each case's source is named by its key). They are in the
 * table's order. Every third is held out: it is run and printed, and nothing is set by it.
 *
 * Where a hit's place is the record's it is turned from a frame number into a share of her length: American cruisers
 * and larger had a frame every four feet, destroyers every 21 inches. Where the record gives none, the case gives none
 * and the runner spreads it by seed. Where it says only "many" or "several" hits, the count is judgement, and a
 * case's `note` says so. Ships her own side sank count as she stood before that.
 *
 * A test fixture, used by `damageCaseRun.ts`, its test and `scripts/damageCases.ts` only.
 */
export type CaseManner = 'blownUp' | 'brokeInTwo' | 'burned' | 'capsized' | 'foundered' | 'plunged'

export interface CaseEvent {
  /** Seconds after the first hit. */
  atSeconds: number
  kind: 'bomb' | 'mine' | 'nearMiss' | 'shells' | 'torpedo'
  /** Share of her length from the bow. */
  along?: number
  /** For a near miss, how far off it burst. */
  metresOff?: number
  from?: 'port' | 'starboard'
  /** A gun or torpedo in the data, or a weight as "237 kg": a bomb's, or a warhead's in TNT. */
  weapon: string
  /** One, unless given. */
  count?: number
  /** The time so many hits were spread over, evenly. */
  overSeconds?: number
  rangeYards?: number
  /** For a torpedo right aft, whether it threw a shaft and whether that opened the shaft's tunnel, where the record says. */
  shaft?: boolean
  tunnel?: boolean
}

export interface CaseBefore {
  /** What a carrier had aboard that would burn, 0 to 1, and how many aircraft armed. */
  fireLoad?: number
  armed?: number
  fuel?: 'empty' | 'inUse' | 'purged' | 'secured'
  /** The record has her in a heavy sea; every other case is run in fair weather. */
  heavySea?: true
  /** Caught with her doors and scuttles open. */
  unready?: boolean
  /** When ships came alongside with hoses, pumps and power, and when they left, in seconds after the first hit. */
  alongsideFrom?: number
  alongsideUntil?: number
}

export interface DamageCase {
  id: string
  name: string
  source: string
  heldOut: boolean
  /** The ship in the data she is run as: herself, or where she isn't there another of her class. */
  ship: string
  time: SimTime
  before?: CaseBefore
  events: CaseEvent[]
  recorded: {
    lost: boolean
    /** Hours from the first hit to her loss. */
    hours?: [least: number, most: number]
    manner?: CaseManner
    /** Her list as the damage took hold, or the most she reached and lived with. */
    listDegrees?: [least: number, most: number]
    /** Hours to her fires being out. */
    firesOutHours?: [least: number, most: number]
  }
  /** How long to run. */
  hours: number
  note?: string
}

const day = (year: number, month: number, date: number): SimTime => timeFromGmt(year, month, date)

const TYPE_93 = 'ijn-61cm-type-93'
const TYPE_95 = 'ijn-53cm-type-95'
/** An aircraft torpedo as the Bureau of Ships reckoned the usual Japanese one: 522 pounds of TNT. */
const AIR_TORPEDO = '237 kg'
/** An American submarine's torpedo once its warhead was torpex, "virtually complete by December 1943": 635 pounds at one and a half times TNT. */
const TORPEX = '432 kg'
/** The same in an aircraft torpedo of 1944: the Mark 13's 600 pounds. */
const AIR_TORPEX = '408 kg'
const MARK_14 = 'usn-21in-mark-14'
const G7E = 'km-53cm-g7e'
const JAPAN_20CM = 'ijn-20cm-50-3rd-year-type-no-1'
const JAPAN_13CM = 'ijn-12-7cm-50-3rd-year-type'
const JAPAN_14CM = 'ijn-14cm-50-3rd-year-type'
const JAPAN_36CM = 'ijn-36cm-45-41st-year-type'
const US_8IN = 'usn-8in-55-mark-9'
const US_6IN = 'usn-6in-47-mark-16'
const US_5IN = 'usn-5in-38-mark-12'
const US_16IN = 'usn-16in-45-mark-6'

const HOUR = 3600

export const DAMAGE_CASES: DamageCase[] = [
  {
    id: 'aaron-ward', name: 'Aaron Ward (DD-483)', source: 'W51', heldOut: false, ship: 'aaron-ward', time: day(1943, 4, 7),
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.5, weapon: '250 kg' },
      { atSeconds: 0, kind: 'nearMiss', along: 0.4, metresOff: 2, weapon: '250 kg' },
      { atSeconds: 10, kind: 'nearMiss', along: 0.6, metresOff: 2, weapon: '250 kg' },
    ],
    recorded: { lost: true, manner: 'foundered' }, hours: 12,
    note: 'The record\'s "bombs and near misses" taken as one bomb and two near misses close aboard.',
  },
  {
    id: 'abukuma', name: 'Abukuma', source: 'J3', heldOut: false, ship: 'abukuma', time: day(1944, 10, 25),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.36, weapon: 'usn-22in-mark-13' }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'agano', name: 'Agano', source: 'J3', heldOut: true, ship: 'agano', time: day(1944, 2, 16),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.3, from: 'starboard', weapon: TORPEX },
      { atSeconds: 5, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: TORPEX },
    ],
    recorded: { lost: true, hours: [8, 10], listDegrees: [10, 14] }, hours: 30,
  },
  {
    id: 'akagi', name: 'Akagi', source: 'J3', heldOut: false, ship: 'akagi', time: day(1942, 6, 4),
    before: { fireLoad: 1, armed: 40, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.5, weapon: '454 kg' },
      { atSeconds: 10, kind: 'bomb', along: 0.7, weapon: '454 kg' },
    ],
    recorded: { lost: true, manner: 'burned' }, hours: 20,
  },
  {
    id: 'akizuki', name: 'Akizuki', source: 'J3', heldOut: false, ship: 'akizuki', time: day(1943, 1, 19),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.3, from: 'starboard', weapon: MARK_14 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'astoria', name: 'Astoria', source: 'W29', heldOut: true, ship: 'astoria', time: day(1942, 8, 8),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_20CM, count: 45, overSeconds: 1500, rangeYards: 6000 },
      { atSeconds: 60, kind: 'shells', weapon: JAPAN_13CM, count: 20, overSeconds: 1500, rangeYards: 6000 },
    ],
    recorded: { lost: true, hours: [10.3, 10.4], manner: 'capsized' }, hours: 24,
  },
  {
    id: 'atago', name: 'Atago', source: 'J3', heldOut: false, ship: 'atago', time: day(1944, 10, 23),
    events: [{ atSeconds: 0, kind: 'torpedo', from: 'starboard', weapon: TORPEX, count: 4, overSeconds: 20 }],
    recorded: { lost: true, hours: [0.33, 0.34], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'atlanta', name: 'Atlanta', source: 'S41', heldOut: false, ship: 'atlanta', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.45, from: 'port', weapon: TYPE_93 },
      { atSeconds: 60, kind: 'shells', weapon: US_8IN, count: 19, overSeconds: 600, rangeYards: 3500 },
      { atSeconds: 60, kind: 'shells', weapon: JAPAN_13CM, count: 30, overSeconds: 600, rangeYards: 3500 },
    ],
    recorded: { lost: false }, hours: 16,
    note: 'Scuttled, afloat with moderate flooding.',
  },
  {
    id: 'barton', name: 'Barton', source: 'S41', heldOut: true, ship: 'barton-benson', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.42, from: 'port', weapon: TYPE_93 },
      { atSeconds: 1, kind: 'torpedo', along: 0.55, from: 'port', weapon: TYPE_93 },
    ],
    recorded: { lost: true, hours: [0, 0.03], manner: 'brokeInTwo' }, hours: 6,
  },
  {
    id: 'beatty', name: 'Beatty', source: 'W50', heldOut: false, ship: 'gwin', time: day(1943, 7, 1),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.5, weapon: G7E }],
    recorded: { lost: true, hours: [4.3, 5], manner: 'brokeInTwo' }, hours: 16,
    note: 'Run as Gwin, another 1,630-ton destroyer. The torpedo\'s kind is not in the notes: 280 kg.',
  },
  {
    id: 'benham', name: 'Benham', source: 'S41', heldOut: false, ship: 'benham', time: day(1942, 11, 14),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.03, from: 'starboard', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 14,
    note: 'She steamed off without her bow, began to break up under way next day and was sunk by her own side.',
  },
  {
    id: 'blue', name: 'Blue', source: 'S41', heldOut: true, ship: 'blue', time: day(1942, 8, 21),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.95, weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 24,
    note: 'Scuttled when the tow failed.',
  },
  {
    id: 'boise', name: 'Boise', source: 'W24', heldOut: false, ship: 'boise', time: day(1942, 10, 11),
    events: [{ atSeconds: 0, kind: 'shells', weapon: JAPAN_20CM, count: 8, overSeconds: 600, rangeYards: 5000 }],
    recorded: { lost: false }, hours: 12,
  },
  {
    id: 'bristol', name: 'Bristol', source: 'W50', heldOut: false, ship: 'gwin', time: day(1943, 7, 1),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.47, weapon: G7E }],
    recorded: { lost: true, hours: [0.07, 0.14], manner: 'brokeInTwo' }, hours: 16,
    note: 'Run as Gwin, another 1,630-ton destroyer.',
  },
  {
    id: 'canberra', name: 'Canberra (CA-70)', source: 'W54', heldOut: true, ship: 'canberra-baltimore', time: day(1944, 10, 13),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.6, weapon: AIR_TORPEDO }],
    recorded: { lost: false }, hours: 36,
  },
  {
    id: 'chester', name: 'Chester', source: 'S41', heldOut: false, ship: 'chester', time: day(1942, 10, 20),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: TYPE_95 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'chevalier', name: 'Chevalier', source: 'W50', heldOut: false, ship: 'chevalier', time: day(1943, 10, 6),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.15, from: 'port', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 14,
    note: 'The torpedo alone: the Bureau thought she would have steamed away but for being rammed.',
  },
  {
    id: 'chicago-rennell', name: 'Chicago (Rennell Island)', source: 'W37', heldOut: true, ship: 'chicago', time: day(1943, 1, 29),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.68, from: 'starboard', weapon: AIR_TORPEDO },
      { atSeconds: 60, kind: 'torpedo', along: 0.48, from: 'starboard', weapon: AIR_TORPEDO },
      { atSeconds: 21 * HOUR, kind: 'torpedo', from: 'starboard', weapon: AIR_TORPEDO, count: 4, overSeconds: 60 },
    ],
    recorded: { lost: true, hours: [21.3, 21.4], manner: 'capsized', listDegrees: [9, 13] }, hours: 26,
  },
  {
    id: 'chicago-savo', name: 'Chicago (Savo)', source: 'S41', heldOut: false, ship: 'chicago', time: day(1942, 8, 8),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.02, from: 'port', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'chitose', name: 'Chitose', source: 'J3', heldOut: false, ship: 'chitose', time: day(1944, 10, 25),
    before: { fireLoad: 0.1, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'nearMiss', along: 0.15, metresOff: 2, from: 'port', weapon: '454 kg' },
      { atSeconds: 0, kind: 'nearMiss', along: 0.22, metresOff: 2, from: 'port', weapon: '454 kg' },
      { atSeconds: 5, kind: 'nearMiss', along: 0.3, metresOff: 2, from: 'port', weapon: '454 kg' },
      { atSeconds: 10, kind: 'bomb', weapon: '454 kg' },
    ],
    recorded: { lost: true, hours: [0.9, 1.2], listDegrees: [15, 20] }, hours: 12,
    note: '"Bombs" taken as one.',
  },
  {
    id: 'cushing', name: 'Cushing', source: 'S41, W51', heldOut: true, ship: 'cushing', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_13CM, count: 14, overSeconds: 600, rangeYards: 3000 },
      { atSeconds: 60, kind: 'shells', weapon: JAPAN_36CM, count: 3, overSeconds: 300, rangeYards: 3000 },
    ],
    recorded: { lost: true, hours: [13, 16], manner: 'blownUp' }, hours: 24,
  },
  {
    id: 'denver', name: 'Denver', source: 'W52', heldOut: false, ship: 'denver', time: day(1943, 11, 13),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.66, from: 'starboard', weapon: AIR_TORPEDO }],
    recorded: { lost: false, listDegrees: [7, 12] }, hours: 36,
  },
  {
    id: 'duncan', name: 'Duncan', source: 'S41, W51', heldOut: false, ship: 'duncan-gleaves', time: day(1942, 10, 11),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_20CM, count: 8, overSeconds: 600, rangeYards: 3000 },
      { atSeconds: 0, kind: 'shells', weapon: US_5IN, count: 6, overSeconds: 600, rangeYards: 3000 },
    ],
    recorded: { lost: true, manner: 'burned' }, hours: 24,
  },
  {
    id: 'enterprise-solomons', name: 'Enterprise (Eastern Solomons)', source: 'EWH', heldOut: true, ship: 'enterprise', time: day(1942, 8, 24),
    before: { fireLoad: 0.2, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.84, weapon: '250 kg' },
      { atSeconds: 30, kind: 'bomb', along: 0.86, weapon: '250 kg' },
      { atSeconds: 100, kind: 'bomb', along: 0.6, weapon: '250 kg' },
      { atSeconds: 50, kind: 'nearMiss', weapon: '250 kg', count: 4, overSeconds: 60 },
    ],
    recorded: { lost: false, listDegrees: [2, 4] }, hours: 12,
  },
  {
    id: 'enterprise-kyushu', name: 'Enterprise (off Kyushu)', source: 'EWH', heldOut: false, ship: 'enterprise', time: day(1945, 5, 14),
    before: { fireLoad: 0.1, fuel: 'purged' },
    events: [{ atSeconds: 0, kind: 'bomb', along: 0.22, weapon: '500 kg' }],
    recorded: { lost: false, listDegrees: [0, 1], firesOutHours: [0.4, 0.7] }, hours: 12,
  },
  {
    id: 'enterprise-santa-cruz', name: 'Enterprise (Santa Cruz)', source: 'EWH', heldOut: false, ship: 'enterprise', time: day(1942, 10, 26),
    before: { fireLoad: 0.15, fuel: 'purged' },
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.03, weapon: '250 kg' },
      { atSeconds: 60, kind: 'bomb', along: 0.2, weapon: '250 kg' },
      { atSeconds: 70, kind: 'nearMiss', weapon: '250 kg', count: 2, overSeconds: 30 },
    ],
    recorded: { lost: false }, hours: 12,
  },
  {
    id: 'foote', name: 'Foote', source: 'W50', heldOut: true, ship: 'foote', time: day(1943, 11, 2),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.95, weapon: TYPE_93 }],
    recorded: { lost: false, listDegrees: [3, 7] }, hours: 24,
  },
  {
    id: 'franklin-japan', name: 'Franklin (off Japan)', source: 'W56', heldOut: false, ship: 'essex', time: day(1945, 3, 18),
    before: { fireLoad: 1, armed: 31, fuel: 'inUse', alongsideFrom: 2 * HOUR },
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.4, weapon: '250 kg' },
      { atSeconds: 1, kind: 'bomb', along: 0.65, weapon: '250 kg' },
    ],
    recorded: { lost: false, listDegrees: [11, 15], firesOutHours: [8, 12] }, hours: 24,
    note: 'Run as Essex. When ships came alongside is judgement.',
  },
  {
    id: 'franklin-samar', name: 'Franklin (off Samar)', source: 'W56', heldOut: false, ship: 'essex', time: day(1944, 10, 30),
    before: { fireLoad: 0.6, fuel: 'purged' },
    events: [{ atSeconds: 0, kind: 'bomb', along: 0.6, weapon: '250 kg' }],
    recorded: { lost: false, firesOutHours: [2, 3] }, hours: 16,
    note: 'Run as Essex.',
  },
  {
    id: 'furutaka', name: 'Furutaka', source: 'J3', heldOut: true, ship: 'furutaka', time: day(1942, 10, 11),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: US_8IN, count: 20, overSeconds: 1500, rangeYards: 5000 },
      { atSeconds: 0, kind: 'shells', weapon: US_6IN, count: 40, overSeconds: 1500, rangeYards: 5000 },
    ],
    recorded: { lost: true, hours: [2.6, 2.7], manner: 'capsized' }, hours: 16,
    note: '"Many" shell hits taken as sixty.',
  },
  {
    id: 'hamakaze', name: 'Hamakaze', source: 'J3', heldOut: false, ship: 'hamakaze', time: day(1945, 4, 7),
    events: [
      { atSeconds: 0, kind: 'nearMiss', weapon: '227 kg', count: 2, overSeconds: 60 },
      { atSeconds: 120, kind: 'torpedo', along: 0.5, weapon: AIR_TORPEX },
    ],
    recorded: { lost: true, hours: [0.03, 0.1], manner: 'brokeInTwo' }, hours: 12,
  },
  {
    id: 'hambleton', name: 'Hambleton', source: 'W50', heldOut: false, ship: 'hambleton', time: day(1942, 11, 11),
    before: { alongsideFrom: 600 },
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.5, weapon: G7E }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'hammann', name: 'Hammann', source: 'S41', heldOut: true, ship: 'hammann', time: day(1942, 6, 6),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: 'ijn-53cm-type-89' }],
    recorded: { lost: true, manner: 'plunged' }, hours: 12,
  },
  {
    id: 'helena', name: 'Helena', source: 'W43', heldOut: false, ship: 'helena', time: day(1943, 7, 5),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.21, from: 'port', weapon: TYPE_93 },
      { atSeconds: 120, kind: 'torpedo', along: 0.54, from: 'port', weapon: TYPE_93 },
      { atSeconds: 180, kind: 'torpedo', along: 0.56, from: 'port', weapon: TYPE_93 },
    ],
    recorded: { lost: true, hours: [0.05, 0.37], manner: 'brokeInTwo' }, hours: 12,
  },
  {
    id: 'hiei', name: 'Hiei', source: 'J3', heldOut: false, ship: 'hiei', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: US_8IN, count: 20, overSeconds: 1200, rangeYards: 3000 },
      { atSeconds: 0, kind: 'shells', weapon: US_5IN, count: 30, overSeconds: 1200, rangeYards: 3000 },
      { atSeconds: 8 * HOUR, kind: 'torpedo', weapon: 'usn-22in-mark-13', count: 2, overSeconds: 4 * HOUR },
      { atSeconds: 8 * HOUR, kind: 'bomb', weapon: '454 kg', count: 3, overSeconds: 4 * HOUR },
    ],
    recorded: { lost: true }, hours: 24,
    note: 'Scuttled, given up. "Bombs and aircraft torpedoes" taken as three and two.',
  },
  {
    id: 'hiryu', name: 'Hiryu', source: 'J3', heldOut: true, ship: 'hiryu', time: day(1942, 6, 4),
    before: { fireLoad: 0.25, armed: 4, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'bomb', along: 0.25, weapon: '454 kg', count: 4, overSeconds: 60 }],
    recorded: { lost: true, manner: 'burned' }, hours: 14,
    note: '"Several bombs forward" taken as four.',
  },
  {
    id: 'hornet', name: 'Hornet', source: 'W30', heldOut: false, ship: 'hornet', time: day(1942, 10, 25),
    before: { fireLoad: 0.15, fuel: 'purged', alongsideFrom: 1200 },
    events: [
      { atSeconds: 0, kind: 'bomb', weapon: '250 kg', count: 5, overSeconds: 420 },
      { atSeconds: 240, kind: 'torpedo', along: 0.45, from: 'starboard', weapon: AIR_TORPEDO },
      { atSeconds: 250, kind: 'torpedo', along: 0.62, from: 'starboard', weapon: AIR_TORPEDO },
      { atSeconds: 6 * HOUR, kind: 'torpedo', along: 0.6, from: 'starboard', weapon: AIR_TORPEDO },
      { atSeconds: 6.5 * HOUR, kind: 'bomb', weapon: '250 kg', count: 2, overSeconds: 1200 },
    ],
    recorded: { lost: false, listDegrees: [14, 18], firesOutHours: [1, 2] }, hours: 11,
    note: 'The two aircraft that crashed aboard are run as bombs. She was abandoned and would not sink.',
  },
  {
    id: 'houston', name: 'Houston (CL-81)', source: 'W53', heldOut: false, ship: 'houston-cleveland', time: day(1944, 10, 14),
    before: { fuel: 'secured', alongsideFrom: 3 * HOUR },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: AIR_TORPEDO },
      { atSeconds: 44 * HOUR, kind: 'torpedo', along: 0.93, from: 'starboard', weapon: AIR_TORPEDO },
    ],
    recorded: { lost: false, listDegrees: [10, 14] }, hours: 72,
  },
  {
    id: 'independence', name: 'Independence', source: 'W52', heldOut: true, ship: 'independence', time: day(1943, 11, 20),
    before: { fireLoad: 0.1, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.7, from: 'starboard', weapon: AIR_TORPEDO }],
    recorded: { lost: false, listDegrees: [7, 12] }, hours: 36,
  },
  {
    id: 'johnston', name: 'Johnston', source: 'W50, W51', heldOut: false, ship: 'johnston', time: day(1944, 10, 24),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_36CM, count: 3, overSeconds: 60, rangeYards: 12000 },
      { atSeconds: 1200, kind: 'shells', weapon: JAPAN_20CM, count: 8, overSeconds: 7000, rangeYards: 9000 },
      { atSeconds: 1200, kind: 'shells', weapon: JAPAN_13CM, count: 25, overSeconds: 8000, rangeYards: 7000 },
    ],
    recorded: { lost: true, hours: [2.5, 3.2], manner: 'capsized' }, hours: 12,
    note: 'No count is recorded: "riddled along the waterline" taken as 36 hits.',
  },
  {
    id: 'juneau', name: 'Juneau', source: 'S41', heldOut: false, ship: 'juneau', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.42, from: 'port', weapon: TYPE_93 },
      { atSeconds: 9 * HOUR, kind: 'torpedo', along: 0.28, from: 'port', weapon: TYPE_95 },
    ],
    recorded: { lost: true, manner: 'blownUp' }, hours: 20,
  },
  {
    id: 'kaga', name: 'Kaga', source: 'J3', heldOut: true, ship: 'kaga', time: day(1942, 6, 4),
    before: { fireLoad: 1, armed: 30, fuel: 'inUse' },
    events: [{ atSeconds: 0, kind: 'bomb', weapon: '454 kg', count: 4, overSeconds: 120 }],
    recorded: { lost: true, hours: [8.9, 9.1], manner: 'burned' }, hours: 16,
  },
  {
    id: 'kako', name: 'Kako', source: 'J3', heldOut: false, ship: 'kako', time: day(1942, 8, 9),
    before: { unready: true },
    events: [{ atSeconds: 0, kind: 'torpedo', from: 'starboard', weapon: 'usn-21in-mark-10', count: 3, overSeconds: 20 }],
    recorded: { lost: true, hours: [0.08, 0.09], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'kinugasa', name: 'Kinugasa', source: 'J3', heldOut: false, ship: 'kinugasa', time: day(1942, 11, 13),
    events: [
      { atSeconds: 0, kind: 'nearMiss', along: 0.2, metresOff: 0, from: 'port', weapon: '454 kg' },
      { atSeconds: 1800, kind: 'nearMiss', from: 'port', weapon: '454 kg', count: 3, overSeconds: 1800 },
    ],
    recorded: { lost: true, listDegrees: [8, 12] }, hours: 16,
    note: 'The bomb that burst below her waterline is run as a near miss against the hull; "near misses" as three.',
  },
  {
    id: 'kirishima', name: 'Kirishima', source: 'J3', heldOut: true, ship: 'kirishima', time: day(1942, 11, 14),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: US_16IN, count: 9, overSeconds: 420, rangeYards: 8400 },
      { atSeconds: 0, kind: 'shells', weapon: US_5IN, count: 40, overSeconds: 420, rangeYards: 8400 },
    ],
    recorded: { lost: true, hours: [3, 4], manner: 'capsized' }, hours: 16,
  },
  {
    id: 'la-vallette', name: 'La Vallette', source: 'W50', heldOut: false, ship: 'la-vallette', time: day(1943, 1, 30),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.46, from: 'port', weapon: AIR_TORPEDO }],
    recorded: { lost: false, listDegrees: [0, 2] }, hours: 36,
  },
  {
    id: 'laffey', name: 'Laffey', source: 'S41', heldOut: false, ship: 'laffey-benson', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_36CM, count: 2, overSeconds: 60, rangeYards: 2000 },
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_13CM, count: 8, overSeconds: 300, rangeYards: 3000 },
      { atSeconds: 240, kind: 'torpedo', along: 0.95, weapon: TYPE_93 },
    ],
    recorded: { lost: true, manner: 'blownUp' }, hours: 12,
    note: '"Gunfire" taken as ten hits.',
  },
  {
    id: 'lexington', name: 'Lexington', source: 'W16', heldOut: true, ship: 'lexington', time: day(1942, 5, 8),
    before: { fireLoad: 0.25, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.22, from: 'port', weapon: AIR_TORPEDO },
      { atSeconds: 60, kind: 'torpedo', along: 0.42, from: 'port', weapon: AIR_TORPEDO },
      { atSeconds: 300, kind: 'bomb', weapon: '250 kg', count: 2, overSeconds: 120 },
    ],
    recorded: { lost: true, hours: [5.9, 8.8], manner: 'burned', listDegrees: [6, 8] }, hours: 16,
  },
  {
    id: 'liscome-bay', name: 'Liscome Bay', source: 'W45', heldOut: false, ship: 'liscome-bay', time: day(1943, 11, 23),
    before: { fireLoad: 0.7, armed: 7, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.72, from: 'starboard', weapon: TYPE_95 }],
    recorded: { lost: true, hours: [0.38, 0.39], manner: 'blownUp' }, hours: 12,
    note: 'Her bomb hold was struck; the model has a carrier\'s stowage forward.',
  },
  {
    id: 'maya', name: 'Maya', source: 'J3', heldOut: false, ship: 'maya', time: day(1944, 10, 23),
    events: [{ atSeconds: 0, kind: 'torpedo', from: 'port', weapon: TORPEX, count: 4, overSeconds: 20 }],
    recorded: { lost: true, hours: [0.13, 0.14], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'meredith', name: 'Meredith (DD-726)', source: 'W50', heldOut: true, ship: 'barton', time: day(1944, 6, 7),
    events: [{ atSeconds: 0, kind: 'mine', along: 0.5, weapon: '500 kg' }],
    recorded: { lost: true, hours: [28.5, 29.5], manner: 'brokeInTwo' }, hours: 48,
    note: 'Run as Barton, of her class. The mine\'s charge is judgement.',
  },
  {
    id: 'minneapolis', name: 'Minneapolis', source: 'S41', heldOut: false, ship: 'minneapolis', time: day(1942, 11, 30),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.1, from: 'port', weapon: TYPE_93 },
      { atSeconds: 5, kind: 'torpedo', along: 0.4, from: 'port', weapon: TYPE_93 },
    ],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'monssen', name: 'Monssen', source: 'S41, W51', heldOut: false, ship: 'monssen', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_36CM, count: 3, overSeconds: 300, rangeYards: 4000 },
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_13CM, count: 34, overSeconds: 600, rangeYards: 4000 },
    ],
    recorded: { lost: true, hours: [8, 11], manner: 'blownUp' }, hours: 20,
  },
  {
    id: 'musashi', name: 'Musashi', source: 'J2, J3', heldOut: true, ship: 'musashi', time: day(1944, 10, 24),
    events: [
      { atSeconds: 0, kind: 'torpedo', from: 'port', weapon: AIR_TORPEX, count: 5, overSeconds: 5 * HOUR },
      { atSeconds: 600, kind: 'torpedo', from: 'starboard', weapon: AIR_TORPEX, count: 5, overSeconds: 5 * HOUR },
      { atSeconds: 0, kind: 'bomb', weapon: '454 kg', count: 16, overSeconds: 5 * HOUR },
    ],
    recorded: { lost: true, hours: [8.8, 9.2], manner: 'capsized', listDegrees: [10, 12] }, hours: 24,
  },
  {
    id: 'nagara', name: 'Nagara', source: 'J3', heldOut: false, ship: 'nagara', time: day(1944, 8, 7),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.75, from: 'starboard', weapon: TORPEX },
      { atSeconds: 1080, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: TORPEX },
    ],
    recorded: { lost: true, hours: [0.3, 0.35], listDegrees: [18, 25] }, hours: 12,
  },
  {
    id: 'naka', name: 'Naka', source: 'J3', heldOut: false, ship: 'naka', time: day(1942, 4, 1),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.38, weapon: MARK_14 }],
    recorded: { lost: false }, hours: 36,
  },
  {
    id: 'natori', name: 'Natori', source: 'J3', heldOut: true, ship: 'natori', time: day(1944, 8, 18),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.35, weapon: TORPEX },
      { atSeconds: 12 * HOUR, kind: 'torpedo', along: 0.08, weapon: TORPEX },
    ],
    recorded: { lost: true, manner: 'plunged' }, hours: 36,
    note: 'The second torpedo came "next day": twelve hours is judgement, so no time to her loss is given.',
  },
  {
    id: 'new-orleans', name: 'New Orleans', source: 'W38', heldOut: false, ship: 'new-orleans', time: day(1942, 11, 30),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.16, from: 'port', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'north-carolina', name: 'North Carolina', source: 'W61', heldOut: false, ship: 'north-carolina', time: day(1942, 9, 15),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.26, from: 'port', weapon: TYPE_95 }],
    recorded: { lost: false, listDegrees: [4, 7] }, hours: 24,
  },
  {
    id: 'northampton', name: 'Northampton', source: 'W41', heldOut: true, ship: 'northampton', time: day(1942, 11, 30),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.67, from: 'port', weapon: TYPE_93 },
      { atSeconds: 1, kind: 'torpedo', along: 0.74, from: 'port', weapon: TYPE_93 },
    ],
    recorded: { lost: true, hours: [3.2, 3.3], manner: 'capsized', listDegrees: [9, 20] }, hours: 16,
  },
  {
    id: 'noshiro', name: 'Noshiro', source: 'J3', heldOut: false, ship: 'noshiro', time: day(1944, 10, 26),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.45, from: 'port', weapon: AIR_TORPEX },
      { atSeconds: 2 * HOUR, kind: 'torpedo', along: 0.25, from: 'port', weapon: AIR_TORPEX },
    ],
    recorded: { lost: true, hours: [2.5, 2.6], manner: 'plunged', listDegrees: [8, 16] }, hours: 14,
  },
  {
    id: 'obrien', name: 'O\'Brien', source: 'S41', heldOut: false, ship: 'obrien', time: day(1942, 9, 15),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.04, from: 'port', weapon: TYPE_95 }],
    recorded: { lost: false }, hours: 36,
    note: 'She broke up on passage a month on, patched in between: afloat for all the hours run here.',
  },
  {
    id: 'oshio', name: 'Oshio', source: 'J3', heldOut: true, ship: 'oshio', time: day(1943, 2, 20),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.55, from: 'starboard', weapon: MARK_14 }],
    recorded: { lost: true, hours: [6, 14], manner: 'brokeInTwo' }, hours: 24,
    note: '"Next morning" taken as six to fourteen hours.',
  },
  {
    id: 'pensacola', name: 'Pensacola', source: 'S41', heldOut: false, ship: 'pensacola', time: day(1942, 11, 30),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.7, from: 'port', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'portland', name: 'Portland', source: 'S41', heldOut: false, ship: 'portland', time: day(1942, 11, 12),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.9, from: 'starboard', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'preston', name: 'Preston', source: 'S41, W50', heldOut: true, ship: 'preston', time: day(1942, 11, 14),
    events: [
      { atSeconds: 0, kind: 'shells', along: 0.42, weapon: JAPAN_14CM, count: 2, rangeYards: 5000 },
      { atSeconds: 30, kind: 'shells', weapon: JAPAN_14CM, count: 3, overSeconds: 120, rangeYards: 5000 },
    ],
    recorded: { lost: true, manner: 'capsized' }, hours: 12,
  },
  {
    id: 'princeton', name: 'Princeton', source: 'W62', heldOut: false, ship: 'princeton', time: day(1944, 10, 24),
    before: { fireLoad: 0.45, armed: 6, fuel: 'secured', alongsideFrom: 1800, alongsideUntil: 3.83 * HOUR },
    events: [{ atSeconds: 0, kind: 'bomb', along: 0.55, weapon: '250 kg' }],
    recorded: { lost: true, hours: [5.7, 5.8] }, hours: 12,
  },
  {
    id: 'quincy', name: 'Quincy', source: 'W29', heldOut: false, ship: 'quincy', time: day(1942, 8, 8),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_20CM, count: 26, overSeconds: 1200, rangeYards: 5000 },
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_13CM, count: 10, overSeconds: 1200, rangeYards: 5000 },
      { atSeconds: 900, kind: 'torpedo', from: 'port', weapon: TYPE_93, count: 2, overSeconds: 60 },
    ],
    recorded: { lost: true, hours: [0.6, 0.7], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'ralph-talbot', name: 'Ralph Talbot', source: 'S41, W51', heldOut: true, ship: 'ralph-talbot', time: day(1942, 8, 8),
    events: [{ atSeconds: 0, kind: 'shells', weapon: JAPAN_14CM, count: 5, overSeconds: 300, rangeYards: 5000 }],
    recorded: { lost: false, listDegrees: [15, 20] }, hours: 16,
  },
  {
    id: 'san-francisco', name: 'San Francisco', source: 'W26', heldOut: false, ship: 'san-francisco', time: day(1942, 11, 12),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_36CM, count: 2, overSeconds: 300, rangeYards: 3000 },
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_13CM, count: 43, overSeconds: 900, rangeYards: 3000 },
    ],
    recorded: { lost: false }, hours: 16,
  },
  {
    id: 'saratoga', name: 'Saratoga', source: 'W19', heldOut: false, ship: 'saratoga', time: day(1942, 1, 11),
    before: { fireLoad: 0.1, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.45, from: 'port', weapon: 'ijn-53cm-type-89' }],
    recorded: { lost: false }, hours: 36,
  },
  {
    id: 'selfridge', name: 'Selfridge', source: 'W50', heldOut: true, ship: 'selfridge', time: day(1943, 10, 6),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.18, from: 'starboard', weapon: TYPE_93 }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'shinano', name: 'Shinano', source: 'J2', heldOut: false, ship: 'shinano', time: day(1944, 11, 28),
    before: { unready: true, fireLoad: 0, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'torpedo', from: 'starboard', weapon: TORPEX, count: 4, overSeconds: 30 }],
    recorded: { lost: true, hours: [7.3, 7.7], manner: 'capsized', listDegrees: [9, 13] }, hours: 24,
  },
  {
    id: 'shoho', name: 'Shoho', source: 'J3, UC', heldOut: false, ship: 'shoho', time: day(1942, 5, 7),
    before: { fireLoad: 0.4, armed: 5, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'bomb', weapon: '454 kg', count: 6, overSeconds: 600 },
      { atSeconds: 60, kind: 'torpedo', weapon: 'usn-22in-mark-13', count: 6, overSeconds: 540 },
    ],
    recorded: { lost: true, hours: [0.15, 0.25], manner: 'capsized' }, hours: 8,
    note: '"Several bombs and many aircraft torpedoes" taken as six of each.',
  },
  {
    id: 'shokaku-coral-sea', name: 'Shokaku (Coral Sea)', source: 'U8, U10', heldOut: true, ship: 'shokaku', time: day(1942, 5, 8),
    before: { fireLoad: 0.15, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.05, weapon: '454 kg' },
      { atSeconds: 300, kind: 'bomb', along: 0.92, weapon: '454 kg' },
    ],
    recorded: { lost: false }, hours: 14,
  },
  {
    id: 'shokaku-philippine-sea', name: 'Shokaku (Philippine Sea)', source: 'J3', heldOut: false, ship: 'shokaku', time: day(1944, 6, 19),
    before: { fireLoad: 0.25, fuel: 'secured' },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.24, from: 'starboard', weapon: TORPEX },
      { atSeconds: 5, kind: 'torpedo', along: 0.4, from: 'starboard', weapon: TORPEX },
      { atSeconds: 10, kind: 'torpedo', along: 0.55, from: 'starboard', weapon: TORPEX },
    ],
    recorded: { lost: true, hours: [2.5, 5], manner: 'burned' }, hours: 14,
  },
  {
    id: 'shokaku-santa-cruz', name: 'Shokaku (Santa Cruz)', source: 'U16', heldOut: false, ship: 'shokaku', time: day(1942, 10, 26),
    before: { fireLoad: 0, fuel: 'purged' },
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.5, weapon: '454 kg', count: 4, overSeconds: 60 },
      { atSeconds: 60, kind: 'bomb', along: 0.74, weapon: '454 kg', count: 2, overSeconds: 20 },
    ],
    recorded: { lost: false }, hours: 14,
  },
  {
    id: 'sims', name: 'Sims', source: 'S41', heldOut: true, ship: 'sims', time: day(1942, 5, 7),
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.45, weapon: '250 kg' },
      { atSeconds: 5, kind: 'bomb', along: 0.6, weapon: '250 kg' },
      { atSeconds: 10, kind: 'bomb', weapon: '250 kg' },
    ],
    recorded: { lost: true, manner: 'brokeInTwo' }, hours: 12,
  },
  {
    id: 'soryu', name: 'Soryu', source: 'J3', heldOut: false, ship: 'soryu', time: day(1942, 6, 4),
    before: { fireLoad: 1, armed: 18, fuel: 'inUse' },
    events: [{ atSeconds: 0, kind: 'bomb', weapon: '454 kg', count: 3, overSeconds: 180 }],
    recorded: { lost: true, hours: [8.8, 9.2], manner: 'burned' }, hours: 16,
    note: '"Several bombs" taken as three.',
  },
  {
    id: 'south-dakota', name: 'South Dakota', source: 'W57', heldOut: false, ship: 'south-dakota', time: day(1942, 11, 14),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_20CM, count: 18, overSeconds: 600, rangeYards: 5500 },
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_14CM, count: 7, overSeconds: 600, rangeYards: 5500 },
      { atSeconds: 120, kind: 'shells', weapon: JAPAN_36CM, count: 1, rangeYards: 11000 },
    ],
    recorded: { lost: false, listDegrees: [0.5, 1] }, hours: 12,
  },
  {
    id: 'strong', name: 'Strong', source: 'W50', heldOut: true, ship: 'strong', time: day(1943, 7, 4),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.47, from: 'port', weapon: TYPE_93 }],
    recorded: { lost: true, hours: [0.6, 0.7], manner: 'brokeInTwo', listDegrees: [12, 18] }, hours: 12,
  },
  {
    id: 'suzutsuki', name: 'Suzutsuki', source: 'J3', heldOut: false, ship: 'suzutsuki', time: day(1945, 4, 7),
    events: [
      { atSeconds: 0, kind: 'bomb', along: 0.28, weapon: '227 kg' },
      { atSeconds: 5, kind: 'nearMiss', weapon: '227 kg', count: 2, overSeconds: 10 },
    ],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'suzuya', name: 'Suzuya', source: 'J3', heldOut: false, ship: 'suzuya', time: day(1944, 10, 24),
    events: [{ atSeconds: 0, kind: 'nearMiss', weapon: '227 kg', count: 3, overSeconds: 60 }],
    recorded: { lost: true, hours: [2.3, 2.4] }, hours: 12,
    note: '"Near misses" taken as three.',
  },
  {
    id: 'taiho', name: 'Taiho', source: 'J2', heldOut: true, ship: 'taiho', time: day(1944, 6, 18),
    before: { fireLoad: 0.25, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.22, from: 'starboard', weapon: TORPEX }],
    recorded: { lost: true, hours: [6.4, 6.6], manner: 'burned' }, hours: 16,
  },
  {
    id: 'takao', name: 'Takao', source: 'J3', heldOut: false, ship: 'takao', time: day(1944, 10, 23),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.75, from: 'starboard', weapon: TORPEX },
      { atSeconds: 5, kind: 'torpedo', along: 0.92, from: 'starboard', weapon: TORPEX },
    ],
    recorded: { lost: false }, hours: 36,
  },
  {
    id: 'tama', name: 'Tama', source: 'J3', heldOut: false, ship: 'tama', time: day(1944, 10, 25),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.65, from: 'starboard', weapon: TORPEX },
      { atSeconds: 5, kind: 'torpedo', along: 0.8, from: 'starboard', weapon: TORPEX },
    ],
    recorded: { lost: true, hours: [0.19, 0.21], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'tenryu', name: 'Tenryu', source: 'J3', heldOut: true, ship: 'tenryu', time: day(1942, 12, 18),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.75, from: 'starboard', weapon: MARK_14 }],
    recorded: { lost: true, manner: 'capsized' }, hours: 16,
  },
  {
    id: 'vincennes', name: 'Vincennes', source: 'W29', heldOut: false, ship: 'vincennes', time: day(1942, 8, 8),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_20CM, count: 40, overSeconds: 1200, rangeYards: 5000 },
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_13CM, count: 17, overSeconds: 1200, rangeYards: 5000 },
      { atSeconds: 300, kind: 'torpedo', from: 'port', weapon: TYPE_93, count: 2, overSeconds: 60 },
    ],
    recorded: { lost: true, hours: [0.9, 0.95], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'walke', name: 'Walke', source: 'S41', heldOut: false, ship: 'walke', time: day(1942, 11, 14),
    events: [
      { atSeconds: 0, kind: 'shells', weapon: JAPAN_14CM, count: 5, overSeconds: 120, rangeYards: 6000 },
      { atSeconds: 120, kind: 'torpedo', along: 0.23, from: 'starboard', weapon: TYPE_93 },
    ],
    recorded: { lost: true, manner: 'plunged' }, hours: 12,
    note: '"Gunfire" taken as five hits.',
  },
  {
    id: 'wasp', name: 'Wasp', source: 'W39', heldOut: true, ship: 'wasp', time: day(1942, 9, 15),
    before: { fireLoad: 0.7, armed: 10, fuel: 'inUse' },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.24, from: 'starboard', weapon: TYPE_95 },
      { atSeconds: 5, kind: 'torpedo', along: 0.3, from: 'starboard', weapon: TYPE_95 },
    ],
    recorded: { lost: true, hours: [0.55, 0.6], manner: 'burned' }, hours: 8,
  },
  {
    id: 'yamato-truk', name: 'Yamato (north of Truk)', source: 'J2', heldOut: false, ship: 'yamato', time: day(1943, 12, 25),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.75, from: 'starboard', weapon: TORPEX }],
    recorded: { lost: false, listDegrees: [2, 3] }, hours: 24,
  },
  {
    id: 'yamato-kyushu', name: 'Yamato (off Kyushu)', source: 'J2, J3', heldOut: false, ship: 'yamato', time: day(1945, 4, 7),
    events: [
      { atSeconds: 0, kind: 'bomb', weapon: '454 kg', count: 4, overSeconds: 1200 },
      { atSeconds: 300, kind: 'torpedo', from: 'port', weapon: AIR_TORPEX, count: 7, overSeconds: 1.4 * HOUR },
      { atSeconds: 1800, kind: 'torpedo', from: 'starboard', weapon: AIR_TORPEX, count: 2, overSeconds: 1800 },
    ],
    recorded: { lost: true, manner: 'capsized' }, hours: 14,
    note: 'How long the attacks were spread over is judgement, so no time to her loss is given.',
  },
  {
    id: 'yorktown-bombs', name: 'Yorktown (bombs)', source: 'W25', heldOut: true, ship: 'yorktown', time: day(1942, 6, 4),
    before: { fireLoad: 0.15, fuel: 'purged' },
    events: [{ atSeconds: 0, kind: 'bomb', weapon: '250 kg', count: 3, overSeconds: 180 }],
    recorded: { lost: false, firesOutHours: [0.8, 1.2] }, hours: 12,
  },
  {
    id: 'yorktown-torpedoes', name: 'Yorktown (torpedoes)', source: 'W25', heldOut: false, ship: 'yorktown', time: day(1942, 6, 5),
    before: { fireLoad: 0.05, fuel: 'purged' },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.42, from: 'port', weapon: AIR_TORPEDO },
      { atSeconds: 30, kind: 'torpedo', along: 0.52, from: 'port', weapon: AIR_TORPEDO },
      { atSeconds: 46.5 * HOUR, kind: 'torpedo', along: 0.45, from: 'starboard', weapon: 'ijn-53cm-type-89' },
      { atSeconds: 46.5 * HOUR + 5, kind: 'torpedo', along: 0.55, from: 'starboard', weapon: 'ijn-53cm-type-89' },
    ],
    recorded: { lost: true, hours: [61, 63], manner: 'capsized', listDegrees: [17, 23] }, hours: 70,
    note: 'The three bombs she had already taken are not run.',
  },
  {
    id: 'yubari', name: 'Yubari', source: 'J3', heldOut: false, ship: 'yubari', time: day(1944, 4, 27),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.4, from: 'port', weapon: TORPEX }],
    recorded: { lost: true, hours: [23.5, 24.5], manner: 'plunged' }, hours: 48,
  },
  {
    id: 'zellars-hadley-stormes', name: 'Zellars, Hadley and Stormes', source: 'W51', heldOut: true, ship: 'zellars', time: day(1945, 5, 11),
    events: [{ atSeconds: 0, kind: 'bomb', weapon: '250 kg' }],
    recorded: { lost: false, firesOutHours: [0.25, 0.42] }, hours: 12,
    note: 'Three ships in one case. Each suicide aircraft is run as a bomb.',
  },
  {
    id: 'zuiho-engano', name: 'Zuiho (Cape Engano)', source: 'J3', heldOut: false, ship: 'zuiho', time: day(1944, 10, 25),
    before: { fireLoad: 0.05, fuel: 'purged' },
    events: [
      { atSeconds: 0, kind: 'bomb', weapon: '227 kg' },
      { atSeconds: 4 * HOUR, kind: 'torpedo', along: 0.8, weapon: AIR_TORPEX },
      { atSeconds: 4 * HOUR, kind: 'nearMiss', weapon: '227 kg', count: 7, overSeconds: 1200 },
    ],
    recorded: { lost: true }, hours: 16,
    note: 'She sank two hours after the torpedo; the four hours between bomb and torpedo are judgement, so no time is given.',
  },
  {
    id: 'zuiho-santa-cruz', name: 'Zuiho (Santa Cruz)', source: 'U16', heldOut: false, ship: 'zuiho', time: day(1942, 10, 25),
    before: { fireLoad: 0.05, fuel: 'secured' },
    events: [{ atSeconds: 0, kind: 'bomb', along: 0.8, weapon: '227 kg' }],
    recorded: { lost: false }, hours: 12,
  },
]

const AIR_TYPE_91 = 'ijn-45cm-type-91'

/**
 * Seventeen more: battleships, battlecruisers, a fleet carrier and a cruiser torpedoed, sunk and saved, kept apart from
 * the ninety-eight so that those scores stay comparable. All are held out: nothing is set by them. Where each was read,
 * the weights not in the data and how good the places are is in `doc/torpedo-damage-design.md` (sections 2.3 and 10).
 */
export const LARGE_SHIP_CASES: DamageCase[] = [
  {
    id: 'ark-royal', name: 'Ark Royal', source: 'Wikipedia', heldOut: true, ship: 'ark-royal', time: day(1941, 11, 13),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.42, from: 'starboard', weapon: G7E }],
    recorded: { lost: true, hours: [14, 15], manner: 'capsized', listDegrees: [18, 18] }, hours: 30,
  },
  {
    id: 'barham', name: 'Barham', source: 'Wikipedia', heldOut: true, ship: 'valiant', time: day(1941, 11, 25),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.45, from: 'port', weapon: G7E },
      { atSeconds: 1, kind: 'torpedo', along: 0.5, from: 'port', weapon: G7E },
      { atSeconds: 2, kind: 'torpedo', along: 0.55, from: 'port', weapon: G7E },
    ],
    recorded: { lost: true, hours: [0.05, 0.08], manner: 'capsized' }, hours: 8,
    note: 'Run as Valiant, of her class but rebuilt, which Barham was not.',
  },
  {
    id: 'california', name: 'California', source: 'Wikipedia', heldOut: true, ship: 'california', time: day(1941, 12, 7),
    before: { unready: true },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.33, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 10, kind: 'torpedo', along: 0.65, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 2400, kind: 'bomb', along: 0.37, weapon: '250 kg' },
      { atSeconds: 2400, kind: 'nearMiss', along: 0.1, from: 'port', weapon: '250 kg' },
    ],
    recorded: { lost: true, hours: [60, 80], manner: 'foundered' }, hours: 96,
  },
  {
    id: 'indianapolis', name: 'Indianapolis', source: 'Wikipedia', heldOut: true, ship: 'indianapolis', time: day(1945, 7, 30),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.05, from: 'starboard', weapon: TYPE_95 },
      { atSeconds: 3, kind: 'torpedo', along: 0.45, from: 'starboard', weapon: TYPE_95 },
    ],
    recorded: { lost: true, hours: [0.18, 0.22], manner: 'capsized' }, hours: 8,
  },
  {
    id: 'kongo', name: 'Kongo', source: 'Tully', heldOut: true, ship: 'kongo', time: day(1944, 11, 21),
    before: { heavySea: true },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.07, from: 'port', weapon: TORPEX },
      { atSeconds: 5, kind: 'torpedo', along: 0.54, from: 'port', weapon: TORPEX },
    ],
    recorded: { lost: true, hours: [2.3, 2.5], manner: 'capsized', listDegrees: [12, 15] }, hours: 12,
    note: 'The chain locker, and "aft of amidships, port side, under the No. 2 stack". The sea was fairly calm at the hits and a gale within the hour; she steamed on at 16 knots, which is not run.',
  },
  {
    id: 'maryland-1944', name: 'Maryland (Saipan)', source: 'Wikipedia', heldOut: true, ship: 'maryland', time: day(1944, 6, 22),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.02, from: 'starboard', weapon: '240 kg' }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'musashi-1944-3-29', name: 'Musashi (Palau)', source: 'Wikipedia', heldOut: true, ship: 'musashi', time: day(1944, 3, 29),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.06, weapon: TORPEX }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'nelson-1941', name: 'Nelson', source: 'Wikipedia', heldOut: true, ship: 'nelson', time: day(1941, 9, 27),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.08, weapon: '170 kg' }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'nevada-torpedo', name: 'Nevada (the torpedo alone)', source: 'Wikipedia', heldOut: true, ship: 'nevada', time: day(1941, 12, 7),
    before: { unready: true },
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.27, from: 'port', weapon: AIR_TYPE_91 }],
    recorded: { lost: false, listDegrees: [4, 5] }, hours: 12,
    note: 'She was beached after five bombs or more; the torpedo had been contained and she was under way.',
  },
  {
    id: 'oklahoma', name: 'Oklahoma', source: 'Wikipedia', heldOut: true, ship: 'oklahoma', time: day(1941, 12, 7),
    before: { unready: true },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.35, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 20, kind: 'torpedo', along: 0.42, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 40, kind: 'torpedo', along: 0.5, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 120, kind: 'torpedo', along: 0.56, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 180, kind: 'torpedo', along: 0.62, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 400, kind: 'torpedo', along: 0.45, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 420, kind: 'torpedo', along: 0.55, from: 'port', weapon: AIR_TYPE_91 },
    ],
    recorded: { lost: true, hours: [0.15, 0.25], manner: 'capsized' }, hours: 12,
  },
  {
    id: 'pennsylvania-1945', name: 'Pennsylvania', source: 'DANFS', heldOut: true, ship: 'pennsylvania', time: day(1945, 8, 12),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.95, from: 'starboard', weapon: '240 kg', shaft: true }],
    recorded: { lost: false }, hours: 24,
    note: 'Two screws blown off, one shaft bent and one cracked, by a letter of one of her crew; the side is by the screws\' numbers. The tugs that helped to pump her are not run.',
  },
  {
    id: 'prince-of-wales', name: 'Prince of Wales', source: 'MoD 2019, Gazette', heldOut: true, ship: 'prince-of-wales', time: day(1941, 12, 10),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.89, from: 'port', weapon: AIR_TYPE_91, shaft: true, tunnel: true },
      { atSeconds: 2340, kind: 'torpedo', along: 0.02, from: 'starboard', weapon: AIR_TYPE_91 },
      { atSeconds: 2345, kind: 'torpedo', along: 0.92, from: 'starboard', weapon: AIR_TYPE_91, shaft: true, tunnel: false },
      { atSeconds: 2430, kind: 'torpedo', along: 0.3, from: 'starboard', weapon: AIR_TYPE_91 },
      { atSeconds: 3600, kind: 'bomb', along: 0.5, weapon: '500 kg' },
      { atSeconds: 3600, kind: 'nearMiss', along: 0.6, from: 'port', weapon: '500 kg', count: 2, overSeconds: 5 },
    ],
    recorded: { lost: true, hours: [1.55, 1.65], manner: 'capsized', listDegrees: [9, 11.5] }, hours: 8,
  },
  {
    id: 'ramillies-1942', name: 'Ramillies', source: 'Wikipedia', heldOut: true, ship: 'ramillies', time: day(1942, 5, 30),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.2, from: 'port', weapon: '350 kg' }],
    recorded: { lost: false }, hours: 24,
  },
  {
    id: 'repulse', name: 'Repulse', source: 'Gazette, BS14', heldOut: true, ship: 'repulse', time: day(1941, 12, 10),
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.5, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 200, kind: 'torpedo', along: 0.86, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 260, kind: 'torpedo', along: 0.6, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 270, kind: 'torpedo', along: 0.72, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 280, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: AIR_TYPE_91 },
    ],
    recorded: { lost: true, hours: [0.15, 0.2], manner: 'capsized' }, hours: 8,
  },
  {
    id: 'resolution-1940', name: 'Resolution', source: 'Wikipedia', heldOut: true, ship: 'resolution', time: day(1941, 12, 8),
    events: [{ atSeconds: 0, kind: 'torpedo', along: 0.45, from: 'port', weapon: '310 kg' }],
    recorded: { lost: false }, hours: 24,
    note: 'Hit on 25 September 1940; run at the war\'s start, before which there are no crews in the data.',
  },
  {
    id: 'royal-oak', name: 'Royal Oak', source: 'Wikipedia', heldOut: true, ship: 'royal-sovereign', time: day(1941, 12, 8),
    before: { unready: true },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.03, from: 'starboard', weapon: G7E },
      { atSeconds: 720, kind: 'torpedo', along: 0.4, from: 'starboard', weapon: G7E },
      { atSeconds: 722, kind: 'torpedo', along: 0.5, from: 'starboard', weapon: G7E },
      { atSeconds: 724, kind: 'torpedo', along: 0.6, from: 'starboard', weapon: G7E },
    ],
    recorded: { lost: true, hours: [0.2, 0.45], manner: 'capsized' }, hours: 8,
    note: 'Sunk on 14 October 1939; run as her sister, at the war\'s start.',
  },
  {
    id: 'west-virginia', name: 'West Virginia', source: 'Wikipedia', heldOut: true, ship: 'west-virginia', time: day(1941, 12, 7),
    before: { unready: true },
    events: [
      { atSeconds: 0, kind: 'torpedo', along: 0.3, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 30, kind: 'torpedo', along: 0.42, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 60, kind: 'torpedo', along: 0.47, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 120, kind: 'torpedo', along: 0.52, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 180, kind: 'torpedo', along: 0.57, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 240, kind: 'torpedo', along: 0.61, from: 'port', weapon: AIR_TYPE_91 },
      { atSeconds: 300, kind: 'torpedo', along: 0.96, from: 'port', weapon: AIR_TYPE_91, shaft: false },
      { atSeconds: 900, kind: 'bomb', count: 2, overSeconds: 30, weapon: '800 kg' },
    ],
    recorded: { lost: true, manner: 'foundered' }, hours: 12,
    note: 'She sank upright in harbour, counter-flooded at once.',
  },
]
