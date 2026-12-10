/**
 * Pictures of a class as the ship gallery draws her, to check a record by (`art/plans/README.md`, "Writing a full
 * tracing"), from a dev server already running (`npm run dev`):
 *
 *   node scripts/shipShot.ts <class or ship> [--port n] [--marked]
 *
 * Writes three pictures to `art/plans/patches/` (not committed), named by what was searched for: `-render.png`, the
 * gallery's drawing at the size it is shown, where whatever is too fine to be seen is lost (a grating's bars drawn
 * thinner than a pixel); `-close.png`, the same drawn three times as finely, to see each part; and `-wipe.png`, the
 * drawing laid half over the plan with the gallery's Wipe. `--marked` marks on all three where she departs from her
 * plan (the gallery's "Departures from the plan").
 */
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const args = process.argv.slice(2)
const at = args.indexOf('--port')
const port = at < 0 ? '5173' : args.splice(at, 2)[1]!
const marking = args.indexOf('--marked')
const marked = marking >= 0
if (marked) args.splice(marking, 1)
const search = args[0]
if (!search) throw new Error('usage: node scripts/shipShot.ts <class or ship> [--port n]')
const folder = join(import.meta.dirname, '..', 'art/plans/patches')
mkdirSync(folder, { recursive: true })
const out = join(folder, search.toLowerCase().replace(/[^a-z0-9]+/g, '-'))

const browser = await chromium.launch()
for (const [scale, suffix] of [[1, 'render'], [3, 'close']] as const) {
  const page = await browser.newPage({ viewport: { width: 1800, height: 1300 }, deviceScaleFactor: scale })
  await page.goto(`http://localhost:${port}/`)
  await page.getByRole('button', { name: 'Open the ship gallery' }).click()
  await page.getByRole('searchbox', { name: 'Search classes and ships' }).fill(search)
  await page.getByRole('navigation', { name: 'Classes' }).getByRole('button').first().click()
  const render = page.getByRole('img', { name: /as the game draws her/ })
  await render.waitFor()
  if (marked) await page.getByRole('button', { name: /Departures from the plan/ }).click()
  await page.waitForTimeout(1500)
  await render.screenshot({ path: `${out}-${suffix}.png` })
  if (suffix === 'render') {
    await page.getByRole('button', { name: 'Wipe' }).click()
    const laid = page.getByRole('img', { name: /laid on the plan/ })
    await laid.waitFor()
    await page.getByRole('slider', { name: 'Wipe between the plan and the render' }).fill('50')
    await page.waitForTimeout(1500)
    await laid.screenshot({ path: `${out}-wipe.png` })
  }
  await page.close()
}
await browser.close()
console.log(`${out}-render.png, -close.png, -wipe.png`)
