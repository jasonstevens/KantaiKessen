import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../../sim/core/clock.ts'
import type { MessageView } from '../../sim/view.ts'
import { describeMessage } from '../intel/describe.ts'
import { clockAbout, deckLine, whenLine } from './airWhen.ts'

const now = timeFromGmt(1942, 6, 8, 0, 5)
const at = (hour: number, minute: number, day = 8): number => timeFromGmt(1942, 6, day, hour, minute)

describe("a flight's times and its deck's, in words", () => {
  it('are said to the nearest five minutes, with the day where it is another', () => {
    expect(clockAbout(at(5, 42), now)).toBe('05:40')
    expect(clockAbout(at(5, 0, 9), now)).toBe('05:00 on 9 June')
  })

  it("give a line's last flight, and leave out what is past", () => {
    expect(whenLine([{ ready: at(0, 35), away: at(0, 45), back: at(5, 20) }], now)).toBe('ready about 00:35 · away by 00:45 · back about 05:20')
    expect(whenLine([{ back: at(5, 20) }, { back: at(5, 50) }], now)).toBe('back about 05:50')
    expect(whenLine([], now)).toBe('')
  })

  it('say when the deck is free, and when a holed one should work', () => {
    expect(deckLine({ clear: true, fightersUp: at(0, 45) }, now)).toBe('Flight deck clear. Fighters ordered up now would go about 00:45, once armed, spotted and warmed up.')
    expect(deckLine({ clear: true, fightersUp: at(0, 45), after: 'search' }, now)).toBe('Flight deck clear. Fighters ordered up now would go about 00:45, after the search being readied.')
    expect(deckLine({ clear: true, fightersUp: at(5, 10), waitsForLight: true }, now)).toBe('Flight deck clear. Fighters ordered up now would go at first light, about 05:10.')
    expect(deckLine({ clear: false, clearAt: at(0, 30), fightersUp: at(0, 40) }, now)).toBe('Flight deck in use until about 00:30. Fighters ordered up now would go about 00:40.')
    expect(deckLine({ clear: false, worksAt: at(14, 20) }, now)).toBe('Her flight deck should work again about 14:20.')
  })
})

describe('a raid coming in', () => {
  const raid: MessageView = { id: 1, time: now, side: 'allies', kind: 'airRaidDetected', aircraft: 30, by: 'radar', taskForceName: 'Task Force 8', raid: { nmi: 42, bearing: 250, overheadAt: at(0, 32), fighters: 0 } }

  it('is told by who found it, not as though it were going there, with its time and what is up to meet it', () => {
    expect(describeMessage(raid)).toBe('Air raid coming in: about 30 aircraft, 42 nmi off, bearing 250°, found by radar from Task Force 8. Overhead about 00:32. No fighters aloft to meet them.')
    expect(describeMessage({ ...raid, by: 'visual', raid: { nmi: 10, bearing: 5, fighters: 12 } })).toBe('Air raid coming in: about 30 aircraft, 10 nmi off, bearing 005°, seen from Task Force 8. 12 fighters aloft to meet them.')
  })
})
