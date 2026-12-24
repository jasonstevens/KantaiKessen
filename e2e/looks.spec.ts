import { type Page, expect, test } from '@playwright/test'
import { dayOfEstimates } from '../src/sim/ai/estimate.ts'
import { holdPlan } from '../src/sim/ai/plans.ts'
import { weigh } from '../src/sim/ai/risk.ts'
import { SECONDS_PER_DAY } from '../src/sim/core/clock.ts'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { lookerFor, orderLook } from '../src/sim/intel/looks.ts'
import { classOf } from '../src/sim/logistics/fuel.ts'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { destination } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

const world = loadWorld()
const at = (baseId: string) => ({ ...world.data.bases[baseId]!.position })

/** An Allied war of June 1942 with a landing on Tulagi held back for battleships supposed to be at Rabaul, where there are none. */
function heldForRabaul(): SimState {
  const state = createWar(world, '1942-06-08', 3)
  state.human = 'allies'
  state.estimates.allies.habits.push({ baseId: 'rabaul', contactId: -1, time: state.time, ships: 40 })
  dayOfEstimates(state, world, false)
  state.estimates.allies.fields = { rabaul: { aircraft: 5, asOf: state.time } }
  holdPlan(state, world, 'allies', 'landing', 'tulagi', 'the landing on Tulagi', weigh(state, world, { side: 'allies', at: at('tulagi'), from: at('noumea'), arrive: state.time + 4 * SECONDS_PER_DAY, leave: state.time + 6 * SECONDS_PER_DAY, ships: { heavyCruiser: 3, destroyer: 6, transport: 4 }, speedKnots: 14, risk: 'medium' }))
  return state
}

/** Every kind of event only logged, but for those named. */
const quiet = (page: Page, but: Record<string, string> = {}): Promise<unknown> => page.addInitScript(({ kinds, loud }) => {
  if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: { ...Object.fromEntries(kinds.map(kind => [kind, 'log'])), ...loud }, staff: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
}, { kinds: MESSAGE_KINDS, loud: but })

