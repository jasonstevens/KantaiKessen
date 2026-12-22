import { expect, test } from '@playwright/test'
import { ensureDamage, modelOf } from '../src/sim/combat/damage.ts'
import { disabledShips } from '../src/sim/combat/disabled.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves a picture of what it shows there. */
const shots = process.env.SHOTS

const world = loadWorld()

test('a force lying by a disabled ship offers a tow, standing by and sinking her', async ({ page }) => {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  const soryu = state.ships.find(ship => ship.id === 'soryu')!
  ensureDamage(soryu, modelOf(world.data, 'soryu')!.model).abandoned = state.time
  disabledShips(state, world)
  const left = state.taskForces.find(each => each.disabled)!
  expect(left.name).toBe('Soryu, disabled')
  await loadWar(page, state, 'japan', 'December disabled')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Soryu, disabled/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  const question = panel.getByRole('group', { name: 'Disabled ship' })
  await expect(question).toContainText('Soryu lies disabled')
  await expect(question.getByRole('button', { name: /^Tow her with .* at \d knots$/ })).toBeEnabled()
  if (shots) await page.screenshot({ path: `${shots}/disabled.png` })
  await question.getByRole('button', { name: 'Stand by her and help fight her damage' }).click()
  await expect(question).toContainText('Standing by her')
  await question.getByRole('button', { name: 'Take off her men and sink her' }).click()
  await expect(panel).toContainText(/her men are being taken off/)
  if (shots) await page.screenshot({ path: `${shots}/disabled-sinking.png` })
})
