import { type Page, expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'
import { initialCamera, project } from '../src/ui/chart/projection.ts'
import { formatZoom } from '../src/ui/chart/scaleBar.ts'

/**
 * Starts a war on the globe, the clock held, nothing the war reports stopping it; WebGL's contexts are kept for a test
 * to lose. It starts on the flat chart, as `playwright.config.ts` has the tests do, and turns to the globe, so the
 * globe shows the western Pacific as the flat chart opens on it, Asia, the Indies and Australia across it.
 */
async function startOnGlobe(page: Page): Promise<void> {
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
    const contexts: unknown[] = []
    ;(window as unknown as { webglContexts: unknown[] }).webglContexts = contexts
    const prototype = HTMLCanvasElement.prototype
    const getContext = Object.getOwnPropertyDescriptor(prototype, 'getContext')!.value as (this: HTMLCanvasElement, ...args: unknown[]) => unknown
    Object.defineProperty(prototype, 'getContext', {
      configurable: true,
      writable: true,
      value(this: HTMLCanvasElement, ...args: unknown[]) {
        const context = getContext.apply(this, args)
        if (args[0] === 'webgl2' && context) contexts.push(context)
        return context
      },
    })
  }, MESSAGE_KINDS)
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Allies' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await stop.click()
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  const globe = page.getByRole('button', { name: 'Globe' })
  await globe.click()
  await expect(globe).toHaveAttribute('aria-pressed', 'true')
  // The morph takes under a second.
  await page.waitForTimeout(1500)
}

/**
 * What the middle of the chart shows, after the next paint: how many colours it has (a few for flat colour, many for
 * the relief), how much its pixels differ from their neighbours (its detail), and a fingerprint of them.
 */
function middleOfChart(page: Page): Promise<{ colours: number; detail: number; print: number }> {
  return page.locator('canvas.chart-canvas').evaluate(async element => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const chart = element as HTMLCanvasElement
    const side = 400
    const copy = document.createElement('canvas')
    copy.width = side
    copy.height = side
    const context = copy.getContext('2d')!
    context.drawImage(chart, (chart.width - side) / 2, (chart.height - side) / 2, side, side, 0, 0, side, side)
    const { data } = context.getImageData(0, 0, side, side)
    const colours = new Set<number>()
    let detail = 0
    let print = 0
    for (let at = 0; at < data.length; at += 4) {
      colours.add((data[at]! << 16) | (data[at + 1]! << 8) | data[at + 2]!)
      if ((at / 4) % side > 0) detail += Math.abs(data[at]! - data[at - 4]!) + Math.abs(data[at + 1]! - data[at - 3]!) + Math.abs(data[at + 2]! - data[at - 2]!)
      print = (print * 31 + data[at]! + data[at + 1]! * 7 + data[at + 2]! * 13) % 1000000007
    }
    return { colours: colours.size, detail: detail / (side * side), print }
  })
}

test('the globe\'s terrain is as fine while it is dragged as when it is still', async ({ page }) => {
  await startOnGlobe(page)
  await expect(page.getByRole('alert').filter({ hasText: 'WebGL' })).toHaveCount(0)
  const box = (await page.locator('canvas.chart-canvas').boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const before = await middleOfChart(page)

  // Pressed and moved, not let go, and read at the next paint, long before the globe has been still for a moment.
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let step = 1; step <= 5; step++) await page.mouse.move(x + step * 24, y + step * 8)
  const dragging = await middleOfChart(page)
  // Held there, still, for longer than any settling could take.
  await page.waitForTimeout(1000)
  const still = await middleOfChart(page)
  await page.mouse.up()

  expect(dragging.print).not.toBe(before.print)
  // The relief, not flat colour.
  expect(still.colours).toBeGreaterThan(20000)
  expect(dragging.colours).toBeGreaterThan(still.colours * 0.95)
  expect(dragging.detail).toBeGreaterThan(still.detail * 0.95)
  expect(dragging.print).toBe(still.print)
})

