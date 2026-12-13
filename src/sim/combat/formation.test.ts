import { describe, expect, it } from 'vitest'
import { FORMATIONS, type TaskForce } from '../unit/taskForce.ts'
import type { Position } from '../world/geometry.ts'
import { isLand } from '../world/landMask.ts'
import { loadWorld } from '../world/testWorld.ts'
import { type Station, battleOrder, fittedStations, roomAt, stations } from './formation.ts'
import { relativePosition } from './kinematics.ts'

const world = loadWorld()

/** Confined water a large force might be in: harbours, their entrances, straits and sounds. */
const PLACES: Record<string, Position> = {
  'Ironbottom Sound': { lat: -9.2, lon: 159.9 },
  'Manila Bay off Manila': { lat: 14.55, lon: 120.9 },
  'Manila Bay within its mouth': { lat: 14.45, lon: 120.75 },
  'Pearl Harbor, the entrance channel': { lat: 21.32, lon: -157.967 },
  'Pearl Harbor, the channel within': { lat: 21.345, lon: -157.968 },
  'Pearl Harbor, the anchorage': { lat: 21.3576, lon: -157.9555 },
  'Singapore Strait': { lat: 1.22, lon: 103.9 },
  'Singapore, the naval base': { lat: 1.4704, lon: 103.8357 },
  'Surigao Strait': { lat: 10.15, lon: 125.38 },
  'Tokyo Bay off Yokosuka': { lat: 35.29, lon: 139.687 },
  'Tokyo Bay, the Uraga channel': { lat: 35.2, lon: 139.75 },
  'Tulagi': { lat: -9.1021, lon: 160.1563 },
}

/** American warships enough for the largest force: the heavier ships first, then destroyers, as a big force had them. */
const heavy = Object.entries(world.data.ships).filter(([, ship]) => ship.navy === 'unitedStates' && ['battleship', 'heavyCruiser', 'lightCruiser', 'fleetCarrier'].includes(world.data.classes[ship.class]?.type ?? '')).map(([id]) => id)
const light = Object.entries(world.data.ships).filter(([, ship]) => ship.navy === 'unitedStates' && world.data.classes[ship.class]?.type === 'destroyer').map(([id]) => id)

function force(size: number, at: Position, heading: number, formation: TaskForce['formation']): TaskForce {
  const heavies = Math.ceil(size / 3)
  return {
    id: 1,
    side: 'allies',
    name: 'Test',
    position: at,
    heading,
    speedKnots: 15,
    shipIds: [...heavy.slice(0, heavies), ...light.slice(0, size - heavies)],
    outOfFuel: false,
    route: [],
    ...(formation && { formation }),
  }
}

describe('formations near land', () => {
  it('are the formation ordered in open water', () => {
    const taskForce = force(40, { lat: 0, lon: -160 }, 70, undefined)
    // (Less a zero's sign.)
    const plain = (list: Station[]): Station[] => list.map(station => ({ ...station, ahead: station.ahead + 0, right: station.right + 0 }))
    expect(plain(fittedStations(world.data, world.mask, taskForce, taskForce.position, taskForce.heading))).toEqual(plain(stations(world.data, taskForce)))
  })

  it('leave no ship on land or with her hull over it, at any size up to 48, in every formation and on every heading', () => {
    const problems: string[] = []
    for (const [name, at] of Object.entries(PLACES)) {
      expect(isLand(world.mask, at.lat, at.lon), name).toBe(false)
      for (const size of [2, 8, 20, 40, 48]) {
        for (const formation of [undefined, ...FORMATIONS]) {
          for (let heading = 0; heading < 360; heading += 45) {
            const taskForce = force(size, at, heading, formation)
            const fitted = fittedStations(world.data, world.mask, taskForce, at, heading)
            expect(fitted.map(station => station.shipId).toSorted()).toEqual([...taskForce.shipIds].toSorted())
            const guide = battleOrder(world.data, taskForce)[0]
            const places = new Set<string>()
            for (const station of fitted) {
              const place = relativePosition(at, heading, station.ahead, station.right)
              places.add(`${place.lat.toFixed(5)},${place.lon.toFixed(5)}`)
              if (station.shipId === guide) continue
              if (!roomAt(world.mask, place, station.heading ?? heading)) problems.push(`${name}, ${size} ships in ${formation ?? 'their own formation'} on ${heading}°: ${station.shipId}`)
            }
            // Each ship has a place of her own: none is left on her guide for want of water.
            if (places.size !== fitted.length) problems.push(`${name}, ${size} ships in ${formation ?? 'their own formation'} on ${heading}°: ${fitted.length - places.size} ships share a place`)
          }
        }
      }
    }
    expect(problems).toEqual([])
  }, 120000)

  it('narrow or form column where the water closes in, and keep their order', () => {
    const at = PLACES['Pearl Harbor, the entrance channel'] as Position
    const taskForce = force(20, at, 0, 'abreast')
    const fitted = fittedStations(world.data, world.mask, taskForce, at, 0)
    // Abreast across a channel a mile wide won't go: they are in column, each astern of the one before.
    expect(fitted.every(station => station.ahead <= 1e-9)).toBe(true)
    const order = battleOrder(world.data, taskForce)
    const astern = fitted.toSorted((a, b) => b.ahead - a.ahead).map(station => station.shipId)
    expect(astern).toEqual(order)
  })
})
