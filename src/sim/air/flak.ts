import { timeOfDate } from '../data/check.ts'
import type { Gun, Navy } from '../data/schema.ts'

/**
 * What guns are worth against aircraft, afloat or ashore (`doc/simulation/air.md`): heavy ones, which reach aircraft at
 * a height and cover their neighbours, and light ones. One arithmetic for a ship's guns (`attack.ts`) and a base's
 * (`land/guns.ts`).
 */
export interface Flak {
  heavy: number
  light: number
}

/** Guns of this calibre and more are heavy. */
export const HEAVY_CALIBRE_MM = 75
/** Proximity fuzes reached the US fleet's heavy anti-aircraft guns from this day. */
const PROXIMITY_FUZE_FROM = timeOfDate('1943-01-05')

/** Whether a navy's heavy guns had proximity fuzes on a day. */
export const proximityFuzed = (navy: Navy, time: number): boolean => navy === 'unitedStates' && time >= PROXIMITY_FUZE_FROM

/** So many barrels of a heavy gun. */
export const heavyFlak = (gun: Pick<Gun, 'roundsPerMinute'>, barrels: number): number => barrels * Math.min(1.5, gun.roundsPerMinute / 12)

/** So many barrels of a gun. */
export function gunFlak(gun: Pick<Gun, 'calibreMm' | 'roundsPerMinute'>, barrels: number): Flak {
  if (gun.calibreMm >= HEAVY_CALIBRE_MM) return { heavy: heavyFlak(gun, barrels), light: 0 }
  return { heavy: 0, light: barrels * (gun.calibreMm >= 27 ? 0.5 : gun.calibreMm >= 19 ? 0.25 : 0.1) }
}

/**
 * The same as a navy served them. Japanese directors and fuze-setting served their guns worse; proximity fuzes later
 * served the American ones far better.
 */
export function servedBy(navy: Navy, flak: Flak, time: number): Flak {
  if (navy === 'japan') return { heavy: flak.heavy * 0.6, light: flak.light * 0.8 }
  return { heavy: flak.heavy * (proximityFuzed(navy, time) ? 1.6 : 1), light: flak.light }
}