const shoot = async (page: Page, name: string): Promise<void> => {
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` })
}

test('a plan held back for ships nobody has seen is found out by a look, and the harbour read by eye and by film', async ({ page }) => {
  test.setTimeout(180_000)
  await quiet(page)
  await loadWar(page, heldForRabaul(), 'allies', 'Held for Rabaul')
  const globe = page.getByRole('button', { name: 'Globe' })
  await globe.click()
  await expect(globe).toHaveAttribute('aria-pressed', 'true')
  const staff = page.getByRole('group', { name: 'Left to the staff' })
  await expect(staff.getByLabel('Looks into harbours')).not.toBeChecked()

  await staff.getByRole('button', { name: /^The staff's plans/ }).click()
  const plan = page.getByRole('complementary', { name: "The staff's plans" }).getByRole('listitem').filter({ hasText: 'the landing on Tulagi' })
  await expect(plan).toContainText('If they are not there the staff would go.')
  await shoot(page, 'plans')
  await plan.getByRole('button', { name: 'Find out' }).click()

  const panel = page.getByRole('complementary', { name: 'Base' })
  await expect(panel.getByRole('heading', { name: /^Rabaul/ })).toBeVisible()
  const look = panel.getByRole('region', { name: 'From the air' })
  await expect(look).toContainText('Never looked at.')
  await expect(look).toContainText('The staff has')
  const order = look.getByRole('button', { name: 'Order a look' })
  const before = await order.boundingBox()
  await shoot(page, 'base-before')
  await order.click()
  await expect(look).toContainText('An aircraft has been sent to look.')
  expect(await order.boundingBox()).toEqual(before)

  const speed = page.getByRole('group', { name: 'Time compression' })
  await speed.getByRole('button', { name: /^1 hr/ }).click()
  await expect(look).toContainText('Seen from the air', { timeout: 90_000 })
  await shoot(page, 'base-eye')
  await expect(look).toContainText('Photographed', { timeout: 90_000 })
  await expect(look).toContainText('aircraft on its fields')
  await shoot(page, 'base-film')
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 1100, height: 680 })
    await shoot(page, 'base-film-1100')
    await page.getByRole('button', { name: 'Flat chart' }).or(page.getByRole('button', { name: 'Mercator' })).first().click()
    await page.waitForTimeout(1500)
    await shoot(page, 'base-film-flat-1100')
  }
})

test('where the enemy is thought to be: those seen first, then the guesses together, a line a port, with a Look that stays put when none can go', async ({ page }) => {
  await quiet(page)
  const state = heldForRabaul()
  const { groups } = state.estimates.allies
  groups.push({ at: at('kavieng'), baseId: 'kavieng', types: { heavyCruiser: 2 }, asOf: state.time - SECONDS_PER_DAY, from: 'look' })
  groups.push({ at: destination(at('rabaul'), 135, 200), types: { battleship: 1, heavyCruiser: 1 }, asOf: state.time - 3 * 3600, from: 'contact' })
  await loadWar(page, state, 'allies', 'Held for Rabaul')
  const globe = page.getByRole('button', { name: 'Globe' })
  await globe.click()
  await expect(globe).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Intelligence', exact: true }).click()
  const panel = page.getByRole('complementary', { name: 'Intelligence' })
  await expect(panel.getByRole('heading', { name: 'Where they are' })).toBeVisible()
  const seen = panel.getByRole('list', { name: 'Seen', exact: true }).getByRole('listitem')
  await expect(seen).toHaveCount(2)
  await expect(seen.nth(0)).toContainText(/At sea near .*Seen 3 h ago/)
  await expect(seen.nth(1)).toContainText(/Kavieng.*Counted from the air/)
  await expect(panel.getByText('The staff guesses these are in port somewhere, most likely at:')).toHaveCount(1)
  const guesses = panel.getByRole('list', { name: 'Not seen' }).getByRole('listitem')
  await expect(guesses.filter({ hasText: 'Truk' })).toHaveCount(1)
  const heights = await guesses.evaluateAll(lines => lines.map(line => line.getBoundingClientRect().height))
  expect(new Set(heights.map(Math.round)).size).toBe(1)
  expect(heights[0]).toBeLessThan(40)

  const rabaul = panel.getByRole('button', { name: 'Look at Rabaul' })
  const truk = panel.getByRole('button', { name: 'Look at Truk' })
  await expect(rabaul).toBeEnabled()
  await expect(truk).toBeDisabled()
  await expect(truk).toHaveAttribute('data-tip-why', /^Out of reach: .+ can go [\d,]+ nautical miles and it is [\d,]+\.$/)
  await panel.getByRole('heading', { name: 'Where they are' }).evaluate(heading => heading.scrollIntoView())
  await shoot(page, 'where')
  const [able, not] = [await rabaul.boundingBox(), await truk.boundingBox()]
  expect({ x: not!.x, width: not!.width, height: not!.height }).toEqual({ x: able!.x, width: able!.width, height: able!.height })
  if (process.env.SHOTS) {
    await page.setViewportSize({ width: 1100, height: 680 })
    await panel.getByRole('heading', { name: 'Where they are' }).evaluate(heading => heading.scrollIntoView())
    await shoot(page, 'where-1100')
    await page.getByRole('button', { name: 'Flat chart' }).or(page.getByRole('button', { name: 'Mercator' })).first().click()
    await page.waitForTimeout(1500)
    await shoot(page, 'where-flat-1100')
  }
  await rabaul.click()
  await expect(page.getByRole('region', { name: 'From the air' })).toBeVisible()
})

test('a harbour of the side\'s own that the enemy has looked at is proposed to be left, and the clock stops for the answer', async ({ page }) => {
  test.setTimeout(120_000)
  const state = createWar(world, '1942-06-08', 3)
  state.human = 'japan'
  // His fleet is in Rabaul, a great many of the enemy's carriers have been seen 600 miles off, and one of his aircraft is on its way in to look.
  for (const type of ['battleship', 'heavyCruiser', 'destroyer'] as const) {
    for (const ship of state.ships.filter(each => each.side === 'japan' && !each.sunk && !each.laidUp && classOf(world.data, each.id)?.type === type).slice(0, 4)) {
      ship.base = 'rabaul'
      delete ship.elsewhere
    }
  }
  state.contacts.push({ id: state.nextId++, side: 'japan', taskForceId: -1, level: 'classified', by: 'aircraft', firstSeen: state.time, lastSeen: state.time, held: false, position: destination(at('rabaul'), 135, 600), estimate: { count: 40, types: { fleetCarrier: 40 } } })
  const by = lookerFor(state, world, 'allies', 'rabaul')!
  const flight = orderLook(state, world, 'allies', { squadronId: by.squadronId, aircraft: 1, baseId: 'rabaul' })
  if (typeof flight === 'string') throw new Error(flight)
  flight.position = destination(at('rabaul'), 200, 40)
  flight.phase = 'outbound'
  await quiet(page, { leavingAdvised: 'pause' })
  await loadWar(page, state, 'japan', 'Looked at')
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: /^10 min/ }).click()

  const alert = page.getByRole('alert').filter({ hasText: 'The enemy has looked at Rabaul' })
  await expect(alert).toBeVisible({ timeout: 60_000 })
  await expect(page.getByRole('button', { name: 'Stop', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(alert.getByRole('button', { name: 'Hold', exact: true })).toBeVisible()
  await shoot(page, 'leaving-alert')

  await page.getByRole('group', { name: 'Left to the staff' }).getByRole('button', { name: /^The staff's plans/ }).click()
  const plan = page.getByRole('complementary', { name: "The staff's plans" }).getByRole('listitem').filter({ hasText: 'The enemy has looked at Rabaul' })
  await expect(plan).toContainText('Intended')
  await expect(plan.getByRole('button', { name: 'Find out' })).toBeDisabled()
  const go = plan.getByRole('button', { name: 'Go' })
  await expect(go).toHaveAttribute('aria-pressed', 'false')
  const before = await go.boundingBox()
  await alert.getByRole('button', { name: 'Go', exact: true }).click()
  await expect(alert).toBeHidden()
  await expect(go).toHaveAttribute('aria-pressed', 'true')
  expect(await go.boundingBox()).toEqual(before)
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: /^1 hr/ }).click()
  await expect(plan).toContainText('Ordered', { timeout: 60_000 })
})
