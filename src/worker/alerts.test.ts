import { describe, expect, it } from 'vitest'
import { ALERT_KINDS, type AlertKind, MESSAGE_KINDS, type Message, SPLIT_KINDS } from '../sim/detect/messages.ts'
import { ALERT_ACTIONS, ALERT_FORCES, type AlertAction, alertAction, defaultAlertSettings, keptAlertSettings, readAlertSettings } from './alerts.ts'

const INSTALLED = defaultAlertSettings()
const does = (message: Pick<Message, 'alertKind' | 'kind' | 'staff'>): AlertAction => alertAction(INSTALLED, message)

describe('alert settings', () => {
  it('gives every kind of alert a setting for the player\'s own forces and for the staff\'s, and splits only kinds there are', () => {
    for (const forces of ALERT_FORCES) for (const kind of ALERT_KINDS) expect(ALERT_ACTIONS).toContain(INSTALLED[forces][kind])
    for (const kind of Object.values(SPLIT_KINDS)) expect(MESSAGE_KINDS).toContain(kind)
  })

  it('as installed slows the clock for nothing', () => {
    for (const forces of ALERT_FORCES) expect(Object.values(INSTALLED[forces])).not.toContain('slow')
  })

  it('stops for a large enemy force, shows a small one, and logs one found again within a day', () => {
    expect(does({ kind: 'contactSighted', alertKind: 'largeForceSighted' })).toBe('pause')
    expect(does({ kind: 'contactIdentified', alertKind: 'largeForceSighted' })).toBe('pause')
    expect(does({ kind: 'contactSighted' })).toBe('show')
    for (const message of [{ kind: 'contactSighted', alertKind: 'contactRegained' }, { kind: 'contactIdentified' }, { kind: 'contactLost' }, { kind: 'aircraftSighted' }] as const) expect(does(message)).toBe('log')
  })

  it('stops for an enemy landing and for the arrival of a force the player commands, and shows a landing of their own', () => {
    expect(does({ kind: 'landingBegun', alertKind: 'enemyLanding' })).toBe('pause')
    expect(does({ kind: 'landingBegun' })).toBe('show')
    expect(does({ kind: 'taskForceArrived' })).toBe('pause')
    expect(does({ kind: 'taskForceArrived', staff: true })).toBe('log')
  })

  it('stops for a raid coming in on what the player runs, shows one overhead, and logs the staff\'s', () => {
    expect(does({ kind: 'airRaidDetected' })).toBe('pause')
    expect(does({ kind: 'airRaidDetected', alertKind: 'airRaidOverhead' })).toBe('show')
    expect(does({ kind: 'airRaidDetected', staff: true })).toBe('log')
    expect(does({ kind: 'airRaidDetected', alertKind: 'airRaidOverhead', staff: true })).toBe('log')
  })

  it('stops for a cruiser or larger lost or crippled and a carrier or battleship hit, whoever runs her, and for nothing smaller', () => {
    for (const staff of [true, false]) {
      expect(does({ kind: 'shipSunk', alertKind: 'largeShipSunk', staff })).toBe('pause')
      expect(does({ kind: 'shipCrippled', alertKind: 'largeShipCrippled', staff })).toBe('pause')
      expect(does({ kind: 'shipHit', alertKind: 'capitalShipHit', staff })).toBe('pause')
      expect(does({ kind: 'shipSunk', staff })).toBe('show')
    }
    expect(does({ kind: 'shipHit' })).toBe('show')
    expect(does({ kind: 'shipHit', staff: true })).toBe('log')
  })

  it('stops for what asks something, and for the staff\'s forces for nothing but those three and the first special attack', () => {
    for (const kind of ['battleBegins', 'decisionNeeded', 'leavingAdvised', 'outOfFuel', 'shipDisabled', 'shipRunningDry', 'specialAttackProposed'] as const) expect(does({ kind })).toBe('pause')
    expect(ALERT_KINDS.filter(kind => INSTALLED.staff[kind] === 'pause')).toEqual(['capitalShipHit', 'firstSpecialAttack', 'largeShipCrippled', 'largeShipSunk'])
    expect(does({ kind: 'airAttack', alertKind: 'firstSpecialAttack' })).toBe('pause')
    expect(does({ kind: 'airAttack' })).toBe('show')
  })

  it('takes the staff\'s setting for an event about a force left to the staff', () => {
    const settings = defaultAlertSettings()
    settings.own.shipHit = 'pause'
    settings.staff.shipHit = 'log'
    expect(alertAction(settings, { kind: 'shipHit' })).toBe('pause')
    expect(alertAction(settings, { kind: 'shipHit', staff: true })).toBe('log')
  })
})

describe('the settings the browser keeps', () => {
  it('are what the player changed, and come back as they were', () => {
    const settings = defaultAlertSettings()
    settings.own.typhoon = 'slow'
    settings.staff.largeShipSunk = 'log'
    expect(keptAlertSettings(settings)).toEqual({ changed: { own: { typhoon: 'slow' }, staff: { largeShipSunk: 'log' } } })
    expect(readAlertSettings(JSON.parse(JSON.stringify(keptAlertSettings(settings))))).toEqual(settings)
    expect(readAlertSettings(keptAlertSettings(INSTALLED))).toEqual(INSTALLED)
  })

  it('from before are taken where the player had changed them, for the whole of a kind since divided, and the rest is as now installed', () => {
    const read = readAlertSettings({ own: { contactSighted: 'log', enemyShipSunk: 'slow', landingBegun: 'pause', shipSunk: 'slow', typhoon: 'pause' }, staff: { shipHit: 'show', shipSunk: 'show' } })
    for (const kind of ['contactSighted', 'contactRegained', 'largeForceSighted'] as const) expect(read.own[kind]).toBe('log')
    expect(read.own.typhoon).toBe('pause')
    for (const kind of ['enemyLanding', 'enemyShipSunk', 'landingBegun', 'largeShipSunk', 'shipSunk'] satisfies AlertKind[]) expect(read.own[kind]).toBe(INSTALLED.own[kind])
    expect(read.staff.shipHit).toBe('show')
    expect(read.staff.capitalShipHit).toBe('show')
    expect(read.staff.largeShipSunk).toBe('pause')
  })

  it('are made up where they are missing or not a setting', () => {
    const read = readAlertSettings({ changed: { own: { contactLost: 'explode', noSuchKind: 'pause' } } })
    expect(read).toEqual(INSTALLED)
    for (const forces of ALERT_FORCES) expect(Object.keys(read[forces]).toSorted()).toEqual([...ALERT_KINDS].toSorted())
    expect(readAlertSettings('nonsense')).toEqual(INSTALLED)
  })
})
