import { timeFromGmt } from '../core/clock.ts'
import type { SimTime } from '../core/clock.ts'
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

/** One per entry, in name order. */
export const BENCHES: Record<string, Bench> = {
  savoIsland: {
    name: 'Savo Island, 9 August 1942',
    // 01:38 on the 9th by the ships' clocks (GMT+11), as Mikawa's column passed south of Savo.
    time: timeFromGmt(1942, 8, 8, 14, 38),
    minutes: 120,
    forces: [
      { side: 'japan', name: 'Eighth Fleet', position: { lat: -9.17, lon: 159.77 }, heading: 120, speedKnots: 26, ships: ['chokai', 'aoba', 'kako', 'kinugasa', 'furutaka', 'tenryu', 'yubari', 'yunagi'], track: [{ lat: -9.19, lon: 159.82 }, { lat: -9.13, lon: 159.88 }, { lat: -9.04, lon: 159.92 }, { lat: -8.9, lon: 159.82 }], torpedoes: true, gunsAfterMinutes: 5 },
      { side: 'allies', name: 'Southern group', position: { lat: -9.22, lon: 159.87 }, heading: 310, speedKnots: 12, ships: ['canberra', 'chicago', 'patterson', 'bagley'], track: [], surprised: true },
      { side: 'allies', name: 'Northern group', position: { lat: -9.1, lon: 159.93 }, heading: 315, speedKnots: 10, ships: ['vincennes', 'quincy', 'astoria', 'helm'], track: [], surprised: true },
    ],
    recorded: 'Canberra, Vincennes, Quincy and Astoria sunk, Chicago torpedoed; Chokai hit several times, no Japanese ship lost in the action.',
  },
}
