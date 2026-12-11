import { expect, test } from '@playwright/test'
import { timeOfDate } from '../src/sim/data/check.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the base's ships there. */
const shots = process.env.SHOTS

test('a refit due at a yard is shown in her base\'s ship list, and put off and taken back with a switch that keeps its size', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  // Canberra lying at Sydney on her refit's day (from her data), before the hour takes her in hand (the war loads paused).
  const line = world.data.ships['canberra']!.refits![0]!
  state.time = timeOfDate(line.from)
  const canberra = state.ships.find(ship => ship.id === 'canberra')!
  for (const taskForce of state.taskForces) taskForce.shipIds = taskForce.shipIds.filter(id => id !== 'canberra')
  state.taskForces = state.taskForces.filter(taskForce => taskForce.shipIds.length > 0)
  delete canberra.taskForceId
  canberra.base = 'sydney'
  await loadWar(page, state, 'allies', 'Canberra at Sydney')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Sydney/ }).click()
  const row = page.getByRole('complementary', { name: 'Base' }).getByRole('listitem').filter({ hasText: 'Canberra' })
  await expect(row).toContainText(`Refit due: ${world.data.classes[line.class]!.name} (${line.days} days)`)
  const defer = row.getByRole('button', { name: 'Defer refit' })
  const before = await defer.boundingBox()
  if (shots) await row.screenshot({ path: `${shots}/refit-due.png` })
  await defer.click()
  const take = row.getByRole('button', { name: 'Take refit' })
  await expect(take).toBeVisible()
  const after = await take.boundingBox()
  expect(after?.width).toBe(before?.width)
  expect(after?.x).toBe(before?.x)
  await take.click()
  await expect(row.getByRole('button', { name: 'Defer refit' })).toBeVisible()
})
