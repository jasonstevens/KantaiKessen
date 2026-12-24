import { type Page, expect, test } from '@playwright/test'

const top = (page: Page, selector: string): Promise<number> => page.evaluate(each => Math.round(document.querySelector(each)!.getBoundingClientRect().top), selector)

test('the side\'s bases are listed together, narrowed by keys that stay put, and any base is found by name', async ({ page }) => {
  await page.goto('/')
  const setup = page.getByRole('form', { name: 'New war' })
  await setup.getByRole('radio', { name: /^After Pearl Harbor/ }).check()
  await setup.getByRole('radio', { name: 'Allies' }).check()
  await setup.getByRole('button', { name: 'Start' }).click()
  await expect(page.locator('.clock')).toBeVisible()
  const forces = page.getByRole('navigation', { name: 'Forces' })
  const bases = page.locator('details.forces-bases')
  const heading = bases.locator('summary')
  const pinned = await top(page, '.fleet-keys')
  const count = Number(await heading.locator('.count').innerText())
  expect(count).toBeGreaterThan(100)

  // Closed until it is opened.
  await expect(bases.locator('li')).toHaveCount(0)
  await heading.click()
  await expect(bases.locator('li')).toHaveCount(count)
  await heading.evaluate(element => element.scrollIntoView())
  const keys = await top(page, '.bases-keys')
  for (const name of ['Running short', 'Troops', 'Transports', 'All']) {
    const key = bases.getByRole('button', { name: new RegExp(`^${name} \\d+$`) })
    await key.click()
    await expect(key).toHaveAttribute('aria-pressed', 'true')
    await expect(bases.locator('li')).toHaveCount(Number(await key.locator('b').innerText()))
    expect(await top(page, '.bases-keys')).toBe(keys)
  }
  // The whole list scrolls under the block at its foot, which stays.
  for (const at of [0, 2000, 6000]) {
    await forces.evaluate((list, to) => list.scrollTo({ top: to }), at)
    expect(await top(page, '.fleet-keys')).toBe(pinned)
  }

  // A base with neither ships nor aircraft is found, and opens.
  const search = forces.getByLabel('Search forces')
  await search.fill('tulagi')
  await expect(bases.locator('li')).toHaveCount(1)
  await bases.locator('li button').click()
  await expect(page.getByRole('complementary', { name: 'Base' })).toContainText('Tulagi')
  await search.fill('truk')
  await expect(forces.getByRole('group', { name: 'Enemy bases' }).locator('li')).toContainText(['Held by the enemy'])
  await search.press('Escape')
  await expect(forces.getByRole('group', { name: 'Enemy bases' })).toHaveCount(0)
})
