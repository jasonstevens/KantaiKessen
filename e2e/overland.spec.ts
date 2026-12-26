import { type Page, expect, test } from '@playwright/test'
import { SECONDS_PER_DAY } from '../src/sim/core/clock.ts'
import { daysLeftAt } from '../src/sim/logistics/supply.ts'
import type { BaseState, SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import type { Position } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { startMarch } from '../src/sim/land/march.ts'
import { placeOf, pocketOf, shipStopped } from '../src/sim/land/roads.ts'
import { clearPart, middleOf } from '../src/ui/chart/clearPart.ts'
import { cameraPlacing, project } from '../src/ui/chart/projection.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures there. */
const shots = process.env.SHOTS
const shoot = async (page: Page, name: string): Promise<void> => {
  if (!shots) return
  for (const [width, height] of [[1440, 900], [1100, 680]] as const) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(400)
    await page.screenshot({ path: `${shots}/${name}-${width}.png` })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.waitForTimeout(600)
}

const world = loadWorld()

/**
 * Malaya after four weeks: men on the road from Kuantan to Singapore, an enemy army before Port Swettenham, and Singapore invested, cut off and
 * without water. No ship has come to Rangoon or Hong Kong either: the one is short of supplies, and the other, with the enemy ashore, is not.
 */
function malaya(): { state: SimState; army: Position } {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  state.taskForces = []
  state.marches = []
  state.time += 28 * SECONDS_PER_DAY
  const at = (id: string): BaseState => state.bases.find(base => base.id === id)!
  at('port-swettenham').garrison = [{ unitId: '11th-indian-division', men: 9000 }]
  at('kuantan').garrison = [{ unitId: '8th-indian-brigade', men: 6000 }, { unitId: '12th-indian-brigade', men: 3000 }]
  at('penang').side = 'japan'
  at('penang').garrison = [{ unitId: 'ija-5th-division', men: 15_000 }]
  at('penang').suppliesTons = 5000
  for (const base of ['port-swettenham', 'kuantan', 'singapore']) at(base).suppliesTons = 20_000
  if (typeof startMarch(state, world, 'allies', 'kuantan', 'singapore', ['8th-indian-brigade'], 1000) === 'string') throw new Error('No march.')
  const [ours] = state.marches
  ours!.doneNmi = 60
  startMarch(state, world, 'japan', 'penang', 'port-swettenham', undefined, 500)
  const theirs = state.marches[1]!
  theirs.doneNmi = world.data.landRoutes[theirs.road]!.nmi - 8
  const singapore = at('singapore')
  singapore.ashore = { side: 'japan', troops: [{ unitId: 'ija-18th-division', men: 20_000 }], since: state.time - 7 * SECONDS_PER_DAY, suppliesTons: 5000 }
  singapore.waterCut = state.time - SECONDS_PER_DAY
  for (const base of state.bases) if (base.side === 'allies') delete base.lastShip
  for (const id of pocketOf(state, world, 'allies', 'singapore')) shipStopped(state, id, 'allies', 'turnedBack')
  at('moulmein').side = 'japan'
  at('moulmein').garrison = [{ unitId: 'ija-5th-division', men: 5000 }]
  at('rangoon').garrison = [{ unitId: '17th-indian-division', men: 5000 }]
  // Four and a half days of what men on short stores eat.
  at('rangoon').suppliesTons = 1
  at('rangoon').suppliesTons = 4.5 / daysLeftAt(state, world.data, at('rangoon'))
  at('hong-kong').suppliesTons = 10_000
  at('hong-kong').ashore = { side: 'japan', troops: [{ unitId: 'ija-18th-division', men: 300 }], since: state.time - SECONDS_PER_DAY, suppliesTons: 100 }
  // Men of ours who came to Penang by the road, and can go back by it.
  at('penang').ashore = { side: 'allies', troops: [{ unitId: '22nd-indian-brigade', men: 2000 }], since: state.time - SECONDS_PER_DAY, suppliesTons: 200, byRoad: 'port-swettenham' }
  state.roads[theirs.road] = { blown: { by: 'allies', from: 'penang', at: state.time - SECONDS_PER_DAY } }
  // What our patrols from Port Swettenham make of Penang.
  state.estimates.allies.garrisons['penang'] = { men: 14_000, quality: 1, asOf: state.time, from: 'patrols' }
  return { state, army: placeOf(world.data, ours!) }
}

/** Where a place is on the page, with the chart just sent to another: that one is in the middle of what the list and the panel leave clear. */
async function pagePoint(page: Page, centre: Position, position: Position, globe: boolean): Promise<{ x: number; y: number }> {
  const box = (await page.locator('canvas.chart-canvas').boundingBox())!
  const scale = Number((await page.locator('.chart-zoom').innerText()).replace(/[^\d.]/g, ''))
  const size = { width: box.width, height: box.height }
  const list = await page.locator('canvas.chart-canvas').evaluate(canvas => Number.parseFloat(getComputedStyle(canvas).getPropertyValue('--forces-over')) || 0)
  const panel = (await page.locator('.panel.framed').boundingBox())!.x - box.x
  const middle = middleOf(clearPart(size, { list, panel: { left: panel, top: 0, right: size.width, bottom: size.height }, foot: [] }))
  const camera = cameraPlacing({ ...centre, scale }, size, globe, centre, middle.x, middle.y)
  const point = project({ camera, size, blend: globe ? 1 : 0 }, position)!
  return { x: box.x + point.x, y: box.y + point.y }
}

test('men march by road from a base, and an army on the road is picked on the chart, halted and sent on', async ({ page }) => {
  const { state, army } = malaya()
  await loadWar(page, state, 'allies', 'Malaya')
  const base = page.getByRole('complementary', { name: 'Base' })
  const column = page.getByRole('complementary', { name: 'Army' })
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const garrisonOf = async (name: string): Promise<void> => {
    await forces.getByLabel('Search forces').fill(name)
    await forces.getByRole('button', { name: new RegExp(`^${name}`) }).first().click()
    await expect(base.getByRole('heading', { level: 2 })).toContainText(name)
    await base.getByRole('tab', { name: 'Garrison' }).click()
  }

  const clickArmy = async (globe = false): Promise<void> => {
    const at = await pagePoint(page, world.data.bases['singapore']!.position, army, globe)
    await page.mouse.click(at.x, at.y)
  }

  // Singapore's three lines: two with something to say, the third keeping its room.
  await garrisonOf('Singapore')
  const lines = base.getByRole('group', { name: 'How the garrison stands' }).locator('.siege-line')
  await expect(lines).toHaveCount(3)
  await expect(lines.nth(0)).toHaveText('Cut off: ships can\'t get through. None for 28 days.')
  await expect(lines.nth(1)).toHaveText(/^Water cut since \d+ January 1942\.$/)
  await expect(lines.nth(2)).toHaveText('')
  expect((await lines.nth(2).boundingBox())!.height).toBeGreaterThan(10)
  await lines.nth(0).scrollIntoViewIfNeeded()
  // On the globe and then the flat chart: cut off for want of supplies, and not cut off at all with supplies in hand, though no ship has come.
  for (const projection of ['Globe', 'Mercator']) {
    await page.getByRole('button', { name: projection }).click()
    await garrisonOf('Singapore')
    await lines.nth(0).scrollIntoViewIfNeeded()
    await shoot(page, `siege-${projection.toLowerCase()}`)
    await garrisonOf('Rangoon')
    await expect(lines.nth(0)).toHaveText('Cut off: 4 days of supplies, no ship for 28 days.')
    await lines.nth(0).scrollIntoViewIfNeeded()
    await shoot(page, `stores-${projection.toLowerCase()}`)
    await garrisonOf('Hong Kong')
    await expect(lines).toHaveText(['', '', ''])
    await lines.nth(0).scrollIntoViewIfNeeded()
    await shoot(page, `quiet-${projection.toLowerCase()}`)
  }

  // The army is picked on the globe first, then on the flat chart, with the chart sent to Singapore.
  for (const [projection, globe] of [['Globe', true], ['Mercator', false]] as const) {
    await page.getByRole('button', { name: projection }).click()
    await page.waitForTimeout(1500)
    // From out of sight of it, so the chart is sent there: a place in sight is left where it is.
    await garrisonOf('Pearl Harbor')
    await garrisonOf('Singapore')
    await page.waitForTimeout(600)
    await shoot(page, `roads-${projection.toLowerCase()}`)
    await clickArmy(globe)
    await expect(column.getByRole('heading', { level: 2 })).toHaveText('Kuantan to Singapore')
  }
  await expect(column).toContainText('5,000')
  const [halt, on, back] = ['Halt', 'Go on', 'Turn back'].map(name => column.getByRole('button', { name, exact: true }))
  const places = async () => Promise.all([halt, on, back].map(button => button!.boundingBox()))
  const before = await places()
  await expect(on!).toBeDisabled()
  await shoot(page, 'army')
  await halt!.click()
  await expect(column).toContainText('Halted on your order.')
  await expect(halt!).toBeDisabled()
  expect(await places()).toEqual(before)
  await on!.click()
  await expect(column).toContainText('Marching.')
  // Not at the water, so the three orders for a crossing are there and dimmed.
  for (const button of await column.getByRole('group', { name: 'Orders at the water' }).getByRole('button').all()) await expect(button).toBeDisabled()

  // An enemy base with men of ours before it has what is known of it from the air and the road back, both.
  const penang = await pagePoint(page, world.data.bases['singapore']!.position, world.data.bases['penang']!.position, false)
  await page.mouse.click(penang.x, penang.y)
  await expect(base.getByRole('heading', { level: 2 })).toContainText('Penang')
  await expect(base).toContainText(/The enemy at Penang: about 1[\d,]+ men \(from patrols by road, /)
  await expect(base.getByRole('heading', { name: 'From the air' })).toBeVisible()
  await expect(base.getByRole('button', { name: 'March back' }).and(base.locator(':enabled'))).toHaveCount(1)
  await shoot(page, 'enemy-base-top')
  await base.getByRole('heading', { name: 'By land' }).scrollIntoViewIfNeeded()
  await shoot(page, 'enemy-base')
  await clickArmy()

  // Kuantan's roads: one formation is marched to Port Swettenham, the other left.
  await column.getByRole('button', { name: 'Kuantan', exact: true }).click()
  await expect(base.getByRole('heading', { level: 2 })).toContainText('Kuantan')
  await base.getByRole('tab', { name: 'Garrison' }).click()
  const road = base.getByRole('listitem').filter({ has: page.locator('.by-land-name', { hasText: /^Port Swettenham$/ }) })
  await expect(road).toContainText('Allies')
  const marches = async () => Promise.all((await base.locator('.by-land-road').getByRole('button').all()).map(button => button.boundingBox()))
  const rows = await marches()
  await road.getByRole('button', { name: 'March', exact: true }).click()
  const form = base.getByRole('form', { name: 'March to Port Swettenham' })
  await expect(form).toBeVisible()
  expect(await marches()).toEqual(rows)
  const brigade = form.getByRole('checkbox', { name: /^12th Indian/ })
  await brigade.check()
  await expect(form).toContainText('1,000 men are left to hold the base.')
  await form.scrollIntoViewIfNeeded()
  await shoot(page, 'march')
  await form.getByRole('checkbox', { name: /^8th Indian/ }).check()
  await expect(form).toContainText('The base will be given up')
  await expect(form.getByRole('button', { name: 'Withdraw' })).toBeVisible()
  await form.getByRole('checkbox', { name: /^8th Indian/ }).uncheck()
  await form.getByRole('button', { name: 'March', exact: true }).click()
  await expect(form).toHaveCount(0)
  await expect(base.getByText(/^12th Indian Brigade/)).toHaveCount(0)
})
