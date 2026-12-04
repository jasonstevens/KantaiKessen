import { describe, expect, it } from 'vitest'
import { timeOfDate } from '../../sim/data/check.ts'
import { NAVIES, SHIP_TYPES } from '../../sim/data/schema.ts'
import { paintOf } from './paint.ts'

const DAYS = ['1941-12-08', '1942-06-08', '1943-06-01', '1945-08-01'].map(timeOfDate)
const COLOUR = /^(#[0-9a-f]{6}|rgba?\(.+\))$/

describe('a ship\'s paint', () => {
  it('is a colour for every part, for every navy, type and date', () => {
    for (const navy of NAVIES) for (const type of SHIP_TYPES) for (const day of DAYS) for (const colour of Object.values(paintOf(navy, type, day))) expect(colour).toMatch(COLOUR)
  })

  it('has a US ship\'s decks blue through the war and her upperworks repainted in 1942', () => {
    const [opening, midway] = [paintOf('unitedStates', 'heavyCruiser', DAYS[0]!), paintOf('unitedStates', 'heavyCruiser', DAYS[2]!)]
    expect(opening.deck).toBe(midway.deck)
    expect(opening.upper).not.toBe(midway.upper)
  })

  it('has a Japanese battleship planked, a cruiser in linoleum, and a carrier\'s deck bare wood until it is camouflaged in 1944', () => {
    expect(paintOf('japan', 'battleship', DAYS[0]!).deck).not.toBe(paintOf('japan', 'heavyCruiser', DAYS[0]!).deck)
    expect(paintOf('japan', 'fleetCarrier', DAYS[0]!).flight).toBe(paintOf('japan', 'battleship', DAYS[0]!).deck)
    expect(paintOf('japan', 'fleetCarrier', DAYS[3]!).flight).not.toBe(paintOf('japan', 'fleetCarrier', DAYS[0]!).flight)
  })

  it('has a merchant ship the same grey whoever sails her', () => {
    expect(paintOf('japan', 'transport', DAYS[0]!)).toEqual(paintOf('britain', 'transport', DAYS[0]!))
  })
})
