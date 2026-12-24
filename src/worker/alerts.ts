import { ALERT_KINDS, type AlertKind, type Message, MESSAGE_KINDS, type MessageKind, SPLIT_KINDS, type SplitKind } from '../sim/detect/messages.ts'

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
export type AlertSettings = Record<AlertForces, Record<AlertKind, AlertAction>>

/**
 * As installed (approved by the user, 24 December 2026): the clock stops for what an admiral would be woken for and for
 * what asks something, news is shown, and routine is logged. Nothing is installed as "Slow to 1×". The rest are shown.
 * One per line, in name order.
 */
const AS_INSTALLED: Partial<Record<AlertKind, AlertAction>> = {
  airRaidDetected: 'pause',
  airUnitArrived: 'log',
  airmenPickedUp: 'log',
  aircraftSighted: 'log',
  battleBegins: 'pause',
  capitalShipHit: 'pause',
  contactIdentified: 'log',
  contactLost: 'log',
  contactRegained: 'log',
  convoyArrived: 'log',
  decisionNeeded: 'pause',
  enemyLanding: 'pause',
  firstSpecialAttack: 'pause',
  fightAshore: 'log',
  flightOperations: 'log',
  largeForceSighted: 'pause',
  largeShipCrippled: 'pause',
  largeShipSunk: 'pause',
  leavingAdvised: 'pause',
  noDeckLeft: 'pause',
  outOfFuel: 'pause',
  reinforcementArrived: 'log',
  shipArrived: 'log',
  shipDisabled: 'pause',
  shipRunningDry: 'pause',
  specialAttackProposed: 'pause',
  squadronReequipped: 'log',
  strikeReturned: 'log',
  submarineOnStation: 'log',
  taskForceArrived: 'pause',
}

/**
 * As installed for forces and bases left to the staff: what stops the clock whoever runs the ship, a loss is shown, and the
 * rest are only logged. One per line, in name order.
 */
const STAFF_AS_INSTALLED: Partial<Record<AlertKind, AlertAction>> = {
  baseLost: 'show',
  capitalShipHit: 'pause',
  enemyShipSunk: 'show',
  firstSpecialAttack: 'pause',
  garrisonSurrendered: 'show',
  largeShipCrippled: 'pause',
  largeShipSunk: 'pause',
  shipSunk: 'show',
  submarineLost: 'show',
}

/**
 * What was installed before 24 December 2026, when settings were kept whole: a kept setting that is still this was never
 * touched by the player. The rest were shown, or logged for the staff's forces. One per line, in name order.
 */
const BEFORE: Record<AlertForces, Partial<Record<MessageKind, AlertAction>>> = {
  own: {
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
    flightOperations: 'log',
    garrisonSurrendered: 'slow',
    landingBegun: 'pause',
    leavingAdvised: 'pause',
    reinforcementArrived: 'log',
    shipCrippled: 'slow',
    shipDisabled: 'pause',
    shipHit: 'slow',
    shipRunningDry: 'pause',
    shipSunk: 'slow',
    shoreFire: 'pause',
    squadronReequipped: 'log',
    strikeReturned: 'log',
    submarineAttacked: 'slow',
    submarineLost: 'slow',
    submarineOnStation: 'log',
  },
  staff: {
    baseLost: 'show',
    enemyShipSunk: 'show',
    garrisonSurrendered: 'show',
    shipSunk: 'show',
    submarineLost: 'show',
  },
}

export function defaultAlertSettings(): AlertSettings {
  return {
    own: Object.fromEntries(ALERT_KINDS.map(kind => [kind, AS_INSTALLED[kind] ?? 'show'])) as Record<AlertKind, AlertAction>,
    staff: Object.fromEntries(ALERT_KINDS.map(kind => [kind, STAFF_AS_INSTALLED[kind] ?? 'log'])) as Record<AlertKind, AlertAction>,
  }
}

/** What a message is as the settings have it. */
export function alertKindOf(message: Pick<Message, 'alertKind' | 'kind'>): AlertKind {
  return message.alertKind ?? message.kind
}

/** Which of the two settings an event takes. */
export function alertAction(settings: AlertSettings, message: Pick<Message, 'alertKind' | 'kind' | 'staff'>): AlertAction {
  return settings[message.staff ? 'staff' : 'own'][alertKindOf(message)]
}

/** The settings as the browser keeps them: only what the player has changed, so what is installed can be bettered under the rest. */
export interface KeptAlertSettings {
  changed: Record<AlertForces, Partial<Record<AlertKind, AlertAction>>>
}

export function keptAlertSettings(settings: AlertSettings): KeptAlertSettings {
  const installed = defaultAlertSettings()
  const changed = (forces: AlertForces): Partial<Record<AlertKind, AlertAction>> => Object.fromEntries(ALERT_KINDS.filter(kind => settings[forces][kind] !== installed[forces][kind]).map(kind => [kind, settings[forces][kind]]))
  return { changed: { own: changed('own'), staff: changed('staff') } }
}

const isAction = (value: unknown): value is AlertAction => (ALERT_ACTIONS as readonly unknown[]).includes(value)
const record = (value: unknown): Record<string, unknown> | undefined => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : undefined)

/**
 * Settings as they were kept, over those installed. Settings from before 24 December 2026 were kept whole: what the player
 * had changed in them is taken, for the whole of a kind that has been divided since, and the rest is as now installed.
 */
export function readAlertSettings(kept: unknown): AlertSettings {
  const settings = defaultAlertSettings()
  const whole = record(kept)
  if (!whole) return settings
  const changed = record(whole['changed'])
  for (const forces of ALERT_FORCES) {
    const theirs = record((changed ?? whole)[forces])
    if (!theirs) continue
    if (changed) {
      for (const kind of ALERT_KINDS) if (isAction(theirs[kind])) settings[forces][kind] = theirs[kind]
      continue
    }
    const parts = Object.entries(SPLIT_KINDS) as [SplitKind, MessageKind][]
    for (const kind of MESSAGE_KINDS) {
      const action = theirs[kind]
      if (!isAction(action) || action === (BEFORE[forces][kind] ?? (forces === 'own' ? 'show' : 'log'))) continue
      for (const each of [kind, ...parts.filter(([, of]) => of === kind).map(([part]) => part)]) settings[forces][each] = action
    }
  }
  return settings
}
