import { expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'

test('a task force is handed to the staff and taken back, and alerts are set apart for the staff\'s forces', async ({ page }) => {
  // Nothing the war reports stops the clock here.
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
  }, MESSAGE_KINDS)
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByLabel('Start date').selectOption('1941-12-08')
  await setup.getByLabel('Side').selectOption('allies')
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  // The side's flag flies by the clock.
  await expect(page.locator('.top-bar').getByRole('img', { name: 'The flag of the United States, with 48 stars' })).toBeVisible()
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const basePanel = page.getByRole('complementary', { name: 'Base' })
  const panel = page.getByRole('complementary', { name: 'Task force' })

  // The fleet is the player's until it is left to the staff.
  const staff = page.getByRole('group', { name: 'Left to the staff' })
  await expect(staff.getByLabel('Fleet operations')).not.toBeChecked()
  await staff.getByLabel('Fleet operations').click()
  await expect(staff.getByLabel('Fleet operations')).toBeChecked()
  await staff.getByLabel('Fleet operations').click()
  await expect(staff.getByLabel('Fleet operations')).not.toBeChecked()

  // A task force is told to return to base: the staff has it, and it is listed with the staff's.
  await forces.getByRole('button', { name: /^Pearl Harbor/ }).click()
  await basePanel.locator('.ship-name', { hasText: 'Argonaut' }).getByRole('checkbox').check()
  await basePanel.getByLabel('Name').fill('Argonaut alone')
  await basePanel.getByRole('button', { name: 'Form task force (1)' }).click()
  // A task force of one ship is her own panel, the force's name under hers and its orders her first tab.
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('USS Argonaut')
  await expect(panel).toContainText('Argonaut alone')
  await expect(panel.getByRole('tab', { name: 'Orders' })).toHaveAttribute('aria-selected', 'true')
  // In the forces list she is her own name, the force's after it.
  await expect(forces.getByRole('button', { name: /^USS Argonaut/ })).toContainText('Argonaut alone')
  const mission = panel.getByRole('region', { name: 'Mission' })
  // The nearest port is offered first.
  await expect(mission.getByLabel('Port')).toHaveValue('pearl-harbor')
  await mission.getByRole('button', { name: 'Return to base' }).click()
  await expect(mission).toContainText(/Returning to Pearl Harbor.*\. The staff is running this task force\./)
  // Its panel wears the staff mark beside its name, which stays its own.
  await expect(panel.getByRole('img', { name: 'Run by the staff' })).toBeVisible()
  await expect(panel).toContainText('Argonaut alone')
  await expect(forces.getByText('Staff operations')).toBeVisible()

  // Taking command gives it back.
  await mission.getByRole('button', { name: 'Take command' }).click()
  await expect(mission.getByRole('button', { name: 'Return to base' })).toBeVisible()
  await expect(forces.getByText('Staff operations')).toBeHidden()

  // Each kind of alert has a setting for the staff's forces, which as installed never stops the clock.
  await page.getByRole('button', { name: 'Alert settings' }).click()
  const settings = page.getByRole('dialog', { name: 'Alert settings' })
  await expect(settings.getByLabel('Enemy force sighted: your forces')).toHaveValue('log')
  await expect(settings.getByLabel('Enemy force sighted: staff forces')).toHaveValue('log')
  await expect(settings.getByLabel('Ship sunk: staff forces', { exact: true })).toHaveValue('show')
  await settings.getByLabel('Ship sunk: staff forces', { exact: true }).selectOption('pause')
  await settings.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('button', { name: 'Alert settings' }).click()
  await expect(settings.getByLabel('Ship sunk: staff forces', { exact: true })).toHaveValue('pause')
})
