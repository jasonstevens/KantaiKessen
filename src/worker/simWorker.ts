/// <reference lib="webworker" />
import { applyCommand } from '../sim/command.ts'
import { STATE_FORMAT, type SimState, type World, createState } from '../sim/state.ts'
import { THEATRE_TICK_SECONDS, advance } from '../sim/step.ts'
import type { Side } from '../sim/unit/taskForce.ts'
import { buildView } from '../sim/view.ts'
import { createLandMask } from '../sim/world/landMask.ts'
import { COMPRESSIONS, type FromWorker, type ToWorker } from './protocol.ts'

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

function post(message: FromWorker): void {
  self.postMessage(message)
}

function postView(): void {
  if (state) post({ type: 'view', view: buildView(state, side), paused, compression })
}

self.onmessage = (event: MessageEvent<ToWorker>) => {
  const message = event.data
  switch (message.type) {
    case 'command': {
      if (!state || !world) return
      const result = applyCommand(state, world, side, message.command)
      if (!result.ok) post({ type: 'refused', reason: result.reason })
      break
    }
    case 'init':
      world = { mask: createLandMask(new Uint8Array(message.mask)) }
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
      state = createState(message.seed, message.startTime)
      side = message.side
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
  }
  postView()
}

setInterval(() => {
  const now = performance.now()
  const elapsed = (now - lastFrame) / 1000
  lastFrame = now
  if (!state || !world || paused) return
  owedSeconds += elapsed * compression
  const ticks = Math.min(MAX_TICKS_PER_FRAME, Math.floor(owedSeconds / THEATRE_TICK_SECONDS))
  if (ticks === 0) return
  owedSeconds -= ticks * THEATRE_TICK_SECONDS
  if (ticks === MAX_TICKS_PER_FRAME) owedSeconds = 0
  advance(state, world, ticks)
  postView()
}, FRAME_MS)
