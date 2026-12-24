import { type Page, expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { burnTonsPerHour, classOf } from '../src/sim/logistics/fuel.ts'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the tests leave pictures of what they show there. */
const shots = process.env.SHOTS

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })

const world = loadWorld()

/** The December war as Japan, the opening's forces the player's own. */
function december(): SimState {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  return state
}

/** Loads a war and opens the Kido Butai's card. Nothing the war reports stops the clock but the kinds named. */
async function striking(page: Page, state: SimState, name: string, stopping: readonly string[] = ['shipRunningDry']) {
  await page.addInitScript(({ kinds, stops }) => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, stops.includes(kind) ? 'pause' : 'log'])) }))
  }, { kinds: MESSAGE_KINDS, stops: stopping })
  await loadWar(page, state, 'japan', name)
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Carrier forces' }).getByRole('button', { name: /^Carrier Striking Force/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await expect(panel).toContainText('Carrier Striking Force')
  return panel
}

/** The chart's picture, to tell whether something was drawn. */
const picture = (page: Page): Promise<string> => page.locator('canvas').first().evaluate(canvas => (canvas as HTMLCanvasElement).toDataURL())

test('the striking force opens at sea with its supply groups, and shows how far its fuel takes it on the chart', async ({ page }) => {
  const panel = await striking(page, december(), 'December fuel range')
  const forces = page.getByRole('navigation', { name: 'Forces' })
  await expect(forces.getByRole('button', { name: /^1st Supply Group/ })).toBeVisible()
  await expect(forces.getByRole('button', { name: /^2nd Supply Group/ })).toBeVisible()
  await expect(panel).toBeVisible()
  // Out far enough to see the ring, some 2,800 nautical miles round.
  const chart = (await page.locator('canvas').first().boundingBox())!
  await page.mouse.move(chart.x + chart.width * 0.4, chart.y + chart.height * 0.5)
  for (let turn = 0; turn < 6; turn++) await page.mouse.wheel(0, 400)
  if (shots) await page.screenshot({ path: `${shots}/december-striking-force.png` })
  const layers = page.getByRole('group', { name: 'Layers' })
  await layers.getByRole('button', { name: 'Layers' }).click()
  const fuel = page.getByRole('dialog', { name: 'Show on the chart' }).getByRole('switch', { name: 'Fuel range' })
  await expect(fuel).toHaveAttribute('aria-checked', 'true')
  const shown = await picture(page)
  await fuel.click()
  await expect(fuel).toHaveAttribute('aria-checked', 'false')
  await expect.poll(() => picture(page)).not.toBe(shown)
})

test('ordering the striking force home at 26 knots is taken, with a warning at once that says what speed would do and where to fuel', async ({ page }) => {
  const panel = await striking(page, december(), 'December straight home')
  await panel.getByRole('button', { name: 'Orders' }).click()
  const orders = page.getByRole('region', { name: 'Orders' })
  const speed = orders.getByLabel('Speed (knots)')
  await speed.fill('26')
  await speed.press('Enter')
  const alerts = page.getByRole('region', { name: 'Alerts' })
  await expect(alerts.getByText('Order given: short of fuel')).toBeVisible()
  await expect(alerts).toContainText(/Not enough fuel to get there at 26 knots: .* would run dry after about [\d,]+ of its [\d,]+ nautical miles\. It would make it at \d+ knots\. Nearest place to fuel: 1st Supply Group/)
  await expect(speed).toHaveValue('26')
  const fuel = orders.getByRole('region', { name: 'Fuel' })
  await expect(fuel.getByRole('status')).toContainText('Not enough fuel to get there at 26 knots')
  if (shots) await page.screenshot({ path: `${shots}/route-warning.png` })
  const slow = fuel.getByRole('button', { name: /^Slow to \d+ knots$/ })
  const knots = /\d+/.exec(await slow.innerText())![0]
  await slow.click()
  await expect(speed).toHaveValue(knots)
  await expect(fuel.getByRole('status')).toHaveCount(0)
})

