import { describe, expect, it } from 'vitest'
import { advance } from '../../sim/step.ts'
import { type SideView, buildView } from '../../sim/view.ts'
import { createWar } from '../../sim/war/scenario.ts'
import { destination, distanceNmi } from '../../sim/world/geometry.ts'
import { segmentIsClear } from '../../sim/world/landMask.ts'
import { loadWorld } from '../../sim/world/testWorld.ts'
import { BLEND_MS, THEATRE_TICK_SECONDS } from './glide.ts'
import { type GlideStore, glideStatus, glided, moversOf, retrackView } from './glideView.ts'

const world = loadWorld()
const clear = (from: Parameters<typeof segmentIsClear>[1], to: Parameters<typeof segmentIsClear>[2]): boolean => segmentIsClear(world.mask, from, to)
/** A minute of the war a second, as the views come at "1 min a second". */
const RATE = 60

// Two views a step apart, a few steps into the war, so every force's position and course are the war's own.
const state = createWar(world, '1941-12-08', 1)
advance(state, world, 3)
const first = buildView(state, world, 'allies')
advance(state, world, 1)
const second = buildView(state, world, 'allies')

describe('a view glided between views', () => {
  it('carries task forces under way on to about where the next view puts them, and leaves the rest', () => {
    const store = retrackView(undefined, first, { time: first.time, at: 0, rate: RATE }, clear)
    const drawn = glided(first, store, 1000)
    let under = 0
    for (const taskForce of first.taskForces) {
      const after = second.taskForces.find(each => each.id === taskForce.id)
      const at = drawn.taskForces.find(each => each.id === taskForce.id)!
      if (!after || taskForce.engaged) continue
      if (taskForce.route.length === 0 || taskForce.speedKnots === 0 || taskForce.outOfFuel || taskForce.submerged) {
        expect(at.position).toBe(taskForce.position)
        continue
      }
      under++
      // Carried a minute on: where the war put it, unless it was held off land.
      const held = at.position === taskForce.position
      if (!held) expect(distanceNmi(at.position, after.position)).toBeLessThan(0.01)
    }
    expect(under).toBeGreaterThan(0)
    // And at the next view nothing need be eased, since each went on as it was carried.
    const next = retrackView(store, second, { time: second.time, at: 1000, rate: RATE }, clear)
    for (const [key, track] of next.tracks) if (key.startsWith('tf:')) expect(track.error?.nmi ?? 0).toBeLessThan(0.01)
  })

  it('stops carrying on after a step, and nothing is carried while the clock is stopped', () => {
    const running = retrackView(undefined, first, { time: first.time, at: 0, rate: RATE }, clear)
    expect(glideStatus(running, 500).changing).toBe(true)
    expect(glideStatus(running, (THEATRE_TICK_SECONDS / RATE) * 1000 + 1).changing).toBe(false)
    const paused = retrackView(undefined, first, { time: first.time, at: 0, rate: 0 }, clear)
    expect(glideStatus(paused, 500).changing).toBe(false)
    const still = glided(first, paused, 500)
    still.taskForces.forEach((taskForce, index) => expect(taskForce).toBe(first.taskForces[index]))
  })

  it('moves a flotilla with the task force it is with, and an aircraft in the air but not one on deck', () => {
    const force = first.taskForces.find(taskForce => taskForce.route.length > 0 && taskForce.speedKnots > 0 && !taskForce.engaged && !taskForce.submerged)!
    const withForce = { id: 900, own: true, kind: 'ptBoat', navy: 'usn', count: 6, position: force.position, lengthM: 24, taskForceId: force.id } as const
    const flight = { id: 901, mission: 'search', phase: 'outbound', home: { baseId: 'pearl-harbor' }, homeName: 'Pearl Harbor', aircraft: 1, parts: [], position: { lat: 22, lon: -158 }, heading: 270, knots: 120, aloft: true, waypoints: [], staff: false } as const
    const onDeck = { ...flight, id: 902, phase: 'ready', aloft: false } as const
    const scene: SideView = { ...first, flotillas: [withForce], flights: [flight, onDeck] }
    const store: GlideStore = retrackView(undefined, scene, { time: first.time, at: 0, rate: RATE }, clear)
    const drawn = glided(scene, store, 500)
    const forceAt = drawn.taskForces.find(taskForce => taskForce.id === force.id)!.position
    expect(distanceNmi(drawn.flotillas[0]!.position, forceAt)).toBeLessThan(1e-6)
    expect(distanceNmi(drawn.flights[0]!.position, destination(flight.position, 270, (120 * 30) / 3600))).toBeLessThan(1e-6)
    expect(drawn.flights[1]!.position).toBe(onDeck.position)
    expect(moversOf(scene).get('flight:902')?.motion).toBeUndefined()
  })

  it('eases a force that turned at a waypoint, and puts one that jumped there at once', () => {
    const store = retrackView(undefined, first, { time: first.time, at: 0, rate: RATE }, clear)
    const moving = first.taskForces.find(taskForce => taskForce.route.length > 0 && taskForce.speedKnots > 0 && !taskForce.engaged && !taskForce.submerged)!
    const drawnBefore = glided(first, store, 1000).taskForces.find(taskForce => taskForce.id === moving.id)!.position
    const nudged = { ...first, time: first.time + 60, taskForces: first.taskForces.map(taskForce => (taskForce.id === moving.id ? { ...taskForce, position: destination(drawnBefore, 0, 0.1), route: [] } : taskForce)) }
    const eased = retrackView(store, nudged, { time: nudged.time, at: 1000, rate: RATE }, clear)
    expect(eased.tracks.get(`tf:${moving.id}`)?.error).toBeDefined()
    const at = (shown: SideView, page: number, track: GlideStore) => glided(shown, track, page).taskForces.find(taskForce => taskForce.id === moving.id)!.position
    expect(distanceNmi(at(nudged, 1000, eased), drawnBefore)).toBeLessThan(1e-6)
    expect(distanceNmi(at(nudged, 1000 + BLEND_MS, eased), destination(drawnBefore, 0, 0.1))).toBeLessThan(1e-6)
    const jumped = { ...nudged, taskForces: nudged.taskForces.map(taskForce => (taskForce.id === moving.id ? { ...taskForce, position: destination(drawnBefore, 0, 30) } : taskForce)) }
    expect(retrackView(store, jumped, { time: jumped.time, at: 1000, rate: RATE }, clear).tracks.get(`tf:${moving.id}`)?.error).toBeUndefined()
  })
})
