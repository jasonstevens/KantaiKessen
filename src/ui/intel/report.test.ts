import { describe, expect, it } from 'vitest'
import type { AttackedView, DiaryView, OwnHurtView, ReportView } from '../../sim/diaryView.ts'
import { attackedRows, describeEntry, enemyInWords, entryWeight, ownInWords, wholeDiary } from './report.ts'

const at = (hour: number, minute = 0, day = 14): number => Date.UTC(1942, 10, day, hour, minute) / 1000
const enemy = (given: Partial<AttackedView> = {}): AttackedView => ({ type: 'destroyer', bombs: 0, shells: 0, torpedoes: 0, seen: at(13), looked: 'underWay', ...given })
const own = (name: string, given: Partial<OwnHurtView> = {}): OwnHurtView => ({ id: name.toLowerCase(), name, navy: 'japan', type: 'destroyer', how: 'hit', bombs: 0, shells: 0, torpedoes: 0, ...given })
const report = (given: Partial<ReportView> = {}): ReportView => ({ night: true, forces: ['Bombardment unit'], began: at(12, 21), ended: at(13, 24), enemy: [], attacked: [], own: [], strikes: [], raids: [], ...given })
const entry = (given: Partial<DiaryView>): DiaryView => ({ id: 1, time: at(13, 25), kind: 'action', near: 'off Guadalcanal', position: { lat: -9, lon: 160 }, ...given })
const madeOut = (types: Partial<Record<AttackedView['type'], number>>, given = {}): ReportView['enemy'][number] => ({ contactId: 7, estimate: { count: 6, types }, lastSeen: at(13, 10), held: false, ...given })

describe('the report of an action', () => {
  it('has a row for each ship hit, the heaviest first, and one for those of a type that were missed', () => {
    const rows = attackedRows([
      enemy({ shells: 5, by: 4 }),
      enemy({ type: 'battleship', shells: 9, by: 1, seen: at(13, 15) }),
      enemy({ type: 'battleship', shells: 47, by: 12, looked: 'burning', claim: 'claimed' }),
      enemy({ shells: 2, claim: 'claimed' }),
      enemy({ torpedoes: 1, looked: 'sunk', claim: 'seen' }),
    ], at(13, 24), [madeOut({ battleship: 2, destroyer: 4 })])
    expect(rows).toEqual([
      { ship: 'Battleship', hits: 'About 45 shell hits, by 12 of your ships', seen: '13:00, burning', claim: 'Claimed sunk' },
      { ship: 'Battleship', hits: '9 shell hits', seen: '13:15, under way', claim: 'Damaged' },
      { ship: 'Destroyer', hits: '2 shell hits', seen: '13:00, vanished under fire', claim: 'Claimed sunk' },
      { ship: 'Destroyer', hits: '1 torpedo hit', seen: '13:00, sinking', claim: 'Seen to sink' },
      { ship: 'Destroyer', hits: '5 shell hits, by 4 of your ships', seen: '13:00, under way', claim: 'Damaged' },
      { ship: '2 destroyers', hits: 'None', seen: '13:10, under way', claim: 'Not hit' },
    ])
  })

  it('names a ship only where she had been identified, and gives another day its date', () => {
    expect(attackedRows([enemy({ name: 'Kirishima', type: 'battleship', bombs: 1, seen: at(23, 50, 13) })], at(1))[0]).toMatchObject({ ship: 'Kirishima', hits: '1 bomb hit', seen: '13 November, 23:50, under way' })
  })

  it('says when he was lost to sight by the last that was seen of him', () => {
    expect(enemyInWords(report({ enemy: [madeOut({ battleship: 2 })], attacked: [enemy({ seen: at(13, 20) })] }))).toEqual(['Contact 7: 2 battleships. Lost to sight at 13:20.'])
    expect(enemyInWords(report({ enemy: [{ contactId: 3, estimate: { count: 2 }, names: ['Kirishima', 'Sendai'], lastSeen: at(13), held: true }] }))).toEqual(['Contact 3: Kirishima and Sendai. Still in sight as this was written.'])
  })

  it('says what became of the side\'s own ships, and when one went down after', () => {
    expect(ownInWords(own('Shikinami', { how: 'lost', detail: 'Capsized' }), at(13))).toBe('sunk (capsized)')
    expect(ownInWords(own('Sendai', { how: 'crippled', detail: 'Dead in the water', shells: 16, afire: true }), at(13))).toBe('16 shell hits, crippled (dead in the water), burning')
    expect(ownInWords(own('Hornet', { bombs: 8, torpedoes: 2, sank: at(8, 47, 15) }), at(13))).toBe('2 torpedo hits and 8 bomb hits; sank at 15 November, 08:47')
  })
})

