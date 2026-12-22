import { expect, test } from '@playwright/test'

/** With SHOTS set to a folder, the tests leave pictures there. */
const shots = process.env.SHOTS

test('the game says when the land could not be loaded, and loads it when asked again', async ({ page }) => {
  let down = true
  await page.route('**/world/land-mask.bin', route => (down ? route.abort() : route.continue()))
  await page.goto('/')
  const trouble = page.getByRole('alert').filter({ hasText: 'The game could not be loaded' })
  await expect(trouble).toBeVisible()
  if (shots) await page.screenshot({ path: `${shots}/trouble-land.png` })
  down = false
  await trouble.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeVisible({ timeout: 60_000 })
  await expect(trouble).toBeHidden()
})

test('a war that stops on an error says so, takes no orders and no saves, and goes once a save is loaded', async ({ page }) => {
  test.setTimeout(180_000)
  // The page's worker is kept hold of, so the test can send it an order the simulation fails on.
  await page.addInitScript(() => {
    const Real = window.Worker
    window.Worker = class extends Real {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options)
        ;(window as unknown as { simWorker: Worker }).simWorker = this
      }
    }
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.locator('.clock')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Save game' }).click()
  const save = page.getByRole('dialog', { name: 'Save game' })
  await save.getByLabel('Name').fill('Off Sydney')
  await save.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(save).toBeHidden()

  // An order no page sends, with nothing in it the simulation can read.
  await page.evaluate(() => (window as unknown as { simWorker: Worker }).simWorker.postMessage({ type: 'command', command: { type: 'FormTaskForce', base: 'pearl-harbor', name: 'Broken' } }))
  const told = page.getByRole('alert').filter({ hasText: 'The war has stopped' })
  await expect(told).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Save game' })).toBeDisabled()
  if (shots) await page.screenshot({ path: `${shots}/trouble-stopped.png` })

  await told.getByRole('button', { name: 'Load game' }).click()
  await page.getByRole('dialog', { name: 'Load game' }).getByRole('row').filter({ hasText: 'Off Sydney' }).getByRole('button', { name: 'Load', exact: true }).click()
  await expect(told).toBeHidden()
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeEnabled()
})
