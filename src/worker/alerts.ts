import { MESSAGE_KINDS, type MessageKind } from '../sim/detect/messages.ts'

/** What an event of a kind does when it happens. One per line, in name order. */
export const ALERT_ACTIONS = [
  'log',
  'pause',
  'show',
  'slow',
] as const

export type AlertAction = (typeof ALERT_ACTIONS)[number]

export type AlertSettings = Record<MessageKind, AlertAction>

/** As first installed: a sighting pauses, and the rest are shown. One per line, in name order. */
const AS_INSTALLED: Partial<Record<MessageKind, AlertAction>> = {
  airAttack: 'slow',
  airRaidDetected: 'pause',
  aircraftSighted: 'log',
  baseLost: 'slow',
  battleBegins: 'pause',
  contactSighted: 'pause',
  convoyArrived: 'log',
  decisionNeeded: 'pause',
  enemyShipSunk: 'slow',
  landingBegun: 'pause',
  reinforcementArrived: 'log',
  shipCrippled: 'slow',
  shipHit: 'slow',
  shipSunk: 'slow',
  strikeReturned: 'log',
  submarineAttacked: 'slow',
  submarineLost: 'slow',
  submarineOnStation: 'log',
}

export function defaultAlertSettings(): AlertSettings {
  return Object.fromEntries(MESSAGE_KINDS.map(kind => [kind, AS_INSTALLED[kind] ?? 'show'])) as AlertSettings
}

/** Settings as they were kept, with any kind added since given its setting as installed and anything else dropped. */
export function readAlertSettings(kept: unknown): AlertSettings {
  const settings = defaultAlertSettings()
  if (typeof kept !== 'object' || kept === null) return settings
  for (const kind of MESSAGE_KINDS) {
    const action = (kept as Record<string, unknown>)[kind]
    if ((ALERT_ACTIONS as readonly unknown[]).includes(action)) settings[kind] = action as AlertAction
  }
  return settings
}
