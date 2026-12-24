import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type SimState, createState } from '../sim/state.ts'
import { defaultAlertSettings } from './alerts.ts'
import type { FromWorker, ToWorker } from './protocol.ts'
import type { SavedWar } from './saves.ts'

/**
 * The worker as the page meets it, by its messages: what an error in the simulation does to a war, and that the war in
 * progress is kept before another replaces it. The simulation and the browser's storage are stood in for.
 */
const sim = vi.hoisted(() => ({ advance: vi.fn(), applyCommand: vi.fn(), buildView: vi.fn(), createWar: vi.fn() }))
const store = vi.hoisted(() => ({ order: [] as string[], autosaves: [] as unknown[], left: [] as unknown[], read: vi.fn() }))

vi.mock('../data/bundle.ts', () => ({ bundledData: () => ({ scenarios: {}, whatIfs: {}, ships: {} }) }))
vi.mock('../sim/world/landMask.ts', () => ({ createLandMask: (mask: Uint8Array) => {
  if (mask.length === 0) throw new Error('No land')
  return {}
} }))
vi.mock('../sim/world/pathfinding.ts', () => ({ isOpenSea: () => true }))
vi.mock('../sim/command.ts', () => ({ applyCommand: sim.applyCommand }))
vi.mock('../sim/step.ts', () => ({ advance: sim.advance, tickSeconds: () => 60 }))
vi.mock('../sim/view.ts', () => ({ buildView: sim.buildView, messageView: (_world: unknown, message: unknown) => message }))
vi.mock('../sim/war/scenario.ts', () => ({ createWar: sim.createWar }))
vi.mock('./saveFile.ts', () => ({ OTHER_VERSION: 'other version', SaveFileError: Error, checkWar: vi.fn(), readSaveFile: vi.fn(), saveFileName: vi.fn(), writeSaveFile: vi.fn() }))
vi.mock('./saves.ts', () => ({
  addSave: vi.fn(),
  fileTitle: vi.fn(),
  openDatabase: () => Promise.resolve(),
  readSave: store.read,
  storageReason: () => 'full',
  writeAutosave: (war: SavedWar) => {
    store.order.push('autosave')
    store.autosaves.push(war.state)
    store.left.push(war.asLeft)
    return Promise.resolve()
  },
  writeSave: () => Promise.resolve(),
}))

const posted: FromWorker[] = []
const page: { postMessage: (message: FromWorker) => void; onmessage: (event: { data: ToWorker }) => void } = { postMessage: message => posted.push(message), onmessage: () => undefined }
const send = (message: ToWorker): void => page.onmessage({ data: message })
const of = <T extends FromWorker['type']>(type: T) => posted.filter((message): message is Extract<FromWorker, { type: T }> => message.type === type)
const settle = (): Promise<unknown> => vi.advanceTimersByTimeAsync(0)
const start = (seed = 1): void => send({ type: 'new', seed, side: 'allies', scenario: 'x', whatIfs: [] })
const order = (): void => send({ type: 'command', command: { type: 'ClearRoute', taskForceId: 1 } })
const load = async (state: SimState): Promise<void> => {
  store.read.mockImplementation(() => {
    store.order.push('read')
    return Promise.resolve({ summary: { name: 'Off Sydney', side: 'japan' }, state })
  })
  send({ type: 'load', requestId: 7, name: 'Off Sydney' })
  await settle()
}

