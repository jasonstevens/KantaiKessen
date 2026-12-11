import { type Page, expect, test } from '@playwright/test'
import { MESSAGE_KINDS } from '../src/sim/detect/messages.ts'

/** Starts a war on the globe, the clock held, nothing the war reports stopping it; WebGL's contexts are kept for a test to lose. */
async function startOnGlobe(page: Page): Promise<void> {
  await page.addInitScript(kinds => {
    if (localStorage.getItem('kantai-kessen.alerts') === null) localStorage.setItem('kantai-kessen.alerts', JSON.stringify({ own: Object.fromEntries(kinds.map(kind => [kind, 'log'])) }))
    localStorage.setItem('kantai-kessen.projection', 'globe')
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
  await setup.getByLabel('Start date').selectOption('1941-12-08')
  await setup.getByLabel('Side').selectOption('allies')
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  const stop = page.getByRole('button', { name: 'Stop', exact: true })
  await stop.click()
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('button', { name: 'Globe' })).toHaveAttribute('aria-pressed', 'true')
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
