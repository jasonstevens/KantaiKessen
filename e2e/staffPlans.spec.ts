import { expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'

test("the staff's plans are listed with their reasons, and holding one moves neither button", async ({ page }) => {
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
  }, MESSAGE_KINDS)
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Japan' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  const staff = page.getByRole('group', { name: 'Left to the staff' })
  const open = staff.getByRole('button', { name: /^The staff's plans/ })
  await open.click()
  const panel = page.getByRole('complementary', { name: "The staff's plans" })
  await expect(panel).toBeVisible()
  // The war is run for a day, with the fleet left to the staff.
  await staff.getByLabel('Fleet operations').click()
  await expect(staff.getByLabel('Fleet operations')).toBeChecked()
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: /^8 hr/ }).click()
  const plan = panel.getByRole('listitem').filter({ hasText: /Holding the landing on/ }).first()
  await expect(plan).toBeVisible({ timeout: 60_000 })
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await stop.click()
  // The clock runs on, and the list with it, until the simulation says it has stopped.
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  await expect(plan).toContainText('worth')

  const hold = plan.getByRole('button', { name: 'Hold' })
  const go = plan.getByRole('button', { name: 'Go' })
  const text = (await plan.locator('p').innerText()).match(/the landing on [^.]+\./)![0]
  // The plan may be below the fold: a click would scroll it into view.
  await hold.scrollIntoViewIfNeeded()
  const before = [await hold.boundingBox(), await go.boundingBox()]
  await hold.click()
  const same = panel.getByRole('listitem').filter({ hasText: text })
  await expect(same.getByRole('button', { name: 'Hold' })).toHaveAttribute('aria-pressed', 'true')
  await expect(same).toContainText('Held on your order')
  expect([await same.getByRole('button', { name: 'Hold' }).boundingBox(), await same.getByRole('button', { name: 'Go' }).boundingBox()]).toEqual(before)
  await page.screenshot({ path: process.env.SHOTS ? `${process.env.SHOTS}/plans-1440.png` : test.info().outputPath('plans.png') })
})
