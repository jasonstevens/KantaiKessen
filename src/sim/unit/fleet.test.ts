import { describe, expect, it } from 'vitest'
import { type Command, applyCommand } from '../command.ts'
import { SECONDS_PER_DAY } from '../core/clock.ts'
import { sinkShip } from '../combat/damage.ts'
import type { SimState } from '../state.ts'
import { advanceSeconds } from '../step.ts'
import { buildView } from '../view.ts'
import { createWar } from '../war/scenario.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type AdmiralState, STANDARD_DOCTRINE, commanderOf, doctrineFor, doctrineOf, hourOfAdmirals, travellingTo } from './admiral.ts'
import { type FleetState, TURN_SECONDS } from './fleet.ts'
import { hourOfFleets } from './fleetCommand.ts'
import { characterOrders, hourOfFleetStaff, namesFor, ordersFor } from './fleetStaff.ts'
import type { TaskForce } from './taskForce.ts'

const world = loadWorld()

function war(human: 'allies' | 'japan' = 'allies', scenario = '1941-12-08'): SimState {
  const state = createWar(world, scenario, 3)
  state.squadrons = []
  state.human = human
  return state
}
const order = (state: SimState, command: Command): void => {
  expect(applyCommand(state, world, 'allies', command)).toMatchObject({ ok: true })
}
const refused = (state: SimState, command: Command): string => {
  const result = applyCommand(state, world, 'allies', command)
  return result.ok ? 'Not refused.' : result.reason
}
const admiral = (state: SimState, id: string): AdmiralState => {
  const found = state.admirals.find(each => each.id === id)
  if (!found) throw new Error(`${id} is not in the war.`)
  return found
}
const forceWith = (state: SimState, shipId: string): TaskForce => {
  const found = state.taskForces.find(each => each.shipIds.includes(shipId))
  if (!found) throw new Error(`${shipId} is in no task force.`)
  return found
}
/** A fleet of the Allies' with the named ships' forces in it. */
function fleetOfShips(state: SimState, name: string, ...shipIds: string[]): FleetState {
  order(state, { type: 'FormFleet', name })
  const fleet = state.fleets[state.fleets.length - 1] as FleetState
  for (const id of shipIds) order(state, { type: 'SetTaskForceFleet', taskForceId: forceWith(state, id).id, fleetId: fleet.id })
  return fleet
}
/** Runs the clock on to when an admiral reaches his post, and brings the fleets up to date. */
function arrive(state: SimState, who: AdmiralState): void {
  if (!who.travel) throw new Error(`${who.id} is not travelling.`)
  state.time = Math.ceil(who.travel.arrives / 3600) * 3600
  hourOfAdmirals(state, world)
  hourOfFleets(state, world)
}
/** What is told to a side, by kind. */
const told = (state: SimState, kind: string): string[] => state.messages.filter(message => message.side === state.human && message.kind === kind).map(message => message.detail ?? '')

describe('forming a fleet', () => {
  it('takes any name but one in use, and task forces but not submarines', () => {
    const state = war()
    const fleet = fleetOfShips(state, ' Third Fleet ', 'enterprise')
    expect(fleet.name).toBe('Third Fleet')
    expect(forceWith(state, 'enterprise').fleetId).toBe(fleet.id)
    expect(refused(state, { type: 'FormFleet', name: 'third fleet' })).toBe('You have a fleet of that name.')
    expect(refused(state, { type: 'FormFleet', name: '  ' })).toBe('A fleet needs a name.')
    expect(refused(state, { type: 'SetTaskForceFleet', taskForceId: forceWith(state, 'enterprise').id, fleetId: 999_999 })).toBe('No such fleet.')
    order(state, { type: 'RenameFleet', fleetId: fleet.id, name: 'Fifth Fleet' })
    expect(fleet.name).toBe('Fifth Fleet')
    order(state, { type: 'SetTaskForceFleet', taskForceId: forceWith(state, 'enterprise').id, fleetId: null })
    expect(forceWith(state, 'enterprise').fleetId).toBeUndefined()
  })

  it('is not a side\'s to order when it is the enemy\'s', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    expect(applyCommand(state, world, 'japan', { type: 'RenameFleet', fleetId: fleet.id, name: 'Ours' })).toEqual({ ok: false, reason: 'No such fleet.' })
    expect(applyCommand(state, world, 'japan', { type: 'SetFleetOrders', fleetId: fleet.id, orders: { posture: 'avoid' } })).toEqual({ ok: false, reason: 'No such fleet.' })
  })

  it('keeps a force\'s ships through port, and the ships detached from it at sea', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    const force = forceWith(state, 'enterprise')
    const detached = force.shipIds.filter(id => id !== 'enterprise').slice(0, 2)
    order(state, { type: 'DetachShips', taskForceId: force.id, shipIds: detached, name: 'Detached' })
    expect(forceWith(state, detached[0] as string).fleetId).toBe(fleet.id)
    force.position = { ...(world.data.bases['pearl-harbor']?.position as TaskForce['position']) }
    order(state, { type: 'EnterPort', taskForceId: force.id, base: 'pearl-harbor' })
    expect(fleet.inPort).toContain('enterprise')
    for (const ship of state.ships) if (ship.id === 'enterprise') delete ship.laidUp
    order(state, { type: 'FormTaskForce', base: 'pearl-harbor', shipIds: ['enterprise'], name: 'Out again' })
    expect(forceWith(state, 'enterprise').fleetId).toBe(fleet.id)
    expect(fleet.inPort).not.toContain('enterprise')
  })
})

