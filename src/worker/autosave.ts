import type { SimTime } from '../sim/core/clock.ts'

/** An autosave is taken once the war has run this far since the last save of it. */
export const AUTOSAVE_WAR_DAYS = 5
/** Or once this much real time has gone by since then. */
export const AUTOSAVE_REAL_MINUTES = 3

export interface AutosaveClock {
  /** The war's time and the real time (in milliseconds) when it was last saved, loaded or begun, or last failed to save. */
  since: { warTime: SimTime; at: number }
  now: { warTime: SimTime; at: number }
  /** Whether the war has moved on, or been given an order, since it was last saved, loaded or begun. */
  changed: boolean
}

/** Whether it is time to save the war. A war that hasn't changed never is. */
export function autosaveDue({ since, now, changed }: AutosaveClock): boolean {
  return changed && (now.warTime - since.warTime >= AUTOSAVE_WAR_DAYS * 86400 || now.at - since.at >= AUTOSAVE_REAL_MINUTES * 60_000)
}
