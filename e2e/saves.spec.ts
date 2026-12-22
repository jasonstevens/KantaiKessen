import { readFileSync } from 'node:fs'
import { gunzipSync, gzipSync } from 'node:zlib'
import { type Page, expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'

/** With SHOTS set to a folder, the tests leave pictures of the saved games there. */
const shots = process.env.SHOTS

/** Alerts that only log, so the clock runs on whatever happens. */
const log = Object.fromEntries(MESSAGE_KINDS.map(kind => [kind, 'log']))
const QUIET = JSON.stringify({ own: log, staff: log })

async function startWar(page: Page): Promise<void> {
  await page.addInitScript(quiet => localStorage.setItem('kantai-kessen.alerts', quiet), QUIET)
  await page.goto('/')
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await expect(page.locator('.clock')).toBeVisible({ timeout: 60_000 })
}

async function stop(page: Page): Promise<void> {
  const button = page.getByRole('button', { name: 'Stop', exact: true })
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
}

async function play(page: Page, speed: string, until: RegExp): Promise<void> {
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: `${speed} a second`, exact: true }).click()
  await expect(page.locator('.clock')).toHaveText(until, { timeout: 120_000 })
  await stop(page)
}

/** Has the page believe it has been hidden, as another tab over it does. */
async function hide(page: Page): Promise<void> {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document, 'visibilityState')
  })
}

async function saveAs(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: 'Save game' }).click()
  const dialog = page.getByRole('dialog', { name: 'Save game' })
  await dialog.getByLabel('Name').fill(name)
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toBeHidden()
}

test('the war is saved on its own, beside the player’s saves, and only when it has changed', async ({ page }) => {
  test.setTimeout(240_000)
  await startWar(page)
  await saveAs(page, 'Off Sydney')
  const list = page.getByRole('dialog', { name: 'Load game' })
  const autosaves = list.getByRole('row').filter({ hasText: 'Autosave of Off Sydney' })

  // Nothing has changed since it was saved, so there is nothing to save as the page is hidden.
  await hide(page)
  await page.getByRole('button', { name: 'Load game' }).click()
  await expect(list.getByRole('row').filter({ hasText: 'Allies' })).toHaveCount(1)
  await list.getByRole('button', { name: 'Close' }).click()

  // It is saved once five days of the war have gone by, and a minute since it was last saved.
  await play(page, '8 hr', /^1[4-9] December/)
  await page.waitForTimeout(61_000)
  await page.getByRole('button', { name: 'Load game' }).click()
  await expect(autosaves).toHaveCount(1)
  await expect(autosaves).toContainText(/1[3-9] December 1941/)
  await list.getByRole('button', { name: 'Close' }).click()

  // And as the page is hidden, at most three being kept.
  for (let time = 0; time < 3; time++) {
    const clock = await page.locator('.clock').textContent()
    await page.getByRole('button', { name: '10 min a second', exact: true }).click()
    await expect(page.locator('.clock')).not.toHaveText(clock!)
    await stop(page)
    await hide(page)
  }
  await page.getByRole('button', { name: 'Load game' }).click()
  await expect(autosaves).toHaveCount(3)
  await expect(list.getByRole('row').filter({ hasText: 'Off Sydney' })).toHaveCount(4)
  if (shots) await page.screenshot({ path: `${shots}/saves-dialog.png` })
  await list.getByRole('button', { name: 'Close' }).click()

  // Turned off, it saves nothing; the switch keeps its place.
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const autosave = page.getByRole('switch', { name: 'Autosave' })
  await expect(autosave).toHaveAttribute('aria-checked', 'true')
  const box = await autosave.boundingBox()
  await autosave.click()
  await expect(autosave).toHaveAttribute('aria-checked', 'false')
  expect(await autosave.boundingBox()).toEqual(box)
  if (shots) await page.screenshot({ path: `${shots}/saves-settings.png` })
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Close' }).click()
  await play(page, '10 min', /./)
  await saveAs(page, 'Last')
  await play(page, '1 hr', /./)
  await hide(page)

  // "Continue" opens the newest save of either kind.
  await page.reload()
  const next = page.getByRole('button', { name: /^Continue/ })
  await expect(next).toContainText('Last')
  await page.getByRole('tab', { name: 'Saved games' }).click()
  const front = page.getByRole('tabpanel', { name: 'Saved games' })
  if (shots) await page.screenshot({ path: `${shots}/saves-front.png` })
  await front.getByRole('row').filter({ hasText: 'Last' }).getByRole('button', { name: 'Delete' }).click()
  await expect(next).toContainText('Autosave of Off Sydney')
  await next.click()
  await expect(page.locator('.clock')).toBeVisible()
})

