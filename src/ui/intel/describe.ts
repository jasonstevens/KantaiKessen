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
  const means = message.by === 'radar' ? ' by radar' : ''
  switch (message.kind) {
    case 'contactIdentified': return `Contact ${message.contactId} identified: ${estimate}.`
    case 'contactLost': return `Contact ${message.contactId} lost (${estimate}).`
    case 'contactSighted': return `Contact ${message.contactId} sighted${means}: ${estimate}.`
    case 'outOfFuel': return `${message.taskForceName} is out of fuel and has stopped.`
    case 'shipArrived': return `${shipName(message)} has arrived at ${message.baseName ?? 'her base'}.`
    case 'shipFit': return `${shipName(message)} is fit to sail${message.baseName ? ` at ${message.baseName}` : ''}.`
    case 'taskForceArrived': return `${message.taskForceName} has reached the end of its route.`
  }
}

/** The groups the log can be narrowed to. */
export const MESSAGE_GROUPS = ['contacts', 'movement', 'ships'] as const
export type MessageGroup = (typeof MESSAGE_GROUPS)[number]

export const GROUP_LABELS: Record<MessageGroup, string> = { contacts: 'Contacts', movement: 'Movement', ships: 'Ships' }

/** One per line, in name order. */
export const GROUP_OF: Record<MessageView['kind'], MessageGroup> = {
  contactIdentified: 'contacts',
  contactLost: 'contacts',
  contactSighted: 'contacts',
  outOfFuel: 'movement',
  shipArrived: 'ships',
  shipFit: 'ships',
  taskForceArrived: 'movement',
}
