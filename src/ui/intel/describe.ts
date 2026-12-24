import { formatTime } from '../../sim/core/clock.ts'
import { type AlertKind, type Estimate, SPLIT_KINDS, type SplitKind } from '../../sim/detect/messages.ts'
import type { ContactLevel } from '../../sim/detect/sighting.ts'
import type { DiaryView } from '../../sim/diaryView.ts'
import type { ContactView, MessageView } from '../../sim/view.ts'
import { alertKindOf } from '../../worker/alerts.ts'
import { formatBearing, formatNmi } from '../format.ts'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { reportSummary, reportTitle } from './report.ts'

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

/** The carrier or base that flew a strike. */
const flier = (message: MessageView): string => `${message.flownFromNavy ? SHIP_PREFIXES[message.flownFromNavy] : ''} ${message.flownFromName ?? 'A base'}`.trim()

function shipName(message: MessageView): string {
  const prefix = message.shipNavy ? SHIP_PREFIXES[message.shipNavy] : ''
  return `${prefix} ${message.shipName ?? 'A ship'}`.trim()
}

/** Several groups of one raid as one report: how many aircraft in how many groups, and the nearest of them. */
function raidTogether(groups: readonly [MessageView, ...MessageView[]]): MessageView {
  const nearest = groups.reduce((near, each) => ((each.raid?.nmi ?? 0) < (near.raid?.nmi ?? 0) ? each : near))
  return { ...nearest, aircraft: groups.reduce((sum, each) => sum + (each.aircraft ?? 1), 0) }
}

/** A line for each strike on a card, the claims it made put after its own words. */
function strikeLines(messages: readonly MessageView[]): { message: MessageView; text: string }[] {
  const lines: { message: MessageView; text: string; claims: string[] }[] = []
  for (const message of messages) {
    if (message.kind === 'strikeAttacked') lines.push({ message, text: describeMessage(message), claims: [] })
    else lines.at(-1)?.claims.push((message.detail ?? 'an enemy ship').replace(/ of contact \d+$/, '').replace(/^An? /, article => article.toLowerCase()))
  }
  return lines.map(({ message, text, claims }) => ({ message, text: claims.length === 0 ? text : `${text} Claimed sunk: ${claims.join(', ')}.` }))
}

/**
 * What a card says of its messages, a line each with the message it goes to. The groups of a raid that have only been found
 * are one line: the report of the raid, or once others of it have attacked, how many more there were.
 */
export function linesOf(messages: readonly MessageView[], report?: DiaryView): { message: MessageView; text: string }[] {
  // An action's end is one line, by its report; a strike's is its own words, with what it claims sunk.
  if (report?.kind === 'action' && messages.some(message => message.kind === 'battleEnds')) return [{ message: messages.findLast(message => message.kind === 'battleEnds') as MessageView, text: `${reportTitle(report)}. ${reportSummary(report)}` }]
  if (messages.some(message => message.kind === 'strikeAttacked')) return strikeLines(messages)
  const begun = messages.filter(message => message.kind === 'battleBegins')
  if (begun.length > 1) {
    const names = begun.map(message => message.taskForceName ?? 'A task force')
    return [{ message: begun.at(-1) as MessageView, text: `${names.slice(0, -1).join(', ')} and ${names.at(-1)} are in action.` }]
  }
  const [first, ...rest] = messages.filter(message => message.kind === 'airRaidDetected')
  const told = messages.filter(message => message.kind !== 'airRaidDetected').map(message => ({ message, text: describeMessage(message) }))
  if (!first) return told
  const raid = raidTogether([first, ...rest])
  const groups = rest.length + 1
  return [...told, { message: raid, text: told.length === 0 ? describeMessage(raid, groups) : `About ${raid.aircraft ?? 1} more aircraft${inGroups(groups)} were found with them.` }]
}

/** A raid as the watch reports it: how many, where, who found it, when it would be overhead and what is up to meet it. */
function raidWords(message: MessageView, raid: NonNullable<MessageView['raid']>, groups: number): string {
  const watcher = message.taskForceName === undefined ? message.baseName ?? 'a lookout' : forceCalled(message.taskForceName)
  const seen = message.by === 'radar' ? `found by radar from ${watcher}` : `seen from ${watcher}`
  const overhead = raid.overheadAt === undefined ? '' : ` Overhead about ${formatTime(raid.overheadAt).split(', ')[1] ?? ''}.`
  const aloft = raid.fighters === 0 ? 'No fighters aloft to meet them.' : `${raid.fighters.toLocaleString('en-GB')} ${raid.fighters === 1 ? 'fighter' : 'fighters'} aloft to meet them.`
  return `Air raid coming in: about ${message.aircraft ?? 1} aircraft${inGroups(groups)}, ${formatNmi(raid.nmi)} off, bearing ${formatBearing(raid.bearing)}, ${seen}.${overhead} ${aloft}`
}

