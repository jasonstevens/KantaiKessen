import { type Page, expect, test } from '@playwright/test'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { clearPart, middleOf } from '../src/ui/chart/clearPart.ts'
import { cameraPlacing, project } from '../src/ui/chart/projection.ts'
import { loadWar } from './support/loadWar.ts'

const HILO = { lat: 19.73, lon: -155.06 }
const WOTJE = { lat: 9.45, lon: 170.23 }
const AT_SEA = { x: 640, y: 640 }

/** Where a force lies, from its "Conditions". */
async function whereIs(page: Page): Promise<{ lat: number; lon: number }> {
  const conditions = page.getByRole('button', { name: 'Conditions' })
  await conditions.click()
  const text = await page.getByRole('region', { name: 'Conditions' }).locator('dd').first().innerText()
  await conditions.click()
  const [, latDegrees, latMinutes, north, lonDegrees, lonMinutes, east] = /(\d+)°(\d+)′([NS]) (\d+)°(\d+)′([EW])/.exec(text)!
  return { lat: (Number(latDegrees) + Number(latMinutes) / 60) * (north === 'N' ? 1 : -1), lon: (Number(lonDegrees) + Number(lonMinutes) / 60) * (east === 'E' ? 1 : -1) }
}

/** The chart on the page, and where on it a force chosen from the list is put: the middle of what the list and its card leave clear. */
async function chartOf(page: Page) {
  const canvas = (await page.locator('.chart-canvas').boundingBox())!
  const list = (await page.locator('.forces').boundingBox())!
  const card = (await page.locator('.panel.framed').boundingBox())!
  const size = { width: canvas.width, height: canvas.height }
  const at = middleOf(clearPart(size, { list: list.x + list.width - canvas.x, panel: { left: card.x - canvas.x, top: 0, right: size.width, bottom: size.height }, foot: [] }))
  return { size, at, x: canvas.x, y: canvas.y }
}

/** Where a place is on the page, with a force that lies at another where the chart put it. */
async function onChart(page: Page, projection: string, force: { lat: number; lon: number }, place: { lat: number; lon: number }): Promise<{ x: number; y: number }> {
  const { size, at, x, y } = await chartOf(page)
  const scale = Number((/Zoom ([\d.]+)/.exec(await page.locator('.chart-zoom').innerText()))![1])
  const globe = projection === 'globe'
  const camera = cameraPlacing({ ...force, scale }, size, globe, force, at.x, at.y)
  const point = project({ camera, size, blend: globe ? 1 : 0 }, place)!
  return { x: x + point.x, y: y + point.y }
}

/** Where the card's parts stand, to see that nothing moved. */
const boxes = (page: Page) => page.evaluate(() => ['.panel.framed', '.set-destination', '.route-note', '.card-functions'].map(selector => {
  const box = document.querySelector(selector)!.getBoundingClientRect()
  return [selector, ...[box.x, box.y, box.width, box.height].map(Math.round)]
}))

