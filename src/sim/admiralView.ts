import type { SimTime } from './core/clock.ts'
import type { AdmiralRank, Navy } from './data/schema.ts'
import { shipRecord } from './data/ships.ts'
import { shipsById } from './logistics/fuel.ts'
import type { SimState, World } from './state.ts'
import { type ActionRecord, type AdmiralState, type Directive, type Doctrine, RELIEVED_SECONDS, ashoreBase, cannotCommand, commanderOf, directiveUnder, doctrineFor } from './unit/admiral.ts'
import { type FleetOrders, type FleetState, fleetHeldBy, fleetOf, fleetOrdersFor } from './unit/fleet.ts'
import { cannotCommandFleet } from './unit/fleetCommand.ts'
import type { Side } from './unit/taskForce.ts'

/**
 * What a side sees of its own admirals (`doc/admirals.md`): never the enemy's. Ships are given by name as well as
 * id, and the enemy's ships on an admiral's record by name only where his side knew which she was.
 */

/** Where an admiral is. One per line, in name order. */
export type AdmiralStatus =
  | 'ashore'
  | 'command'
  | 'killed'
  | 'leave'
  | 'port'
  | 'relieved'
  | 'second'
  | 'travelling'

export interface AdmiralView {
  id: string
  name: string
  navy: Navy
  rank: AdmiralRank
  rankSince: SimTime
  status: AdmiralStatus
  /** The task force his flag flies in, at sea. */
  taskForceId?: number
  taskForceName?: string
  flagshipId?: string
  flagshipName?: string
  /** Where his flagship lies, when she is in port. */
  baseId?: string
  /** On his way to a new post: the ship he is to hoist his flag in and her force, or the base he is to fly it ashore at, and when he gets there. */
  travel?: { to: string; taskForceName?: string; ashore: boolean; arrives: SimTime }
  /** With no flagship, the base he is ashore at, and whether his flag flies there. */
  ashore?: { baseId: string; baseName: string; flag: boolean }
  aviator: boolean
  traits: { aggression: number; prudence: number; nerve: number }
  strain: number
  directive: Directive
  /** The fleet he commands, is to take over, or is next in turn for; and the one his task force is in, which may be another. */
  fleet?: { id: number; name: string; role: 'acting' | 'commander' | 'incoming' | 'next' | 'under' }
  /** The fleet's orders that stand in place of his own posture, risk and objectives, and whose they are; his own are kept in `directive`. */
  fleetOrders?: FleetOrders & { fleetId: number; fleetName: string }
  /** What his traits and directive, under his fleet's orders, make of the staff's doctrine just now. */
  doctrine: Doctrine
  leave?: { until?: SimTime; why: string }
  relieved?: SimTime
  /** When he can next be given a command, if he was relieved lately. */
  availableFrom?: SimTime
  killed?: { time: SimTime; how: string }
  /** Why he can't be given a command now, if he can't. */
  cannotCommand?: string
  /** Why he can't be given a fleet now, if he can't. */
  cannotCommandFleet?: string
  record: {
    daysAtSea: number
    actions: (Omit<ActionRecord, 'lost' | 'sunk'> & { lost: string[]; sunk: string[] })[]
    shipsLost: string[]
  }
  /** His commands as history had them, for the player to compare. */
  history: { from: string; until?: string; command: string }[]
  sources: string[]
  notes?: string
}

/** The fleet an admiral has to do with, his own command of one before the one his force is in. */
function fleetPlace(state: SimState, admiral: AdmiralState, under: FleetState | undefined): Pick<AdmiralView, 'fleet'> {
  const held = fleetHeldBy(state, admiral.id)
  if (held) return { fleet: { id: held.id, name: held.name, role: held.incoming === admiral.id ? 'incoming' : held.commander?.acting ? 'acting' : 'commander' } }
  const next = state.fleets.find(fleet => fleet.next?.admiral === admiral.id)
  if (next) return { fleet: { id: next.id, name: next.name, role: 'next' } }
  return under ? { fleet: { id: under.id, name: under.name, role: 'under' } } : {}
}

