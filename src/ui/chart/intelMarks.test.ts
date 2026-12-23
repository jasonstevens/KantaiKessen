import { describe, expect, it } from 'vitest'
import type { PlacedShips } from '../../sim/staffView.ts'
import { placedMark } from './intelMarks.ts'

const place = (from: PlacedShips['from'], more: Partial<PlacedShips> = {}): PlacedShips => ({ at: { lat: 7, lon: 152 }, baseId: 'truk', types: { heavyCruiser: 2 }, from, ...more })

describe("the ring round a harbour the enemy's heavy ships are placed in", () => {
  it('goes by the surest of what is known there, with the age of the latest sighting', () => {
    expect(placedMark([place('list')], 'truk')).toEqual({ ground: 'listed', capital: false })
    expect(placedMark([place('list', { asOf: 5 }), place('look', { asOf: 10 }), place('lastSeen', { asOf: 20 })], 'truk')).toEqual({ ground: 'seen', asOf: 20, capital: false })
    expect(placedMark([place('list'), place('signals', { asOf: 3 })], 'truk')).toEqual({ ground: 'heard', capital: false })
  })

  it('is none where nothing is placed, and says whether a carrier or a battleship is among them', () => {
    expect(placedMark([place('look')], 'kure')).toBeUndefined()
    expect(placedMark([place('list', { types: { fleetCarrier: 0.2, heavyCruiser: 3 } })], 'truk')?.capital).toBe(false)
    expect(placedMark([place('list', { types: { battleship: 0.8 } })], 'truk')?.capital).toBe(true)
  })
})
