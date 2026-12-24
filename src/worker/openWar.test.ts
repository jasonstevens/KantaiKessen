import { expect, it } from 'vitest'
import { loadWorld } from '../sim/world/testWorld.ts'
import { openWar } from './openWar.ts'

const world = loadWorld()
const asked = { scenario: '1941-12-08', seed: 4, side: 'allies', whatIfs: [] } as const

it('opens the same war whoever runs the fleet, but for "Fleet operations"', () => {
  const player = openWar(world, { ...asked, whatIfs: [], staffFleet: false })
  const staff = openWar(world, { ...asked, whatIfs: [], staffFleet: true })
  expect(player.human).toBe('allies')
  expect(player.staff.operations).toBe(false)
  expect(staff.staff.operations).toBe(true)
  // The order is in the war's log, and nothing else differs.
  expect(staff.log).toHaveLength(player.log.length + 1)
  staff.log = player.log
  staff.staff.operations = false
  expect(staff).toEqual(player)
})
