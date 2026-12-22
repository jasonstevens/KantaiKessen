import { gunzipSync, gzipSync } from 'node:zlib'
import { beforeAll, describe, expect, it } from 'vitest'
import { timeFromGmt } from '../sim/core/clock.ts'
import { STATE_FORMAT, type SimState } from '../sim/state.ts'
import { advanceSeconds } from '../sim/step.ts'
import { createWar } from '../sim/war/scenario.ts'
import { loadWorld } from '../sim/world/testWorld.ts'
import { type FiledWar, MOST_FILE_BYTES, checkWar, readSaveFile, saveFileName, writeSaveFile } from './saveFile.ts'

const world = loadWorld()
let war: FiledWar

beforeAll(() => {
  const state = createWar(world, '1941-12-08', 7)
  state.human = 'japan'
  advanceSeconds(state, world, 86400)
  war = { name: 'Off Sydney', side: 'japan', state }
})

/** A file with what is in a good one changed. */
async function altered(change: (file: Record<string, any>) => void): Promise<Blob> {
  const file = JSON.parse(gunzipSync(await (await writeSaveFile(war)).arrayBuffer()).toString()) as Record<string, any>
  change(file)
  return new Blob([gzipSync(JSON.stringify(file))])
}

async function open(file: Blob): Promise<void> {
  checkWar(await readSaveFile(file), world)
}

describe('a war saved to a file', () => {
  it('comes back the very same, and plays on the same', async () => {
    const read = await readSaveFile(await writeSaveFile(war))
    expect(read).toStrictEqual(war)
    checkWar(read, world)
    // The trial was of a copy.
    expect(read.state).toStrictEqual(war.state)

    const kept: SimState = structuredClone(war.state)
    advanceSeconds(read.state, world, 86400)
    advanceSeconds(kept, world, 86400)
    expect(read.state).toStrictEqual(kept)
  })

  it('keeps what JSON alone would lose', async () => {
    const state = structuredClone(war.state)
    state.taskForces[0]!.heading = -0
    ;(state.ships[0] as { tubes?: number[] | undefined }).tubes = undefined
    const read = await readSaveFile(await writeSaveFile({ ...war, state }))
    expect(read.state).toStrictEqual(state)
    expect(Object.is(read.state.taskForces[0]!.heading, -0)).toBe(true)
    expect('tubes' in read.state.ships[0]!).toBe(true)
  })

  it('is named for the war and its date, with nothing a file name can’t have', () => {
    expect(saveFileName('Off Sydney', timeFromGmt(1943, 3, 3))).toBe('Kantai Kessen - Off Sydney, 3 March 1943.kantai')
    expect(saveFileName('../a:b', timeFromGmt(1943, 3, 3))).toBe('Kantai Kessen - ..-a-b, 3 March 1943.kantai')
  })
})

describe('a file that is refused', () => {
  it('is one that isn’t a saved game', async () => {
    for (const file of [new Blob([]), new Blob(['a photograph']), new Blob([gzipSync('not JSON')]), new Blob([gzipSync('[]')]), new Blob([gzipSync('{"kind":"something else"}')])]) {
      await expect(readSaveFile(file)).rejects.toThrow('not a Kantai Kessen saved game')
    }
  })

  it('is one of another version of the game', async () => {
    await expect(readSaveFile(await altered(file => (file.format = STATE_FORMAT - 1)))).rejects.toThrow('another version')
    await expect(readSaveFile(await altered(file => (file.format = STATE_FORMAT + 1)))).rejects.toThrow('another version')
  })

  it('is one cut short or altered', async () => {
    const whole = await writeSaveFile(war)
    await expect(readSaveFile(whole.slice(0, whole.size - 20))).rejects.toThrow('damaged or incomplete')
    const bytes = new Uint8Array(await whole.arrayBuffer())
    bytes[bytes.length >> 1]! ^= 0xff
    await expect(readSaveFile(new Blob([bytes]))).rejects.toThrow('damaged or incomplete')
  })

  it('is one that unpacks to far more than a war', async () => {
    const bomb = new Blob([gzipSync(Buffer.alloc(5_000_000, 32))])
    await expect(readSaveFile(bomb, 1_000_000)).rejects.toThrow('far larger')
    await expect(readSaveFile({ size: MOST_FILE_BYTES + 1 } as Blob)).rejects.toThrow('far larger')
  })

  it('is one whose war doesn’t hold together', async () => {
    const wrongs: ((file: Record<string, any>) => void)[] = [
      file => (file.side = 'neither'),
      file => (file.state = []),
      file => (file.state.format = 1),
      file => delete file.state.taskForces,
      file => (file.state.ships = {}),
      file => (file.state.ships[0].id = 'no-such-ship'),
      file => (file.state.ships[0].id = 'constructor'),
      file => (file.state.squadrons[0].aircraft = 'toString'),
      file => (file.state.time = 1e300),
      file => (file.state.human = 'allies'),
      file => (file.state.taskForces[0].position = { lat: 900, lon: 0 }),
      file => (file.state.taskForces[0].route = 'nowhere'),
      file => (file.state.random = null),
      file => (file.state.messages = [null]),
      // Right in its parts, and yet no war: the trial finds it.
      file => file.state.flights.forEach((flight: Record<string, unknown>) => delete flight.position),
    ]
    for (const wrong of wrongs) {
      const refusal = await open(await altered(wrong)).then(() => 'taken', (error: unknown) => String(error))
      expect(refusal, String(wrong)).toContain('damaged or incomplete')
    }
  })

  it('is one that reaches for an object’s own machinery', async () => {
    const json = gunzipSync(await (await writeSaveFile(war)).arrayBuffer()).toString()
    const file = new Blob([gzipSync(json.replace('"brokenOff":{', '"brokenOff":{"__proto__":{"x":1},'))])
    await expect(readSaveFile(file)).rejects.toThrow('damaged or incomplete')
    const endless = new Blob([gzipSync(json.replace('"brokenOff":{', `"brokenOff":{"a":${'['.repeat(5000)}${']'.repeat(5000)},`))])
    await expect(readSaveFile(endless)).rejects.toThrow('damaged or incomplete')
    const infinite = new Blob([gzipSync(json.replace('"brokenOff":{', '"brokenOff":{"a":1e999,'))])
    await expect(readSaveFile(infinite)).rejects.toThrow('damaged or incomplete')
  })

  it('gives a name that is one plain line', async () => {
    expect((await readSaveFile(await altered(file => (file.name = ' <b>A</b>\n\u202e\u0000war ')))).name).toBe('<b>A</b> war')
    expect((await readSaveFile(await altered(file => (file.name = 'x'.repeat(5000))))).name).toHaveLength(80)
    expect((await readSaveFile(await altered(file => (file.name = ' \n ')))).name).toBe('Saved war')
  })
})
