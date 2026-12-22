import { expect, test } from '@playwright/test'
import { AIR_BENCHES, airBenchState } from '../src/sim/air/airBench.ts'
import type { SimState } from '../src/sim/state.ts'
import { advanceSeconds } from '../src/sim/step.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the panels there. */
const shots = process.env.SHOTS

/** The morning of Midway with the player as the American admiral, played until Midway's flying boats have found the enemy. */
function midwayFound(): SimState {
  const world = loadWorld()
  const state = airBenchState(world, 1, AIR_BENCHES.midway!)
  state.human = 'allies'
  const found = (): boolean => state.contacts.some(contact => contact.side === 'allies')
  for (let minutes = 0; minutes < 600 && !found(); minutes++) advanceSeconds(state, world, 60)
  expect(found()).toBe(true)
  return state
}

test('a search and a strike are flown from a carrier force, and her flight deck shows them going', async ({ page }) => {
  await loadWar(page, midwayFound(), 'allies', 'Midway, enemy found')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Task Force 16/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Air operations' }).click()
  const air = panel.getByRole('region', { name: 'Air operations' }).last()
  if (shots) await air.locator('table').first().screenshot({ path: `${shots}/air-squadrons.png` })
  await expect(air.getByRole('heading', { name: 'Enterprise' })).toBeVisible()
  await expect(air).toContainText('VB-6')
  await expect(air).toContainText('Nothing is flying or being readied.')

  // Turning into the wind for flight operations: on by default, the same size off, and the wind over the deck under it.
  const wind = air.getByRole('switch', { name: 'Turn into the wind for flight operations' })
  await expect(wind).toHaveAttribute('aria-checked', 'true')
  await expect(air.locator('.air-wind-line')).toContainText(/Wind over the deck \d+ knots/)
  const line = air.locator('.air-wind-line')
  const layout = async () => {
    const [box, under] = [await wind.boundingBox(), await line.boundingBox()]
    return { width: box?.width, height: box?.height, gap: (under?.y ?? 0) - (box?.y ?? 0) }
  }
  const before = await layout()
  await wind.click()
  await expect(wind).toHaveAttribute('aria-checked', 'false')
  expect(await layout()).toEqual(before)
  await wind.click()
  await expect(wind).toHaveAttribute('aria-checked', 'true')

  // A search to the north-west.
  const search = air.getByRole('form', { name: 'Order search' })
  await search.getByLabel('Aircraft').fill('4')
  await search.getByLabel('Range (nautical miles)').fill('200')
  await search.getByLabel('From bearing (degrees)').fill('270')
  await search.getByLabel('To bearing (degrees)').fill('360')
  await search.getByRole('button', { name: 'Order search' }).click()
  await expect(air.locator('.air-flights')).toContainText('search, 4 aircraft')

  // A strike on the force the flying boats found.
  await air.getByRole('tab', { name: 'Strike' }).click()
  const strike = air.getByRole('form', { name: 'Order strike' })
  await strike.getByRole('button', { name: 'Choose target' }).click()
  // The plot opens beside the order: the force at its middle, its strike's reach ringed, each target in reach or not.
  const plot = page.getByRole('dialog', { name: 'Choose target' })
  await expect(plot.getByRole('img', { name: /^Plot of targets round Task Force 16/ })).toBeVisible()
  await expect(plot).toContainText(/Strike radius \d+ nmi/)
  if (shots) await plot.screenshot({ path: `${shots}/target-plot.png` })
  await plot.getByRole('list', { name: 'Targets' }).getByRole('button', { name: /^Contact \d+/ }).first().click()
  await expect(plot).toBeHidden()
  await expect(strike.getByRole('group', { name: 'Target' })).toContainText(/Contact \d+/)
  await expect(strike.getByRole('group', { name: 'Target' }).getByRole('button', { name: 'Change' })).toBeVisible()
  await strike.getByRole('button', { name: 'Fill with all ready' }).click()
  if (shots) await strike.screenshot({ path: `${shots}/strike-form.png` })
  await strike.getByRole('button', { name: 'Order strike' }).click()
  await expect(air.locator('.air-flights')).toContainText(/strike on contact \d+, deckload 1, \d+ aircraft/)
  if (shots) await air.screenshot({ path: `${shots}/air-operations.png` })

  // The clock runs: the deck crews arm and spot them.
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '1 min a second', exact: true }).click()
  await page.waitForTimeout(20000)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  if (shots) await page.screenshot({ path: `${shots}/air-chart.png` })

  await panel.getByRole('button', { name: 'USS Enterprise' }).click()
  const ship = page.getByRole('complementary', { name: 'Ship' })
  const deck = ship.getByRole('region', { name: 'Flight deck' })
  await expect(deck.getByRole('img', { name: /flight deck and hangar/ })).toBeVisible()
  await expect(deck.getByRole('row', { name: /^In the hangar/ })).toBeVisible()
  if (shots) await ship.screenshot({ path: `${shots}/flight-deck.png` })
})

