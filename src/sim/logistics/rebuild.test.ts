import { describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeOfDate } from '../data/check.ts'
import type { ShipState, SimState } from '../state.ts'
import { tick } from '../step.ts'
import { buildView } from '../view.ts'
import { createWar, updateShips } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { classOf } from './fuel.ts'
import { dayOfRebuilds, rebuildsOpen, rebuiltBy, syncRebuilds, updateRebuilds } from './rebuild.ts'

const world = loadWorld()
const { data } = world

function war(scenario = '1941-12-08', human: 'allies' | 'japan' = 'japan'): SimState {
  const state = createWar(world, scenario, 3)
  state.human = human
  return state
}

/** A ship of the war lying in a port of her own side, on a day. */
function lying(state: SimState, id: string, base: string, date: string): ShipState {
  syncRebuilds(state, world)
  const ship = state.ships.find(each => each.id === id)!
  if (ship.taskForceId !== undefined) {
    const taskForce = state.taskForces.find(each => each.id === ship.taskForceId)!
    taskForce.shipIds = taskForce.shipIds.filter(each => each !== id)
    delete ship.taskForceId
  }
  delete ship.elsewhere
  delete ship.laidUp
  ship.base = base
  state.bases.find(each => each.id === base)!.side = ship.side
  state.time = timeOfDate(date)
  return ship
}

/** Runs the yard's clock on to a ship's day out. */
function comeOut(state: SimState, ship: ShipState): void {
  state.time = ship.rebuilding!.until
  updateShips(state, data)
  updateRebuilds(state, world)
}

