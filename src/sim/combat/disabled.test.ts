import { beforeEach, describe, expect, it } from 'vitest'
import { applyCommand } from '../command.ts'
import { timeFromGmt } from '../core/clock.ts'
import { classOf, hourOfFuel } from '../logistics/fuel.ts'
import { hourOfDryShips } from '../logistics/dryShip.ts'
import type { ShipState, SimState } from '../state.ts'
import type { TaskForce } from '../unit/taskForce.ts'
import { buildView } from '../view.ts'
import { loadWorld } from '../world/testWorld.ts'
import { benchState } from './bench.ts'
import { ensureDamage, modelOf } from './damage.ts'
import { gutted } from './damage/state.ts'
import { cannotJoin, joinTaskForces } from '../logistics/convoy.ts'
import { disabledOutlook, disabledShips, staffChoice } from './disabled.ts'
import { damageTick, updateEngagements } from './engagement.ts'
import { SCUTTLE_CASES, runScuttle } from './scuttleCases.ts'

const world = loadWorld()
/** North of the Solomons, a day's tow from Rabaul. */
const AT = { lat: -5.2, lon: 155.8 }

describe('a disabled ship', () => {
  let state: SimState
  let force: TaskForce
  const ship = (id: string): ShipState => state.ships.find(each => each.id === id)!
  const behind = (): TaskForce | undefined => state.taskForces.find(each => each.disabled)
  /** The five-minute look, over a number of minutes, with her damage carried forward between. */
  const wait = (minutes: number): void => {
    for (let past = 0; past < minutes; past += 5) {
      for (let minute = 0; minute < 5; minute++) {
        state.time += 60
        damageTick(state, world, 60)
      }
      disabledShips(state, world)
    }
  }
  /** Her men are off her and she lies afloat, her fires out. */
  const abandon = (id: string): void => {
    ensureDamage(ship(id), modelOf(world.data, id)!.model).abandoned = state.time
  }

  beforeEach(() => {
    state = benchState(world, 3, timeFromGmt(1942, 10, 27, 0, 0), [{ side: 'japan', name: 'Carriers', position: AT, heading: 0, speedKnots: 18, ships: ['shokaku', 'zuiho', 'kumano', 'akizuki', 'hatsukaze', 'yukikaze'] }])
    force = state.taskForces[0]!
    state.bases.push({ id: 'rabaul', side: 'japan', oilTons: 50000, suppliesTons: 50000, shipping: {}, garrison: [] } as unknown as SimState['bases'][number])
    state.human = 'japan'
  })

  it('is left by her force with a destroyer to stand by her, and her side is asked', () => {
    abandon('zuiho')
    wait(5)
    const left = behind()!
    expect(left.shipIds).toHaveLength(2)
    expect(left.shipIds[0]).toBe('zuiho')
    expect(classOf(world.data, left.shipIds[1]!)!.type).toBe('destroyer')
    expect(force.shipIds).not.toContain('zuiho')
    expect(force.route.length).toBeGreaterThan(0)
    expect(state.messages.at(-1)).toMatchObject({ kind: 'shipDisabled', shipId: 'zuiho', taskForceId: left.id })
    // She can't be sent anywhere until something is done with her.
    expect(applyCommand(state, world, 'japan', { type: 'SetRoute', taskForceId: left.id, destination: { lat: -4, lon: 155 } })).toMatchObject({ ok: false })
    // It is asked once.
    wait(30)
    expect(state.messages.filter(message => message.kind === 'shipDisabled')).toHaveLength(1)
  })

  it('stood by, is asked about again only when something has changed', () => {
    abandon('zuiho')
    wait(5)
    const left = behind()!
    // No ship is by her to tow her, or to put men back aboard.
    left.shipIds = ['zuiho']
    state.taskForces = [left]
    const answer = (): void => expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'standBy' })).toEqual({ ok: true })
    const asked = (): number => state.messages.filter(message => message.kind === 'shipDisabled').length
    answer()
    const tow = left.disabled!.stoodBy!.tow
    left.disabled!.stoodBy!.tow = true
    // Not for the time that passes: it was once asked every six hours.
    state.time += 8 * 3600
    wait(10)
    expect(left.disabled!.choice).toBe('standBy')
    expect(asked()).toBe(1)
    // An enemy who could be here in two hours is news, once.
    const reported = (lat: number): void => {
      state.contacts = [{ id: 98, side: 'japan', taskForceId: 9999, level: 'identified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: true, position: { lat: left.position.lat + lat, lon: left.position.lon }, estimate: { count: 1, types: { heavyCruiser: 1 } } } as SimState['contacts'][number]]
    }
    reported(1)
    wait(5)
    expect(asked()).toBe(2)
    expect(state.messages.at(-1)!.detail).toContain('The enemy is nearer.')
    expect(left.disabled!.deadline).toBeGreaterThan(state.time)
    answer()
    left.disabled!.stoodBy!.tow = true
    wait(30)
    expect(asked()).toBe(2)
    // And so is a tow that couldn't be had before.
    if (tow) {
      left.disabled!.stoodBy!.tow = false
      wait(5)
      expect(state.messages.at(-1)!.detail).toContain('can now tow her')
    }
  })

  it('is sunk by the ship standing by her once her men are off, when that is ordered', () => {
    abandon('zuiho')
    wait(5)
    const left = behind()!
    const [, escort] = left.shipIds
    expect(applyCommand(state, world, 'allies', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'scuttle' }).ok).toBe(false)
    expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'scuttle' }).ok).toBe(true)
    // Nothing is fired until her men are off, half an hour after; then a torpedo every five minutes, out of the escort's tubes.
    wait(20)
    expect(left.disabled!.tries).toBeUndefined()
    wait(10)
    const loaded = (): number => (ship(escort!).tubes ?? []).reduce((sum, count) => sum + count, 0)
    const after = loaded()
    expect(left.disabled!.tries).toMatchObject([{ means: 'torpedoes', fired: 1 }])
    wait(5)
    expect(loaded()).toBe(after - 1)
    wait(300)
    expect(ship('zuiho').sunk!.how).toMatch(/^Scuttled by /)
    expect(left.disabled).toBeUndefined()
    expect(left.shipIds).toEqual([escort])
  })

  it('is taken in tow by a larger ship near, with a party back aboard, slowly, and kept in tow though she has fuel', () => {
    abandon('zuiho')
    wait(5)
    const left = behind()!
    const offered = buildView(state, world, 'japan').taskForces.find(each => each.id === left.id)!.towOffered
    expect(offered).toMatchObject({ by: 'Kumano' })
    expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'tow' }).ok).toBe(true)
    expect(left.shipIds).toContain('kumano')
    expect(force.shipIds).not.toContain('kumano')
    expect(ship('zuiho').damage!.abandoned).toBeUndefined()
    expect(left.route.length).toBeGreaterThan(0)
    left.speedKnots = 20
    hourOfFuel(state, world.data)
    expect(left.speedKnots).toBeLessThanOrEqual(8)
    hourOfDryShips(state, world)
    // A ship that is dry is cast off with fuel in her tanks; one that can't steam is held.
    expect(left.tows).toMatchObject([{ shipId: 'zuiho', byId: 'kumano', disabled: true }])
  })

  it('is not taken in tow while she burns or settles, and why is shown', () => {
    abandon('zuiho')
    ship('zuiho').damage!.fire.fill(0.9)
    wait(5)
    const left = behind()!
    expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'tow' })).toMatchObject({ ok: false })
    expect(buildView(state, world, 'japan').taskForces.find(each => each.id === left.id)!.towOffered).toHaveProperty('refused')
  })

  it('is dealt with by the staff where the player gives no answer, and by the enemy at once in his own time', () => {
    state.human = 'allies'
    // With no port to bring her to, whatever her fires do.
    state.bases = []
    abandon('zuiho')
    ship('zuiho').damage!.fire.fill(0.9)
    wait(50)
    expect(ship('zuiho').sunk).toBeUndefined()
    wait(360)
    expect(ship('zuiho').sunk!.how).toMatch(/^Scuttled/)
    expect(state.messages.some(message => message.kind === 'shipDisabled' && message.side === 'allies')).toBe(false)
  })

  const enemyAt = (nmi: number): void => {
    state.contacts.push({ id: 99, side: 'japan', taskForceId: 12345, position: { lat: AT.lat - nmi / 60, lon: AT.lon }, lastSeen: state.time, held: false, estimate: { count: 4 } } as unknown as SimState['contacts'][number])
  }

  it('is given up sooner with the enemy near, and sunk if there is time before he could come', () => {
    state.human = 'allies'
    abandon('zuiho')
    ship('zuiho').damage!.fire.fill(0.9)
    enemyAt(55)
    wait(20)
    expect(behind()!.disabled!.scuttleAt).toBeDefined()
  })

  it('is not stood by for a day where his aircraft can come back: till after dark, and a small one hit again as she lies for two hours', () => {
    // 27 October, 00:00 GMT: mid-morning north of the Solomons.
    const cripple = (id: string): TaskForce => {
      const damage = ensureDamage(ship(id), modelOf(world.data, id)!.model)
      const model = modelOf(world.data, id)!.model
      for (const system of model.systems) if (system.kind === 'boiler') damage.smokedOut.push(system.compartment)
      force.disabled = { id: state.nextId++, shipId: id, since: state.time, deadline: state.time }
      force.shipIds = [id, 'yukikaze']
      return force
    }
    const choiceAfter = (id: string, hours: number, bombed: boolean, again = false): string | undefined => {
      const by = cripple(id)
      ship(id).damage!.bombHits = bombed ? 1 : 0
      ship(id).damage!.toldHit = state.time
      const { time } = state
      state.time += hours * 3600
      if (again) ship(id).damage!.toldHit = time + 3600
      const choice = staffChoice(state, world, by, ship(id), by.disabled!)
      state.time = time
      return choice
    }
    state.bases = []
    // No carrier of her side is there to cover her.
    state.ships = state.ships.filter(each => each.id !== 'shokaku' && each.id !== 'zuiho')
    expect(choiceAfter('akizuki', 14, false)).toBe('standBy')
    expect(choiceAfter('akizuki', 3, true)).toBe('standBy')
    expect(choiceAfter('akizuki', 14, true)).toBe('scuttle')
    expect(choiceAfter('akizuki', 3, true, true)).toBe('scuttle')
    expect(choiceAfter('kumano', 3, true, true)).toBe('standBy')
    expect(choiceAfter('kumano', 14, true)).toBe('scuttle')
  })

  it('is left where he could be on the ship standing by her before she could be sunk', () => {
    state.human = 'allies'
    abandon('zuiho')
    ship('zuiho').damage!.fire.fill(0.9)
    enemyAt(20)
    wait(20)
    const hulk = behind()!
    expect(hulk).toMatchObject({ name: 'Zuiho, adrift', shipIds: ['zuiho'], disabled: { choice: 'leave' } })
    expect(ship('zuiho').sunk).toBeUndefined()
    // The destroyer that stood by her has gone home as a force of her own.
    expect(state.taskForces.some(each => each !== hulk && each !== force && each.shipIds.length === 1)).toBe(true)
  })

  describe('that will not sink', () => {
    /** She has been fired at with what there was, and it did nothing. */
    const survive = (): TaskForce => {
      abandon('zuiho')
      wait(5)
      const left = behind()!
      const escort = ship(left.shipIds[1]!)
      escort.tubes = classOf(world.data, escort.id)!.torpedoes.map(() => 0)
      escort.rounds = classOf(world.data, escort.id)!.main.map((_, index) => (index === 0 ? 1 : 0))
      expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'scuttle' }).ok).toBe(true)
      wait(120)
      return left
    }

    it('has the question put again, with what was tried', () => {
      const left = survive()
      expect(left.disabled!.scuttleAt).toBeUndefined()
      expect(left.disabled!.tries).toMatchObject([{ means: 'guns', failed: true }])
      expect(state.messages.filter(message => message.kind === 'shipDisabled').at(-1)!.detail).toMatch(/^She will not sink\. \d+ rounds/)
      // With nothing left to sink her with, that is refused, and leaving her is not.
      expect(disabledOutlook(state, world, left)!.refused).toMatchObject({ scuttle: expect.any(String) })
      expect(disabledOutlook(state, world, left)!.refused.leave).toBeUndefined()
    })

    it('is left by a staff that has nothing more to sink her with', () => {
      const left = survive()
      wait(60)
      expect(left.shipIds).not.toContain('zuiho')
      expect(behind()!.disabled!.left).toBeDefined()
    })
  })

  describe('left adrift', () => {
    const leave = (): TaskForce => {
      abandon('zuiho')
      wait(5)
      const left = behind()!
      expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'leave' }).ok).toBe(true)
      return behind()!
    }

    it('drifts, takes no orders, and asks nothing more', () => {
      const hulk = leave()
      const { position } = hulk
      const asked = state.messages.filter(message => message.kind === 'shipDisabled').length
      wait(600)
      expect(hulk.position).not.toEqual(position)
      expect(state.messages.filter(message => message.kind === 'shipDisabled')).toHaveLength(asked)
      expect(applyCommand(state, world, 'japan', { type: 'SetRoute', taskForceId: hulk.id, destination: { lat: -4, lon: 155 } })).toMatchObject({ ok: false })
      expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: hulk.id, decisionId: hulk.disabled!.id, choice: 'scuttle' })).toMatchObject({ ok: false })
    })

    it('can be gone back for: ships that join her lie by her, and she can be towed', () => {
      const hulk = leave()
      const other = state.taskForces.find(each => each !== hulk && each !== force)!
      wait(30)
      expect(cannotJoin(state, other, hulk)).toBeUndefined()
      joinTaskForces(state, world, other, hulk)
      wait(5)
      expect(hulk.disabled!.left).toBeUndefined()
      expect(hulk.name).toBe('Zuiho, disabled')
      expect(state.messages.at(-1)!.kind).toBe('shipDisabled')
      expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: hulk.id, decisionId: hulk.disabled!.id, choice: 'tow' })).toEqual({ ok: true })
    })

    it('is fired on by the enemy\'s warships that come on her, to sink her, with no action fought', () => {
      const hulk = leave()
      state.taskForces = [hulk]
      const enemy = benchState(world, 3, state.time, [{ side: 'allies', name: 'Finders', position: AT, heading: 0, speedKnots: 0, ships: ['fletcher', 'nicholas'] }])
      const found = { ...enemy.taskForces[0]!, id: state.nextId++ }
      for (const each of enemy.ships) each.taskForceId = found.id
      state.ships = [...state.ships, ...enemy.ships]
      state.taskForces.push(found)
      state.contacts.push({ id: 98, side: 'allies', taskForceId: hulk.id, level: 'identified', by: 'visual', firstSeen: state.time, lastSeen: state.time, held: true, position: AT, estimate: { count: 1 } } as SimState['contacts'][number])
      updateEngagements(state, world)
      expect(state.engagements).toHaveLength(0)
      wait(5)
      expect(ship('zuiho').damage!.finishing).toMatch(/^Found adrift and sunk by (Fletcher|Nicholas)$/)
      wait(60)
      // A torpedo a look, and then shells, out of the finders' own; and if she is still afloat they go on their way.
      expect(enemy.ships.flatMap(each => each.tubes ?? []).reduce((sum, count) => sum + count, 0)).toBeLessThan(10)
      expect(hulk.disabled!.finders!.shots).toMatchObject([{ means: 'torpedoes', fired: 4 }, { means: 'guns' }])
    })

    it('has her men taken off first, where they are still aboard', () => {
      const { model } = modelOf(world.data, 'zuiho')!
      const damage = ensureDamage(ship('zuiho'), model)
      for (const system of model.systems) if (system.kind === 'boiler') damage.systems[system.index] = 0
      wait(5)
      const left = behind()!
      expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'leave' }).ok).toBe(true)
      wait(25)
      expect(damage.abandoned).toBeUndefined()
      wait(5)
      expect(damage.abandoned).toBeDefined()
      expect(behind()!.shipIds).toEqual(['zuiho'])
    })
  })

  it('is sunk by her own sea valves where nothing by her can fire on her', () => {
    const { model } = modelOf(world.data, 'zuiho')!
    const damage = ensureDamage(ship('zuiho'), model)
    for (const system of model.systems) if (system.kind === 'boiler') damage.systems[system.index] = 0
    force.shipIds = ['zuiho']
    state.taskForces = [force]
    state.human = 'allies'
    state.bases = []
    wait(240)
    expect(ship('zuiho').sunk!.how).toBe('Scuttled by her own crew')
  })

  it('sinks or floats as the hulks of the record did: Akagi soon, and Hornet not for hours', () => {
    const runs = (id: string) => Array.from({ length: 12 }, (_, seed) => runScuttle(world, SCUTTLE_CASES.find(each => each.id === id)!, seed + 1)).filter(run => !run.goneBefore)
    const middle = (id: string): number => runs(id).map(run => run.hours ?? Infinity).sort((a, b) => a - b)[Math.floor(runs(id).length / 2)]!
    expect(middle('akagi')).toBeLessThan(2)
    // Mustin and Anderson ceased fire on her two and a half hours after they began, and she was still afloat.
    expect(middle('hornet')).toBeGreaterThan(2.5)
    expect(runs('hornet').some(run => run.failed > 0)).toBe(true)
  })

  describe('still manned, with no machinery left', () => {
    /** Every boiler she has is destroyed; her fires are out. */
    const wreck = (id: string): void => {
      const { model } = modelOf(world.data, id)!
      const damage = ensureDamage(ship(id), model)
      for (const system of model.systems) if (system.kind === 'boiler') damage.systems[system.index] = 0
    }
    beforeEach(() => {
      state.human = 'allies'
      state.bases = []
    })

    const rabaul = { id: 'rabaul', side: 'japan', oilTons: 0, suppliesTons: 0, shipping: {}, garrison: [] } as unknown as SimState['bases'][number]

    it('has her whole force close round her where another carrier in it can cover her, and is towed out by it', () => {
      state.bases.push(rabaul)
      const count = force.shipIds.length
      wreck('zuiho')
      wait(5)
      expect(behind()!.id).toBe(force.id)
      expect(force.shipIds).toHaveLength(count)
      wait(10)
      expect(force.tows).toMatchObject([{ shipId: 'zuiho', byId: 'kumano' }])
      // A second is parted from them, with ships of her own.
      wreck('shokaku')
      wait(5)
      const second = state.taskForces.find(each => each.shipIds.includes('shokaku'))!
      expect(second.disabled?.shipId).toBe('shokaku')
      expect(second.id).not.toBe(force.id)
      expect(second.shipIds.length).toBeGreaterThan(1)
      expect(force.shipIds).toEqual(expect.arrayContaining(['zuiho', 'kumano']))
    })

    it('keeps the ship that can tow her where the force has a landing to see to or no carrier to cover her', () => {
      state.bases.push(rabaul)
      force.mission = { kind: 'reinforce', base: 'rabaul', home: 'rabaul' }
      wreck('zuiho')
      disabledShips(state, world)
      expect(behind()!.id).not.toBe(force.id)
      expect(behind()!.shipIds).toEqual(expect.arrayContaining(['zuiho', 'kumano']))
      expect(force.shipIds).toContain('shokaku')
    })

    it('has her destroyers only with his carriers about, as at Midway', () => {
      state.bases.push(rabaul, { ...rabaul, id: 'buin', side: 'allies' })
      state.contacts.push({ id: 999, side: 'japan', taskForceId: 998, level: 'identified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position: { lat: AT.lat - 3, lon: AT.lon + 2 }, estimate: { count: 3, types: { fleetCarrier: 1 } } } as SimState['contacts'][number])
      wreck('zuiho')
      disabledShips(state, world)
      expect(behind()!.id).not.toBe(force.id)
      expect(behind()!.shipIds).not.toContain('kumano')
    })

    it('is given up after an hour where no tow could bring her in', () => {
      wreck('zuiho')
      wait(50)
      expect(ship('zuiho').damage!.abandoned).toBeUndefined()
      wait(360)
      expect(ship('zuiho').sunk!.how).toMatch(/^Scuttled by /)
    })

    it('is stood by while what is only smoked out may come back', () => {
      const { model } = modelOf(world.data, 'zuiho')!
      const damage = ensureDamage(ship('zuiho'), model)
      damage.smokedOut = model.systems.filter(system => system.kind === 'boiler').map(system => system.compartment)
      wait(180)
      expect(ship('zuiho').sunk).toBeUndefined()
      expect(damage.abandoned).toBeUndefined()
    })

    it('is not taken in tow while she burns, manned or not', () => {
      wreck('zuiho')
      ship('zuiho').damage!.fire.fill(0.6)
      wait(5)
      const left = state.taskForces.find(each => each.shipIds.includes('zuiho'))!
      expect(staffChoice(state, world, left, ship('zuiho'), left.disabled!)).not.toBe('tow')
      state.human = 'japan'
      expect(applyCommand(state, world, 'japan', { type: 'DecideDisabledShip', taskForceId: left.id, decisionId: left.disabled!.id, choice: 'tow' })).toMatchObject({ ok: false })
    })

    it('is let go by a staff that has her in tow once she is burnt out as well, and towed on while she is not', () => {
      state.bases.push({ id: 'rabaul', side: 'japan', oilTons: 50000, suppliesTons: 50000, shipping: {}, garrison: [] } as unknown as SimState['bases'][number])
      const towed = (): boolean => state.taskForces.some(each => each.tows?.some(tow => tow.shipId === 'zuiho'))
      wreck('zuiho')
      wait(60)
      expect(towed()).toBe(true)
      const { model } = modelOf(world.data, 'zuiho')!
      const damage = ship('zuiho').damage!
      for (const compartment of model.compartments) if (compartment.kind === 'hangar') damage.burnt[compartment.index] = 1
      expect(gutted(model, damage)).toBe(true)
      // Shokaku covers her still.
      wait(5)
      expect(towed()).toBe(true)
      state.taskForces = state.taskForces.filter(each => !each.shipIds.includes('shokaku'))
      wait(5)
      expect(towed()).toBe(false)
    })

    it('is towed from under enemy airfields with a carrier of her own side to cover her, but not with the enemy\'s about', () => {
      state.bases.push({ id: 'rabaul', side: 'japan', oilTons: 0, suppliesTons: 0, shipping: {}, garrison: [] } as unknown as SimState['bases'][number], { id: 'buin', side: 'allies', oilTons: 0, suppliesTons: 0, shipping: {}, garrison: [] } as unknown as SimState['bases'][number])
      wreck('zuiho')
      wait(10)
      const left = state.taskForces.find(each => each.shipIds.includes('zuiho'))!
      const hull = ship('zuiho')
      expect(staffChoice(state, world, left, hull, left.disabled!)).toBe('tow')
      state.contacts.push({ id: 999, side: 'japan', taskForceId: 998, level: 'identified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position: { lat: AT.lat - 3, lon: AT.lon + 2 }, estimate: { count: 3, types: { fleetCarrier: 1 } } } as SimState['contacts'][number])
      expect(staffChoice(state, world, left, hull, left.disabled!)).toBe('standBy')
    })
  })

  it('is let go once she can steam again', () => {
    abandon('zuiho')
    wait(5)
    delete ship('zuiho').damage!.abandoned
    wait(5)
    expect(behind()).toBeUndefined()
  })
})
