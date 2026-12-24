import { type StrikePace, strikeAim, tooOldToStrike, trackOf } from '../../sim/air/aim.ts'
import type { Home } from '../../sim/air/types.ts'
import type { BaseTarget } from '../../sim/land/targets.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import { deckSeconds, type DeckRates } from '../../sim/air/flights.ts'
import type { AirOrderView, BaseView, ContactView, SquadronView } from '../../sim/view.ts'
import { type Position, bearingDegrees, distanceNmi } from '../../sim/world/geometry.ts'
import { formatDuration, formatNmi } from '../format.ts'
import { describeContact } from '../intel/describe.ts'
import { shortAircraft } from './airLabels.ts'

/**
 * What a strike can be sent at, and whether "Send" as it stands reaches it: the Strike tab's target and its plot
 * (`doc/interface.md`, "Choosing a strike's target"). Pure, so it is tested without a page.
 */

/** What of a base a strike attacks. */
export type BasePart = BaseTarget

export const PART_LABELS: Record<BasePart, string> = { airfield: 'Airfield', guns: 'Guns', locks: 'Canal locks', patrol: 'Patrol over the field', ships: 'Harbour', stores: 'Stores', troops: 'Troops' }

/** How far off a target is listed at all: past this it is no strike's business. */
export const LISTED_NMI = 1000
/** A base with no airfield is listed only this near: there are too many of them to list further. */
const PLAIN_NMI = 400
/** The distance strikes from more than one ship are compared over, to tell which arrives last. */
const USUAL_NMI = 200

export interface StrikeTarget {
  /** "contact:5" or "base:midway". */
  key: string
  kind: 'contact' | 'base'
  contactId?: number
  baseId?: string
  /** "Contact 5" or the base's name. */
  name: string
  /** A contact's ships as they are known; nothing for a base. */
  what?: string
  /** Where it was last reported, or where the base is. */
  reported: Position
  /** Where the strike is sent: a contact run on to when the strike should arrive, a base where it is. */
  aim: Position
  nmi: number
  bearing: number
  /** A contact whose course and speed were made out, so its aim is not where it was seen. */
  moves: boolean
  /** The track it has made good over its reports, from the first of them: what its aim is run on along. */
  track?: { from: Position; heading: number; speedKnots: number }
  /** Still in contact now. Bases are always held. */
  held: boolean
  /** Seconds since it was last seen; 0 for a base or a contact held. */
  ageSeconds: number
  /** Too old a report for a strike (`sim/air/aim.ts`). */
  tooOld: boolean
  /** What of a base can be attacked, in the order they are offered. */
  parts: BasePart[]
}

/** A strike's reach as "Send" stands: the shortest radius among the bombers sent, or the fighters' if only fighters are, or with nothing sent the longest radius of any bomber ready. */
export interface Reach {
  nmi: number
  /** The aircraft that set it, in the plural: "B5N2s". */
  by: string
  kind: 'bombers' | 'fighters' | 'ready'
}

export type Verdict =
  | { ok: true }
  | { ok: false; tag: string; why: string }

export const homeKeyOf = (home: Home): string => ('shipId' in home ? `ship:${home.shipId}` : `base:${home.baseId}`)

/** "B5N2", "SBD-3": an aircraft's designation, the first word of its short name. */
export const typeCode = (squadron: SquadronView): string => shortAircraft(squadron.aircraftName).split(' ')[0] ?? squadron.aircraftName

/** "B5N2s": an aircraft's designation, in the plural. */
export const typePlural = (squadron: SquadronView): string => `${typeCode(squadron)}s`

/**
 * How a strike as "Send" stands goes out, which its aim is reckoned at, as its order will be: at its slowest aircraft's
 * cruise, once its deck has got it away. With nothing sent, as if all that can go did. From more than one ship, the
 * slowest to arrive over the usual distance.
 */
export function sendPace(able: readonly SquadronView[], send: ReadonlyMap<number, number>, orders: readonly AirOrderView[]): StrikePace | undefined {
  const counts = send.size > 0 ? send : fillSend(able, undefined)
  const homes = new Map<string, { deck: DeckRates; parts: { role: SquadronView['role']; count: number; cruiseKnots: number }[] }>()
  for (const squadron of able) {
    const count = counts.get(squadron.id) ?? 0
    const key = homeKeyOf(squadron.home)
    const deck = orders.find(order => homeKeyOf(order.home) === key)?.deck
    if (count <= 0 || !deck) continue
    const home = homes.get(key) ?? { deck, parts: [] }
    home.parts.push({ role: squadron.role, count, cruiseKnots: squadron.cruiseKnots })
    homes.set(key, home)
  }
  const usual = (pace: StrikePace): number => pace.deckSeconds + (USUAL_NMI / pace.knots) * 3600
  return [...homes.values()].map(({ deck, parts }): StrikePace => ({ knots: Math.min(...parts.map(part => part.cruiseKnots)), deckSeconds: deckSeconds(deck, parts, 'strike') })).sort((a, b) => usual(b) - usual(a))[0]
}

