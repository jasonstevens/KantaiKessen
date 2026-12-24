import { type Locator, type Page, expect, test } from '@playwright/test'
import { ensureDamage, modelOf } from '../src/sim/combat/damage.ts'
import { burnTonsPerHour, classOf } from '../src/sim/logistics/fuel.ts'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { destination } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import type { AlertAction } from '../src/worker/alerts.ts'
import { loadWar } from './support/loadWar.ts'

/** The clock and alerts (`doc/interface.md`). With SHOTS set to a folder, the tests leave pictures of what they show there. */
const shots = process.env.SHOTS
const world = loadWorld()
const HOUR = '1 hr a second'

/**
 * The December war as Japan, a minute before the Kido Butai's Akagi and Kaga are found to have been hit and Urakaze has
 * four hours' oil left, all on one tick; and six other forces come to the ends of their routes on it.
 */
function threeStopsAtOnce(): SimState {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  state.time += 3540
  for (const id of ['akagi', 'kaga']) {
    const ship = state.ships.find(each => each.id === id)!
    ensureDamage(ship, modelOf(world.data, id)!.model).bombHits = 1
  }
  state.ships.find(ship => ship.id === 'urakaze')!.fuelTons = burnTonsPerHour(classOf(world.data, 'urakaze')!, 13) * 4
  const others = state.taskForces.filter(each => each.side === 'japan' && !each.staff && !each.mission && each.submerged === undefined && !each.landing && !each.name.startsWith('Carrier Striking Force') && each.route.length > 0).slice(0, 6)
  expect(others).toHaveLength(6)
  for (const force of others) force.route = [destination(force.position, force.heading, 0.05)]
  return state
}

async function set(page: Page, own: Record<string, AlertAction>): Promise<void> {
  await page.addInitScript(changed => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ changed: { own: changed } }))
  }, own)
}

const speeds = (page: Page): Locator => page.getByRole('group', { name: 'Time compression' })
const speed = (page: Page, name: string): Locator => speeds(page).getByRole('button', { name, exact: true })
const stop = (page: Page): Locator => page.getByRole('button', { name: 'Stop', exact: true })
const alerts = (page: Page): Locator => page.getByRole('region', { name: 'Alerts' })
const cards = (page: Page): Locator => alerts(page).getByRole('alert')
const card = (page: Page, text: string | RegExp): Locator => cards(page).filter({ hasText: text })

/** The page as it is, on the globe and then the flat chart; under a dialog, only as it is. */
async function shot(page: Page, name: string): Promise<void> {
  if (!shots) return
  await page.mouse.move(700, 300)
  if (await page.getByRole('dialog').count() > 0) {
    await page.screenshot({ path: `${shots}/${name}.png` })
    return
  }
  const globe = page.getByRole('button', { name: 'Globe' })
  if (await globe.count() > 0) {
    await globe.first().click()
    await page.waitForTimeout(1500)
    await page.screenshot({ path: `${shots}/${name}-globe.png` })
    await page.getByRole('button', { name: 'Mercator' }).first().click()
    await page.waitForTimeout(1500)
  }
  await page.screenshot({ path: `${shots}/${name}-flat.png` })
}

test('cards that stop the clock are in view above all others, and any of them sets it going at the speed chosen', async ({ page }) => {
  await set(page, { shortOfFuel: 'log', taskForceArrived: 'show' })
  await loadWar(page, threeStopsAtOnce(), 'japan', 'Three stops')
  const log = page.getByRole('region', { name: 'Messages' })
  await expect(log).toContainText('The clock is stopped. Choose a speed in the top bar, or press Space, to start it.')
  await shot(page, '1-not-started')
  const keys = await speeds(page).getByRole('button').all()
  const places = (): Promise<unknown> => Promise.all([stop(page), ...keys, page.locator('.clock')].map(each => each.boundingBox()))
  const before = await places()
  await speed(page, HOUR).click()

  await expect(cards(page)).toHaveCount(4)
  await expect(stop(page)).toHaveAttribute('aria-pressed', 'true')
  // The clock has run, so the strip is the log's again; and nothing in the top bar moved.
  await expect(log).not.toContainText('The clock is stopped.')
  expect(await places()).toEqual(before)
  // The three that stopped it are lowest, each with the way to go on at the speed chosen, last in its row.
  const holding = cards(page).filter({ has: page.getByRole('button', { name: 'Dismiss and resume' }) })
  await expect(holding).toHaveCount(3)
  for (const each of await holding.all()) {
    await expect(each.getByRole('button', { name: 'Dismiss and resume' })).toHaveText('Resume at 1 hr a second')
    await expect(each.locator('.alert-buttons').last().getByRole('button').last()).toHaveText('Resume at 1 hr a second')
    await expect(each).toBeInViewport({ ratio: 1 })
  }
  await expect(cards(page).first()).toContainText('has reached the end of its route')
  await expect(alerts(page)).not.toContainText(/Clock (paused|slowed)/)
  await expect(alerts(page).getByRole('button', { name: '5 more' })).toBeVisible()
  await shot(page, '2-three-stops')

  // An answer on one card leaves the others' stop, and an answer on the last sets the clock going.
  await card(page, 'Urakaze').getByRole('button', { name: /^Tow her with / }).click()
  await expect(card(page, 'Urakaze')).toHaveCount(0)
  await expect(stop(page)).toHaveAttribute('aria-pressed', 'true')
  await card(page, /Akagi/).getByRole('button', { name: 'Dismiss and resume' }).click()
  await expect(card(page, /Akagi/)).toHaveCount(0)
  await expect(speed(page, HOUR)).toHaveAttribute('aria-pressed', 'true')
  await stop(page).click()
  // Kaga's stays, but no longer offers to go on: it isn't what has stopped the clock now.
  await expect(card(page, /Kaga/).first()).toBeVisible()
  await expect(card(page, 'Carrier or battleship hit').getByRole('button', { name: 'Dismiss and resume' })).toHaveCount(0)

  // "N more" opens Messages.
  const more = alerts(page).getByRole('button', { name: /^\d+ more$/ })
  if (await more.count() > 0) {
    await more.click()
    await expect(log.getByRole('list')).toBeVisible()
  }
})

