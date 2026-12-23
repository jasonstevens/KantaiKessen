import { describe, expect, it } from 'vitest'
import { loadWorld } from '../world/testWorld.ts'
import { LEDGER, type LedgerBucket } from './damageLedger.ts'

/**
 * That the ledger holds the events the record does (`doc/japan-damage-control-design.md`, section 9), each of a ship and
 * weapons in the data. What the damage model makes of them is a measure and not a test: `scripts/damageLedger.ts`.
 */
const world = loadWorld()
const counted = (navy: 'japan' | 'unitedStates', ...buckets: LedgerBucket[]): string => {
  const events = LEDGER.filter(item => buckets.includes(item.bucket) && world.data.ships[item.ship]?.navy === navy)
  return `${events.length} hit, ${events.filter(item => item.recorded.lost).length} lost`
}

describe('the ledger of both navies', () => {
  it('counts the cruisers and carriers as the record does', () => {
    expect(counted('japan', 'A1', 'A2', 'A3', 'B', 'F')).toBe('38 hit, 25 lost')
    expect(counted('unitedStates', 'A1', 'A2', 'A3', 'B', 'F')).toBe('23 hit, 7 lost')
    expect(counted('japan', 'D')).toBe('12 hit, 5 lost')
    expect(counted('unitedStates', 'D')).toBe('7 hit, 2 lost')
    expect(counted('unitedStates', 'C')).toBe('23 hit, 15 lost')
  })

  it('has every event once, of a ship and weapons in the data', () => {
    expect(new Set(LEDGER.map(item => item.id)).size).toBe(LEDGER.length)
    for (const item of LEDGER) {
      expect(world.data.ships[item.ship], item.id).toBeDefined()
      for (const event of item.events) {
        const known = event.kind === 'shells' ? world.data.rangeTables[event.weapon] : (world.data.torpedoes[event.weapon] ?? event.weapon.match(/^\d+ kg$/))
        expect(known, `${item.id}: ${event.weapon}`).toBeTruthy()
      }
    }
  })
})
