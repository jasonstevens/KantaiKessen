import { timeOfDate } from '../data/check.ts'
import type { GameData, ShipRecord } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { addAirGroup, addFloatplanesTo } from '../war/scenario.ts'
import { fillMagazines } from './supply.ts'
import { pressed } from '../land/targets.ts'

/**
 * Rebuilds (`doc/simulation/logistics.md`, "Rebuilds as an order"). A ship's record lists the classes she could be
 * rebuilt as, each open from a day, taking so long, at the yards named. It is an order, never forced: she must lie
 * at one of the yards, can't sail while in hand, and comes out as the new class. Once begun it can't be cancelled.
 *
 * A war keeps which ships have been rebuilt (`state.rebuilt`). The data is shared by every war, so a rebuilt ship's
 * record there is swapped for one of her new class while her war is the one being run: `syncRebuilds` does it at
 * each way into the simulation (a tick, a command, a view), and nothing else need know a ship can change class.
 */

type Rebuild = NonNullable<ShipRecord['rebuilds']>[number]

const DAY = 86400
const swapped = new WeakMap<GameData, { of: SimState['rebuilt']; records: Map<string, ShipRecord> }>()

/** Makes the data's records those of this war: each rebuilt ship under her new class and name. */
export function syncRebuilds(state: SimState, world: World): void {
  const { data } = world
  let now = swapped.get(data)
  if (now?.of === state.rebuilt) return
  if (!now) swapped.set(data, (now = { of: undefined, records: new Map() }))
  for (const [id, record] of now.records) data.ships[id] = record
  now.records.clear()
  now.of = state.rebuilt
  for (const [id, classId] of Object.entries(state.rebuilt ?? {})) {
    const record = data.ships[id]
    if (!record) continue
    now.records.set(id, record)
    const line = record.rebuilds?.find(each => each.class === classId)
    data.ships[id] = { ...record, class: classId, ...(line?.name !== undefined && { name: line.name }) }
  }
}

/** A ship's record as it is written, whatever the war being run has made of her. */
export function writtenRecord(data: GameData, shipId: string): ShipRecord | undefined {
  return swapped.get(data)?.records.get(shipId) ?? data.ships[shipId]
}

/** The class a ship was of on a day in history: the last of the rebuilds and refits done by then, or else her first. */
export function classInHistory(data: GameData, shipId: string, time: number): string | undefined {
  const record = writtenRecord(data, shipId)
  return [...(record?.rebuilds ?? []), ...(record?.refits ?? [])].filter(line => rebuiltBy(line) <= time).at(-1)?.class ?? record?.class
}

/** When a rebuild was finished in history: a war that opens after it has it done. */
export function rebuiltBy(line: Pick<Rebuild, 'from' | 'days'>): number {
  return timeOfDate(line.from) + line.days * DAY
}

/** The rebuilds still ahead of a ship: those listed after the class she is now. */
function ahead(data: GameData, ship: ShipState): Rebuild[] {
  const record = data.ships[ship.id]
  const lines = record?.rebuilds ?? []
  return lines.slice(lines.findIndex(line => line.class === record?.class) + 1)
}

/** The rebuilds open to a ship today, whether or not she lies where one can be done. */
export function rebuildsOpen(state: SimState, data: GameData, ship: ShipState): Rebuild[] {
  if (ship.sunk || ship.elsewhere || ship.rebuilding || ship.refitting) return []
  return ahead(data, ship).filter(line => timeOfDate(line.from) <= state.time)
}

/** Why a ship can't be taken in hand for a rebuild now; undefined where she can. */
export function cannotRebuild(state: SimState, data: GameData, ship: ShipState, classId: string): string | undefined {
  if (ship.rebuilding) return 'She is already being rebuilt.'
  const line = rebuildsOpen(state, data, ship).find(each => each.class === classId)
  if (!line) return 'That rebuild is not open to her.'
  if (ship.taskForceId !== undefined || ship.base === undefined) return 'She must be lying in port.'
  if (!line.yards.includes(ship.base)) return `It can be done only at ${line.yards.map(id => data.bases[id]?.name ?? id).join(' or ')}.`
  const base = state.bases.find(each => each.id === ship.base)
  if (!base || base.side !== ship.side || pressed(data, base)) return 'The yard is not hers to use.'
  return undefined
}

