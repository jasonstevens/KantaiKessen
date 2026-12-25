import { classInHistory, syncRebuilds, writtenRecord } from '../logistics/rebuild.ts'
import { newBase } from '../logistics/supply.ts'
import { shipRecord } from '../data/ships.ts'
import { type BenchForce, benchState } from '../combat/bench.ts'
import { timeFromGmt } from '../core/clock.ts'
import type { Experience, ShipType } from '../data/schema.ts'
import type { ShipState, SimState, Torpedo, World } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import type { Side } from '../unit/taskForce.ts'
import { addFloatplanes } from '../war/scenario.ts'
import { type Position, destination } from '../world/geometry.ts'
import { type Weather, fixWeather } from '../world/weather.ts'
import { planFlight } from './flights.ts'
import { planStrike } from './planStrike.ts'
import { markSearched } from './search.ts'
import { MASS_HOURS, specialOf } from './special.ts'
import { available, homeKey } from './squadrons.ts'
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
  /** Bases in it and who holds them. `landed`: so many of the enemy's men are ashore at it; `taken`: its side took it from the other. */
  bases: { id: string; side: Side; landed?: number; taken?: true }[]
  groups: { home: Home; side: Side; squadrons: [name: string, aircraft: string, count: number, experience: Experience][] }[]
  /**
   * What each side knew at dawn: a force of the other side's, by name, reported so many hours before the bench opens
   * where it stands at the opening, no better made out than that ships were there, and not held since. Too old to
   * strike on, and what a staff points its search at.
   */
  known?: { side: Side; force: string; hoursOld: number }[]
  /** Changes of speed a force made on the day, by name, so many hours after the opening. */
  speeds?: { force: string; hours: number; knots: number }[]
  /** Reports a side was given in the day by aircraft that are not in the bench, or that made it otherwise there: a force of the other side's, where it is so many hours after the opening, its ships made out and its course and speed told. With `count`, no more than that so many ships were there. */
  reports?: { side: Side; force: string; hours: number; count?: number }[]
  /** The dawn search a force flew where its lines are recorded, in place of its staff's: which ship's aircraft, on what bearing and how far, and the degrees to the next line. */
  searches?: { force: string; apart: number; lines: { shipId: string; aircraft: string; bearing: number; rangeNmi: number }[] }[]
  /**
   * The weather of the day where the record gives it, between two latitudes or everywhere, the first that holds; the
   * seed's stands for the rest. Where the record has words and no figure, the figure is judgement. A front lies east and west here.
   */
  sky?: { south?: number; north?: number; weather: Partial<Weather> }[]
  /** Fighters a field kept over a force through the day, so many at a time, relieved as they turn for home. */
  cover?: { home: Home; side: Side; force: string; aircraft: string; count: number }[]
  /** Special attack is authorised from the opening (`special.ts`), and a massed raid on the ships off a base goes that day. */
  authorised?: true
  massed?: string
  /** When the other side's ships first met it: what their staff does about it goes by the days since (`specialDefence.ts`). */
  met?: number
  /** Strikes already ordered when it opens: each home's squadrons by name with how many go, and where: at a base, or at a force by its name. `special`: they are to be flown into ships. */
  opening: { home: Home; side: Side; squadrons: [name: string, count: number, special?: 'special'][]; target: FlightTarget | { force: string }; approach?: 'high' | 'low' }[]
}

const MIDWAY: Position = { lat: 28.2, lon: -177.37 }
/** Where Nagumo's force turned north-east on 4 June: 4.8 hours at 24 knots from where the bench opens. */
const NAGUMO_TURNS: Position = destination(destination(MIDWAY, 320, 240), 135, 115)
/** What a day's sky is laid over the seed's with: no rain, fog nor storm but what it says. */
const DAY: Partial<Weather> = { fog: false, rain: false, typhoon: undefined }
/** What each fleet carrier and each light carrier of 1945 had: judgement within what their classes carried. */
const fast = (shipId: string, large: boolean): AirBench['groups'][number] => ({ home: { shipId }, side: 'allies', squadrons: large ? [[`${shipId} F6F`, 'f6f-5', 36, 'trained'], [`${shipId} F4U`, 'f4u-1d', 36, 'trained'], [`${shipId} SB2C`, 'sb2c-1c', 15, 'trained'], [`${shipId} TBM`, 'tbm-3', 15, 'trained']] : [[`${shipId} F6F`, 'f6f-5', 24, 'trained'], [`${shipId} TBM`, 'tbm-3', 9, 'trained']] })
/**
 * The ships off Okinawa in April 1945. Task Force 58 lay to the east with seven fleet and six light carriers and up to eighteen escort
 * carriers were about (Wikipedia, "Battle of Okinawa"); picket stations ringed the island, one or two destroyers to each (Wikipedia, "Radar
 * picket"). Ten carriers and four escort carriers stand here; Bush, Colhoun, Newcomb, Leutze, Haynsworth and Maryland are named in
 * the record of 6 April (Wikipedia, "Operation Kikusui") and Mannert L. Abele in that of the 12th. The other ships, how they were
 * grouped and where each group lay are judgement. The transports and landing craft are not in the data, and not here.
 */
