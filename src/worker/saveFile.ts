import { scenarioStart } from '../sim/data/check.ts'
import { isUnnamed, unnamedClass } from '../sim/data/ships.ts'
import { STATE_FORMAT, type SimState, type World, createState } from '../sim/state.ts'
import { advance } from '../sim/step.ts'
import { SIDES, type Side } from '../sim/unit/taskForce.ts'
import { buildView } from '../sim/view.ts'
import { WAR_ENDS } from '../sim/war/ending.ts'
import { inChart } from '../sim/world/extent.ts'
import { nameAndDay } from './saves.ts'

/**
 * A save as a file: one JSON object, its header first, compressed with gzip by the browser's own streams. A file is
 * somebody else's until it has been checked, so nothing of one is used before `readSaveFile` and `checkWar` have both
 * passed it.
 */

/** What the file says it is, first of all. */
const KIND = 'Kantai Kessen saved war'

/** What a file's name ends in. It is not ".gz", which some browsers unpack as it is downloaded. */
export const FILE_ENDING = '.kantai'

/** No file larger than this is opened, and none is unpacked past the second: tens of times what a long war takes. */
export const MOST_FILE_BYTES = 64 * 1024 * 1024
export const MOST_UNPACKED_BYTES = 256 * 1024 * 1024

/** A saved game's name from a file is cut to this. */
const LONGEST_NAME = 80
/** Nothing in a war's state is nested nearly so deep. */
const DEEPEST = 32
/** Names that would reach an object's own machinery instead of naming a value of it. */
const FORBIDDEN_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype'])
/** The war in a file is tried for this many ticks before it is taken: an hour of it, while nobody is in action. */
const TRIAL_TICKS = 60

const NOT_OURS = 'This file is not a Kantai Kessen saved game.'
const DAMAGED = 'This file is damaged or incomplete, so it can’t be loaded.'
const TOO_LARGE = 'This file is far larger than any saved game, so it was not opened.'
export const OTHER_VERSION = "This save is from another version of the game and can't be loaded."

/** Why a file was refused, in words for the player. */
export class SaveFileError extends Error {}

/**
 * What JSON would lose of a state, written as text no state holds: a value that is set to nothing, and a zero below
 * nought. With these a war read back is the very state that was written.
 */
const UNSET = '\u0000unset'
const MINUS_ZERO = '\u0000-0'

function toFile(_key: string, value: unknown): unknown {
  if (value === undefined) return UNSET
  if (typeof value !== 'number') return value
  if (!Number.isFinite(value)) throw new Error('This war holds a figure that a file can’t.')
  return Object.is(value, -0) ? MINUS_ZERO : value
}

export interface FiledWar {
  name: string
  side: Side
  state: SimState
}

export async function writeSaveFile({ name, side, state }: FiledWar): Promise<Blob> {
  const json = JSON.stringify({ kind: KIND, format: state.format, name, side, state }, toFile)
  const packed = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'))
  return new Response(packed).blob()
}

/** What a file is called: the game, the war's name and its date, without what a file's name can't have in it. */
export function saveFileName(name: string, warTime: number): string {
  return `Kantai Kessen - ${nameAndDay(tidyName(name.replace(/[\\/:*?"<>|]/g, '-')), warTime)}${FILE_ENDING}`
}

/** A name on one line, without control or invisible characters, of a length that can be shown. */
function tidyName(name: string): string {
  return name.replace(/\s+/g, ' ').slice(0, LONGEST_NAME).replace(/\p{C}/gu, '').trim() || 'Saved war'
}

/** Unpacks a file to text, giving up as soon as it passes `most` bytes. */
async function unpack(file: Blob, most: number): Promise<string> {
  const reader = file.stream().pipeThrough(new DecompressionStream('gzip')).getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const parts: string[] = []
  let bytes = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > most) throw new SaveFileError(TOO_LARGE)
      parts.push(decoder.decode(value, { stream: true }))
    }
    parts.push(decoder.decode())
  } catch (error) {
    void reader.cancel().catch(() => undefined)
    // The stream fails on a file cut short or altered: gzip carries its length and a checksum.
    throw error instanceof SaveFileError ? error : new SaveFileError(DAMAGED)
  }
  return parts.join('')
}