/** The side's own admirals, the senior first. */
export function admiralViews(state: SimState, world: World, side: Side): AdmiralView[] {
  const ships = shipsById(state)
  const name = (id: string): string => shipRecord(world.data, id)?.name ?? id
  const views: AdmiralView[] = []
  for (const admiral of state.admirals) {
    if (admiral.side !== side) continue
    const record = world.data.admirals[admiral.id]
    if (!record) continue
    const flagship = admiral.flagship === undefined ? undefined : ships.get(admiral.flagship)
    const taskForce = flagship?.taskForceId === undefined ? undefined : state.taskForces.find(candidate => candidate.id === flagship.taskForceId)
    const status = statusOf(state, admiral, taskForce !== undefined && commanderOf(state, taskForce) === admiral, taskForce !== undefined, flagship?.base !== undefined)
    const cannot = cannotCommand(state, world, admiral)
    const cannotFleet = cannotCommandFleet(state, admiral)
    const under = taskForce && fleetOf(state, taskForce)
    const orders = taskForce && fleetOrdersFor(state, taskForce)
    views.push({
      id: admiral.id,
      name: record.name,
      navy: record.navy,
      rank: admiral.rank,
      rankSince: admiral.rankSince,
      status,
      ...(taskForce && { taskForceId: taskForce.id, taskForceName: taskForce.name }),
      ...(flagship && { flagshipId: flagship.id, flagshipName: name(flagship.id) }),
      ...(flagship?.base !== undefined && { baseId: flagship.base }),
      ...(admiral.travel && { travel: travelView(state, world, admiral.travel) }),
      ...(!admiral.killed && !admiral.leave && !admiral.travel && admiral.flagship === undefined && ashoreView(state, world, admiral)),
      aviator: record.aviator,
      traits: { ...record.traits },
      strain: admiral.strain,
      directive: { ...admiral.directive, objectives: [...admiral.directive.objectives] },
      ...fleetPlace(state, admiral, under),
      ...(orders && under && { fleetOrders: { ...orders, objectives: [...orders.objectives], fleetId: under.id, fleetName: under.name } }),
      doctrine: doctrineFor(record, { directive: directiveUnder(orders, admiral.directive), strain: admiral.strain }),
      ...(admiral.leave && { leave: { ...admiral.leave } }),
      ...(admiral.relieved !== undefined && { relieved: admiral.relieved, availableFrom: admiral.relieved + RELIEVED_SECONDS }),
      ...(admiral.killed && { killed: { ...admiral.killed } }),
      ...(cannot !== undefined && { cannotCommand: cannot }),
      ...(cannotFleet !== undefined && { cannotCommandFleet: cannotFleet }),
      record: {
        daysAtSea: admiral.record.daysAtSea,
        actions: admiral.record.actions.map(action => ({
          engagementId: action.engagementId,
          from: action.from,
          ...(action.until !== undefined && { until: action.until }),
          position: { ...action.position },
          taskForceName: action.taskForceName,
          lost: action.lost.map(name),
          sunk: action.sunk.map(each => (each.named ? name(each.shipId) : 'An enemy ship')),
        })),
        shipsLost: admiral.record.shipsLost.map(name),
      },
      history: record.commands.map(command => ({ from: command.from, ...(command.until !== undefined && { until: command.until }), command: command.command })),
      sources: [...record.sources],
      ...(record.notes !== undefined && { notes: record.notes }),
    })
  }
  const order: Record<AdmiralStatus, number> = { command: 0, second: 1, travelling: 2, port: 3, ashore: 4, leave: 5, relieved: 6, killed: 7 }
  const grade: Record<AdmiralRank, number> = { admiral: 0, viceAdmiral: 1, rearAdmiral: 2 }
  return views.sort((a, b) => order[a.status] - order[b.status] || grade[a.rank] - grade[b.rank] || a.rankSince - b.rankSince || a.id.localeCompare(b.id))
}

function travelView(state: SimState, world: World, travel: NonNullable<AdmiralState['travel']>): NonNullable<AdmiralView['travel']> {
  if ('base' in travel) return { to: (world.data.bases[travel.base]?.name ?? travel.base).replace(/ \(.*/, ''), ashore: true, arrives: travel.arrives }
  const ship = shipsById(state).get(travel.flagship)
  const taskForce = ship?.taskForceId === undefined ? undefined : state.taskForces.find(candidate => candidate.id === ship.taskForceId)
  return { to: shipRecord(world.data, travel.flagship)?.name ?? travel.flagship, ...(taskForce && { taskForceName: taskForce.name }), ashore: false, arrives: travel.arrives }
}

function ashoreView(state: SimState, world: World, admiral: AdmiralState): Pick<AdmiralView, 'ashore'> {
  const base = ashoreBase(state, world, admiral)
  return base === undefined ? {} : { ashore: { baseId: base, baseName: (world.data.bases[base]?.name ?? base).replace(/ \(.*/, ''), flag: admiral.ashore?.base === base && admiral.ashore.flag === true } }
}

function statusOf(state: SimState, admiral: AdmiralState, commands: boolean, atSea: boolean, inPort: boolean): AdmiralStatus {
  if (admiral.killed) return 'killed'
  if (admiral.leave) return 'leave'
  if (admiral.travel) return 'travelling'
  if (admiral.relieved !== undefined && state.time - admiral.relieved < RELIEVED_SECONDS) return 'relieved'
  if (atSea) return commands ? 'command' : 'second'
  return inPort ? 'port' : 'ashore'
}
