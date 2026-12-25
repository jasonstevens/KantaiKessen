import { expect, test } from '@playwright/test'

test('the ship gallery shows a class beside her plan, finds her by a ship, and closes to the setup screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('tab', { name: 'Ship gallery' }).click()
  await page.getByRole('button', { name: 'Open the ship gallery' }).click()
  const index = page.getByRole('navigation', { name: 'Classes' })

  // A ship's name finds her class.
  await index.getByLabel('Search classes and ships').fill('Mutsu')
  await index.getByRole('button', { name: /^Nagato class/ }).click()
  await expect(index.getByRole('button', { name: /^Nagato class/ })).toContainText('includes Mutsu')
  const entry = page.getByRole('article', { name: 'Nagato class' })
  await expect(entry.getByRole('img', { name: /as held by the National Diet Library/ })).toBeVisible()
  await expect(entry.getByRole('img', { name: /as the game draws her/ })).toBeVisible()
  await expect(entry).toContainText('Traced from the plan')
  await expect(entry.getByRole('row', { name: /^Mutsu/ })).toContainText('Magazine explosion at Hashirajima')
  await expect(entry.getByRole('row', { name: /^Main/ })).toContainText('41 cm/45 3rd Year Type')

  // The wipe lays her on the plan where the tracer fitted it.
  await entry.getByRole('button', { name: 'Wipe' }).click()
  await expect(entry.getByRole('img', { name: /laid on the plan/ })).toBeVisible()
  await entry.getByLabel('Wipe between the plan and the render').fill('20')

  // A class whose fit changed in the war shows each fit beside its own plan.
  await index.getByLabel('Search classes and ships').fill('Musashi')
  await index.getByRole('button', { name: /^Yamato class/ }).click()
  const yamato = page.getByRole('article', { name: 'Yamato class' })
  await yamato.getByRole('group', { name: 'Fit' }).getByRole('button', { name: 'February to November 1944' }).click()
  await expect(yamato.getByRole('img', { name: /as the game draws her/ })).toBeVisible()
  await expect(yamato).toContainText('as Musashi was at her loss on 24 October 1944')

  // A fit that is a class of its own, as a ship was rebuilt, has its own entry and plan.
  await index.getByLabel('Search classes and ships').fill('Pennsylvania (1943)')
  await index.getByRole('button', { name: /^Pennsylvania \(1943\)/ }).click()
  const pennsylvania = page.getByRole('article', { name: 'Pennsylvania (1943)' })
  await expect(pennsylvania.getByRole('img', { name: /as drawn in Wikimedia Commons/ })).toBeVisible()
  await expect(pennsylvania).toContainText('as rebuilt in 1942-43')

  // A class with no plan says so, and small craft have their own entries.
  await index.getByLabel('Search classes and ships').fill('')
  await page.getByLabel('Type').selectOption('craft')
  await index.getByRole('button').first().click()
  await expect(page.getByRole('article')).toContainText('drawn on the chart as a flotilla')

  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByRole('form', { name: 'New war' })).toBeVisible()
})

test('the ship gallery opens over a war from the top bar, and closes back to it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('form', { name: 'New war' }).getByRole('button', { name: 'Start' }).click()
  const clock = page.locator('.clock')
  await expect(clock).toBeVisible()
  await page.getByRole('button', { name: 'Ship gallery' }).click()
  const gallery = page.getByRole('dialog', { name: 'Ship gallery' })
  await expect(gallery.getByRole('navigation', { name: 'Classes' }).getByRole('button').first()).toBeVisible()
  await gallery.getByRole('button', { name: 'Close' }).click()
  await expect(gallery).toBeHidden()
  await expect(clock).toBeVisible()
})