describe('a fleet commander\'s orders', () => {
  it('come down to a task force in posture, risk and objectives, and leave its admiral his temperament and standing orders', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise', 'lexington')
    const force = forceWith(state, 'enterprise')
    const halsey = admiral(state, 'halsey')
    expect(commanderOf(state, force)).toBe(halsey)
    order(state, { type: 'SetDirective', admiralId: 'halsey', directive: { posture: 'seek', risk: 'high', objectives: ['transports'], breakOff: 'beaten', damageAccepted: 'light', nightAction: 'avoid' } })
    const own = doctrineOf(state, world, force)
    order(state, { type: 'SetFleetOrders', fleetId: fleet.id, orders: { posture: 'avoid', risk: 'low', objectives: ['carriers', 'warships'] } })
    // With nobody in command of the fleet its orders come from no one.
    expect(doctrineOf(state, world, force)).toEqual(own)
    fleet.commander = { admiral: 'fletcher', since: state.time }
    const record = world.data.admirals.halsey as NonNullable<(typeof world.data.admirals)[string]>
    const under = doctrineOf(state, world, force)
    expect(under).toEqual(doctrineFor(record, { directive: { ...halsey.directive, posture: 'avoid', risk: 'low', objectives: ['carriers', 'warships'] }, strain: halsey.strain }))
    expect(under.damageLimit).toBe(0.2)
    expect(under.night).toBe('avoid')
    // His own directive is kept, shown beside the fleet's, and stands again out of the fleet.
    expect(halsey.directive).toMatchObject({ posture: 'seek', risk: 'high', objectives: ['transports'] })
    const shown = buildView(state, world, 'allies').admirals.find(each => each.id === 'halsey')
    expect(shown?.directive.posture).toBe('seek')
    expect(shown?.fleetOrders).toMatchObject({ posture: 'avoid', fleetName: 'Third Fleet' })
    expect(shown?.doctrine).toEqual(under)
    order(state, { type: 'SetTaskForceFleet', taskForceId: force.id, fleetId: null })
    expect(doctrineOf(state, world, force)).toEqual(own)
  })

  it('come down to a task force with no flag officer over the staff\'s doctrine', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    const force = forceWith(state, 'enterprise')
    state.admirals = state.admirals.filter(each => each.flagship === undefined || !force.shipIds.includes(each.flagship))
    fleet.commander = { admiral: 'fletcher', since: state.time }
    expect(doctrineOf(state, world, force)).toEqual(STANDARD_DOCTRINE)
    order(state, { type: 'SetFleetOrders', fleetId: fleet.id, orders: { posture: 'avoid', objectives: ['carriers'] } })
    expect(doctrineOf(state, world, force).retireRatio).toBeGreaterThan(STANDARD_DOCTRINE.retireRatio)
    expect(doctrineOf(state, world, force).objectives).toEqual(['carriers'])
    expect(refused(state, { type: 'SetFleetOrders', fleetId: fleet.id, orders: { objectives: ['carriers', 'carriers'] } })).toMatch(/^Each objective once/)
  })
})

