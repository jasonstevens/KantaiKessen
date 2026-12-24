import { type Locator, type Page, expect, test } from '@playwright/test'
import { ensureDamage, modelOf, openToSea } from '../src/sim/combat/damage/state.ts'
import { dock } from '../src/sim/logistics/supply.ts'
import type { SimState } from '../src/sim/state.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures there. */
const shots = process.env.SHOTS

/** Marblehead at Surabaya with a hold open, and Houston with one that wants mending no longer than patching. */
function hurtAtSurabaya(): SimState {
  const world = loadWorld()
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'allies'
  for (const id of ['marblehead', 'houston']) {
    const ship = state.ships.find(each => each.id === id)!
    for (const force of state.taskForces) force.shipIds = force.shipIds.filter(each => each !== id)
    delete ship.taskForceId
    delete ship.laidUp
    ship.base = 'surabaya'
    const damage = ensureDamage(ship, modelOf(world.data, id)!.model)
    if (id === 'marblehead') openToSea(damage, 0, 5)
    else damage.shellHits = 1
    dock(state, world, ship, 'surabaya')
  }
  const houston = state.ships.find(each => each.id === 'houston')!
  houston.laidUp!.until = state.time + 86_400
  state.taskForces = state.taskForces.filter(force => force.shipIds.length > 0)
  return state
}

const open = async (page: Page): Promise<ReturnType<Page['getByRole']>> => {
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('group', { name: 'Ships in port' }).getByRole('button', { name: /^Surabaya/ }).click()
  return page.getByRole('complementary', { name: 'Base' })
}

for (const [width, height] of [[1440, 900], [1100, 680]] as const) for (const projection of ['Globe', 'Mercator'] as const) {
  test(`a damaged ship can be patched for passage from her base, and mended there after all, by a switch that stays where it is, at ${width}x${height} on ${projection === 'Globe' ? 'the globe' : 'the flat chart'}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await loadWar(page, hurtAtSurabaya(), 'allies', 'Marblehead at Surabaya')
    await page.getByRole('button', { name: projection }).click()
    const base = await open(page)
    const row = base.getByRole('listitem').filter({ hasText: 'Marblehead' })
    const patch = row.getByRole('button', { name: 'Patch her' })
    await expect(row).toContainText(/Could be patched by \d+ December 1941, for 12 knots/)
    await expect(row).toContainText(/Mended here in \d+ days; at .+ in \d+ days, with the way there\./)
    await patch.scrollIntoViewIfNeeded()
    // A switch that can be pressed is as bright as the panel's other buttons.
    const look = (button: Locator) => button.evaluate(each => [getComputedStyle(each).color, getComputedStyle(each).opacity])
    await expect(patch).toBeEnabled()
    expect(await look(patch)).toEqual(await look(base.getByRole('button', { name: 'Select all' })))
    const before = await patch.boundingBox()
    const whole = await row.boundingBox()
    if (shots) await page.screenshot({ path: `${shots}/${projection}-offered-${width}.png` })
    await patch.click()
    const mend = row.getByRole('button', { name: 'Mend her here' })
    await expect(mend).toHaveAttribute('aria-pressed', 'true')
    await expect(row).toContainText(/Patched for passage by \d+ December 1941, 12 knots/)
    await expect(row).toContainText('Being patched for passage')
    expect(await mend.boundingBox()).toEqual(before)
    expect((await row.boundingBox())?.height).toBe(whole?.height)
    if (shots) await page.screenshot({ path: `${shots}/${projection}-ordered-${width}.png` })
    await mend.click()
    await expect(row).toContainText('Under repair')
    expect(await row.getByRole('button', { name: 'Patch her' }).boundingBox()).toEqual(before)

    const other = base.getByRole('listitem').filter({ hasText: 'Houston' })
    await expect(other).toContainText('She will be mended as soon as she could be patched.')
    await expect(other.getByRole('button', { name: 'Patch her' })).toBeDisabled()
    expect((await look(other.getByRole('button', { name: 'Patch her' })))[1]).toBe('0.4')
  })
}
