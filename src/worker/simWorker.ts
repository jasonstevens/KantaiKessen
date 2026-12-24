/// <reference lib="webworker" />
import { applyCommand } from '../sim/command.ts'
import { bundledData } from '../data/bundle.ts'
import { scenarioStart, timeOfDate } from '../sim/data/check.ts'
import type { GameData } from '../sim/data/schema.ts'
import { diaryView } from '../sim/diaryView.ts'
import { STATE_FORMAT, type SimState, type World } from '../sim/state.ts'
import { advance, tickSeconds } from '../sim/step.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import { type SideView, buildView, messageView } from '../sim/view.ts'
import { openWar } from './openWar.ts'
import { createLandMask } from '../sim/world/landMask.ts'
import { isOpenSea } from '../sim/world/pathfinding.ts'
import { type AlertSettings, alertAction, defaultAlertSettings } from './alerts.ts'
import { autosaveDue } from './autosave.ts'
import { firstOfRaid } from './raids.ts'
import { type Answer, COMPRESSIONS, type FromWorker, type ToWorker, type WhatIfChoice } from './protocol.ts'
import { OTHER_VERSION, SaveFileError, checkWar, readSaveFile, saveFileName, writeSaveFile } from './saveFile.ts'
import { type AsLeft, type ChartPlace, type SavedWar, addSave, fileTitle, openDatabase, readSave, storageReason, writeAutosave, writeSave } from './saves.ts'
import { WAR_STOPPED, stopOnError } from './stopOnError.ts'

/** The what-ifs a war can be started with, in name order, each with its ships in the order they arrive. */
export function whatIfChoices(data: GameData): WhatIfChoice[] {
  return Object.entries(data.whatIfs).map(([id, whatIf]) => ({
    id,
    name: whatIf.name,
    side: whatIf.side,
    navy: Object.values(data.ships).find(ship => ship.whatIf === id)?.navy ?? data.ships[whatIf.sooner?.[0]?.ship ?? '']?.navy ?? (whatIf.side === 'japan' ? 'japan' : 'britain'),
    summary: whatIf.summary,
    ships: [
      ...Object.values(data.ships).filter(ship => ship.whatIf === id && ship.joins).map(ship => ({ name: ship.name, arrives: timeOfDate(ship.joins!.date) })),
      ...(whatIf.sooner ?? []).map(line => ({ name: data.ships[line.ship]?.name ?? line.ship, arrives: timeOfDate(line.joins.date) })),
    ].sort((a, b) => a.arrives - b.arrives),
  })).sort((a, b) => a.name.localeCompare(b.name))
}

/** How often the war is advanced and a view posted. */
const FRAME_MS = 100
/** No frame runs more ticks than this, so a stalled tab doesn't freeze catching up. */
const MAX_TICKS_PER_FRAME = 2000
/** The clock's speed as a war opens: a minute a second. */
const OPENING_SPEED = 60

let world: World | undefined
let state: SimState | undefined
let side: Side = 'allies'
let paused = true
/** The speed the player chose. An alert never changes it: what it does to the clock is kept apart, in `paused` and `slowed`. */
let chosen = OPENING_SPEED
/** An alert has slowed the clock to real time. */
let slowed = false
/** The most the clock runs at while a strike is watched. */
let limit = Infinity
/** The clock has run since this war was begun or loaded. */
let hasRun = false
/** Where the player has the chart, as the page last told of it. */
let chart: ChartPlace | undefined
/** Seconds of the war owed but not yet a whole tick. */
let owedSeconds = 0
let lastFrame = performance.now()
let alertSettings: AlertSettings = defaultAlertSettings()
/** The ship the player has open, which the view carries in full. */
let watch: string | undefined
let autosaveOn = true
/** The war has moved on, or been given an order, since it was last saved, loaded or begun. */
let changed = false
/** When that was, by the war's clock and the real one; a save that failed counts, so the next is tried in its turn. */
let since = { warTime: 0, at: 0 }
/** The name the war was last saved or loaded under. */
let warName: string | undefined
/** The player has been told that autosaves are failing, and none has been stored since. */
let toldFailed = false
/** An error in the simulation stops the war it happened in: it may be half way through a tick. */
const guard = stopOnError(() => {
  paused = true
  owedSeconds = 0
  post({ type: 'warStopped' })
})

/** The speed in force: the one chosen, unless it is held under it. */
function speedNow(): number {
  return slowed ? 1 : Math.min(chosen, limit)
}

/** Starts the clock, at the speed chosen: whatever slowed it is let go of. */
function start(): void {
  paused = false
  slowed = false
  hasRun = true
}

/**
 * Another war is in place: stopped, not yet run, with nothing left over it from the last one's alerts. The speed chosen and
 * the chart are as a save was left, or a new war's: a speed the last war was run at is not this one's.
 */
function opened(left: AsLeft | undefined): void {
  chosen = left?.compression !== undefined && COMPRESSIONS.includes(left.compression) ? left.compression : OPENING_SPEED
  chart = left?.chart
  paused = true
  slowed = false
  limit = Infinity
  hasRun = false
  owedSeconds = 0
}

