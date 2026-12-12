import { type Page, expect, test } from '@playwright/test'
import { benchState } from '../src/sim/combat/bench.ts'
import { BENCHES } from '../src/sim/combat/benches.ts'
import type { SimState } from '../src/sim/state.ts'
import { tick } from '../src/sim/step.ts'
import type { Side } from '../src/sim/unit/taskForce.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

/** With SHOTS set to a folder, the test leaves pictures of the battle there. */
const shots = process.env.SHOTS

/** The night off Savo Island, played to some minutes after the first shot, with the player as one side's admiral. */
function savoUnderFire(human: Side, minutes: number): SimState {
  const world = loadWorld()
  const bench = BENCHES.savoIsland!
  const state = benchState(world, 3, bench.time, bench.forces)
  state.human = human
  const fired = (): boolean => state.engagements.some(engagement => engagement.lastFire !== undefined)
  for (let ticks = 0; ticks < 20000 && !fired(); ticks++) tick(state, world)
  expect(fired()).toBe(true)
  for (let second = 0; second < minutes * 60; second++) tick(state, world)
  return state
}

/** Puts a war among the saved games, as a save of it would be, and loads it from the setup screen. */
async function loadWar(page: Page, state: SimState, side: Side, name: string): Promise<void> {
  await page.goto('/')
  await page.evaluate(
    ({ saved, savedSide, savedName }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('kantai-kessen', 1)
        request.onupgradeneeded = () => {
          request.result.createObjectStore('saveSummaries', { keyPath: 'name' })
          request.result.createObjectStore('saveStates')
        }
        request.onerror = () => reject(new Error('The saved games could not be opened.'))
        request.onsuccess = () => {
          const transaction = request.result.transaction(['saveSummaries', 'saveStates'], 'readwrite')
          transaction.objectStore('saveSummaries').put({ name: savedName, side: savedSide, startTime: saved.startTime, warTime: saved.time, savedAt: Date.now() })
          transaction.objectStore('saveStates').put(saved, savedName)
          transaction.oncomplete = () => resolve()
          transaction.onerror = () => reject(new Error('The save could not be written.'))
        }
      }),
    { saved: state, savedSide: side, savedName: name },
  )
  await page.reload()
  await page.getByRole('tab', { name: 'Saved games' }).click()
  await page.getByRole('tabpanel', { name: 'Saved games' }).getByRole('row').filter({ hasText: name }).getByRole('button', { name: 'Load' }).click()
  await expect(page.locator('.clock')).toBeVisible()
}

test('a night action is fought from the battle view and from a ship, with her damage shown', async ({ page }) => {
  await loadWar(page, savoUnderFire('japan', 2), 'japan', 'Savo Island under fire')

  // The task force in action carries its battle orders, and opens the battle view.
  const forces = page.getByRole('navigation', { name: 'Forces' })
  await forces.getByRole('button', { name: /^Eighth Fleet/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  const orders = panel.getByRole('region', { name: 'Battle orders' })
  await expect(orders.getByRole('heading')).toHaveText('In action')
  await orders.getByRole('button', { name: 'Battle view' }).click()
  await page.waitForTimeout(1200)
  if (shots) await page.screenshot({ path: `${shots}/battle-view.png` })
  // The order goes to the simulation and comes back in its view, so the box is clicked, not checked.
  await orders.getByLabel('Hold fire').click()
  await expect(orders.getByLabel('Hold fire')).toBeChecked()
  await orders.getByLabel('Hold fire').click()
  await expect(orders.getByLabel('Hold fire')).not.toBeChecked()
  await orders.getByLabel('Formation').selectOption('abreast')
  await expect(orders.getByLabel('Formation')).toHaveValue('abreast')
  await orders.getByLabel('Formation').selectOption('')

  // A ship opens from the list: her guns, torpedoes and damage control, and her conn.
  await panel.getByRole('button', { name: /Chokai/ }).click()
  const ship = page.getByRole('complementary', { name: 'Ship' })
  await expect(ship.getByRole('heading', { level: 2 })).toContainText('Chokai')
  await ship.getByRole('tab', { name: 'Armament' }).click()
  await expect(ship.getByRole('heading', { name: 'Main battery' })).toBeVisible()
  await expect(ship.getByRole('heading', { name: 'Torpedoes' })).toBeVisible()
  await ship.getByRole('tab', { name: 'Damage control' }).click()
  const damage = ship.getByRole('region', { name: 'Damage control' })
  await expect(damage).toContainText('Buoyancy')
  await expect(damage).toContainText('Repair parties')
  await ship.getByRole('tab', { name: 'Conn' }).click()
  await ship.getByRole('button', { name: 'Take the conn' }).click()
  const conn = ship.getByRole('region', { name: 'Conn' })
  await expect(conn.getByRole('heading')).toHaveText('You have the conn')
  await conn.getByLabel('Course (degrees)').fill('90')
  await conn.getByLabel('Course (degrees)').press('Enter')
  await page.getByRole('group', { name: 'Time compression' }).locator('[aria-current="true"]').click()
  await page.waitForTimeout(6000)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await expect(conn.getByLabel('Course (degrees)')).toHaveValue('90')
  if (shots) await page.screenshot({ path: `${shots}/ship-conn.png` })
  if (shots) await ship.screenshot({ path: `${shots}/ship-panel.png` })
  await conn.getByRole('button', { name: 'Release the conn' }).click()
  await expect(ship.getByRole('button', { name: 'Take the conn' })).toBeVisible()
  await ship.getByRole('button', { name: /Eighth Fleet/ }).click()
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('Eighth Fleet')
})

test('a ship that has been hit shows her damage and the fight against it', async ({ page }) => {
  const state = savoUnderFire('allies', 12)
  const world = loadWorld()
  // The most damaged Allied ship still afloat, whichever she is.
  const struck = state.ships.filter(ship => ship.side === 'allies' && !ship.sunk && ship.damage).toSorted((a, b) => (b.damage?.shellHits ?? 0) - (a.damage?.shellHits ?? 0))[0]
  expect(struck).toBeDefined()
  const name = world.data.ships[struck!.id]!.name
  const owner = state.taskForces.find(taskForce => taskForce.id === struck!.taskForceId)!
  await loadWar(page, state, 'allies', 'Savo Island, hit')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: new RegExp(`^${owner.name}`) }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await panel.getByRole('button', { name: new RegExp(name) }).click()
  const ship = page.getByRole('complementary', { name: 'Ship' })
  await ship.getByRole('tab', { name: 'Damage control' }).click()
  const damage = ship.getByRole('region', { name: 'Damage control' })
  await expect(damage).toContainText(`${struck!.damage!.shellHits} shell`)
  await expect(damage.getByRole('heading', { name: 'As it happened' })).toBeVisible()
  await expect(damage.locator('.dc-cell').first()).toBeVisible()
  if (shots) await damage.screenshot({ path: `${shots}/damage-control.png` })
  if (shots) await page.screenshot({ path: `${shots}/damage-chart.png` })

  // The larger view lies over the chart, every space named, and shuts again.
  await damage.getByRole('button', { name: 'Larger view' }).click()
  const larger = page.getByRole('region', { name: 'Damage control, larger view' })
  await expect(larger.getByRole('heading', { level: 3 })).toContainText(name)
  await expect(larger.getByRole('heading', { name: 'Steam, power and systems' })).toBeVisible()
  if (shots) await page.screenshot({ path: `${shots}/damage-larger.png` })
  await larger.getByRole('button', { name: 'Close' }).click()
  await expect(larger).toBeHidden()
})
