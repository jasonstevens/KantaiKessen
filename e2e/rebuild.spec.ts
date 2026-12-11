import { expect, test } from '@playwright/test'
import { timeOfDate } from '../src/sim/data/check.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves a picture of the base's ships there. */
const shots = process.env.SHOTS

test('a ship lying at a yard is ordered rebuilt from her base, and is then in hand', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  // Mogami lying at Kure in September 1942, after her rebuild's day.
  state.time = timeOfDate('1942-09-01')
  const mogami = state.ships.find(ship => ship.id === 'mogami')!
  for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => id !== 'mogami')
  state.taskForces = state.taskForces.filter(taskForce => taskForce.shipIds.length > 0)
  delete mogami.taskForceId
  mogami.base = 'kure'
  await loadWar(page, state, 'japan', 'Mogami at Kure')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Kure/ }).click()
  const row = page.getByRole('complementary', { name: 'Base' }).getByRole('listitem').filter({ hasText: 'Mogami' })
  await row.getByRole('button', { name: 'Rebuild as Mogami (aircraft cruiser)' }).click()
  await expect(row).toContainText("248 days in the yard, and it can't be cancelled.")
  if (shots) await row.screenshot({ path: `${shots}/rebuild-ask.png` })
  await row.getByRole('button', { name: 'Rebuild', exact: true }).click()
  await expect(row).toContainText('Being rebuilt as Mogami (aircraft cruiser); fit for sea')
  await expect(row.getByRole('button')).toHaveCount(0)
  if (shots) await row.screenshot({ path: `${shots}/rebuild-in-hand.png` })
})
