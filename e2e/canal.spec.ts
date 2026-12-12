import { expect, test } from '@playwright/test'
import { hitLocks } from '../src/sim/logistics/canal.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves a picture of Balboa's panel there. */
const shots = process.env.SHOTS

test('Balboa\'s panel says the Panama Canal is shut, and until about when', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  // A destroyer lying at Balboa, for the base to be listed among the ports with ships, and the locks hit twice.
  const ship = state.ships.find(each => each.base === 'pearl-harbor' && world.data.classes[world.data.ships[each.id]!.class]?.type === 'destroyer')!
  ship.base = 'balboa'
  hitLocks(state, world, state.bases.find(base => base.id === 'balboa')!, 2)
  await loadWar(page, state, 'allies', 'Canal shut')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Balboa/ }).click()
  const panel = page.getByRole('complementary', { name: 'Base' })
  await expect(panel).toContainText('Panama Canal')
  await expect(panel).toContainText('Shut')
  await expect(panel).toContainText('until about 6 January 1942')
  if (shots) await page.screenshot({ path: `${shots}/balboa-canal-shut.png` })
})
