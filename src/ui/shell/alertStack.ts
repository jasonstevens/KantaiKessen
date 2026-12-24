import type { MessageView } from '../../sim/view.ts'
import { type AlertAction, alertKindOf } from '../../worker/alerts.ts'
import { sameRaid } from '../../worker/raids.ts'

/** What the player is being told of: one event on one card, until it is dismissed or leaves (`doc/interface.md`, "The clock and alerts"). */
export interface Alert {
  /** What the card is about, by which later news of the same thing finds it. */
  key: string
  /** What it says, a line each: more than one only where several of a kind came on one minute. The last is the latest. */
  messages: [MessageView, ...MessageView[]]
  /** The card has stopped or slowed the clock: it stays until it is dismissed. */
  stopped: boolean
  /** It has the clock stopped or slowed now: it is in view whatever else has come, with the way to go on. */
  holding: boolean
}

/** Alerts as the worker tells of them. */
export type Told = readonly { message: MessageView; action: AlertAction }[]

/** Cards on screen at once, but for those holding the clock, which all are. */
export const SHOWN = 4
/** No more cards than this wait; the oldest go, news before any that stopped the clock, and never one that is holding it. */
export const KEPT = 30
/** A card of news leaves by itself after this long, in seconds, seen or under "N more": it stays in Messages (the user, 24 December 2026). */
export const NEWS_SECONDS = 20

/** Whether a message is a claim of an enemy ship sunk that was made with a strike or as an action ended: it is told on that card. */
const claimOf = (message: MessageView): boolean => message.kind === 'enemyShipSunk' && (message.engagementId !== undefined || message.report !== undefined)

/** The latest of what a card says: what its heading, its time and its buttons are about. The claims of an action are not the action. */
export const latestOf = (alert: Alert): MessageView => (alert.messages.findLast(message => !claimOf(message)) ?? alert.messages.at(-1)) as MessageView

/** What a message is about: a raid and what it did, what happened to a ship, the forces sighted in one minute; an action as it ends with the claims made of it, the strikes of a day on one enemy; else itself alone. */
export function cardKey(message: MessageView): string {
  switch (message.kind) {
    case 'airAttack':
    case 'airRaidDetected':
    case 'baseBombed':
      return message.flightId === undefined ? `message:${message.id}` : `raid:${message.flightId}`
    case 'battleBegins':
      return message.engagementId === undefined ? `message:${message.id}` : `begins:${message.engagementId}`
    case 'battleEnds':
    case 'enemyShipSunk':
    case 'strikeAttacked':
      return message.engagementId !== undefined ? `action:${message.engagementId}` : message.report !== undefined ? `strikes:${message.report}` : `message:${message.id}`
    case 'contactIdentified':
    case 'contactLost':
    case 'contactSighted':
      return `${alertKindOf(message)}:${Math.floor(message.time / 60)}`
    case 'damageReport':
    case 'shipCrippled':
    case 'shipHit':
    case 'shipSunk':
      return `ship:${message.shipId}`
    // What asks something keeps a card of its own, so news of the ship can't take its question's place.
    case 'decisionNeeded':
    case 'shipDisabled':
      return `question:${message.shipId}`
    case 'specialAttackProposed':
      return PROPOSAL
    default:
      return `message:${message.id}`
  }
}

/** Whether a card is about a raid one of whose groups this message is, or tells what one of them did. */
function ofRaid(alert: Alert, message: MessageView): boolean {
  if (!alert.key.startsWith('raid:')) return false
  return alert.messages.some(each => each.flightId === message.flightId) || sameRaid(alert.messages[0], message)
}

/** Whether a card says what other groups did that fell on the same ships within minutes of this one, though it no longer says how they were found. */
const FELL_TOGETHER_SECONDS = 600
const fellWith = (alert: Alert, message: MessageView): boolean => message.kind === 'airAttack' && message.report !== undefined && alert.messages.some(each => each.kind === 'airAttack' && each.report === message.report && message.time - each.time < FELL_TOGETHER_SECONDS)

/** Strikes on one enemy within this long are lines on one card; one later than that takes the card's words. */
const TOGETHER_SECONDS = 3600

/** What a card goes on saying as it is told something more. */
function keptOn(alert: Alert, message: MessageView): MessageView[] {
  // A raid's card has each of its groups once, by the latest told of it.
  if (alert.key.startsWith('raid:')) return alert.messages.filter(each => each.flightId !== message.flightId)
  if (alert.key.startsWith('action:') || alert.key.startsWith('begins:')) return alert.messages
  if (alert.key.startsWith('strikes:')) return alert.messages.filter(each => message.time - each.time < TOGETHER_SECONDS)
  return message.kind.startsWith('contact') ? alert.messages : []
}

