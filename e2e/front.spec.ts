import { expect, test } from '@playwright/test'

/** With SHOTS set to a folder, the test leaves a picture of the front page on each photo it visits there. */
const shots = process.env.SHOTS

test('the front page shows a photo with its caption, and a date under it goes to another', async ({ page }) => {
  await page.goto('/')
  const reel = page.getByRole('region', { name: 'Photograph' })
  // It opens on Majuro beach.
  await expect(reel).toContainText('Sailors ashore at Majuro Atoll')
  await expect(reel.getByRole('button', { name: 'Sailors ashore at Majuro, May 1944' })).toHaveAttribute('aria-current', 'true')
  const box = await reel.boundingBox()
  if (shots) await page.screenshot({ path: `${shots}/front-majuro-beach.png` })

  await reel.getByRole('button', { name: 'Yamato on trials, Oct 1941' }).click()
  await expect(reel).toContainText('Battleship Yamato running trials off Bungo Strait')
  await expect(reel).not.toContainText('Majuro')
  // The caption's box keeps its size whatever it says.
  expect(await reel.boundingBox()).toEqual(box)
  if (shots) {
    await page.waitForTimeout(1800)
    await page.screenshot({ path: `${shots}/front-yamato.png` })
  }

  // "Continue" keeps its place with no save to continue, and the menu's slot keeps its size whatever it shows.
  await expect(page.getByRole('button', { name: /^Continue/ })).toBeDisabled()
  const slot = await page.getByRole('tabpanel', { name: 'New war' }).boundingBox()
  await page.getByRole('tab', { name: 'Saved games' }).click()
  await expect(page.getByRole('tabpanel', { name: 'Saved games' })).toContainText('No saved games yet.')
  expect(await page.getByRole('tabpanel', { name: 'Saved games' }).boundingBox()).toEqual(slot)
  await page.getByRole('tab', { name: 'Ship gallery' }).click()
  expect(await page.getByRole('tabpanel', { name: 'Ship gallery' }).boundingBox()).toEqual(slot)

  if (shots) {
    for (const [name, id] of [['Repulse leaves Singapore, Dec 1941', 'repulse'], ['Musashi and Yamato at Truk, 1943', 'truk'], ['Through the palms, Majuro, May 1944', 'majuro-palms'], ['Line ahead into Lingayen Gulf, Jan 1945', 'lingayen']]) {
      await reel.getByRole('button', { name }).click()
      await page.waitForTimeout(1800)
      await page.screenshot({ path: `${shots}/front-${id}.png` })
    }
  }
})