beforeEach(async () => {
  vi.useFakeTimers()
  vi.resetModules()
  vi.stubGlobal('self', page)
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  posted.length = 0
  store.order.length = 0
  store.autosaves.length = 0
  store.left.length = 0
  sim.advance.mockReset().mockImplementation((state: SimState) => {
    state.time += 60
  })
  sim.applyCommand.mockReset().mockReturnValue({ ok: true })
  sim.buildView.mockReset().mockImplementation((state: SimState) => ({ time: state.time }))
  sim.createWar.mockReset().mockImplementation((_world: unknown, _scenario: string, seed: number) => createState(seed, 0))
  await import('./simWorker.ts')
  send({ type: 'init', mask: new ArrayBuffer(1), fineMask: new ArrayBuffer(1) })
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('an error in the simulation', () => {
  /** A war that runs a while, then fails half way through a tick. */
  const failInTick = async (): Promise<void> => {
    start()
    send({ type: 'time', paused: false, compression: 3600 })
    await vi.advanceTimersByTimeAsync(1000)
    expect(of('view').at(-1)).toMatchObject({ clock: { paused: false }, stopped: false })
    sim.advance.mockImplementation((state: SimState) => {
      state.time += 60
      throw new Error('Half way')
    })
    await vi.advanceTimersByTimeAsync(1000)
  }

  it('in a tick stops the war, says so once and logs it', async () => {
    await failInTick()
    expect(of('warStopped')).toHaveLength(1)
    expect(of('view').at(-1)).toMatchObject({ clock: { paused: true }, stopped: true })
    expect(console.error).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ message: 'Half way' }))
    const ticks = sim.advance.mock.calls.length
    send({ type: 'time', paused: false })
    await vi.advanceTimersByTimeAsync(5000)
    expect(sim.advance).toHaveBeenCalledTimes(ticks)
    expect(of('refused')).toHaveLength(1)
  })

  it('in an order does the same, and no more orders are taken', async () => {
    start()
    sim.applyCommand.mockImplementation(() => {
      throw new Error('Half done')
    })
    order()
    expect(of('warStopped')).toHaveLength(1)
    order()
    expect(sim.applyCommand).toHaveBeenCalledTimes(1)
    expect(of('refused').at(-1)!.reason).toContain('stopped on an error')
  })

  it('keeps the war from being saved, by itself or by name', async () => {
    await failInTick()
    const saved = store.autosaves.length
    send({ type: 'autosave' })
    await vi.advanceTimersByTimeAsync(10 * 60_000)
    expect(store.autosaves).toHaveLength(saved)
    send({ type: 'save', requestId: 3, name: 'Damaged' })
    await settle()
    expect(of('failed')).toMatchObject([{ requestId: 3, reason: expect.stringContaining('stopped on an error') }])
  })

  it('is over with once another war is loaded, which plays and is saved', async () => {
    await failInTick()
    const saved = store.autosaves.length
    sim.advance.mockImplementation((state: SimState) => {
      state.time += 60
    })
    const other = createState(2, 0)
    await load(other)
    expect(store.autosaves).toHaveLength(saved)
    expect(of('view').at(-1)).toMatchObject({ stopped: false })
    order()
    send({ type: 'autosave' })
    expect(store.autosaves.at(-1)).toBe(other)
  })

  it('as a new war is opened leaves the war in progress as it was', () => {
    start()
    order()
    sim.createWar.mockImplementation(() => {
      throw new Error('No such ship')
    })
    start(2)
    expect(of('newWarFailed')).toHaveLength(1)
    expect(of('warStopped')).toHaveLength(0)
    expect(store.autosaves).toHaveLength(0)
    order()
    expect(sim.applyCommand).toHaveBeenCalledTimes(2)
  })

  it('in making the data ready is told, and it can be done again', () => {
    const ready = of('scenarios').length
    send({ type: 'init', mask: new ArrayBuffer(0), fineMask: new ArrayBuffer(1) })
    expect(of('notReady')).toHaveLength(1)
    send({ type: 'init', mask: new ArrayBuffer(1), fineMask: new ArrayBuffer(1) })
    expect(of('scenarios')).toHaveLength(ready + 1)
  })
})