/** The stack with what has just been told: later news of what a card is about takes its words and keeps its place. */
export function withTold(alerts: readonly Alert[], told: Told): Alert[] {
  let next = [...alerts]
  for (const { message, action } of told) {
    const stops = action === 'pause' || action === 'slow'
    const key = cardKey(message)
    // A ship that has sunk has no question left to answer.
    if (message.kind === 'shipSunk') next = next.filter(alert => alert.key !== `question:${message.shipId}`)
    const raid = key.startsWith('raid:')
    const own = next.findIndex(alert => (raid ? ofRaid(alert, message) : alert.key === key))
    const at = own >= 0 ? own : next.findIndex(alert => fellWith(alert, message))
    const old = next[at]
    if (!old) {
      next.push({ key, messages: [message], stopped: stops, holding: stops })
      continue
    }
    const [first, ...others] = [...keptOn(old, message), message]
    next[at] = { key: old.key, messages: [first, ...others], stopped: old.stopped || stops, holding: old.holding || stops }
  }
  while (next.length > KEPT) {
    const news = next.findIndex(alert => !alert.stopped)
    const at = news >= 0 ? news : next.findIndex(alert => !alert.holding)
    if (at < 0) break
    next.splice(at, 1)
  }
  return next
}

/** The card of the staff's proposal of special attack: it can't be dismissed, only answered. */
export const PROPOSAL = 'question:specialAttack'

/** The stack with the staff's proposal on it for as long as it waits for an answer, whatever the player has done with their alerts or whichever save they have opened, and gone from it once it doesn't. */
export function withProposal(alerts: readonly Alert[], waiting: boolean, messages: readonly MessageView[]): readonly Alert[] {
  const card = alerts.some(alert => alert.key === PROPOSAL)
  if (!waiting) return card ? alerts.filter(alert => alert.key !== PROPOSAL) : alerts
  const message = card ? undefined : messages.findLast(each => each.kind === 'specialAttackProposed')
  return message ? [...alerts, { key: PROPOSAL, messages: [message], stopped: true, holding: false }] : alerts
}

/** The proposal's words, a line each: what is proposed, then its reasons. */
export function proposalLines(text: string): { proposed: string; reasons: string[] } {
  const at = text.indexOf('. ')
  if (at < 0) return { proposed: text, reasons: [] }
  return { proposed: text.slice(0, at + 1), reasons: text.slice(at + 2).replace(/\.$/, '').split('; ').map(reason => `${reason.charAt(0).toUpperCase()}${reason.slice(1)}.`) }
}

/** The stack once the clock is going again at the speed chosen: nothing holds it, whichever way it was started. */
export function letGo(alerts: Alert[]): Alert[] {
  return alerts.some(alert => alert.holding) ? alerts.map(alert => (alert.holding ? { ...alert, holding: false } : alert)) : alerts
}

/**
 * The cards on screen, the lowest last: every card holding the clock, lowest of all; above them the rest in the order they
 * came, the latest of them, with those that stopped the clock or ask something before news, but always room for the latest news.
 */
export function shownOf(alerts: readonly Alert[], asks: (alert: Alert) => boolean): Alert[] {
  const holding = alerts.filter(alert => alert.holding)
  const rest = alerts.filter(alert => !alert.holding)
  // The staff's proposal is the last of them to give up its place.
  const staying = rest.filter(alert => alert.stopped || asks(alert)).toSorted((a, b) => Number(a.key === PROPOSAL) - Number(b.key === PROPOSAL))
  const news = rest.filter(alert => !staying.includes(alert))
  const room = Math.max(0, SHOWN - holding.length)
  const kept = Math.min(staying.length, room - (news.length > 0 && room > 1 ? 1 : 0))
  const shown = new Set([...staying.slice(staying.length - kept), ...news.slice(Math.max(0, news.length - (room - kept)))])
  return [...rest.filter(alert => shown.has(alert)), ...holding]
}

/** How long each card of news has been up, by its latest message, so new words on a card begin its time again. */
export type Ages = Map<number, number>

/** Adds to the cards' ages, and names those whose time is up. A card that stopped the clock, or asks something, has no time. */
export function aged(ages: Ages, alerts: readonly Alert[], asks: (alert: Alert) => boolean, seconds: number): { ages: Ages; gone: string[] } {
  const next: Ages = new Map()
  const gone: string[] = []
  for (const alert of alerts) {
    if (alert.stopped || asks(alert)) continue
    const id = latestOf(alert).id
    const age = (ages.get(id) ?? 0) + seconds
    next.set(id, age)
    if (age >= NEWS_SECONDS) gone.push(alert.key)
  }
  return { ages: next, gone }
}
