import { useCallback, useEffect, useRef, useState } from 'react'
import type { Command } from '../../sim/command.ts'
import { timeFromGmt } from '../../sim/core/clock.ts'
import type { SimState } from '../../sim/state.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { SideView } from '../../sim/view.ts'
import { createLandMask, type LandMask } from '../../sim/world/landMask.ts'
import type { FromWorker, ToWorker } from '../../worker/protocol.ts'

export interface SavedState {
  state: SimState
  side: Side
}

export interface Sim {
  /** Undefined until the war has loaded. */
  view: SideView | undefined
  /** The land mask, for the chart to tell land from sea under the pointer. */
  mask: LandMask | undefined
  paused: boolean
  compression: number
  /** The last refusal from the simulation, with a count so the same reason shows again. */
  refusal: { reason: string; count: number } | undefined
  send: (command: Command) => void
  setPaused: (paused: boolean) => void
  setCompression: (compression: number) => void
  /** The war's whole state as it is now, for saving. */
  snapshot: () => Promise<SavedState>
  load: (saved: SavedState) => void
}

/** The war as it opens until scenarios exist: the day after Pearl Harbor, with nothing on the chart. */
const START_TIME = timeFromGmt(1941, 12, 8)

/** Runs the simulation in its worker and keeps the latest view of it. */
export function useSim(): Sim {
  const workerRef = useRef<Worker | undefined>(undefined)
  const pendingSaves = useRef(new Map<number, (saved: SavedState) => void>())
  const nextRequest = useRef(1)
  const [view, setView] = useState<SideView>()
  const [mask, setMask] = useState<LandMask>()
  const [paused, setPausedState] = useState(true)
  const [compression, setCompressionState] = useState(60)
  const [refusal, setRefusal] = useState<{ reason: string; count: number }>()

  const post = useCallback((message: ToWorker, transfer: Transferable[] = []) => {
    workerRef.current?.postMessage(message, transfer)
  }, [])

  useEffect(() => {
    const worker = new Worker(new URL('../../worker/simWorker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker
    worker.onmessage = (event: MessageEvent<FromWorker>) => {
      const message = event.data
      switch (message.type) {
        case 'refused':
          setRefusal(previous => ({ reason: message.reason, count: (previous?.count ?? 0) + 1 }))
          break
        case 'saved':
          pendingSaves.current.get(message.requestId)?.({ state: message.state, side: message.side })
          pendingSaves.current.delete(message.requestId)
          break
        case 'view':
          setView(message.view)
          setPausedState(message.paused)
          setCompressionState(message.compression)
          break
      }
    }
    let cancelled = false
    void fetch(`${import.meta.env.BASE_URL}world/land-mask.bin`)
      .then(response => response.arrayBuffer())
      .then(buffer => {
        if (cancelled) return
        setMask(createLandMask(new Uint8Array(buffer.slice(0))))
        worker.postMessage({ type: 'init', mask: buffer } satisfies ToWorker, [buffer])
        worker.postMessage({ type: 'new', seed: Date.now() >>> 0, side: 'allies', startTime: START_TIME } satisfies ToWorker)
      })
    return () => {
      cancelled = true
      worker.terminate()
    }
  }, [])

  const send = useCallback((command: Command) => post({ type: 'command', command }), [post])
  const setPaused = useCallback((value: boolean) => post({ type: 'time', paused: value }), [post])
  const setCompression = useCallback((value: number) => post({ type: 'time', compression: value }), [post])
  const load = useCallback((saved: SavedState) => post({ type: 'load', state: saved.state, side: saved.side }), [post])
  const snapshot = useCallback(() => new Promise<SavedState>(resolve => {
    const requestId = nextRequest.current++
    pendingSaves.current.set(requestId, resolve)
    post({ type: 'save', requestId })
  }), [post])

  return { view, mask, paused, compression, refusal, send, setPaused, setCompression, snapshot, load }
}
