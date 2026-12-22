import { timeOfDate } from './check.ts'
import type { Base, Navy } from './schema.ts'

/**
 * Whose ports a navy's heavy ships are kept at, as the commands were drawn: the American ships in the Pacific Ocean
 * Areas and the South West Pacific, the British with the Eastern Fleet. One per line, in name order.
 */
export const PORTS_OF: Record<Navy, readonly Navy[]> = {
  australia: ['australia', 'britain', 'newZealand', 'unitedStates'],
  britain: ['australia', 'britain', 'netherlands', 'newZealand'],
  germany: ['germany', 'japan'],
  japan: ['japan'],
  netherlands: ['australia', 'britain', 'netherlands'],
  newZealand: ['australia', 'britain', 'newZealand', 'unitedStates'],
  unitedStates: ['australia', 'newZealand', 'unitedStates'],
}

/** The navy holding a base on a day, by the record. */
export function holderNavy(record: Base, time: number): Navy | undefined {
  let navy: Navy | undefined
  for (const owner of record.owners) if (timeOfDate(owner.from) <= time) navy = owner.navy
  return navy
}
