import { type Page, expect, test } from '@playwright/test'
import { applyCommand } from '../src/sim/command.ts'
import type { SimState } from '../src/sim/state.ts'
import { timeOfDate } from '../src/sim/data/check.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { destination } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the panels there. */
const shots = process.env.SHOTS
const shoot = async (page: Page, name: string): Promise<void> => {
  if (!shots) return
  for (const [width, height] of [[1440, 900], [1100, 680]] as const) {
    await page.setViewportSize({ width, height })
    await page.screenshot({ path: `${shots}/${name}-${width}.png` })
  }
  await page.setViewportSize({ width: 1440, height: 900 })
}

/** Summer 1942 with the player as the American admiral: cruisers off Japanese Wake, a supply force off Efate, and barges at Pago Pago. */
function atWork(): SimState {
  const world = loadWorld()
  const state = createWar(world, '1942-06-08', 1)
  state.human = 'allies'
  const ships = (type: string, count: number): string[] => state.ships.filter(ship => ship.side === 'allies' && ship.base === 'pearl-harbor' && !ship.laidUp && !ship.elsewhere && !ship.damage && !ship.withdraw && world.data.classes[world.data.ships[ship.id]?.class ?? '']?.type === type).slice(0, count).map(ship => ship.id)
  const form = (name: string, types: [string, number][], at: { lat: number; lon: number }, loading?: { suppliesTons: number; merchants: Record<string, number> }): number => {
    expect(applyCommand(state, world, 'allies', { type: 'FormTaskForce', base: 'pearl-harbor', shipIds: types.flatMap(([type, count]) => ships(type, count)), name, ...(loading && { loading }) })).toEqual({ ok: true })
    const force = state.taskForces.at(-1)!
    force.position = at
    return force.id
  }
  form('Wake Bombardment Group', [['heavyCruiser', 2], ['destroyer', 3]], destination(world.data.bases['wake']!.position, 0, 9))
  const pearl = state.bases.find(base => base.id === 'pearl-harbor')!
  const freighter = Object.keys(pearl.shipping).find(id => pearl.shipping[id]! > 0 && ['transport', 'cargoShip', 'merchant'].some(type => world.data.classes[id]?.type === type)) ?? Object.keys(pearl.shipping).find(id => pearl.shipping[id]! > 0 && world.data.classes[id]?.type !== 'oiler')!
  form('Efate Supply Group', [['destroyer', 1]], { ...world.data.bases['efate']!.position }, { suppliesTons: 1500, merchants: { [freighter]: 1 } })
  form('Barge Escort', [['submarine', 2]], { ...world.data.bases['pago-pago']!.position })
  state.flotillas.push({ id: state.nextId++, side: 'allies', name: 'Test Barge Group', craft: 'landing-craft', count: 12, base: 'pago-pago' })
  return state
}

test('ships bombard part of a base, a cargo goes ashore over hours, and barges carry men', async ({ page }) => {
  await loadWar(page, atWork(), 'allies', 'Bases at work')
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const panel = page.getByRole('complementary', { name: 'Task force' })

  await forces.getByRole('button', { name: /^Wake Bombardment Group/ }).click()
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Orders' }).click()
  const targets = panel.getByRole('group', { name: 'What to bombard' })
  // Four plates, each the same size and place whatever is on.
  const places = async () => Promise.all((await targets.getByRole('button').all()).map(button => button.boundingBox()))
  await expect(targets.getByRole('button')).toHaveText(['Airfield', 'Guns', 'Stores', 'Troops'])
  const before = await places()
  await targets.getByRole('button', { name: 'Guns' }).click()
  await expect(targets.getByRole('button', { name: 'Guns' })).toHaveAttribute('aria-pressed', 'true')
  expect(await places()).toEqual(before)
  await targets.scrollIntoViewIfNeeded()
  await shoot(page, 'bombard')
  await targets.getByRole('button', { name: 'Guns' }).click()
  await expect(targets.getByRole('button', { name: 'Guns' })).toHaveAttribute('aria-pressed', 'false')

  await forces.getByRole('button', { name: /^Efate Supply Group/ }).click()
  await panel.getByRole('button', { name: /^Enter port/ }).click()
  await expect(page.getByText(/Unloading over the beach: about 30 hours/)).toBeVisible()
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Supply' }).click()
  await expect(page.getByText('Order given: unloading first')).toBeVisible()
  await expect(panel.getByRole('button', { name: /^Enter port/ })).toBeDisabled()
  await expect(panel).toContainText(/over the beach at .*Efate.*, about 1 day 6 hours to go/)
  await shoot(page, 'unloading')

  // A base's stocks: how long they last, how it unloads, and barges that take men to a neighbour.
  // Boats with nothing aboard go in at once, and their base opens.
  await forces.getByRole('button', { name: /^Barge Escort/ }).click()
  await panel.getByRole('button', { name: /^Enter port/ }).click()
  const base = page.getByRole('complementary', { name: 'Base' })
  await base.getByRole('tab', { name: 'Stocks' }).click()
  await expect(base).toContainText(/\d tons a day/)
  await expect(base).toContainText('Supplies last')
  await expect(base.getByLabel('Troops (men)')).toBeVisible()
  await base.getByLabel('Troops (men)').scrollIntoViewIfNeeded()
  await shoot(page, 'stocks')
})

