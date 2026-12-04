import type { SimTime } from './core/clock.ts'
import type { Navy, ShipType } from './data/schema.ts'
import type { ShipState, SimState, World } from './state.ts'
import type { Side, TaskForce } from './unit/taskForce.ts'
import type { Position } from './world/geometry.ts'

/** A ship as its own side sees it. */
export interface ShipView {
  id: string
  name: string
  className: string
  type: ShipType
  navy: Navy
  /** Unable to sail until this time, and why. */
  laidUp?: { until: SimTime; why: string }
}

export interface TaskForceView extends TaskForce {
  ships: ShipView[]
}

/** A base. Both sides know where the bases are and who holds them; only the holder sees the ships in it. */
export interface BaseView {
  id: string
  name: string
  position: Position
  side: Side
  /** The viewing side's ships lying there, those laid up among them. Empty at the enemy's bases. */
  ships: ShipView[]
}

/** A ship of the viewing side still outside the theatre. */
export interface ExpectedShip extends ShipView {
  where: string
  arrives?: { time: SimTime; base: string }
}

/** What one side may see of the war. The interface and the AI get this, never the state. */
export interface SideView {
  side: Side
  scenario: string | undefined
  startTime: SimTime
  time: SimTime
  taskForces: TaskForceView[]
  bases: BaseView[]
  expected: ExpectedShip[]
}

function shipView(world: World, ship: ShipState): ShipView | undefined {
  const record = world.data.ships[ship.id]
  const shipClass = record && world.data.classes[record.class]
  if (!record || !shipClass) return undefined
  return { id: ship.id, name: record.name, className: shipClass.name, type: shipClass.type, navy: record.navy, ...(ship.laidUp && { laidUp: { ...ship.laidUp } }) }
}

/** Builds a side's view: its own forces, and every base. Contacts on the enemy's join it with detection. */
export function buildView(state: SimState, world: World, side: Side): SideView {
  const own = state.ships.filter(ship => ship.side === side)
  const views = new Map<string, ShipView>()
  for (const ship of own) {
    const view = shipView(world, ship)
    if (view) views.set(ship.id, view)
  }
  const expected: ExpectedShip[] = []
  for (const ship of own) {
    const view = views.get(ship.id)
    if (view && ship.elsewhere) expected.push({ ...view, where: ship.elsewhere.where, ...(ship.elsewhere.arrives && { arrives: { ...ship.elsewhere.arrives } }) })
  }
  return {
    side,
    scenario: state.scenario,
    startTime: state.startTime,
    time: state.time,
    taskForces: state.taskForces.filter(taskForce => taskForce.side === side).map(taskForce => ({
      ...taskForce,
      position: { ...taskForce.position },
      shipIds: [...taskForce.shipIds],
      route: taskForce.route.map(waypoint => ({ ...waypoint })),
      ships: taskForce.shipIds.flatMap(id => views.get(id) ?? []),
    })),
    bases: state.bases.flatMap(base => {
      const record = world.data.bases[base.id]
      if (!record) return []
      return [{
        id: base.id,
        name: record.name,
        position: { ...record.position },
        side: base.side,
        ships: base.side === side ? own.filter(ship => ship.base === base.id).flatMap(ship => views.get(ship.id) ?? []) : [],
      }]
    }),
    expected,
  }
}
