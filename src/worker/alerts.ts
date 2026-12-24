import { MESSAGE_KINDS, type MessageKind } from '../sim/detect/messages.ts'

/** What an event of a kind does when it happens. One per line, in name order. */
export const ALERT_ACTIONS = [
  'log',
  'pause',
  'show',
  'slow',
] as const

export type AlertAction = (typeof ALERT_ACTIONS)[number]

/** Whose forces an event is about: the player's own, or those left to the staff. */
export const ALERT_FORCES = ['own', 'staff'] as const

export type AlertForces = (typeof ALERT_FORCES)[number]

/** What each kind of event does, set once for the player's own forces and once for those left to the staff. */
export type AlertSettings = Record<AlertForces, Record<MessageKind, AlertAction>>

/** As first installed: a sighting pauses, and the rest are shown. One per line, in name order. */
const AS_INSTALLED: Partial<Record<MessageKind, AlertAction>> = {
  airAttack: 'slow',
  airRaidDetected: 'pause',
  airUnitArrived: 'log',
  airmenPickedUp: 'log',
  aircraftSighted: 'log',
  baseLost: 'slow',
  battleBegins: 'pause',
  contactSighted: 'pause',
  convoyArrived: 'log',
  decisionNeeded: 'pause',
  enemyShipSunk: 'slow',
  fightAshore: 'log',
  flightOperations: 'log',
  garrisonSurrendered: 'slow',
  landingBegun: 'pause',
  leavingAdvised: 'pause',
  reinforcementArrived: 'log',
  shipCrippled: 'slow',
  shipDisabled: 'pause',
  shipHit: 'slow',
  shipPatched: 'show',
  shipRebuilt: 'show',
  shipRecalled: 'show',
  shipRefitted: 'show',
  shipRunningDry: 'pause',
  shipSunk: 'slow',
  shoreFire: 'pause',
  squadronReequipped: 'log',
  strikeReturned: 'log',
  submarineAttacked: 'slow',
  submarineLost: 'slow',
  submarineOnStation: 'log',
}

/** As first installed for forces left to the staff: a loss is shown, and the rest only logged. One per line, in name order. */
const STAFF_AS_INSTALLED: Partial<Record<MessageKind, AlertAction>> = {
  baseLost: 'show',
  enemyShipSunk: 'show',
  garrisonSurrendered: 'show',
  shipSunk: 'show',
  submarineLost: 'show',
}

export function defaultAlertSettings(): AlertSettings {
  return {
    own: Object.fromEntries(MESSAGE_KINDS.map(kind => [kind, AS_INSTALLED[kind] ?? 'show'])) as Record<MessageKind, AlertAction>,
    staff: Object.fromEntries(MESSAGE_KINDS.map(kind => [kind, STAFF_AS_INSTALLED[kind] ?? 'log'])) as Record<MessageKind, AlertAction>,
  }
}

/** Which of the two settings an event takes. */
export function alertAction(settings: AlertSettings, message: { kind: MessageKind; staff?: boolean }): AlertAction {
  return settings[message.staff ? 'staff' : 'own'][message.kind]
}

/** Settings as they were kept, with any kind added since given its setting as installed and anything else dropped. */
export function readAlertSettings(kept: unknown): AlertSettings {
  const settings = defaultAlertSettings()
  if (typeof kept !== 'object' || kept === null) return settings
  for (const forces of ALERT_FORCES) {
    const theirs = (kept as Record<string, unknown>)[forces]
    if (typeof theirs !== 'object' || theirs === null) continue
    for (const kind of MESSAGE_KINDS) {
      const action = (theirs as Record<string, unknown>)[kind]
      if ((ALERT_ACTIONS as readonly unknown[]).includes(action)) settings[forces][kind] = action as AlertAction
    }
  }
  return settings
}