test('a force short of fuel is reported once, with the staff\'s proposal to meet its supply group taken from the alert', async ({ page }) => {
  const state = december()
  state.time += 3540
  state.taskForces.find(each => each.name.startsWith('Carrier Striking Force'))!.speedKnots = 26
  const panel = await striking(page, state, 'December short of fuel', ['shortOfFuel'])
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button').nth(2).click()
  const alerts = page.getByRole('region', { name: 'Alerts' })
  await expect(alerts.getByText('Task force short of fuel')).toBeVisible({ timeout: 30_000 })
  await expect(alerts).toContainText('Not enough fuel to get there at 26 knots')
  if (shots) await page.screenshot({ path: `${shots}/short-of-fuel-alert.png` })
  await alerts.getByRole('button', { name: 'Meet 1st Supply Group (Kido Butai)' }).click()
  await expect(panel).toContainText(/To meet 1st Supply Group \(Kido Butai\) for oil at /)
})

test('a rendezvous for oil is ordered from the orders and called off from the card', async ({ page }) => {
  const panel = await striking(page, december(), 'December rendezvous')
  await panel.getByRole('button', { name: 'Orders' }).click()
  const fuel = page.getByRole('region', { name: 'Orders' }).getByRole('region', { name: 'Fuel' })
  await expect(fuel.getByLabel('Meet for oil')).toContainText('1st Supply Group (Kido Butai)')
  // Each says how far off it is.
  const group = fuel.getByLabel('Meet for oil').locator('option', { hasText: /^1st Supply Group \(Kido Butai\) \([\d,]+ nmi\)$/ })
  await fuel.getByLabel('Meet for oil').selectOption((await group.getAttribute('value'))!)
  await fuel.getByRole('button', { name: 'Meet', exact: true }).click()
  await expect(panel).toContainText(/To meet 1st Supply Group \(Kido Butai\) for oil at /)
  if (shots) await page.screenshot({ path: `${shots}/rendezvous.png` })
  await panel.getByRole('button', { name: 'Cancel rendezvous' }).click()
  await expect(panel.getByRole('button', { name: 'Cancel rendezvous' })).toHaveCount(0)
  await expect(fuel.getByLabel('Meet for oil')).toBeVisible()
})

test('a destroyer about to run dry asks what to do with her, and a tow slows the force', async ({ page }) => {
  const state = december()
  // A minute short of the hour, Urakaze with a few hours' oil at the force's speed.
  state.time += 3540
  const urakaze = state.ships.find(ship => ship.id === 'urakaze')!
  urakaze.fuelTons = burnTonsPerHour(classOf(world.data, 'urakaze')!, 13) * 4
  const panel = await striking(page, state, 'December dry ship')
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button').nth(2).click()
  const alerts = page.getByRole('region', { name: 'Alerts' })
  await expect(alerts.getByText('Ship running dry')).toBeVisible({ timeout: 30_000 })
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const question = panel.getByRole('group', { name: 'Ship running dry' })
  await expect(question).toContainText(/Urakaze will run dry in about \d+ hours/)
  await expect(question.getByRole('button', { name: /^Leave her/ })).toBeVisible()
  await expect(alerts.getByRole('button', { name: /^Tow her with / })).toBeVisible()
  if (shots) await page.screenshot({ path: `${shots}/dry-ship-decision.png` })
  await question.getByRole('button', { name: /^Tow her with / }).click()
  await expect(panel).toContainText(/Urakaze in tow by /)
  await expect(panel.getByRole('group', { name: 'Ship running dry' })).toHaveCount(0)
})

test('fuelling at sea is shown on the card while it goes on', async ({ page }) => {
  const state = december()
  // The striking force alongside its 1st Supply Group a minute short of the hour, slowed to fuel, Urakaze low.
  state.time += 3540
  const force = state.taskForces.find(each => each.name.startsWith('Carrier Striking Force'))!
  const group = state.taskForces.find(each => each.name.startsWith('1st Supply Group'))!
  force.position = { ...group.position }
  force.speedKnots = 12
  state.ships.find(ship => ship.id === 'urakaze')!.fuelTons = 150
  const panel = await striking(page, state, 'December fuelling')
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button').nth(3).click()
  await expect(panel).toContainText(/Fuelling at sea: \d+ tons this hour from |No fuelling at sea in this weather/, { timeout: 30_000 })
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  if (shots) await page.screenshot({ path: `${shots}/fuelling.png` })
})
