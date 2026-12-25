import { expect, test } from '@playwright/test'
import { AIR_BENCHES, airBenchState } from '../src/sim/air/airBench.ts'
import { specialOf } from '../src/sim/air/special.ts'
import { timeFromGmt } from '../src/sim/core/clock.ts'
import type { SimState } from '../src/sim/state.ts'
import { advanceSeconds } from '../src/sim/step.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** Off Samar on 25 October 1944, as the first aircraft flown into ships on purpose are coming in on Taffy 3. */
test('the first kamikaze attack stops the clock on its raid\'s card, and its report says what was done', async ({ page }) => {
  const world = loadWorld()
  const state = airBenchState(world, 3, AIR_BENCHES['taffy3']!)
  state.human = 'allies'
  for (let second = 0; second < 6 * 3600 && state.special?.met === undefined; second += 5) advanceSeconds(state, world, 5)
  expect(state.special?.met).toBeDefined()
  expect(state.messages.some(message => message.alertKind === 'firstSpecialAttack')).toBe(false)
  await loadWar(page, state, 'allies', 'Off Samar')
  await page.keyboard.press('Space')
  const card = page.locator('.alert.stopping').filter({ hasText: 'First kamikaze attack' })
  await expect(card).toContainText('the first kamikaze attack')
  await expect(card.getByRole('button', { name: 'Dismiss and resume' })).toBeVisible()
  await card.getByRole('button', { name: 'Report', exact: true }).click()
  const report = page.getByRole('region', { name: 'Action report' })
  await expect(report).toContainText('Air attack')
  await expect(report).toContainText('kamikaze')
  if (process.env['SHOT']) await page.screenshot({ path: `${process.env['SHOT']}-report.png` })
})

/** Manila, five minutes before the day on which the staff has reason to propose special attack: escort carriers are off Leyte, where the enemy is ashore. */
function beforeProposal(): SimState {
  const world = loadWorld()
  const state = airBenchState(world, 1, {
    name: 'Leyte',
    recorded: '',
    time: timeFromGmt(1944, 10, 24, 23, 55),
    hours: 0,
    forces: [{ side: 'allies', name: 'Task Group 77.4', position: { lat: 11.3, lon: 125.9 }, heading: 0, speedKnots: 10, ships: ['kitkun-bay', 'gambier-bay', 'heermann', 'johnston'] }],
    bases: [{ id: 'manila', side: 'japan' }, { id: 'cebu', side: 'japan' }, { id: 'leyte', side: 'allies' }],
    groups: [{ home: { baseId: 'manila' }, side: 'japan', squadrons: [['201st Air Group', 'a6m5', 34, 'green'], ['701st Air Group', 'd3a2', 18, 'green'], ['203rd Air Group', 'a6m5', 21, 'veteran'], ['761st Air Group', 'g4m2', 16, 'trained']] }],
    opening: [],
  })
  state.human = 'japan'
  const leyte = state.bases.find(base => base.id === 'leyte')!
  leyte.taken = state.time - 86400
  state.strikeDays.push({ day: Math.floor(state.time / 86400) - 20, side: 'japan', sent: 412, lost: 268 })
  state.contacts.push({ id: 41, side: 'japan', taskForceId: state.taskForces[0]!.id, level: 'classified', by: 'aircraft', firstSeen: state.time - 3600, lastSeen: state.time - 300, held: false, position: { ...state.taskForces[0]!.position }, heading: 0, speedKnots: 10, estimate: { count: 4, types: { destroyer: 2, escortCarrier: 2 } } })
  for (const squadron of state.squadrons) if (!state.airOrders.some(order => 'baseId' in order.home && 'baseId' in squadron.home && order.home.baseId === squadron.home.baseId)) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  return state
}

