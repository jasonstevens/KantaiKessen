import { type Page, expect, test } from '@playwright/test'
import type { SimState } from '../src/sim/state.ts'
import { AIR_BENCHES, airBenchState } from '../src/sim/air/airBench.ts'
import { advanceSeconds } from '../src/sim/step.ts'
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

test('a loaded war opens as it was left, and a new one with nothing of the last', async ({ page }) => {
  await loadWar(page, war(), 'allies', 'Panels')
  const zoom = page.locator('.chart-zoom')
  const speed = page.getByRole('group', { name: 'Time compression' })
  const opening = await zoom.textContent()
  await page.getByRole('button', { name: 'Globe' }).click()
  await force(page, /^Task Force 16/).click()
  await page.getByRole('button', { name: 'Weather' }).hover()
  const left = await zoom.textContent()
  expect(left).not.toBe(opening)
  // The speed first, then "Stop" before anything happens in the war.
  await speed.getByRole('button', { name: '10 min a second', exact: true }).click()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: 'Save game' }).click()
  const save = page.getByRole('dialog', { name: 'Save game' })
  await save.getByLabel('Name').fill('As I left it')
  await save.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(save).toHaveCount(0)

  await page.getByRole('button', { name: 'New war' }).click()
  await page.getByRole('dialog', { name: 'New war' }).getByRole('button', { name: /^Start/ }).click()
  await expect(page.locator('.clock')).toContainText('00:00', { timeout: 60_000 })
  await expect(speed.locator('[aria-current=true]')).toContainText('1 min')
  await expect(zoom).not.toHaveText(left!)
  await expect(page.locator('.alert')).toHaveCount(0)

  await page.getByRole('button', { name: 'Mercator' }).click()
  await page.getByRole('button', { name: 'Load game' }).click()
  await page.getByRole('dialog', { name: 'Load game' }).getByRole('row').filter({ hasText: 'As I left it' }).first().getByRole('button', { name: 'Load' }).click()
  await expect(zoom).toHaveText(left!)
  await expect(page.getByRole('button', { name: 'Globe' })).toHaveAttribute('aria-pressed', 'true')
  await expect(speed.locator('[aria-current=true]')).toContainText('10 min')
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('the loading form says whether the troops fit, and a refused order leaves it as it was', async ({ page }) => {
  const state = war()
  const sydney = state.bases.find(base => base.id === 'sydney')!
  // The enemy is ashore in strength, so the staff can take no troops off: the refusal the form cannot foresee.
  sydney.ashore = { side: 'japan', troops: sydney.garrison.map(troops => ({ ...troops, unitId: `${troops.unitId}-enemy`, men: troops.men * 3 })), since: state.time, suppliesTons: 500 }
  await loadWar(page, state, 'allies', 'Panels')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Sydney/ }).first().click()
  const base = page.getByRole('complementary', { name: 'Base' })
  await base.getByRole('tab', { name: 'Ships' }).click()
  const loading = base.getByRole('group', { name: 'Merchant ships and cargo' })
  const room = loading.getByRole('status')
  const form = base.getByRole('button', { name: /^Form task force/ })
  await expect(room).toHaveText('No room for men in the ships chosen.')
  const below = await loading.locator('p.hint').boundingBox()
  await loading.getByLabel(/^Attack transport/).fill('1')
  await loading.getByRole('checkbox').first().check()
  await expect(room).toContainText('too many')
  await expect(form).toBeDisabled()
  await room.scrollIntoViewIfNeeded()
  if (shots) await page.screenshot({ path: `${shots}/5-loading.png` })
  const steamers = loading.getByLabel(/^KPM steamer/)
  await steamers.fill((await steamers.getAttribute('max'))!)
  await expect(room).toContainText('They fit.')
  await base.getByLabel('Name', { exact: true }).fill('Southern Force')
  expect((await loading.locator('p.hint').boundingBox())!.height).toBe(below!.height)
  await form.click()
  await expect(page.getByText(/Troops can't be taken off/).first()).toBeVisible()
  await expect(loading.getByLabel(/^Attack transport/)).toHaveValue('1')
  await expect(loading.getByRole('checkbox').first()).toBeChecked()
  await expect(base.getByLabel('Name', { exact: true })).toHaveValue('Southern Force')
  await expect(form).toBeEnabled()
  // Without the troops it is taken, and the force's own panel opens.
  await loading.getByRole('checkbox').first().uncheck()
  await form.click()
  await expect(page.getByRole('complementary', { name: 'Task force' }).getByRole('heading', { level: 2 })).toContainText('Southern Force')
})