/** A message as the log shows it. Many of its details are sentences already, so a stop is not put after a stop. */
export const describeMessage = (message: MessageView, groups = 1): string => (message.kind === 'airRaidDetected' && message.raid ? raidWords(message, message.raid, groups) : wordsOf(message, groups)).replace(/(?<!\.)\.\.(?!\.)/g, '.').replace('Claims 0 aircraft', 'Claims no aircraft')

const inGroups = (groups: number): string => (groups > 1 ? ` in ${groups} groups` : '')

/** A force made up for a disabled ship, "Kaga, disabled", as a sentence names it. */
export const forceCalled = (name: string): string => name.replace(/^(.*), disabled$/, 'the disabled $1')

function wordsOf(given: MessageView, groups: number): string {
  const message = given.taskForceName?.endsWith(', disabled') ? { ...given, taskForceName: forceCalled(given.taskForceName).replace(/^t/, 'T') } : given
  const near = message.near === undefined ? '' : ` ${message.near}`
  const estimate = message.estimate ? describeEstimate(message.estimate) : 'ships'
  const means = message.by === 'radar' ? ' by radar' : message.by === 'aircraft' ? ' by aircraft' : message.by === 'sound' ? ' by hydrophone' : ''
  const home = message.shipName !== undefined ? shipName(message) : message.baseName ?? 'A base'
  const watcher = message.taskForceName ?? message.baseName ?? 'A lookout'
  const aircraft = message.aircraft === undefined ? 'aircraft' : `about ${message.aircraft} aircraft`
  // For the middle of a sentence that has its own full stop.
  const detail = message.detail?.replace(/\.$/, '')
  switch (message.kind) {
    case 'admiral': return message.detail ?? 'News of an admiral.'
    case 'airAttack': return `${message.taskForceName} attacked from the air by ${message.detail}`
    case 'airmenPickedUp': return `${message.taskForceName} has picked up ${message.aircraft === 1 ? 'the crew of an aircraft' : `the crews of ${message.aircraft} aircraft`} off ${message.baseName}.`
    case 'airRaidDetected': return message.alertKind === 'airRaidOverhead' ? `${watcher}: air raid overhead, ${aircraft}${inGroups(groups)}.` : `${watcher}: air raid coming in${means}, ${aircraft}, ${detail}.`
    case 'airUnitArrived': return `${home}: ${message.detail}`
    case 'aircraftSighted': return `${watcher}: enemy ${message.aircraft === 1 ? 'aircraft' : aircraft} sighted${means}, ${detail}.`
    case 'airfieldBuilt': return `The airfield at ${message.baseName ?? 'a base'} is ready for aircraft${detail && detail !== message.baseName ? `: ${detail}` : ''}.`
    case 'baseBombed': return `${message.baseName ?? 'A base'}: ${message.detail?.replace(/: 0 aircraft/, ': no aircraft')}`
    case 'baseCaptured': return `${message.baseName ?? 'A base'} has been taken${detail ? `: ${detail}` : ''}.`
    case 'baseGrown': return `${message.baseName ?? 'A base'} ${detail ?? 'has grown'}.`
    case 'baseLost': return `${message.baseName ?? 'A base'} has fallen to the enemy${detail ? `: ${detail}` : ''}.`
    case 'battleBegins': return `${message.taskForceName} is in action${message.contactId === undefined ? '' : ` with contact ${message.contactId}`}.`
    case 'battleEnds': return `${message.taskForceName}'s action is over.`
    case 'bombardment': return `${message.taskForceName ? `${message.taskForceName} at ` : ''}${message.baseName ?? 'A base'}: ${message.detail}`
    case 'bridgesBlown': return `${message.baseName ?? 'A base'}: our men have blown the bridges ${detail}.`
    case 'canalOpen': return 'The Panama Canal is open again.'
    case 'canalShut': return `The Panama Canal's locks are damaged: the canal is shut until about ${detail ?? 'their repair'}.`
    case 'columnArrived': return `${message.baseName ?? 'A base'}: ${message.detail}`
    case 'contactIdentified': return `Enemy force${near} identified: ${estimate}.`
    case 'contactLost': return `Enemy force lost${near}: ${estimate}.`
    case 'contactSighted': return `Enemy force${message.found === 'again' ? ' found again' : ''}${near}${message.found === 'madeOut' ? ', now made out' : ''}: ${estimate}.`
    case 'convoyArrived': return `${message.taskForceName} has unloaded at ${message.baseName ?? 'its port'}${detail ? `: ${detail}` : ''}.`
    case 'damageReport': return `${shipName(message)}: ${(message.detail ?? 'damaged').charAt(0).toLowerCase()}${(message.detail ?? 'damaged').slice(1)}.`
    case 'decisionNeeded': return `${shipName(message)}: the captain's decision is needed${detail ? ` (${detail})` : ''}.`
    case 'enemyShipSunk': return message.claim === 'struck' ? `${message.detail}` : message.claim === 'made' ? `${message.detail ?? 'An enemy ship'} is claimed sunk.` : `${message.detail ?? 'An enemy ship'} has sunk.`
    case 'fightAshore': return `${message.baseName ?? 'A base'}: ${message.detail}`
    case 'flightLost': return `${home}: ${message.detail}`
    case 'flightOperations': return detail === 'resumed' ? `${message.taskForceName} has taken up its route again after flight operations.` : detail === 'done' ? `${message.taskForceName} has finished flight operations.` : `${message.taskForceName} has turned into the wind for flight operations: ${detail}.`
    case 'flotillaAttacked': return `${message.detail}`
    case 'garrisonFellBack': return `${message.baseName ?? 'A base'}: ${message.detail}`
    case 'garrisonSurrendered': return `${message.detail}`
    case 'landingBegun': return `${message.baseName ?? 'A base'}: ${message.detail}`
    case 'landingFought': return `${message.baseName ?? 'A base'}: ${message.detail}`
    case 'landingOver': return `${message.taskForceName ?? 'A task force'} at ${message.baseName ?? 'a base'}: ${message.detail}`
    case 'leavingAdvised': return message.detail ?? 'The staff proposes to move the fleet.'
    case 'look': return message.detail ?? 'A harbour has been looked into.'
    case 'lookedAt': return message.detail ?? 'An enemy aircraft has been over a base.'
    case 'menTakenOff': return `${message.taskForceName ?? 'A task force'} at ${message.baseName ?? 'a base'}: ${message.detail}`
    case 'noDeckLeft': return `${home}: ${message.detail}`
    case 'outOfFuel': return `${message.taskForceName} is out of fuel and has stopped.`
    case 'reinforcementArrived': return `${detail ?? 'Troops'} has arrived at ${message.baseName ?? 'its base'}.`
    case 'rendezvous': return `${message.detail ?? `${message.taskForceName}: rendezvous for oil.`}`
    case 'rotationDue': return message.detail ?? 'A fleet commander is due to be relieved.'
    case 'shipArrived': return detail ? `${shipName(message)} has come out ${detail}.` : `${shipName(message)} has arrived at ${message.baseName ?? 'her base'}.`
    case 'shipCrippled': return `${shipName(message)} is crippled${detail ? `: ${detail.charAt(0).toLowerCase()}${detail.slice(1)}` : ''}.`
    case 'shipFit': return `${shipName(message)} is fit to sail${message.baseName ? ` at ${message.baseName}` : ''}.`
    case 'shipHit': return `${shipName(message)} has been hit${detail ? ` ${detail.replace(/^by (\d+) (\d+ mm) shells$/, 'by $1 shells of $2')}` : ''}.`
    case 'shipPatched': return `${shipName(message)} is patched for passage${message.baseName ? ` at ${message.baseName}` : ''}. ${message.detail ?? ''}`.trimEnd()
    case 'shipRebuilt': return `${shipName(message)} has come out of the yard${message.baseName ? ` at ${message.baseName}` : ''}, rebuilt${detail ? ` as ${detail}` : ''}.`
    case 'shipRecalled': return `${shipName(message)} is recalled from the theatre on ${message.detail ?? 'her day'}; she leaves from the first port she lies at after it, unless kept.`
    case 'shipRefitted': return `${shipName(message)} has come out of the yard${message.baseName ? ` at ${message.baseName}` : ''}, refitted${detail ? ` as ${detail}` : ''}.`
    case 'shipDisabled': return `${message.detail ?? 'A ship is disabled.'} Take her in tow, stand by her, sink her or leave her.`
    case 'shipRunningDry': return `${message.taskForceName}: ${message.detail ?? 'a ship is running dry.'} Leave her with an escort to wait for oil, take her in tow, or slow so she can be fuelled.`
    case 'shipSunk': return `${shipName(message)} has sunk${detail ? `: ${detail.charAt(0).toLowerCase()}${detail.slice(1)}` : ''}.`
    case 'shipWithdrawn': return `${shipName(message)} has left the theatre${message.baseName ? ` from ${message.baseName}` : ''}${detail ? ` ${detail}` : ''}.`
    case 'shortOfFuel': return `${message.taskForceName}: ${message.detail ?? 'not enough fuel to get there.'}`
    case 'signalsIntelligence': return message.detail ?? 'Signals intelligence has come in.'
    case 'shoreFire': return `${message.taskForceName ? `${message.taskForceName} at ` : ''}${message.baseName ?? 'A base'}: ${message.detail}`
    case 'specialAttackProposed': return message.detail ?? 'The staff proposes special attack.'
    case 'squadronReequipped': return `${home}: ${message.detail}`
    case 'staffOrder': return message.detail ?? 'The staff has given an order.'
    case 'stormDamage': return `Storm damage: ${message.detail ?? 'a ship has been damaged by the weather.'}`
    case 'storesLow': return `${message.baseName ?? 'A base'} is out of supplies: its garrison is going hungry.`
    case 'strikeAttacked': return message.flownFrom ? `${flier(message)}'s strike has attacked ${message.baseName ?? 'a base'}. ${message.detail}` : `${home}'s strike has attacked${message.contactId === undefined ? '' : ` contact ${message.contactId}`}. ${message.detail}`
    case 'strikeMissed': return `${home}'s strike found nothing where it was sent and is coming back.${message.detail ? ` ${message.detail}` : ''}`
    case 'strikeReturned': return `${home}'s strike has landed: ${message.detail}`
    case 'submarineAttack': return `${shipName(message)} ${message.detail}`
    case 'submarineAttacked': return `${message.taskForceName} attacked by a submarine: ${message.detail}`
    case 'submarineLost': return `${shipName(message)} is overdue and must be presumed lost${detail ? ` (${detail})` : ''}.`
    case 'submarineOnStation': return `${shipName(message)} is on station.`
    case 'taskForceArrived': return `${message.taskForceName} has reached the end of its route.`
    case 'typhoon': return message.detail ?? 'A typhoon is near.'
    case 'waterCut': return `${message.baseName ?? 'A base'}: its water has been cut: ${message.detail}`
  }
}

