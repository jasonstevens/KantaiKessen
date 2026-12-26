import type { Side } from '../unit/taskForce.ts'
import { sideOf, timeOfDate } from './check.ts'
import type { Base, Navy, UnloadingOver } from './schema.ts'

/**
 * Whose ports a navy's heavy ships are kept at, as the commands were drawn: the American ships in the Pacific Ocean
 * Areas and the South West Pacific, the British with the Eastern Fleet. One per line, in name order.
 */
export const PORTS_OF: Record<Navy, readonly Navy[]> = {
  australia: ['australia', 'britain', 'newZealand', 'unitedStates'],
  britain: ['australia', 'britain', 'netherlands', 'newZealand'],
  germany: ['germany', 'japan'],
  japan: ['japan'],
  netherlands: ['australia', 'britain', 'netherlands'],
  newZealand: ['australia', 'britain', 'newZealand', 'unitedStates'],
  unitedStates: ['australia', 'newZealand', 'unitedStates'],
}

/** The navy holding a base on a day, by the record. */
export function holderNavy(record: Base, time: number): Navy | undefined {
  let navy: Navy | undefined
  for (const owner of record.owners) if (timeOfDate(owner.from) <= time) navy = owner.navy
  return navy
}

/** A base's record as the place stands on a day, with the kind of port it repairs as where that is less than its room. */
export type BaseNow = Base & { repairs?: Base['port'] }
type Growth = NonNullable<Base['ports']>[number]

/** What a port with nothing on record can put ashore in a day, by its kind, and over what (`doc/data/sources.md`, "Unloading"). One per line, in name order. */
export const GENERATED_UNLOADING: Readonly<Record<Base['port'], { over: UnloadingOver; tonsPerDay: number }>> = {
  anchorage: { over: 'beach', tonsPerDay: 1200 },
  fleetBase: { over: 'wharves', tonsPerDay: 10_000 },
  harbour: { over: 'lighters', tonsPerDay: 2500 },
}

/** The day work on it began: the one on record, or the day its side took the base. Undefined where it is neither. */
export function begunOn(record: Base, grown: Growth): string | undefined {
  return grown.begun ?? record.owners.findLast((owner, index) => owner.from <= grown.from && owner.side === sideOf(grown.navy) && index > 0 && record.owners[index - 1]?.side !== owner.side)?.from
}

/** Each entry of a record's `ports` worked out once: its days as times, and the record as it then stands. */
const worked = new WeakMap<Growth, { side: Side; from: number; after: number; now: BaseNow }>()
function workOut(record: Base, grown: Growth): { side: Side; from: number; after: number; now: BaseNow } {
  let done = worked.get(grown)
  if (done) return done
  const { port, repairs, dockTons, depotTons, unloading } = grown
  const from = timeOfDate(grown.from)
  const own = unloading ?? (record.unloading.fix !== 'generated' ? undefined : GENERATED_UNLOADING[port])
  done = {
    side: sideOf(grown.navy),
    from,
    after: from - timeOfDate(begunOn(record, grown) ?? grown.from),
    now: {
      ...record,
      port,
      ...(repairs && { repairs }),
      ...(dockTons !== undefined && { dockTons }),
      ...(depotTons !== undefined && { oil: { ...record.oil, depotTons } }),
      ...(own && { unloading: { ...own, fix: 'generated' as const } }),
    },
  }
  worked.set(grown, done)
  return done
}

/** Who holds a base, and since when where it has changed hands in the war. */
type Held = { side: Side; taken?: number | undefined }

/**
 * When a base has what an entry of its record's `ports` gives it: the day history had it, or, where it was taken later than
 * in history, as long after it was taken as history took from the beginning of the work. Never sooner than in history.
 */
const dueOn = (base: Held, { from, after }: { from: number; after: number }): number => (base.taken === undefined ? from : Math.max(from, base.taken + after))

/** A base's record as it was written, and as the place has stood at each step it has grown by under the side that holds it. */
export function recordsSoFar(record: Base, base: Held, time: number): BaseNow[] {
  return [record, ...(record.ports ?? []).map(grown => workOut(record, grown)).filter(each => each.side === base.side && dueOn(base, each) <= time).map(each => each.now)]
}

/** A base's record as the place stands at a time under the side that holds it: the port, tanks, docks and unloading it has grown to. */
export function recordNow(record: Base, base: Held, time: number): BaseNow {
  let now: BaseNow = record
  for (const grown of record.ports ?? []) {
    const each = workOut(record, grown)
    if (each.side === base.side && dueOn(base, each) <= time) now = each.now
  }
  return now
}

const GRADE: Readonly<Record<Base['port'], number>> = { anchorage: 0, harbour: 1, fleetBase: 2 }

/** The kind of port a base is at a time under the side that holds it. */
export const portNow = (data: { bases: Record<string, Base> }, base: Held & { id: string }, time: number): Base['port'] => {
  const record = data.bases[base.id]
  return record ? recordNow(record, base, time).port : 'anchorage'
}

/** The next bigger kind of port a base is to become under the side that holds it, and when, if the record has one. */
export function nextPort(record: Base, base: Held, time: number): { port: Base['port']; time: number } | undefined {
  const { port } = recordNow(record, base, time)
  for (const grown of record.ports ?? []) {
    const each = workOut(record, grown)
    const due = dueOn(base, each)
    if (each.side === base.side && due > time && GRADE[grown.port] > GRADE[port]) return { port: grown.port, time: due }
  }
  return undefined
}

/** Whether a base is being built up into something more by the side that holds it: the work has begun and isn't done. */
export function beingBuilt(record: Base, base: Held, time: number): boolean {
  return (record.ports ?? []).some(grown => {
    const each = workOut(record, grown)
    const due = dueOn(base, each)
    return each.side === base.side && due > time && due - each.after <= time
  })
}

/** What a base has become in the time since: a bigger kind of port under the side that holds it. */
export function grewSince(record: Base, base: Held, since: number, time: number): Base['port'] | undefined {
  if (!record.ports) return undefined
  let port = record.port
  let grew: Base['port'] | undefined
  for (const grown of record.ports) {
    const each = workOut(record, grown)
    const due = dueOn(base, each)
    if (each.side !== base.side || due > time) continue
    if (due > since && GRADE[grown.port] > GRADE[port]) grew = grown.port
    port = grown.port
  }
  return grew
}

/** The kind of port a base repairs ships as. */
export const repairsAs = (record: BaseNow): Base['port'] => record.repairs ?? record.port
