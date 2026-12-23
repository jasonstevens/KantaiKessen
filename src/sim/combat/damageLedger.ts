import { timeFromGmt } from '../core/clock.ts'
import { type CaseBefore, type CaseEvent, DAMAGE_CASES, type DamageCase } from './damageCases.ts'

/**
 * The ledger of both navies (`doc/japan-damage-control-design.md`, section 9): every recorded attack in which a torpedo
 * exploded against a cruiser or a carrier, survivors as well as losses, and every American destroyer hit by one torpedo
 * whose place is on record. It tests whether the damage model gives the gap between the navies, and for the right reason
 * (section 7). Every event is held out: nothing is set by it.
 *
 * Hits are the movement records' (combinedfleet.com) and the Bureau of Ships' summaries of war damage; a frame number is
 * turned into a share of her length (four feet to a frame in cruisers and larger, 21 inches in destroyers). Where the
 * record gives no place, none is given and the runner spreads it by seed. Where it says "aft" or "amidships" for two
 * torpedoes they are put a tenth of her length apart. A ship that is not in the data is run as another of her class.
 *
 * Used by `scripts/damageLedger.ts` and the test only.
 */
/** One per line, in the order of the design's section 7. */
export type LedgerBucket =
  | 'A1'
  | 'A2'
  | 'A3'
  | 'B'
  | 'C'
  | 'D'
  | 'F'
  | 'G'

export interface LedgerEvent extends DamageCase {
  bucket: LedgerBucket
  /** Counted as lost in the record, though it was not this damage that ended her. */
  otherHand?: 'finished by her own side' | 'broke up weeks later' | 'rammed'
}

/** An American torpedo of 1942 and 1943, still of TNT. */
const MARK_13 = 'usn-22in-mark-13'
const MARK_14 = 'usn-21in-mark-14'
/** From December 1943, of torpex: a submarine's and an aircraft's, as `damageCases.ts` reckons them. */
const TORPEX = '432 kg'
const AIR_TORPEX = '408 kg'
const BRITISH = 'rn-21in-mark-viii'
const AIR_JAPAN = '237 kg'
const TYPE_93 = 'ijn-61cm-type-93'
const TYPE_95 = 'ijn-53cm-type-95'
const GERMAN = 'km-53cm-g7e'
const HOUR = 3600

type Hit = Omit<CaseEvent, 'atSeconds' | 'kind' | 'weapon'>

const torpedo = (weapon: string, hit: Hit = {}, atSeconds = 0): CaseEvent => ({ atSeconds, kind: 'torpedo', weapon, ...hit })
/** Two torpedoes the record puts in one part of the ship. */
const pair = (weapon: string, along: number, hit: Hit = {}, atSeconds = 0): CaseEvent[] => [torpedo(weapon, { ...hit, along: along - 0.05 }, atSeconds), torpedo(weapon, { ...hit, along: along + 0.05 }, atSeconds + 10)]
const several = (weapon: string, count: number, overSeconds: number, hit: Hit = {}, atSeconds = 0): CaseEvent => torpedo(weapon, { ...hit, count, overSeconds }, atSeconds)
const bombs = (kg: number, count: number, overSeconds = 60, atSeconds = 0): CaseEvent => ({ atSeconds, kind: 'bomb', weapon: `${kg} kg`, count, overSeconds })
const shells = (weapon: string, count: number, overSeconds: number, rangeYards: number, atSeconds = 0): CaseEvent => ({ atSeconds, kind: 'shells', weapon, count, overSeconds, rangeYards })

interface Rest {
  before?: CaseBefore
  hours?: number
  note?: string
  otherHand?: LedgerEvent['otherHand']
  /** The ship she is run as, where she is not in the data or two events would share a name. */
  as?: string
  name?: string
}

/** One of the ledger's events. `day` is year, month, day. */
function event(bucket: LedgerBucket, id: string, [year, month, date]: [number, number, number], lost: boolean, events: CaseEvent[], { as, name, before, hours = 30, note, otherHand }: Rest = {}): LedgerEvent {
  const ship = as ?? id
  return {
    id: `${id}-${year}-${month}-${date}`,
    name: name ?? `${id[0]?.toUpperCase()}${id.slice(1)}`,
    source: bucket === 'C' || bucket === 'A2' ? 'B42, B43, B44' : 'T',
    heldOut: true,
    ship,
    time: timeFromGmt(year, month, date),
    ...(before && { before }),
    events,
    recorded: { lost },
    hours,
    ...(note !== undefined && { note }),
    bucket,
    ...(otherHand && { otherHand }),
  }
}