/** The contacts and enemy bases a strike could be sent at, nearest first, contacts before bases. */
export function strikeTargets(contacts: readonly ContactView[], bases: readonly BaseView[], side: Side, at: Position, time: number, pace: StrikePace | undefined): StrikeTarget[] {
  const fromContacts = contacts.filter(contact => contact.held || contact.lastSeen !== undefined).map((contact): StrikeTarget => {
    const aim = pace ? strikeAim(contact, time, at, pace.knots, pace.deckSeconds) : contact.position
    return {
      key: `contact:${contact.id}`,
      kind: 'contact',
      contactId: contact.id,
      name: `Contact ${contact.id}`,
      what: describeContact(contact),
      reported: contact.position,
      aim,
      nmi: distanceNmi(at, aim),
      bearing: bearingDegrees(at, aim),
      moves: pace !== undefined && trackOf(contact) !== undefined,
      ...(contact.madeGood && contact.fix && { track: { from: contact.fix.position, speedKnots: contact.madeGood.speedKnots, heading: contact.madeGood.heading } }),
      held: contact.held,
      ageSeconds: contact.held ? 0 : Math.max(0, time - contact.lastSeen),
      tooOld: tooOldToStrike(contact, time),
      parts: [],
    }
  })
  const fromBases = bases.filter(base => base.side !== side || base.ashore).map((base): StrikeTarget => ({
    key: `base:${base.id}`,
    kind: 'base',
    baseId: base.id,
    name: base.name,
    reported: base.position,
    aim: base.position,
    nmi: distanceNmi(at, base.position),
    bearing: bearingDegrees(at, base.position),
    moves: false,
    held: true,
    ageSeconds: 0,
    tooOld: false,
    // On a base of the side's own, only the enemy's men ashore.
    parts: base.side === side ? ['troops'] : [...(base.airfield ? ['airfield' as const] : []), 'ships', ...(base.canal ? ['locks' as const] : []), 'guns', 'stores', 'troops'],
  }))
  const near = (each: StrikeTarget): boolean => each.nmi <= LISTED_NMI && (each.kind === 'contact' || each.parts.includes('airfield') || each.nmi <= PLAIN_NMI)
  const byNmi = (a: StrikeTarget, b: StrikeTarget): number => a.nmi - b.nmi
  return [...fromContacts.filter(near).sort(byNmi), ...fromBases.filter(near).sort(byNmi)]
}

/** The squadrons a strike can be ordered from: ready, flying, and carrying a weapon or fighters to escort it. */
export function strikeSquadrons(squadrons: readonly SquadronView[]): SquadronView[] {
  return squadrons.filter(squadron => squadron.ready > 0 && !squadron.cannot && (squadron.strikes || squadron.specialNmi !== undefined || squadron.role === 'fighter') && squadron.role !== 'floatplane')
}

/** Those of some squadrons' aircraft that are to be flown into ships, as squadrons of their own: not escorts, whatever they are, and sent one way. Their ids are the squadrons', negative, for the counts sent of them. */
export function oneWay(able: readonly SquadronView[], special: ReadonlyMap<number, number>): SquadronView[] {
  return able.flatMap(squadron => (squadron.specialNmi !== undefined && (special.get(squadron.id) ?? 0) > 0 ? [{ ...squadron, id: -squadron.id, radiusNmi: squadron.specialNmi, role: squadron.role === 'fighter' ? 'diveBomber' as const : squadron.role }] : []))
}

/** The line under the squadrons where some are to be flown into ships. */
export function specialLine(able: readonly SquadronView[], send: ReadonlyMap<number, number>, special: ReadonlyMap<number, number>): { tone: '' | 'good' | 'warn'; text: string } {
  const count = (of: (squadron: SquadronView) => number): number => able.reduce((sum, squadron) => sum + of(squadron), 0)
  const going = count(squadron => special.get(squadron.id) ?? 0)
  const fighters = count(squadron => (squadron.role === 'fighter' ? send.get(squadron.id) ?? 0 : 0))
  const bombers = count(squadron => (squadron.role === 'fighter' ? 0 : send.get(squadron.id) ?? 0))
  const what = `${going} ${going === 1 ? 'kamikaze' : 'kamikazes'}${bombers > 0 ? `, ${bombers} ${bombers === 1 ? 'bomber' : 'bombers'}` : ''}`
  return fighters > 0 ? { tone: 'good', text: `${what} and ${fighters} ${fighters === 1 ? 'fighter' : 'fighters'} as escort.` } : { tone: 'warn', text: `No escort: ${what}, no fighters.` }
}

