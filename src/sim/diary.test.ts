import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { unnamedId } from './data/ships.ts'
import { tell } from './detect/messages.ts'
import { DIARY_SHOWN, diaryView } from './diaryView.ts'
import type { SimState } from './state.ts'
import { newTaskForce } from './logistics/convoy.ts'
import { buildView } from './view.ts'
import { createWar } from './war/scenario.ts'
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

  it('reports each action with the ships lost and hit in it and what was claimed', () => {
    const state = quiet()
    const ships = ['northampton', 'balch', 'benham'].map(id => state.ships.find(ship => ship.id === id)!)
    const force = newTaskForce(state, world, 'allies', 'Task Force 67', AT, 0, ships)
    const about = { side: 'allies' as const, taskForceId: force.id, taskForceName: force.name, position: AT }
    state.engagements = [{ id: 1, taskForceIds: [force.id], opened: state.time, at: AT }]
    tell(state, { ...about, kind: 'battleBegins' })
    state.time += 60
    tell(state, { side: 'allies', kind: 'shipHit', shipId: 'balch', position: AT })
    tell(state, { side: 'allies', kind: 'shipHit', shipId: 'northampton', position: AT })
    tell(state, { ...about, kind: 'shipSunk', shipId: 'northampton' })
    tell(state, { side: 'allies', kind: 'enemyShipSunk', position: AT, detail: 'A destroyer of contact 7', claim: 'made' })
    tell(state, { ...about, kind: 'battleEnds' })
    const action = (): unknown => diaryView(state, world, 'allies').findLast(entry => entry.kind === 'action')
    expect(action()).toMatchObject({ taskForceName: 'Task Force 67', action: { began: state.time - 60, lost: [{ name: 'Northampton' }], crippled: [], hit: [{ name: 'Balch' }], claims: ['A destroyer of contact 7, claimed'] } })
    // The firing dies away a second time: only what came after is this action's.
    state.time += 600
    tell(state, { ...about, kind: 'battleEnds' })
    expect(action()).toMatchObject({ action: { lost: [], hit: [], claims: [] } })
  })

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