test('a war goes to a file and comes back beside the save it was made from', async ({ page }) => {
  test.setTimeout(180_000)
  await startWar(page)
  await play(page, '1 hr', /0[1-9]:\d\d GMT/)
  const clock = await page.locator('.clock').textContent()

  // From the save dialog, once it has a name.
  await page.getByRole('button', { name: 'Save game' }).click()
  const dialog = page.getByRole('dialog', { name: 'Save game' })
  await expect(dialog.getByRole('button', { name: 'Save to file' })).toBeDisabled()
  await dialog.getByLabel('Name').fill('Off Sydney')
  const [direct] = await Promise.all([page.waitForEvent('download'), dialog.getByRole('button', { name: 'Save to file' }).click()])
  expect(direct.suggestedFilename()).toBe('Kantai Kessen - Off Sydney, 8 December 1941.kantai')
  await expect(dialog).toBeHidden()
  await saveAs(page, 'Off Sydney')

  // From the list, and the same war in both.
  await page.getByRole('button', { name: 'Load game' }).click()
  const list = page.getByRole('dialog', { name: 'Load game' })
  const [listed] = await Promise.all([page.waitForEvent('download'), list.getByRole('button', { name: 'Save to file' }).click()])
  const file = readFileSync(await listed.path())
  const war = JSON.parse(gunzipSync(file).toString()) as Record<string, unknown>
  expect(war).toEqual(JSON.parse(gunzipSync(readFileSync(await direct.path())).toString()))

  // Loaded, it joins the list under a name of its own, and nothing is replaced.
  const foot = list.locator('.saves-foot')
  const place = await foot.boundingBox()
  const chooser = list.getByLabel('Saved game file')
  await chooser.setInputFiles({ name: 'war.kantai', mimeType: '', buffer: file })
  await expect(list.getByRole('status')).toHaveText('Added as “Off Sydney (2)”.')
  await expect(list.getByRole('row').filter({ hasText: 'Off Sydney' })).toHaveCount(2)
  expect((await foot.boundingBox())?.height).toBe(place?.height)

  // What isn't ours, or isn't of this version, is refused, and nothing is added.
  await chooser.setInputFiles({ name: 'photo.kantai', mimeType: '', buffer: Buffer.from('a photograph') })
  await expect(list.getByRole('status')).toHaveText('This file is not a Kantai Kessen saved game.')
  await chooser.setInputFiles({ name: 'old.kantai', mimeType: '', buffer: gzipSync(JSON.stringify({ ...war, format: 1 })) })
  await expect(list.getByRole('status')).toContainText('another version of the game')
  await chooser.setInputFiles({ name: 'cut.kantai', mimeType: '', buffer: file.subarray(0, file.length - 40) })
  await expect(list.getByRole('status')).toContainText('damaged or incomplete')
  if (shots) await page.screenshot({ path: `${shots}/saves-refused.png` })
  await expect(list.getByRole('row').filter({ hasText: 'Off Sydney' })).toHaveCount(2)

  // The front page takes a file dropped on "Saved games"; its name is shown as it is, never as a page's code.
  await page.reload()
  await page.getByRole('tab', { name: 'Saved games' }).click()
  const front = page.getByRole('tabpanel', { name: 'Saved games' })
  const dropped = gzipSync(JSON.stringify({ ...war, name: '<b>Sent</b>' })).toString('base64')
  const data = await page.evaluateHandle(base64 => {
    const transfer = new DataTransfer()
    transfer.items.add(new File([Uint8Array.from(atob(base64), each => each.charCodeAt(0))], 'war.kantai'))
    return transfer
  }, dropped)
  await front.locator('.saves-box').dispatchEvent('dragover', { dataTransfer: data })
  if (shots) await page.screenshot({ path: `${shots}/saves-drop.png` })
  await front.locator('.saves-box').dispatchEvent('drop', { dataTransfer: data })
  const sent = front.getByRole('row').filter({ hasText: '<b>Sent</b>' })
  await sent.getByRole('button', { name: 'Load' }).click()
  await expect(page.locator('.clock')).toHaveText(clock!)
})

test('an autosave the browser has no room for is told of once, and the last good save is still there', async ({ page, baseURL }) => {
  test.setTimeout(180_000)
  await startWar(page)
  await saveAs(page, 'Off Sydney')
  const client = await page.context().newCDPSession(page)
  await client.send('Storage.overrideQuotaForOrigin', { origin: new URL(baseURL!).origin, quotaSize: 1 })
  // The browser goes by the room it last counted for up to half a minute.
  await page.waitForTimeout(31_000)
  await play(page, '10 min', /00:[1-5]\d GMT|01:/)
  await hide(page)
  const told = page.getByRole('alert').filter({ hasText: 'Autosave failed' })
  await expect(told).toContainText('The browser has no room left for saved games.')
  if (shots) await page.screenshot({ path: `${shots}/saves-failed.png` })
  await told.getByRole('button', { name: 'Dismiss' }).click()

  // The war goes on, and the next failure is not told again.
  await play(page, '1 hr', /0[3-9]:\d\d GMT/)
  await hide(page)
  await page.waitForTimeout(1000)
  await expect(told).toBeHidden()

  await page.getByRole('button', { name: 'Load game' }).click()
  const list = page.getByRole('dialog', { name: 'Load game' })
  await expect(list.getByRole('row').filter({ hasText: 'Allies' })).toHaveCount(1)
  await list.getByRole('button', { name: 'Load', exact: true }).click()
  await expect(page.locator('.clock')).toHaveText(/^8 December 1941, 00:00/)
})
