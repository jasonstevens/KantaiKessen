import { type Locator, type Page, expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { TURN_SECONDS } from '../src/sim/unit/fleet.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

const SHOTS = process.env.FLEET_SHOTS

async function shot(page: Page, name: string): Promise<void> {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png` })
}

test.setTimeout(120_000)

const boxOf = async (locator: Locator): Promise<unknown> => locator.boundingBox()

for (const size of [{ width: 1440, height: 900 }, { width: 1100, height: 680 }]) {
  test(`a fleet is formed, commanded, given orders and handed over in turn, at ${size.width} by ${size.height}`, async ({ page }) => {
    await page.setViewportSize(size)
    // Nothing the war reports stops the clock but a relief that is due, which shows.
    await page.addInitScript(kinds => localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, kind === 'rotationDue' ? 'show' : 'log'])) })), MESSAGE_KINDS)
    const state = createWar(loadWorld(), '1941-12-08', 3)
    state.human = 'allies'
    await loadWar(page, state, 'allies', 'Fleets')

    // Form one, by a suggested name.
    await page.locator('.top-bar').getByRole('button', { name: 'Admirals' }).click()
    const list = page.getByRole('complementary', { name: 'Admirals' })
    await list.getByRole('tab', { name: 'Fleets' }).click()
    await expect(list).toContainText('You have formed no fleets')
    const form = list.getByRole('form', { name: 'Form a fleet' })
    await expect(form.getByRole('button', { name: 'Form the fleet' })).toBeDisabled()
    await form.getByRole('button', { name: 'Third Fleet' }).click()
    await shot(page, `${size.width}-1-form`)
    await form.getByRole('button', { name: 'Form the fleet' }).click()
    await list.getByRole('listitem').getByRole('button', { name: /^Third Fleet/ }).click()
    const fleet = page.getByRole('complementary', { name: 'Fleet' })
    await expect(fleet.getByRole('heading', { level: 2 })).toHaveText('Third Fleet')

    // Halsey's and Brown's forces go into it, and no row moves for it.
    await fleet.getByRole('tab', { name: 'Task forces' }).click()
    const rows = fleet.getByRole('region', { name: 'Task forces' }).getByRole('listitem')
    const halseys = rows.filter({ hasText: 'Halsey' })
    await halseys.scrollIntoViewIfNeeded()
    const heights = (): Promise<number[]> => rows.evaluateAll(all => all.map(each => each.getBoundingClientRect().height))
    const before = await heights()
    await halseys.getByRole('checkbox').click()
    await expect(halseys.getByRole('checkbox')).toBeChecked()
    expect(await heights()).toEqual(before)
    await rows.filter({ hasText: 'Brown' }).getByRole('checkbox').click()
    await shot(page, `${size.width}-2-forces`)

    // Halsey, whose flag flies in it, takes command where he is.
    await fleet.getByRole('tab', { name: 'Command' }).click()
    const command = fleet.getByRole('region', { name: 'Commander' })
    const give = command.getByRole('button', { name: 'Give him the fleet' })
    await expect(give).toHaveAttribute('data-tip-why', 'Choose an admiral first.')
    await command.getByLabel('Admiral').selectOption('halsey')
    await give.click()
    await expect(command).toContainText(/Halsey.*, since 8 December 1941/)
    await shot(page, `${size.width}-3-command`)

    // His orders come down to Brown's force, whose own directive is kept and shown.
    await fleet.getByRole('tab', { name: 'Orders' }).click()
    const under = await boxOf(fleet.getByLabel('Risk'))
    await fleet.getByLabel('Posture').selectOption('avoid')
    await fleet.getByLabel('First objective').selectOption('carriers')
    await expect(fleet.getByLabel('First objective')).toHaveValue('carriers')
    expect(await boxOf(fleet.getByLabel('Risk'))).toEqual(under)
    await shot(page, `${size.width}-4-orders`)
    await fleet.getByRole('button', { name: '← Fleets' }).click()
    await list.getByRole('tab', { name: 'Flag officers' }).click()
    await expect(list.getByRole('button', { name: /Halsey/ })).toContainText('Fleet commander')
    await list.getByRole('button', { name: /Wilson Brown/ }).click()
    const brown = page.getByRole('complementary', { name: 'Admiral' })
    await expect(brown).toContainText('From Third Fleet, while his force is in it. His own are kept: posture as the staff would')
    await expect(brown.getByLabel('Posture')).toHaveValue('avoid')
    await expect(brown.getByLabel('Posture')).toBeDisabled()
    await expect(brown.getByLabel('Night action')).toBeEnabled()
    await brown.getByRole('region', { name: 'Directive' }).scrollIntoViewIfNeeded()
    await shot(page, `${size.width}-5-under`)

    // A force's card says the fleet, and opens it.
    await brown.getByRole('button', { name: '← Admirals' }).click()
    await list.getByRole('tab', { name: 'Flag officers' }).click()
    await list.getByRole('button', { name: /Halsey/ }).click()
    await brown.getByRole('button', { name: 'Go to his force' }).click()
    const card = page.getByRole('complementary', { name: 'Task force' })
    await expect(card).toContainText('In Third Fleet, under its commander\'s orders')
    await shot(page, `${size.width}-6-card`)
    await card.getByRole('button', { name: 'Third Fleet' }).click()

    // Next in turn, with the fleet's name in his turn; handed over, he is on his way and Halsey keeps it.
    await fleet.getByRole('tab', { name: 'Command' }).click()
    const turn = fleet.getByRole('region', { name: 'Next in turn' })
    await turn.getByLabel('Admiral').selectOption('fletcher')
    await turn.getByLabel('Fleet\'s name then').fill('Fifth Fleet')
    await turn.getByRole('button', { name: 'Make him next' }).click()
    await expect(turn).toContainText('when it will be Fifth Fleet')
    await turn.getByRole('button', { name: 'Hand over to him' }).click()
    await expect(command).toContainText('is to take it over')
    await expect(command).toContainText('Halsey')
    await expect(fleet.getByRole('heading', { level: 2 })).toHaveText('Third Fleet')
    await turn.scrollIntoViewIfNeeded()
    await shot(page, `${size.width}-7-turn`)
  })
}

test('a commander whose turn is up is said to be due, in an alert that opens his fleet, and stays', async ({ page }) => {
  await page.addInitScript(kinds => localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, kind === 'rotationDue' ? 'pause' : 'log'])) })), MESSAGE_KINDS)
  const state = createWar(loadWorld(), '1941-12-08', 3)
  state.human = 'allies'
  state.fleets.push({ id: state.nextId++, side: 'allies', name: 'Third Fleet', orders: { posture: 'hold', risk: 'medium', objectives: [] }, commander: { admiral: 'halsey', since: state.time - TURN_SECONDS }, inPort: [] })
  await loadWar(page, state, 'allies', 'A turn')
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button').nth(4).click()
  const alert = page.getByRole('alert').filter({ hasText: 'Fleet commander due to be relieved' })
  await expect(alert).toContainText('has commanded Third Fleet for 137 days and is due to be relieved. Nobody is next in turn.', { timeout: 60_000 })
  await shot(page, 'due-1-alert')
  await alert.getByRole('button', { name: 'Open Third Fleet' }).click()
  const fleet = page.getByRole('complementary', { name: 'Fleet' })
  await expect(fleet).toContainText('relief due')
  await expect(fleet).toContainText('Halsey')
  await shot(page, 'due-2-fleet')
})
