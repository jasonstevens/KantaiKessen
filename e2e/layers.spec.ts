import { type Page, expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { initialCamera, project } from '../src/ui/chart/projection.ts'

/** Starts a war as the Allies, nothing the war reports stopping the clock. */
async function startWar(page: Page): Promise<void> {
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
  }, MESSAGE_KINDS)
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Allies' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  // The clock held, so the chart changes only with what a test switches.
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await stop.click()
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
}

/**
 * Switches off the cloud cleared round the pointer, which otherwise follows the pointer over the Layers panel and
 * the buttons: for a test that compares pictures of the chart with the pointer in different places.
 */
async function withoutClearing(page: Page): Promise<void> {
  await page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Layers' }).click()
  const clearing = page.getByRole('dialog', { name: 'Show on the chart' }).getByRole('switch', { name: 'Clear cloud round the pointer' })
  await clearing.click()
  await expect(clearing).toHaveAttribute('aria-checked', 'false')
  await page.keyboard.press('Escape')
}

/** What the chart's canvas shows, to tell whether something was drawn. */
const picture = (page: Page): Promise<string> => page.locator('canvas').first().evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL())

test('the Layers panel switches what the chart shows, without moving anything', async ({ page }) => {
  await startWar(page)
  const layers = page.getByRole('group', { name: 'Layers' })
  const open = layers.getByRole('button', { name: 'Layers' })
  const smallCraft = layers.getByRole('button', { name: 'Small craft' })
  const before = await Promise.all([page.getByRole('button', { name: 'Globe' }).boundingBox(), smallCraft.boundingBox(), open.boundingBox()])

  await open.click()
  await expect(open).toHaveAttribute('aria-expanded', 'true')
  const panel = page.getByRole('dialog', { name: 'Show on the chart' })
  const switches = panel.getByRole('switch')
  // Every switch starts on but the wind's.
  for (const each of await switches.all()) await expect(each).toHaveAttribute('aria-checked', (await each.getAttribute('aria-label')) === 'Wind' ? 'false' : 'true')
  expect(await Promise.all([page.getByRole('button', { name: 'Globe' }).boundingBox(), smallCraft.boundingBox(), open.boundingBox()])).toEqual(before)
  // The chart is compared below with the pointer in different places on the panel.
  await panel.getByRole('switch', { name: 'Clear cloud round the pointer' }).click()

  // The Small craft button and switch are the one setting.
  await panel.getByRole('switch', { name: 'Small craft' }).click()
  await expect(smallCraft).toHaveAttribute('aria-pressed', 'false')
  await expect(panel.getByRole('switch', { name: 'Small craft' })).toHaveAttribute('aria-checked', 'false')

  // Grid off changes the chart; on again, it is as it was.
  const shown = await picture(page)
  await panel.getByRole('switch', { name: 'Grid' }).click()
  await expect(panel.getByRole('switch', { name: 'Grid' })).toHaveAttribute('aria-checked', 'false')
  await expect.poll(() => picture(page)).not.toBe(shown)
  await panel.getByRole('switch', { name: 'Grid' }).click()
  await expect.poll(() => picture(page)).toBe(shown)

  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await open.click()
  await expect(panel).toBeVisible()
  await page.locator('canvas').first().dispatchEvent('pointerdown')
  await expect(panel).toBeHidden()
  await smallCraft.click()
  await expect(smallCraft).toHaveAttribute('aria-pressed', 'true')
})

