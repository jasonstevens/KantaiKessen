import { describe, expect, it } from 'vitest'
import { MESSAGE_KINDS } from '../sim/detect/messages.ts'
import { ALERT_ACTIONS, defaultAlertSettings, readAlertSettings } from './alerts.ts'

describe('alert settings', () => {
  it('gives every kind of message a setting', () => {
    const settings = defaultAlertSettings()
    for (const kind of MESSAGE_KINDS) expect(ALERT_ACTIONS).toContain(settings[kind])
    expect(settings.contactSighted).toBe('pause')
  })

  it('reads what was kept, and makes up what is missing or not a setting', () => {
    const read = readAlertSettings({ contactSighted: 'log', contactLost: 'explode', noSuchKind: 'pause' })
    expect(read.contactSighted).toBe('log')
    expect(read.contactLost).toBe(defaultAlertSettings().contactLost)
    expect(Object.keys(read).toSorted()).toEqual([...MESSAGE_KINDS].toSorted())
    expect(readAlertSettings('nonsense')).toEqual(defaultAlertSettings())
  })
})