/** Coral Sea, 8 May 1942, with the player as the American admiral, played until a raid's first bombers are turning in on Task Force 17. */
function underAttack(): SimState {
  const world = loadWorld()
  for (let seed = 1; seed <= 10; seed++) {
    const state = airBenchState(world, seed, AIR_BENCHES.coralSea8!)
    state.human = 'allies'
    const raid = () => state.flights.find(flight => flight.side === 'japan' && flight.attack && flight.attack.ended === undefined && flight.attack.sections.length > 4 && state.airActions.some(action => action.taskForceId === flight.attack?.taskForceId))
    for (let minutes = 0; minutes < 900 && !raid(); minutes++) advanceSeconds(state, world, 60)
    if (raid()) return state
  }
  throw new Error('No raid came in ten seeds.')
}

test('a carrier under attack from the air can be conned, and the raid is seen by its heights', async ({ page }) => {
  await loadWar(page, underAttack(), 'allies', 'Coral Sea, under attack')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Task Force 17/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await expect(panel).toContainText('Under attack from the air since')
  // No battle orders for it: there is no enemy ship to fight.
  await expect(panel.getByRole('region', { name: 'Battle orders' })).toHaveCount(0)

  // The patrol's height and the part kept low sit under its numbers; the staff has them, so they are dimmed in their place.
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Air operations' }).click()
  const air = panel.getByRole('region', { name: 'Air operations' }).last()
  await expect(air.getByLabel('Patrol height (feet)')).toBeVisible()
  await expect(air.getByLabel('Of them, kept low')).toBeVisible()
  if (shots) await air.screenshot({ path: `${shots}/air-patrol.png` })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Flight deck' }).click()
  await expect(panel.getByRole('region', { name: 'Flight deck' }).first()).toContainText('Fire risk')
  if (shots) await page.screenshot({ path: `${shots}/flight-deck-sheet.png` })

  await panel.getByRole('button', { name: /USS (Lexington|Yorktown)/ }).first().click()
  const ship = page.getByRole('complementary', { name: 'Ship' })
  await ship.getByRole('tab', { name: 'Conn' }).click()
  await ship.getByRole('button', { name: 'Take the conn' }).click()
  const conn = ship.getByRole('region', { name: 'Conn' })
  await expect(conn.getByRole('heading')).toHaveText('You have the conn')
  await conn.getByLabel('Course (degrees)').fill('200')
  await conn.getByLabel('Course (degrees)').press('Enter')
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '10 s a second', exact: true }).click()
  await page.waitForTimeout(4000)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  // Her course is the player's, not the dodging of her force.
  await expect(conn.getByLabel('Course (degrees)')).toHaveValue('200')
  if (!shots) return
  await page.screenshot({ path: `${shots}/under-attack.png` })
  // The attack on the globe and then the flat chart, from far out to close in.
  const chart = page.locator('canvas.chart-canvas')
  for (const projection of ['Globe', 'Mercator']) {
    await page.getByRole('button', { name: projection }).click()
    await page.waitForTimeout(1500)
    await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Task Force 17/ }).click()
    await page.waitForTimeout(1500)
    for (const close of (await page.locator('.panel-close').all()).toReversed()) await close.click({ timeout: 2000 }).catch(() => undefined)
    await page.mouse.move(742, 452)
    for (let step = 0; step < 6; step++) {
      await chart.screenshot({ path: `${shots}/attack-${projection}-${step}.png` })
      for (let turn = 0; turn < 3; turn++) await page.mouse.wheel(0, -300)
      await page.waitForTimeout(900)
    }
    // Out again before the projection changes.
    for (let turn = 0; turn < 18; turn++) await page.mouse.wheel(0, 300)
    await page.waitForTimeout(1500)
  }
})
