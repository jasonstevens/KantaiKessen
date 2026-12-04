import type { Estimate } from '../../sim/detect/messages.ts'
import type { ContactLevel } from '../../sim/detect/sighting.ts'
import type { ContactView, MessageView } from '../../sim/view.ts'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'

/** One per line, in name order. */
export const LEVEL_LABELS: Record<ContactLevel, string> = {
  classified: 'Types made out',
  detected: 'Sighted only',
  identified: 'Identified',
}

/** "2 battleships, 1 heavy cruiser", or "about 3 ships" where the types aren't known. */
export function describeEstimate(estimate: Estimate): string {
  if (!estimate.types) return `about ${estimate.count} ${estimate.count === 1 ? 'ship' : 'ships'}`
  const parts: string[] = []
  for (const type of SHIP_TYPE_ORDER) {
    const count = estimate.types[type]
    if (count) parts.push(`${count} ${(count === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many).toLowerCase()}`)
  }
  return parts.join(', ')
}

export function describeContact(contact: ContactView): string {
  return contact.ships ? contact.ships.map(ship => ship.name).join(', ') : describeEstimate(contact.estimate)
}

function shipName(message: MessageView): string {
  const prefix = message.shipNavy ? SHIP_PREFIXES[message.shipNavy] : ''
  return `${prefix} ${message.shipName ?? 'A ship'}`.trim()
}

/** A message as the log shows it. */
export function describeMessage(message: MessageView): string {
  const estimate = message.estimate ? describeEstimate(message.estimate) : 'ships'
  const means = message.by === 'radar' ? ' by radar' : message.by === 'aircraft' ? ' by aircraft' : ''
  const home = message.shipName !== undefined ? shipName(message) : message.baseName ?? 'A base'
  const watcher = message.taskForceName ?? message.baseName ?? 'A lookout'
  const aircraft = message.aircraft === undefined ? 'aircraft' : `about ${message.aircraft} aircraft`
  switch (message.kind) {
    case 'airAttack': return `${message.taskForceName} attacked from the air by ${message.detail}`
    case 'airRaidDetected': return `${watcher}: air raid coming in${means}, ${aircraft}, ${message.detail}.`
    case 'aircraftSighted': return `${watcher}: enemy ${message.aircraft === 1 ? 'aircraft' : aircraft} sighted${means}, ${message.detail}.`
    case 'baseBombed': return `${message.baseName ?? 'A base'}: ${message.detail}`
    case 'battleBegins': return `${message.taskForceName} is in action${message.contactId === undefined ? '' : ` with contact ${message.contactId}`}.`
    case 'battleEnds': return `${message.taskForceName}'s action is over.`
    case 'contactIdentified': return `Contact ${message.contactId} identified: ${estimate}.`
    case 'contactLost': return `Contact ${message.contactId} lost (${estimate}).`
    case 'contactSighted': return `Contact ${message.contactId} sighted${means}: ${estimate}.`
    case 'decisionNeeded': return `${shipName(message)}: the captain's decision is needed${message.detail ? ` (${message.detail})` : ''}.`
    case 'enemyShipSunk': return `${message.detail ?? 'An enemy ship'} has sunk.`
    case 'flightLost': return `${home}: ${message.detail}`
    case 'outOfFuel': return `${message.taskForceName} is out of fuel and has stopped.`
    case 'shipArrived': return `${shipName(message)} has arrived at ${message.baseName ?? 'her base'}.`
    case 'shipCrippled': return `${shipName(message)} is crippled${message.detail ? `: ${message.detail.charAt(0).toLowerCase()}${message.detail.slice(1)}` : ''}.`
    case 'shipFit': return `${shipName(message)} is fit to sail${message.baseName ? ` at ${message.baseName}` : ''}.`
    case 'shipHit': return `${shipName(message)} has been hit${message.detail ? ` ${message.detail}` : ''}.`
    case 'shipSunk': return `${shipName(message)} has sunk${message.detail ? `: ${message.detail}` : ''}.`
    case 'strikeAttacked': return `${home}'s strike has attacked${message.contactId === undefined ? '' : ` contact ${message.contactId}`}. ${message.detail}`
    case 'strikeMissed': return `${home}'s strike found nothing where it was sent and is coming back.`
    case 'strikeReturned': return `${home}'s strike has landed: ${message.detail}`
    case 'taskForceArrived': return `${message.taskForceName} has reached the end of its route.`
  }
}

/** The groups the log can be narrowed to. */
export const MESSAGE_GROUPS = ['air', 'contacts', 'damage', 'engagement', 'movement', 'ships'] as const
export type MessageGroup = (typeof MESSAGE_GROUPS)[number]

export const GROUP_LABELS: Record<MessageGroup, string> = { air: 'Air', contacts: 'Contacts', damage: 'Damage', engagement: 'Engagement', movement: 'Movement', ships: 'Ships' }

/** One per line, in name order. */
export const GROUP_OF: Record<MessageView['kind'], MessageGroup> = {
  airAttack: 'air',
  airRaidDetected: 'air',
  aircraftSighted: 'air',
  baseBombed: 'air',
  battleBegins: 'engagement',
  battleEnds: 'engagement',
  contactIdentified: 'contacts',
  contactLost: 'contacts',
  contactSighted: 'contacts',
  decisionNeeded: 'damage',
  enemyShipSunk: 'damage',
  flightLost: 'air',
  outOfFuel: 'movement',
  shipArrived: 'ships',
  shipCrippled: 'damage',
  shipFit: 'ships',
  shipHit: 'damage',
  shipSunk: 'damage',
  strikeAttacked: 'air',
  strikeMissed: 'air',
  strikeReturned: 'air',
  taskForceArrived: 'movement',
}

/** What each kind is called in "Alert settings". One per line, in name order. */
export const KIND_LABELS: Record<MessageView['kind'], string> = {
  airAttack: 'Ships attacked from the air',
  airRaidDetected: 'Air raid detected',
  aircraftSighted: 'Enemy aircraft sighted',
  baseBombed: 'Base bombed',
  battleBegins: 'Battle begins',
  battleEnds: 'Battle ends',
  contactIdentified: 'Contact identified',
  contactLost: 'Contact lost',
  contactSighted: 'Enemy force sighted',
  decisionNeeded: "Captain's decision needed",
  enemyShipSunk: 'Enemy ship sunk',
  flightLost: 'Aircraft lost',
  outOfFuel: 'Task force out of fuel',
  shipArrived: 'Reinforcement arrived',
  shipCrippled: 'Ship crippled',
  shipFit: 'Repair finished',
  shipHit: 'Ship hit',
  shipSunk: 'Ship sunk',
  strikeAttacked: 'Strike attacks its target',
  strikeMissed: 'Strike finds nothing',
  strikeReturned: 'Strike returned',
  taskForceArrived: 'Task force arrived',
}
