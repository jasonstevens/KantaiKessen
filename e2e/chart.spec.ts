import { type Page, expect, test } from '@playwright/test'
import { ALERT_KINDS, MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import type { Position } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { initialCamera, project } from '../src/ui/chart/projection.ts'
import { PINCH_ZOOM_RATE } from '../src/ui/chart/wheel.ts'
import { loadWar } from './support/loadWar.ts'

/** Where a position is on the page while the chart shows the whole Pacific, as it does when it opens. */
async function pagePoint(page: Page, position: Position): Promise<{ x: number; y: number }> {
  const box = (await page.locator('canvas').boundingBox())!
  const size = { width: box.width, height: box.height }
  const point = project({ camera: initialCamera(size), size, blend: 0 }, position)!
  return { x: box.x + point.x, y: box.y + point.y }
}

async function clickChart(page: Page, position: Position, button: 'left' | 'right' = 'left'): Promise<void> {
  const point = await pagePoint(page, position)
  await page.mouse.click(point.x, point.y, { button })
}

/** Starts a war from the setup screen the game opens on. */
/** The air war's alerts, which these tests are not about: left in the log, so the raids of the first days don't stop the clock under them. */
const AIR_KINDS = ['airAttack', 'airRaidDetected', 'aircraftSighted', 'baseBombed', 'flightLost', 'strikeAttacked', 'strikeMissed', 'strikeReturned']

/** Leaves some kinds of alert in the log, unless the settings say otherwise already. */
async function quieten(page: Page, quiet: readonly string[]): Promise<void> {
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
  }, quiet)
}

async function startWar(page: Page, scenario = '1941-12-08', side = 'allies', quiet: readonly string[] = AIR_KINDS): Promise<void> {
  await quieten(page, quiet)
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  // Each choice is a key; the scenario's and side's ids are their radio buttons' values.
  await setup.locator(`input[type="radio"][value="${scenario}"]`).check()
  await setup.locator(`input[type="radio"][value="${side}"]`).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  // The chart takes no click until it knows its own size, when its scale bar appears: on a busy machine, a moment after the clock.
  await expect(page.locator('.chart-scale')).toBeVisible()
}

