import { useCallback, useEffect, useRef, useState } from 'react'
import type { Command } from '../../sim/command.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { DiaryView } from '../../sim/diaryView.ts'
import type { SideView } from '../../sim/view.ts'
import { createLandMask, type LandMask } from '../../sim/world/landMask.ts'
import { type AlertSettings, keptAlertSettings, readAlertSettings } from '../../worker/alerts.ts'
import type { Answer, Clock, FromWorker, ScenarioChoice, ToWorker, WhatIfChoice } from '../../worker/protocol.ts'
import type { ChartPlace, SaveSummary } from '../../worker/saves.ts'
import { useAutosave } from '../save/autosaveSetting.ts'
import { type Alert, letGo, withTold } from '../shell/alertStack.ts'

/** The clock before the worker has said anything of it. */
const CLOCK_UNKNOWN: Clock = { paused: true, chosen: 60, speed: 60, resumesAt: 60, slowed: false, hasRun: false }

/** Where the browser keeps the alert settings, which apply to every war. */
const ALERTS_KEY = 'kantai-kessen.alerts'
/** How long leaving the page is held up for the war to be saved. */
const LEAVING_MS = 60

function storedAlertSettings(): AlertSettings {
  try {
    return readAlertSettings(JSON.parse(localStorage.getItem(ALERTS_KEY) ?? 'null'))
  } catch {
    return readAlertSettings(undefined)
  }
}

export interface Sim {
  /** The land mask and the scenarios have loaded, so a war can be started or loaded. */
  ready: boolean
  /** They could not be, so nothing can until "Try again" does it. */
  notReady: boolean
  /** Loads the game's data afresh. */
  tryAgain: () => void
  /** The war stopped on an error in the simulation: it can't go on or be saved, and another must be loaded or begun. */
  stopped: boolean
  /** The new war asked for could not be opened. */
  newWarFailed: boolean
  dismissNewWarFailed: () => void
  /** Undefined until a war is started or loaded. */
  view: SideView | undefined
  /** The land mask, for the chart to tell land from sea under the pointer. */
  mask: LandMask | undefined
  /** The scenarios a war can open from. */
  scenarios: ScenarioChoice[]
  /** The what-ifs a war can be started with. */
  whatIfs: WhatIfChoice[]
  clock: Clock
  /** When the latest view arrived, by the page's clock: the chart glides what moves on from it between views. */
  viewAt: number
  /** The last refusal from the simulation, with a count so the same reason shows again. */
  refusal: { reason: string; count: number } | undefined
  /** The last warning on an order the simulation took (a force without the fuel for it), counted the same way. */
  warning: { reason: string; about?: 'unloading' | undefined; count: number } | undefined
  /** Why the last autosave could not be stored, counted the same way: told once, until one is stored again. */
  autosaveFailure: { reason: string; count: number } | undefined
  /** Alerts not yet dismissed, the oldest first. */
  alerts: Alert[]
  /** Dismisses cards, by what each is about. */
  dismissAlerts: (keys: string[]) => void
  /** The war diary as it was when last asked for, whole. */
  diary: readonly DiaryView[]
  askDiary: () => void
  alertSettings: AlertSettings
  setAlertSettings: (settings: AlertSettings) => void
  send: (command: Command) => void
  setPaused: (paused: boolean) => void
  setCompression: (compression: number) => void
  /** Holds the clock under a speed while a strike is watched, without touching the one chosen; none lets it go. */
  setLimit: (limit: number | undefined) => void
  /** Names the ship the player has open, which the view then carries in full. */
  watch: (shipId: string | undefined) => void
  /** Tells where the player has the chart, to be kept with a save. */
  chartAt: (place: ChartPlace) => void
  /** Opens a new war from a scenario, in place of the one in progress. */
  newWar: (scenario: string, side: Side, whatIfs: string[], staffFleet: boolean) => void
  /** Saves the war as it is now under a name, replacing any save of that name. */
  save: (name: string) => Promise<void>
  load: (save: SaveSummary) => Promise<void>
  /** A save as a file, or the war as it is now under a name. */
  saveFile: (from: { save: SaveSummary } | { name: string }) => Promise<Required<Answer>>
  /** Adds the war in a file to the saves, once it has passed its checks, and says what it was called there. */
  loadFile: (file: Blob) => Promise<string>
}