describe('rebuilds', () => {
  it('are refused before their day, away from a yard and at sea, and given at a yard from the day', () => {
    const state = war()
    const mogami = lying(state, 'mogami', 'kure', '1942-08-01')
    const order = { type: 'Rebuild', shipId: 'mogami', class: 'mogami-aircraft-cruiser' } as const
    expect(applyCommand(state, world, 'japan', order).ok).toBe(false)
    lying(state, 'mogami', 'truk', '1942-09-01')
    expect(applyCommand(state, world, 'japan', order)).toMatchObject({ ok: false, reason: expect.stringContaining('Kure') })
    expect(applyCommand(state, world, 'allies', order).ok).toBe(false)
    lying(state, 'mogami', 'kure', '1942-09-01')
    expect(applyCommand(state, world, 'japan', order).ok).toBe(true)
    expect(mogami.laidUp?.until).toBe(state.time + 248 * 86400)
    expect(mogami.laidUp?.why).toBe('Being rebuilt as Mogami (aircraft cruiser)')
    // Once in hand it is not given again, and she can't be taken to sea.
    expect(applyCommand(state, world, 'japan', order).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'FormTaskForce', base: 'kure', shipIds: ['mogami'], name: 'Out' }).ok).toBe(false)
  })

  it('bring her out as her new class, with its guns and its aircraft, and are not offered twice', () => {
    const state = war()
    const mogami = lying(state, 'mogami', 'sasebo', '1942-09-01')
    expect(classOf(data, 'mogami')?.main.length).toBe(5)
    applyCommand(state, world, 'japan', { type: 'Rebuild', shipId: 'mogami', class: 'mogami-aircraft-cruiser' })
    comeOut(state, mogami)
    expect(mogami.laidUp).toBeUndefined()
    expect(mogami.rebuilding).toBeUndefined()
    expect(classOf(data, 'mogami')?.main.length).toBe(3)
    const floatplanes = state.squadrons.filter(squadron => 'shipId' in squadron.home && squadron.home.shipId === 'mogami')
    expect(floatplanes.map(squadron => squadron.strength)).toEqual([11])
    expect(rebuildsOpen(state, data, mogami)).toEqual([])
    expect(state.messages.some(message => message.kind === 'shipRebuilt' && message.shipId === 'mogami')).toBe(true)
    expect(buildView(state, world, 'japan').bases.find(base => base.id === 'sasebo')?.ships.find(ship => ship.id === 'mogami')?.classId).toBe('mogami-aircraft-cruiser')
  })

  it('give a seaplane carrier made a carrier her air group, and a ship renamed her new name', () => {
    const state = war()
    const chitose = lying(state, 'chitose', 'sasebo', '1943-02-01')
    applyCommand(state, world, 'japan', { type: 'Rebuild', shipId: 'chitose', class: 'chitose-carrier' })
    comeOut(state, chitose)
    expect(classOf(data, 'chitose')?.type).toBe('lightCarrier')
    const group = state.squadrons.filter(squadron => 'shipId' in squadron.home && squadron.home.shipId === 'chitose')
    expect(group.length).toBeGreaterThan(1)
    expect(group.every(squadron => data.aircraft[squadron.aircraft]?.carrier)).toBe(true)

    const taigei = lying(state, 'taigei', 'yokosuka', '1942-01-01')
    applyCommand(state, world, 'japan', { type: 'Rebuild', shipId: 'taigei', class: 'ryuho' })
    expect(taigei.laidUp?.why).toBe('Being rebuilt as Ryuho')
    comeOut(state, taigei)
    expect(data.ships.taigei?.name).toBe('Ryuho')
    expect(classOf(data, 'taigei')?.type).toBe('lightCarrier')
  })

  it('offer a second rebuild only after the first, from its own day', () => {
    const state = war()
    const kitakami = lying(state, 'kitakami', 'sasebo', '1945-01-01')
    expect(rebuildsOpen(state, data, kitakami).map(line => line.class)).toEqual(['kitakami-transport', 'kitakami-kaiten'])
    applyCommand(state, world, 'japan', { type: 'Rebuild', shipId: 'kitakami', class: 'kitakami-kaiten' })
    comeOut(state, kitakami)
    expect(classOf(data, 'kitakami')?.torpedoes).toEqual([])
    // Having gone past the earlier state, she is not offered it.
    expect(rebuildsOpen(state, data, kitakami)).toEqual([])
  })

  it('belong to their own war: another war on the same data, and a war saved and loaded, each see their own ships', () => {
    const one = war()
    const other = war()
    const mogami = lying(one, 'mogami', 'kure', '1942-09-01')
    applyCommand(one, world, 'japan', { type: 'Rebuild', shipId: 'mogami', class: 'mogami-aircraft-cruiser' })
    comeOut(one, mogami)
    expect(buildView(other, world, 'japan').taskForces.flatMap(taskForce => taskForce.ships).concat(buildView(other, world, 'japan').bases.flatMap(base => base.ships)).find(ship => ship.id === 'mogami')?.classId).toBe('mogami')
    expect(classOf(data, 'mogami')?.main.length).toBe(5)
    const loaded = JSON.parse(JSON.stringify(one)) as SimState
    tick(loaded, world)
    expect(classOf(data, 'mogami')?.main.length).toBe(3)
    tick(other, world)
    expect(classOf(data, 'mogami')?.main.length).toBe(5)
  })

  it('are done already in a war that opens after history finished them, and in hand where history had them in the yard', () => {
    const state = war('1942-06-08', 'allies')
    expect(state.rebuilt?.saratoga).toBe('saratoga-rebuilt')
    expect(classOf(data, 'saratoga')?.main).toEqual([])
    const nevada = state.ships.find(ship => ship.id === 'nevada')!
    expect(nevada.rebuilding?.class).toBe('nevada-rebuilt')
    expect(classOf(data, 'nevada')?.name).toBe('Nevada')
    comeOut(state, nevada)
    expect(classOf(data, 'nevada')?.name).toBe('Nevada (as rebuilt)')
    expect(nevada.laidUp).toBeUndefined()
    // The earlier war has none done (a ship joining later may have a refit done outside), and Saratoga's is offered her
    // from its day.
    const early = war('1941-12-08', 'allies')
    expect(Object.keys(early.rebuilt ?? {}).filter(id => data.ships[id]?.rebuilds)).toEqual([])
    expect(classOf(data, 'saratoga')?.main.length).toBeGreaterThan(0)
  })

  it('are ordered by the staff for the other side, and for the player only where fleet operations are the staff\'s', () => {
    const state = war('1941-12-08', 'allies')
    const mogami = lying(state, 'mogami', 'kure', '1942-09-01')
    const tennessee = lying(state, 'tennessee', 'puget-sound', '1942-09-01')
    dayOfRebuilds(state, world)
    expect(mogami.rebuilding?.class).toBe('mogami-aircraft-cruiser')
    expect(tennessee.rebuilding).toBeUndefined()
    state.staff.operations = true
    dayOfRebuilds(state, world)
    expect(tennessee.rebuilding?.class).toBe('tennessee-rebuilt')
  })

  it('every one in the data names a class of her navy and takes her from one state to another', () => {
    for (const [id, ship] of Object.entries(data.ships)) {
      for (const line of ship.rebuilds ?? []) {
        expect(data.classes[line.class], id).toBeDefined()
        expect(rebuiltBy(line), id).toBeGreaterThan(timeOfDate(line.from))
      }
    }
  })
})
