import { expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'

test('a task force is handed to the staff and taken back, and alerts are set apart for the staff\'s forces', async ({ page }) => {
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
  // The side's flag flies by the clock.
  await expect(page.locator('.top-bar').getByRole('img', { name: 'The flag of the United States, with 48 stars' })).toBeVisible()
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const basePanel = page.getByRole('complementary', { name: 'Base' })
  const panel = page.getByRole('complementary', { name: 'Task force' })

  // The fleet is the player's until it is left to the staff.
  const staff = page.getByRole('group', { name: 'Left to the staff' })
  for (const what of ["Air units' moves", 'Fleet operations', 'Troop moves']) await expect(staff.getByLabel(what)).not.toBeChecked()
  await staff.getByLabel('Fleet operations').click()
  await expect(staff.getByLabel('Fleet operations')).toBeChecked()
  await staff.getByLabel('Fleet operations').click()
  await expect(staff.getByLabel('Fleet operations')).not.toBeChecked()

  // A task force is told to return to base: the staff has it, and it is listed with the staff's.
  await forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ }).click()
  await basePanel.locator('.ship-name', { hasText: 'Tautog' }).getByRole('checkbox').check()
  await basePanel.getByLabel('Name').fill('Tautog alone')
  await basePanel.getByRole('button', { name: 'Form task force (1)' }).click()
  // A task force of one ship is her own panel, the force's name under hers and its orders her first tab.
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('USS Tautog')
  await expect(panel).toContainText('Tautog alone')
  await expect(panel.getByRole('tab', { name: 'Orders' })).toHaveAttribute('aria-selected', 'true')
  // In the forces list she is her own name alone, among the submarines; a search finds her by the force's name too.
  const submarines = forces.getByRole('group', { name: 'Submarines' })
  const tautog = submarines.getByRole('button', { name: /^USS Tautog/ })
  await expect(tautog).toBeVisible()
  await expect(tautog).not.toContainText('Tautog alone')
  const search = forces.getByLabel('Search forces')
  await search.fill('tautog alone')
  await expect(tautog).toBeVisible()
  await search.press('Escape')
  const mission = panel.getByRole('region', { name: 'Mission' })
  // The nearest port is offered first.
  await expect(mission.getByLabel('Port')).toHaveValue('pearl-harbor')
  await mission.getByRole('button', { name: 'Return to base' }).click()
  await expect(mission).toContainText(/Returning to Pearl Harbor.*\. The staff is running this task force\./)
  // Its panel wears the staff mark beside its name, which stays its own.
  await expect(panel.getByRole('img', { name: 'Run by the staff' })).toBeVisible()
  await expect(panel).toContainText('Tautog alone')
  // In the list she stays among the submarines, with the staff's mark after her name.
  await expect(tautog.getByRole('img', { name: 'Run by the staff' })).toBeVisible()
  await expect(forces.getByText(/^Staff /)).toHaveCount(0)

  // Taking command gives it back.
  await mission.getByRole('button', { name: 'Take command' }).click()
  await expect(mission.getByRole('button', { name: 'Return to base' })).toBeVisible()
  await expect(tautog.getByRole('img', { name: 'Run by the staff' })).toHaveCount(0)

  // Each kind of alert has a setting for the staff's forces, which as installed stops the clock only for a large ship hit, crippled or lost.
  await page.getByRole('button', { name: 'Alert settings' }).click()
  const settings = page.getByRole('dialog', { name: 'Alert settings' })
  await expect(settings.getByLabel('Small enemy force sighted: your forces')).toHaveValue('log')
  await expect(settings.getByLabel('Small enemy force sighted: staff forces')).toHaveValue('log')
  await expect(settings.getByLabel('Ship sunk: staff forces', { exact: true })).toHaveValue('show')
  await settings.getByLabel('Ship sunk: staff forces', { exact: true }).selectOption('pause')
  await settings.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Alert settings' }).click()
  await expect(settings.getByLabel('Ship sunk: staff forces', { exact: true })).toHaveValue('pause')
})