/**
 * Advances the war, stopping on the tick something happens that the player's settings pause or slow the clock for,
 * and posts what happened as alerts.
 */
function run(): void {
  if (!state || !world) return
  const alerts: Extract<FromWorker, { type: 'alerts' }>['alerts'] = []
  let stopped = false
  let count = 0
  for (; count < MAX_TICKS_PER_FRAME && !stopped && owedSeconds >= tickSeconds(state); count++) {
    const known = state.messages.at(-1)?.id ?? 0
    owedSeconds -= tickSeconds(state)
    advance(state, world, 1)
    if ((state.messages.at(-1)?.id ?? 0) === known) continue
    for (const message of state.messages) {
      if (message.id <= known || message.side !== side) continue
      const own = alertAction(alertSettings, message)
      if (own === 'log') continue
      // A raid's groups are one event: the first of them has stopped or slowed the clock, and the rest only join its card.
      const first = firstOfRaid(message, state.messages)
      const action = first && ['pause', 'slow'].includes(alertAction(alertSettings, first)) ? 'show' : own
      alerts.push({ message: messageView(world, message), action })
      if (action === 'pause') paused = true
      if (action === 'slow') slowed = true
      if (action !== 'show') stopped = true
    }
  }
  if (stopped || count === MAX_TICKS_PER_FRAME) owedSeconds = 0
  if (alerts.length > 0) post({ type: 'alerts', alerts })
}

function post(message: FromWorker): void {
  self.postMessage(message)
}

/** The war is as a save has it, or has just begun: there is nothing to save until it changes. */
function settled(): void {
  changed = false
  since = { warTime: state?.time ?? 0, at: performance.now() }
}

/** How the player has the chart and the clock, for a save. */
const leftNow = (): AsLeft => ({ chart, compression: chosen })

/** Saves the war on its own account, unless it stopped on an error: its autosaves are from before it. A failure is told once, stops nothing, and leaves the earlier saves as they were. */
async function autosave(): Promise<void> {
  if (!state || !changed || !autosaveOn || guard.stopped) return
  const war: SavedWar = { state, side, of: warName, asLeft: leftNow() }
  // Now, not once it is written, so what happens meanwhile still counts as a change.
  settled()
  try {
    await writeAutosave(war)
    toldFailed = false
  } catch (error) {
    if (state === war.state) changed = true
    if (!toldFailed) post({ type: 'autosaveFailed', reason: storageReason(error) })
    toldFailed = true
  }
}

/** The war in progress, for what can't be done without one. */
function warNow(): SavedWar {
  if (!state) throw new Error('There is no war in progress.')
  if (guard.stopped) throw new Error(WAR_STOPPED)
  return { state, side, asLeft: leftNow() }
}

/** Carries out a request and answers it. */
async function answer(requestId: number, work: () => Promise<Answer | undefined>): Promise<void> {
  try {
    const answered = await work()
    post({ type: 'done', requestId, ...(answered && { answer: answered }) })
  } catch (error) {
    post({ type: 'failed', requestId, reason: error instanceof Error ? error.message : 'That could not be done.' })
  }
}

/** Has the browser store something, its refusal put in the player's words. */
async function stored<T>(work: Promise<T>): Promise<T> {
  try {
    return await work
  } catch (error) {
    throw new Error(storageReason(error), { cause: error })
  }
}

async function saveAs(name: string): Promise<undefined> {
  const war = warNow()
  settled()
  try {
    await stored(writeSave(name, war))
  } catch (error) {
    if (state === war.state) changed = true
    throw error
  }
  if (state === war.state) warName = name
}

async function savedGame(name: string): Promise<NonNullable<Awaited<ReturnType<typeof readSave>>>> {
  const save = await readSave(name)
  if (!save) throw new Error('That saved game is no longer there.')
  return save
}

async function load(name: string): Promise<undefined> {
  const save = await savedGame(name)
  if (save.state.format !== STATE_FORMAT) throw new Error(OTHER_VERSION)
  // Only once the save is read, as an autosave may let go of the oldest, which may be the one asked for. The clock
  // is stopped, so nothing happens in the war after it is kept.
  paused = true
  await autosave()
  guard.clear()
  state = save.state
  side = save.summary.side
  warName = save.summary.autosave ? save.summary.autosave.of : name
  opened(save.summary.asLeft)
  settled()
  postView()
}

async function fileOf(name: string): Promise<Answer> {
  const { summary, state: saved } = await savedGame(name)
  if (saved.format !== STATE_FORMAT) throw new Error(OTHER_VERSION)
  const title = fileTitle(summary)
  return { name: saveFileName(title, saved.time), file: await writeSaveFile({ name: title, side: summary.side, state: saved }) }
}

async function warFile(name: string): Promise<Answer> {
  const war = warNow()
  const fileName = saveFileName(name, war.state.time)
  return { name: fileName, file: await writeSaveFile({ name, ...war }) }
}

