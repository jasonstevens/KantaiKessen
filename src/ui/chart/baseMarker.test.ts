import { describe, expect, it } from 'vitest'
import { buildView } from '../../sim/view.ts'
import { sideOf } from '../../sim/data/check.ts'
import { createWar } from '../../sim/war/scenario.ts'
import { loadWorld } from '../../sim/world/testWorld.ts'
import { BADGE_ART, FLAG_ART } from '../symbols/flagArt.ts'
import { baseMarker, baseNameOffset, markerDistance, markerGrowth, markerOutlines, OUTLINE_WIDTH } from './baseMarker.ts'
import { type ChartView, initialCamera } from './projection.ts'

const size = { width: 1200, height: 800 }
const opening: ChartView = { camera: initialCamera(size), size, blend: 0 }
const closer = (times: number, blend = 0): ChartView => ({ ...opening, camera: { ...opening.camera, scale: opening.camera.scale * times }, blend })

describe('a base\'s marker', () => {
  it('is its opening size at the opening zoom and further out, and grows smoothly towards twice that as the chart closes', () => {
    expect(markerGrowth(0.3)).toBe(1)
    expect(markerGrowth(1)).toBe(1)
    expect(markerGrowth(1.8)).toBeCloseTo(1.6, 2)
    let last = 1
    for (let zoom = 1.1; zoom < 1000; zoom *= 1.3) {
      const growth = markerGrowth(zoom)
      expect(growth).toBeGreaterThan(last)
      expect(growth).toBeLessThan(2)
      last = growth
    }
  })

  it('is a badge of 12 pixels at a harbour, 10 and faint at an anchorage, and a flag 21 across at a fleet base', () => {
    expect(baseMarker(opening, { port: 'harbour', side: 'japan', navy: 'japan' })).toMatchObject({ width: 12, height: 12, opacity: 1, art: BADGE_ART.japan })
    expect(baseMarker(opening, { port: 'anchorage', side: 'allies', navy: 'unitedStates' })).toMatchObject({ width: 10, height: 10, opacity: 0.75, art: BADGE_ART.allies })
    const flag = baseMarker(opening, { port: 'fleetBase', side: 'allies', navy: 'britain' })
    expect(flag).toMatchObject({ width: 21, height: 14, opacity: 1, flag: true })
    expect(flag.art.slice(0, FLAG_ART.whiteEnsign.length)).toEqual(FLAG_ART.whiteEnsign)
    expect(baseMarker(closer(1.8), { port: 'harbour', side: 'japan', navy: 'japan' }).width).toBeCloseTo(12 * 1.6, 1)
  })

  it('grows with the chart on the globe as in Mercator', () => {
    expect(baseMarker(closer(4, 1), { port: 'harbour', side: 'japan', navy: 'japan' }).width).toBeGreaterThan(12 * 1.6)
  })

  it('picks its base only within its own box', () => {
    const flag = baseMarker(opening, { port: 'fleetBase', side: 'japan', navy: 'japan' })
    expect(markerDistance(flag, 100, 100, 100 + 10, 100 + 6)).toBeDefined()
    expect(markerDistance(flag, 100, 100, 100 + 10, 100 + 12)).toBeUndefined()
    expect(markerDistance(flag, 100, 100, 100 + 16, 100)).toBeUndefined()
  })

  it('has its name in the same place selected or not, with ships in port or not, clear of every line round it', () => {
    const ports = ['anchorage', 'harbour', 'fleetBase'] as const
    const states = [false, true].flatMap(selected => [[], ['ship']].map(ships => ({ selected, ships })))
    for (const port of ports) {
      for (const zoom of [0.5, 1, 1.8, 4, 40]) {
        for (const blend of [0, 1]) {
          const offsets = states.map(({ selected, ships }) => {
            const marker = baseMarker(closer(zoom, blend), { port, side: 'allies', navy: 'britain' })
            const offset = baseNameOffset(marker)
            for (const outline of markerOutlines({ ships: ships as never[] }, selected)) expect(offset).toBeGreaterThan(marker.width / 2 + outline.gap + OUTLINE_WIDTH / 2)
            return offset
          })
          expect(new Set(offsets).size).toBe(1)
        }
      }
    }
  })

  it('flies the flag of the navy holding each fleet base, on its holder\'s side', () => {
    const world = loadWorld()
    const view = buildView(createWar(world, '1941-12-08', 1), world, 'allies')
    for (const base of view.bases) if (base.navy !== undefined) expect(sideOf(base.navy)).toBe(base.side)
    expect(baseMarker(opening, view.bases.find(base => base.id === 'surabaya')!).art.slice(0, FLAG_ART.netherlands.length)).toEqual(FLAG_ART.netherlands)
  })
})
