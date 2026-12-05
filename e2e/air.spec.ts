import { type Page, expect, test } from '@playwright/test'
import { AIR_BENCHES, airBenchState } from '../src/sim/air/airBench.ts'
import type { SimState } from '../src/sim/state.ts'
import { advanceSeconds } from '../src/sim/step.ts'
import type { Side } from '../src/sim/unit/taskForce.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'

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
  await page.getByRole('region', { name: 'Saved games' }).getByRole('row').filter({ hasText: name }).getByRole('button', { name: 'Load' }).click()
  await expect(page.locator('.clock')).toBeVisible()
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

  // A search to the north-west.
  const search = air.getByRole('form', { name: 'Order search' })
  await search.getByLabel('Aircraft').fill('4')
  await search.getByLabel('Range (nautical miles)').fill('200')
  await search.getByLabel('From bearing (degrees)').fill('270')
  await search.getByLabel('To bearing (degrees)').fill('360')
  await search.getByRole('button', { name: 'Order search' }).click()
  await expect(air.locator('.air-flights')).toContainText('search, 4 aircraft')

  // A strike on the force the flying boats found.
  const strike = air.getByRole('form', { name: 'Order strike' })
  await strike.getByLabel('Target').selectOption({ index: 1 })
  await strike.getByRole('button', { name: 'Fill with all ready' }).click()
  await strike.getByRole('button', { name: 'Order strike' }).click()
  await expect(air.locator('.air-flights')).toContainText(/strike on contact \d+, \d+ aircraft/)
  if (shots) await air.screenshot({ path: `${shots}/air-operations.png` })

  // The clock runs: the deck crews arm and spot them.
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '1 min a second', exact: true }).click()
  await page.waitForTimeout(20000)
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  if (shots) await page.screenshot({ path: `${shots}/air-chart.png` })

  await panel.getByRole('button', { name: /Enterprise/ }).click()
  const ship = page.getByRole('complementary', { name: 'Ship' })
  const deck = ship.getByRole('region', { name: 'Flight deck' })
  await expect(deck.getByRole('img', { name: /flight deck and hangar/ })).toBeVisible()
  await expect(deck.getByRole('row', { name: /^In the hangar/ })).toBeVisible()
  if (shots) await ship.screenshot({ path: `${shots}/flight-deck.png` })
})
