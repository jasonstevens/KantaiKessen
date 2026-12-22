import { formatTime } from '../../sim/core/clock.ts'
import type { AdmiralRank } from '../../sim/data/schema.ts'
import type { BreakOff, DamageAccepted, NightAction, Objective, Posture, Risk } from '../../sim/unit/admiral.ts'
import type { FleetOrders } from '../../sim/unit/fleet.ts'
import type { AdmiralStatus, AdmiralView } from '../../sim/view.ts'

/** The words the Admirals panel and its fleets put on what the simulation has by name. */

/** One per line, in name order. */
export const RANK_LABELS: Record<AdmiralRank, string> = {
  admiral: 'Admiral',
  rearAdmiral: 'Rear Admiral',
  viceAdmiral: 'Vice Admiral',
}

/** One per line, in name order. */
const STATUS_LABELS: Record<AdmiralStatus, string> = {
  ashore: 'Ashore',
  command: 'In command',
  killed: 'Killed',
  leave: 'On leave',
  port: 'Flag in port',
  relieved: 'Relieved',
  second: 'Second in command',
  travelling: 'On his way',
}

/** One per line, in name order. */
export const POSTURE_LABELS: Record<Posture, string> = {
  avoid: 'Avoid battle: fight only at long odds',
  hold: 'As the staff would',
  seek: 'Seek battle',
}

/** One per line, in name order. */
export const RISK_LABELS: Record<Risk, string> = {
  high: 'High: run fuel and aircraft low',
  low: 'Low: keep plenty in hand',
  medium: 'As the staff would',
}

/** One per line, in name order. */
export const OBJECTIVE_LABELS: Record<Objective, string> = {
  carriers: 'Carriers',
  transports: 'Transports and supply ships',
  warships: 'Warships',
}

/** One per line, in name order. */
export const NIGHT_LABELS: Record<NightAction, string> = {
  accept: 'As his character inclines him',
  avoid: 'Avoid it unless much the stronger',
  seek: 'Seek it',
}

/** One per line, in name order. */
export const BREAK_OFF_LABELS: Record<BreakOff, string> = {
  beaten: 'Only when beaten',
  evenOdds: 'Unless at even odds or better',
  outgunned: 'When outgunned two to one',
}

/** One per line, in name order. */
export const DAMAGE_LABELS: Record<DamageAccepted, string> = {
  heavy: 'Heavy: fight on while the odds allow',
  light: 'Light: a fifth of his force',
  moderate: 'Moderate: two fifths of his force',
}

export const TRAIT_WORDS = ['', 'very low', 'low', 'middling', 'high', 'very high']

export const day = (time: number): string => formatTime(time).split(',')[0] ?? ''

/** A day, its month cut short, for a tile. */
export const shortDay = (time: number): string => day(time).replace(/ (\w{3})\w* /, ' $1 ')

/** Where a fleet commander's flag flies. */
export function flagLine(admiral: AdmiralView): string {
  if (admiral.status === 'travelling') return postLine(admiral)
  if (admiral.flagshipName !== undefined) return `Flag in ${admiral.flagshipName}${admiral.taskForceName ? ` with ${admiral.taskForceName}` : ', in port'}`
  return admiral.ashore ? `Flag ashore at ${admiral.ashore.baseName}` : postLine(admiral)
}

/** Where he is, in a line. */
export function whereLine(admiral: AdmiralView): string {
  const fleet = admiral.fleet
  if (fleet?.role === 'commander') {
    return `Commands ${fleet.name}${admiral.status === 'travelling' ? ';' : ','} ${lowerFirst(flagLine(admiral))}`
  }
  const post = postLine(admiral)
  if (!fleet) return post
  switch (fleet.role) {
    case 'acting': return `${post}; acting commander of ${fleet.name}`
    case 'incoming': return `${post}, to take over ${fleet.name}`
    case 'next': return `${post}; next in turn for ${fleet.name}`
    case 'under': return `${post}; in ${fleet.name}`
  }
}

const lowerFirst = (text: string): string => text.charAt(0).toLowerCase() + text.slice(1)

/** What he is, in a word or two. */
export function statusLabel(admiral: AdmiralView): string {
  return admiral.fleet?.role === 'commander' ? 'Fleet commander' : STATUS_LABELS[admiral.status]
}

/** His post apart from any fleet. */
function postLine(admiral: AdmiralView): string {
  switch (admiral.status) {
    case 'ashore': {
      const at = admiral.ashore ? ` at ${admiral.ashore.baseName}` : ''
      if (admiral.availableFrom !== undefined) return `Ashore${at}; can be given a command again from ${day(admiral.availableFrom)}`
      return admiral.ashore?.flag ? `Flag ashore${at}, out of command at sea` : `Ashore${at}, free for a command`
    }
    case 'command': return `Commands ${admiral.taskForceName}, flag in ${admiral.flagshipName}`
    case 'killed': return `${admiral.killed?.how ?? 'Killed'}, ${day(admiral.killed?.time ?? 0)}`
    case 'leave': return admiral.leave?.until !== undefined ? `On leave until ${day(admiral.leave.until)}: ${admiral.leave.why}` : `Away from the fleet: ${admiral.leave?.why ?? ''}`
    case 'port': return `Flag in ${admiral.flagshipName}, in port`
    case 'relieved': return `Relieved ${day(admiral.relieved ?? 0)}; can be given a command again from ${day(admiral.availableFrom ?? 0)}`
    case 'second': return `Second in ${admiral.taskForceName}, flag in ${admiral.flagshipName}`
    case 'travelling': {
      const travel = admiral.travel
      if (!travel) return 'On his way to a new post'
      const to = travel.ashore ? `${travel.to}, to fly his flag ashore` : `${travel.to}${travel.taskForceName ? ` in ${travel.taskForceName}` : ''}`
      return `On his way to ${to}; arrives ${formatTime(travel.arrives)} GMT`
    }
  }
}

export function strainWords(strain: number): string {
  return strain >= 0.7 ? 'Worn out' : strain >= 0.4 ? 'Tired' : strain >= 0.15 ? 'Feeling it' : 'Fresh'
}

/** Posture, risk and objectives in a few words, as "Seek battle; risk low; carriers, then transports and supply ships". */
export function ordersWords(orders: FleetOrders): string {
  const posture = orders.posture === 'hold' ? 'posture as the staff would' : orders.posture === 'seek' ? 'seek battle' : 'avoid battle'
  const risk = orders.risk === 'medium' ? 'risk as the staff would' : `risk ${orders.risk}`
  const objectives = orders.objectives.length === 0 ? 'no objectives' : orders.objectives.map(each => OBJECTIVE_LABELS[each].toLowerCase()).join(', then ')
  return `${posture}; ${risk}; ${objectives}`
}