/** The groups the log can be narrowed to. */
export const MESSAGE_GROUPS = ['air', 'bases', 'contacts', 'damage', 'engagement', 'movement', 'ships', 'submarines'] as const
export type MessageGroup = (typeof MESSAGE_GROUPS)[number]

export const GROUP_LABELS: Record<MessageGroup, string> = { air: 'Air', bases: 'Bases and landings', contacts: 'Contacts', damage: 'Damage', engagement: 'Engagement', movement: 'Movement', ships: 'Ships', submarines: 'Submarines' }

/** One per line, in name order. */
export const GROUP_OF: Record<MessageView['kind'], MessageGroup> = {
  admiral: 'ships',
  airAttack: 'air',
  airRaidDetected: 'air',
  airUnitArrived: 'air',
  aircraftSighted: 'air',
  airfieldBuilt: 'bases',
  airmenPickedUp: 'air',
  baseBombed: 'air',
  baseCaptured: 'bases',
  baseGrown: 'bases',
  baseLost: 'bases',
  battleBegins: 'engagement',
  battleEnds: 'engagement',
  bombardment: 'bases',
  bridgesBlown: 'bases',
  canalOpen: 'bases',
  canalShut: 'bases',
  columnArrived: 'bases',
  contactIdentified: 'contacts',
  contactLost: 'contacts',
  contactSighted: 'contacts',
  convoyArrived: 'movement',
  damageReport: 'damage',
  decisionNeeded: 'damage',
  enemyShipSunk: 'damage',
  fightAshore: 'bases',
  flightLost: 'air',
  flightOperations: 'air',
  flotillaAttacked: 'damage',
  garrisonFellBack: 'bases',
  garrisonSurrendered: 'bases',
  landingBegun: 'bases',
  landingFought: 'bases',
  landingOver: 'bases',
  leavingAdvised: 'bases',
  look: 'contacts',
  lookedAt: 'contacts',
  menTakenOff: 'bases',
  noDeckLeft: 'air',
  outOfFuel: 'movement',
  reinforcementArrived: 'ships',
  rendezvous: 'movement',
  rotationDue: 'ships',
  shipArrived: 'ships',
  shipCrippled: 'damage',
  shipDisabled: 'damage',
  shipFit: 'ships',
  shipHit: 'damage',
  shipPatched: 'ships',
  shipRebuilt: 'ships',
  shipRecalled: 'ships',
  shipRefitted: 'ships',
  shipRunningDry: 'movement',
  shipSunk: 'damage',
  shipWithdrawn: 'ships',
  shortOfFuel: 'movement',
  signalsIntelligence: 'contacts',
  shoreFire: 'engagement',
  specialAttackProposed: 'air',
  squadronReequipped: 'air',
  staffOrder: 'movement',
  storesLow: 'bases',
  stormDamage: 'damage',
  strikeAttacked: 'air',
  strikeMissed: 'air',
  strikeReturned: 'air',
  submarineAttack: 'submarines',
  submarineAttacked: 'submarines',
  submarineLost: 'submarines',
  submarineOnStation: 'submarines',
  taskForceArrived: 'movement',
  typhoon: 'movement',
  waterCut: 'bases',
}

