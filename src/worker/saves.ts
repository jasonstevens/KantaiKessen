import { type SimTime, formatTime } from '../sim/core/clock.ts'
import type { SimState } from '../sim/state.ts'
import type { Side } from '../sim/unit/taskForce.ts'

/** Where the player had the chart: its centre, its scale there, and which projection. */
export interface ChartPlace {
  lat: number
  lon: number
  scale: number
  globe: boolean
}

/** How the player left the chart and the clock, which the war itself knows nothing of, so a save opens as it was left. */
export interface AsLeft {
  chart?: ChartPlace | undefined
  /** The clock's speed; it opens stopped all the same. */
  compression?: number
}

/** What the list of saves shows of each, kept apart from the state so listing doesn't read every war. */
export interface SaveSummary {
  /** The name the player gave it, or an autosave's own key (`autosaveKey`), which no given name can be. */
  name: string
  side: Side
  startTime: SimTime
  warTime: SimTime
  /** Milliseconds since the epoch, real time. */
  savedAt: number
  /** Set on an autosave: the war it is of (`warKey`), and the name that war was last saved or loaded under. */
  autosave?: { war: string; of?: string }
  /** Missing from a save made before this was kept, and from one that came from a file. */
  asLeft?: AsLeft
}

/** A war to be saved. */
export interface SavedWar {
  state: SimState
  side: Side
  /** The name it was last saved or loaded under, for its autosaves' label. */
  of?: string | undefined
  asLeft?: AsLeft
}

/** How many autosaves of one war are kept, the oldest going as a new one comes. */
export const AUTOSAVES_KEPT = 3

/** Which war a state is of: its seed is drawn from the clock when it starts, so no two wars share one. */
export function warKey(state: Pick<SimState, 'scenario' | 'seed' | 'startTime'>, side: Side): string {
  return `${state.scenario ?? ''}/${state.startTime}/${state.seed}/${side}`
}

/** An autosave's key among the saves. It begins with a space, as no name a player gives does: names are trimmed. */
export function autosaveKey(war: string, savedAt: number): string {
  return ` autosave/${war}/${savedAt}`
}

/** The day of the war a time is in: "8 December 1941". */
export function warDay(time: SimTime): string {
  return formatTime(time).split(',')[0] ?? ''
}

/** A save's name and the day of the war it is of, said once where the name already ends in it. */
export function nameAndDay(name: string, time: SimTime): string {
  const day = warDay(time)
  return name.endsWith(day) ? name : `${name}, ${day}`
}

/** What a save is called on screen. */
export function saveTitle(save: Pick<SaveSummary, 'autosave' | 'name'>): string {
  if (!save.autosave) return save.name
  return save.autosave.of === undefined ? 'Autosave' : `Autosave of ${save.autosave.of}`
}

/** What a save is called once it is a file, and when that file is loaded: an autosave there is one no longer, so its date is in its name. */
export function fileTitle(save: Pick<SaveSummary, 'autosave' | 'name' | 'warTime'>): string {
  return save.autosave ? `${saveTitle(save)}, ${warDay(save.warTime)}` : save.name
}

/** The autosaves of a war past the newest `AUTOSAVES_KEPT`, which go. Named saves, and other wars' autosaves, never do. */
export function rolledOff(saves: readonly SaveSummary[], war: string): string[] {
  return saves
    .filter(save => save.autosave?.war === war)
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(AUTOSAVES_KEPT)
    .map(save => save.name)
}

/** A name as it is, or with the first number after it that no save has. */
export function freeName(name: string, taken: ReadonlySet<string>): string {
  if (!taken.has(name)) return name
  let number = 2
  while (taken.has(`${name} (${number})`)) number++
  return `${name} (${number})`
}

/** Why the browser wouldn't store a save, in words for the player. */
export function storageReason(error: unknown): string {
  if (error instanceof Error && error.name === 'QuotaExceededError') return 'The browser has no room left for saved games. Delete some, or save to a file.'
  return 'The browser would not store it. It may be set to keep nothing for this site; you can still save to a file.'
}

