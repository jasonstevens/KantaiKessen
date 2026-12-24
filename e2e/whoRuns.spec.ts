import { type Page, expect, test } from '@playwright/test'

/** A new war as the Allies in December 1941, the fleet run by whoever is said. */
async function openWar(page: Page, fleet: RegExp): Promise<void> {
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Allies' }).check()
  await setup.getByRole('radio', { name: fleet }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
}

/** Where each of these stands, to see that nothing moved. */
const boxes = (page: Page, ...selectors: string[]) => page.evaluate(all => all.map(selector => {
  const box = document.querySelector(selector)?.getBoundingClientRect()
  return box && [selector, ...[box.x, box.y, box.width, box.height].map(Math.round)]
}), selectors)

test('who runs the fleet is asked as the war opens, and is the same setting in both places', async ({ page }) => {
  await openWar(page, /^The staff runs it/)
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const asked = forces.getByRole('radiogroup', { name: 'Who runs the fleet' })
  const operations = forces.getByRole('group', { name: 'Left to the staff' }).getByLabel('Fleet operations')
  await expect(asked.getByRole('radio', { name: 'The staff' })).toBeChecked()
  await expect(operations).toBeChecked()
  await expect(asked).toContainText('The staff sails the fleet and flies its aircraft.')
  await expect(asked).toContainText('Left to the staff: 3 of 6')
  const before = await boxes(page, '.fleet-keys', '.fleet-keys .war-key', '.fleet-keys-more')
  await asked.getByRole('radio', { name: 'You' }).click()
  await expect(operations).not.toBeChecked()
  await expect(asked).toContainText('Warships wait in port for your orders')
  expect(await boxes(page, '.fleet-keys', '.fleet-keys .war-key', '.fleet-keys-more')).toEqual(before)
  await operations.click()
  await expect(asked.getByRole('radio', { name: 'The staff' })).toBeChecked()
  // "Left to the staff" goes to the switches, and the block stays where it was.
  await forces.evaluate(list => list.scrollTo({ top: 0 }))
  await asked.getByRole('button', { name: /^Left to the staff/ }).click()
  await expect(operations).toBeInViewport()
  expect(await boxes(page, '.fleet-keys')).toEqual(before.slice(0, 1))
  // The rail has the same two keys.
  await forces.getByRole('button', { name: 'Hide forces' }).click()
  const rail = page.locator('.fleet-keys-rail')
  await expect(rail.getByRole('radio', { name: 'Staff' })).toBeChecked()
  await rail.getByRole('radio', { name: 'You' }).click()
  await expect(rail.getByRole('radio', { name: 'You' })).toBeChecked()
})

test('forces awaiting orders are marked and counted, and the list narrows to them without its keys moving', async ({ page }) => {
  await openWar(page, /^You run it/)
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const key = forces.getByRole('button', { name: /^Awaiting orders/ })
  const count = Number(await key.locator('.count').innerText())
  expect(count).toBeGreaterThan(0)
  await expect(forces.getByRole('img', { name: 'Awaiting orders' })).toHaveCount(count)
  const before = await boxes(page, '.awaiting-key', '.fleet-keys')
  await key.click()
  await expect(key).toHaveAttribute('aria-pressed', 'true')
  await expect(forces.locator('li')).toHaveCount(count)
  expect(await boxes(page, '.awaiting-key', '.fleet-keys')).toEqual(before)
  // One of them opened says so on its card.
  await forces.locator('li button').first().click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  await expect(panel.locator('.awaiting-label')).toBeVisible()
})

test('a carrier force\'s card says that nobody flies its aircraft, and leaves them to the staff in a click', async ({ page }) => {
  await openWar(page, /^You run it/)
  const forces = page.getByRole('navigation', { name: 'Forces' })
  await forces.getByRole('button', { name: /^Task Force 8/ }).first().click()
  const panel = page.getByRole('complementary', { name: 'Task force' })
  const line = panel.locator('.air-line')
  await expect(line).toContainText('No fighters aloft. Nobody is flying its aircraft.')
  const before = await boxes(page, '.panel.framed', '.card-functions', '.air-line')
  await line.getByRole('button', { name: 'Leave them to the staff' }).click()
  await expect(line).toContainText('The staff flies its aircraft.')
  expect(await boxes(page, '.panel.framed', '.card-functions', '.air-line')).toEqual(before)
  await line.getByRole('button', { name: 'Fly them yourself' }).click()
  await expect(line).toContainText('Nobody is flying its aircraft.')
})
