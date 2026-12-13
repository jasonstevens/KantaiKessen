/**
 * The Field Manual's pages: every one the manual will have, in the order of its index, with the sentence that says
 * what each is about. A page whose content is written has an entry in `content.tsx`; one without is listed as still
 * to come, so the index shows the whole manual from the start (`doc/help.md`).
 */

export const MANUAL_GROUPS = ['command', 'finding', 'fighting', 'fleet', 'war', 'chart'] as const
export type ManualGroup = (typeof MANUAL_GROUPS)[number]

export const GROUP_LABELS: Record<ManualGroup, string> = {
  chart: 'The chart',
  command: 'Command',
  fighting: 'Fighting',
  finding: 'Finding the enemy',
  fleet: 'Keeping the fleet',
  war: 'The war',
}

export interface ManualPageEntry {
  title: string
  group: ManualGroup
  /** What the page is about, in a sentence: shown in the index and searched. */
  summary: string
  /** Other words a search should find it by. */
  keywords?: readonly string[]
}

/** One per line, in the order of the index within each group. */
export const MANUAL_PAGES = {
  clock: { title: 'The clock and alerts', group: 'command', summary: 'The war runs in real time at the speed you set, and alerts can stop or slow it when something happens.', keywords: ['time', 'speed', 'pause', 'compression', 'telegraph'] },
  staff: { title: 'Your staff', group: 'command', summary: 'Your officers run what you leave to them, and an order of yours takes it back.', keywords: ['delegate', 'ai', 'convoys', 'staff mark'] },
  admirals: { title: 'Admirals', group: 'command', summary: 'Named flag officers command your task forces: give each a directive, and relieve, rest or promote him.', keywords: ['admiral', 'flag officer', 'directive', 'standing orders', 'strain', 'halsey', 'fletcher', 'spruance'] },
  taskForces: { title: 'Task forces', group: 'command', summary: 'Ships go to sea as task forces, formed in port, sent by right-click, and split or joined at sea.', keywords: ['form', 'detach', 'join', 'route', 'destination', 'move'] },
  fuel: { title: 'Fuel and range', group: 'command', summary: 'A force has the fuel of its thirstiest ship and goes further at a slower speed; it fuels at sea from an oiler force it meets, its big ships fuel its destroyers, and no ship fuels in a gale.', keywords: ['oil', 'range', 'speed', 'tanks', 'oiler', 'rendezvous', 'tow'] },
  detection: { title: 'Detection and contacts', group: 'finding', summary: 'What your forces see becomes a contact: made out a little at a time, and stale once out of sight.', keywords: ['sighting', 'radar', 'lookout', 'night', 'moon', 'lost', 'held', 'fog of war'] },
  intelligence: { title: 'Intelligence', group: 'finding', summary: 'The Intelligence panel lists every contact you hold and the ones you have lost.' },
  battle: { title: 'Surface battle', group: 'fighting', summary: 'Forces that come close fight ship by ship under your battle orders, until one side breaks off.', keywords: ['engagement', 'gunnery', 'torpedoes', 'smoke', 'action stations'] },
  conn: { title: 'Taking the conn', group: 'fighting', summary: 'Command one ship yourself: choose her target, her helm and when her torpedoes go.', keywords: ['helm', 'captain', 'target'] },
  damage: { title: 'Damage control', group: 'fighting', summary: "A hit ship's officers ask you to decide, and act on their own advice when time runs out.", keywords: ['fire', 'flooding', 'decisions', 'abandon'] },
  air: { title: 'Air operations', group: 'fighting', summary: 'Carriers and airfields fly searches, strikes and fighter patrols, each with a deck cycle that takes time.', keywords: ['search', 'strike', 'cap', 'fighter patrol', 'carrier', 'aircraft', 'raid', 'hunt'] },
  submarines: { title: 'Submarines', group: 'fighting', summary: 'Submarines patrol an area you give them, and escorts hunt the enemy\'s.', keywords: ['patrol', 'asw', 'anti-submarine'] },
  supply: { title: 'Bases and supply', group: 'fleet', summary: 'Bases hold oil and supplies, brought by convoys and drawn by every ship that fuels there.', keywords: ['logistics', 'oil', 'convoy', 'stocks', 'loading'] },
  refit: { title: 'Repair, refit and rebuild', group: 'fleet', summary: 'Damaged ships are repaired in a yard; refits come due and can be put off; a rebuild cannot be undone.', keywords: ['yard', 'laid up', 'repair'] },
  invasions: { title: 'Invasions', group: 'fleet', summary: 'Troops landed close to an enemy base fight for it, helped by ships offshore and hurt by dug-in defenders.', keywords: ['landing', 'troops', 'beach'] },
  score: { title: 'Score and the end of the war', group: 'war', summary: 'You are measured against what really happened by the same date, and the war ends in August 1945 or sooner.', keywords: ['victory', 'points', 'end'] },
  chart: { title: 'The chart', group: 'chart', summary: 'The globe and the flat chart, their layers, the weather and the ruler.', keywords: ['globe', 'mercator', 'layers', 'weather', 'ruler', 'zoom'] },
} as const satisfies Record<string, ManualPageEntry>

export type ManualPageId = keyof typeof MANUAL_PAGES

export const MANUAL_PAGE_IDS = Object.keys(MANUAL_PAGES) as ManualPageId[]
