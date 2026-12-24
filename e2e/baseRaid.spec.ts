import { type Page, expect, test } from '@playwright/test'
import { type AirBench, airBenchState } from '../src/sim/air/airBench.ts'
import { timeFromGmt } from '../src/sim/core/clock.ts'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import type { SimState } from '../src/sim/state.ts'
import { advanceSeconds } from '../src/sim/step.ts'
import { destination, distanceNmi } from '../src/sim/world/geometry.ts'
import { loadWorld } from '../src/sim/world/testWorld.ts'
import { loadWar } from './support/loadWar.ts'

/** With SHOTS set to a folder, the test leaves pictures of the raid there. */
const shots = process.env.SHOTS
const world = loadWorld()
const MIDWAY = world.data.bases.midway!.position

/** Hiryu's raid on Midway's airfield, or on the ships lying there, ordered, the island's own aircraft and no staff flying. */
function raidOnMidway(what: 'airfield' | 'ships', seed: number, nmi: number): SimState {
  const bench: AirBench = {
    name: 'Raid on Midway',
    recorded: '',
    time: timeFromGmt(1942, 6, 4, 17, 0),
    hours: 0,
    forces: [{ side: 'japan', name: 'Striking Force', position: destination(MIDWAY, 320, nmi), heading: 135, speedKnots: 0, ships: ['hiryu', 'kazagumo'] }],
    bases: [{ id: 'midway', side: 'allies' }],
    groups: [
      { home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu bomber unit', 'd3a1', 18, 'veteran'], ['Hiryu attack unit', 'b5n2', 18, 'veteran'], ['Hiryu fighter unit', 'a6m2', 9, 'veteran']] },
      { home: { baseId: 'midway' }, side: 'allies', squadrons: [['VMSB-241', 'sbd-3', 16, 'green'], ['7th Air Force detachment', 'b-17e', 17, 'trained'], ['Patrol Wings 1 and 2 detachment', 'pby-5', 20, 'trained']] },
    ],
    opening: [{ home: { shipId: 'hiryu' }, side: 'japan', squadrons: [['Hiryu bomber unit', 18], ['Hiryu attack unit', 18], ['Hiryu fighter unit', 9]], target: { baseId: 'midway', what, position: MIDWAY } }],
  }
  const state = airBenchState(world, seed, bench)
  state.squadrons = state.squadrons.filter(squadron => !squadron.name.endsWith('floatplanes'))
  for (const squadron of state.squadrons) state.airOrders.push({ home: squadron.home, cap: 0, staff: false })
  for (const id of what === 'ships' ? ['northampton', 'pensacola', 'balch', 'benham'] : []) state.ships.push({ id, side: 'allies', fuelTons: 1000, base: 'midway' })
  return state
}

const raidOf = (state: SimState): SimState['flights'][number] => state.flights.find(flight => flight.mission === 'baseAttack')!

/** Plays a war a minute at a time until a condition holds. */
function until(state: SimState, done: () => boolean): void {
  for (let minute = 0; minute < 6 * 60 && !done(); minute++) advanceSeconds(state, world, 60)
  expect(done()).toBe(true)
}

/** The first seed whose raid leaves something to see: aircraft wrecked on the field, or a ship in harbour hit. */
function aSeedThatStrikes(what: 'airfield' | 'ships', nmi: number): number {
  for (let seed = 1; seed < 20; seed++) {
    const state = raidOnMidway(what, seed, nmi)
    until(state, () => raidOf(state).attack?.ended !== undefined)
    const runs = raidOf(state).attack!.sections.flatMap(section => section.run ?? [])
    if (runs.reduce((sum, run) => sum + (run.wrecked ?? 0) + run.bombHits, 0) >= 3) return seed
  }
  throw new Error('No seed of twenty strikes anything.')
}

/** Leaves the war's alerts in the log, so nothing stops the clock under the test; those named are left as they are. */
async function quiet(page: Page, except: string[] = []): Promise<void> {
  const kinds = MESSAGE_KINDS.filter(kind => !except.includes(kind))
  await page.addInitScript(logged => localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(logged.map(kind => [kind, 'log'])) })), kinds)
}

const speed = (page: Page, name: RegExp) => page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name })

