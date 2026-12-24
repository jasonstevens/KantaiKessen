import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { unnamedId } from './data/ships.ts'
import { tell } from './detect/messages.ts'
import type { AfterAction, EnemyAttacked } from './detect/afterAction.ts'
import { benchState } from './combat/bench.ts'
import { BENCHES } from './combat/benches.ts'
import { DIARY_SHOWN, type ReportView, diaryView } from './diaryView.ts'
import type { SimState } from './state.ts'
import { newTaskForce } from './logistics/convoy.ts'
import { buildView } from './view.ts'
import { createWar } from './war/scenario.ts'
import { tick } from './step.ts'
import { loadWorld } from './world/testWorld.ts'

const world = loadWorld()
const opening = createWar(world, '1942-06-08', 1)
const AT = { lat: -9, lon: 160 }

function quiet(): SimState {
  const state = structuredClone(opening)
  Object.assign(state, { taskForces: [], messages: [], diary: [] })
  return state
}

describe('the war diary', () => {
  it('keeps what is worth keeping for the whole war, however long the log runs on', () => {
    const state = quiet()
    tell(state, { side: 'allies', kind: 'baseCaptured', baseId: 'guadalcanal', position: AT })
    tell(state, { side: 'allies', kind: 'shipSunk', shipId: 'enterprise', position: AT, detail: 'Bombs' })
    for (let line = 0; line < 500; line++) tell(state, { side: 'allies', kind: 'shipFit', shipId: 'hornet' })
    expect(state.messages.some(message => message.kind === 'baseCaptured')).toBe(false)
    expect(state.diary.map(entry => entry.kind)).toEqual(['baseTaken', 'shipLost'])
    // Each side has its own, and it is saved as it is.
    expect(diaryView(state, world, 'japan')).toEqual([])
    expect(structuredClone(state).diary).toEqual(state.diary)
    expect(diaryView(state, world, 'allies')).toMatchObject([{ kind: 'baseTaken', baseName: 'Guadalcanal' }, { kind: 'shipLost', shipName: 'Enterprise', shipNavy: 'unitedStates', detail: 'Bombs' }])
  })

  it('counts a day\'s nameless merchant ships together', () => {
    const state = quiet()
    const freighter = Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === 'cargoShip')!
    for (let each = 0; each < 3; each++) tell(state, { side: 'japan', kind: 'shipSunk', shipId: unnamedId(freighter, each) })
    state.time += 86_400
    tell(state, { side: 'japan', kind: 'shipSunk', shipId: unnamedId(freighter, 9) })
    expect(state.diary.map(entry => [entry.kind, entry.count])).toEqual([['merchantsLost', 3], ['merchantsLost', 1]])
  })

  it('never says how a submarine was lost: her side learns only that she does not come back', () => {
    const state = quiet()
    const boat = Object.keys(world.data.ships).find(id => world.data.classes[world.data.ships[id]!.class]?.type === 'submarine')!
    tell(state, { side: 'allies', kind: 'shipSunk', shipId: boat, detail: 'Depth charges from Amatsukaze' })
    expect(diaryView(state, world, 'allies')[0]).not.toHaveProperty('detail')
  })

  const reportOf = (state: SimState, side: 'allies' | 'japan', kind: string): ReportView | undefined => diaryView(state, world, side).findLast(entry => entry.kind === kind)?.report
  const enemy = (of: string, given: Partial<EnemyAttacked> = {}): EnemyAttacked => ({ of, type: 'destroyer', bombs: 0, shells: 1, torpedoes: 0, by: 1, seen: -1e9, looked: 'underWay', ...given })

  it('reports an action with the ships lost and hit in it and the enemy fired on, and one that flares up again as the same', () => {
    const state = quiet()
    const ships = ['northampton', 'balch', 'benham'].map(id => state.ships.find(ship => ship.id === id)!)
    const force = newTaskForce(state, world, 'allies', 'Task Force 67', AT, 0, ships)
    const about = { side: 'allies' as const, taskForceId: force.id, taskForceName: force.name, position: AT }
    const began = state.time
    const over = (attacked: EnemyAttacked[]): AfterAction => ({ enemy: [], battle: { began: state.time, ended: state.time, taskForceIds: [force.id], attacked } })
    tell(state, { side: 'allies', kind: 'shipHit', shipId: 'balch', position: AT })
    tell(state, { side: 'allies', kind: 'shipHit', shipId: 'northampton', position: AT })
    tell(state, { ...about, kind: 'shipSunk', shipId: 'northampton' })
    const first = tell(state, { ...about, kind: 'battleEnds', engagementId: 5 }, over([enemy('a', { claim: 'claimed' }), enemy('b')]))
    // Another of the side's forces in it is told that it is over, with nothing more to say.
    expect(tell(state, { side: 'allies', kind: 'battleEnds', engagementId: 5, taskForceId: 9999, taskForceName: 'Task Force 64' }).report).toBe(first.report)
    expect(reportOf(state, 'allies', 'action')).toMatchObject({ began, forces: ['Task Force 67', 'Task Force 64'], own: [{ name: 'Balch', how: 'hit' }, { name: 'Northampton', how: 'lost' }], attacked: [{ claim: 'claimed' }, { shells: 1 }] })
    state.time += 3600
    const second = tell(state, { ...about, kind: 'battleEnds', engagementId: 5 }, over([enemy('b', { shells: 4, looked: 'burning', seen: state.time })]))
    expect(second.report).toBe(first.report)
    expect(reportOf(state, 'allies', 'action')).toMatchObject({ began, ended: state.time, own: [{ how: 'hit' }, { how: 'lost' }], attacked: [{ claim: 'claimed' }, { shells: 4, looked: 'burning' }] })
    expect(state.diary.filter(entry => entry.kind === 'action')).toHaveLength(1)
  })

  it('has one report for a day\'s strikes on one enemy force and one for the day\'s raids on a force, by the sun there', () => {
    const state = quiet()
    const at = { lat: 30, lon: -178 }
    // 22:00 at Greenwich is ten in the morning there; five hours on, the date at Greenwich is the next.
    state.time = Math.floor(state.time / 86_400) * 86_400 + 22 * 3600
    const strike = (contactId: number): number | undefined => tell(state, { side: 'allies', kind: 'strikeAttacked', baseId: 'midway', contactId, position: at }, { enemy: [], strike: { time: state.time, from: { baseId: 'midway' }, aircraft: 40, lost: 3, attacked: [enemy('akagi', { type: 'fleetCarrier', bombs: 2 })] } }).report
    const raid = (): number | undefined => tell(state, { side: 'allies', kind: 'airAttack', taskForceId: 7, taskForceName: 'Task Force 16', position: at }, { enemy: [], raid: { time: state.time, aircraft: 20, shotDown: 2, met: 0, fightersLost: 0, hits: [{ shipId: 'hornet', bombs: 1, torpedoes: 0 }] } }).report
    const [morning, other, raided] = [strike(1), strike(2), raid()]
    state.time += 5 * 3600
    expect(strike(1)).toBe(morning)
    expect(other).not.toBe(morning)
    expect(raid()).toBe(raided)
    state.time += 15 * 3600
    expect(strike(1)).not.toBe(morning)
    const entry = diaryView(state, world, 'allies').find(each => each.id === morning)!
    expect(entry).toMatchObject({ kind: 'strike', contactId: 1, report: { strikes: [{ from: { name: 'Midway' }, lost: 3 }, {}] } })
    expect(entry).not.toHaveProperty('baseName')
    expect(reportOf(state, 'allies', 'airAttack')).toMatchObject({ forces: ['Task Force 16'], raids: [{}, {}], own: [{ name: 'Hornet', how: 'hit', bombs: 2 }] })
  })

  it('never says which enemy ship was attacked unless she had been identified, nor that one sank unseen', () => {
    const { time, forces } = BENCHES['guadalcanalSecond']!
    const state = benchState(world, 3, time, forces)
    for (let second = 0; second < 6000 && !state.diary.some(entry => entry.kind === 'action'); second++) tick(state, world)
    for (const side of ['allies', 'japan'] as const) {
      const report = reportOf(state, side, 'action')!
      expect(report.attacked.length).toBeGreaterThan(0)
      const names = new Set(state.contacts.filter(contact => contact.side === side && contact.level === 'identified').flatMap(contact => contact.estimate.shipIds ?? []).map(id => world.data.ships[id]?.name))
      const enemies = state.ships.filter(ship => ship.side !== side && ship.taskForceId !== undefined).map(ship => [ship.id, world.data.ships[ship.id]?.name] as const)
      const told = JSON.stringify({ ...report, own: [] })
      for (const [id, name] of enemies) if (!names.has(name)) expect(told.includes(`"${id}"`) || told.includes(`"${name}"`)).toBe(false)
      expect(report.attacked.filter(each => each.claim === 'seen').length).toBeLessThanOrEqual(state.ships.filter(ship => ship.side !== side && ship.sunk?.seen).length)
      // The one message that it is over, and the claims made with it, are of one engagement.
      const { engagementId } = state.messages.findLast(message => message.side === side && message.kind === 'battleEnds')!
      expect(engagementId).toBeDefined()
      expect(state.messages.filter(message => message.side === side && message.claim === 'made').every(message => message.engagementId === engagementId)).toBe(true)
    }
  }, 60_000)

  it('goes with the view as its latest entries and how many there are', () => {
    const state = quiet()
    for (let day = 0; day < DIARY_SHOWN + 20; day++) tell(state, { side: 'allies', kind: 'baseLost', baseId: 'guadalcanal' })
    const { diary } = buildView(state, world, 'allies')
    expect(diary.total).toBe(DIARY_SHOWN + 20)
    expect(diary.latest).toHaveLength(DIARY_SHOWN)
    expect(diary.latest.at(-1)!.id).toBe(state.diary.at(-1)!.id)
  })

  it('is read by nothing in the war', () => {
    const files = readdirSync('src/sim', { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.ts') && !file.endsWith('.test.ts'))
    const naming = files.filter(file => /\bdiary\b|diary(View)?\.ts/.test(readFileSync(`src/sim/${file}`, 'utf8'))).sort()
    // The log writes it, the opening makes it empty, and the view reads it.
    expect(naming).toEqual(['detect/messages.ts', 'diary.ts', 'diaryView.ts', 'state.ts', 'view.ts', 'war/scenario.ts'])
  })
})