const DATABASE = 'kantai-kessen'
const SUMMARIES = 'saveSummaries'
const STATES = 'saveStates'

/** The database, opened once and kept open, so a save as the page closes has nothing to wait for. */
let opened: Promise<IDBDatabase> | undefined

export function openDatabase(): Promise<IDBDatabase> {
  opened ??= new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(SUMMARIES, { keyPath: 'name' })
      request.result.createObjectStore(STATES)
    }
    request.onsuccess = () => {
      const database = request.result
      database.onclose = () => {
        opened = undefined
      }
      database.onversionchange = () => {
        opened = undefined
        database.close()
      }
      resolve(database)
    }
    request.onerror = () => reject(request.error ?? new Error('The saved games could not be opened.'))
  }).catch((error: unknown) => {
    opened = undefined
    throw error
  })
  return opened
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('The saved games could not be read.'))
  })
}

/** Changes the saves in one transaction: all of it is done, or none, so a save that fails takes nothing with it. */
async function change(work: (summaries: IDBObjectStore, states: IDBObjectStore) => void): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction([SUMMARIES, STATES], 'readwrite')
  const done = new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onabort = () => reject(transaction.error ?? new Error('The saved games could not be changed.'))
  })
  try {
    work(transaction.objectStore(SUMMARIES), transaction.objectStore(STATES))
  } catch (error) {
    transaction.abort()
    done.catch(() => undefined)
    throw error
  }
  return done
}

export function summaryOf(name: string, { state, side, asLeft }: SavedWar): SaveSummary {
  return { name, side, startTime: state.startTime, warTime: state.time, savedAt: Date.now(), ...(asLeft && { asLeft }) }
}

/** Every save, newest first. */
export async function listSaves(): Promise<SaveSummary[]> {
  const database = await openDatabase()
  const summaries = await result(database.transaction(SUMMARIES).objectStore(SUMMARIES).getAll() as IDBRequest<SaveSummary[]>)
  return summaries.sort((a, b) => b.savedAt - a.savedAt)
}

/** Writes a save under its name, replacing any save of that name. */
export function writeSave(name: string, war: SavedWar): Promise<void> {
  return change((summaries, states) => {
    summaries.put(summaryOf(name, war))
    states.put(war.state, name)
  })
}

/** Writes an autosave, and once it is written lets go of the oldest of that war's. */
export function writeAutosave(war: SavedWar): Promise<void> {
  return change((summaries, states) => {
    const key = warKey(war.state, war.side)
    const summary = summaryOf('', war)
    summary.name = autosaveKey(key, summary.savedAt)
    summary.autosave = { war: key, ...(war.of !== undefined && { of: war.of }) }
    summaries.put(summary)
    states.put(war.state, summary.name)
    const listed = summaries.getAll() as IDBRequest<SaveSummary[]>
    listed.onsuccess = () => {
      for (const name of rolledOff(listed.result, key)) {
        summaries.delete(name)
        states.delete(name)
      }
    }
  })
}

/** Adds a save beside the rest, under its name or, where a save has it, the next one free. Returns the name it got. */
export async function addSave(name: string, war: SavedWar): Promise<string> {
  let given = name
  await change((summaries, states) => {
    const names = summaries.getAllKeys() as IDBRequest<string[]>
    names.onsuccess = () => {
      given = freeName(name, new Set(names.result))
      summaries.add(summaryOf(given, war))
      states.add(war.state, given)
    }
  })
  return given
}

export async function readSave(name: string): Promise<{ summary: SaveSummary; state: SimState } | undefined> {
  const database = await openDatabase()
  const transaction = database.transaction([SUMMARIES, STATES])
  const [summary, state] = await Promise.all([
    result(transaction.objectStore(SUMMARIES).get(name) as IDBRequest<SaveSummary | undefined>),
    result(transaction.objectStore(STATES).get(name) as IDBRequest<SimState | undefined>),
  ])
  return summary && state && { summary, state }
}

export function deleteSave(name: string): Promise<void> {
  return change((summaries, states) => {
    summaries.delete(name)
    states.delete(name)
  })
}
