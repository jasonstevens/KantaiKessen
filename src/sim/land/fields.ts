import { SECONDS_PER_DAY, type SimTime } from '../core/clock.ts'
import { ownerAt, sideOf, timeOfDate } from '../data/check.ts'
import type { Base, GameData } from '../data/schema.ts'
import { tell } from '../detect/messages.ts'
import { ratesAt } from '../logistics/needs.ts'
import { drawSupplies, menOf } from '../logistics/supply.ts'
import type { BaseState, FieldState, SimState, World } from '../state.ts'
import { pressed } from './targets.ts'

/**
 * A base's airfields (`doc/simulation/land.md`, "Airfields"): which are open, how many aircraft they hold, how their
 * craters are filled, and the building of those the record gives it later. A field is ready on history's day for a side
 * that held the place with men from the day the work on it began; later by as long as the men came late.
 */

type Field = NonNullable<NonNullable<Base['airfield']>['fields']>[number]

/** Days to build a field whose own days aren't on record: a field of the war's kind, laid with a battalion's machines. */
const BUILD_DAYS = 30
/** Building a field takes this many men, and so does mending one at the full rate. */
export const BUILDERS = 500
/** Aircraft a runway has room for where the record counts no stands. */
const ROOM_A_RUNWAY = 60
/** The share of a field's damage its crews mend a day, with `BUILDERS` men and supplies; and with no supplies, of that. */
const MENDED_A_DAY = 0.5
const MENDED_WITHOUT = 0.25
/** Mending a field that was all craters would take this share of what went into laying it. */
const MENDING_SHARE = 0.1

/** A base's fields for land aircraft on record, or the one it is taken to have. */
export function fieldsOf(record: Base): Pick<Field, 'aircraft' | 'begun' | 'from' | 'name' | 'navy' | 'runways' | 'until'>[] {
  if (!record.airfield?.land) return []
  const navy = record.owners[0]?.navy ?? 'unitedStates'
  return record.airfield.fields ?? [{ name: record.name, navy, runways: 1, ...(record.airfield.landFrom !== undefined && { from: record.airfield.landFrom }) }]
}

type FieldRecord = ReturnType<typeof fieldsOf>[number]

/** The days of work a field takes: those it took, where both its days are on record. */
function workOf(field: FieldRecord): number {
  if (field.from === undefined || field.begun === undefined) return BUILD_DAYS
  return Math.max(1, Math.round((timeOfDate(field.from) - timeOfDate(field.begun)) / SECONDS_PER_DAY))
}

/** The first day work can be done on a field, or undefined for one that was there when the war opened. */
function firstDay(field: FieldRecord): SimTime | undefined {
  if (field.from === undefined) return undefined
  return field.begun === undefined ? timeOfDate(field.from) - BUILD_DAYS * SECONDS_PER_DAY : timeOfDate(field.begun)
}

/** Whether the side that built a field has given it up by now. */
const givenUp = (field: FieldRecord, base: Pick<BaseState, 'side'>, time: SimTime): boolean => field.until !== undefined && timeOfDate(field.until) <= time && sideOf(field.navy) === base.side

/** A base's fields as a war opens at a time: those in use by then, and the work done on those begun by a side that holds it still. */
export function openFields(record: Base, base: Pick<BaseState, 'side'>, time: SimTime): FieldState[] {
  return fieldsOf(record).map(field => {
    const first = firstDay(field)
    if (givenUp(field, base, time)) return { name: field.name, work: workOf(field), open: false }
    if (field.from === undefined || first === undefined || timeOfDate(field.from) <= time) return { name: field.name, work: workOf(field), open: true }
    const since = ownerAt(record, first)?.side === base.side ? (time - first) / SECONDS_PER_DAY : 0
    return { name: field.name, work: Math.min(workOf(field), Math.max(0, Math.floor(since))), open: false }
  })
}

/** Whether a base has a field that land aircraft can use. */
export const hasStrip = (base: BaseState): boolean => base.fields?.some(field => field.open) ?? false

/** A base's fields in use, with what the record says of each. */
function inUse(world: World, base: BaseState): FieldRecord[] {
  const record = world.data.bases[base.id]
  if (!record) return []
  return fieldsOf(record).filter(field => base.fields?.some(each => each.open && each.name === field.name))
}

/** The runways of a base's fields in use. */
export const runwaysOf = (world: World, base: BaseState): number => inUse(world, base).reduce((sum, field) => sum + field.runways, 0)

/** The most aircraft the record had flying from each base with no field by name, by when a war opened: it stands for all the fields round it. */
const recorded = new WeakMap<GameData, Map<string, number>>()

function recordedThere(data: GameData, baseId: string): number {
  let most = recorded.get(data)
  if (!most) {
    most = new Map()
    const land = (aircraft: string): boolean => {
      const type = data.aircraft[aircraft]
      return type !== undefined && type.role !== 'floatplane' && type.role !== 'flyingBoat' && type.floats !== true
    }
    for (const scenario of Object.values(data.scenarios)) {
      const count = new Map<string, number>()
      for (const group of scenario.airGroups) if (group.base !== undefined) for (const squadron of group.squadrons) if (land(squadron.aircraft)) count.set(group.base, (count.get(group.base) ?? 0) + squadron.count)
      for (const [id, there] of count) most.set(id, Math.max(most.get(id) ?? 0, there))
    }
    recorded.set(data, most)
  }
  return most.get(baseId) ?? 0
}

/**
 * How many land aircraft a base has room for on the fields in use. A base with none on record by name has at least the
 * room for what the record had flying from it (Saigon stands for all the fields of Indochina).
 */