/** Takes a ship in hand. Time she was already to spend under repair runs alongside it. */
export function startRebuild(state: SimState, data: GameData, ship: ShipState, classId: string): void {
  const line = (data.ships[ship.id]?.rebuilds ?? []).find(each => each.class === classId)
  if (!line) return
  const until = Math.max(ship.laidUp?.until ?? -Infinity, state.time + line.days * DAY)
  ship.rebuilding = { class: classId, until }
  ship.laidUp = { until, why: `Being rebuilt as ${line.name ?? data.classes[classId]?.name ?? classId}` }
  delete ship.damage
  delete ship.withdraw
}

/** A ship comes out of the yard as her new class: her guns, tubes and aircraft are the new class's, her tanks full. */
export function finishRebuild(state: SimState, world: World, ship: ShipState): void {
  const { data } = world
  const classId = ship.rebuilding?.class
  delete ship.rebuilding
  if (classId === undefined || !data.classes[classId]) return
  state.rebuilt = { ...state.rebuilt, [ship.id]: classId }
  syncRebuilds(state, world)
  delete ship.damage
  fillMagazines(ship)
  ship.fuelTons = data.classes[classId]?.fuel.tons ?? ship.fuelTons
  state.squadrons = state.squadrons.filter(squadron => !('shipId' in squadron.home && squadron.home.shipId === ship.id))
  addFloatplanesTo(state, data, ship)
  addAirGroup(state, data, ship)
  for (const squadron of state.squadrons) squadron.establishment ??= squadron.strength
  const position = ship.base === undefined ? undefined : data.bases[ship.base]?.position
  tell(state, { side: ship.side, kind: 'shipRebuilt', shipId: ship.id, ...(ship.base !== undefined && { baseId: ship.base }), detail: data.classes[classId]?.name ?? classId, ...(position && { position: { ...position } }) })
}

/** The ships whose time in the yard is up come out. */
export function updateRebuilds(state: SimState, world: World): void {
  for (const ship of state.ships) if (ship.rebuilding && ship.rebuilding.until <= state.time && !ship.sunk) finishRebuild(state, world, ship)
}

/**
 * Once a day the staff gives the order for the ships it runs: the other side's, and the player's where they have
 * left "Fleet operations" to it. A ship is taken in hand the first day she lies at one of her yards with a rebuild
 * open, the earliest listed first.
 */
export function dayOfRebuilds(state: SimState, world: World): void {
  const { data } = world
  for (const ship of state.ships) {
    if (ship.side === state.human && !state.staff.operations) continue
    if (ship.taskForceId !== undefined || ship.base === undefined) continue
    const line = rebuildsOpen(state, data, ship)[0]
    if (line && cannotRebuild(state, data, ship, line.class) === undefined) startRebuild(state, data, ship, line.class)
  }
}

/**
 * How a war opens: a ship whose rebuild was finished in history before the day is already her new class, and one
 * the scenario has in hand that day is in the yard and comes out rebuilt.
 */
export function openRebuilds(state: SimState, world: World, inHand: { ship: string; rebuilding?: string | undefined; until: string }[]): void {
  const { data } = world
  for (const ship of state.ships) {
    const done = (data.ships[ship.id]?.rebuilds ?? []).filter(line => rebuiltBy(line) <= state.startTime).at(-1)
    if (done) state.rebuilt = { ...state.rebuilt, [ship.id]: done.class }
  }
  for (const entry of inHand) {
    const ship = state.ships.find(each => each.id === entry.ship)
    if (ship && entry.rebuilding !== undefined) ship.rebuilding = { class: entry.rebuilding, until: timeOfDate(entry.until) }
  }
  syncRebuilds(state, world)
}