test('a task force is formed, divided, joined, docked, sailed, saved and loaded', async ({ page }) => {
  // Nothing the war reports stops the clock here: search aircraft sight the enemy within the hour.
  await startWar(page, '1941-12-08', 'allies', MESSAGE_KINDS)
  const clock = page.locator('.clock')
  await expect(clock).toHaveText('8 December 1941, 00:00 GMT')
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const basePanel = page.getByRole('complementary', { name: 'Base' })
  const panel = page.getByRole('complementary', { name: 'Task force' })

  // The search narrows the tree to what it finds: a base by its name, and one by a ship in it, who is then named.
  const search = forces.getByLabel('Search forces')
  await search.fill('sydn')
  await expect(forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Sydney/ })).toBeVisible()
  await expect(forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ })).toHaveCount(0)
  await search.fill('zzzz')
  await expect(forces.getByText('Nothing matches.')).toBeVisible()
  await search.press('Escape')
  await expect(forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ })).toBeVisible()

  // Sydney's ships form a task force, which lies off the base.
  await forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Sydney/ }).click()
  await expect(basePanel.getByRole('heading', { level: 2 })).toHaveText('Sydney')
  const form = basePanel.getByRole('button', { name: /^Form task force/ })
  await expect(form).toBeDisabled()
  await basePanel.getByRole('button', { name: 'Select all' }).click()
  const count = await basePanel.locator('.ship-name').getByRole('checkbox').count()
  expect(count).toBeGreaterThan(1)
  await basePanel.getByLabel('Name').fill('Anzac Squadron')
  await form.click()
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Anzac Squadron')
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Supply' }).click()
  await expect(panel).toContainText('Top speed')
  await expect(panel).toContainText('100% in the lowest ship')
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Ships' }).click()
  await expect(panel.locator('.ship-name').getByRole('checkbox')).toHaveCount(count)
  await expect(forces.getByRole('button', { name: /^Anzac Squadron/ }).getByLabel(`${count} ships`)).toBeVisible()

  // One ship is detached, and joins again.
  await panel.locator('.ship-name').getByRole('checkbox').first().check()
  await panel.getByLabel('Name').fill('Detachment')
  await panel.getByRole('button', { name: 'Detach (1)' }).click()
  // Alone, she is shown as herself, her force's name under hers.
  await expect(panel).toContainText('Detachment')
  await expect(panel.getByRole('tab', { name: 'Orders' })).toBeVisible()
  await expect(forces.getByRole('button', { name: /^Anzac Squadron/ }).getByLabel(new RegExp(`^${count - 1} ships?$`))).toBeVisible()
  await panel.getByRole('button', { name: 'Join Anzac Squadron' }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Anzac Squadron')
  await expect(panel.locator('.ship-name').getByRole('checkbox')).toHaveCount(count)

  // It enters port, and its ships are back in the base.
  await panel.getByRole('button', { name: 'Enter port at Sydney' }).click()
  await expect(basePanel.locator('.ship-name').getByRole('checkbox')).toHaveCount(count)
  await expect(forces.getByRole('button', { name: /^Anzac Squadron/ })).toHaveCount(0)

  // Formed again and sent to sea. The tree brought the chart in on Sydney, so the destination is a base in the tree's own list.
  await basePanel.getByRole('button', { name: 'Select all' }).click()
  await basePanel.getByLabel('Name').fill('Anzac Squadron')
  await form.click()
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Anzac Squadron')
  const box = (await page.locator('canvas').boundingBox())!
  // Right of centre is the sea east of Sydney.
  // Above the middle too, clear of the sheet open across the foot of the chart.
  await page.mouse.click(box.x + box.width / 2 + 200, box.y + box.height / 2 - 150, { button: 'right' })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Supply' }).click()
  await expect(panel).toContainText('Range')
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Orders' }).click()
  await expect(panel).toContainText('Destination')

  // No faster than the slowest ship.
  await panel.getByLabel('Speed (knots)').fill('60')
  await panel.getByLabel('Speed (knots)').press('Enter')
  await expect(page.getByRole('alert')).toContainText('its slowest ship makes')
  await page.getByRole('button', { name: 'Dismiss' }).click()
  await panel.getByLabel('Speed (knots)').fill('20')
  await panel.getByLabel('Speed (knots)').press('Enter')
  const run = panel.getByRole('region', { name: 'Orders' }).locator('dl').first()
  const startedAt = await run.textContent()
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '10 min a second', exact: true }).click()
  await expect(panel.locator('.panel-tile').filter({ hasText: 'Fuel' })).not.toContainText('100%', { timeout: 20000 })
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await stop.click()
  // The clock runs on until the simulation says it has stopped.
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  expect(await run.textContent()).not.toBe(startedAt)
  const savedClock = await clock.textContent()

  await page.getByRole('button', { name: 'Save game' }).click()
  const saveDialog = page.getByRole('dialog', { name: 'Save game' })
  await saveDialog.getByLabel('Name').fill('Off Sydney')
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(saveDialog).toBeHidden()

  // Saving under a name already used asks before replacing.
  await page.getByRole('button', { name: 'Save game' }).click()
  await saveDialog.getByLabel('Name').fill('Off Sydney')
  await saveDialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(saveDialog).toContainText('A save named “Off Sydney” exists. Replace it?')
  await saveDialog.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('group', { name: 'Time compression' }).locator('[aria-current="true"]').click()
  await expect(clock).not.toHaveText(savedClock!, { timeout: 15000 })
  await page.getByRole('button', { name: 'Stop', exact: true }).click()

  await page.getByRole('button', { name: 'Load game' }).click()
  const loadDialog = page.getByRole('dialog', { name: 'Load game' })
  await expect(loadDialog.getByRole('row', { name: /Off Sydney/ })).toContainText('Allies')
  await loadDialog.getByRole('button', { name: 'Load', exact: true }).click()
  await expect(loadDialog).toBeHidden()
  await expect(clock).toHaveText(savedClock!)
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // The game opens on its setup screen, which lists the save; loading it has the task force still at sea.
  await page.reload()
  // "Continue" names the newest save and the war's date in it.
  await expect(page.getByRole('button', { name: /^Continue/ })).toContainText('Off Sydney')
  await page.getByRole('tab', { name: 'Saved games' }).click()
  const saved = page.getByRole('tabpanel', { name: 'Saved games' })
  // The war as it had gone on was autosaved as the save was loaded over it, and is listed beside it.
  await expect(saved.getByRole('row').filter({ hasText: 'Autosave of Off Sydney' })).toHaveCount(1)
  await saved.getByRole('row').filter({ hasNotText: 'Autosave' }).getByRole('button', { name: 'Load', exact: true }).click()
  await expect(clock).toHaveText(savedClock!)
  await expect(forces.getByRole('button', { name: /^Anzac Squadron/ })).toBeVisible()
  await page.screenshot({ path: process.env.SCREENSHOT_DIR ? `${process.env.SCREENSHOT_DIR}/loaded.png` : 'test-results/loaded.png' })

  await page.getByRole('button', { name: 'Load game' }).click()
  const remove = loadDialog.getByRole('button', { name: 'Delete' })
  await expect(remove).toHaveCount(2)
  await remove.first().click()
  await expect(remove).toHaveCount(1)
  await remove.click()
  await expect(loadDialog).toContainText('No saved games yet.')
})