export function fieldRoom(world: World, base: BaseState): number {
  const fields = inUse(world, base)
  const room = fields.reduce((sum, field) => sum + (field.aircraft ?? ROOM_A_RUNWAY * field.runways), 0)
  return room === 0 || world.data.bases[base.id]?.airfield?.fields ? room : Math.max(room, recordedThere(world.data, base.id))
}

/** The land aircraft that belong to a base. */
export function basedThere(state: SimState, world: World, baseId: string): number {
  let count = 0
  for (const squadron of state.squadrons) {
    const type = world.data.aircraft[squadron.aircraft]
    if ('baseId' in squadron.home && squadron.home.baseId === baseId && type && type.role !== 'floatplane' && type.role !== 'flyingBoat' && type.floats !== true) count += squadron.strength
  }
  return count
}

/** The room there is on them now: what is cratered holds nothing till it is filled, so a field taken in a fight fills over the days its men mend it. */
export const roomNow = (world: World, base: BaseState): number => Math.floor(fieldRoom(world, base) * (1 - (base.airfieldDamage ?? 0)))

/** The room left on a base's fields, those on their way to it counted as there. */
export function roomLeft(state: SimState, world: World, base: BaseState): number {
  const coming = state.flights.reduce((sum, flight) => (flight.transferTo && 'baseId' in flight.transferTo && flight.transferTo.baseId === base.id ? sum + flight.parts.reduce((count, part) => count + part.count, 0) : sum), 0)
  return roomNow(world, base) - basedThere(state, world, base.id) - coming
}

/** How many times over the aircraft on a base's fields are what there is room for, 1 at least: crowded ones burn together. */
export function crowding(state: SimState, world: World, base: BaseState): number {
  const room = fieldRoom(world, base)
  return room === 0 ? 1 : Math.max(1, basedThere(state, world, base.id) / room)
}

/** A base's men fill the craters in its fields: half a field a day for `BUILDERS` of them with supplies. */
export function repairAirfields(state: SimState, data: GameData, hours: number): void {
  for (const base of state.bases) {
    if (!base.airfieldDamage) continue
    const rate = MENDED_A_DAY * Math.min(1, menOf(base.garrison) / BUILDERS) * (base.suppliesTons > 0 ? 1 : MENDED_WITHOUT)
    const mended = Math.min(base.airfieldDamage, (hours * rate) / 24)
    base.airfieldDamage -= mended
    const record = data.bases[base.id]
    if (record && mended > 0) drawSupplies(data, base, mended * MENDING_SHARE * ratesAt(data, record, base, state.time).runwayTons * fieldsOf(record).reduce((sum, field) => sum + (base.fields?.some(each => each.open && each.name === field.name) ? field.runways : 0), 0))
  }
}

/** A field of a base not yet in use that its holder could work on, with its first day of work. */
function unbuilt(record: Base, base: BaseState, time: SimTime): { field: FieldRecord; now: FieldState; first: SimTime }[] {
  return fieldsOf(record)
    .flatMap(field => {
      const now = base.fields?.find(each => each.name === field.name)
      return now && !now.open && !givenUp(field, base, time) ? [{ field, now, first: firstDay(field) ?? -Infinity }] : []
    })
    .sort((a, b) => a.first - b.first)
}

/** What the fields a base's men can work on will still take, in tons. */
export function fieldsTons(data: GameData, record: Base, base: BaseState, time: SimTime): number {
  if (!base.fields?.some(field => !field.open)) return 0
  const { runwayTons } = ratesAt(data, record, base, time)
  return unbuilt(record, base, time).reduce((sum, { field, now, first }) => sum + (first < time ? runwayTons * field.runways * Math.max(0, 1 - now.work / workOf(field)) : 0), 0)
}

/** A day's work on a base's fields, by the men it has there, with what it has over the stores it keeps back (`kept`). */
export function dayOfFields(state: SimState, data: GameData, record: Base, base: BaseState, kept = 0): void {
  for (const field of fieldsOf(record)) {
    const now = base.fields?.find(each => each.name === field.name)
    if (now?.open && givenUp(field, base, state.time)) now.open = false
  }
  let parties = base.suppliesTons > 0 && !pressed(data, base) ? Math.floor(menOf(base.garrison) / BUILDERS) : 0
  for (const { field, now, first } of unbuilt(record, base, state.time)) {
    const work = workOf(field)
    const tons = (ratesAt(data, record, base, state.time).runwayTons * field.runways) / work
    if (parties > 0 && first < state.time && now.work < work && base.suppliesTons - tons >= kept) {
      drawSupplies(data, base, tons)
      now.work++
      parties--
    }
    if (now.work < work || (field.from !== undefined && timeOfDate(field.from) > state.time)) continue
    now.open = true
    tell(state, { side: base.side, kind: 'airfieldBuilt', baseId: base.id, detail: field.name, position: { ...record.position } })
  }
}

/** The first day of work on the earliest of a base's fields not yet in use, or undefined with none to build. */
export function nextFieldWork(record: Base, base: BaseState, time: SimTime): SimTime | undefined {
  return unbuilt(record, base, time)[0]?.first
}

/** One of a base's fields, for the side that holds it. */
export interface FieldView {
  name: string
  open: boolean
  /** Days of work done, of how many; and when work can begin. */
  work: number
  days: number
  begins?: SimTime
}

export function fieldViews(world: World, base: BaseState, time: SimTime): FieldView[] {
  const record = world.data.bases[base.id]
  if (!record) return []
  return fieldsOf(record).flatMap(field => {
    const now = base.fields?.find(each => each.name === field.name)
    if (!now || givenUp(field, base, time)) return []
    const begins = firstDay(field)
    return [{ name: field.name, open: now.open, work: Math.floor(now.work), days: workOf(field), ...(!now.open && begins !== undefined && begins > time && { begins }) }]
  })
}
