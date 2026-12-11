import { expect, test } from '@playwright/test'
import { timeOfDate } from '../src/sim/data/check.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the base's ships there. */
const shots = process.env.SHOTS

test('a recalled ship is shown in her base\'s ship list, and kept and let go with a switch that keeps its size', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  // Warspite lying at Colombo the day before her recall (from her data); the war loads paused.
  state.time = timeOfDate(world.data.ships['warspite']!.leaves!) - 86400
  const warspite = state.ships.find(ship => ship.id === 'warspite')!
  for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => id !== 'warspite')
  state.taskForces = state.taskForces.filter(taskForce => taskForce.shipIds.length > 0)
  delete warspite.taskForceId
  delete warspite.elsewhere
  delete warspite.laidUp
  warspite.base = 'colombo'
  await loadWar(page, state, 'allies', 'Warspite at Colombo')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Colombo/ }).click()
  const row = page.getByRole('complementary', { name: 'Base' }).getByRole('listitem').filter({ hasText: 'Warspite' })
  await expect(row).toContainText('Recalled 13 February 1943')
  const keep = row.getByRole('button', { name: 'Keep her' })
  const before = await keep.boundingBox()
  if (shots) await row.screenshot({ path: `${shots}/recalled.png` })
  await keep.click()
  await expect(row).toContainText('Kept in the theatre')
  const go = row.getByRole('button', { name: 'Let her go' })
  await expect(go).toBeVisible()
  const after = await go.boundingBox()
  expect(after?.width).toBe(before?.width)
  expect(after?.x).toBe(before?.x)
  if (shots) await row.screenshot({ path: `${shots}/kept.png` })
  await go.click()
  await expect(row.getByRole('button', { name: 'Keep her' })).toBeVisible()
})