/** The group a kind of alert is set under. */
export const alertGroupOf = (kind: AlertKind): MessageGroup => GROUP_OF[kind in SPLIT_KINDS ? SPLIT_KINDS[kind as SplitKind] : (kind as MessageView['kind'])]

/** What a card about a message is headed. */
export function headingOf(message: MessageView): string {
  const kind = alertKindOf(message)
  if (kind === 'largeForceSighted' && message.found) return message.found === 'again' ? 'Large enemy force found again' : 'Large enemy force made out'
  if (kind === 'battleEnds') return 'Action over'
  return KIND_LABELS[kind]
}

/** What each kind is called in "Alert settings". One per line, in name order. */
export const KIND_LABELS: Record<AlertKind, string> = {
  admiral: 'News of an admiral',
  airAttack: 'Ships attacked from the air',
  airRaidDetected: 'Air raid detected',
  airRaidOverhead: 'Air raid overhead',
  airUnitArrived: 'Air unit arrived',
  aircraftSighted: 'Enemy aircraft sighted',
  airfieldBuilt: 'Airfield built',
  airmenPickedUp: 'Airmen picked up',
  baseBombed: 'Base bombed',
  baseCaptured: 'Base captured',
  baseGrown: 'Base grown',
  baseLost: 'Base lost',
  battleBegins: 'Battle begins',
  battleEnds: 'Battle ends',
  bombardment: 'Bombardment',
  bridgesBlown: 'Bridges blown',
  canalOpen: 'Canal open',
  canalShut: 'Canal shut',
  capitalShipHit: 'Carrier or battleship hit',
  columnArrived: 'Army arrived by road',
  contactIdentified: 'Contact identified',
  contactLost: 'Contact lost',
  contactRegained: 'Enemy force found again',
  contactSighted: 'Small enemy force sighted',
  convoyArrived: 'Convoy arrived',
  damageReport: 'Ship badly damaged',
  decisionNeeded: "Captain's decision needed",
  enemyLanding: 'Enemy landing',
  enemyShipSunk: 'Enemy ship sunk',
  fightAshore: 'The day ashore',
  firstSpecialAttack: 'First suicide attack on your ships',
  flightLost: 'Aircraft lost',
  flightOperations: 'Into the wind for flight operations',
  flotillaAttacked: 'Small craft in action',
  garrisonFellBack: 'Garrison fell back',
  garrisonSurrendered: 'Garrison surrendered',
  landingBegun: 'Landing begun',
  landingFought: 'Fight ashore',
  landingOver: 'Landing over',
  largeForceSighted: 'Large enemy force sighted',
  largeShipCrippled: 'Cruiser or larger crippled',
  largeShipSunk: 'Cruiser or larger sunk',
  leavingAdvised: 'Fleet advised to leave',
  look: 'Look into a harbour',
  lookedAt: 'Enemy look at a base',
  menTakenOff: 'Men taken off',
  noDeckLeft: 'No deck left',
  outOfFuel: 'Task force out of fuel',
  reinforcementArrived: 'Troops arrived',
  rendezvous: 'Rendezvous for oil',
  rotationDue: 'Fleet commander due to be relieved',
  shipArrived: 'Reinforcement arrived',
  shipCrippled: 'Ship crippled',
  shipDisabled: 'Ship disabled',
  shipFit: 'Repair finished',
  shipHit: 'Ship hit',
  shipPatched: 'Patched for passage',
  shipRebuilt: 'Rebuild finished',
  shipRecalled: 'Ship recalled',
  shipRefitted: 'Refit finished',
  shipRunningDry: 'Ship running dry',
  shipSunk: 'Ship sunk',
  shipWithdrawn: 'Ship withdrawn',
  shortOfFuel: 'Task force short of fuel',
  signalsIntelligence: 'Signals intelligence',
  shoreFire: 'Coast guns firing',
  specialAttackProposed: 'Special attack proposed',
  squadronReequipped: 'Squadron re-equipped',
  staffOrder: 'Order from the staff',
  storesLow: 'Stores low',
  stormDamage: 'Storm damage',
  strikeAttacked: 'Strike attacks its target',
  strikeMissed: 'Strike finds nothing',
  strikeReturned: 'Strike returned',
  submarineAttack: 'Submarine attacks',
  submarineAttacked: 'Ship attacked by a submarine',
  submarineLost: 'Submarine lost',
  submarineOnStation: 'Submarine on station',
  taskForceArrived: 'Task force arrived',
  typhoon: 'Typhoon',
  waterCut: 'Water cut',
}