const OFF_OKINAWA: BenchForce[] = [
  { side: 'allies', name: 'Task Group 58.1', position: { lat: 27, lon: 129.4 }, heading: 45, speedKnots: 16, bound: [{ lat: 27.4, lon: 129.9 }, { lat: 26.8, lon: 129.4 }, { lat: 27.4, lon: 129.9 }], ships: ['hornet-essex', 'bennington', 'belleau-wood', 'san-jacinto', 'indiana', 'massachusetts', 'baltimore', 'vicksburg', 'haynsworth', 'taussig', 'cotten', 'marshall', 'stockham', 'abbot'] },
  { side: 'allies', name: 'Task Group 58.3', position: { lat: 26.6, lon: 129.6 }, heading: 45, speedKnots: 16, bound: [{ lat: 27, lon: 130.1 }, { lat: 26.4, lon: 129.6 }, { lat: 27, lon: 130.1 }], ships: ['essex', 'bunker-hill', 'hancock', 'bataan', 'south-dakota', 'pasadena', 'springfield', 'wilkes-barre', 'ammen', 'anthony', 'heermann', 'charrette', 'conner', 'bell'] },
  { side: 'allies', name: 'Gunfire and covering force', position: { lat: 26.6, lon: 127.6 }, heading: 0, speedKnots: 10, bound: [{ lat: 26.8, lon: 127.6 }, { lat: 26.5, lon: 127.6 }, { lat: 26.8, lon: 127.6 }], ships: ['tennessee', 'maryland', 'west-virginia', 'idaho', 'new-mexico', 'tuscaloosa', 'portland', 'birmingham', 'newcomb', 'leutze', 'hyman', 'howorth', 'barton', 'walke-allen-m-sumner', 'obrien-allen-m-sumner'] },
  { side: 'allies', name: 'Escort carriers', position: { lat: 25.6, lon: 128.3 }, heading: 45, speedKnots: 12, bound: [{ lat: 25.9, lon: 128.6 }, { lat: 25.4, lon: 128.1 }, { lat: 25.9, lon: 128.6 }], ships: ['sangamon', 'suwannee', 'natoma-bay', 'savo-island', 'dennis', 'raymond', 'john-c-butler', 'edwards'] },
  ...([['Picket 1', 27.25, 127.9, ['bush', 'colhoun']], ['Picket 2', 27.1, 128.4, ['cassin-young', 'mannert-l-abele']], ['Picket 3', 27.15, 127.2, ['mullany', 'emmons']], ['Picket 4', 26.4, 126.8, ['rodman', 'lamson']]] as const).map(([name, lat, lon, ships]) => ({ side: 'allies' as const, name, position: { lat, lon }, heading: 90, speedKnots: 12, bound: [{ lat, lon: lon + 0.1 }, { lat, lon: lon - 0.1 }, { lat, lon: lon + 0.1 }, { lat, lon: lon - 0.1 }], ships: [...ships] })),
]
const OKINAWA_CARRIERS: AirBench['groups'] = [
  ...['hornet-essex', 'bennington', 'essex', 'bunker-hill', 'hancock'].map(shipId => fast(shipId, true)),
  ...['belleau-wood', 'san-jacinto', 'bataan'].map(shipId => fast(shipId, false)),
  ...['sangamon', 'suwannee', 'natoma-bay', 'savo-island'].map((shipId): AirBench['groups'][number] => ({ home: { shipId }, side: 'allies', squadrons: [[`${shipId} fighters`, 'f6f-5', 18, 'trained'], [`${shipId} TBM`, 'tbm-3', 9, 'trained']] })),
]
/** Scouts and the island's own garrison told Kyushu of them all day (judgement): each force is reported every other hour. */
const OKINAWA_REPORTS: NonNullable<AirBench['reports']> = [0, 2, 4, 6].flatMap(hours => OFF_OKINAWA.map(({ name }) => ({ side: 'japan' as const, force: name, hours })))
/** The first ships struck on purpose, off Samar and Leyte (Wikipedia, "Kamikaze"). */
const MET = timeFromGmt(1944, 10, 25, 0, 0)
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
    // Each force goes as it did on the day, from the fixes and turns of the Combat Narrative and of Wikipedia's "Battle of
    // the Coral Sea"; the speeds between them, and what lies between fixes, are judgement. The Japanese
    // carriers were at 13°12' S, 158°05' E at 06:00, turned north-west after 08:30, west at 13:30 and north at nightfall.
    // Two of the Main Force's cruisers were at 10°40' S, 153°15' E about 07:35, on course 310° at low speed; Shoho sank at
    // 10°29' S, 152°55' E at 11:35, and the rest went north at high speed (combinedfleet.com and Wikipedia, on Shoho). Task Force 17 was at 13°20' S, 154°21' E at 06:25, went north in the morning and south-west in the
    // afternoon, and was at 13°10' S, 154°13' E on course 115° at 20:00. The Support Group left it at 06:25 for the
    // Jomard Passage (its place there is judgement), turned back after 15:26 and ended 220 miles south-east of Port Moresby.
    // Task Force 17 launched at 09:26 within 160 miles of the Main Force, which asks about 14 knots made good north from 06:25.
    forces: [
      { side: 'japan', name: 'Carrier Striking Force', position: { lat: -13.2, lon: 158.08 }, heading: 180, speedKnots: 15, bound: [{ lat: -13.7, lon: 158.08 }, { lat: -12.82, lon: 157.17 }, { lat: -12.82, lon: 155.75 }, { lat: -10.8, lon: 155.75 }], ships: ['shokaku', 'zuikaku', 'myoko', 'haguro', 'ariake', 'yugure', 'shiratsuyu', 'shigure', 'ushio', 'akebono'] },
      { side: 'japan', name: 'Main Force', position: { lat: -10.76, lon: 153.36 }, heading: 300, speedKnots: 8, bound: [{ lat: -10.48, lon: 152.92 }, { lat: -8.5, lon: 152.92 }], ships: ['shoho', 'aoba', 'kako', 'kinugasa', 'furutaka', 'sazanami'] },
      { side: 'allies', name: 'Task Force 17', position: { lat: -13.33, lon: 154.35 }, heading: 0, speedKnots: 14, bound: [{ lat: -12.4, lon: 154.5 }, { lat: -13.17, lon: 154.22 }, destination({ lat: -13.17, lon: 154.22 }, 115, 100)], ships: ['yorktown', 'lexington', 'minneapolis', 'new-orleans', 'astoria', 'chester', 'portland', 'phelps', 'dewey', 'aylwin', 'monaghan', 'morris', 'anderson', 'hammann', 'russell'] },
      { side: 'allies', name: 'Support Group', position: { lat: -13.3, lon: 154.3 }, heading: 305, speedKnots: 20, bound: [{ lat: -11.7, lon: 152 }, { lat: -12.05, lon: 149.85 }, { lat: -12.05, lon: 147 }], ships: ['australia', 'chicago', 'hobart', 'perkins', 'walke', 'farragut'] },
      { side: 'allies', name: 'Fuelling Group', position: { lat: -16, lon: 158 }, heading: 180, speedKnots: 12, ships: ['neosho', 'sims'] },
    ],
    speeds: [{ force: 'Main Force', hours: 5.1, knots: 20 }, { force: 'Task Force 17', hours: 4.2, knots: 10 }],
    // Task Force 17 was "in a frontal area extending east and west", cumulus, alto-stratus and cirrus with breaks enough to
    // fly, visibility "10 or 15 miles, reduced to less than a mile by several rain squalls", the wind east to east-south-east
    // at 12 to 22 knots. It "ended about 50 miles to the northward. Beyond, where the enemy lay, the weather was fine,
    // ceiling unlimited, and visibility of 20 miles or more" (Combat Narrative). How far south it reached is judgement.
    sky: [
      { south: -14.5, north: -11.9, weather: { ...DAY, cloud: 0.7, kind: 'frontal', visibilityNmi: 12, windFrom: 100, windKnots: 17 } },
      { south: -11.9, weather: { ...DAY, cloud: 0.1, kind: 'cumulus', visibilityNmi: 20 } },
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
    // judgement. Shokaku retired north-east at 12:10 and Zuikaku turned for Rabaul at 15:00; Task Force 17 held about 125°
    // through the action, turned south after 15:10 and retired south-west (the Narrative; Wikipedia, "Battle of the Coral
    // Sea"). Here the Japanese carriers turn at noon.
    forces: [
      { side: 'japan', name: 'Carrier Striking Force', position: { lat: -10.9, lon: 156.07 }, heading: 180, speedKnots: 25, bound: [{ lat: -13.4, lon: 156.07 }, { lat: -11.9, lon: 156.07 }, { lat: -8, lon: 154.5 }], ships: ['shokaku', 'zuikaku', 'myoko', 'haguro', 'ariake', 'yugure', 'shiratsuyu', 'shigure', 'ushio', 'akebono'] },
      { side: 'allies', name: 'Task Force 17', position: { lat: -14.15, lon: 154.05 }, heading: 125, speedKnots: 15, bound: [destination({ lat: -14.15, lon: 154.05 }, 125, 137), destination(destination({ lat: -14.15, lon: 154.05 }, 125, 137), 215, 100)], ships: ['yorktown', 'lexington', 'minneapolis', 'new-orleans', 'astoria', 'chester', 'portland', 'phelps', 'dewey', 'aylwin', 'monaghan', 'morris', 'anderson', 'hammann', 'russell'] },
    ],
    // The day before's front lay over the Japanese: visibility "from 2 to 15 miles. Cumulus, alto-cumulus, and cirrus clouds
    // covered the area. Intermittent squalls made things worse". About Task Force 17 ceiling and visibility were "almost
    // unlimited", clouds "few, there were no rain squalls, and the wind was blowing at 15 or 18 knots from the southeast",
    // all day (Combat Narrative). Where the one gave way to the other is
    // judgement, and the front's visibility outside a squall is taken as it was the day before: a figure that leans on
    // the result, since 8 miles, the middle of the record's, was tried first and the strikes mostly found nothing.
    sky: [
      { south: -13.8, north: -10.5, weather: { ...DAY, cloud: 0.8, kind: 'frontal', visibilityNmi: 12 } },
      { north: -13.8, weather: { ...DAY, cloud: 0.1, kind: 'clear', visibilityNmi: 20, windFrom: 135, windKnots: 16.5 } },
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
      { home: { shipId: 'lexington' }, side: 'allies', squadrons: [['VF-2', 'f4f-3', 19, T], ['VS-2', 'sbd-3', 16, T], ['VB-2', 'sbd-3', 17, T], ['VT-2', 'tbd-1', 12, T]] },
      { home: { baseId: 'rabaul' }, side: 'japan', squadrons: [['Tainan Air Group', 'a6m2', 18, V], ['4th Air Group', 'g4m1', 14, T], ['Genzan Air Group', 'g3m2', 16, T]] },
      { home: { baseId: 'tulagi' }, side: 'japan', squadrons: [['Yokohama Air Group', 'h6k4', 5, T]] },
      { home: { baseId: 'port-moresby' }, side: 'allies', squadrons: [['8th Pursuit Group', 'p-39d', 20, G], ['19th Bombardment Group', 'b-17e', 8, T]] },
    ],
    // Each had struck at or searched for the other the day before.
    known: [{ side: 'allies', force: 'Carrier Striking Force', hoursOld: 12 }, { side: 'japan', force: 'Task Force 17', hoursOld: 12 }],
    // Lexington's "360° dawn search, 200 miles in the northern semicircle and 150 miles in the southern semicircle", of which
    // Lieutenant Smith found the carriers at 08:20, on 041° from where it left (Combat Narrative); 18 aircraft
    // (Wikipedia, "Battle of the Coral Sea"). That they flew singly, 20 degrees apart, is judgement.
    searches: [{
      force: 'Task Force 17',
      apart: 20,
      lines: Array.from({ length: 18 }, (_, line) => (41 + line * 20) % 360).map(bearing => ({ shipId: 'lexington', aircraft: 'sbd-3', bearing, rangeNmi: bearing > 90 && bearing < 270 ? 150 : 200 })),
    }],
    opening: [],
  },
  easternSolomons: {
    name: 'Eastern Solomons, 24 August 1942',
    recorded: 'Ryujo sunk; Enterprise hit by three bombs and sent home; Japan lost about 75 aircraft and the United States about 20',
    // Dawn east of the Solomons (GMT+11).
    time: timeFromGmt(1942, 8, 23, 19, 0),
    hours: 20,
    // Worked back to 06:00 from the Combat Narrative's fixes: Ryujo's force at 09:35 at 04°40' S, 161°15' E on course
    // 180°, 281 miles from the American carriers, bearing 343°; and two large carriers at 15:00 bearing 340°, 198 miles
    // off. The Americans are laid through their own fixes, at the speeds between them: 09°06' S, 162°51' E at 08:00,
    // 08°56' S, 163°03' E at 13:15 and 08°38' S, 163°30' E as the raid came in at 17:00, "frequent turns into the wind" having
    // "considerably delayed our efforts to close"; then south at 24 knots. Saratoga's force stands off Enterprise's by the
    // 281 miles of the 09:35 report. (Until 23 December 2026 a loss of way in the simulation stood for that delay.) The
    // big carriers open where 15 knots brings them to their fix at 15:00.
    // Ryujo turned north about 16:00, near 06°10' S, on Yamamoto's order (combinedfleet.com, her record); the big carriers
    // retired north once their second strike was back, at 18:15, and the Americans drew off south through the night
    // (Wikipedia, "Battle of the Eastern Solomons"; the Narrative).
    forces: [
      { side: 'japan', name: 'Carrier Striking Force', position: { lat: -3.6, lon: 161.5 }, heading: 170, speedKnots: 15, bound: [destination({ lat: -3.6, lon: 161.5 }, 170, 184), { lat: 0, lon: 162.1 }], ships: ['shokaku', 'zuikaku', 'hiei', 'kirishima', 'kumano', 'suzuya', 'chikuma', 'nagara', 'akigumo', 'yugumo', 'makigumo', 'kazagumo', 'hatsukaze', 'akizuki'] },
      { side: 'japan', name: 'Detached Force', position: { lat: -3.83, lon: 161.25 }, heading: 180, speedKnots: 14, bound: [{ lat: -6.17, lon: 161.25 }, { lat: -1, lon: 161.25 }], ships: ['ryujo', 'tone', 'amatsukaze', 'tokitsukaze'] },
      { side: 'allies', name: 'Task Force 11', position: { lat: -9.52, lon: 162.65 }, heading: 347, speedKnots: 10, bound: [{ lat: -9.2, lon: 162.57 }, { lat: -9.03, lon: 162.77 }, { lat: -8.73, lon: 163.22 }, { lat: -10.4, lon: 163.22 }], ships: ['saratoga', 'minneapolis', 'new-orleans', 'australia', 'hobart', 'phelps', 'farragut', 'worden', 'macdonough', 'dale'] },
      { side: 'allies', name: 'Task Force 16', position: { lat: -9.42, lon: 162.93 }, heading: 347, speedKnots: 10, bound: [{ lat: -9.1, lon: 162.85 }, { lat: -8.93, lon: 163.05 }, { lat: -8.63, lon: 163.5 }, { lat: -10.3, lon: 163.5 }], ships: ['enterprise', 'north-carolina', 'portland', 'atlanta', 'balch', 'maury', 'benham', 'ellet', 'grayson', 'monssen'] },
    ],
    speeds: ['Task Force 11', 'Task Force 16'].flatMap(force => [{ force, hours: 2, knots: 3 }, { force, hours: 7.25, knots: 8.6 }, { force, hours: 11, knots: 24 }]),
    // About Ryujo "excellent, ceiling unlimited, visibility 20 miles with a light breeze from the southeast"; about the
    // Americans ceiling and visibility "unlimited" and the wind "force two" (Combat Narrative).
    sky: [{ weather: { ...DAY, cloud: 0.1, kind: 'cumulus', visibilityNmi: 20, windFrom: 135, windKnots: 5 } }],
    bases: [{ id: 'guadalcanal', side: 'allies' }, { id: 'rabaul', side: 'japan' }],
    // The transports of the day before, last seen north of Guadalcanal by a flying boat at 13:00 (the report reached
    // Saratoga at 01:00), toward which the dawn search went, 290° to 070°. They are not in the bench: Ryujo's force,
    // on the same bearing, stands for them.
    known: [{ side: 'allies', force: 'Detached Force', hoursOld: 17 }],
    // These stand for a base the data lacks. The patrol planes of Air Forces, South Pacific, that watched these waters flew
    // from seaplane anchorages it doesn't have, so they can't be flown here, and what two of them told is given instead:
    // Ryujo's force, at 09:35, and again in a report Saratoga had at 11:58 (Combat Narrative). Chikuma's floatplane had the
    // American carriers at 14:25, on which Nagumo's strike went (Wikipedia); in the day's clear weather one line of his
    // search here passes just out of sight of them in every seed.
    reports: [{ side: 'japan', force: 'Task Force 16', hours: 8.42 }, { side: 'allies', force: 'Detached Force', hours: 3.58 }, { side: 'allies', force: 'Detached Force', hours: 5.97 }],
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
  kikusui1: {
    name: 'Off Okinawa, 6 April 1945',
    recorded: '297 flown into ships and 227 others: Bush, Colhoun and a destroyer more, a landing ship and two ammunition ships sunk; in April 354 attacked, 87 struck and 62 fell close aboard',
    // Nine in the morning of the 6th (GMT+9).
    time: timeFromGmt(1945, 4, 6, 0, 0),
    hours: 9,
    forces: OFF_OKINAWA,
    sky: [{ weather: { ...DAY, cloud: 0.4, kind: 'cumulus', visibilityNmi: 15, windFrom: 45, windKnots: 14 } }],
    bases: [{ id: 'kagoshima', side: 'japan' }, { id: 'naha', side: 'japan', landed: 60000 }],
    // 215 of the navy's 391 aircraft and 82 of the army's 133 were to be flown into ships (Wikipedia, "Operation Kikusui"), from
    // Kyushu, for which Kagoshima stands. How they were made up by type is judgement.
    groups: [
      ...OKINAWA_CARRIERS,
      { home: { baseId: 'kagoshima' }, side: 'japan', squadrons: [['Special, Zeros', 'a6m5', 125, G], ['Special, D3A', 'd3a2', 40, G], ['Special, B5N', 'b5n2', 30, G], ['Special, D4Y', 'd4y1', 20, G], ['Special, Ki-43', 'ki-43-ii', 45, G], ['Special, Ki-84', 'ki-84-ia', 37, G], ['Zeros', 'a6m5', 90, T], ['343rd Air Group', 'n1k2-j', 36, V], ['Torpedo planes', 'b6n2', 20, T], ['Bombers', 'p1y1', 30, T], ['Army fighters', 'ki-84-ia', 51, T]] },
    ],
    reports: OKINAWA_REPORTS,
    authorised: true,
    massed: 'naha',
    met: MET,
    opening: [],
  },
  midway: {
    name: 'Midway, 4 June 1942',
    recorded: 'Akagi, Kaga, Soryu and Hiryu sunk for Yorktown crippled (and sunk by a submarine three days on); Japan lost every aircraft it had there, the United States about 150',
    time: timeFromGmt(1942, 6, 4, 16, 30),
    hours: 20,
    // Nagumo turned north-east at 09:18; the Americans went on closing until their aircraft were back at nightfall, then
    // stood east until midnight, clear of a night action (Wikipedia, "Battle of Midway"; the Combat Narrative). When
    // Nagumo's force would have turned west is judgement.
    forces: [
      { side: 'japan', name: 'First Carrier Striking Force', position: destination(MIDWAY, 320, 240), heading: 135, speedKnots: 24, bound: [NAGUMO_TURNS, destination(NAGUMO_TURNS, 45, 190), destination(destination(NAGUMO_TURNS, 45, 190), 270, 100)], ships: ['akagi', 'kaga', 'soryu', 'hiryu', 'haruna', 'kirishima', 'tone', 'chikuma', 'nagara', 'kazagumo', 'yugumo', 'makigumo', 'akigumo', 'isokaze', 'urakaze', 'hamakaze', 'tanikaze', 'arashi', 'nowaki', 'hagikaze', 'maikaze'] },
      { side: 'allies', name: 'Task Force 16', position: destination(MIDWAY, 15, 210), heading: 230, speedKnots: 15, bound: [destination(destination(MIDWAY, 15, 210), 230, 217), destination(destination(destination(MIDWAY, 15, 210), 230, 217), 90, 100)], ships: ['enterprise', 'hornet', 'minneapolis', 'new-orleans', 'vincennes', 'northampton', 'pensacola', 'atlanta', 'phelps', 'worden', 'monaghan', 'aylwin', 'balch', 'conyngham', 'benham', 'ellet', 'maury'] },
      { side: 'allies', name: 'Task Force 17', position: destination(MIDWAY, 18, 215), heading: 230, speedKnots: 15, bound: [destination(destination(MIDWAY, 18, 215), 230, 217), destination(destination(destination(MIDWAY, 18, 215), 230, 217), 90, 100)], ships: ['yorktown', 'astoria', 'portland', 'hammann', 'hughes', 'morris', 'anderson', 'russell'] },
    ],
    // Off Nagumo's force the weather was "good with a spotty overcast between 1,000 and 2,300 feet; beneath this, visibility
    // was excellent", and for the Americans "the wind was light from the southeast" (Combat Narrative). Chikuma's fifth
    // aircraft, shadowing Task Force 17 at 11:16: "Amount of clouds, 5 ... wind velocity, 5 meters; visibility, 30 miles" (Nagumo's record).
    sky: [{ weather: { ...DAY, cloud: 0.5, kind: 'cumulus', visibilityNmi: 20, windFrom: 135, windKnots: 8 } }],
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
    // Nagumo's seven lines, by ship and bearing, "300 miles and 60 miles to the left", the seventh 150 (his record,
    // `doc/simulation/carrier-battles-record.md`). All leave together here; Tone's second was half an hour late.
    searches: [{
      force: 'First Carrier Striking Force',
      apart: 23,
      lines: [
        { shipId: 'akagi', aircraft: 'b5n2', bearing: 181, rangeNmi: 300 },
        { shipId: 'kaga', aircraft: 'b5n2', bearing: 158, rangeNmi: 300 },
        { shipId: 'tone', aircraft: 'e13a1', bearing: 123, rangeNmi: 300 },
        { shipId: 'tone', aircraft: 'e13a1', bearing: 100, rangeNmi: 300 },
        { shipId: 'chikuma', aircraft: 'e13a1', bearing: 77, rangeNmi: 300 },
        { shipId: 'chikuma', aircraft: 'e13a1', bearing: 54, rangeNmi: 300 },
        { shipId: 'haruna', aircraft: 'e8n2', bearing: 31, rangeNmi: 150 },
      ],
    }],
    // What Tone's aircraft on the fourth line told Nagumo, by his record: ten ships at 07:28, on which he ordered his
    // aircraft made ready for "enemy fleet units" at 07:45, and "what appears to be a carrier" at 08:20. It had five
    // cruisers with it, which was nearer Task Force 16 than 17 (judgement). Our own aircraft on that line sees them an hour later.
    reports: [{ side: 'japan', force: 'Task Force 16', hours: 3.25, count: 10 }, { side: 'japan', force: 'Task Force 16', hours: 3.83 }],
    opening: [
      { home: { shipId: 'akagi' }, side: 'japan', squadrons: [['Akagi bomber unit', 18], ['Akagi fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'kaga' }, side: 'japan', squadrons: [['Kaga bomber unit', 18], ['Kaga fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'soryu' }, side: 'japan', squadrons: [['Soryu attack unit', 18], ['Soryu fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu attack unit', 18], ['Hiryu fighter unit', 9]], target: { baseId: 'midway', what: 'airfield', position: MIDWAY } },
    ],
  },
  ohka12April: {
    name: 'Off Okinawa, 12 April 1945',
    recorded: 'nine bombers with Ohkas among 185 flown into ships: one sank Mannert L. Abele; of 74 Ohkas in the whole campaign 13 attacked, 4 struck and 1 fell close aboard',
    time: timeFromGmt(1945, 4, 12, 0, 0),
    hours: 9,
    forces: OFF_OKINAWA,
    sky: [{ weather: { ...DAY, cloud: 0.3, kind: 'cumulus', visibilityNmi: 18, windFrom: 45, windKnots: 10 } }],
    bases: [{ id: 'kagoshima', side: 'japan' }, { id: 'naha', side: 'japan', landed: 60000 }],
    // 103 of the navy's 354 and 72 of the army's 124 were to be flown into ships (Wikipedia, "Operation Kikusui"); by type, judgement.
    groups: [
      ...OKINAWA_CARRIERS,
      { home: { baseId: 'kagoshima' }, side: 'japan', squadrons: [['721st Air Group', 'g4m2e', 9, T], ['Special, Zeros', 'a6m5', 54, G], ['Special, D3A', 'd3a2', 20, G], ['Special, B5N', 'b5n2', 20, G], ['Special, Ki-43', 'ki-43-ii', 40, G], ['Special, Ki-84', 'ki-84-ia', 32, G], ['Zeros', 'a6m5', 110, T], ['343rd Air Group', 'n1k2-j', 40, V], ['Torpedo planes', 'b6n2', 20, T], ['Bombers', 'p1y1', 20, T], ['Army fighters', 'ki-84-ia', 52, T]] },
    ],
    reports: OKINAWA_REPORTS,
    authorised: true,
    massed: 'naha',
    met: MET,
    opening: [],
  },
  ormocBay: {
    name: 'Ormoc Bay, 7 December 1944',
    recorded: '45 to 50 aircraft in nine hours, 18 of them flown at ships: 12 to 16 lost to fighters and 14 to 18 to the guns; eight struck six ships; Mahan and Ward sunk',
    // Eight in the morning in Ormoc Bay (GMT+8), the first wave an hour ashore.
    time: timeFromGmt(1944, 12, 7, 0, 0),
    hours: 9.5,
    // Task Group 78.3 had thirteen destroyers, and Mahan was on patrol by herself (COMINCH P-009, chapter V, which names Mahan,
    // Ward, Lamson, Liddle and Edwards; the other destroyers are judgement). Its landing craft are not in the data, and not here.
    // It left for Leyte Gulf in the forenoon; it stands off the bay here.
    forces: [
      { side: 'allies', name: 'Task Group 78.3', position: { lat: 10.9, lon: 124.5 }, heading: 200, speedKnots: 10, bound: [{ lat: 10.6, lon: 124.4 }, { lat: 10.9, lon: 124.5 }, { lat: 10.4, lon: 124.4 }, { lat: 10, lon: 124.7 }], ships: ['ward', 'liddle', 'edwards', 'drayton', 'flusser', 'smith', 'reid', 'conyngham', 'barton', 'walke-allen-m-sumner', 'obrien-allen-m-sumner', 'laffey'] },
      { side: 'allies', name: 'Patrol', position: { lat: 10.85, lon: 124.35 }, heading: 180, speedKnots: 12, bound: [{ lat: 10.6, lon: 124.3 }, { lat: 10.9, lon: 124.35 }, { lat: 10.5, lon: 124.3 }, { lat: 10.1, lon: 124.6 }], ships: ['mahan', 'lamson'] },
    ],
    sky: [{ weather: { ...DAY, cloud: 0.5, kind: 'cumulus', visibilityNmi: 12, windFrom: 45, windKnots: 8 } }],
    bases: [{ id: 'leyte', side: 'allies', taken: true }, { id: 'manila', side: 'japan' }],
    // The army's P-38s; the nine twin-engined bombers and four fighters that came at Mahan, and others to make up the day's count: by type, judgement.
    groups: [
      { home: { baseId: 'leyte' }, side: 'allies', squadrons: [['V Fighter Command', 'p-38j', 60, T]] },
      { home: { baseId: 'manila' }, side: 'japan', squadrons: [['Special, bombers', 'g4m1', 9, G], ['Special, Zeros', 'a6m5', 10, G], ['Special, Ki-43', 'ki-43-ii', 6, G], ['Fighters', 'ki-84-ia', 12, T], ['Bombers', 'd4y1', 10, T]] },
    ],
    // The Japanese army held the shore the ships lay off, and saw them all day.
    reports: [0, 2, 4, 6].flatMap(hours => ['Task Group 78.3', 'Patrol'].map(force => ({ side: 'japan' as const, force, hours }))),
    cover: [{ home: { baseId: 'leyte' }, side: 'allies', force: 'Task Group 78.3', aircraft: 'p-38j', count: 12 }],
    authorised: true,
    met: MET,
    opening: [],
  },
  santaCruz: {
    name: 'Santa Cruz, 26 October 1942',
    recorded: 'Hornet lost and Enterprise bombed; Shokaku and Zuiho bombed out of action; Japan lost about 100 aircraft and the United States about 80',
    // Dawn north of the Santa Cruz Islands (GMT+11).
    time: timeFromGmt(1942, 10, 25, 18, 0),
    hours: 20,
    // The Combat Narrative keeps a clock an hour ahead of this one, the islands': it has Hornet's first wave leave at 08:30
    // and the dive on Shokaku at 10:40 where Wikipedia ("Battle of the Santa Cruz Islands") and the Japanese records have
    // about 07:30 and 09:27, and its patrol plane's reports an hour later than theirs. Its hours are given here put back.
    // (Until 23 December 2026 they were not, and the fleets opened an hour's steaming out of place.)
    // The Japanese had turned north in the night, and are run back to 05:00: the carriers between where a patrol plane had
    // them at 03:10 (07°55' S, 164°15' E) and the scouts' fix at 06:50 (07°05' S, 163°38' E), 17 knots made good; the
    // Vanguard from 08°10' S, 163°55' E at 06:17 on course north at 20 knots. The carriers went on north to open the range;
    // the Vanguard turned west at 07:00 and in the forenoon went for where the Americans were last reported. Junyo was 280
    // miles from them at 09:05, and her force had turned east about 07:10 (Wikipedia; combinedfleet.com, Shokaku's record,
    // two hours behind). The Americans are laid through Hornet's own fixes: 08°45' S, 166°38' E at 07:00, "about 10 miles
    // south and east of the Enterprise group", and 08°38' S, 166°43' E after 09:20; run back from the first at 10 knots on
    // 330° (judgement), 194 miles from the carriers at 05:00 where Wikipedia has "within 200", and 205 at 06:58 where
    // Shokaku's record has them 125°, 210 miles off. They retired south-east. (Until 23 December 2026 both were ordered 20
    // knots: Enterprise's force lost half of it to the wind and Hornet's did not, and the two drew 40 miles apart.)
    forces: [
      { side: 'japan', name: 'Carrier Group', position: { lat: -7.5, lon: 163.94 }, heading: 324, bound: [{ lat: -7.08, lon: 163.63 }, { lat: -2, lon: 163.63 }], speedKnots: 17, ships: ['shokaku', 'zuikaku', 'zuiho', 'kumano', 'amatsukaze', 'hatsukaze', 'tokitsukaze', 'yukikaze', 'arashi', 'maikaze', 'teruzuki', 'hamakaze'] },
      { side: 'japan', name: 'Vanguard Group', position: { lat: -8.6, lon: 163.92 }, heading: 0, bound: [{ lat: -7.93, lon: 163.92 }, { lat: -7.93, lon: 163.25 }, { lat: -8.63, lon: 166.72 }], speedKnots: 20, ships: ['hiei', 'kirishima', 'tone', 'chikuma', 'suzuya', 'nagara', 'isokaze', 'tanikaze', 'urakaze', 'akigumo', 'makigumo', 'kazagumo', 'yugumo'] },
      { side: 'japan', name: 'Advance Force', position: { lat: -7.97, lon: 161.53 }, heading: 0, bound: [{ lat: -7.25, lon: 161.53 }, { lat: -7.3, lon: 162.2 }, { lat: -8.63, lon: 166.72 }], speedKnots: 20, ships: ['junyo', 'kongo', 'haruna', 'atago', 'takao', 'myoko', 'maya', 'kuroshio', 'oyashio', 'hayashio'] },
      { side: 'allies', name: 'Task Force 16', position: { lat: -8.92, lon: 166.68 }, heading: 330, speedKnots: 10, bound: [{ lat: -8.63, lon: 166.51 }, { lat: -8.51, lon: 166.6 }, { lat: -9.9, lon: 168 }], ships: ['enterprise', 'south-dakota', 'portland', 'san-juan', 'porter', 'mahan', 'cushing', 'preston', 'smith', 'maury', 'conyngham', 'shaw'] },
      { side: 'allies', name: 'Task Force 17', position: { lat: -9.04, lon: 166.8 }, heading: 330, speedKnots: 10, bound: [{ lat: -8.75, lon: 166.63 }, { lat: -8.63, lon: 166.72 }, { lat: -10.02, lon: 168.12 }], ships: ['hornet', 'northampton', 'pensacola', 'san-diego', 'juneau', 'morris', 'anderson', 'hughes', 'mustin', 'russell', 'barton-benson'] },
    ],
    speeds: ['Task Force 16', 'Task Force 17'].flatMap(force => [{ force, hours: 2, knots: 4 }, { force, hours: 4.33, knots: 20 }]),
    // At dawn "a clear morning sky, with broken to scattered cumulus and strato-cumulus clouds at 2,000 feet. Visibility at
    // sea level was somewhat greater than 15 miles", "a surface breeze of 6 to 10 knots" from the south-east; over the
    // Vanguard, "except for occasional rain squalls at about 1,300 feet, visibility was excellent" (Combat Narrative).
    sky: [{ weather: { ...DAY, cloud: 0.5, kind: 'cumulus', visibilityNmi: 16, windFrom: 135, windKnots: 8 } }],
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
    // At 00:11 a patrol plane reported "the enemy" by its position alone, with no course, speed or make-up, toward
    // which Enterprise's dawn search went (Combat Narrative: The Battle of Santa Cruz Islands). At 21:18 the night before
    // Yamamoto had told his forces that the American carriers would come north-east of the Solomons (combinedfleet.com,
    // Shokaku's record), and Nagumo, on course north, found them to the south-east: the notice stands here as a report of
    // that age, of ships and nothing more. Without it his search would go north, along his course.
    known: [{ side: 'allies', force: 'Carrier Group', hoursOld: 4.8 }, { side: 'japan', force: 'Task Force 17', hoursOld: 7.7 }],
    opening: [],
  },
  taffy3: {
    name: 'Off Samar, 25 October 1944',
    recorded: 'five Zeros flown into ships, with their escort: one burst on Kitkun Bay\'s catwalk, two shot down, one sank St. Lo, one fell by White Plains',
    // Eight in the morning off Samar (GMT+8): the flight was over the ships before eleven.
    time: timeFromGmt(1944, 10, 25, 0, 0),
    hours: 5,
    // What was left of Task Unit 77.4.3 after the action off Samar: Gambier Bay, Hoel, Johnston and Samuel B. Roberts had been
    // sunk that morning (Wikipedia, "Battle of Leyte Gulf"). Where it lay, its course and speed are judgement.
    forces: [{ side: 'allies', name: 'Taffy 3', position: { lat: 11.4, lon: 126.3 }, heading: 180, speedKnots: 16, ships: ['fanshaw-bay', 'st-lo', 'white-plains', 'kalinin-bay', 'kitkun-bay', 'heermann', 'dennis', 'john-c-butler', 'raymond'] }],
    // The sky is judgement.
    sky: [{ weather: { ...DAY, cloud: 0.4, kind: 'cumulus', visibilityNmi: 15, windFrom: 45, windKnots: 10 } }],
    bases: [{ id: 'leyte', side: 'allies', taken: true }, { id: 'manila', side: 'japan' }],
    // Aboard each, what went down with St. Lo: six FM-2s, for which the F4F-4 stands, and five TBMs (Wikipedia, "Battle of Leyte Gulf").
    // Few fighters were up. The five led by Lieutenant Seki, and their escort led by Nishizawa (Wikipedia, "Kamikaze"): its number, and how well the five flew, are judgement.
    groups: [
      ...['fanshaw-bay', 'st-lo', 'white-plains', 'kalinin-bay', 'kitkun-bay'].map(shipId => ({ home: { shipId }, side: 'allies' as const, squadrons: [[`${shipId} fighters`, 'f4f-4', 6, T], [`${shipId} torpedo planes`, 'tbm-1c', 5, T]] as AirBench['groups'][number]['squadrons'] })),
      { home: { baseId: 'manila' }, side: 'japan', squadrons: [['Shikishima unit', 'a6m2', 5, T], ['201st Air Group', 'a6m2', 4, V]] },
    ],
    authorised: true,
    opening: [{ home: { baseId: 'manila' }, side: 'japan', squadrons: [['Shikishima unit', 5, 'special'], ['201st Air Group', 4]], target: { force: 'Taffy 3' } }],
  },
}

export function airBenchState(world: World, seed: number, bench: AirBench): SimState {
  const state = benchState(world, seed, bench.time, bench.forces)
  // Each ship is as she was that day, rebuilt or refitted.
  for (const { id } of state.ships) {
    const fit = classInHistory(world.data, id, bench.time)
    if (fit !== undefined && fit !== writtenRecord(world.data, id)?.class) state.rebuilt = { ...state.rebuilt, [id]: fit }
  }
  syncRebuilds(state, world)
  for (const { id, side, landed, taken } of bench.bases) {
    const base = newBase(world.data, id, side, bench.time)
    if (taken) base.taken = bench.time
    if (landed) base.ashore = { side: side === 'japan' ? 'allies' : 'japan', troops: [{ unitId: '6th-marine-division', men: landed }], since: bench.time, suppliesTons: 1e5 }
    state.bases.push(base)
  }
  for (const group of bench.groups) {
    for (const [name, aircraft, count, experience] of group.squadrons) state.squadrons.push({ id: state.nextId++, side: group.side, name, aircraft, home: { ...group.home }, strength: count, experience, servicing: [] })
  }
  addFloatplanes(state, world.data)
  if (bench.authorised) specialOf(state).authorised = bench.time
  if (bench.met !== undefined) specialOf(state).met = bench.met
  if (bench.massed) specialOf(state).massed = { baseId: bench.massed, since: bench.time, last: bench.time, until: bench.time + MASS_HOURS * 3600 }
  for (const report of bench.known ?? []) {
    const taskForce = state.taskForces.find(candidate => candidate.name === report.force)
    if (!taskForce) throw new Error(`The bench knows of a force it doesn't have: "${report.force}".`)
    const seen = bench.time - report.hoursOld * 3600
    state.contacts.push({ id: state.nextId++, side: report.side, taskForceId: taskForce.id, level: 'detected', by: 'aircraft', firstSeen: seen, lastSeen: seen, held: false, position: { ...taskForce.position }, estimate: { count: taskForce.shipIds.length } })
  }
  for (const { force, apart, lines } of bench.searches ?? []) {
    const taskForce = state.taskForces.find(candidate => candidate.name === force)
    if (!taskForce) throw new Error(`The bench searches from a force it doesn't have: "${force}".`)
    for (const { shipId, aircraft, bearing, rangeNmi } of lines) {
      const squadron = state.squadrons.find(each => 'shipId' in each.home && each.home.shipId === shipId && each.aircraft === aircraft && available(state, each) > 0)
      const flight = planFlight(state, world, taskForce.side, { mission: 'search', parts: [{ squadronId: squadron?.id ?? -1, count: 1 }], search: { fromBearing: bearing, toBearing: bearing, rangeNmi, bearings: [bearing], apart, perLine: 1 }, staff: true })
      if (typeof flight === 'string') throw new Error(`The bench's search from ${shipId} can't be flown: ${flight}`)
    }
    markSearched(state, `search:tf:${taskForce.id}`, taskForce.position)
  }
  // They leave under the day's sky.
  if (bench.sky && bench.opening.length > 0) fixWeather(skyOf(bench))
  for (const strike of bench.opening) {
    const parts = strike.squadrons.map(([name, count, special]) => ({ squadronId: state.squadrons.find(squadron => squadron.name === name)?.id ?? -1, count, ...(special && { special: true as const }) }))
    let target: FlightTarget
    if ('force' in strike.target) {
      const { force } = strike.target
      const taskForce = state.taskForces.find(candidate => candidate.name === force)
      if (!taskForce) throw new Error(`The bench strikes at a force it doesn't have: "${force}".`)
      target = { taskForceId: taskForce.id, position: { ...taskForce.position } }
    } else target = strike.target
    const flight = planStrike(state, world, strike.side, { mission: target.baseId === undefined ? 'strike' : 'baseAttack', parts, target, ...(strike.approach && { approach: strike.approach }) })
    if (typeof flight === 'string') throw new Error(`The bench's opening strike can't be flown: ${flight}`)
  }
  if (bench.sky && bench.opening.length > 0) fixWeather()
  return state
}

const skyOf = (bench: AirBench) => (_: number, { lat }: Position): Partial<Weather> | undefined => bench.sky?.find(({ south = -90, north = 90 }) => lat >= south && lat < north)?.weather

/** What a carrier was lost to. One per line, in name order. */
export const LOSS_CAUSES = [
  'aircraft torpedoes',
  'bombs',
  'guns',
  'scuttled',
  'submarines',
] as const
export type LossCause = (typeof LOSS_CAUSES)[number]

export interface AirOutcome {
  sunk: string[]
  /** Carriers sunk or abandoned, by what they were lost to (`causeOf`). */
  lostTo: Record<LossCause, number>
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
  return { sunk: [], lostTo: { 'aircraft torpedoes': 0, bombs: 0, guns: 0, scuttled: 0, submarines: 0 }, carriersSunk: 0, carriersAbandoned: 0, carriersOut: 0, bombHits: 0, torpedoHits: 0, carrierBombHits: 0, carrierTorpedoHits: 0, aircraftLost: aircraft }
}

/** Whether a ship is a carrier: one with a flight deck. */
export function isCarrier(world: World, shipId: string): boolean {
  return world.data.classes[shipRecord(world.data, shipId)?.class ?? '']?.aircraft.flightDeck !== undefined
}

/** The torpedo hits a carrier took, by who fired them, as an observer counts them. */
export interface TorpedoTally {
  hits: number
  air: number
  ships: number
  submarines: number
}

/**
 * Counts the enemy's torpedoes that have hit a carrier since it last looked, by what was running near her then: an aircraft's
 * if any was or she was under attack from the air, else a submarine's or a ship's by who fired it.
 */
export function tallyTorpedoes(state: SimState, world: World, ship: ShipState, tally: TorpedoTally, running: readonly Torpedo[]): void {
  const hits = (ship.damage?.torpedoHits ?? 0) - (ship.damage?.ownHits?.torpedoes ?? 0)
  const more = hits - tally.hits
  if (more <= 0) return
  tally.hits = hits
  const at = running.filter(torpedo => torpedo.side !== ship.side)
  if (at.some(torpedo => torpedo.air) || (at.length === 0 && state.airActions.some(action => action.taskForceId === ship.taskForceId))) tally.air += more
  else if (at.some(torpedo => world.data.classes[shipRecord(world.data, torpedo.firerId)?.class ?? '']?.type === 'submarine')) tally.submarines += more
  else tally.ships += more
}

/**
 * What a carrier was lost to. An enemy's shell or a ship's torpedo counts before anything, so that no loss in a gun action passes
 * for one from the air; then a submarine; then her own side's finishing her. Of the rest, one hit by an aircraft's
 * torpedo and lost to the sea went to the torpedoes, and one that burnt, blew up or was never torpedoed to the bombs.
 */
export function causeOf(ship: ShipState, tally: TorpedoTally): LossCause {
  if ((ship.damage?.shellHits ?? 0) > (ship.damage?.ownHits?.shells ?? 0) || tally.ships > 0) return 'guns'
  if (tally.submarines > 0) return 'submarines'
  if (ship.sunk?.how.startsWith('Scuttled')) return 'scuttled'
  if (tally.air === 0) return 'bombs'
  return ship.sunk ? (ship.sunk.how.startsWith('Blown up') ? 'bombs' : 'aircraft torpedoes') : ship.damage?.ablazeSince !== undefined ? 'bombs' : 'aircraft torpedoes'
}

/** A side is given a report of a force: its ships by type, where it is, its course and its speed. */
function report(world: World, state: SimState, { side, force, count }: NonNullable<AirBench['reports']>[number]): void {
  const taskForce = state.taskForces.find(candidate => candidate.name === force)
  // Sunk, or gone in with another.
  if (!taskForce) return
  const types: Partial<Record<ShipType, number>> = {}
  for (const id of taskForce.shipIds) {
    const type = world.data.classes[shipRecord(world.data, id)?.class ?? '']?.type
    if (type) types[type] = (types[type] ?? 0) + 1
  }
  const seen = { level: count === undefined ? 'classified' as const : 'detected' as const, by: 'aircraft' as const, lastSeen: state.time, position: { ...taskForce.position }, heading: taskForce.heading, speedKnots: taskForce.speedKnots, estimate: count === undefined ? { count: taskForce.shipIds.length, types } : { count } }
  const known = state.contacts.find(contact => contact.side === side && contact.taskForceId === taskForce.id)
  // A word of ships there adds nothing to what is known of them already.
  if (known && count !== undefined && known.estimate.types) return
  if (known) Object.assign(known, seen)
  else state.contacts.push({ id: state.nextId++, side, taskForceId: taskForce.id, firstSeen: state.time, held: false, ...seen })
}

/** Sends a force its cover, if none of it is up or on its way. */
function keepOver(world: World, state: SimState, { home, side, force, aircraft, count }: NonNullable<AirBench['cover']>[number]): void {
  const taskForce = state.taskForces.find(candidate => candidate.name === force)
  if (!taskForce || state.flights.some(flight => flight.mission === 'cap' && flight.target?.taskForceId === taskForce.id && flight.phase !== 'returning' && flight.phase !== 'circling' && flight.phase !== 'landing')) return
  const squadron = state.squadrons.find(each => homeKey(each.home) === homeKey(home) && each.aircraft === aircraft)
  const free = squadron ? Math.min(count, available(state, squadron)) : 0
  if (squadron && free > 0) planFlight(state, world, side, { mission: 'cap', parts: [{ squadronId: squadron.id, count: free }], target: { taskForceId: taskForce.id, position: { ...taskForce.position } } })
}

/** Plays an air bench through and counts what became of each side. `watch` is called once a minute of the war, if given. */
export function runAirBench(world: World, state: SimState, bench: AirBench, watch?: () => void): Record<Side, AirOutcome> {
  fixWeather(skyOf(bench))
  try {
    return play(world, state, bench, watch)
  } finally {
    fixWeather()
  }
}

function play(world: World, state: SimState, bench: AirBench, watch?: () => void): Record<Side, AirOutcome> {
  const before: Record<Side, number> = { allies: 0, japan: 0 }
  for (const squadron of state.squadrons) before[squadron.side] += squadron.strength
  const opened = state.time
  const due = (bench.reports ?? []).toSorted((a, b) => a.hours - b.hours)
  const ends = opened + bench.hours * 3600
  const tallies = new Map(state.ships.filter(ship => isCarrier(world, ship.id)).map(ship => [ship, { hits: 0, air: 0, ships: 0, submarines: 0 }]))
  while (state.time < ends) {
    for (let next = due[0]; next && opened + next.hours * 3600 <= state.time; next = due[0]) {
      report(world, state, next)
      due.shift()
    }
    for (const change of bench.speeds ?? []) {
      const taskForce = state.taskForces.find(candidate => candidate.name === change.force)
      if (taskForce && Math.abs(state.time - opened - change.hours * 3600) < 30) taskForce.speedKnots = change.knots
    }
    for (const cover of bench.cover ?? []) keepOver(world, state, cover)
    const running = [...state.torpedoes]
    advanceSeconds(state, world, 60)
    for (const [ship, tally] of tallies) tallyTorpedoes(state, world, ship, tally, [...running, ...state.torpedoes])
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
    const tally = tallies.get(ship)
    if (tally && (ship.sunk || ship.damage?.abandoned !== undefined)) side.lostTo[causeOf(ship, tally)]++
    if (ship.sunk) {
      side.sunk.push(ship.id)
      if (carrier) side.carriersSunk++
    } else if (carrier && ship.damage?.abandoned !== undefined) side.carriersAbandoned++
    else if (carrier && ship.damage && (ship.damage.deckOutUntil ?? -Infinity) > state.time) side.carriersOut++
  }
  return outcome
}
