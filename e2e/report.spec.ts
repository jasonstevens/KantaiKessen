import { expect, test } from '@playwright/test'
import { ensureDamage, modelOf, openToSea } from '../src/sim/combat/damage/state.ts'
import { benchState } from '../src/sim/combat/bench.ts'
import { BENCHES } from '../src/sim/combat/benches.ts'
import type { SimState } from '../src/sim/state.ts'
import { tick } from '../src/sim/step.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** Being told what happened (`doc/interface.md`). With SHOTS set to a folder, the tests leave pictures of what they show there. */
const shots = process.env.SHOTS
const world = loadWorld()

/** The second night action off Guadalcanal after 25 minutes of it, with the Allied ships gone 240 miles off, so that it ends at once. */
function actionEnding(): SimState {
  const { time, forces } = BENCHES.guadalcanalSecond!
  const state = benchState(world, 3, time, forces)
  state.human = 'japan'
  for (let second = 0; second < 1500; second++) tick(state, world)
  for (const force of state.taskForces.filter(each => each.side === 'allies')) {
    force.position = { ...force.position, lat: force.position.lat - 4 }
    for (const ship of state.ships) if (ship.battle && force.shipIds.includes(ship.id)) ship.battle.position = { ...ship.battle.position, lat: ship.battle.position.lat - 4 }
  }
  return state
}

/** A war whose diary has 3,000 lines, over the years before. */
function longWar(): SimState {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  const at = state.taskForces.find(each => each.side === 'japan')!.position
  state.diary = Array.from({ length: 3000 }, (_, index) => ({ id: index - 3000, side: 'japan' as const, time: state.time - (3000 - index) * 21_600, kind: 'shipCrippled' as const, shipId: 'akagi', position: { ...at }, detail: `Line ${index + 1}` }))
  return state
}

for (const projection of ['Globe', 'Mercator'] as const) {
  const shot = async (page: import('@playwright/test').Page, name: string): Promise<void> => {
    if (shots) await page.screenshot({ path: `${shots}/${name}-${projection}.png` })
  }

  test(`an action that ends is one card, whose report says what the side could know and is kept in the war diary (${projection})`, async ({ page }) => {
    await loadWar(page, actionEnding(), 'japan', 'Second Guadalcanal')
    await page.getByRole('button', { name: projection }).click()
    await page.getByRole('button', { name: /^10 s/ }).click()
    const card = page.getByRole('alert').filter({ hasText: 'Action over' })
    await expect(card).toHaveCount(1)
    await page.getByRole('button', { name: /^Stop/ }).click()
    await expect(card).toContainText(/Night action .*Guadalcanal\. /)
    // Its claims are on it, and have no cards of their own.
    await expect(page.getByRole('alert').filter({ hasText: /^Enemy ship/ })).toHaveCount(0)
    await shot(page, 'action-card')
    await card.getByRole('button', { name: 'Report' }).click()
    const report = page.getByRole('region', { name: 'Action report' })
    await expect(report).toContainText('The enemy, as your ships made him out')
    await expect(report.getByRole('columnheader')).toHaveText(['Ship attacked', 'Hits claimed', 'When last seen', 'Claim'])
    await expect(report).toContainText('a ship claimed sunk was not seen to sink')
    // No enemy ship is named: none was identified.
    for (const name of ['Washington', 'South Dakota', 'Walke', 'Preston', 'Benham', 'Gwin']) await expect(report).not.toContainText(name)
    await expect(card).toHaveCount(0)
    await shot(page, 'action-report')
    await report.getByRole('button', { name: 'War diary' }).click()
    await expect(report).toHaveCount(0)
    await page.getByRole('button', { name: /^Night action/ }).or(page.getByRole('button', { name: /Night action .*Guadalcanal/ })).last().click()
    await expect(report).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(report).toHaveCount(0)
  })

  test(`the war diary of a long war opens at its latest line and holds its first (${projection})`, async ({ page }) => {
    await loadWar(page, longWar(), 'japan', 'A long war')
    await page.getByRole('button', { name: projection }).click()
    await page.getByRole('button', { name: 'All messages' }).click()
    const keys = page.locator('.log-groups button')
    await expect(keys.first()).toHaveText('War diary 3,000')
    await keys.first().click()
    const lines = page.locator('.log-list .log-line')
    await expect(lines).toHaveCount(3000)
    await expect(lines.last()).toBeInViewport()
    await expect(lines.last()).toContainText('line 3000')
    await lines.first().scrollIntoViewIfNeeded()
    await expect(lines.first()).toContainText('line 1')
    await shot(page, 'diary')
    // A ship's line opens her.
    await lines.first().click()
    await expect(page.getByRole('complementary', { name: 'Ship' })).toContainText('Akagi')
  })
}

test('a disabled ship\'s card says when the staff decides for her', async ({ page }) => {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  ensureDamage(state.ships.find(ship => ship.id === 'soryu')!, modelOf(world.data, 'soryu')!.model).abandoned = state.time
  await loadWar(page, state, 'japan', 'Soryu disabled')
  await page.getByRole('button', { name: /^1 min/ }).click()
  const card = page.getByRole('alert').filter({ hasText: 'Stand by her' })
  await expect(card).toContainText(/The staff decides at \d\d:\d\d GMT if you don't\./)
  if (shots) await page.screenshot({ path: `${shots}/staff-decides.png` })
})

test('the days of repair are on the way into port before it is taken', async ({ page }) => {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  const force = state.taskForces.find(each => each.shipIds.includes('enterprise'))!
  const damage = ensureDamage(state.ships.find(each => each.id === 'enterprise')!, modelOf(world.data, 'enterprise')!.model)
  for (const at of [0, 1, 2, 3, 4, 5]) openToSea(damage, at, 5)
  force.position = { ...world.data.bases['pearl-harbor']!.position }
  force.route = []
  delete force.mission
  await loadWar(page, state, 'allies', 'Enterprise hurt')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: new RegExp(`^${force.name}`) }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await expect(panel.getByRole('button', { name: /^Enter port at Pearl Harbor: \d+ days' repairs$/ })).toBeVisible()
  if (shots) await page.screenshot({ path: `${shots}/enter-port.png` })
  await panel.getByRole('button', { name: 'Orders' }).click()
  await expect(page.getByRole('region', { name: 'Mission' }).getByRole('combobox', { name: /^Port/ })).toContainText(/Pearl Harbor \(.*, \d+ days' repairs\)/)
  if (shots) await page.screenshot({ path: `${shots}/return-to-base.png` })
  // Before the clock runs, the card says what the staff has been told to do and not that it has no destination.
  await page.getByRole('region', { name: 'Mission' }).getByRole('button', { name: 'Return to base' }).click()
  await expect(panel).toContainText('Returning to')
  await expect(panel).not.toContainText('No destination yet')
  await expect(page.locator('.orders-route')).toContainText('The staff sets it as the clock runs')
  if (shots) await page.screenshot({ path: `${shots}/returning.png` })
})
