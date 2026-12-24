import { expect, test } from '@playwright/test'
import { AIR_BENCHES, airBenchState } from '../src/sim/air/airBench.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the tooltip and the Field Manual there. */
const shots = process.env.SHOTS

test('tooltips explain, "?" opens the Field Manual at the page, and "Show me" points at the control', async ({ page }) => {
  const world = loadWorld()
  const state = airBenchState(world, 1, AIR_BENCHES.midway!)
  state.human = 'allies'
  await loadWar(page, state, 'allies', 'Midway')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Task Force 16/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  const air = panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Air operations' })

  // A rest on a control shows its name, what it does, and that "?" has its page.
  await air.hover()
  const tooltip = page.getByRole('tooltip')
  await expect(tooltip).toContainText('Air operations')
  await expect(tooltip).toContainText('Searches, strikes and fighter patrols')
  await expect(tooltip).toContainText('?')
  if (shots) await page.screenshot({ path: `${shots}/help-tooltip.png`, clip: { x: 900, y: 0, width: 540, height: 500 } })

  // A dimmed control says why, hints or not.
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Ships' }).click()
  const detach = panel.getByRole('button', { name: /^Detach/ })
  await expect(detach).toBeDisabled()
  // A disabled control takes no pointer events, so the pointer is moved over it rather than asked to hover it.
  await detach.scrollIntoViewIfNeeded()
  // The sheet's scroll event comes a frame later, and a scroll hides the tooltip of what it moves.
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const box = (await detach.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(tooltip).toContainText('Tick the ships to detach first.')
  if (shots) await page.screenshot({ path: `${shots}/help-why.png`, clip: { x: 0, y: 450, width: 1440, height: 450 } })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Ships' }).click()
  await air.hover()
  await expect(tooltip).toContainText('Searches, strikes')

  // "?" over it opens the manual at that page, without stopping the clock.
  await page.keyboard.press('?')
  const manual = page.getByRole('dialog', { name: 'Field Manual' })
  await expect(manual.getByRole('heading', { name: 'Air operations', level: 2 })).toBeVisible()
  await expect(manual).toContainText('Fighter patrol covers')
  if (shots) await manual.screenshot({ path: `${shots}/help-manual-air.png` })
  if (shots) await manual.locator('.manual-diagrams').screenshot({ path: `${shots}/help-diagrams-air.png` })

  // A control not on screen: the page says where to find it, and nothing moves.
  await manual.getByRole('button', { name: 'Show me: Staff runs air operations' }).click()
  await expect(manual).toContainText("isn't on screen now")

  // One that is: the manual folds to a tab and the control pulses.
  await manual.getByRole('button', { name: 'Show me: Air operations' }).click()
  await expect(manual).toBeHidden()
  await expect(air).toHaveAttribute('data-guide-highlight', '')
  await expect(page.getByRole('region', { name: 'Field Manual, folded' })).toBeVisible()
  await page.getByRole('button', { name: /^Field Manual · Air operations/ }).click()
  await expect(manual).toBeVisible()

  // Search finds pages and words.
  await manual.getByLabel('Search the Field Manual').fill('lost')
  await manual.getByRole('navigation', { name: 'Pages' }).getByRole('button', { name: 'Detection and contacts' }).click()
  await expect(manual.getByRole('heading', { name: 'Detection and contacts', level: 2 })).toBeVisible()
  if (shots) await manual.screenshot({ path: `${shots}/help-manual-detection.png` })
  if (shots) await manual.locator('.manual-page').evaluate(element => element.scrollTo({ top: element.scrollHeight }))
  if (shots) await manual.screenshot({ path: `${shots}/help-manual-detection-foot.png` })
  await manual.getByRole('button', { name: 'Close the Field Manual' }).first().click()
  await expect(manual).toBeHidden()

  // Hints off: the tooltip gives the name alone; the panel's "?" still opens the manual.
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('switch', { name: 'Hints' }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('button', { name: 'Close' }).click()
  await page.mouse.move(0, 0)
  await air.hover()
  await expect(tooltip).toContainText('Air operations')
  await expect(tooltip).not.toContainText('Searches, strikes')
  await panel.getByRole('button', { name: 'Field Manual: Task forces' }).click()
  await expect(manual.getByRole('heading', { name: 'Task forces', level: 2 })).toBeVisible()
  await expect(manual).toContainText('still to be written')
})

test('"?" held shows the keys card until let go; tapped, it opens the Field Manual', async ({ page }) => {
  const world = loadWorld()
  const state = airBenchState(world, 1, AIR_BENCHES.midway!)
  state.human = 'allies'
  await loadWar(page, state, 'allies', 'Midway')

  const card = page.getByRole('region', { name: 'Keys' })
  await page.keyboard.down('?')
  await expect(card).toBeVisible()
  await expect(card).toContainText('Stop or start the clock')
  if (shots) await card.screenshot({ path: `${shots}/help-keys.png` })
  await page.keyboard.up('?')
  await expect(card).toBeHidden()
  await expect(page.getByRole('dialog', { name: 'Field Manual' })).toBeHidden()

  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'Field Manual' })).toBeVisible()
  await page.keyboard.press('?')
  await expect(page.getByRole('dialog', { name: 'Field Manual' })).toBeHidden()
})