describe('command of a fleet', () => {
  it('has a man sent to it hoist his flag in its heaviest warship, and leaves that force to its own admiral', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    const force = forceWith(state, 'enterprise')
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: 'fletcher' })
    const fletcher = admiral(state, 'fletcher')
    expect(fleet.commander).toBeUndefined()
    expect(fleet.incoming).toBe('fletcher')
    // He is not on his way to command the task force itself.
    expect(travellingTo(state, force)).toEqual([])
    arrive(state, fletcher)
    expect(fleet.commander).toEqual({ admiral: 'fletcher', since: state.time })
    expect(force.shipIds).toContain(fletcher.flagship)
    expect(commanderOf(state, force)?.id).toBe('halsey')
    expect(refused(state, { type: 'AssignAdmiral', admiralId: 'fletcher', taskForceId: force.id })).toBe('He commands Third Fleet.')
    // A new man for the task force leaves the fleet's flag flying in it.
    const other = state.admirals.find(each => each.side === 'allies' && each.flagship === undefined && !each.travel && !each.leave && !each.ashore?.flag) as AdmiralState
    order(state, { type: 'AssignAdmiral', admiralId: other.id, taskForceId: force.id })
    expect(fletcher.flagship).toBeDefined()
    expect(admiral(state, 'halsey').flagship).toBeUndefined()
  })

  it('can be held from ashore', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    const free = state.admirals.find(each => each.side === 'allies' && each.flagship === undefined && !each.leave) as AdmiralState
    free.ashore = { base: 'pearl-harbor' }
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: free.id, flag: { baseId: 'pearl-harbor' } })
    expect(fleet.commander?.admiral).toBe(free.id)
    expect(free.ashore).toEqual({ base: 'pearl-harbor', flag: true })
    // Disbanded, it leaves him free.
    order(state, { type: 'DisbandFleet', fleetId: fleet.id })
    expect(state.fleets).toEqual([])
    expect(forceWith(state, 'enterprise').fleetId).toBeUndefined()
    expect(free.ashore).toEqual({ base: 'pearl-harbor' })
  })

  it('passes in turn, the same ships under the other name, the man relieved next in turn', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: 'halsey' })
    expect(fleet.commander?.admiral).toBe('halsey')
    order(state, { type: 'SetNextInTurn', fleetId: fleet.id, next: { admiralId: 'fletcher', name: 'Fifth Fleet' } })
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: 'fletcher' })
    // Until he comes aboard the man in office has it.
    expect(fleet.commander?.admiral).toBe('halsey')
    arrive(state, admiral(state, 'fletcher'))
    expect(fleet.name).toBe('Fifth Fleet')
    expect(fleet.commander?.admiral).toBe('fletcher')
    expect(fleet.next).toEqual({ admiral: 'halsey', name: 'Third Fleet' })
    expect(admiral(state, 'halsey').flagship).toBeUndefined()
    expect(told(state, 'admiral').some(each => each.includes('it is now Fifth Fleet'))).toBe(true)
  })

  it('passes to the senior flag officer in the fleet when its commander is lost, his orders standing', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise', 'lexington')
    order(state, { type: 'SetFleetOrders', fleetId: fleet.id, orders: { posture: 'seek' } })
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: 'halsey' })
    order(state, { type: 'RelieveAdmiral', admiralId: 'halsey' })
    expect(fleet.commander).toMatchObject({ acting: true })
    const acting = admiral(state, fleet.commander?.admiral as string)
    expect(acting.flagship).toBeDefined()
    expect(fleet.orders.posture).toBe('seek')
    // He is still his own force's admiral, and can be confirmed where he is.
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: acting.id })
    expect(fleet.commander).toEqual({ admiral: acting.id, since: state.time })
    // With no flag officer left in it, it has no commander, and its orders are nobody's.
    for (const each of state.admirals) if (each.side === 'allies') each.killed = { time: state.time, how: 'A test' }
    hourOfFleets(state, world)
    expect(fleet.commander).toBeUndefined()
    expect(told(state, 'admiral').at(-1)).toContain('their own directives')
  })

  it('outlives the loss of the ship his flag flew in', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise', 'lexington')
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: 'halsey' })
    const ship = state.ships.find(each => each.id === 'enterprise')
    if (!ship) throw new Error('No Enterprise.')
    sinkShip({ state, world }, ship, 'A test')
    hourOfFleets(state, world)
    // Killed or not, somebody has the fleet.
    expect(fleet.commander).toBeDefined()
    if (admiral(state, 'halsey').killed) expect(fleet.commander?.acting).toBe(true)
    else expect(fleet.commander?.admiral).toBe('halsey')
  })
})