test('the staff proposes kamikaze attacks, and the player refuses it, authorises it, orders one and withdraws it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await loadWar(page, beforeProposal(), 'japan', 'Before Leyte')
  await page.getByRole('button', { name: '1 min a second', exact: true }).click()
  const card = page.locator('.alert').filter({ hasText: 'Kamikaze attacks proposed' })
  await expect(card).toContainText('Of 412 aircraft sent against carrier forces in the last 180 days, 268 did not return.')
  await expect(card).toContainText('The enemy is ashore at Leyte Gulf')
  await expect(card).toContainText('The clock goes on when you have answered.')
  await expect(card.locator('[lang="ja"]')).toHaveText(['神風', '特別攻撃'])
  const refuse = card.getByRole('button', { name: 'Refuse', exact: true })
  const authorise = card.getByRole('button', { name: 'Authorise', exact: true })
  // Neither answer is offered before the other, and there is no way round them.
  const [one, other] = [(await refuse.boundingBox())!, (await authorise.boundingBox())!]
  expect([one.width, one.height, one.y]).toEqual([other.width, other.height, other.y])
  await expect(card.getByRole('button', { name: 'Dismiss', exact: true })).toBeDisabled()
  await expect(card.getByRole('button', { name: 'Dismiss and resume' })).toHaveCount(0)
  if (process.env['SHOT']) await page.screenshot({ path: `${process.env['SHOT']}-card.png` })
  const clock = page.locator('.clock')
  const stopped = await clock.textContent()
  await refuse.click()
  await expect(card).toHaveCount(0)
  await expect.poll(() => clock.textContent()).not.toBe(stopped)
  await page.keyboard.press('Space')

  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Manila/ }).first().click()
  await page.getByRole('tab', { name: 'Air operations' }).click()
  const line = page.getByRole('group', { name: 'Kamikaze attacks', exact: true })
  await expect(line).toContainText('Refused 25 October 1944')
  await page.getByRole('tab', { name: 'Strike', exact: true }).click()
  const special = page.getByRole('spinbutton', { name: 'Kamikaze from 201st Air Group' })
  await expect(special).toBeDisabled()
  const before = [await line.boundingBox(), await special.boundingBox(), await line.getByRole('button').boundingBox()]
  await line.getByRole('button', { name: 'Authorise' }).click()
  await expect(line).toContainText('Authorised 25 October 1944')
  await expect(special).toBeEnabled()
  expect([await line.boundingBox(), await special.boundingBox(), await line.getByRole('button').boundingBox()]).toEqual(before)

  await special.fill('5')
  await page.getByRole('spinbutton', { name: 'Send from 203rd Air Group' }).fill('4')
  await expect(page.locator('.strike-escort')).toHaveText('5 kamikazes and 4 fighters as escort.')
  await page.getByRole('button', { name: 'Low', exact: true }).click()
  await page.getByRole('button', { name: 'Choose target' }).click()
  await page.getByRole('button', { name: /Contact 41/ }).last().click()
  if (process.env['SHOT']) await page.screenshot({ path: `${process.env['SHOT']}-form.png` })
  await page.getByRole('button', { name: 'Order strike' }).click()
  await expect(page.locator('.air-flights')).toContainText('strike on contact 41, 9 aircraft')
  await line.getByRole('button', { name: 'Withdraw' }).click()
  await expect(line).toContainText('Refused 25 October 1944')
  await expect(special).toBeDisabled()
})

test('the staff asks again, for another landing, once thirty days have gone since the player refused', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const state = beforeProposal()
  state.bases.push({ ...structuredClone(state.bases.find(base => base.id === 'leyte')!), id: 'mindoro', taken: state.time - 86400 })
  Object.assign(specialOf(state), { proposed: state.time - 30 * 86400, proposedFor: 'leyte', asked: ['leyte'], askAgain: state.time + 60 })
  await loadWar(page, state, 'japan', 'Refused once')
  await page.getByRole('button', { name: '1 min a second', exact: true }).click()
  const card = page.locator('.alert').filter({ hasText: 'Kamikaze attacks proposed' })
  await expect(card).toContainText('The enemy is ashore at Mindoro')
  await card.getByRole('button', { name: 'Refuse', exact: true }).click()
  await expect(card).toHaveCount(0)
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Manila/ }).first().click()
  await page.getByRole('tab', { name: 'Air operations' }).click()
  await expect(page.getByRole('group', { name: 'Kamikaze attacks', exact: true })).toContainText('Refused 25 October 1944')
})
