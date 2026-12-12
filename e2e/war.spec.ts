import { expect, test } from '@playwright/test'

test('"War" shows the war beside history, level with it as the war opens', async ({ page }) => {
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Japan' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()

  await page.getByRole('button', { name: 'War', exact: true }).click()
  const panel = page.getByRole('complementary', { name: 'War' })
  await expect(panel).toContainText('day 1 of the war')
  // Each side holds what it held in history on the first day.
  const held = panel.getByRole('row', { name: /^You hold/ }).getByRole('cell')
  await expect(held.nth(1)).toHaveText(await held.nth(2).innerText())
  await expect(panel.getByRole('row', { name: /^Merchant ships and transports/ }).first()).toContainText('Not on record')
  await expect(panel.locator('.war-score')).toContainText('As it stands')
  await expect(panel.locator('.war-score')).toContainText('Draw')

  // Intelligence takes its place, and "Close" puts it away.
  await page.getByRole('button', { name: /^Intelligence/ }).click()
  await expect(panel).toBeHidden()
  await page.getByRole('button', { name: 'War', exact: true }).click()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toBeHidden()
})