/** How far a strike reaches with "Send" as it stands; undefined with nothing able to strike. */
export function strikeReach(able: readonly SquadronView[], send: ReadonlyMap<number, number>): Reach | undefined {
  const going = able.filter(squadron => (send.get(squadron.id) ?? 0) > 0)
  const shortest = (list: readonly SquadronView[]): SquadronView | undefined => list.reduce<SquadronView | undefined>((least, each) => (!least || each.radiusNmi < least.radiusNmi ? each : least), undefined)
  const bombers = shortest(going.filter(squadron => squadron.role !== 'fighter'))
  if (bombers) return { nmi: bombers.radiusNmi, by: typePlural(bombers), kind: 'bombers' }
  const fighters = shortest(going)
  if (fighters) return { nmi: fighters.radiusNmi, by: typePlural(fighters), kind: 'fighters' }
  const longest = able.filter(squadron => squadron.role !== 'fighter').reduce<SquadronView | undefined>((most, each) => (!most || each.radiusNmi > most.radiusNmi ? each : most), undefined)
  return longest ? { nmi: longest.radiusNmi, by: typePlural(longest), kind: 'ready' } : undefined
}

/** "the D3A1s and B5N2s": the types among the squadrons, each once, longest radius first. */
function typesOf(squadrons: readonly SquadronView[]): string {
  const names = [...new Set([...squadrons].sort((a, b) => b.radiusNmi - a.radiusNmi).map(typePlural))]
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`
}

/** Whether a target can be chosen with "Send" as it stands, and if not, why. */
export function judgeTarget(target: StrikeTarget, able: readonly SquadronView[], reach: Reach | undefined): Verdict {
  const nmi = formatNmi(target.nmi)
  const atArrival = target.moves ? ' at arrival' : ''
  if (target.tooOld) {
    const age = formatDuration(target.ageSeconds)
    return { ok: false, tag: `${Math.round(target.ageSeconds / 3600)} h old`, why: `Last seen ${age} ago: too old a report to send a strike on.` }
  }
  const reaching = able.filter(squadron => squadron.radiusNmi >= target.nmi)
  if (!reach || reaching.length === 0) return { ok: false, tag: 'out of reach', why: `Beyond every squadron's radius: ${nmi}${atArrival}.` }
  if (target.nmi <= reach.nmi) return { ok: true }
  const who = reaching.every(squadron => squadron.role === 'fighter') ? `Only the ${typesOf(reaching)} reach it.` : `The ${typesOf(reaching)} reach it.`
  return { ok: false, tag: 'out of reach', why: `Beyond the ${reach.by}' ${formatNmi(reach.nmi)}${atArrival}: ${nmi}. ${who}` }
}

/** How many miles a squadron falls short of the target, rounded; 0 or less when it reaches, with that much to spare. */
export function shortfall(squadron: SquadronView, target: StrikeTarget): number {
  return Math.round(target.nmi - squadron.radiusNmi)
}

/** "Fill with all ready": every bomber that reaches the target, and half the fighters that do. */
export function fillSend(able: readonly SquadronView[], target: StrikeTarget | undefined): Map<number, number> {
  const send = new Map<number, number>()
  for (const squadron of able) {
    if (!squadron.strikes && squadron.role !== 'fighter') continue
    if (target && shortfall(squadron, target) > 0) continue
    const count = squadron.role === 'fighter' ? Math.floor(squadron.ready / 2) : squadron.ready
    if (count > 0) send.set(squadron.id, count)
  }
  return send
}

/** The line under the squadrons: what goes, and whether it has fighters with it. */
export function escortLine(able: readonly SquadronView[], send: ReadonlyMap<number, number>, target: StrikeTarget | undefined): { tone: '' | 'good' | 'warn'; text: string } {
  const going = able.filter(squadron => (send.get(squadron.id) ?? 0) > 0)
  const count = (list: readonly SquadronView[]): number => list.reduce((sum, squadron) => sum + (send.get(squadron.id) ?? 0), 0)
  const fighters = count(going.filter(squadron => squadron.role === 'fighter'))
  const bombers = count(going) - fighters
  const ships = new Set(going.map(squadron => homeKeyOf(squadron.home))).size
  const from = `from ${ships} ${ships === 1 ? 'ship' : 'ships'}`
  if (fighters + bombers === 0) return { tone: '', text: 'Nothing is in "Send" yet.' }
  if (bombers === 0) return { tone: 'good', text: `A fighter sweep: ${fighters} fighters ${from}, no bombers.` }
  if (fighters > 0) return { tone: 'good', text: `${bombers} bombers and ${fighters} fighters as escort, ${from}.` }
  const ready = able.filter(squadron => squadron.role === 'fighter')
  const short = target ? ready.filter(squadron => shortfall(squadron, target) > 0) : []
  if (target && ready.length > 0 && short.length === ready.length) {
    const least = Math.min(...short.map(squadron => shortfall(squadron, target)))
    return { tone: 'warn', text: `No escort: the ${typesOf(short)} fall ${formatNmi(least)} short.` }
  }
  return { tone: 'warn', text: `No escort: ${bombers} bombers ${from}, no fighters.` }
}

/** "in contact now", "last seen 40 minutes ago". */
export function seenText(target: StrikeTarget): string {
  return target.held ? 'in contact now' : `last seen ${formatDuration(target.ageSeconds)} ago`
}