describe('the war in progress', () => {
  it('is autosaved before another is loaded, once the save asked for has been read', async () => {
    start()
    order()
    const first = sim.applyCommand.mock.calls[0]![0] as SimState
    store.order.length = 0
    await load(createState(2, 0))
    expect(store.order).toEqual(['read', 'autosave'])
    expect(store.autosaves).toEqual([first])
    expect(of('done')).toHaveLength(1)
  })

  it('is autosaved before a new one takes its place', () => {
    start()
    order()
    const first = sim.applyCommand.mock.calls[0]![0] as SimState
    start(2)
    expect(store.autosaves).toHaveLength(1)
    expect(store.autosaves[0]).toBe(first)
  })

  it('is not, where it has not changed or autosave is off', async () => {
    start()
    start(2)
    send({ type: 'autosaveSetting', on: false })
    order()
    await load(createState(3, 0))
    expect(store.autosaves).toHaveLength(0)
  })
})

describe('how the player left the chart and the clock', () => {
  const place = { lat: -9, lon: 160, scale: 120, globe: true }

  it('is kept with a save, outside the war', () => {
    start()
    send({ type: 'chart', place })
    send({ type: 'time', compression: 3600 })
    order()
    send({ type: 'autosave' })
    expect(store.left).toEqual([{ chart: place, compression: 3600 }])
  })

  it('keeps the speed chosen, not the one a watched strike holds it to', () => {
    start()
    send({ type: 'time', compression: 3600 })
    send({ type: 'time', limit: 10 })
    order()
    send({ type: 'autosave' })
    expect(store.left.at(-1)).toMatchObject({ compression: 3600 })
  })

  it('is what a loaded war opens at, stopped, and is not carried to a new one', async () => {
    start()
    send({ type: 'time', compression: 14400 })
    store.read.mockResolvedValue({ summary: { name: 'Off Sydney', side: 'japan', asLeft: { chart: place, compression: 600 } }, state: createState(2, 0) })
    send({ type: 'load', requestId: 7, name: 'Off Sydney' })
    await settle()
    expect(of('view').at(-1)).toMatchObject({ clock: { paused: true, chosen: 600, speed: 600, resumesAt: 600 } })
    start(3)
    expect(of('view').at(-1)).toMatchObject({ clock: { paused: true, chosen: 60 } })
    order()
    send({ type: 'autosave' })
    expect(store.left.at(-1)).toEqual({ chart: undefined, compression: 60 })
  })

  it('is a minute a second for a save that did not keep it', async () => {
    start()
    send({ type: 'time', compression: 14400 })
    await load(createState(2, 0))
    expect(of('view').at(-1)).toMatchObject({ clock: { paused: true, chosen: 60 } })
  })
})

