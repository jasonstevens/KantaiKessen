import { type Locator, expect, test } from '@playwright/test'
import { ensureDamage, modelOf } from '../src/sim/combat/damage.ts'
import { disabledShips } from '../src/sim/combat/disabled.ts'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the tests leave pictures of what they show there. */
const shots = process.env.SHOTS

const world = loadWorld()

/** Soryu lies abandoned with a destroyer by her, and an enemy force was seen 45 miles off half an hour ago. */
function soryuLies(): SimState {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  const soryu = state.ships.find(ship => ship.id === 'soryu')!
  ensureDamage(soryu, modelOf(world.data, 'soryu')!.model).abandoned = state.time
  disabledShips(state, world)
  const left = state.taskForces.find(each => each.disabled)!
  expect(left.name).toBe('Soryu, disabled')
  state.contacts.push({ id: state.nextId++, side: 'japan', taskForceId: 999999, level: 'classified', by: 'aircraft', firstSeen: state.time - 1800, lastSeen: state.time - 1800, held: false, position: { lat: left.position.lat - 0.75, lon: left.position.lon }, estimate: { count: 3, types: { heavyCruiser: 1, destroyer: 2 } } } as SimState['contacts'][number])
  return state
}

const places = (question: Locator): Promise<unknown[]> => Promise.all(['Tow her', 'Stand by her', 'Sink her', 'Leave her'].map(name => question.getByRole('button', { name, exact: true }).boundingBox()))

for (const [projection, width, height] of [['globe', 1440, 900], ['globe', 1100, 680], ['mercator', 1440, 900], ['mercator', 1100, 680]] as const) {
  test(`a force lying by a disabled ship offers a tow, standing by, sinking and leaving her (${projection}, ${width} by ${height})`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.addInitScript(chosen => localStorage.setItem('kantai-kessen.projection', chosen), projection)
    await loadWar(page, soryuLies(), 'japan', 'December disabled')
    const shot = async (name: string): Promise<void> => {
      if (shots) await page.screenshot({ path: `${shots}/${name}-${projection}-${width}.png` })
    }
    await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Soryu, disabled/ }).click()
    const panel = page.getByRole('complementary', { name: 'Task force' })
    const question = panel.getByRole('group', { name: 'Disabled ship' })
    await expect(question).toContainText('Soryu lies disabled')
    // What is known of the enemy, and what each choice takes.
    await expect(question).toContainText('Enemy warships 45 nmi off')
    await expect(question.getByRole('button', { name: 'Tow her', exact: true })).toBeEnabled()
    await expect(question).toContainText(/at \d knots/)
    await expect(question).toContainText(/Up to \d torpedoes of \d+, about 45 min\. She may not sink/)
    await question.scrollIntoViewIfNeeded()
    await shot('disabled')
    const before = await places(question)
    await question.getByRole('button', { name: 'Stand by her', exact: true }).click()
    await expect(question).toContainText('Standing by her')
    await question.getByRole('button', { name: 'Sink her', exact: true }).click()
    await expect(question).toContainText(/Her men are being taken off/)
    await expect(question.getByRole('button', { name: 'Tow her', exact: true })).toBeDisabled()
    await shot('disabled-sinking')
    // Nothing has moved, though the choices that can be made have changed; and she can still be left.
    expect(await places(question)).toEqual(before)
    await question.getByRole('button', { name: 'Leave her', exact: true }).click()
    await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Soryu, adrift/ }).click()
    await expect(question).toContainText('Adrift since')
    await expect(question.getByRole('button', { name: 'Sink her', exact: true })).toBeDisabled()
    await shot('disabled-adrift')
  })
}
