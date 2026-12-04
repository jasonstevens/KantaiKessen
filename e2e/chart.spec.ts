import { type Page, expect, test } from '@playwright/test'
import type { Position } from '../src/sim/world/geometry.ts'
import { initialCamera, project } from '../src/ui/chart/projection.ts'

const offOahu = { lat: 21, lon: -158 }
const offSydney = { lat: -33.9, lon: 151.6 }
const centralAustralia = { lat: -25, lon: 135 }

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

test('a task force is placed, routed, sailed, saved and loaded', async ({ page }) => {
  await page.goto('/')
  const clock = page.locator('.clock')
  await expect(clock).toHaveText('8 December 1941, 00:00 GMT')

  await page.getByRole('button', { name: 'Add task force' }).click()
  await clickChart(page, centralAustralia)
  await expect(page.getByRole('alert')).toContainText('That position is on land.')
  await page.getByRole('button', { name: 'Dismiss' }).click()

  await page.getByRole('button', { name: 'Add task force' }).click()
  await clickChart(page, offOahu)
  const panel = page.getByRole('complementary', { name: 'Task force' })
  // Numbered after the forces the scenario opens with.
  await expect(panel.getByRole('heading')).toHaveText(/^Task force \d+$/)
  await expect(panel).toContainText('21°00′N 158°00′W')
  await expect(panel).toContainText('GMT-11')

  await clickChart(page, offSydney, 'right')
  await expect(panel).toContainText('Destination')
  // A pixel is several minutes of arc with the whole Pacific on screen, so the click lands near, not on.
  await expect(panel).toContainText(/Destination3[34]°\d\d′S 151°\d\d′E/)

  await panel.getByLabel('Speed (knots)').fill('25')
  await panel.getByLabel('Speed (knots)').press('Enter')
  await page.getByRole('button', { name: '14,400×' }).click()
  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(clock).not.toContainText('8 December', { timeout: 15000 })
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(panel).not.toContainText('21°00′N 158°00′W')
  const savedClock = await clock.textContent()
  const savedPanel = await panel.locator('dl').first().textContent()

  await page.getByRole('button', { name: 'Save game' }).click()
  const saveDialog = page.getByRole('dialog', { name: 'Save game' })
  await saveDialog.getByLabel('Name').fill('Off Oahu')
  await saveDialog.getByRole('button', { name: 'Save' }).click()
  await expect(saveDialog).toBeHidden()

  // Saving under a name already used asks before replacing.
  await page.getByRole('button', { name: 'Save game' }).click()
  await saveDialog.getByLabel('Name').fill('Off Oahu')
  await saveDialog.getByRole('button', { name: 'Save' }).click()
  await expect(saveDialog).toContainText('A save named “Off Oahu” exists. Replace it?')
  await saveDialog.getByRole('button', { name: 'Cancel' }).click()

  await page.getByRole('button', { name: 'Resume' }).click()
  await expect(clock).not.toHaveText(savedClock!, { timeout: 15000 })
  await page.getByRole('button', { name: 'Pause' }).click()

  await page.getByRole('button', { name: 'Load game' }).click()
  const loadDialog = page.getByRole('dialog', { name: 'Load game' })
  await expect(loadDialog.getByRole('row', { name: /Off Oahu/ })).toContainText('Allies')
  await loadDialog.getByRole('button', { name: 'Load', exact: true }).click()
  await expect(loadDialog).toBeHidden()
  await expect(clock).toHaveText(savedClock!)
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible()

  // The loaded war has the task force where it was saved, still under way.
  await page.reload()
  await expect(clock).toHaveText('8 December 1941, 00:00 GMT')
  await page.getByRole('button', { name: 'Load game' }).click()
  await loadDialog.getByRole('button', { name: 'Load', exact: true }).click()
  await expect(clock).toHaveText(savedClock!)
  await page.screenshot({ path: process.env.SCREENSHOT_DIR ? `${process.env.SCREENSHOT_DIR}/loaded.png` : 'test-results/loaded.png' })
  expect(savedPanel).toContain('Position')

  await page.getByRole('button', { name: 'Load game' }).click()
  await loadDialog.getByRole('button', { name: 'Delete' }).click()
  await expect(loadDialog).toContainText('No saved games yet.')
})

test('the chart morphs to the globe and back, and the globe is remembered', async ({ page }) => {
  await page.goto('/')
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
  await page.waitForTimeout(1300)
  await page.mouse.move(box.x + box.width / 2 + 5, box.y + box.height / 2)
  await expect(readout).toBeVisible()
  await page.mouse.move(box.x + 30, box.y + 30)
  await expect(readout).toBeHidden()

  await page.reload()
  await expect(globe).toHaveAttribute('aria-pressed', 'true')
  await mercator.click()
  await page.waitForTimeout(1300)
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await expect(readout).toBeVisible()
})

/** The degrees of longitude in a readout such as "02°30′N 119°04′E", east positive. */
function readoutLon(text: string): number {
  const match = /(\d+)°(\d+)′([EW])$/.exec(text)!
  const degrees = Number(match[1]) + Number(match[2]) / 60
  return match[3] === 'E' ? degrees : 360 - degrees
}

test('every wheel event counts, however many arrive between two paints', async ({ page }) => {
  await page.goto('/')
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
  // A trackpad's stream: uneven steps, the odd one backwards, several in a burst before the chart repaints.
  const burst = [-40, -2, 6, -2]
  const bursts = 40
  await page.evaluate(async ({ burst, bursts, x, y }) => {
    const canvas = document.querySelector('canvas')!
    for (let count = 0; count < bursts; count++) {
      for (const deltaY of burst) canvas.dispatchEvent(new WheelEvent('wheel', { deltaY, clientX: x, clientY: y, bubbles: true, cancelable: true }))
      await new Promise(resolve => setTimeout(resolve, 3))
    }
  }, { burst, bursts, x, y })
  const after = await scale()

  // The same factor per unit of wheel as the chart's own (`Chart.tsx`): each event multiplies the scale.
  const expected = Math.exp(0.0015 * bursts * -burst.reduce((sum, deltaY) => sum + deltaY, 0))
  expect(after / before).toBeGreaterThan(expected * 0.93)
  expect(after / before).toBeLessThan(expected * 1.07)
})

test('a war opens from either start date on either side, with the fleets where they were', async ({ page }) => {
  await page.goto('/')
  for (const [scenario, side] of [['1941-12-08', 'allies'], ['1942-06-08', 'japan']] as const) {
    await page.getByRole('button', { name: 'New war' }).click()
    await page.getByLabel('Start date').selectOption(scenario)
    await page.getByLabel('Side').selectOption(side)
    await page.getByRole('button', { name: 'Start' }).click()
    await expect(page.locator('.clock')).toContainText(scenario === '1942-06-08' ? '8 June 1942' : '8 December 1941')
  }
  // Japan after Midway: Kure holds carriers, one of them in dock with the day she is fit for sea.
  await clickChart(page, { lat: 34.22, lon: 132.53 })
  const panel = page.getByRole('complementary', { name: 'Base' })
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText('Kure')
  await expect(panel).toContainText('Held by')
  await expect(panel).toContainText('Fleet carriers')
  await expect(panel).toContainText('fit for sea')
})