describe('the turn', () => {
  it('is said to be up once, and never changes the player\'s commander', () => {
    const state = war()
    const fleet = fleetOfShips(state, 'Third Fleet', 'enterprise')
    order(state, { type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: 'halsey' })
    order(state, { type: 'SetNextInTurn', fleetId: fleet.id, next: { admiralId: 'fletcher', name: 'Fifth Fleet' } })
    state.time += TURN_SECONDS - 3600
    hourOfFleets(state, world)
    expect(told(state, 'rotationDue')).toEqual([])
    expect(buildView(state, world, 'allies').fleets[0]?.commander?.due).toBe(false)
    state.time += 3600
    for (let hour = 0; hour < 48; hour++) {
      hourOfFleets(state, world)
      hourOfFleetStaff(state, world)
      state.time += 3600
    }
    expect(told(state, 'rotationDue')).toHaveLength(1)
    expect(told(state, 'rotationDue')[0]).toMatch(/due to be relieved.*next in turn/)
    expect(buildView(state, world, 'allies').fleets[0]?.commander?.due).toBe(true)
    expect(fleet.commander?.admiral).toBe('halsey')
  })
})

describe('the staff\'s fleets', () => {
  /** Two carrier forces of Japan's on operations, and two vice admirals ashore to command them. */
  function carriersOut(human: 'allies' | 'japan'): SimState {
    const state = war(human)
    const carriers = state.taskForces.filter(taskForce => taskForce.side === 'japan' && taskForce.shipIds.some(id => ['fleetCarrier', 'lightCarrier'].includes(world.data.classes[world.data.ships[id]?.class ?? '']?.type ?? '')))
    const force = carriers[0] as TaskForce
    const half = force.shipIds.filter(id => world.data.classes[world.data.ships[id]?.class ?? '']?.type === 'fleetCarrier').slice(0, 2)
    expect(applyCommand(state, world, 'japan', { type: 'DetachShips', taskForceId: force.id, shipIds: half, name: 'Second carrier force' })).toMatchObject({ ok: true })
    // Nothing else is out: the landings the war opens with would take one of the two admirals.
    for (const taskForce of state.taskForces) if (taskForce.opening) delete taskForce.mission
    for (const taskForce of [force, forceWith(state, half[0] as string)]) taskForce.mission = { kind: 'raid', base: 'wake', home: 'kure' }
    for (const id of ['kondo', 'ozawa']) {
      const each = admiral(state, id)
      delete each.flagship
      each.ashore = { base: 'kure' }
    }
    return state
  }

  it('are formed for the other side, with a commander whose character gives the orders', () => {
    const state = carriersOut('allies')
    hourOfFleetStaff(state, world)
    const fleet = state.fleets.find(each => each.staff === 'striking') as FleetState
    expect(fleet).toMatchObject({ side: 'japan', name: 'First Air Fleet' })
    expect(state.taskForces.filter(taskForce => taskForce.fleetId === fleet.id).length).toBeGreaterThanOrEqual(2)
    // He goes out to its main force, and has the fleet once he is there.
    const id = fleet.incoming as string
    for (let hour = 0; hour < 24 * 4 && !fleet.commander; hour++) {
      state.time += 3600
      hourOfAdmirals(state, world)
      hourOfFleets(state, world)
    }
    hourOfFleetStaff(state, world)
    expect(fleet.commander?.admiral).toBe(id)
    // Japan has the more aircraft in carriers in December 1941, so his character has its way.
    expect(fleet.orders).toEqual(characterOrders(world.data.admirals[id] as NonNullable<(typeof world.data.admirals)[string]>))
    // The player is told and shown nothing of it.
    const view = JSON.stringify(buildView(state, world, 'allies'))
    expect(buildView(state, world, 'allies').fleets).toEqual([])
    expect(view).not.toContain('First Air Fleet')
    expect(view).not.toContain('fleetId')
    // A turn on, the staff changes him, where the player would only be told.
    state.time += TURN_SECONDS
    hourOfFleetStaff(state, world)
    for (let hour = 0; hour < 24 * 4 && fleet.incoming; hour++) {
      state.time += 3600
      hourOfAdmirals(state, world)
      hourOfFleets(state, world)
    }
    expect(fleet.commander?.admiral).not.toBe(id)
    expect(fleet.next?.admiral).toBe(id)
  })

  it('are ordered as their task and strength allow: battle is sought only by carriers that are a match for the enemy\'s', () => {
    const halsey = world.data.admirals['halsey'] as NonNullable<(typeof world.data.admirals)[string]>
    const fletcher = world.data.admirals['fletcher'] as NonNullable<(typeof world.data.admirals)[string]>
    expect(ordersFor('striking', halsey, 900, 450)).toEqual({ posture: 'seek', risk: 'high', objectives: ['carriers'] })
    expect(ordersFor('striking', halsey, 200, 450)).toEqual({ posture: 'hold', risk: 'medium', objectives: ['carriers'] })
    expect(ordersFor('landing', halsey, 900, 450)).toMatchObject({ posture: 'hold', risk: 'medium' })
    expect(ordersFor('landing', fletcher, 900, 450)).toMatchObject({ posture: 'hold', risk: 'low' })
  })

  it('go by names in use on the day, and a plain description before there were any', () => {
    const on = (day: string): number => Date.parse(`${day}T12:00:00Z`) / 1000
    expect(namesFor('allies', 'striking', on('1943-03-14'))).toEqual(['Carrier forces'])
    expect(namesFor('allies', 'striking', on('1943-03-15'))).toEqual(['Third Fleet'])
    expect(namesFor('allies', 'striking', on('1944-04-26'))).toEqual(['Third Fleet', 'Fifth Fleet'])
    expect(namesFor('allies', 'landing', on('1942-08-07'))).toEqual(['Landing and covering forces'])
    expect(namesFor('allies', 'landing', on('1943-03-15'))).toEqual(['Seventh Fleet'])
    expect(namesFor('japan', 'striking', on('1942-06-08'))).toEqual(['First Air Fleet'])
    expect(namesFor('japan', 'striking', on('1942-07-14'))).toEqual(['Third Fleet'])
    // One in being takes the new name on the day.
    const state = carriersOut('allies')
    hourOfFleetStaff(state, world)
    const fleet = state.fleets.find(each => each.staff === 'striking') as FleetState
    state.time = on('1942-07-14')
    hourOfFleetStaff(state, world)
    expect(fleet.name).toBe('Third Fleet')
  })

  it('have their commander at sea in the main force, in a ship fit for him, and the force\'s own admiral still commanding it', () => {
    const state = carriersOut('allies')
    hourOfFleetStaff(state, world)
    for (let hour = 0; hour < 24 * 4; hour++) {
      hourOfAdmirals(state, world)
      hourOfFleets(state, world)
      hourOfFleetStaff(state, world)
      state.time += 3600
    }
    const fleet = state.fleets.find(each => each.staff === 'striking') as FleetState
    const office = admiral(state, fleet.commander?.admiral as string)
    expect(fleet.incoming).toBeUndefined()
    expect(['fleetCarrier', 'lightCarrier', 'battleship', 'battlecruiser', 'heavyCruiser']).toContain(world.data.classes[world.data.ships[office.flagship as string]?.class ?? '']?.type)
    const force = forceWith(state, office.flagship as string)
    expect(force.fleetId).toBe(fleet.id)
    if (commanderOf(state, force) !== office) expect(state.admirals.filter(each => each.flagship !== undefined && force.shipIds.includes(each.flagship)).length).toBeGreaterThan(1)
  })

  it('are never formed for the player', () => {
    const state = carriersOut('japan')
    state.staff.operations = true
    hourOfFleetStaff(state, world)
    expect(state.fleets.filter(fleet => fleet.side === 'japan')).toEqual([])
  })
})

