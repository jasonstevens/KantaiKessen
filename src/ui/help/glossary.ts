import { ACTION_STATIONS_SECONDS, ENGAGE_NMI, RELEASE_NMI } from '../../sim/combat/engagement.ts'
import { FORGOTTEN_AFTER_SECONDS, LOST_AFTER_SECONDS } from '../../sim/detect/contacts.ts'
import { HUNT_LEG_NMI } from '../../sim/air/flights.ts'
import { CAP_COVER_NMI } from '../../sim/air/attack.ts'
import { formatDuration, formatNmi } from '../format.ts'
import type { ManualPageId } from './manual/pages.ts'

export interface GlossaryTerm {
  term: string
  definition: string
  page: ManualPageId
}

/**
 * The game's own words, each defined in a line, with the page that says more. Figures come from the simulation's
 * constants, so a change there changes the definition. One per line, in name order.
 */
export const GLOSSARY = {
  actionStations: { term: 'Action stations', definition: `Ships take ${formatDuration(ACTION_STATIONS_SECONDS)} from the first report of an enemy, or the first hit, to close up and fight.`, page: 'battle' },
  classified: { term: 'Classified', definition: 'A contact whose types are known: what kinds of ship, how many, and their course and speed.', page: 'detection' },
  detected: { term: 'Detected', definition: 'A contact known only to be there, with a count that may be a third out. Radar alone gives no more.', page: 'detection' },
  engagement: { term: 'Engagement', definition: `Forces that come within ${formatNmi(ENGAGE_NMI)} of an enemy they know of fight ship by ship, until they are ${formatNmi(RELEASE_NMI)} apart or break off.`, page: 'battle' },
  fighterPatrol: { term: 'Fighter patrol', definition: `Fighters kept up over their home, meeting raids on anything within ${formatNmi(CAP_COVER_NMI)} of it.`, page: 'air' },
  forgotten: { term: 'Forgotten', definition: `A contact not seen for ${formatDuration(FORGOTTEN_AFTER_SECONDS)} is taken off the chart.`, page: 'detection' },
  held: { term: 'Held', definition: 'A contact in sight or on a radar screen now. Its position is fresh.', page: 'detection' },
  hunt: { term: 'Hunt', definition: `A strike that finds the sea empty where the contact should be searches round it in a widening square, its first legs ${formatNmi(HUNT_LEG_NMI)}, while its fuel lasts.`, page: 'air' },
  identified: { term: 'Identified', definition: 'A contact whose ships are known by name.', page: 'detection' },
  lost: { term: 'Lost', definition: `A contact out of sight for ${formatDuration(LOST_AFTER_SECONDS)}. It stays where it was last seen, but the enemy has moved on.`, page: 'detection' },
  staff: { term: 'Staff', definition: 'Your own officers. They run what you leave to them under "Left to the staff"; give one of their forces a route and it is yours again.', page: 'staff' },
} as const satisfies Record<string, GlossaryTerm>

export type GlossaryId = keyof typeof GLOSSARY
