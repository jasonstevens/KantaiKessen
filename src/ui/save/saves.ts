import type { SimTime } from '../../sim/core/clock.ts'
import type { SimState } from '../../sim/state.ts'
import type { Side } from '../../sim/unit/taskForce.ts'

/** What the list of saves shows of each, kept apart from the state so listing doesn't read every war. */
export interface SaveSummary {
  name: string
  side: Side
  startTime: SimTime
  warTime: SimTime
  /** Milliseconds since the epoch, real time. */
  savedAt: number
}

const DATABASE = 'kantai-kessen'
const SUMMARIES = 'saveSummaries'
const STATES = 'saveStates'

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1)
    request.onupgradeneeded = () => {
      request.result.createObjectStore(SUMMARIES, { keyPath: 'name' })
      request.result.createObjectStore(STATES)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('The saved games could not be opened.'))
  })
}

function finished(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('The saved games could not be changed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('The saved games could not be changed.'))
  })
}

function result<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('The saved games could not be read.'))
  })
}

/** Every save, newest first. */
export async function listSaves(): Promise<SaveSummary[]> {
  const database = await openDatabase()
  const summaries = await result(database.transaction(SUMMARIES).objectStore(SUMMARIES).getAll() as IDBRequest<SaveSummary[]>)
  database.close()
  return summaries.sort((a, b) => b.savedAt - a.savedAt)
}

/** Writes a save under its name, replacing any save of that name. */
export async function writeSave(name: string, state: SimState, side: Side): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction([SUMMARIES, STATES], 'readwrite')
  const summary: SaveSummary = { name, side, startTime: state.startTime, warTime: state.time, savedAt: Date.now() }
  transaction.objectStore(SUMMARIES).put(summary)
  transaction.objectStore(STATES).put(state, name)
  await finished(transaction)
  database.close()
}

export async function readSave(name: string): Promise<SimState | undefined> {
  const database = await openDatabase()
  const state = await result(database.transaction(STATES).objectStore(STATES).get(name) as IDBRequest<SimState | undefined>)
  database.close()
  return state
}

export async function deleteSave(name: string): Promise<void> {
  const database = await openDatabase()
  const transaction = database.transaction([SUMMARIES, STATES], 'readwrite')
  transaction.objectStore(SUMMARIES).delete(name)
  transaction.objectStore(STATES).delete(name)
  await finished(transaction)
  database.close()
}
