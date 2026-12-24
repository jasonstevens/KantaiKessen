import { type Page, expect, test } from '@playwright/test'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the tests leave pictures of the panels there. */
const shots = process.env.SHOTS
const world = loadWorld()

function war(): SimState {
  const state = createWar(world, '1942-06-08', 1)
  state.human = 'allies'
  return state
}

const force = (page: Page, name: RegExp) => page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name }).first()

test('the chart is moved only for a place that cannot be seen, clear of the panels, and goes back', async ({ page }) => {
  await loadWar(page, war(), 'allies', 'Panels')
  const back = page.getByRole('button', { name: 'Back to where the chart was' })
  const zoom = page.locator('.chart-zoom')
  await expect(back).toBeDisabled()
  const opening = await zoom.textContent()

  // From the whole ocean the list brings the chart in on the force it opens.
  await force(page, /^Task Force 16/).click()
  await expect(zoom).toHaveText('Zoom 30')
  await expect(back).toBeEnabled()
  const place = await back.boundingBox()

  // Its neighbour is in sight already, so the chart stays, and there is still one place to go back to.
  await force(page, /^Task Force 17/).click()
  await expect(page.getByRole('complementary', { name: 'Task force' }).getByRole('heading', { level: 2 })).toHaveText('Task Force 17')
  await back.click()
  await expect(zoom).toHaveText(opening!)
  await expect(back).toBeDisabled()
  expect(await back.boundingBox()).toEqual(place)
})

test('the messages stand clear of the panels, one height whatever they are narrowed to', async ({ page }) => {
  await loadWar(page, war(), 'allies', 'Panels')
  await force(page, /^Task Force 16/).click()
  await page.getByRole('button', { name: 'All messages' }).click()
  const drawer = page.locator('.log-drawer')
  const all = (await drawer.boundingBox())!
  const panel = (await page.locator('.panel.framed').boundingBox())!
  expect(all.x + all.width).toBeLessThan(panel.x)
  const damage = page.getByRole('group', { name: 'Show', exact: true }).getByRole('button', { name: /^Damage/ })
  const place = await damage.boundingBox()
  await damage.click()
  expect(await damage.boundingBox()).toEqual(place)
  expect(await drawer.boundingBox()).toEqual(all)
  if (shots) await page.screenshot({ path: `${shots}/messages.png` })
})

test("a card's functions stay where they are whatever is said of its admiral", async ({ page }) => {
  await loadWar(page, war(), 'allies', 'Panels')
  const functions = page.getByRole('group', { name: 'Functions' })
  await force(page, /^Task Force 16/).click()
  const commanded = (await functions.boundingBox())!
  await force(page, /^Task Force 17/).click()
  await expect(page.getByRole('complementary', { name: 'Task force' }).getByRole('heading', { level: 2 })).toHaveText('Task Force 17')
  const other = (await functions.boundingBox())!
  expect(other.y - commanded.y).toBe(0)
  // Under the tiles, before anything said of it.
  const tiles = (await page.locator('.panel-tile').first().boundingBox())!
  const flag = (await page.locator('.flag-line').first().boundingBox())!
  expect(other.y).toBeGreaterThan(tiles.y)
  expect(other.y).toBeLessThan(flag.y)
})
