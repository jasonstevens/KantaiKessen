import { describe, expect, it } from 'vitest'
import { applyCommand, type Command } from './command.ts'
import { timeFromGmt } from './core/clock.ts'
import { nextRandom } from './core/random.ts'
import { type SimState, createState } from './state.ts'
import { THEATRE_TICK_SECONDS, advance } from './step.ts'
import type { Side } from './unit/taskForce.ts'
import { distanceNmi } from './world/geometry.ts'
import { isLand } from './world/landMask.ts'
import { loadWorld } from './world/testWorld.ts'
import { buildView } from './view.ts'

const world = loadWorld()
const start = timeFromGmt(1941, 12, 8)

const script: { afterTicks: number; side: Side; command: Command }[] = [
  { afterTicks: 0, side: 'allies', command: { type: 'AddTaskForce', side: 'allies', name: 'Task Force 8', position: { lat: 21, lon: -158 } } },
  { afterTicks: 0, side: 'japan', command: { type: 'AddTaskForce', side: 'japan', name: 'Striking Force', position: { lat: 34.5, lon: 140.2 } } },
  { afterTicks: 10, side: 'allies', command: { type: 'SetRoute', taskForceId: 1, destination: { lat: -15, lon: 155 } } },
  { afterTicks: 10, side: 'japan', command: { type: 'SetRoute', taskForceId: 2, destination: { lat: -33.9, lon: 151.6 } } },
  { afterTicks: 500, side: 'allies', command: { type: 'SetSpeed', taskForceId: 1, knots: 25 } },
]

function play(seed: number, ticks: number): SimState {
  const state = createState(seed, start)
  let done = 0
  for (const step of script) {
    advance(state, world, step.afterTicks - done)
    done = step.afterTicks
    expect(applyCommand(state, world, step.side, step.command)).toEqual({ ok: true })
  }
  advance(state, world, ticks - done)
  return state
}

describe('the simulation', () => {
  it('gives the same state from the same seed and commands', () => {
    expect(JSON.stringify(play(7, 5000))).toBe(JSON.stringify(play(7, 5000)))
  })

  it('advances the clock a theatre tick at a time', () => {
    expect(play(7, 600).time).toBe(start + 600 * THEATRE_TICK_SECONDS)
  })

  it('sails task forces at their speed and never over land', () => {
    const state = createState(1, start)
    applyCommand(state, world, 'japan', { type: 'AddTaskForce', side: 'japan', name: 'South', position: { lat: 34.5, lon: 140.2 } })
    applyCommand(state, world, 'japan', { type: 'SetRoute', taskForceId: 1, destination: { lat: -33.9, lon: 151.6 } })
    const taskForce = state.taskForces[0]!
    let sailed = 0
    for (let tickCount = 0; tickCount < 60 * 24 * 20 && taskForce.route.length > 0; tickCount++) {
      const before = { ...taskForce.position }
      advance(state, world, 1)
      sailed += distanceNmi(before, taskForce.position)
      expect(isLand(world.mask, taskForce.position.lat, taskForce.position.lon)).toBe(false)
      expect(distanceNmi(before, taskForce.position)).toBeLessThanOrEqual(15 / 60 + 1e-6)
    }
    expect(taskForce.route).toHaveLength(0)
    expect(taskForce.position.lat).toBeCloseTo(-33.9, 6)
    // 15 knots for the hours it took.
    expect(sailed).toBeCloseTo(((state.time - start) / 3600) * 15, -1)
  })

  it('refuses a command for the other side\'s task force, and one that puts a force on land', () => {
    const state = play(7, 20)
    expect(applyCommand(state, world, 'japan', { type: 'SetSpeed', taskForceId: 1, knots: 5 }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'AddTaskForce', side: 'allies', name: 'Ashore', position: { lat: -25, lon: 135 } }).ok).toBe(false)
    expect(applyCommand(state, world, 'allies', { type: 'SetRoute', taskForceId: 1, destination: { lat: -25, lon: 135 } }).ok).toBe(false)
  })

  it('logs each applied command with its time', () => {
    const state = play(7, 600)
    expect(state.log).toHaveLength(script.length)
    expect(state.log.map(entry => (entry.time - start) / THEATRE_TICK_SECONDS)).toEqual(script.map(step => step.afterTicks))
  })

  it('shows a side only its own forces', () => {
    const state = play(7, 20)
    for (const side of ['allies', 'japan'] as const) {
      const view = buildView(state, world, side)
      expect(view.taskForces.length).toBeGreaterThan(0)
      expect(view.taskForces.every(taskForce => taskForce.side === side)).toBe(true)
    }
  })

  it('survives a save: the restored state plays on identically', () => {
    const original = play(7, 800)
    const restored = JSON.parse(JSON.stringify(original)) as SimState
    advance(original, world, 3000)
    advance(restored, world, 3000)
    expect(JSON.stringify(restored)).toBe(JSON.stringify(original))
  })
})

describe('random numbers', () => {
  it('repeats from the same seed and keeps streams apart', () => {
    const first = {}
    const second = {}
    const drawsA = [nextRandom(first, 42, 'gunnery'), nextRandom(first, 42, 'gunnery')]
    nextRandom(second, 42, 'weather')
    const drawsB = [nextRandom(second, 42, 'gunnery'), nextRandom(second, 42, 'gunnery')]
    expect(drawsB).toEqual(drawsA)
    expect(drawsA[0]).not.toBe(drawsA[1])
    expect(drawsA.every(value => value >= 0 && value < 1)).toBe(true)
    expect(nextRandom({}, 43, 'gunnery')).not.toBe(drawsA[0])
  })
})