test('"Save game" offers the name last used, and Escape closes it and nothing under it', async ({ page }) => {
  await loadWar(page, war(), 'allies', 'Off Midway')
  const saveButton = page.getByRole('button', { name: 'Save game' })
  const dialog = page.getByRole('dialog', { name: 'Save game' })
  const name = dialog.getByLabel('Name')
  await page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Ruler' }).click()
  await saveButton.click()
  await expect(name).toHaveValue('Off Midway')
  // Typing replaces it.
  await page.keyboard.type('Second try')
  await expect(name).toHaveValue('Second try')
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toHaveCount(0)
  await saveButton.click()
  await expect(name).toHaveValue('Second try')
  if (shots) await page.screenshot({ path: `${shots}/12-save.png` })
  await dialog.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(dialog).toContainText('exists. Replace it?')
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Ruler' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Load game' }).click()
  await expect(page.getByRole('dialog', { name: 'Load game' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Load game' })).toHaveCount(0)
})

test('a raid in groups is one card and one stop, and "Dismiss all" clears a refusal with it', async ({ page }) => {
  // Midway, five minutes before Task Force 16's radar finds the three groups of one raid.
  const state = airBenchState(world, 1, AIR_BENCHES['midway']!)
  state.human = 'allies'
  const found = (from: SimState): number => from.messages.filter(message => message.side === 'allies' && message.kind === 'airRaidDetected' && message.taskForceName === 'Task Force 16').length
  let before = structuredClone(state)
  for (let minutes = 0; minutes < 700 && found(state) === 0; minutes += 5) {
    before = structuredClone(state)
    advanceSeconds(state, world, 300)
  }
  expect(found(state)).toBe(3)
  await loadWar(page, before, 'allies', 'Midway')
  const cards = page.getByRole('region', { name: 'Alerts' }).getByRole('alert')
  const raid = cards.filter({ hasText: 'Air raid detected' })
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  const speed = page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '1 min a second', exact: true })
  await force(page, /^Task Force 16/).click()
  await speed.click()
  await expect(raid).toContainText(/about \d+ aircraft in 3 groups, \d+ nmi off, bearing \d{3}°, found by radar from Task Force 16\. Overhead about \d\d:\d\d\./)
  await expect(raid).toHaveCount(1)
  await expect(stop).toHaveAttribute('aria-pressed', 'true')

  // An order the form would not let through, so the simulation refuses it.
  await page.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Air' }).click()
  const search = page.getByRole('form', { name: 'Order search' })
  const range = search.getByLabel(/^Range/)
  await range.evaluate(input => input.removeAttribute('max'))
  await range.fill('900')
  await search.getByRole('button', { name: 'Order search' }).click()
  await expect(cards.filter({ hasText: 'Order refused' })).toBeVisible()
  await expect(cards.last()).toContainText('Air raid detected')
  if (shots) await page.screenshot({ path: `${shots}/7-raid-and-refusal.png` })
  await page.getByRole('button', { name: 'Dismiss all' }).click()
  await expect(cards).toHaveCount(0)
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  await speed.click()
  await page.waitForTimeout(3000)
  await expect(speed).toHaveAttribute('aria-pressed', 'true')
  await expect(raid).toHaveCount(0)
})