describe('a war with no fleets', () => {
  it('fights every task force by the doctrine it had without them', () => {
    const state = war()
    for (const taskForce of state.taskForces) {
      const commander = commanderOf(state, taskForce)
      const record = commander && world.data.admirals[commander.id]
      expect(doctrineOf(state, world, taskForce)).toEqual(commander && record ? doctrineFor(record, commander) : STANDARD_DOCTRINE)
    }
  })

  it('is the same war as one with a fleet that has no commander', () => {
    const without = war()
    const idle = war()
    // Formed outside the clock, so neither its number nor its order is in the war.
    idle.fleets.push({ id: -1, side: 'allies', name: 'Third Fleet', orders: { posture: 'avoid', risk: 'low', objectives: ['transports'] }, inPort: [] })
    for (const taskForce of idle.taskForces) if (taskForce.side === 'allies') taskForce.fleetId = -1
    const bare = (state: SimState): string => JSON.stringify({ ...state, fleets: [] }, (key, value: unknown) => (key === 'fleetId' ? undefined : value))
    advanceSeconds(without, world, 3 * SECONDS_PER_DAY)
    advanceSeconds(idle, world, 3 * SECONDS_PER_DAY)
    expect(without.fleets.filter(fleet => fleet.side === 'allies')).toEqual([])
    expect(bare(idle)).toBe(bare(without))
  })
})