test('the globe\'s terrain comes back when WebGL is lost and given back', async ({ page }) => {
  await startOnGlobe(page)
  const shown = await middleOfChart(page)
  expect(shown.colours).toBeGreaterThan(20000)
  // The extension is taken while the context is whole: a lost one gives none.
  const lose = (which: 'loseContext' | 'restoreContext') => page.evaluate(call => {
    const holder = window as unknown as { webglContexts: WebGL2RenderingContext[]; loseExtensions?: WEBGL_lose_context[] }
    holder.loseExtensions ??= holder.webglContexts.map(context => context.getExtension('WEBGL_lose_context')!)
    for (const extension of holder.loseExtensions) extension[call]()
  }, which)

  await lose('loseContext')
  // Drawn again without it: flat colour.
  await page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Weather' }).click()
  await expect.poll(async () => (await middleOfChart(page)).colours).toBeLessThan(shown.colours / 2)
  await page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Weather' }).click()
  await lose('restoreContext')
  await expect.poll(async () => (await middleOfChart(page)).print).toBe(shown.print)
})

test('the terrain stays through the morph between the globe and Mercator', async ({ page }) => {
  await startOnGlobe(page)
  await page.getByRole('button', { name: 'Mercator' }).click()
  // Mid-morph, which takes under a second.
  await page.waitForTimeout(250)
  const morphing = await middleOfChart(page)
  expect(morphing.colours).toBeGreaterThan(20000)
})

/** A band of the chart's canvas, from `left` to `right` of its width and the middle of its height: how bright it is, and how much of it is land's colour. */
function band(page: Page, left: number, right: number): Promise<{ brightness: number; land: number }> {
  return page.locator('canvas.chart-canvas').evaluate(async (element, [from, to]) => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    const chart = element as HTMLCanvasElement
    const x = Math.round(chart.width * from!)
    const y = Math.round(chart.height * 0.3)
    const width = Math.round(chart.width * (to! - from!))
    const height = Math.round(chart.height * 0.4)
    const copy = document.createElement('canvas')
    copy.width = width
    copy.height = height
    const context = copy.getContext('2d')!
    context.drawImage(chart, x, y, width, height, 0, 0, width, height)
    const { data } = context.getImageData(0, 0, width, height)
    let brightness = 0
    let land = 0
    for (let at = 0; at < data.length; at += 4) {
      brightness += data[at]! + data[at + 1]! + data[at + 2]!
      // The land's relief is green and tan, the sea blue.
      if (data[at]! > data[at + 2]! + 15) land++
    }
    return { brightness: brightness / (data.length / 4) / 3, land: land / (data.length / 4) }
  }, [left, right])
}

async function weatherOff(page: Page): Promise<void> {
  const weather = page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Weather' })
  if ((await weather.getAttribute('aria-pressed')) === 'true') await weather.click()
  await expect(weather).toHaveAttribute('aria-pressed', 'false')
}

test('the globe\'s land is there while it is dragged', async ({ page }) => {
  await startOnGlobe(page)
  await weatherOff(page)
  const still = await band(page, 0.1, 0.9)
  // Asia, the Indies and Australia lie across the globe as it opens.
  expect(still.land).toBeGreaterThan(0.05)
  const box = (await page.locator('canvas.chart-canvas').boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let step = 1; step <= 5; step++) await page.mouse.move(x + step * 6, y + step * 2)
  const dragging = await band(page, 0.1, 0.9)
  await page.mouse.up()
  expect(dragging.land).toBeGreaterThan(still.land * 0.8)
})

test('the night darkens the side of the globe the sun has set on', async ({ page }) => {
  await startOnGlobe(page)
  await weatherOff(page)
  // At midnight GMT the sun is over the date line, and the Pacific, east on the globe as it opens, is in the day.
  const west = () => band(page, 0.1, 0.3)
  const east = () => band(page, 0.7, 0.9)
  const midnight = { west: await west(), east: await east() }
  // Run on to the late morning GMT, when the sun has set over the Pacific and not yet over India and the Indies to the
  // west. Asked for at 08:00 or 09:00, as the war runs on some hours before "Stop" takes: by 12:30 GMT the sun is
  // setting over India, and a stop that late darkened the west and failed the test.
  await page.getByRole('group', { name: 'Time compression' }).getByRole('button', { name: '1 hr a second', exact: true }).click()
  await expect(page.locator('.clock')).toContainText(/ 0[89]:\d\d GMT/, { timeout: 30_000 })
  await page.getByRole('button', { name: 'Stop', exact: true }).click()
  const noon = { west: await west(), east: await east() }
  expect(noon.east.brightness).toBeLessThan(midnight.east.brightness * 0.8)
  // India was at its dawn at midnight GMT, so the west is if anything brighter by now, the more so for the day's searches.
  expect(noon.west.brightness).toBeGreaterThan(midnight.west.brightness * 0.95)
})

