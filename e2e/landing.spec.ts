import { type Page, expect, test } from '@playwright/test'
import { SECONDS_PER_DAY } from '../src/sim/core/clock.ts'
import { unnamedId } from '../src/sim/data/ships.ts'
import { newTaskForce } from '../src/sim/logistics/convoy.ts'
import { capacityOf } from '../src/sim/logistics/supply.ts'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

const world = loadWorld()
const unitOf = (navy: string): string => Object.keys(world.data.groundUnits).find(id => world.data.groundUnits[id]!.navy === navy)!
const TRANSPORT = Object.keys(world.data.classes).find(id => world.data.classes[id]!.type === 'transport' && world.data.classes[id]!.navy === 'unitedStates')!
const AT = world.data.bases.guadalcanal!.position

/** June 1942 with nobody at sea but a lift of two transports, so far short of Guadalcanal, and so many Americans ashore there already. */
function war({ aboard, ashore, short, force = true }: { aboard: number; ashore: number; short: number; force?: boolean }): SimState {
  const state = createWar(world, '1942-06-08', 1)
  Object.assign(state, { taskForces: [], flights: [], human: 'allies' })
  const base = state.bases.find(each => each.id === 'guadalcanal')!
  Object.assign(base, { side: 'japan', garrison: [{ unitId: unitOf('japan'), men: 2500 }], defence: {} })
  if (ashore > 0) base.ashore = { side: 'allies', troops: [{ unitId: unitOf('unitedStates'), men: ashore }], suppliesTons: 100, since: state.time - 3 * SECONDS_PER_DAY }
  state.estimates.allies.garrisons.guadalcanal = { men: 2000, quality: 0.8, asOf: state.time - SECONDS_PER_DAY, from: 'patrols' }
  if (!force) return state
  const ships = [1, 2].map(() => ({ id: unnamedId(TRANSPORT, state.nextId++), side: 'allies' as const, fuelTons: 1000 }))
  state.ships.push(...ships)
  const lift = newTaskForce(state, world, 'allies', 'Lift', { lat: AT.lat + 0.05 + short / 60, lon: AT.lon }, 0, ships)
  lift.route = []
  if (aboard > 0) lift.cargo = { troops: [{ unitId: unitOf('unitedStates'), men: aboard }], suppliesTons: 0, oilTons: 0, capacity: capacityOf(state, world.data, lift) }
  return state
}

const forces = (page: Page) => page.getByRole('navigation', { name: 'Forces' })
const block = (page: Page) => page.getByRole('region', { name: 'Landing' })
const speed = (page: Page, name: string) => page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name, exact: true })
/** Where the block and its buttons stand, to see that nothing moves. */
const boxes = (page: Page) => block(page).evaluate(section => [section, ...section.querySelectorAll('.landing-buttons button, .landing-keys button')].map(each => {
  const box = each.getBoundingClientRect()
  return [box.x, box.y, box.width, box.height].map(Math.round)
}))

test('a force\'s card lands its men, orders those ashore and takes them off, and nothing on it moves', async ({ page }) => {
  await loadWar(page, war({ aboard: 1200, ashore: 900, short: 0 }), 'allies', 'Off Guadalcanal')
  await forces(page).getByRole('button', { name: /^Lift/ }).first().click()
  await expect(block(page)).toContainText('1,200 men aboard')
  await expect(block(page)).toContainText('The enemy at Guadalcanal: about 2,000 men (from patrols by road, 24 h ago).')
  await expect(block(page)).toContainText(/900 men ashore, with stores for \d+ days\. Neither side is attacking\./)
  const before = await boxes(page)

  // An order ashore is followed at the day's reckoning, and the line says so.
  const attack = block(page).getByRole('button', { name: 'Attack' })
  await expect(block(page).getByRole('button', { name: 'Leave to the staff' })).toHaveAttribute('aria-pressed', 'true')
  await attack.click()
  await expect(attack).toHaveAttribute('aria-pressed', 'true')
  await expect(block(page)).toContainText('They attack from 00:00 GMT, as ordered.')
  expect(await boxes(page)).toEqual(before)

  // Taking off is pressed to begin, and again to leave off.
  const takeOff = block(page).getByRole('button', { name: 'Take the men off' })
  await takeOff.click()
  await expect(takeOff).toHaveAttribute('aria-pressed', 'true')
  await expect(block(page)).toContainText('Taking the men off, 600 an hour')
  await expect(page.locator('.awaiting-label')).toBeHidden()
  expect(await boxes(page)).toEqual(before)
  await takeOff.click()
  await expect(takeOff).toHaveAttribute('aria-pressed', 'false')

  await block(page).getByRole('button', { name: 'Land troops at Guadalcanal' }).click()
  await expect(block(page)).toContainText('The men are going ashore.')
  await expect(page.locator('.bound-line')).toHaveText('Landing at Guadalcanal.')
  await expect(block(page).getByRole('button', { name: 'Land troops at Guadalcanal' })).toBeDisabled()
  expect(await boxes(page)).toEqual(before)

  // The base under the force opens from its name, with the same block, and leads back.
  await block(page).getByRole('button', { name: 'Guadalcanal', exact: true }).click()
  await expect(page.getByRole('complementary', { name: 'Base' })).toBeVisible()
  await expect(block(page)).toContainText('900 men ashore')
  await block(page).getByRole('button', { name: 'Lift' }).click()
  await expect(page.getByRole('complementary', { name: 'Task force' })).toBeVisible()
})

test('men ashore with no force off the beach are ordered from the base\'s panel', async ({ page }) => {
  await loadWar(page, war({ aboard: 0, ashore: 900, short: 0, force: false }), 'allies', 'Alone ashore')
  await forces(page).getByLabel('Search forces').fill('guadalcanal')
  await forces(page).getByRole('button', { name: /^Guadalcanal/ }).first().click()
  await expect(block(page)).toContainText('No force of yours lies off here.')
  await expect(block(page).getByRole('button', { name: 'Land troops at Guadalcanal' })).toBeDisabled()
  await expect(block(page).getByRole('button', { name: 'Take the men off' })).toBeDisabled()
  const hold = block(page).getByRole('button', { name: 'Hold' })
  await hold.click()
  await expect(hold).toHaveAttribute('aria-pressed', 'true')
})

test('a force is sent from the enemy base\'s panel, and its arrival offers the landing', async ({ page }) => {
  await loadWar(page, war({ aboard: 1200, ashore: 0, short: 14 }), 'allies', 'To Guadalcanal')
  await forces(page).getByLabel('Search forces').fill('guadalcanal')
  await forces(page).getByRole('button', { name: /^Guadalcanal/ }).first().click()
  const base = page.getByRole('complementary', { name: 'Base' })
  await expect(block(page)).toBeHidden()
  await base.getByText('To land here').click()
  await expect(base.getByRole('row').filter({ hasText: 'Nouméa' })).toContainText('16,000')
  await expect(base.locator('.land-here-force')).toContainText('1,200 men, 17 nmi away')
  await base.getByRole('button', { name: 'Send here' }).click()
  await expect(base.getByRole('button', { name: 'Send here' })).toBeDisabled()
  await speed(page, '10 min a second').click()
  const card = page.getByRole('alert').filter({ hasText: 'Lift has reached the end of its route' })
  await card.getByRole('button', { name: 'Land troops at Guadalcanal' }).click({ timeout: 60_000 })
  await forces(page).getByLabel('Search forces').fill('')
  await forces(page).getByRole('button', { name: /^Lift/ }).first().click()
  await expect(block(page)).toContainText('going ashore.')
})
