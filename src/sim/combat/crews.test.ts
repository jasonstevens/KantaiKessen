import { describe, expect, it } from 'vitest'
import { timeFromGmt } from '../core/clock.ts'
import { NAVIES } from '../data/schema.ts'
import { loadWorld } from '../world/testWorld.ts'
import { damageControlOf } from './crews.ts'

const { data } = loadWorld()

describe('crews', () => {
  it('has every navy\'s damage control on any day of the war, and a navy\'s later entry from the day it came in', () => {
    for (const navy of NAVIES) {
      if (!Object.values(data.ships).some(ship => ship.navy === navy)) continue
      const own = Object.values(data.crews).filter(entry => entry.navy === navy)
      for (const entry of own) {
        const [year, month, day] = entry.from.split('-').map(Number) as [number, number, number]
        expect(damageControlOf(data, navy, timeFromGmt(year, month, day, 12))).toEqual(entry.damageControl)
      }
      expect(damageControlOf(data, navy, timeFromGmt(1945, 9, 1))).toEqual(own.toSorted((a, b) => b.from.localeCompare(a.from))[0]?.damageControl)
    }
  })
})
