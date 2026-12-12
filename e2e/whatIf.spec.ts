import { expect, test } from '@playwright/test'

/** With SHOTS set to a folder, the test leaves a picture of the setup screen's what-ifs there. */
const shots = process.env.SHOTS

test('a what-if ticked on the setup screen brings its ship into the war', async ({ page }) => {
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByLabel('Start date').selectOption('1942-06-08')
  await setup.getByLabel('Side').selectOption('japan')
  const whatIfs = setup.getByRole('group', { name: 'What if' })
  await expect(whatIfs).toContainText('Ark Royal survives')
  await whatIfs.getByRole('checkbox', { name: /Bismarck survives/ }).check()
  if (shots) await whatIfs.screenshot({ path: `${shots}/what-ifs.png` })
  await setup.getByRole('button', { name: 'Start' }).click()

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Singapore/ }).click()
  await expect(page.getByRole('complementary', { name: 'Base' }).getByRole('listitem').filter({ hasText: 'Bismarck' })).toBeVisible()
})