test('the Weather button shows and hides the weather, and moves nothing', async ({ page }) => {
  await startWar(page)
  await withoutClearing(page)
  const layers = page.getByRole('group', { name: 'Layers' })
  const weather = layers.getByRole('button', { name: 'Weather' })
  const buttons = () => layers.getByRole('button').evaluateAll(all => all.map(each => each.getBoundingClientRect().toJSON() as unknown))
  // Shown to start, and not among the panel's switches.
  await expect(weather).toHaveAttribute('aria-pressed', 'true')
  await layers.getByRole('button', { name: 'Layers' }).click()
  await expect(page.getByRole('dialog', { name: 'Show on the chart' }).getByRole('switch', { name: 'Weather', exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')

  const placed = await buttons()
  const shown = await picture(page)
  await weather.click()
  await expect(weather).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => picture(page)).not.toBe(shown)
  expect(await buttons()).toEqual(placed)
  await weather.click()
  await expect(weather).toHaveAttribute('aria-pressed', 'true')
  await expect.poll(() => picture(page)).toBe(shown)
})

test('the wind, the weather\'s labels and the tropics and equator each have a switch, the wind off to start', async ({ page }) => {
  // A new war's weather is drawn from the clock, and some have no weather to label in sight: this test always plays one that has.
  await page.clock.setFixedTime(2)
  await startWar(page)
  await withoutClearing(page)
  const layers = page.getByRole('group', { name: 'Layers' })
  const weather = layers.getByRole('button', { name: 'Weather' })
  const open = layers.getByRole('button', { name: 'Layers' })
  await open.click()
  const panel = page.getByRole('dialog', { name: 'Show on the chart' })
  await expect(panel.getByRole('switch')).toHaveText(['Bases', 'Your forces and routes', 'Small craft', 'Land routes', 'Contacts', 'Flights and raids', 'Search sectors', 'Fuel range', 'Range rings', 'Weather labels', 'Wind', 'Clear cloud round the pointer', 'Grid', 'Tropics and Equator'])
  const wind = panel.getByRole('switch', { name: 'Wind' })
  const labels = panel.getByRole('switch', { name: 'Weather labels' })
  const parallels = panel.getByRole('switch', { name: 'Tropics and Equator' })
  await expect(wind).toHaveAttribute('aria-checked', 'false')
  await expect(labels).toHaveAttribute('aria-checked', 'true')
  await expect(parallels).toHaveAttribute('aria-checked', 'true')
  const placed = await panel.getByRole('switch').evaluateAll(all => all.map(each => each.getBoundingClientRect().toJSON() as unknown))

  // No wind arrows to start; switched on, they are drawn, and off again the chart is as it was.
  const start = await picture(page)
  await wind.click()
  await expect(wind).toHaveAttribute('aria-checked', 'true')
  await expect.poll(() => picture(page)).not.toBe(start)
  await wind.click()
  await expect.poll(() => picture(page)).toBe(start)

  // The weather's labels go with their switch.
  await labels.click()
  await expect(labels).toHaveAttribute('aria-checked', 'false')
  await expect.poll(() => picture(page)).not.toBe(start)
  await labels.click()
  await expect.poll(() => picture(page)).toBe(start)

  // The tropics and the equator go with theirs.
  await parallels.click()
  await expect(parallels).toHaveAttribute('aria-checked', 'false')
  await expect.poll(() => picture(page)).not.toBe(start)
  await parallels.click()
  await expect.poll(() => picture(page)).toBe(start)
  expect(await panel.getByRole('switch').evaluateAll(all => all.map(each => each.getBoundingClientRect().toJSON() as unknown))).toEqual(placed)

  // With the weather off, the wind's switch draws nothing.
  await page.keyboard.press('Escape')
  await weather.click()
  await expect(weather).toHaveAttribute('aria-pressed', 'false')
  await expect.poll(() => picture(page)).not.toBe(start)
  const clear = await picture(page)
  await open.click()
  await wind.click()
  await expect(wind).toHaveAttribute('aria-checked', 'true')
  // Given time to have drawn them, had it.
  await page.waitForTimeout(500)
  expect(await picture(page)).toBe(clear)
})

test('the ruler measures a great circle and its passage', async ({ page }) => {
  await startWar(page)
  const ruler = page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Ruler' })
  await ruler.click()
  await expect(ruler).toHaveAttribute('aria-pressed', 'true')
  const box = (await page.locator('canvas').first().boundingBox())!
  const size = { width: box.width, height: box.height }
  const view = { camera: initialCamera(size), size, blend: 0 }
  const from = project(view, { lat: 1.3, lon: 103.8 })!
  const to = project(view, { lat: 35.45, lon: 139.8 })!
  await page.mouse.move(box.x + from.x, box.y + from.y)
  await page.mouse.down()
  await page.mouse.move(box.x + to.x, box.y + to.y, { steps: 6 })
  await page.mouse.up()
  const reading = page.getByRole('status', { name: 'Ruler' })
  // Singapore to Tokyo Bay: about 2,900 nautical miles, a little east of north-east.
  await expect(reading).toHaveText(/^2,[89]\d\d nmi · 0[3-5]\d° · \d+ d \d+ hr at 15 knots$/)
  await page.keyboard.press('Escape')
  await expect(ruler).toHaveAttribute('aria-pressed', 'false')
  await expect(reading).toBeHidden()
})

test('a selected carrier force shows its strike radius', async ({ page }) => {
  await startWar(page)
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Carrier forces' }).getByRole('button').first().click()
  await expect(page.getByRole('complementary', { name: 'Task force' })).toBeVisible()
  const layers = page.getByRole('group', { name: 'Layers' })
  await layers.getByRole('button', { name: 'Layers' }).click()
  const panel = page.getByRole('dialog', { name: 'Show on the chart' })
  // Only the rings left to change the chart.
  const rings = panel.getByRole('switch', { name: 'Range rings' })
  await rings.click()
  await expect(rings).toHaveAttribute('aria-checked', 'false')
  const without = await picture(page)
  await rings.click()
  await expect.poll(() => picture(page)).not.toBe(without)
})

test('the cloud is cleared round the pointer while its switch is on, which it is to start, over the chart\'s buttons too', async ({ page }) => {
  await startWar(page)
  const box = (await page.locator('canvas').first().boundingBox())!
  const layers = page.getByRole('group', { name: 'Layers' })
  const open = layers.getByRole('button', { name: 'Layers' })
  const clearing = page.getByRole('dialog', { name: 'Show on the chart' }).getByRole('switch', { name: 'Clear cloud round the pointer' })
  const size = page.getByRole('slider', { name: 'Size of the clearing' })
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 }

  // Its button beside the weather's is the same setting as its switch, and is dimmed in its place with the weather off.
  const button = layers.getByRole('button', { name: 'Clear cloud round the pointer' })
  const weather = layers.getByRole('button', { name: 'Weather' })
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  const placed = await button.boundingBox()
  await weather.click()
  await expect(button).toBeDisabled()
  expect(await button.boundingBox()).toEqual(placed)
  await weather.click()
  await expect(button).toBeEnabled()

  // Switched off, nothing is cleared, and the pointer moves over the chart without drawing it again.
  await open.click()
  await expect(clearing).toHaveAttribute('aria-checked', 'true')
  await expect(size).toBeEnabled()
  await page.keyboard.press('Escape')
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'false')
  await open.click()
  await expect(clearing).toHaveAttribute('aria-checked', 'false')
  await expect(size).toBeDisabled()
  await page.keyboard.press('Escape')
  await page.mouse.move(middle.x, middle.y)
  const whole = await picture(page)
  await page.mouse.move(middle.x + 40, middle.y + 30)
  expect(await picture(page)).toBe(whole)

  // On, the cloud round the pointer is faded.
  await open.click()
  await clearing.click()
  await expect(clearing).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Escape')
  await page.mouse.move(middle.x, middle.y)
  await expect.poll(() => picture(page)).not.toBe(whole)
  const there = await picture(page)

  // Over a button on the chart it goes on clearing where the pointer is, as if it were on the chart.
  const ruler = (await layers.getByRole('button', { name: 'Ruler' }).boundingBox())!
  await page.mouse.move(ruler.x + ruler.width / 2, ruler.y + ruler.height / 2)
  await expect.poll(() => picture(page)).not.toBe(there)
  expect(await picture(page)).not.toBe(whole)

  // A larger clearing clears more round the same place.
  await page.mouse.move(middle.x, middle.y)
  await expect.poll(() => picture(page)).toBe(there)
  await open.click()
  await size.fill('4')
  await page.keyboard.press('Escape')
  await page.mouse.move(middle.x, middle.y)
  await expect.poll(() => picture(page)).not.toBe(there)
})