test('a strike is sent at a base\'s guns, stores or troops from the same list as its airfield', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1942-06-08', 1)
  state.human = 'allies'
  const carrier = state.taskForces.find(force => force.name === 'Task Force 16')!
  carrier.position = destination(world.data.bases['wake']!.position, 90, 140)
  carrier.route = []
  await loadWar(page, state, 'allies', 'Off Wake')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Task Force 16/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Air operations' }).click()
  const air = panel.getByRole('region', { name: 'Air operations' }).last()
  await air.getByRole('tab', { name: 'Strike' }).click()
  await air.getByRole('button', { name: 'Choose target' }).click()
  const plot = page.getByRole('dialog', { name: 'Choose target' })
  await shoot(page, 'strike-targets')
  await plot.getByRole('button', { name: /^Wake Island.* guns$/ }).click()
  await expect(air.getByRole('group', { name: 'Target' })).toContainText('guns')
})

test('a beaten garrison inland is told of, and its base works on', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1942-06-08', 1)
  state.human = 'allies'
  const base = state.bases.find(each => each.id === 'pago-pago')!
  base.ashore = { side: 'japan', troops: [{ unitId: Object.keys(world.data.groundUnits).find(id => id.startsWith('ija-'))!, men: 600 }], since: state.time, suppliesTons: 5, fellBack: true }
  // Two boats off the harbour: they go in at once, and their base opens.
  const boats = state.ships.filter(ship => ship.side === 'allies' && ship.base === 'pearl-harbor' && !ship.laidUp && !ship.elsewhere && !ship.damage && !ship.withdraw && world.data.classes[world.data.ships[ship.id]?.class ?? '']?.type === 'submarine').slice(0, 2)
  expect(applyCommand(state, world, 'allies', { type: 'FormTaskForce', base: 'pearl-harbor', shipIds: boats.map(ship => ship.id), name: 'Harbour Boats' })).toEqual({ ok: true })
  state.taskForces.at(-1)!.position = { ...world.data.bases['pago-pago']!.position }
  await loadWar(page, state, 'allies', 'Beaten garrison inland')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Harbour Boats/ }).click()
  await page.getByRole('complementary', { name: 'Task force' }).getByRole('button', { name: /^Enter port/ }).click()
  const panel = page.getByRole('complementary', { name: 'Base' })
  await panel.getByRole('tab', { name: 'Garrison' }).click()
  await expect(panel).toContainText('The enemy\'s old garrison holds out inland. The port and the field are in use.')
  await shoot(page, 'inland')
})

test('a base\'s panel says what it is and is to become, and a message comes when it does', async ({ page }) => {
  const world = loadWorld()
  const state = createWar(world, '1942-06-08', 1)
  state.human = 'allies'
  // Majuro taken on its day, half an hour before it becomes a fleet base, with a destroyer in the lagoon.
  const majuro = state.bases.find(base => base.id === 'majuro')!
  Object.assign(majuro, { side: 'allies', taken: timeOfDate('1944-01-31'), garrison: [] })
  state.time = timeOfDate('1944-02-13') - 1800
  // Nothing flies to stop the clock.
  state.squadrons = []
  state.flights = []
  const ship = state.ships.find(each => each.base === 'pearl-harbor' && world.data.classes[world.data.ships[each.id]!.class]?.type === 'destroyer')!
  ship.base = 'majuro'
  await loadWar(page, state, 'allies', 'Majuro grows')

  const globe = page.getByRole('button', { name: 'Globe' })
  if (shots) await globe.click()
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Majuro/ }).click()
  const panel = page.getByRole('complementary', { name: 'Base' })
  await expect(panel).toContainText('Anchorage')
  await expect(panel).toContainText('fleet base from 13 February 1944')
  await shoot(page, 'grows')
  await panel.getByRole('tab', { name: 'Stocks' }).click()
  await expect(panel).toContainText('By her own crew only')
  await expect(panel).toContainText('A fleet base on 13 February 1944, if still held')
  await shoot(page, 'grows-stocks')

  await page.getByRole('button', { name: '1 hr a second' }).click()
  await expect(panel).toContainText('docks to 3,500 tons')
  await expect(panel).not.toContainText('Becomes')
  await page.getByRole('button', { name: 'Stop' }).click()
  await shoot(page, 'grown')
  if (shots) {
    await page.getByRole('button', { name: 'Mercator' }).click()
    await shoot(page, 'grown-flat')
  }
  await page.getByRole('button', { name: 'All messages' }).click()
  await expect(page.getByText(/Majuro is now a fleet base, with room for 150,000 tons of oil/).first()).toBeVisible()
  await shoot(page, 'grown-message')
})
