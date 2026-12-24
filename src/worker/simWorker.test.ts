import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type SimState, createState } from '../sim/state.ts'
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
vi.mock('../sim/view.ts', () => ({ buildView: sim.buildView, messageView: vi.fn() }))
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
    expect(of('view').at(-1)).toMatchObject({ paused: false, stopped: false })
    sim.advance.mockImplementation((state: SimState) => {
      state.time += 60
      throw new Error('Half way')
    })
    await vi.advanceTimersByTimeAsync(1000)
  }

  it('in a tick stops the war, says so once and logs it', async () => {
    await failInTick()
    expect(of('warStopped')).toHaveLength(1)
    expect(of('view').at(-1)).toMatchObject({ paused: true, stopped: true })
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

  it('is what a loaded war opens at, stopped, and is not carried to a new one', async () => {
    start()
    send({ type: 'time', compression: 14400 })
    store.read.mockResolvedValue({ summary: { name: 'Off Sydney', side: 'japan', asLeft: { chart: place, compression: 600 } }, state: createState(2, 0) })
    send({ type: 'load', requestId: 7, name: 'Off Sydney' })
    await settle()
    expect(of('view').at(-1)).toMatchObject({ paused: true, compression: 600 })
    start(3)
    expect(of('view').at(-1)).toMatchObject({ paused: true, compression: 60 })
    order()
    send({ type: 'autosave' })
    expect(store.left.at(-1)).toEqual({ chart: undefined, compression: 60 })
  })

  it('is a minute a second for a save that did not keep it', async () => {
    start()
    send({ type: 'time', compression: 14400 })
    await load(createState(2, 0))
    expect(of('view').at(-1)).toMatchObject({ paused: true, compression: 60 })
  })
})
