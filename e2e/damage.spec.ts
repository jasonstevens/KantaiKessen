import { expect, test } from '@playwright/test'
import { applyBombHit, applyNearMiss, applyTorpedoHit, damageStep, ensureDamage, modelOf } from '../src/sim/combat/damage.ts'
import { createWar } from '../src/sim/war/scenario.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the damage tab there. */
const shots = process.env.SHOTS

const world = loadWorld()

test('a carrier hit by bombs and a torpedo shows her hull, her petrol, her water and who is aboard', async ({ page }) => {
  const state = createWar(world, '1941-12-08', 1)
  state.human = 'japan'
  const context = { state, world }
  const soryu = state.ships.find(ship => ship.id === 'soryu')!
  const damage = ensureDamage(soryu, modelOf(world.data, 'soryu')!.model)
  const readiness = { fireLoad: 0.6, armed: 0, loose: 0, fuelling: false }
  for (const along of [0.35, 0.6]) applyBombHit(context, soryu, { bombKg: 454, along, level: false, aircraft: 0.6, readiness, warned: false })
  applyNearMiss(context, soryu, 454, 0.45, 'port', 6)
  applyTorpedoHit(context, soryu, { along: 0.04, from: 'starboard', warheadKg: 180 })
  for (let seconds = 0; seconds < 1500 && !soryu.sunk; seconds += 10) damageStep(context, soryu, 10)
  expect(soryu.sunk).toBeUndefined()
  // What this seed may not have left her with, put as the simulation puts it, so that each line has something to say.
  damage.salvageParty = state.time
  damage.ends = { bow: 0 }
  damage.girder.push({ atM: 100, holeM: 12, loss: 0.62 })
  damage.fuel = { ...damage.fuel, state: 'secured', vapour: 0.4, leakingSince: state.time - 1200 }
  damage.riddled[modelOf(world.data, 'soryu')!.model.compartments.find(c => c.level === 'deck' && c.section === 1)!.index] = 0.3
  // Water in her starboard wings until she lists enough for the officer to ask for counter-flooding in his own words.
  soryu.conned = true
  damage.decisions = []
  const model = modelOf(world.data, 'soryu')!.model
  for (const wing of model.compartments.filter(c => c.side === 'starboard' && c.level === 'hold').slice(4)) {
    if (damage.decisions.length > 0) break
    damage.flood[wing.index] = wing.floodableM3
    damageStep(context, soryu, 1)
  }
  const list = Math.abs(damage.list).toFixed(0)
  expect(damage.decisions[0]?.reason).toContain(`List ${list}° to starboard`)

  await loadWar(page, state, 'japan', 'Soryu, hit')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Carrier Striking Force/ }).click()
  await page.getByRole('complementary', { name: 'Task force' }).getByRole('button', { name: /Soryu/ }).click()
  const ship = page.getByRole('complementary', { name: 'Ship' })
  await ship.getByRole('tab', { name: 'Damage control' }).click()
  const tab = ship.getByRole('region', { name: 'Damage control' })
  await expect(tab).toContainText('Bow lost')
  await expect(tab).toContainText('petrol vapour in the ship')
  await expect(tab).toContainText('Fire-fighting water')
  await expect(tab).toContainText('Salvage party')
  await expect(tab.locator('.dc-riddled').first()).toBeAttached()
  for (const [width, height] of [[1440, 900], [1100, 680]] as const) {
    await page.setViewportSize({ width, height })
    if (shots) await page.screenshot({ path: `${shots}/damage-tab-${width}x${height}.png` })
    await tab.locator('dl').last().scrollIntoViewIfNeeded()
    if (shots) await page.screenshot({ path: `${shots}/damage-tab-${width}x${height}-lower.png` })
    await tab.getByRole('button', { name: 'Larger view' }).click()
    const larger = page.getByRole('region', { name: 'Damage control, larger view' })
    await expect(larger).toContainText('Petrol system')
    await expect(larger).toContainText(`List ${list}° to starboard`)
    await expect(larger.locator('dl').first()).toContainText(`${list}° to starboard`)
    // Nothing is cut off or runs out of its place, and the plan is as wide as the sheet.
    const cut = await larger.evaluate(sheet => [...sheet.querySelectorAll<HTMLElement>('dt, dd, h4, p, li, .hint')].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map(e => e.textContent))
    expect(cut).toEqual([])
    const [sheetBox, planBox] = [await larger.boundingBox(), await larger.locator('.dc-plan').first().boundingBox()]
    expect(planBox!.width).toBeGreaterThan(sheetBox!.width * 0.9)
    if (shots) await page.screenshot({ path: `${shots}/damage-larger-${width}x${height}.png` })
    await larger.locator('.dc-told').scrollIntoViewIfNeeded()
    if (shots) await page.screenshot({ path: `${shots}/damage-larger-${width}x${height}-lower.png` })
    await larger.getByRole('button', { name: 'Close' }).click()
  }
})
