/// <reference lib="webworker" />
import { applyCommand } from '../sim/command.ts'
import { bundledData } from '../data/bundle.ts'
import { scenarioStart, timeOfDate } from '../sim/data/check.ts'
import type { GameData } from '../sim/data/schema.ts'
import { STATE_FORMAT, type SimState, type World } from '../sim/state.ts'
import { advance, tickSeconds } from '../sim/step.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import { buildView, messageView } from '../sim/view.ts'
import { createWar } from '../sim/war/scenario.ts'
import { createLandMask } from '../sim/world/landMask.ts'
import { isOpenSea } from '../sim/world/pathfinding.ts'
import { type AlertSettings, alertAction, defaultAlertSettings } from './alerts.ts'
import { COMPRESSIONS, type FromWorker, type ToWorker, type WhatIfChoice } from './protocol.ts'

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

let world: World | undefined
let state: SimState | undefined
let side: Side = 'allies'
let paused = true
let compression = 60
/** Seconds of the war owed but not yet a whole tick. */
let owedSeconds = 0
let lastFrame = performance.now()
let alertSettings: AlertSettings = defaultAlertSettings()
/** The ship the player has open, which the view carries in full. */
let watch: string | undefined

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
      const action = alertAction(alertSettings, message)
      if (action === 'log') continue
      alerts.push({ message: messageView(world, message), action })
      if (action === 'pause') paused = true
      if (action === 'slow') compression = 1
      if (action !== 'show') stopped = true
    }
  }
  if (stopped || count === MAX_TICKS_PER_FRAME) owedSeconds = 0
  if (alerts.length > 0) post({ type: 'alerts', alerts })
}

function post(message: FromWorker): void {
  self.postMessage(message)
}

function postView(): void {
  if (state && world) post({ type: 'view', view: buildView(state, world, side, watch), paused, compression })
}

self.onmessage = (event: MessageEvent<ToWorker>) => {
  const message = event.data
  switch (message.type) {
    case 'alertSettings':
      alertSettings = message.settings
      return
    case 'command': {
      if (!state || !world) return
      const result = applyCommand(state, world, side, message.command)
      if (!result.ok) post({ type: 'refused', reason: result.reason })
      else if (result.warning !== undefined) post({ type: 'warned', reason: result.warning })
      break
    }
    case 'init':
      world = { mask: createLandMask(new Uint8Array(message.mask), new Uint8Array(message.fineMask)), data: bundledData() }
      post({
        type: 'scenarios',
        scenarios: Object.entries(world.data.scenarios).map(([id, scenario]) => ({ id, name: scenario.name, startTime: scenarioStart(scenario) })),
        whatIfs: whatIfChoices(world.data),
      })
      // Worked out now, not in the middle of the first order to sail somewhere.
      isOpenSea(world.mask, { lat: 0, lon: -160 })
      return
    case 'load':
      if (message.state.format !== STATE_FORMAT) {
        post({ type: 'refused', reason: "This save is from another version of the game and can't be loaded." })
        return
      }
      state = message.state
      side = message.side
      paused = true
      owedSeconds = 0
      break
    case 'new':
      if (!world) return
      state = createWar(world, message.scenario, message.seed, message.whatIfs)
      side = message.side
      state.human = side
      paused = true
      owedSeconds = 0
      break
    case 'save':
      if (state) post({ type: 'saved', requestId: message.requestId, state, side })
      return
    case 'time':
      if (message.paused !== undefined) paused = message.paused
      if (message.compression !== undefined && COMPRESSIONS.includes(message.compression)) compression = message.compression
      break
    case 'watch':
      watch = message.shipId
      break
  }
  postView()
}

setInterval(() => {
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
  owedSeconds += elapsed * compression
  if (owedSeconds < tickSeconds(state)) return
  run()
  postView()
}, FRAME_MS)