test('the chart morphs to the globe and back, and the projection chosen is remembered', async ({ page }) => {
  await startWar(page)
  const globe = page.getByRole('button', { name: 'Globe' })
  const mercator = page.getByRole('button', { name: 'Mercator' })
  await expect(mercator).toHaveAttribute('aria-pressed', 'true')
  const box = (await page.locator('canvas').boundingBox())!
  const readout = page.locator('.chart-readout')

  // In Mercator the corner of the canvas is on the chart; on the globe it is off the Earth.
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(readout).toBeVisible()
  await globe.click()
  await expect(globe).toHaveAttribute('aria-pressed', 'true')
  await pointOnceMorphed(page, box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.move(box.x + 30, box.y + 30)
  await expect(readout).toBeHidden()

  await startWar(page)
  await expect(globe).toHaveAttribute('aria-pressed', 'true')
  await mercator.click()
  await pointOnceMorphed(page, box.x + box.width / 2, box.y + box.height / 2)

  // The flat chart, once chosen, is kept over the globe that a fresh visit opens on.
  await startWar(page)
  await expect(mercator).toHaveAttribute('aria-pressed', 'true')
})

/**
 * Points at a place on the chart until its readout shows. There is none mid-morph, and the morph runs past its 900 ms
 * when the frames are slow (the globe drawn without a graphics card), so a fixed wait is not enough; each try moves a
 * pixel, as a pointer that stays put sends no move. The morph takes 3 s with no graphics card and nothing else running, and 7 s with
 * the processor slowed twentyfold (measured 23 December 2026), so 10 s was too little beside other jobs.
 */
async function pointOnceMorphed(page: Page, x: number, y: number): Promise<void> {
  let nudge = 0
  await expect(async () => {
    nudge = 1 - nudge
    await page.mouse.move(x + nudge, y)
    await expect(page.locator('.chart-readout')).toBeVisible({ timeout: 250 })
  }).toPass({ timeout: 30_000 })
}

/** The degrees of longitude in a readout such as "02°30′N 119°04′E", east positive. */
function readoutLon(text: string): number {
  const match = /(\d+)°(\d+)′([EW])$/.exec(text)!
  const degrees = Number(match[1]) + Number(match[2]) / 60
  return match[3] === 'E' ? degrees : 360 - degrees
}

test('every pinch event counts, however many arrive between two paints', async ({ page }) => {
  await startWar(page)
  const box = (await page.locator('canvas').boundingBox())!
  const readout = page.locator('.chart-readout')
  const x = box.x + 560
  const y = box.y + 470

  /** Pixels to a degree of longitude, from the readout at two points 400 pixels apart. */
  async function scale(): Promise<number> {
    await page.mouse.move(x - 200, y)
    const west = readoutLon((await readout.textContent())!)
    await page.mouse.move(x + 200, y)
    const east = readoutLon((await readout.textContent())!)
    return 400 / (east - west)
  }

  const before = await scale()
  // A trackpad's pinch, which browsers send as wheels with Control held: uneven steps, the odd one backwards,
  // several in a burst before the chart repaints.
  const burst = [-4, -1, 2, -1]
  const bursts = 40
  await page.evaluate(async ({ burst, bursts, x, y }) => {
    const canvas = document.querySelector('canvas')!
    for (let count = 0; count < bursts; count++) {
      for (const deltaY of burst) canvas.dispatchEvent(new WheelEvent('wheel', { deltaY, ctrlKey: true, clientX: x, clientY: y, bubbles: true, cancelable: true }))
      await new Promise(resolve => setTimeout(resolve, 3))
    }
  }, { burst, bursts, x, y })
  const after = await scale()

  // The chart's own factor for a pinch (`wheel.ts`): each event multiplies the scale.
  const expected = Math.exp(PINCH_ZOOM_RATE * bursts * -burst.reduce((sum, deltaY) => sum + deltaY, 0))
  expect(after / before).toBeGreaterThan(expected * 0.93)
  expect(after / before).toBeLessThan(expected * 1.07)
})

test("a trackpad's two-finger swipe moves the chart and leaves its zoom", async ({ page }) => {
  await startWar(page)
  const box = (await page.locator('canvas').boundingBox())!
  const readout = page.locator('.chart-readout')
  const x = box.x + 560
  const y = box.y + 470
  async function lonAt(at: number): Promise<number> {
    await page.mouse.move(at, y)
    return readoutLon((await readout.textContent())!)
  }
  const westBefore = await lonAt(x - 200)
  const eastBefore = await lonAt(x + 200)
  // A swipe sideways, in small whole pixels as a trackpad sends them.
  await page.evaluate(async ({ x, y }) => {
    const canvas = document.querySelector('canvas')!
    for (let count = 0; count < 30; count++) {
      canvas.dispatchEvent(new WheelEvent('wheel', { deltaX: 10, deltaY: 0, clientX: x, clientY: y, bubbles: true, cancelable: true }))
      await new Promise(resolve => setTimeout(resolve, 5))
    }
  }, { x, y })
  const westAfter = await lonAt(x - 200)
  const eastAfter = await lonAt(x + 200)
  // Scrolled right, the chart moves left under the fingers: the same pixel now reads further east.
  expect(westAfter).toBeGreaterThan(westBefore)
  expect((eastAfter - westAfter) / (eastBefore - westBefore)).toBeCloseTo(1, 1)
})

test('a war opens from either start date on either side, with the fleets where they were', async ({ page }) => {
  await startWar(page, '1941-12-08', 'japan')
  await expect(page.locator('.clock')).toContainText('8 December 1941')
  // "New war" in the top bar replaces the war in progress.
  await page.getByRole('button', { name: 'New war' }).click()
  const dialog = page.getByRole('dialog', { name: 'New war' })
  await dialog.getByRole('radio', { name: /^After Midway/ }).check()
  await dialog.getByRole('radio', { name: 'Japan' }).check()
  await dialog.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toContainText('8 June 1942')
  // Japan after Midway: Kure holds carriers, one of them in dock with the day she is fit for sea.
  await clickChart(page, { lat: 34.22, lon: 132.53 })
  const panel = page.getByRole('complementary', { name: 'Base' })
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Kure')
  await expect(panel.locator('.panel-sub')).toContainText('Japan')
  await expect(panel).toContainText('Fleet carriers')
  await expect(panel).toContainText('fit for sea')
})

test('a click anywhere on a fleet base\'s flag opens the base', async ({ page }) => {
  await startWar(page, '1941-12-08', 'japan')
  // Truk flies the ensign, 21 pixels across at the opening zoom: a click near its fly end, well off its centre, still picks it.
  const truk = await pagePoint(page, { lat: 7.4, lon: 151.8 })
  await page.mouse.click(truk.x + 9, truk.y + 5)
  await expect(page.getByRole('complementary', { name: 'Base' }).getByRole('heading', { level: 2 })).toHaveText('Truk')
})

test('the enemy is shown only as contacts, which the message log and intelligence panel lead to', async ({ page }) => {
  // A war whose lookouts at Midway make the destroyers out, as not every war's do. Midway's guns are out of action in it:
  // they would sink one and drive the other off long before daylight.
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  state.bases.find(base => base.id === 'midway')!.batteries = world.data.bases['midway']!.guns!.map((gun, entry) => ({ entry, lost: gun.mounts, out: [] }))
  // Only contacts' own alerts, and small forces stop the clock too: a large ship sunk or a landing would stop it as well.
  await page.addInitScript(own => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ changed: { own, staff: { capitalShipHit: 'log', largeShipCrippled: 'log', largeShipSunk: 'log' } } }))
  }, Object.fromEntries(ALERT_KINDS.map(kind => [kind, kind === 'contactSighted' || kind === 'largeForceSighted' ? 'pause' : 'log'])))
  await loadWar(page, state, 'allies', 'Off Midway')
  const log = page.getByRole('region', { name: 'Messages' })
  const intelligence = page.getByRole('complementary', { name: 'Intelligence' })
  const contact = page.getByRole('complementary', { name: 'Contact' })
  // Until the clock first runs, the strip says how to start it.
  await expect(log).toContainText('The clock is stopped. Choose a speed in the top bar, or press Space, to start it.')
  // The whole log is lifted over the chart. The war opens with the landing at Kota Bharu under way, and nothing else to tell.
  await log.getByRole('button', { name: 'All messages' }).click()
  await expect(log.getByText(/Kota Bharu/)).toBeVisible()

  // Nothing of the enemy is known when the war opens.
  await page.getByRole('button', { name: 'Intelligence', exact: true }).click()
  await expect(intelligence.getByText(/^No contacts\./)).toBeVisible()
  await intelligence.getByRole('button', { name: 'Close' }).click()
  await expect(intelligence).toBeHidden()

  // Search aircraft and the lookouts ashore where the landings come in make the first sightings; Midway's lookouts sight the two destroyers come to shell it on the night
  // of 7 December, and then make them out.
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '4 hr a second', exact: true }).click()

  // The sighting stops the clock, says where, and has the way to go on at the speed chosen.
  const alerts = page.getByRole('region', { name: 'Alerts' })
  const sighted = alerts.getByRole('alert').filter({ hasText: /(Large|Small) enemy force (sighted|made out)/ })
  await expect(sighted.first()).toContainText(/Enemy force (off|\d+ nmi) [^:]+: [^.]+\./, { timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(sighted.first().getByRole('button', { name: 'Dismiss and resume' })).toHaveText('Resume at 4 hr a second')
  await expect(log.getByText(/^Enemy force (off|\d+ nmi) [^:]+: [^.]+\.$/).first()).toBeVisible()

  // The alert shows what its kind does, lit among the four, and picking another changes it there and in the settings, which keep it.
  const which = (await sighted.first().locator('strong').innerText()).replace('made out', 'sighted')
  await sighted.first().getByRole('button', { name: 'What these do' }).click()
  const forThese = sighted.first().getByRole('group', { name: 'For these:' })
  await expect(forThese.getByRole('button', { name: 'Pause' })).toHaveAttribute('aria-pressed', 'true')
  await forThese.getByRole('button', { name: 'Show only' }).click()
  await expect(forThese.getByRole('button', { name: 'Show only' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Alert settings' }).click()
  const settings = page.getByRole('dialog', { name: 'Alert settings' })
  await expect(settings.getByLabel(`${which}: your forces`)).toHaveValue('show')
  for (const size of ['Large', 'Small']) await settings.getByLabel(`${size} enemy force sighted: your forces`).selectOption('log')
  await settings.getByLabel('Contact identified: your forces').selectOption('pause')
  await settings.getByRole('button', { name: 'Close' }).click()
  await alerts.getByRole('button', { name: 'Dismiss all' }).or(sighted.getByRole('button', { name: 'Dismiss' })).first().click()
  await expect(sighted).toBeHidden()

  // Each contact made out stops the clock; it is run on until Midway's two destroyers are.
  const identified = alerts.getByRole('alert').filter({ hasText: 'Contact identified' })
  const destroyers = log.getByRole('list').getByText(/^Enemy force .+ identified: 2 destroyers\.$/)
  for (let stops = 0; stops < 40; stops++) {
    await page.getByRole('group', { name: 'Time compression' }).locator('[aria-current="true"]').click()
    await expect(identified.first()).toBeVisible({ timeout: 30_000 })
    await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
    if ((await destroyers.count()) > 0) break
    await alerts.getByRole('button', { name: 'Dismiss all' }).or(identified.first().getByRole('button', { name: 'Dismiss' })).first().click()
    await expect(identified).toHaveCount(0)
  }
  await expect(destroyers).toBeVisible()
  await identified.last().getByRole('button', { name: 'Go to' }).click()
  await expect(page.getByRole('complementary', { name: 'Contact' })).toBeVisible()

  // The message goes to the contact.
  // The alerts stand on the open log, clear of it; the message is clicked at its start.
  await destroyers.click({ position: { x: 4, y: 4 } })
  await expect(contact.getByRole('heading', { level: 2 })).toHaveText(/^Contact \d+$/)
  await expect(contact.getByRole('listitem').filter({ hasText: 'Ushio' }).first()).toBeVisible()
  await expect(contact.getByText('2 destroyers')).toBeVisible()

  // So does the intelligence panel, and the log can be narrowed and hidden.
  await page.getByRole('button', { name: /^Intelligence/ }).click()
  await expect(intelligence.getByText(/Ushio, Sazanami|Sazanami, Ushio/)).toBeVisible()
  await intelligence.getByRole('button', { name: /^Contact \d+/ }).first().click()
  await expect(contact).toBeVisible()
  await log.getByRole('group', { name: 'Show' }).getByRole('button', { name: /^Ships/ }).click()
  await expect(log.getByRole('list').getByText(/^Enemy force/)).toBeHidden()
  await log.getByRole('button', { name: 'All messages' }).click()
  await expect(log.getByRole('list')).toBeHidden()

  // A task force's panel says what it can see by.
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Sydney/ }).click()
  await page.getByRole('complementary', { name: 'Base' }).getByRole('button', { name: 'Select all' }).click()
  await page.getByRole('complementary', { name: 'Base' }).getByRole('button', { name: /^Form task force/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Conditions' }).click()
  await expect(panel.getByText('Visibility')).toBeVisible()
  await expect(panel.getByText(/^(Day|Night|Twilight)/)).toBeVisible()
})

test('the forces list sorts task forces by kind, and lists the bases with aircraft', async ({ page }) => {
  await startWar(page, '1941-12-08', 'allies', MESSAGE_KINDS)
  const forces = page.getByRole('navigation', { name: 'Forces' })

  // The groups that have something in them, in their order.
  const order = ['Carrier forces', 'Surface forces', 'Convoys and escorts', 'Submarines', 'Air groups', 'Ships in port', 'Bases', 'Outside the theatre']
  const shown = await forces.locator('details > summary').evaluateAll(summaries => summaries.map(summary => summary.firstChild?.textContent?.trim() ?? ''))
  expect(shown).toEqual(order.filter(group => shown.includes(group)))
  expect(shown).toContain('Carrier forces')
  await expect(forces.getByRole('group', { name: 'Carrier forces' }).getByRole('button', { name: /^Task Force 8/ })).toBeVisible()
  // A base's aircraft are counted by role, and choosing it opens it on its air operations.
  const air = forces.getByRole('group', { name: 'Air groups' })
  const pearl = air.getByRole('button', { name: /^Pearl Harbor/ })
  await expect(pearl).toContainText(/(Fighters|Bombers|Dive bombers|Torpedo bombers|Flying boats|Floatplanes) \d+/)
  // A search finds a base's aircraft by their kind.
  const search = forces.getByLabel('Search forces')
  await search.fill('flying boats')
  await expect(air.getByRole('button').first()).toBeVisible()
  await expect(forces.getByText('Nothing matches.')).toHaveCount(0)
  await search.press('Escape')
  await pearl.click()
  const basePanel = page.getByRole('complementary', { name: 'Base' })
  await expect(basePanel.getByRole('heading', { level: 2 })).toHaveText('Pearl Harbor')
  await expect(basePanel.getByRole('tab', { name: 'Air operations' })).toHaveAttribute('aria-selected', 'true')
  // Chosen under "Ships in port", it opens on its ships.
  await forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ }).click()
  await expect(basePanel.getByRole('tab', { name: 'Ships' })).toHaveAttribute('aria-selected', 'true')
})

test('the forces list folds to a rail for something chosen on the chart, unless it is kept open', async ({ page }) => {
  await startWar(page, '1942-06-08', 'japan', MESSAGE_KINDS)
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const panel = page.getByRole('complementary', { name: 'Base' })

  // Kept open, as the tests have it: a base chosen on the chart leaves the list as it is.
  await clickChart(page, { lat: 34.22, lon: 132.53 })
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Kure')
  await expect(forces.getByRole('searchbox', { name: 'Search forces' })).toBeVisible()

  // Let go, it folds for what is chosen on the chart, and comes back when that is closed.
  await forces.getByRole('button', { name: 'Keep the list open' }).click()
  await expect(forces.getByRole('button', { name: 'Show forces' })).toBeVisible()
  await expect(forces.getByRole('searchbox', { name: 'Search forces' })).toBeHidden()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(forces.getByRole('searchbox', { name: 'Search forces' })).toBeVisible()

  // Opened from the rail it stays open, and choosing from the list itself doesn't fold it.
  await clickChart(page, { lat: 34.22, lon: 132.53 })
  await forces.getByRole('button', { name: 'Show forces' }).click()
  await forces.getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Kure/ }).click()
  await expect(forces.getByRole('searchbox', { name: 'Search forces' })).toBeVisible()
  await forces.getByRole('button', { name: 'Hide forces' }).click()
  await expect(forces.getByRole('button', { name: 'Show forces' })).toBeVisible()
})

