import { expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { dayOfTrade } from '../src/sim/logistics/trade.ts'
import { SECONDS_PER_DAY } from '../src/sim/core/clock.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test of the home trade leaves pictures there. */
const shots = process.env.SHOTS

test('a base shows what it holds, a convoy is formed with cargo, and a submarine is sent on patrol', async ({ page }) => {
  // Nothing the war reports stops the clock here.
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
  }, MESSAGE_KINDS)
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Allies' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const basePanel = page.getByRole('complementary', { name: 'Base' })
  const panel = page.getByRole('complementary', { name: 'Task force' })

  // Pearl Harbor: its stocks, garrison, merchant ships and small craft.
  await forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ }).click()
  await basePanel.getByRole('tab', { name: 'Garrison' }).click()
  await expect(basePanel.getByRole('region', { name: 'Garrison' }).getByRole('listitem').first()).toContainText('men')
  await basePanel.getByRole('tab', { name: 'Stocks' }).click()
  const stocks = basePanel.getByRole('region', { name: 'Stocks' })
  await expect(stocks).toContainText(/Oil[\d,]+ tons of [\d,]+ tons/)
  await expect(stocks.getByRole('heading', { name: 'Merchant ships' })).toBeVisible()
  await expect(stocks.getByRole('heading', { name: 'Small craft' })).toBeVisible()
  await expect(stocks).toContainText('Elco')
  await basePanel.getByRole('tab', { name: 'Ships' }).click()

  // Two merchant ships sail with what they can carry.
  const loading = basePanel.getByRole('group', { name: 'Merchant ships and cargo' })
  await loading.getByRole('spinbutton').first().fill('2')
  await loading.getByLabel('Oil (tons)').fill('20000')
  await loading.getByLabel('Supplies (tons)').fill('20000')
  await basePanel.getByLabel('Name').fill('Supply run')
  await basePanel.getByRole('button', { name: 'Form task force (2)' }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Supply run')
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Supply' }).click()
  await expect(panel.getByRole('region', { name: 'Cargo' })).toContainText(/(Oil|Supplies) carried[\d,]+ tons/)

  // The small craft layer can be switched off and on, and the staff's work taken from it.
  const smallCraft = page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Small craft' })
  await expect(smallCraft).toHaveAttribute('aria-pressed', 'true')
  await smallCraft.click()
  await expect(smallCraft).toHaveAttribute('aria-pressed', 'false')
  await smallCraft.click()
  const staff = page.getByRole('group', { name: 'Left to the staff' })
  await expect(staff.getByLabel('Convoys')).toBeChecked()
  // The box follows the war, which hears of the change a moment later.
  await staff.getByLabel('Submarine patrols').click()
  await expect(staff.getByLabel('Submarine patrols')).not.toBeChecked()

  // A submarine is sent to a station.
  await forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ }).click()
  await basePanel.locator('.ship-name', { hasText: 'Tautog' }).getByRole('checkbox').check()
  await basePanel.getByLabel('Name').fill('Tautog patrol')
  await basePanel.getByRole('button', { name: 'Form task force (1)' }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('USS Tautog')
  await expect(panel).toContainText('Tautog patrol')
  await panel.getByRole('tab', { name: 'Orders' }).click()
  const patrol = panel.getByRole('region', { name: 'Submarine patrol' })
  await expect(patrol).toContainText('On the surface')
  await patrol.getByLabel('Station').selectOption('Marshall Islands')
  await patrol.getByRole('button', { name: 'Order patrol' }).click()
  await expect(patrol).toContainText('On passage to her station')
  await expect(patrol.getByRole('button', { name: 'End patrol' })).toBeVisible()
})

test('a home port shows what the country uses, and a resource port what it sends home', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1942-06-08', 1)
  state.human = 'japan'
  dayOfTrade(state, world)
  // A ship of war at Dairen, so that it is in the list of ports with ships.
  state.ships.find(ship => ship.base === 'kure' && !ship.elsewhere)!.base = 'dairen'
  state.bases.find(base => base.id === 'dairen')!.turning = [{ classId: 'japanese-small-freighter', count: 4, until: state.time + 9 * SECONDS_PER_DAY }]
  await loadWar(page, state, 'japan', 'Home trade')
  const shoot = async (name: string): Promise<void> => {
    if (!shots) return
    for (const [width, height] of [[1440, 900], [1100, 680]] as const) {
      await page.setViewportSize({ width, height })
      await page.screenshot({ path: `${shots}/${name}-${width}.png` })
    }
    await page.setViewportSize({ width: 1440, height: 900 })
  }
  const ports = page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' })
  const base = page.getByRole('complementary', { name: 'Base' })
  await ports.getByRole('button', { name: /^Yokosuka/ }).click()
  await base.getByRole('tab', { name: 'Stocks' }).click()
  await expect(base).toContainText('The country uses2,000 tons of oil and 24,000 tons of supplies a day')
  await expect(base).not.toContainText('For the home islands')
  await shoot('yokosuka')
  await ports.getByRole('button', { name: /^Dairen/ }).click()
  await base.getByRole('tab', { name: 'Stocks' }).click()
  await expect(base).toContainText('For the home islands9,450 tons a day of ore, coal and food')
  await expect(base).toContainText('4 more unloading, waiting to sail or between voyages')
  await shoot('dairen')
  // The trade's ships are a group of their own, shut until it is wanted; one on her way to load says so.
  const trade = page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Home trade' })
  await expect(trade.getByRole('button').first()).toBeHidden()
  await trade.locator('summary').click()
  await trade.getByRole('button', { name: /^Ships for / }).first().click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Supply' }).click()
  await expect(panel.getByRole('region', { name: 'Cargo' })).toContainText(/Going empty to .+, to load for the home islands/)
  await shoot('light')
})
