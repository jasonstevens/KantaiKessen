import { expect, test } from '@playwright/test'
import { AIR_BENCHES, airBenchState } from '../src/sim/air/airBench.ts'
import { advanceSeconds } from '../src/sim/step.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** Off Samar on 25 October 1944, as the first aircraft flown into ships on purpose are coming in on Taffy 3. */
test('the first special attack stops the clock on its raid\'s card, and its report says what was done', async ({ page }) => {
  const world = loadWorld()
  const state = airBenchState(world, 3, AIR_BENCHES['taffy3']!)
  state.human = 'allies'
  for (let second = 0; second < 6 * 3600 && state.special?.met === undefined; second += 5) advanceSeconds(state, world, 5)
  expect(state.special?.met).toBeDefined()
  expect(state.messages.some(message => message.alertKind === 'firstSpecialAttack')).toBe(false)
  await loadWar(page, state, 'allies', 'Off Samar')
  await page.keyboard.press('Space')
  const card = page.locator('.alert.stopping').filter({ hasText: 'First suicide attack' })
  await expect(card).toContainText('the first such attack')
  await expect(card.getByRole('button', { name: 'Dismiss and resume' })).toBeVisible()
  await card.getByRole('button', { name: 'Report', exact: true }).click()
  const report = page.getByRole('region', { name: 'Action report' })
  await expect(report).toContainText('Air attack')
  await expect(report).toContainText('suicide aircraft')
  if (process.env['SHOT']) await page.screenshot({ path: process.env['SHOT'] })
})