describe('the clock', () => {
  const clock = () => of('view').at(-1)!.clock
  /** The next tick tells of these, and those after it of nothing. */
  const happens = (...kinds: string[]): void => {
    sim.advance.mockImplementationOnce((state: SimState) => {
      state.time += 60
      for (const kind of kinds) state.messages.push({ id: state.nextId++, time: state.time, side: 'allies', kind } as SimState['messages'][number])
    })
  }
  const run = (): Promise<unknown> => vi.advanceTimersByTimeAsync(1000)
  const HOUR = 3600
  beforeEach(() => {
    start()
    send({ type: 'alertSettings', settings: { ...defaultAlertSettings(), own: { ...defaultAlertSettings().own, look: 'slow' } } })
    send({ type: 'time', compression: HOUR })
    send({ type: 'time', paused: false })
  })

  it('stopped by an alert goes on at the speed chosen', async () => {
    happens('battleBegins')
    await run()
    expect(clock()).toMatchObject({ paused: true, chosen: HOUR, resumesAt: HOUR })
    expect(sim.advance).toHaveBeenCalledTimes(1)
    send({ type: 'time', paused: false })
    expect(clock()).toMatchObject({ paused: false, speed: HOUR })
  })

  it('makes one stop of several on one tick', async () => {
    happens('battleBegins', 'shipDisabled', 'shipRunningDry')
    await run()
    expect(of('alerts')).toHaveLength(1)
    expect(of('alerts')[0]!.alerts).toHaveLength(3)
    send({ type: 'time', paused: false })
    await run()
    expect(clock()).toMatchObject({ paused: false, speed: HOUR })
  })

  it('is stopped once by a raid in groups found in one minute, on one tick or two, and again by another raid', async () => {
    const raids = (...bearings: number[]): void => {
      sim.advance.mockImplementationOnce((state: SimState) => {
        state.time += 10
        for (const bearing of bearings) state.messages.push({ id: state.nextId++, time: state.time, side: 'allies', kind: 'airRaidDetected', taskForceId: 3, raid: { nmi: 60, bearing, fighters: 0 } })
      })
    }
    raids(241, 243)
    await run()
    expect(clock().paused).toBe(true)
    expect(of('alerts')[0]!.alerts.map(alert => alert.action)).toEqual(['pause', 'show'])
    send({ type: 'time', paused: false })
    raids(245)
    await run()
    expect(clock().paused).toBe(false)
    sim.advance.mockImplementationOnce((state: SimState) => {
      state.time += 60
    })
    raids(245)
    await run()
    expect(clock().paused).toBe(true)
  })

  it('slowed by an alert runs at real time, still with the speed chosen, and goes back to it when it is started again', async () => {
    happens('look')
    await run()
    expect(clock()).toMatchObject({ paused: false, slowed: true, speed: 1, chosen: HOUR, resumesAt: HOUR })
    const ticks = sim.advance.mock.calls.length
    await run()
    expect(sim.advance).toHaveBeenCalledTimes(ticks)
    // Space, and Space again.
    send({ type: 'time', paused: true })
    expect(clock()).toMatchObject({ paused: true, slowed: true, chosen: HOUR })
    send({ type: 'time', paused: false })
    expect(clock()).toMatchObject({ slowed: false, speed: HOUR })
    await run()
    expect(sim.advance.mock.calls.length).toBeGreaterThan(ticks)
  })

  it('stopped and slowed on one tick goes on at the speed chosen, stop after stop', async () => {
    for (let stops = 0; stops < 3; stops++) {
      happens('look', 'battleBegins', 'look')
      await run()
      expect(clock()).toMatchObject({ paused: true, slowed: true, chosen: HOUR, resumesAt: HOUR })
      send({ type: 'time', paused: false })
      expect(clock()).toMatchObject({ paused: false, slowed: false, speed: HOUR })
    }
  })

  it('keeps the speed when an order is given while it is stopped, as an answer on a card is', async () => {
    happens('shipDisabled', 'look')
    await run()
    order()
    send({ type: 'time', paused: false })
    expect(clock()).toMatchObject({ paused: false, speed: HOUR })
  })

  it('takes a speed chosen while it is slowed, and one chosen while it is stopped', async () => {
    happens('look')
    await run()
    send({ type: 'time', compression: 600 })
    expect(clock()).toMatchObject({ slowed: false, speed: 600, chosen: 600 })
    happens('battleBegins')
    await run()
    send({ type: 'time', compression: 14400 })
    expect(clock()).toMatchObject({ paused: true, resumesAt: 14400 })
  })

  it('is only held under the speed chosen while a strike is watched, through a stop and a slowing', async () => {
    send({ type: 'time', limit: 60 })
    expect(clock()).toMatchObject({ speed: 60, chosen: HOUR })
    happens('battleBegins', 'look')
    await vi.advanceTimersByTimeAsync(2000)
    expect(clock()).toMatchObject({ paused: true, resumesAt: 60, chosen: HOUR })
    send({ type: 'time', paused: false })
    expect(clock().speed).toBe(60)
    send({ type: 'time', limit: null })
    expect(clock().speed).toBe(HOUR)
  })

  it('of another war, begun or loaded, is stopped and has not run, with nothing of the last one\'s slowing left on it', async () => {
    for (const open of [async () => start(2), () => load(createState(2, 0))]) {
      send({ type: 'time', paused: false })
      happens('look')
      await run()
      expect(clock()).toMatchObject({ slowed: true, hasRun: true })
      await open()
      expect(clock()).toMatchObject({ paused: true, slowed: false, hasRun: false, chosen: 60, resumesAt: 60 })
      send({ type: 'time', paused: false })
      expect(clock()).toMatchObject({ hasRun: true, speed: 60 })
    }
  })
})