/** How much a message matters: the log marks each by it. */
export type MessageWeight = 'notable' | 'routine' | 'urgent'

/** One per line, in name order. */
export const WEIGHT_OF: Record<MessageView['kind'], MessageWeight> = {
  admiral: 'notable',
  airAttack: 'urgent',
  airRaidDetected: 'notable',
  airUnitArrived: 'routine',
  aircraftSighted: 'notable',
  airfieldBuilt: 'routine',
  airmenPickedUp: 'routine',
  baseBombed: 'notable',
  baseCaptured: 'notable',
  baseGrown: 'notable',
  baseLost: 'urgent',
  battleBegins: 'urgent',
  battleEnds: 'notable',
  bombardment: 'notable',
  bridgesBlown: 'routine',
  canalOpen: 'notable',
  canalShut: 'urgent',
  columnArrived: 'notable',
  contactIdentified: 'notable',
  contactLost: 'routine',
  contactSighted: 'notable',
  convoyArrived: 'routine',
  damageReport: 'urgent',
  decisionNeeded: 'urgent',
  enemyShipSunk: 'notable',
  fightAshore: 'routine',
  flightLost: 'notable',
  flightOperations: 'routine',
  flotillaAttacked: 'urgent',
  garrisonFellBack: 'notable',
  garrisonSurrendered: 'urgent',
  landingBegun: 'notable',
  landingFought: 'notable',
  landingOver: 'notable',
  leavingAdvised: 'urgent',
  look: 'notable',
  lookedAt: 'notable',
  menTakenOff: 'notable',
  noDeckLeft: 'urgent',
  outOfFuel: 'urgent',
  reinforcementArrived: 'routine',
  rendezvous: 'routine',
  rotationDue: 'notable',
  shipArrived: 'routine',
  shipCrippled: 'urgent',
  shipDisabled: 'urgent',
  shipFit: 'routine',
  shipHit: 'urgent',
  shipPatched: 'notable',
  shipRebuilt: 'routine',
  shipRecalled: 'notable',
  shipRefitted: 'routine',
  shipRunningDry: 'urgent',
  shipSunk: 'urgent',
  shipWithdrawn: 'routine',
  shortOfFuel: 'notable',
  signalsIntelligence: 'notable',
  shoreFire: 'urgent',
  specialAttackProposed: 'notable',
  squadronReequipped: 'routine',
  staffOrder: 'routine',
  storesLow: 'notable',
  stormDamage: 'urgent',
  strikeAttacked: 'notable',
  strikeMissed: 'notable',
  strikeReturned: 'routine',
  submarineAttack: 'notable',
  submarineAttacked: 'urgent',
  submarineLost: 'urgent',
  submarineOnStation: 'routine',
  taskForceArrived: 'routine',
  typhoon: 'notable',
  waterCut: 'urgent',
}