test('a slowing keeps the speed chosen, with Space and with "Resume"', async ({ page }) => {
  await set(page, { capitalShipHit: 'slow', shipRunningDry: 'show', shortOfFuel: 'log', taskForceArrived: 'log' })
  await loadWar(page, threeStopsAtOnce(), 'japan', 'Slowed')
  await speed(page, HOUR).click()
  const resume = card(page, /Akagi/).getByRole('button', { name: 'Dismiss and resume' })
  await expect(resume).toHaveText('Resume at 1 hr a second')
  await expect(speed(page, '1 s a second')).toHaveAttribute('aria-pressed', 'true')
  await expect(speed(page, HOUR)).toHaveAttribute('aria-current', 'true')
  await page.keyboard.press('Space')
  await expect(stop(page)).toHaveAttribute('aria-pressed', 'true')
  await expect(resume).toHaveText('Resume at 1 hr a second')
  await page.keyboard.press('Space')
  await expect(speed(page, HOUR)).toHaveAttribute('aria-pressed', 'true')
  await expect(resume).toHaveCount(0)
})

test('news leaves after twenty seconds, but not under the pointer, and what stopped the clock stays', async ({ page }) => {
  await set(page, { capitalShipHit: 'pause', shipRunningDry: 'log', shortOfFuel: 'log', taskForceArrived: 'show' })
  await loadWar(page, threeStopsAtOnce(), 'japan', 'News leaves')
  await speed(page, HOUR).click()
  const news = card(page, 'has reached the end of its route')
  await expect(news).not.toHaveCount(0)
  await news.first().hover()
  await page.waitForTimeout(23_000)
  await expect(news).toHaveCount(2)
  await page.mouse.move(700, 300)
  await page.waitForTimeout(5000)
  await expect(news).toHaveCount(2)
  await expect(news).toHaveCount(0, { timeout: 25_000 })
  await expect(cards(page)).toHaveCount(2)
  await expect(page.getByRole('region', { name: 'Messages' })).toBeVisible()
  await page.getByRole('button', { name: 'All messages' }).click()
  await expect(page.getByRole('region', { name: 'Messages' }).getByText(/has reached the end of its route/).first()).toBeVisible()
})

test('alert settings set a whole group at once, and "Reset" asks first, with nothing moving', async ({ page }) => {
  await loadWar(page, threeStopsAtOnce(), 'japan', 'Alert settings')
  const open = page.getByRole('button', { name: 'Alert settings' })
  await open.click()
  const dialog = page.getByRole('dialog', { name: 'Alert settings' })
  const all = dialog.getByLabel('All of Damage: your forces')
  await expect(all.locator('option:checked')).toHaveText('Mixed')
  await shot(page, '3-settings')
  await all.selectOption('log')
  await expect(dialog.getByLabel('Carrier or battleship hit: your forces')).toHaveValue('log')
  await expect(dialog.getByLabel('Ship hit: your forces', { exact: true })).toHaveValue('log')
  await expect(dialog.getByLabel('Carrier or battleship hit: staff forces')).toHaveValue('pause')
  const reset = dialog.getByRole('button', { name: 'Reset', exact: true })
  const at = await reset.boundingBox()
  await reset.click()
  await expect(dialog.getByText('Put every kind back as it was installed?')).toBeVisible()
  expect(await reset.boundingBox()).toEqual(at)
  await shot(page, '4-reset-asks')
  await dialog.getByRole('button', { name: 'Keep mine' }).click()
  await expect(all).toHaveValue('log')
  await dialog.getByRole('button', { name: 'Close' }).click()
  await open.click()
  await expect(all).toHaveValue('log')
  await reset.click()
  await dialog.getByRole('button', { name: 'Put them back' }).click()
  await expect(dialog.getByLabel('Carrier or battleship hit: your forces')).toHaveValue('pause')
  await expect(dialog.getByText('Put every kind back as it was installed?')).toBeHidden()
})