/** The chart at the moment the clock is held, closer in and further out, on the flat chart and then the globe. */
async function pictures(page: Page, prefix: string): Promise<void> {
  for (const close of await page.getByRole('button', { name: 'Close', exact: true }).all()) await close.click({ timeout: 2000 }).catch(() => undefined)
  const chart = page.locator('canvas.chart-canvas')
  const box = (await chart.boundingBox())!
  for (const projection of ['Mercator', 'Globe']) {
    if (projection === 'Globe') {
      await page.getByRole('button', { name: 'Globe' }).click()
      await page.waitForTimeout(1500)
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    for (let turn = 0; turn < 3; turn++) await page.mouse.wheel(0, -300)
    await page.waitForTimeout(800)
    await chart.screenshot({ path: `${prefix}-${projection}-in.png` })
    for (let turn = 0; turn < 2; turn++) await page.mouse.wheel(0, -300)
    await page.waitForTimeout(800)
    await chart.screenshot({ path: `${prefix}-${projection}-closest.png` })
    for (let turn = 0; turn < 5; turn++) await page.mouse.wheel(0, 300)
    await page.waitForTimeout(800)
    await chart.screenshot({ path: `${prefix}-${projection}-watched.png` })
    for (let turn = 0; turn < 6; turn++) await page.mouse.wheel(0, 300)
    await page.waitForTimeout(800)
    await chart.screenshot({ path: `${prefix}-${projection}-out.png` })
    for (let turn = 0; turn < 6; turn++) await page.mouse.wheel(0, -300)
    await page.waitForTimeout(800)
  }
}

test('a raid on an airfield is watched from its carrier, its sections counted in over the field', async ({ page }) => {
  test.setTimeout(420_000)
  const state = raidOnMidway('airfield', aSeedThatStrikes('airfield', 90), 90)
  state.human = 'japan'
  until(state, () => raidOf(state).phase === 'outbound')
  await quiet(page)
  await loadWar(page, state, 'japan', 'Raid on Midway')
  await page.getByRole('navigation', { name: 'Forces' }).getByRole('button', { name: /^Striking Force/ }).click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await panel.getByRole('group', { name: 'Functions' }).getByRole('button', { name: 'Air operations' }).click()
  const air = panel.getByRole('region', { name: 'Air operations' }).last()
  await speed(page, /^10 min/).click()
  await air.getByRole('button', { name: 'Watch' }).click()
  const bar = page.locator('.strike-watch')
  await expect(bar).toContainText('Hiryu strike')
  // A minute a second on its way, then ten seconds a second within thirty miles of the field.
  await expect(speed(page, /^1 min/)).toHaveAttribute('aria-pressed', 'true')
  await expect(speed(page, /^10 s/)).toHaveAttribute('aria-pressed', 'true', { timeout: 90_000 })
  await expect(bar).toContainText(/[4-9] of \d+ sections in: \d+ aircraft claimed on the ground, \d+ lost to flak/, { timeout: 90_000 })
  if (!shots) return
  await page.getByRole('button', { name: 'Stop watching' }).click()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await pictures(page, `${shots}/raid-field`)
})

test('a raid on ships in harbour is watched from its alert at the base it falls on', async ({ page }) => {
  test.setTimeout(420_000)
  const state = raidOnMidway('ships', aSeedThatStrikes('ships', 160), 160)
  state.human = 'allies'
  // Just short of the island's radar, which finds a formation at about 126 miles.
  until(state, () => raidOf(state).phase === 'outbound' && distanceNmi(raidOf(state).position, MIDWAY) < 132)
  expect(raidOf(state).detected).toBeUndefined()
  await quiet(page, ['airRaidDetected'])
  await loadWar(page, state, 'allies', 'Raid on the harbour at Midway')
  await speed(page, /^1 min/).click()
  const alert = page.getByRole('alert').filter({ hasText: /raid/i }).first()
  await alert.getByRole('button', { name: 'Watch' }).click({ timeout: 90_000 })
  const bar = page.locator('.strike-watch')
  await expect(bar).toContainText(/Raid, about \d+ aircraft/)
  await speed(page, /^1 min/).click()
  await expect(bar).toContainText(/nmi from Midway/)
  // The carrier's second deckload comes in behind the first: a raid of its own, whose alert stops the clock again.
  const second = page.getByRole('alert').filter({ hasText: /Air raid coming in: .* found by radar/ }).nth(1)
  await second.getByRole('button', { name: 'Dismiss', exact: true }).click({ timeout: 90_000 })
  await speed(page, /^1 min/).click()
  await expect(bar).toContainText(/attacking the ships at Midway, [4-9] of \d+ sections in: \d+ hits?, \d+ shot down/, { timeout: 240_000 })
  if (!shots) return
  await page.getByRole('button', { name: 'Stop watching' }).click()
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  await pictures(page, `${shots}/raid-harbour`)
})
