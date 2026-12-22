import { timeFromGmt } from '../core/clock.ts'
import type { SimTime } from '../core/clock.ts'
import { type Position, destination } from '../world/geometry.ts'
import type { BenchForce } from './bench.ts'

/** A recorded action as a bench: who was where, for how long, and what happened. */
export interface Bench {
  name: string
  time: SimTime
  minutes: number
  forces: BenchForce[]
  /** What happened, in a line. */
  recorded: string
}

const JAVA_SEA: Position = { lat: -6.45, lon: 112.3 }
const SURIGAO: Position = { lat: 10.15, lon: 125.38 }

/** One per entry, in name order. */
export const BENCHES: Record<string, Bench> = {
  capeEsperance: {
    name: 'Cape Esperance, 11 October 1942',
    // 23:46 by the ships' clocks (GMT+11), as Helena opened fire on Goto's column crossing ahead.
    time: timeFromGmt(1942, 10, 11, 12, 46),
    minutes: 60,
    forces: [
      { side: 'allies', name: 'Task Force 64', position: { lat: -8.98, lon: 159.66 }, heading: 230, speedKnots: 20, ships: ['farenholt', 'duncan-gleaves', 'laffey-benson', 'san-francisco', 'boise', 'salt-lake-city', 'helena', 'buchanan', 'mccalla'] },
      { side: 'japan', name: 'Bombardment group', position: { lat: -8.955, lon: 159.625 }, heading: 125, speedKnots: 26, ships: ['aoba', 'furutaka', 'kinugasa', 'fubuki', 'hatsuyuki'], surprised: true },
    ],
    recorded: 'Furutaka and Fubuki sunk and Aoba wrecked; Duncan sunk, Boise badly damaged, Farenholt and Salt Lake City hit.',
  },
  guadalcanalFirst: {
    name: 'Guadalcanal, the first night, 13 November 1942',
    // 01:48 on the 13th (GMT+11), as Hiei's searchlight found Atlanta.
    time: timeFromGmt(1942, 11, 12, 14, 48),
    minutes: 60,
    forces: [
      { side: 'allies', name: 'Task Group 67.4', position: { lat: -9.27, lon: 159.93 }, heading: 0, speedKnots: 18, ships: ['cushing', 'laffey-benson', 'sterett', 'obannon', 'atlanta', 'san-francisco', 'portland', 'helena', 'juneau', 'aaron-ward', 'barton-benson', 'monssen', 'fletcher'] },
      { side: 'japan', name: 'Raiding group', position: { lat: -9.215, lon: 159.905 }, heading: 140, speedKnots: 18, ships: ['hiei', 'kirishima', 'nagara', 'akatsuki', 'inazuma', 'ikazuchi', 'amatsukaze', 'yukikaze', 'teruzuki', 'asagumo', 'murasame', 'samidare', 'yudachi', 'harusame'] },
    ],
    recorded: 'Atlanta, Cushing, Laffey, Barton and Monssen lost, Portland, San Francisco and Juneau crippled (Juneau sunk by a submarine that morning); Akatsuki and Yudachi sunk and Hiei crippled, finished by aircraft the next day.',
  },
  guadalcanalSecond: {
    name: 'Guadalcanal, the second night, 14 November 1942',
    // 23:17 (GMT+11), as Washington opened on Sendai east of Savo.
    time: timeFromGmt(1942, 11, 14, 12, 17),
    minutes: 90,
    forces: [
      { side: 'allies', name: 'Task Force 64', position: { lat: -9.22, lon: 159.95 }, heading: 300, speedKnots: 17, ships: ['walke', 'benham', 'preston', 'gwin', 'washington', 'south-dakota'] },
      { side: 'japan', name: 'Sweeping unit', position: { lat: -9.1, lon: 159.95 }, heading: 180, speedKnots: 24, ships: ['sendai', 'uranami', 'shikinami'] },
      { side: 'japan', name: 'Screening unit', position: { lat: -9.13, lon: 159.72 }, heading: 150, speedKnots: 24, ships: ['nagara', 'ayanami', 'shirayuki', 'hatsuyuki', 'samidare', 'inazuma'] },
      { side: 'japan', name: 'Bombardment unit', position: { lat: -9.02, lon: 159.68 }, heading: 130, speedKnots: 25, ships: ['kirishima', 'atago', 'takao', 'asagumo', 'teruzuki'] },
    ],
    recorded: 'Kirishima and Ayanami sunk; Walke and Preston sunk, Benham lost the next day, South Dakota hit 26 times and Gwin damaged. Washington was not hit.',
  },
  javaSea: {
    name: 'Java Sea, 27 February 1942',
    // 16:16 Java time (GMT+7:30), as Nachi and Haguro opened at 28,000 yards; dusk came two hours in.
    time: timeFromGmt(1942, 2, 27, 8, 46),
    minutes: 420,
    forces: [
      { side: 'allies', name: 'Combined Striking Force', position: JAVA_SEA, heading: 295, speedKnots: 25, ships: ['de-ruyter', 'exeter', 'houston', 'perth', 'java', 'electra', 'encounter', 'jupiter', 'kortenaer', 'witte-de-with', 'john-d-edwards', 'alden', 'john-d-ford', 'paul-jones'] },
      { side: 'japan', name: 'Fifth Cruiser Division', position: destination(JAVA_SEA, 340, 14), heading: 250, speedKnots: 24, ships: ['nachi', 'haguro', 'ushio', 'sazanami', 'yamakaze', 'kawakaze'] },
      { side: 'japan', name: 'Second Destroyer Flotilla', position: destination(JAVA_SEA, 350, 9), heading: 250, speedKnots: 26, ships: ['jintsu', 'yukikaze', 'tokitsukaze', 'amatsukaze', 'hatsukaze'] },
      { side: 'japan', name: 'Fourth Destroyer Flotilla', position: destination(JAVA_SEA, 320, 10), heading: 250, speedKnots: 26, ships: ['naka', 'murasame', 'samidare', 'harusame', 'yudachi', 'asagumo', 'minegumo'] },
    ],
    recorded: 'De Ruyter, Java and Kortenaer torpedoed and sunk, Electra sunk by gunfire, Jupiter mined, Exeter crippled by a shell in her boilers; Asagumo damaged, no Japanese ship lost. Japan fired some 1,600 8-inch shells for five hits and about 150 torpedoes for three.',
  },
  savoIsland: {
    name: 'Savo Island, 9 August 1942',
    // 01:38 on the 9th by the ships' clocks (GMT+11), as Mikawa's column passed south of Savo.
    time: timeFromGmt(1942, 8, 8, 14, 38),
    minutes: 120,
    forces: [
      { side: 'japan', name: 'Eighth Fleet', position: { lat: -9.17, lon: 159.77 }, heading: 120, speedKnots: 26, ships: ['chokai', 'aoba', 'kako', 'kinugasa', 'furutaka', 'tenryu', 'yubari', 'yunagi'], track: [{ lat: -9.19, lon: 159.82 }, { lat: -9.13, lon: 159.88 }, { lat: -9.04, lon: 159.92 }, { lat: -8.9, lon: 159.82 }], torpedoes: true, gunsAfterMinutes: 5 },
      { side: 'allies', name: 'Southern group', position: { lat: -9.22, lon: 159.87 }, heading: 310, speedKnots: 12, ships: ['canberra', 'chicago', 'patterson', 'bagley'], track: [], surprised: true },
      { side: 'allies', name: 'Northern group', position: { lat: -9.1, lon: 159.93 }, heading: 315, speedKnots: 10, ships: ['vincennes', 'quincy', 'astoria', 'helm', 'wilson'], track: [], surprised: true },
    ],
    recorded: 'Canberra, Vincennes, Quincy and Astoria sunk, Chicago torpedoed; Chokai hit several times, no Japanese ship lost in the action.',
  },
  surigaoStrait: {
    name: 'Surigao Strait, 25 October 1944',
    // 03:00 (GMT+9), as the first destroyers came down the strait at Nishimura's column. He held on up it whatever hit
    // him, for some fifty minutes, before what was left turned west and then back south: his column is on that track.
    time: timeFromGmt(1944, 10, 24, 18, 0),
    minutes: 120,
    forces: [
      { side: 'japan', name: 'Force C', position: SURIGAO, heading: 0, speedKnots: 20, ships: ['michishio', 'asagumo', 'yamagumo', 'shigure', 'yamashiro', 'fuso', 'mogami'], track: [{ lat: 10.43, lon: 125.38 }, { lat: 10.44, lon: 125.33 }, { lat: 9.9, lon: 125.3 }], torpedoes: true },
      { side: 'allies', name: 'Battle line', position: { lat: 10.58, lon: 125.42 }, heading: 90, speedKnots: 5, ships: ['west-virginia', 'maryland', 'mississippi', 'tennessee', 'california', 'pennsylvania'] },
      { side: 'allies', name: 'Left flank cruisers', position: { lat: 10.5, lon: 125.45 }, heading: 90, speedKnots: 5, ships: ['louisville', 'portland', 'minneapolis', 'denver', 'columbia'] },
      { side: 'allies', name: 'Right flank cruisers', position: { lat: 10.5, lon: 125.3 }, heading: 90, speedKnots: 5, ships: ['phoenix', 'boise', 'shropshire'] },
      { side: 'allies', name: 'Destroyer Squadron 54', position: { lat: 10.27, lon: 125.46 }, heading: 180, speedKnots: 25, ships: ['remey', 'mcgowan', 'melvin', 'mcdermut', 'monssen-fletcher'] },
      { side: 'allies', name: 'Destroyer Squadron 24', position: { lat: 10.36, lon: 125.3 }, heading: 180, speedKnots: 25, ships: ['hutchins', 'daly', 'bache', 'killen', 'beale', 'arunta'] },
      { side: 'allies', name: 'Destroyer Squadron 56', position: { lat: 10.47, lon: 125.38 }, heading: 180, speedKnots: 25, ships: ['newcomb', 'richard-p-leary', 'albert-w-grant', 'robinson', 'halford', 'bryant', 'heywood-l-edwards', 'bennion', 'leutze'] },
    ],
    recorded: 'Yamashiro, Fuso, Michishio and Yamagumo sunk in the strait, Asagumo and Mogami finished after dawn; only Shigure got away. Albert W. Grant was badly hit, much of it by her own side; no Allied ship was lost.',
  },
  tassafaronga: {
    name: 'Tassafaronga, 30 November 1942',
    // 23:20 (GMT+11), as the cruisers opened on Tanaka's destroyers close under the shore.
    time: timeFromGmt(1942, 11, 30, 12, 20),
    minutes: 60,
    forces: [
      { side: 'allies', name: 'Task Force 67', position: { lat: -9.29, lon: 159.99 }, heading: 300, speedKnots: 20, ships: ['fletcher', 'perkins', 'maury', 'drayton', 'minneapolis', 'new-orleans', 'pensacola', 'honolulu', 'northampton', 'lamson', 'lardner'] },
      { side: 'japan', name: 'Reinforcement unit', position: { lat: -9.33, lon: 159.92 }, heading: 140, speedKnots: 12, ships: ['naganami', 'takanami', 'oyashio', 'kuroshio', 'kagero', 'makinami', 'kawakaze', 'suzukaze'] },
    ],
    recorded: 'Takanami sunk by gunfire; Northampton sunk and Minneapolis, New Orleans and Pensacola each crippled by torpedoes, of 44 fired.',
  },
}