test('a staff officer\'s note comes the first time a kind of thing happens, and opens its page', async ({ page }) => {
  const world = loadWorld()
  const state = airBenchState(world, 1, AIR_BENCHES.midway!)
  state.human = 'allies'
  await loadWar(page, state, 'allies', 'Midway')

  // Nothing from the messages the war was loaded with; then the clock runs until one of the staff's kinds comes in.
  await expect(page.getByRole('note', { name: 'Staff note' })).toHaveCount(0)
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: /^1 hr/ }).click()
  const note = page.getByRole('note', { name: 'Staff note' }).first()
  await expect(note).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: 'Stop' }).click()
  if (shots) await page.locator('.log-strip').screenshot({ path: `${shots}/help-note.png` })

  await note.getByRole('button', { name: 'Read more' }).click()
  await expect(page.getByRole('dialog', { name: 'Field Manual' })).toBeVisible()
  await page.getByRole('dialog', { name: 'Field Manual' }).getByRole('button', { name: 'Close the Field Manual' }).first().click()
  // Dismissed, it goes, and the next shows if another kind has come in: the clock no longer stops at the first of them.
  const said = await note.locator('span').filter({ hasText: /\w/ }).first().innerText()
  await note.getByRole('button', { name: 'Dismiss note' }).click()
  await expect(page.locator('.log-strip').getByText(said)).toHaveCount(0)
})

test('the Field Manual\'s credits name every outside source and its licence, and the chart names none', async ({ page }) => {
  const world = loadWorld()
  const state = airBenchState(world, 1, AIR_BENCHES.midway!)
  state.human = 'allies'
  await loadWar(page, state, 'allies', 'Midway')

  // Nothing on the chart credits a source.
  await expect(page.locator('main, body').first()).not.toContainText('OpenStreetMap')

  await page.keyboard.press('?')
  const manual = page.getByRole('dialog', { name: 'Field Manual' })
  await manual.getByRole('navigation', { name: 'Pages' }).getByRole('button', { name: 'Credits' }).click()
  await expect(manual.getByRole('heading', { name: 'Credits', level: 2 })).toBeVisible()
  for (const text of [
    '© OpenStreetMap contributors',
    'Open Database License',
    'GSHHG 2.3.7',
    'GNU Lesser General Public License',
    'ETOPO 2022',
    'Natural Earth',
    'Saira Extra Condensed',
    'SIL Open Font License 1.1',
    'Chongxi Small Seal',
    'Creative Commons Attribution-NoDerivatives 3.0 Taiwan',
    'Army Map Service',
    'University of Texas Libraries',
  ]) {
    await expect(manual).toContainText(text)
  }
  await expect(manual.getByRole('link', { name: 'OpenStreetMap' })).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
  // The notices the credits point to are served.
  for (const path of ['world/osm/README.TXT', 'world/osm/LICENCE.TXT', 'world/coast/README.TXT', 'world/coast/LICENSE.TXT', 'world/wartime/README.TXT']) {
    expect((await page.request.get(path)).ok(), path).toBe(true)
  }
  if (shots) await manual.screenshot({ path: `${shots}/help-credits.png` })
})
