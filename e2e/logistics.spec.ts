import { expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'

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
  await basePanel.locator('.ship-name', { hasText: 'Argonaut' }).getByRole('checkbox').check()
  await basePanel.getByLabel('Name').fill('Argonaut patrol')
  await basePanel.getByRole('button', { name: 'Form task force (1)' }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('USS Argonaut')
  await expect(panel).toContainText('Argonaut patrol')
  await panel.getByRole('tab', { name: 'Orders' }).click()
  const patrol = panel.getByRole('region', { name: 'Submarine patrol' })
  await expect(patrol).toContainText('On the surface')
  await patrol.getByLabel('Station').selectOption('Marshall Islands')
  await patrol.getByRole('button', { name: 'Order patrol' }).click()
  await expect(patrol).toContainText('On passage to her station')
  await expect(patrol.getByRole('button', { name: 'End patrol' })).toBeVisible()
})