/** An event that is one of the recorded cases already, run as it is there. The record here is whether she was lost by any hand. */
function known(bucket: LedgerBucket, id: string, otherHand?: LedgerEvent['otherHand']): LedgerEvent {
  const item = DAMAGE_CASES.find(each => each.id === id)
  if (!item) throw new Error(`There is no case "${id}".`)
  return { ...item, heldOut: true, bucket, ...(otherHand && { otherHand, recorded: { ...item.recorded, lost: true } }) }
}

const OWN_SIDE = 'finished by her own side' as const
/** A carrier not in action: some aircraft in the hangar, petrol lines shut. */
const PASSAGE: CaseBefore = { fireLoad: 0.2, fuel: 'secured' }

export const LEDGER: LedgerEvent[] = [
  // Japanese cruisers of 6,500 tons and more, one or two torpedoes and nothing else.
  event('A1', 'agano', [1943, 11, 11], false, [torpedo(MARK_13, { along: 0.95 })]),
  event('A1', 'agano', [1943, 11, 12], false, [torpedo(MARK_14)]),
  event('A1', 'agano', [1944, 2, 16], true, pair(TORPEX, 0.45, { from: 'starboard' })),
  event('A1', 'aoba', [1944, 10, 23], false, [torpedo(TORPEX, { along: 0.6 })]),
  event('A1', 'takao', [1944, 10, 23], false, pair(TORPEX, 0.85, { from: 'starboard' })),
  event('A1', 'myoko', [1944, 10, 24], false, [torpedo(AIR_TORPEX, { along: 0.8 })]),
  event('A1', 'myoko', [1944, 12, 13], false, [torpedo(TORPEX)]),
  event('A1', 'kumano', [1944, 10, 25], false, [torpedo(TORPEX, { along: 0.05 })]),
  event('A1', 'kumano', [1944, 11, 6], false, [torpedo(TORPEX, { along: 0.05, from: 'starboard' }), torpedo(TORPEX, { along: 0.6, from: 'starboard' }, 10)]),
  known('A1', 'noshiro'),

  // American cruisers, the same.
  event('A2', 'helena', [1941, 12, 7], false, [torpedo(AIR_JAPAN, { along: 0.49, from: 'starboard' })]),
  event('A2', 'raleigh', [1941, 12, 7], false, [torpedo(AIR_JAPAN, { along: 0.4, from: 'port' }), bombs(250, 1)], { note: 'The bomb went through her and burst in the water; run as an ordinary one.' }),
  known('A2', 'chicago-savo'),
  known('A2', 'chester'),
  known('A2', 'portland'),
  known('A2', 'juneau'),
  known('A2', 'new-orleans'),
  known('A2', 'minneapolis'),
  known('A2', 'pensacola'),
  known('A2', 'northampton'),
  event('A2', 'honolulu', [1943, 7, 13], false, [torpedo(TYPE_93, { along: 0.07, from: 'starboard' })]),
  event('A2', 'st-louis', [1943, 7, 13], false, [torpedo(TYPE_93, { along: 0.04, from: 'starboard' })]),
  event('A2', 'birmingham', [1943, 11, 8], false, [torpedo(AIR_JAPAN, { along: 0.13, from: 'port' }), bombs(60, 2)]),
  known('A2', 'denver'),
  known('A2', 'canberra'),
  known('A2', 'houston'),
  event('A2', 'honolulu', [1944, 10, 20], false, [torpedo(AIR_JAPAN, { along: 0.34, from: 'port' })]),
  event('A2', 'reno', [1944, 11, 3], false, [torpedo(TYPE_95, { along: 0.69, from: 'port' })]),

  // Japanese cruisers under 5,500 tons, one or two torpedoes and nothing else.
  event('A3', 'naka', [1942, 4, 1], false, [torpedo(MARK_14, { along: 0.35, from: 'starboard' })]),
  event('A3', 'tenryu', [1942, 12, 18], true, pair(MARK_14, 0.8)),
  event('A3', 'natori', [1943, 1, 9], false, [torpedo(MARK_14, { along: 0.95 })]),
  event('A3', 'kuma', [1944, 1, 11], true, pair(BRITISH, 0.8, { from: 'starboard' }), { note: 'Her own depth charges went off on the quarterdeck seven minutes after; nothing here does that.' }),
  event('A3', 'kitakami', [1944, 1, 27], false, pair(BRITISH, 0.8)),
  event('A3', 'tatsuta', [1944, 3, 13], true, [torpedo(TORPEX, { along: 0.62, from: 'starboard' })]),
  event('A3', 'yubari', [1944, 4, 27], true, [torpedo(TORPEX, { along: 0.35, from: 'starboard' })]),
  event('A3', 'oi', [1944, 7, 19], true, [torpedo(TORPEX, { along: 0.65, from: 'port' })], { before: { heavySea: true } }),
  event('A3', 'nagara', [1944, 8, 7], true, [torpedo(TORPEX, { along: 0.75, from: 'starboard' })]),
  event('A3', 'natori', [1944, 8, 18], true, [torpedo(TORPEX, { along: 0.4, from: 'port' }), torpedo(TORPEX, { along: 0.5, from: 'starboard' }, 3000)]),
  event('A3', 'abukuma', [1944, 10, 25], false, [torpedo(MARK_13, { along: 0.36 })], { note: 'As her recorded case; the bombs of the next day are not run.' }),
  event('A3', 'isuzu', [1944, 11, 19], false, [torpedo(TORPEX, { along: 0.95 })]),

  // Three torpedoes or more, both navies.
  known('B', 'kako'),
  known('B', 'atago'),
  known('B', 'maya'),
  event('B', 'chikuma', [1944, 10, 25], true, [torpedo(AIR_TORPEX), ...pair(AIR_TORPEX, 0.5, {}, 2 * HOUR), several(AIR_TORPEX, 3, 20, {}, 4 * HOUR)]),
  event('B', 'tama', [1944, 10, 25], true, [torpedo(AIR_TORPEX, { along: 0.45 }), several(TORPEX, 2, 10, {}, 6 * HOUR)]),
  event('B', 'nachi', [1944, 11, 5], true, [several(AIR_TORPEX, 5, 600), bombs(454, 5, 600)], { note: '"Many" torpedoes and bombs taken as five of each.' }),
  event('B', 'kumano', [1944, 11, 25], true, [several(AIR_TORPEX, 5, 300), bombs(454, 4, 300)]),
  event('B', 'isuzu', [1945, 4, 7], true, [torpedo(TORPEX), several(TORPEX, 3, 10, {}, HOUR)]),
  event('B', 'yahagi', [1945, 4, 7], true, [several(AIR_TORPEX, 7, 5400), bombs(454, 12, 5400)]),
  event('B', 'haguro', [1945, 5, 16], true, [several(BRITISH, 3, 60)]),
  event('B', 'ashigara', [1945, 6, 8], true, [several(BRITISH, 5, 20)]),
  known('B', 'chicago-rennell'),
  known('B', 'helena'),

  // Torpedoes with heavy gunfire or bombs, both navies.
  known('F', 'furutaka'),
  event('F', 'jintsu', [1943, 7, 13], true, [shells('usn-6in-47-mark-16', 10, 600, 9000), several('usn-21in-mark-15', 2, 20, {}, 900)], { note: '"Gunfire and torpedoes" taken as ten hits and two.' }),
  event('F', 'katori', [1944, 2, 17], true, [torpedo(AIR_TORPEX), shells('usn-5in-38-mark-12', 60, 780, 9000, 4 * HOUR), shells('usn-8in-55-mark-9', 20, 780, 12000, 4 * HOUR)], { note: 'The counts of shells are judgement.' }),
  event('F', 'naka', [1944, 2, 17], true, [torpedo(AIR_TORPEX), bombs(454, 1, 0, 600)]),
  event('F', 'kashii', [1945, 1, 12], true, [torpedo(AIR_TORPEX), bombs(227, 2)]),
  known('F', 'quincy'),
  known('F', 'vincennes'),
  known('F', 'atlanta', OWN_SIDE),

  // American destroyers, one torpedo and nothing else, whose place is recorded.
  event('C', 'kearny', [1941, 10, 17], false, [torpedo(GERMAN, { along: 0.37, from: 'starboard' })]),
  event('C', 'blakeley', [1942, 5, 25], false, [torpedo(GERMAN, { along: 0.11, from: 'port' })], { as: 'pope', note: 'Run as Pope, another flush-decker.' }),
  known('C', 'hammann'),
  known('C', 'blue', OWN_SIDE),
  known('C', 'obrien', 'broke up weeks later'),
  event('C', 'porter', [1942, 10, 26], true, [torpedo(TYPE_95, { along: 0.42 })], { otherHand: OWN_SIDE }),
  known('C', 'hambleton'),
  known('C', 'benham', OWN_SIDE),
  known('C', 'la-vallette'),
  known('C', 'strong'),
  event('C', 'gwin', [1943, 7, 13], true, [torpedo(TYPE_93, { along: 0.77, from: 'port' })], { otherHand: OWN_SIDE, note: 'Afloat seven hours, then sunk by her own side.' }),
  event('C', 'rowan', [1943, 9, 11], true, [torpedo(GERMAN, { along: 0.8, from: 'port' })], { as: 'benham', note: 'Run as Benham, her sister. Her after magazines, or her depth charges, went up at once.' }),
  event('C', 'henley', [1943, 10, 3], true, [torpedo(TYPE_95, { along: 0.37, from: 'port' })]),
  known('C', 'chevalier', 'rammed'),
  known('C', 'selfridge'),
  event('C', 'buck', [1943, 10, 9], true, [torpedo(GERMAN, { along: 0.36, from: 'starboard' })], { as: 'hammann', note: 'Run as Hammann, her sister.' }),
  event('C', 'bristol', [1943, 10, 13], true, [torpedo(GERMAN, { along: 0.36, from: 'port' })], { as: 'gwin', note: 'Run as Gwin. The Bureau\'s summary has "about frame 70".' }),
  known('C', 'foote'),
  event('C', 'beatty', [1943, 11, 6], true, [torpedo(GERMAN, { along: 0.64, from: 'starboard' })], { as: 'gwin', note: 'Run as Gwin. The Bureau\'s summary has frame 124.' }),
  event('C', 'kendrick', [1943, 9, 2], false, [torpedo(GERMAN, { along: 0.97 })]),
  event('C', 'lansdale', [1944, 4, 20], true, [torpedo(GERMAN, { along: 0.37, from: 'starboard' })], { as: 'benson', note: 'Run as Benson, her sister.' }),
  event('C', 'nelson', [1944, 6, 12], false, [torpedo(GERMAN, { along: 0.91, from: 'starboard' })]),
  event('C', 'cooper', [1944, 12, 3], true, [torpedo(TYPE_93, { along: 0.5, from: 'starboard' })]),

  // Carriers, one or two torpedoes and nothing else.
  event('D', 'taiyo', [1942, 9, 28], false, [torpedo(MARK_14, { along: 0.85, from: 'starboard' })], { before: PASSAGE }),
  event('D', 'ryuho', [1942, 12, 12], false, [torpedo(MARK_14, { along: 0.5, from: 'starboard' })], { as: 'taigei', before: PASSAGE }),
  event('D', 'hiyo', [1943, 6, 10], false, [torpedo(MARK_14, { along: 0.05, from: 'starboard' }), torpedo(MARK_14, { along: 0.4, from: 'starboard' }, 10)], { before: PASSAGE }),
  event('D', 'taiyo', [1943, 9, 24], false, [torpedo(MARK_14, { along: 0.9, from: 'starboard' })], { before: PASSAGE }),
  event('D', 'junyo', [1943, 11, 5], false, [torpedo(MARK_14, { along: 0.95 })], { before: PASSAGE }),
  event('D', 'unyo', [1944, 1, 19], false, pair(TORPEX, 0.18, { from: 'starboard' }), { before: { fireLoad: 0, fuel: 'empty' }, note: 'Both hits were in her forward petrol tanks, "apparently empty".' }),
  known('D', 'taiho'),
  event('D', 'hiyo', [1944, 6, 20], true, [torpedo(AIR_TORPEX, { along: 0.6, from: 'starboard' })], { before: { fireLoad: 0.3, fuel: 'inUse' } }),
  event('D', 'taiyo', [1944, 8, 18], true, pair(TORPEX, 0.8, { from: 'starboard' }), { before: PASSAGE, note: 'One struck the after petrol tank.' }),
  event('D', 'unyo', [1944, 9, 17], true, [torpedo(TORPEX, { along: 0.65, from: 'starboard' }), torpedo(TORPEX, { along: 0.95, from: 'starboard' }, 10)], { before: { ...PASSAGE, heavySea: true }, note: 'Engine room and steering compartment; the sea got up and broke the shored bulkheads.' }),
  event('D', 'junyo', [1944, 12, 9], false, [torpedo(TORPEX, { along: 0.02, from: 'starboard' }), torpedo(TORPEX, { along: 0.6, from: 'starboard' }, 10)], { before: { fireLoad: 0, fuel: 'empty' } }),
  event('D', 'unryu', [1944, 12, 19], true, [torpedo(TORPEX, { along: 0.45, from: 'starboard' }), torpedo(TORPEX, { along: 0.25, from: 'starboard' }, 900)], { before: { fireLoad: 0.3, armed: 5, fuel: 'secured', heavySea: true }, note: 'The second set off the rocket aircraft and warheads stowed forward.' }),
  known('D', 'saratoga'),
  event('D', 'saratoga', [1942, 8, 31], false, [torpedo(TYPE_95, { along: 0.59, from: 'starboard' })], { before: PASSAGE }),
  known('D', 'wasp'),
  known('D', 'independence'),
  known('D', 'liscome-bay'),
  event('D', 'lexington-essex', [1943, 12, 4], false, [torpedo(AIR_JAPAN, { along: 0.9, from: 'starboard' })], { before: PASSAGE, name: 'Lexington (CV-16)' }),
  event('D', 'intrepid', [1944, 2, 17], false, [torpedo(AIR_JAPAN, { along: 0.96, from: 'starboard' })], { before: PASSAGE }),

  // Carriers, more torpedoes, or torpedoes with bombs.
  known('G', 'shoho'),
  event('G', 'ryujo', [1942, 8, 24], true, [bombs(454, 4, 600), torpedo(MARK_13, { along: 0.6, from: 'starboard' }, 300)], { before: { fireLoad: 0.2, fuel: 'secured' } }),
  event('G', 'chuyo', [1943, 12, 3], true, [torpedo(MARK_14, { along: 0.22, from: 'port' }), torpedo(MARK_14, { along: 0.6, from: 'port' }, 5.7 * HOUR), torpedo(MARK_14, { along: 0.25, from: 'port' }, 9.5 * HOUR)], { before: { ...PASSAGE, heavySea: true } }),
  known('G', 'shokaku-philippine-sea'),
  known('G', 'zuiho-engano'),
  event('G', 'zuikaku', [1944, 10, 25], true, [several(AIR_TORPEX, 7, 6 * HOUR), bombs(227, 5, 6 * HOUR)], { before: { fireLoad: 0.1, fuel: 'secured' } }),
  event('G', 'shinyo', [1944, 11, 17], true, [several(TORPEX, 4, 20, { from: 'starboard' })], { as: 'unyo', before: PASSAGE, note: 'Run as Unyo: she is not in the data as a carrier.' }),
  known('G', 'shinano'),
  known('G', 'lexington'),
  known('G', 'yorktown-torpedoes'),
  known('G', 'hornet', OWN_SIDE),
  event('G', 'block-island', [1944, 5, 29], true, [torpedo(GERMAN, { along: 0.03, from: 'port' }), torpedo(GERMAN, { along: 0.8, from: 'port' }, 2), torpedo(GERMAN, { along: 0.72, from: 'port' }, 600)], { as: 'altamaha', before: PASSAGE, note: 'Run as Altamaha, her sister.' }),
]