describe('the report of special attack', () => {
  const from = { id: 'cebu', name: 'Cebu', navy: 'japan' as const }
  it('counts those who went in apart from the others lost, and claims nothing where none came back', () => {
    const strike = { time: at(13), from, aircraft: 10, lost: 1, special: { wentIn: 8 }, attacked: [enemy({ type: 'escortCarrier', crashes: 2, looked: 'burning' })] }
    expect(describeEntry(entry({ kind: 'strike', contactId: 41, report: report({ strikes: [strike] }) }))).toContain('Special attack: 8 went in. Claimed hit: 1 escort carrier. 1 other lost over the target.')
    expect(attackedRows(strike.attacked, at(13))[0]).toMatchObject({ hits: '2 hits by special attack', claim: 'Damaged' })
    expect(describeEntry(entry({ kind: 'strike', contactId: 41, report: report({ strikes: [{ ...strike, aircraft: 8, lost: 0, special: { wentIn: 8, silent: true }, attacked: [] }] }) }))).toContain('Special attack: 8 went in. None returned to report.')
  })

  it('says as plainly what they did to the side attacked', () => {
    const raid = { time: at(13), aircraft: 10, shotDown: 6, met: 4, fightersLost: 0, special: 8, hits: [{ name: 'Suwannee', bombs: 0, torpedoes: 0, crashes: 1 }] }
    const hurt = own('Suwannee', { navy: 'unitedStates', type: 'escortCarrier', crashes: 1 })
    expect(ownInWords(hurt, at(13))).toBe('struck by a suicide aircraft')
    expect(describeEntry(entry({ kind: 'airAttack', taskForceName: 'Task Unit 77.4.1', report: report({ raids: [raid], own: [hurt] }) }))).toContain('Hit: Suwannee. 8 suicide aircraft. 6 aircraft shot down.')
  })
})

describe('a line of the war diary', () => {
  it('calls a claim a claim, apart from what was seen', () => {
    const attacked = [enemy({ type: 'battleship', shells: 40, claim: 'claimed' }), enemy({ looked: 'sunk', claim: 'seen' }), enemy({ shells: 3 }), enemy({ shells: 1 })]
    expect(describeEntry(entry({ report: report({ attacked, own: [own('Sendai', { how: 'crippled' }), own('Shikinami', { how: 'lost' })] }) }))).toBe('Night action off Guadalcanal. Seen to sink: 1 destroyer. Claimed sunk: 1 battleship. Claimed hit: 2 destroyers. Lost: Shikinami. Crippled: Sendai.')
    expect(describeEntry(entry({ report: report({ night: false }) }))).toBe('Action off Guadalcanal. No hits claimed. None of your ships was hit.')
  })

  it('counts the hits of several strikes and not the ships, which may have been the same', () => {
    const strike = (hits: number): ReportView['strikes'][number] => ({ time: at(13), from: { id: 'midway', name: 'Midway' }, aircraft: 40, lost: 2, attacked: [enemy({ type: 'fleetCarrier', bombs: hits })] })
    expect(describeEntry(entry({ kind: 'strike', contactId: 5, report: report({ strikes: [strike(1), strike(3)] }) }))).toBe('Strikes on contact 5, off Guadalcanal. Hits claimed: 4 on fleet carriers. 4 aircraft lost over the target.')
    expect(describeEntry(entry({ kind: 'strike', contactId: 5, report: report({ strikes: [strike(1)] }) }))).toBe('Strike on contact 5, off Guadalcanal. Claimed hit: 1 fleet carrier. 2 aircraft lost over the target.')
  })

  it('tells a ship lost in it from one that sank later', () => {
    expect(describeEntry(entry({ kind: 'airAttack', taskForceName: 'Kaga, disabled', report: report({ raids: [{ time: at(13), aircraft: 40, shotDown: 18, met: 41, fightersLost: 3, hits: [] }], own: [own('Kaga', { bombs: 4, sank: at(15) })] }) }))).toBe('Air attack on the disabled Kaga, off Guadalcanal. Sank later: Kaga. 18 aircraft shot down.')
  })

  it('is weighed by what it cost', () => {
    expect(entryWeight(entry({ report: report({ own: [own('Sendai')] }) }))).toBe('notable')
    expect(entryWeight(entry({ report: report({ own: [own('Sendai', { sank: at(20) })] }) }))).toBe('urgent')
    expect(describeEntry(entry({ kind: 'merchantsLost', count: 3 }))).toBe('3 merchant ships lost in the day.')
  })
})

describe('the whole diary', () => {
  const entries = (from: number, to: number): DiaryView[] => Array.from({ length: to - from + 1 }, (_, index) => entry({ id: from + index }))

  it('puts the latest in the places of those fetched, and asks again where some between are missing', () => {
    expect(wholeDiary([], entries(1, 40), 40)).toHaveLength(40)
    expect(wholeDiary([], entries(201, 300), 300)).toBeUndefined()
    expect(wholeDiary(entries(1, 290), entries(201, 300), 300)?.map(each => each.id)).toEqual(entries(1, 300).map(each => each.id))
    expect(wholeDiary(entries(1, 290), entries(401, 500), 500)).toBeUndefined()
  })
})