/** The latitude and longitude in a readout such as "07°27′N 151°51′E", east positive and west past 180. */
function readoutPlace(text: string): { lat: number; lon: number } {
  const match = /(\d+)°(\d+)′(?:\d+″)?([NS])\s+(\d+)°(\d+)′(?:\d+″)?([EW])/.exec(text)!
  const lat = (Number(match[1]) + Number(match[2]) / 60) * (match[3] === 'N' ? 1 : -1)
  const lon = Number(match[4]) + Number(match[5]) / 60
  return { lat, lon: match[6] === 'E' ? lon : 360 - lon }
}

test.describe('a fresh visit', () => {
  // Nothing remembered: the forces list is kept open, as the user's own view had it, and the war's reports left in the log.
  test.use({ storageState: { cookies: [], origins: [] } })

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    test(`opens on the globe, framed on the western and central Pacific, with the weather on, at ${viewport.width} by ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport)
      await page.addInitScript(kinds => {
        if (localStorage.getItem('kantai-kessen.forces') === null) localStorage.setItem('kantai-kessen.forces', 'pinned')
        if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
      }, MESSAGE_KINDS)
      await page.goto('/')
      await page.getByRole('form', { name: 'New war' }).getByRole('button', { name: 'Start' }).click()
      await expect(page.locator('.clock')).toBeVisible()
      await page.getByRole('button', { name: 'Stop', exact: true }).click()
      await expect(page.getByRole('button', { name: 'Globe' })).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('group', { name: 'Layers' }).getByRole('button', { name: 'Weather' })).toHaveAttribute('aria-pressed', 'true')

      const box = (await page.locator('canvas.chart-canvas').boundingBox())!
      const size = { width: box.width, height: box.height }
      const camera = initialCamera(size, true, 204)
      await expect(page.locator('.chart-zoom')).toHaveText(`Zoom ${formatZoom(camera.scale)}`)
      // Manila Bay just right of the open list, Truk near the middle of what it leaves clear, Pearl Harbor near the right
      // edge, Kure near the top and Darwin near the bottom: each read back from the chart where it is drawn.
      const places = { manila: { lat: 14.5, lon: 120.9 }, truk: { lat: 7.45, lon: 151.85 }, pearl: { lat: 21.35, lon: -157.95 }, kure: { lat: 34.24, lon: 132.55 }, darwin: { lat: -12.46, lon: 130.84 } }
      const at = Object.fromEntries(Object.entries(places).map(([name, place]) => [name, project({ camera, size, blend: 1 }, place)!]))
      expect(at.manila!.x).toBeGreaterThan(204)
      expect(at.manila!.x).toBeLessThan(204 + (size.width - 204) * 0.15)
      expect(at.pearl!.x).toBeGreaterThan(size.width * 0.85)
      expect(at.kure!.y).toBeLessThan(size.height * 0.15)
      expect(at.darwin!.y).toBeGreaterThan(size.height * 0.8)
      for (const [name, point] of Object.entries(at)) {
        await page.mouse.move(box.x + point.x, box.y + point.y)
        const read = readoutPlace((await page.locator('.chart-readout').textContent())!)
        const place = places[name as keyof typeof places]
        expect(Math.abs(read.lat - place.lat), name).toBeLessThan(0.3)
        expect(Math.abs(read.lon - (place.lon < 0 ? place.lon + 360 : place.lon)), name).toBeLessThan(0.3)
      }
    })
  }
})