async function loadFile(file: Blob): Promise<Answer> {
  if (!world) throw new Error('The game is still loading.')
  let war: Awaited<ReturnType<typeof readSaveFile>>
  try {
    war = await readSaveFile(file)
    checkWar(war, world)
  } catch (error) {
    throw error instanceof SaveFileError ? error : new Error('The file could not be read.', { cause: error })
  }
  return { name: await stored(addSave(war.name, war)) }
}

function postView(): void {
  if (!state || !world) return
  const of = { state, world }
  const view = guard.attempt(() => buildView(of.state, of.world, side, watch)) ?? lastLook(of.state, of.world)
  if (view) post({ type: 'view', view, clock: { paused, chosen, speed: speedNow(), resumesAt: Math.min(chosen, limit), slowed, hasRun }, stopped: guard.stopped })
}

/** What can still be shown of a war that has stopped, if anything can. */
function lastLook(state: SimState, world: World): SideView | undefined {
  try {
    return buildView(state, world, side, watch)
  } catch {
    // The page keeps the last view it had.
    return undefined
  }
}

self.onmessage = (event: MessageEvent<ToWorker>) => {
  const message = event.data
  switch (message.type) {
    case 'alertSettings':
      alertSettings = message.settings
      return
    case 'autosave':
      void autosave()
      return
    case 'autosaveSetting':
      autosaveOn = message.on
      toldFailed = false
      return
    case 'chart':
      chart = message.place
      return
    case 'command': {
      if (!state || !world) return
      const war = { state, world }
      const result = guard.stopped ? { ok: false as const, reason: WAR_STOPPED } : guard.attempt(() => applyCommand(war.state, war.world, side, message.command))
      if (!result) break
      if (!result.ok) post({ type: 'refused', reason: result.reason })
      else if (result.warning !== undefined) post({ type: 'warned', reason: result.warning, ...(result.about && { about: result.about }) })
      if (result.ok) changed = true
      break
    }
    case 'diary':
      if (state && world) post({ type: 'diary', entries: diaryView(state, world, side) })
      return
    case 'init':
      try {
        world = { mask: createLandMask(new Uint8Array(message.mask), new Uint8Array(message.fineMask)), data: bundledData() }
      } catch (error) {
        console.error('The game could not be made ready:', error)
        post({ type: 'notReady' })
        return
      }
      post({
        type: 'scenarios',
        scenarios: Object.entries(world.data.scenarios).map(([id, scenario]) => ({ id, name: scenario.name, startTime: scenarioStart(scenario) })),
        whatIfs: whatIfChoices(world.data),
      })
      // Worked out now, not in the middle of the first order to sail somewhere.
      isOpenSea(world.mask, { lat: 0, lon: -160 })
      // Open already when a save is wanted in a hurry, as the page closes. One that won't open is told of then.
      openDatabase().catch(() => undefined)
      return
    case 'load':
      void answer(message.requestId, () => load(message.name))
      return
    case 'loadFile':
      void answer(message.requestId, () => loadFile(message.file))
      return
    case 'new': {
      if (!world) return
      let created: SimState
      try {
        created = openWar(world, message)
      } catch (error) {
        console.error('The new war could not be opened:', error)
        post({ type: 'newWarFailed' })
        return
      }
      // The war in progress is handed over to be stored before another takes its place, and nothing changes it after.
      void autosave()
      guard.clear()
      state = created
      side = message.side
      warName = undefined
      opened(undefined)
      settled()
      break
    }
    case 'save':
      void answer(message.requestId, () => saveAs(message.name))
      return
    case 'saveFile':
      void answer(message.requestId, () => fileOf(message.save))
      return
    case 'saveWarFile':
      void answer(message.requestId, () => warFile(message.name))
      return
    case 'time':
      if (guard.stopped && message.paused === false) post({ type: 'refused', reason: WAR_STOPPED })
      else if (message.paused === false) start()
      else if (message.paused) paused = true
      if (message.limit !== undefined) limit = message.limit ?? Infinity
      if (message.compression !== undefined && COMPRESSIONS.includes(message.compression)) {
        chosen = message.compression
        slowed = false
        // Chosen while a strike is watched, it is what the player wants now: the watch holds it again at its next stage.
        limit = Infinity
      }
      break
    case 'watch':
      watch = message.shipId
      break
  }
  postView()
}

setInterval(() => {
  frame()
  // Last, so the view is on its way to the page before the war is copied to be stored.
  if (state && autosaveDue({ since, now: { warTime: state.time, at: performance.now() }, changed })) void autosave()
}, FRAME_MS)

function frame(): void {
  const now = performance.now()
  const elapsed = (now - lastFrame) / 1000
  lastFrame = now
  if (!state || !world || paused) return
  // The war is over: the clock stays stopped.
  if (state.ended) {
    paused = true
    postView()
    return
  }
  owedSeconds += elapsed * speedNow()
  if (owedSeconds < tickSeconds(state)) return
  changed = true
  guard.attempt(run)
  postView()
}