test('"Hide forces" folds the list to the rail until "Show forces", pinned or not', async ({ page }) => {
  await startWar(page, '1942-06-08', 'japan', MESSAGE_KINDS)
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const panel = page.getByRole('complementary', { name: 'Base' })
  const search = forces.getByRole('searchbox', { name: 'Search forces' })
  const chart = await page.locator('canvas').first().boundingBox()

  for (const pinned of [true, false]) {
    // Kept open, as the tests have it, and then let go.
    await expect(forces.getByRole('button', { name: 'Keep the list open' })).toHaveAttribute('aria-pressed', String(pinned))
    // With nothing selected it folds, and the chart neither moves nor changes size.
    await forces.getByRole('button', { name: 'Hide forces' }).click()
    await expect(forces.getByRole('button', { name: 'Show forces' })).toBeVisible()
    await expect(search).toBeHidden()
    expect(await page.locator('canvas').first().boundingBox()).toEqual(chart)
    // Something chosen and closed again leaves it folded.
    await clickChart(page, { lat: 34.22, lon: 132.53 })
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Kure')
    await panel.getByRole('button', { name: 'Close' }).click()
    await expect(panel).toBeHidden()
    await expect(search).toBeHidden()
    // "Show forces" brings it back, still pinned as it was.
    await forces.getByRole('button', { name: 'Show forces' }).click()
    await expect(search).toBeVisible()
    expect(await page.locator('canvas').first().boundingBox()).toEqual(chart)
    if (pinned) await forces.getByRole('button', { name: 'Keep the list open' }).click()
  }
})

