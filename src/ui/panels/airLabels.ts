import type { AirMission, FlightPhase } from '../../sim/air/types.ts'
import type { AircraftRole, Experience } from '../../sim/data/schema.ts'
import type { DeckState } from '../../sim/view.ts'

/** How good a squadron's crews are. One per line, in name order. */
export const EXPERIENCE_LABELS: Record<Experience, string> = {
  green: 'Green',
  trained: 'Trained',
  veteran: 'Veteran',
}

/** One per line, in name order. */
export const ROLE_LABELS: Record<AircraftRole, string> = {
  diveBomber: 'Dive bomber',
  fighter: 'Fighter',
  floatplane: 'Floatplane',
  flyingBoat: 'Flying boat',
  levelBomber: 'Bomber',
  pilotedBomb: 'Piloted bomb',
  torpedoBomber: 'Torpedo bomber',
}

/** Several of a role, as the forces list's air groups count them. One per line, in name order. */
export const ROLE_LABELS_MANY: Record<AircraftRole, string> = {
  diveBomber: 'Dive bombers',
  fighter: 'Fighters',
  floatplane: 'Floatplanes',
  flyingBoat: 'Flying boats',
  levelBomber: 'Bombers',
  pilotedBomb: 'Piloted bombs',
  torpedoBomber: 'Torpedo bombers',
}

/** The order roles are counted in: fighters, then the bombers, then those that search. */
export const ROLE_ORDER: readonly AircraftRole[] = [
  'fighter',
  'diveBomber',
  'torpedoBomber',
  'levelBomber',
  'pilotedBomb',
  'flyingBoat',
  'floatplane',
]

/** One per line, in name order. */
export const ROLE_COLOURS: Record<AircraftRole, string> = {
  diveBomber: '#f2b84b',
  fighter: '#8fd3ff',
  floatplane: '#b9e3c0',
  flyingBoat: '#b9e3c0',
  levelBomber: '#e9a07c',
  pilotedBomb: '#e9a07c',
  torpedoBomber: '#d7a4e8',
}

/** One per line, in name order. */
export const MISSION_LABELS: Record<AirMission, string> = {
  baseAttack: 'Raid',
  cap: 'Combat air patrol',
  look: 'Look',
  search: 'Search',
  strike: 'Strike',
  transfer: 'Transfer',
}

/** One per line, in name order. */
export const PHASE_LABELS: Record<FlightPhase, string> = {
  arming: 'fuelling and arming',
  attacking: 'attacking',
  circling: 'waiting to land',
  formingUp: 'forming up',
  landing: 'landing',
  launching: 'taking off',
  onStation: 'on station',
  outbound: 'outbound',
  ready: 'warming up',
  returning: 'returning',
  spotting: 'being spotted',
}

/** One per line, in name order. */
export const DECK_STATE_LABELS: Record<DeckState, string> = {
  airborne: 'In the air',
  arming: 'Fuelling and arming',
  circling: 'In the landing circle',
  hangar: 'In the hangar',
  launching: 'Taking off',
  lift: 'On the lifts',
  ready: 'Ready on deck',
  recovered: 'Recovered',
  spotted: 'Spotted on deck',
}

/** A type's name without its maker and its long official style: "A6M2", "F4F-3 Wildcat", "Swordfish". */
export function shortAircraft(name: string): string {
  const words = name.split(' ').slice(1).join(' ')
  return words.split(/ Type | Mk | carrier | Model \d/)[0] || name
}