/** Runs the simulation in its worker and keeps the latest view of it. */
export function useSim(): Sim {
  const workerRef = useRef<Worker | undefined>(undefined)
  const pending = useRef(new Map<number, { resolve: (answer: Answer | undefined) => void; reject: (reason: Error) => void }>())
  const nextRequest = useRef(1)
  const [view, setView] = useState<SideView>()
  const [mask, setMask] = useState<LandMask>()
  const [scenarios, setScenarios] = useState<ScenarioChoice[]>([])
  const [whatIfs, setWhatIfs] = useState<WhatIfChoice[]>([])
  const [clock, setClock] = useState(CLOCK_UNKNOWN)
  const [viewAt, setViewAt] = useState(0)
  const [notReady, setNotReady] = useState(false)
  /** How many times the game's data has been asked for: each time in a worker of its own. */
  const [attempt, setAttempt] = useState(1)
  const [stopped, setStopped] = useState(false)
  const [newWarFailed, setNewWarFailed] = useState(false)
  const [refusal, setRefusal] = useState<{ reason: string; count: number }>()
  const [warning, setWarning] = useState<{ reason: string; about?: 'unloading' | undefined; count: number }>()
  const [autosaveFailure, setAutosaveFailure] = useState<{ reason: string; count: number }>()
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [alertSettings, setAlertSettingsState] = useState(storedAlertSettings)

  const [diary, setDiary] = useState<readonly DiaryView[]>([])

  const post = useCallback((message: ToWorker, transfer: Transferable[] = []) => {
    workerRef.current?.postMessage(message, transfer)
  }, [])

  useEffect(() => {
    const worker = new Worker(new URL('../../worker/simWorker.ts', import.meta.url), { type: 'module' })
    workerRef.current = worker
    /** The war on screen has run: a view of one that hasn't is another war's, and the last one's alerts go. */
    let ran = false
    worker.onmessage = (event: MessageEvent<FromWorker>) => {
      const message = event.data
      switch (message.type) {
        case 'alerts':
          setAlerts(previous => withTold(previous, message.alerts))
          break
        case 'autosaveFailed':
          setAutosaveFailure(previous => ({ reason: message.reason, count: (previous?.count ?? 0) + 1 }))
          break
        case 'diary':
          setDiary(message.entries)
          break
        case 'done':
          pending.current.get(message.requestId)?.resolve(message.answer)
          pending.current.delete(message.requestId)
          break
        case 'failed':
          pending.current.get(message.requestId)?.reject(new Error(message.reason))
          pending.current.delete(message.requestId)
          break
        case 'newWarFailed':
          setNewWarFailed(true)
          break
        case 'notReady':
          setNotReady(true)
          break
        case 'refused':
          setRefusal(previous => ({ reason: message.reason, count: (previous?.count ?? 0) + 1 }))
          break
        case 'warned':
          setWarning(previous => ({ reason: message.reason, about: message.about, count: (previous?.count ?? 0) + 1 }))
          break
        case 'scenarios':
          answered = true
          setScenarios(message.scenarios)
          setWhatIfs(message.whatIfs)
          break
        case 'view':
          setView(message.view)
          setViewAt(performance.now())
          setClock(message.clock)
          if (ran && !message.clock.hasRun) {
            setAlerts([])
            setDiary([])
          }
          // Started again whichever way, or at another speed: no card is holding the clock now.
          else if (!message.clock.paused && !message.clock.slowed) setAlerts(letGo)
          ran = message.clock.hasRun
          setStopped(message.stopped)
          break
        case 'warStopped':
          setClock(previous => ({ ...previous, paused: true }))
          setStopped(true)
          break
      }
    }
    let cancelled = false
    let answered = false
    // A worker that can't be loaded or started says so here and nowhere else.
    worker.onerror = event => {
      console.error('The simulation has failed:', event.message)
      if (!answered) setNotReady(true)
    }
    // GSHHG's mask, and its finer level from OpenStreetMap's coast in the harbours (`landMask.ts`).
    const bytes = (path: string): Promise<ArrayBuffer> => fetch(`${import.meta.env.BASE_URL}${path}`).then(response => {
      if (!response.ok) throw new Error(`${path}: ${response.status}`)
      return response.arrayBuffer()
    })
    void Promise.all([bytes('world/land-mask.bin'), bytes('world/osm/land-mask.bin')])
      .then(([buffer, fine]) => {
        if (cancelled) return
        setMask(createLandMask(new Uint8Array(buffer.slice(0)), new Uint8Array(fine.slice(0))))
        worker.postMessage({ type: 'init', mask: buffer, fineMask: fine } satisfies ToWorker, [buffer, fine])
        worker.postMessage({ type: 'alertSettings', settings: storedAlertSettings() } satisfies ToWorker)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        console.error('The land could not be loaded:', error)
        setNotReady(true)
      })
    return () => {
      cancelled = true
      worker.terminate()
    }
  }, [attempt])
  const tryAgain = useCallback(() => {
    setNotReady(false)
    setAttempt(previous => previous + 1)
  }, [])

  const autosave = useAutosave()
  useEffect(() => post({ type: 'autosaveSetting', on: autosave }), [attempt, autosave, post])
  // The war is saved as the page is hidden, and as it closes or is left. A browser ends the worker with the page and
  // waits for neither, so leaving is held up for the few milliseconds the worker needs to hand the war over.
  const inWar = view !== undefined
  useEffect(() => {
    if (!inWar || !autosave) return
    let left = -Infinity
    const onHide = (): void => {
      if (document.visibilityState === 'hidden') post({ type: 'autosave' })
    }
    const onLeave = (): void => {
      post({ type: 'autosave' })
      // Once, though a browser tells of it twice.
      if (performance.now() - left < 1000) return
      left = performance.now()
      while (performance.now() - left < LEAVING_MS);
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('beforeunload', onLeave)
    window.addEventListener('pagehide', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('beforeunload', onLeave)
      window.removeEventListener('pagehide', onLeave)
    }
  }, [autosave, inWar, post])

  const send = useCallback((command: Command) => post({ type: 'command', command }), [post])
  const setPaused = useCallback((value: boolean) => post({ type: 'time', paused: value }), [post])
  const setCompression = useCallback((value: number) => post({ type: 'time', compression: value }), [post])
  const setLimit = useCallback((value: number | undefined) => post({ type: 'time', limit: value ?? null }), [post])
  const watch = useCallback((shipId: string | undefined) => post({ type: 'watch', shipId }), [post])
  const askDiary = useCallback(() => post({ type: 'diary' }), [post])
  const chartAt = useCallback((place: ChartPlace) => post({ type: 'chart', place }), [post])
  const newWar = useCallback((scenario: string, side: Side, whatIfs: string[], staffFleet: boolean) => {
    setAlerts([])
    setDiary([])
    setNewWarFailed(false)
    post({ type: 'new', seed: Date.now() >>> 0, side, scenario, whatIfs, staffFleet })
  }, [post])
  /** Asks something of the worker that it answers. */
  const ask = useCallback((message: (requestId: number) => ToWorker) => new Promise<Answer | undefined>((resolve, reject) => {
    const requestId = nextRequest.current++
    pending.current.set(requestId, { resolve, reject })
    post(message(requestId))
  }), [post])
  const load = useCallback(async (save: SaveSummary) => {
    await ask(requestId => ({ type: 'load', requestId, name: save.name }))
    setAlerts([])
    setDiary([])
  }, [ask])
  const save = useCallback(async (name: string) => {
    await ask(requestId => ({ type: 'save', requestId, name }))
  }, [ask])
  const saveFile = useCallback(async (from: { save: SaveSummary } | { name: string }) => {
    const answer = await ask(requestId => ('save' in from ? { type: 'saveFile', requestId, save: from.save.name } : { type: 'saveWarFile', requestId, name: from.name }))
    if (!answer?.file) throw new Error('The file could not be made.')
    return { name: answer.name, file: answer.file }
  }, [ask])
  const loadFile = useCallback(async (file: Blob) => (await ask(requestId => ({ type: 'loadFile', requestId, file })))?.name ?? '', [ask])
  const dismissNewWarFailed = useCallback(() => setNewWarFailed(false), [])
  const dismissAlerts = useCallback((keys: string[]) => setAlerts(previous => previous.filter(alert => !keys.includes(alert.key))), [])
  const setAlertSettings = useCallback((settings: AlertSettings) => {
    setAlertSettingsState(settings)
    post({ type: 'alertSettings', settings })
    try {
      localStorage.setItem(ALERTS_KEY, JSON.stringify(keptAlertSettings(settings)))
    } catch {
      // Without storage the settings last until the page is closed.
    }
  }, [post])

  return { ready: mask !== undefined && scenarios.length > 0, notReady, tryAgain, stopped, newWarFailed, dismissNewWarFailed, view, mask, scenarios, whatIfs, clock, viewAt, refusal, warning, autosaveFailure, alerts, dismissAlerts, diary, askDiary, alertSettings, setAlertSettings, send, setPaused, setCompression, setLimit, watch, chartAt, newWar, save, load, saveFile, loadFile }
}