test('a task force that arrives off a port is offered the way in from its alert', async ({ page }) => {
  // Only arrivals stop the clock, those of other forces too: the rest would stop it under the voyage.
  await startWar(page, '1941-12-08', 'allies', MESSAGE_KINDS.filter(kind => kind !== 'taskForceArrived'))
  const basePanel = page.getByRole('complementary', { name: 'Base' })
  const panel = page.getByRole('complementary', { name: 'Task force' })
  // The list brings the chart in on Pearl Harbor, which is then in the middle of what the list and the panel leave clear.
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Pearl Harbor/ }).click()
  const box = (await page.locator('canvas').boundingBox())!
  await expect(basePanel.getByRole('heading', { level: 2 })).toHaveText('Pearl Harbor')
  const list = (await page.getByRole('navigation', { name: 'Forces' }).boundingBox())!
  const right = (await page.locator('.panel.framed').boundingBox())!.x
  const centre = { x: (list.x + list.width + right) / 2, y: box.y + (56 + box.height) / 2 }
  await basePanel.locator('.ship-name', { hasText: 'Tautog' }).getByRole('checkbox').check()
  await basePanel.getByLabel('Name').fill('Out and back')
  await basePanel.getByRole('button', { name: 'Form task force' }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('USS Tautog')
  await expect(panel).toContainText('Out and back')

  // Out to open sea south-west of Oahu, where there is no port to offer.
  const speed = page.getByRole('group', { name: 'Time compression' })
  await page.mouse.click(centre.x - 50, centre.y + 40, { button: 'right' })
  await speed.getByRole('button', { name: '4 hr a second', exact: true }).click()
  const arrived = page.getByRole('alert').filter({ hasText: 'Out and back has reached the end of its route' })
  const resume = page.getByRole('alert').filter({ hasNotText: 'Out and back' }).getByRole('button', { name: 'Dismiss and resume' })
  /** She arrives; any other card that stops the clock on the way is dismissed, and the clock set going, from the card. */
  const arrives = (): Promise<void> => expect(async () => {
    if ((await arrived.count()) === 0) await resume.first().click({ timeout: 500 })
    await expect(arrived).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 60_000 })
  await arrives()
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(arrived.getByRole('button', { name: /^Enter port/ })).toHaveCount(0)

  // Back to Pearl Harbor: the alert that she has arrived takes her in.
  await page.mouse.click(centre.x, centre.y, { button: 'right' })
  await arrived.getByRole('button', { name: 'Dismiss and resume' }).click()
  await expect(arrived).toHaveCount(0)
  await arrives()
  await arrived.getByRole('button', { name: 'Enter port at Pearl Harbor' }).click()
  await expect(arrived).toHaveCount(0)
  await expect(basePanel.getByRole('heading', { level: 2 })).toHaveText('Pearl Harbor')
  await expect(basePanel.locator('.ship-name', { hasText: 'Tautog' })).toBeVisible()
  // The clock stays stopped: her next orders are given there.
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
})
