import { timeOfDate } from '../data/check.ts'
import { recordNow, repairsAs } from '../data/ports.ts'
import type { GameData, ShipRecord } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import type { ShipState, SimState, World } from '../state.ts'
import { addAirGroup, addFloatplanesTo } from '../war/scenario.ts'
import { syncRebuilds } from './rebuild.ts'
import { fillMagazines } from './supply.ts'
import { pressed } from '../land/targets.ts'

/**
 * Minor refits (`doc/simulation/logistics.md`, "Minor refits"). A ship's record lists the fits she took in history,
 * each a class of its own, open from a day and taking so many days. Unlike a rebuild it is not an order: a ship
 * lying at any of her side's bases with a yard on or after the day is taken in hand, unless her side has put it off
 * until she next sails. She can't sail while in hand, and comes out as the new class.
 *
 * A refitted ship is kept in the war's `rebuilt` with the rebuilt ones, so `syncRebuilds` gives her the new class's
 * record and nothing else need know.
 */

type Refit = NonNullable<ShipRecord['refits']>[number]

const DAY = 86400

/** The refit due to a ship: the class she becomes and how long it takes. */
export interface RefitDue {
  class: string
  days: number
}

/** When a refit was finished in history: a war that opens after it has it done. */
export function refittedBy(line: Refit): number {
  return timeOfDate(line.from) + line.days * DAY
}

/** The refits still ahead of a ship: those listed after the class she is now. */
function ahead(data: GameData, ship: ShipState): Refit[] {
  const record = data.ships[ship.id]
  const lines = record?.refits ?? []
  return lines.slice(lines.findIndex(line => line.class === record?.class) + 1)
}

/**
 * The refit due to a ship today, if any. Where she has let two or more come open (put off, or at sea), she takes
 * the latest, which is her whole fit, for the days of them all together.
 */
export function refitDue(state: SimState, data: GameData, ship: ShipState): RefitDue | undefined {
  if (ship.sunk || ship.elsewhere || ship.rebuilding || ship.refitting) return undefined
  const open = ahead(data, ship).filter(line => timeOfDate(line.from) <= state.time)
  const last = open.at(-1)
  return last && { class: last.class, days: open.reduce((sum, line) => sum + line.days, 0) }
}

/** Whether a ship lies in port at one of her side's bases with a yard: a fleet base (`supply.ts`, `repairDays`), not besieged. */
export function atYard(state: SimState, data: GameData, ship: ShipState): boolean {
  if (ship.taskForceId !== undefined || ship.base === undefined) return false
  const base = state.bases.find(each => each.id === ship.base)
  const record = data.bases[ship.base]
  return record !== undefined && base !== undefined && base.side === ship.side && repairsAs(recordNow(record, base, state.time)) === 'fleetBase' && !pressed(data, base)
}

/** Takes a ship in hand for her refit. Time she was already to spend under repair runs alongside it. */
export function startRefit(state: SimState, data: GameData, ship: ShipState, due: RefitDue): void {
  const until = Math.max(ship.laidUp?.until ?? -Infinity, state.time + due.days * DAY)
  ship.refitting = { class: due.class, until, ...(ship.laidUp && { laidUp: { ...ship.laidUp } }) }
  ship.laidUp = { until, why: `In refit as ${data.classes[due.class]?.name ?? due.class}` }
  delete ship.withdraw
}

/**
 * Puts a ship's refit off until she next sails from port, or takes the putting off back. One in hand comes out of
 * the yard as she was, laid up only for what laid her up before.
 */
export function deferRefit(state: SimState, ship: ShipState, defer: boolean): void {
  if (!defer) {
    delete ship.refitDeferred
    return
  }
  ship.refitDeferred = true
  const before = ship.refitting?.laidUp
  if (!ship.refitting) return
  delete ship.refitting
  if (before && before.until > state.time) ship.laidUp = before
  else delete ship.laidUp
}

/** A ship comes out of the yard as her new class: its guns, tubes and aircraft, her magazines filled for them. */
export function finishRefit(state: SimState, world: World, ship: ShipState): void {
  const { data } = world
  const classId = ship.refitting?.class
  delete ship.refitting
  if (classId === undefined || !data.classes[classId]) return
  const before = data.classes[data.ships[ship.id]?.class ?? '']
  state.rebuilt = { ...state.rebuilt, [ship.id]: classId }
  syncRebuilds(state, world)
  const after = data.classes[classId]
  delete ship.damage
  fillMagazines(ship)
  // Her tanks are as she had them, where the new fit holds as much.
  ship.fuelTons = Math.min(ship.fuelTons, after?.fuel.tons ?? ship.fuelTons)
  // Her aircraft are given again only where the fit changed what she carries.
  if (JSON.stringify(before?.aircraft) !== JSON.stringify(after?.aircraft)) {
    state.squadrons = state.squadrons.filter(squadron => !('shipId' in squadron.home && squadron.home.shipId === ship.id))
    addFloatplanesTo(state, data, ship)
    addAirGroup(state, data, ship)
    for (const squadron of state.squadrons) squadron.establishment ??= squadron.strength
  }
  const position = ship.base === undefined ? undefined : data.bases[ship.base]?.position
  tell(state, { side: ship.side, kind: 'shipRefitted', shipId: ship.id, ...(ship.base !== undefined && { baseId: ship.base }), detail: after?.name ?? classId, ...(position && { position: { ...position } }) })
}

/**
 * Each hour: ships whose refit is done come out, and a ship lying at a yard with a refit due that her side hasn't
 * put off is taken in hand. No staff puts a refit off.
 */
export function hourOfRefits(state: SimState, world: World): void {
  const { data } = world
  for (const ship of state.ships) {
    if (ship.sunk) continue
    if (ship.refitting && ship.elsewhere) delete ship.refitting
    if (ship.refitting && ship.refitting.until <= state.time) finishRefit(state, world, ship)
    // Nor is one being patched to go on elsewhere, or waiting to (`passage.ts`).
    if (ship.refitDeferred || ship.passage || ship.damage?.patched !== undefined || !atYard(state, data, ship)) continue
    const due = refitDue(state, data, ship)
    if (due) startRefit(state, data, ship, due)
  }
}

/**
 * How a war opens: a ship whose refit was finished in history before the day is already her new class, and so is
 * one still to come into the theatre whose refit history finished before she arrives (she had it outside).
 */
export function openRefits(state: SimState, world: World): void {
  const { data } = world
  for (const ship of state.ships) {
    const by = Math.max(state.startTime, ship.elsewhere?.arrives?.time ?? -Infinity)
    const done = (data.ships[ship.id]?.refits ?? []).filter(line => refittedBy(line) <= by).at(-1)
    if (done) state.rebuilt = { ...state.rebuilt, [ship.id]: done.class }
  }
  syncRebuilds(state, world)
}
