import { describe, expect, it } from 'vitest'
import { MESSAGE_KINDS } from '../sim/detect/messages.ts'
import { ALERT_ACTIONS, ALERT_FORCES, alertAction, defaultAlertSettings, readAlertSettings } from './alerts.ts'

describe('alert settings', () => {
  it('gives every kind of message a setting for the player\'s own forces and for the staff\'s', () => {
    const settings = defaultAlertSettings()
    for (const forces of ALERT_FORCES) for (const kind of MESSAGE_KINDS) expect(ALERT_ACTIONS).toContain(settings[forces][kind])
    expect(settings.own.contactSighted).toBe('pause')
  })

  it('as installed never stops the clock for a force left to the staff', () => {
    const settings = defaultAlertSettings()
    for (const kind of MESSAGE_KINDS) expect(['log', 'show']).toContain(settings.staff[kind])
    expect(settings.staff.shipSunk).toBe('show')
    expect(settings.staff.baseLost).toBe('show')
  })

  it('takes the staff\'s setting for an event about a force left to the staff', () => {
    const settings = defaultAlertSettings()
    settings.own.shipHit = 'pause'
    settings.staff.shipHit = 'log'
    expect(alertAction(settings, { kind: 'shipHit' })).toBe('pause')
    expect(alertAction(settings, { kind: 'shipHit', staff: true })).toBe('log')
  })

  it('reads what was kept, and makes up what is missing or not a setting', () => {
    const read = readAlertSettings({ own: { contactSighted: 'log', contactLost: 'explode', noSuchKind: 'pause' }, staff: { shipSunk: 'pause' } })
    expect(read.own.contactSighted).toBe('log')
    expect(read.own.contactLost).toBe(defaultAlertSettings().own.contactLost)
    expect(read.staff.shipSunk).toBe('pause')
    for (const forces of ALERT_FORCES) expect(Object.keys(read[forces]).toSorted()).toEqual([...MESSAGE_KINDS].toSorted())
    expect(readAlertSettings('nonsense')).toEqual(defaultAlertSettings())
  })
})
