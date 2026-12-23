import { type Page, expect, test } from '@playwright/test'
import { ownerAt, timeOfDate } from '../src/sim/data/check.ts'
import type { SimState } from '../src/sim/state.ts'
import { LOST, basesHeld, historyAt } from '../src/sim/war/comparison.ts'
import { WAR_ENDS } from '../src/sim/war/ending.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

const world = loadWorld()

/** No word of points, a grade or who won: the user's call, 23 December 2026. */
const JUDGES = /\b(score|points?|victory|defeat|draw|as it stands|result)\b/i

/** The war on its last day as it went in history, but that Yamato is afloat and Enterprise was sunk with nobody of Japan's to see it. */
function lastDay(): SimState {
  const state = createWar(world, '1941-12-08', 1)
  state.time = WAR_ENDS
  state.taskForces = []
  for (const base of state.bases) base.side = ownerAt(world.data.bases[base.id]!, WAR_ENDS)?.side ?? base.side
  for (const ship of state.ships) {
    const fate = world.data.ships[ship.id]?.fate
    const lost = ship.id === 'enterprise' || (ship.id !== 'yamato' && fate?.date !== undefined && LOST.has(fate.kind) && timeOfDate(fate.date) >= state.startTime && timeOfDate(fate.date) <= WAR_ENDS)
    if (lost) ship.sunk = { time: WAR_ENDS - 86400, position: { lat: 20, lon: 140 }, how: 'Sunk', ...(ship.id !== 'enterprise' && { seen: true }) }
  }
  state.prisoners = { allies: 150_000, japan: 9000 }
  state.ended = { time: WAR_ENDS }
  return state
}

/** The two figures of a row, this war's and history's. */
const figures = async (page: Page, within: string, table: string, row: string): Promise<string[]> => {
  const cells = page.getByRole(within === 'War' ? 'complementary' : 'dialog', { name: within }).getByRole('table').filter({ hasText: table }).getByRole('row', { name: row }).getByRole('cell')
  return (await cells.allInnerTexts()).slice(1)
}

test('"War" shows the war beside history, level with it as the war opens, and judges nothing', async ({ page }) => {
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Japan' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()

  await page.getByRole('button', { name: 'War', exact: true }).click()
  const panel = page.getByRole('complementary', { name: 'War' })
  await expect(panel).toContainText('day 1 of the war')
  await expect(panel).toContainText('Your war beside the real one on the same date')
  // Each side holds what it held in history on the first day.
  const held = panel.getByRole('row', { name: /^You hold/ }).getByRole('cell')
  await expect(held.nth(1)).toHaveText(await held.nth(2).innerText())
  await expect(panel.getByRole('row', { name: /^Merchant ships and transports/ }).first()).toContainText('Not on record')
  // The enemy's losses are only those seen, and it says so.
  await expect(panel).toContainText('Enemy ships seen to sink')
  await expect(panel).toContainText('only the ships your forces saw sink')
  expect(await panel.innerText()).not.toMatch(JUDGES)

  // Its "?" opens the Field Manual at the page about history and the war's end.
  await panel.getByRole('button', { name: /History and the end of the war/ }).click()
  await expect(page.getByRole('heading', { name: 'History and the end of the war' })).toBeVisible()
  await page.keyboard.press('Escape')

  // Intelligence takes its place, and "Close" puts it away.
  await page.getByRole('button', { name: /^Intelligence/ }).click()
  await expect(panel).toBeHidden()
  await page.getByRole('button', { name: 'War', exact: true }).click()
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toBeHidden()
})

test('the war\'s end says how it ended and sets the war beside history, with no result', async ({ page }) => {
  const state = lastDay()
  const then = historyAt(world.data, state.startTime, WAR_ENDS)
  const carriers = (then.allies.lost.fleetCarrier ?? 0) + (then.allies.lost.lightCarrier ?? 0)
  const battleships = (then.japan.lost.battleship ?? 0) + (then.japan.lost.battlecruiser ?? 0)
  await loadWar(page, state, 'japan', 'The last day')
  const dialog = page.getByRole('dialog', { name: 'The war is over' })
  await expect(dialog).toContainText('15 August 1945: the war ends, on the day it ended in history.')
  const summary = (table: string, row: string): Promise<string[]> => figures(page, 'The war is over', table, row)
  expect(await summary('The war\'s end', 'Date')).toEqual(['15 August 1945', '15 August 1945'])
  expect(await summary('Bases', 'You hold')).toEqual([`${basesHeld(then.japan)}`, `${basesHeld(then.japan)}`])
  expect(await summary('Your big ships lost', 'Battleships and battlecruisers')).toEqual([`${battleships - 1}`, `${battleships}`])
  // The war is over, so Enterprise is counted though nobody saw her go.
  expect(await summary('Enemy big ships sunk', 'Fleet and light carriers')).toEqual([`${carriers + 1}`, `${carriers}`])
  expect(await summary('Taken prisoner', 'Your men')).toEqual(['9,000', then.japan.prisoners!.toLocaleString('en-GB')])
  expect(await dialog.innerText()).not.toMatch(JUDGES)

  await dialog.getByRole('button', { name: 'Close' }).click()
  const panel = page.getByRole('complementary', { name: 'War' })
  await expect(panel).toContainText('Enemy ships sunk')
  await expect(panel).not.toContainText('seen to sink')
  expect(await figures(page, 'War', 'Taken prisoner', 'The enemy\'s men')).toEqual(['150,000', then.allies.prisoners!.toLocaleString('en-GB')])
  expect(await panel.innerText()).not.toMatch(JUDGES)
})