for (const projection of ['globe', 'mercator'] as const) {
  test(`a force is sent to sea, to a base and off an enemy's from "Set destination" (${projection})`, async ({ page }) => {
    await page.goto('/')
    await page.evaluate(chosen => localStorage.setItem('kantai-kessen.projection', chosen), projection)
    await page.reload()
    const setup = page.getByRole('form', { name: 'New war' })
    await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
    await setup.getByRole('radio', { name: 'Allies' }).check()
    await setup.getByRole('button', { name: 'Start' }).click()
    await expect(page.locator('.clock')).toBeVisible()
    const forces = page.getByRole('navigation', { name: 'Forces' })
    const panel = page.getByRole('complementary', { name: 'Task force' })
    const button = panel.getByRole('button', { name: 'Set destination' })
    const bound = panel.locator('.bound-line')
    const canvas = page.locator('.chart-canvas')
    await forces.getByRole('button', { name: /^Task Force 8/ }).first().click()
    const centre = await whereIs(page)
    const was = await bound.innerText()
    const before = await boxes(page)

    // Pressed, it is lit, the pointer is a cross, and the line says what to do; Esc and a second press give it up.
    for (const giveUp of [() => page.keyboard.press('Escape'), () => button.click()]) {
      await button.click()
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(canvas).toHaveClass(/aiming/)
      await expect(bound).toHaveText('Click the chart where it is to go, or a base on it. Esc cancels.')
      expect(await boxes(page)).toEqual(before)
      await giveUp()
      await expect(button).toHaveAttribute('aria-pressed', 'false')
      await expect(canvas).not.toHaveClass(/aiming/)
      await expect(bound).toHaveText(was)
    }

    // A drag moves the chart and sets nothing, and the choice still stands: the next click sets it.
    await button.click()
    await page.mouse.move(AT_SEA.x, AT_SEA.y)
    await page.mouse.down()
    await page.mouse.move(AT_SEA.x + 60, AT_SEA.y, { steps: 4 })
    await page.mouse.up()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await page.mouse.click(AT_SEA.x, AT_SEA.y)
    await expect(bound).toHaveText(/^To \d+°\d+′N \d+°\d+′W, [\d,]+ nmi, arrives /)
    await expect(button).toHaveAttribute('aria-pressed', 'false')
    expect(await boxes(page)).toEqual(before)

    // A click on a base names it. The chart is dragged back first: it isn't moved for a force that is in sight.
    await page.mouse.move(AT_SEA.x + 60, AT_SEA.y)
    await page.mouse.down()
    await page.mouse.move(AT_SEA.x, AT_SEA.y, { steps: 4 })
    await page.mouse.up()
    await button.click()
    const hilo = await onChart(page, projection, centre, HILO)
    await page.mouse.click(hilo.x, hilo.y)
    await expect(bound).toHaveText(/^To Hilo, \d+ nmi, arrives /)
    expect(await boxes(page)).toEqual(before)

    // Off an enemy's base it stops striking distance off, and goes right in when it is told to.
    const chart = await chartOf(page)
    await page.mouse.move(chart.x + chart.at.x, chart.y + chart.at.y)
    while (Number(/[\d.]+/.exec(await page.locator('.chart-zoom').innerText())![0]) > 12) {
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(150)
    }
    await button.click()
    const wotje = await onChart(page, projection, centre, WOTJE)
    await page.mouse.click(wotje.x, wotje.y)
    await expect(bound).toHaveText(/^To 170 nmi off Wotje, [\d,]+ nmi, arrives /)
    const way = panel.getByRole('group', { name: 'The way' })
    await expect(way).toContainText('Stops 170 nmi off Wotje: striking distance, clear of its guns.')
    await expect(way).toContainText(/Within reach of bombers from .* for the last /)
    expect(await boxes(page)).toEqual(before)
    await page.screenshot({ path: test.info().outputPath('stand-off.png') })
    await way.getByRole('button', { name: 'Go right in' }).click()
    await expect(bound).toHaveText(/^To Wotje, /)
    await expect(way).toContainText('Goes right in to Wotje.')
    expect(await boxes(page)).toEqual(before)
    await way.getByRole('button', { name: 'Stop 170 nmi off' }).click()
    await expect(bound).toHaveText(/^To 170 nmi off Wotje, /)

    // A right-click does the same without the button.
    await page.mouse.click(AT_SEA.x, AT_SEA.y, { button: 'right' })
    await expect(bound).toHaveText(/^To \d+°\d+′[NS] /)

    // A ship by herself has the same button, her instruction under it, and her orders name where she is bound.
    await forces.getByRole('button', { name: /^USS Indianapolis/ }).first().click()
    await expect(panel.locator('.awaiting-label')).toBeVisible()
    const lone = await boxes(page)
    await button.click()
    await expect(way).toHaveText('Click the chart where she is to go, or a base on it. Esc cancels.')
    expect(await boxes(page)).toEqual(lone)
    await page.mouse.click(AT_SEA.x + 40, AT_SEA.y)
    await expect(panel.locator('.orders-route')).toContainText(/Destination\d+°/)
    await expect(panel.locator('.awaiting-label')).toBeHidden()
    expect(await boxes(page)).toEqual(lone)
    // Choosing something else gives it up.
    await button.click()
    await forces.getByRole('button', { name: /^Task Force 8/ }).first().click()
    await expect(canvas).not.toHaveClass(/aiming/)
  })
}

test('a force that arrives stops the clock and awaits orders, and another war gives up a destination being chosen', async ({ page }) => {
  const world = loadWorld()
  const state: SimState = createWar(world, '1942-06-08', 1)
  state.human = 'allies'
  const force = state.taskForces.find(each => each.name === 'Task Force 16')!
  delete force.mission
  delete force.staff
  force.speedKnots = 15
  force.route = [{ lat: force.position.lat + 0.02, lon: force.position.lon }]
  await loadWar(page, state, 'allies', 'Arrival')
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const row = forces.getByRole('button', { name: /^Task Force 16/ }).first()
  const mark = forces.locator('li').filter({ hasText: 'Task Force 16' }).getByRole('img', { name: 'Awaiting orders' })
  const panel = page.getByRole('complementary', { name: 'Task force' })
  const canvas = page.locator('.chart-canvas')
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await row.click()
  await expect(panel.locator('.awaiting-label')).toBeHidden()
  await expect(mark).toHaveCount(0)
  const before = await boxes(page)

  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '1 min a second', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Task Force 16 has reached the end of its route' })).toBeVisible()
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.locator('.awaiting-label')).toBeVisible()
  await expect(mark).toHaveCount(1)
  expect(await boxes(page)).toEqual(before)

  // "Back" moves the chart and leaves the choice standing.
  const button = panel.getByRole('button', { name: 'Set destination' })
  await button.click()
  await page.getByRole('button', { name: 'Back to where the chart was' }).click()
  await expect(canvas).toHaveClass(/aiming/)

  // A new war, the fleet left to the staff, has nothing of the last; the war loaded again has its own answer.
  await page.getByRole('button', { name: 'New war' }).click()
  const setup = page.getByRole('dialog', { name: 'New war' })
  await setup.getByRole('radio', { name: /^The staff runs it/ }).check()
  await setup.getByRole('button', { name: /^Start/ }).click()
  const asked = forces.getByRole('radiogroup', { name: 'Who runs the fleet' })
  await expect(asked.getByRole('radio', { name: 'The staff' })).toBeChecked()
  await expect(canvas).not.toHaveClass(/aiming/)
  await page.getByRole('button', { name: 'Load game' }).click()
  await page.getByRole('dialog', { name: 'Load game' }).getByRole('row').filter({ hasText: 'Arrival' }).first().getByRole('button', { name: 'Load' }).click()
  await expect(asked.getByRole('radio', { name: 'You' })).toBeChecked()
  await expect(canvas).not.toHaveClass(/aiming/)
})
