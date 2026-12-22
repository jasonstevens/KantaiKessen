import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../sim/core/clock.ts'
import { AUTOSAVE_GAP_SECONDS, AUTOSAVE_REAL_MINUTES, AUTOSAVE_WAR_DAYS, autosaveDue } from './autosave.ts'
import { AUTOSAVES_KEPT, type SaveSummary, autosaveKey, fileTitle, freeName, nameAndDay, rolledOff, saveTitle, storageReason, warKey } from './saves.ts'

const TIME = timeFromGmt(1943, 3, 3, 14)

function autosave(war: string, savedAt: number): SaveSummary {
  return { name: autosaveKey(war, savedAt), side: 'allies', startTime: 0, warTime: TIME, savedAt, autosave: { war } }
}

describe('when an autosave is taken', () => {
  const since = { warTime: TIME, at: 1000 }
  const after = (days: number, minutes: number) => ({ warTime: TIME + days * 86400, at: 1000 + minutes * 60_000 })

  it('is every few days of the war, or every few minutes of real time', () => {
    expect(autosaveDue({ since, now: after(AUTOSAVE_WAR_DAYS, 1.5), changed: true })).toBe(true)
    expect(autosaveDue({ since, now: after(0, AUTOSAVE_REAL_MINUTES), changed: true })).toBe(true)
    expect(autosaveDue({ since, now: after(AUTOSAVE_WAR_DAYS - 0.1, AUTOSAVE_REAL_MINUTES - 0.1), changed: true })).toBe(false)
  })

  it('is not within a minute of the last, however fast the days go by', () => {
    const gap = AUTOSAVE_GAP_SECONDS / 60
    expect(gap).toBe(1)
    expect(autosaveDue({ since, now: after(50, gap - 0.01), changed: true })).toBe(false)
    expect(autosaveDue({ since, now: after(50, gap), changed: true })).toBe(true)
  })

  it('is never while nothing has changed', () => {
    expect(autosaveDue({ since, now: after(0, 600), changed: false })).toBe(false)
  })
})

describe('the autosaves kept', () => {
  it('are the newest of each war, and no named save is ever let go', () => {
    const mine = [5, 1, 4, 2, 3].map(at => autosave('mine', at))
    const others = [1, 2, 3].map(at => autosave('other', at))
    const named: SaveSummary = { ...autosave('mine', 0), name: 'Off Sydney' }
    delete named.autosave
    expect(AUTOSAVES_KEPT).toBe(3)
    expect(rolledOff([...mine, ...others, named], 'mine').sort()).toEqual([autosaveKey('mine', 1), autosaveKey('mine', 2)])
  })

  it('tell one war from another, and one side of it from the other', () => {
    const war = { scenario: '1941-12-08', seed: 7, startTime: 0 }
    expect(new Set([warKey(war, 'allies'), warKey(war, 'japan'), warKey({ ...war, seed: 8 }, 'allies')]).size).toBe(3)
  })

  it('have keys no name the player gives can be, since names are trimmed', () => {
    const key = autosaveKey('mine', 1)
    expect(key.trim()).not.toBe(key)
  })
})

describe('what saves are called', () => {
  it('says which are autosaves, and of what', () => {
    expect(saveTitle(autosave('mine', 1))).toBe('Autosave')
    expect(saveTitle({ name: ' x', autosave: { war: 'mine', of: 'Off Sydney' } })).toBe('Autosave of Off Sydney')
    expect(fileTitle(autosave('mine', 1))).toBe('Autosave, 3 March 1943')
    expect(fileTitle({ name: 'Off Sydney', warTime: TIME })).toBe('Off Sydney')
  })

  it('names the day once', () => {
    expect(nameAndDay('Off Sydney', TIME)).toBe('Off Sydney, 3 March 1943')
    expect(nameAndDay('Autosave, 3 March 1943', TIME)).toBe('Autosave, 3 March 1943')
  })

  it('finds a free name rather than replace a save', () => {
    expect(freeName('A', new Set(['B']))).toBe('A')
    expect(freeName('A', new Set(['A', 'A (2)']))).toBe('A (3)')
  })

  it('tells a full browser from one that refuses', () => {
    expect(storageReason(new DOMException('', 'QuotaExceededError'))).toContain('no room left')
    expect(storageReason(new DOMException('', 'InvalidStateError'))).toContain('would not store')
  })
})