/** Reads a file as a war of this version of the game, or throws a `SaveFileError` saying why not. The war itself is still to be checked (`checkWar`). */
export async function readSaveFile(file: Blob, most = MOST_UNPACKED_BYTES): Promise<FiledWar> {
  if (file.size > MOST_FILE_BYTES) throw new SaveFileError(TOO_LARGE)
  const start = new Uint8Array(await file.slice(0, 2).arrayBuffer())
  if (start[0] !== 0x1f || start[1] !== 0x8b) throw new SaveFileError(NOT_OURS)
  const json = await unpack(file, most)
  let read: unknown
  try {
    read = JSON.parse(json)
  } catch {
    throw new SaveFileError(NOT_OURS)
  }
  if (!isRecord(read) || read.kind !== KIND) throw new SaveFileError(NOT_OURS)
  if (read.format !== STATE_FORMAT) throw new SaveFileError(OTHER_VERSION)
  const { name, side, state } = read
  if (typeof name !== 'string' || !SIDES.includes(side as Side) || !isRecord(state) || state.format !== STATE_FORMAT) throw new SaveFileError(DAMAGED)
  return { name: tidyName(name), side: side as Side, state: restore(state) as SimState }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Puts back what `toFile` wrote as text, and refuses a value that isn't plain and sound all through: finite numbers,
 * safe names, no endless nesting.
 */
function restore(value: unknown, depth = 0): unknown {
  if (value === UNSET) return undefined
  if (value === MINUS_ZERO) return -0
  if (typeof value === 'number' && !Number.isFinite(value)) throw new SaveFileError(DAMAGED)
  if (typeof value !== 'object' || value === null) return value
  if (depth > DEEPEST) throw new SaveFileError(DAMAGED)
  const holder = value as Record<string, unknown>
  for (const key of Object.keys(holder)) {
    if (FORBIDDEN_KEYS.has(key)) throw new SaveFileError(DAMAGED)
    holder[key] = restore(holder[key], depth + 1)
  }
  return value
}

/** Whether a value has everything an empty war's has at the same place, of the same kind. */
function isShapedLike(value: unknown, empty: unknown): boolean {
  if (Array.isArray(empty)) return Array.isArray(value) && value.every(isRecordOrId)
  if (isRecord(empty)) return isRecord(value) && Object.entries(empty).every(([key, each]) => isShapedLike(value[key], each))
  return typeof value === typeof empty
}

function isRecordOrId(value: unknown): boolean {
  return isRecord(value) || typeof value === 'string'
}

function isPlace(position: unknown): boolean {
  return isRecord(position) && typeof position.lat === 'number' && typeof position.lon === 'number' && Math.abs(position.lon) <= 180 && inChart(position.lat, position.lon)
}

const has = (records: object, id: unknown): boolean => typeof id === 'string' && Object.hasOwn(records, id)

/**
 * Checks a war from a file against the game's own data, then plays an hour of a copy of it: a state that has the
 * right parts but doesn't hold together fails there and not in front of the player. Throws a `SaveFileError`.
 */
export function checkWar({ state, side }: FiledWar, world: World): void {
  const { data } = world
  if (!isShapedLike(state, createState(0, 0))) throw new SaveFileError(DAMAGED)
  const opens = Math.min(...Object.values(data.scenarios).map(scenarioStart))
  const sound =
    state.startTime >= opens && state.time >= state.startTime && state.time <= WAR_ENDS + 86400 && Number.isInteger(state.time)
    && (state.human === undefined || state.human === side)
    && state.ships.every(ship => SIDES.includes(ship.side) && typeof ship.id === 'string' && (has(data.ships, ship.id) || (isUnnamed(ship.id) && has(data.classes, unnamedClass(ship.id)))))
    && state.bases.every(base => SIDES.includes(base.side) && has(data.bases, base.id))
    && state.squadrons.every(squadron => SIDES.includes(squadron.side) && has(data.aircraft, squadron.aircraft))
    && state.taskForces.every(taskForce => SIDES.includes(taskForce.side) && isPlace(taskForce.position) && Array.isArray(taskForce.shipIds) && Array.isArray(taskForce.route) && taskForce.route.every(isPlace))
  if (!sound) throw new SaveFileError(DAMAGED)
  try {
    const trial = structuredClone(state)
    buildView(trial, world, side)
    advance(trial, world, TRIAL_TICKS)
    buildView(trial, world, side)
  } catch {
    throw new SaveFileError(DAMAGED)
  }
}
