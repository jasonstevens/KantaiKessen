import { expect, test } from '@playwright/test'

/** With SHOTS set to a folder, the test leaves a picture of the setup screen's what-ifs there. */
const shots = process.env.SHOTS

test('a what-if ticked on the setup screen brings its ship into the war', async ({ page }) => {
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Midway/ }).check()
  await setup.getByRole('radio', { name: 'Japan' }).check()
  // "What if" beside "Start" opens them in a dialog over the setup.
  const toggle = setup.getByRole('button', { name: /^What if/ })
  await expect(toggle).toHaveAccessibleName('What if')
  await toggle.click()
  const whatIfs = page.getByRole('dialog', { name: 'What if' })
  await expect(whatIfs).toContainText('Ark Royal survives')
  await whatIfs.getByRole('checkbox', { name: /Bismarck survives/ }).check()
  // Each folds to one line; its words open beneath it.
  await expect(whatIfs).not.toContainText('Saint-Nazaire')
  await whatIfs.getByRole('button', { name: 'About Bismarck survives' }).click()
  await expect(whatIfs).toContainText('Saint-Nazaire')
  if (shots) await whatIfs.screenshot({ path: `${shots}/what-ifs.png` })
  await whatIfs.getByRole('button', { name: 'Done' }).click()
  await expect(whatIfs).toBeHidden()
  // Its box is ticked: something is chosen, without saying what.
  await expect(toggle).toHaveAccessibleName('What if (some chosen)')
  await setup.getByRole('button', { name: 'Start' }).click()

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Singapore/ }).click()
  await expect(page.getByRole('complementary', { name: 'Base' }).getByRole('listitem').filter({ hasText: 'Bismarck' })).toBeVisible()
})
