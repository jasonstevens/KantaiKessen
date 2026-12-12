import { type Page, expect } from '@playwright/test'
import type { SimState } from '../../src/sim/state.ts'
import type { Side } from '../../src/sim/unit/taskForce.ts'

/** Puts a war among the saved games, as a save of it would be, and loads it from the setup screen. */
export async function loadWar(page: Page, state: SimState, side: Side, name: string): Promise<void> {
  await page.goto('/')
  await page.evaluate(
    ({ saved, savedSide, savedName }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('kantai-kessen', 1)
        request.onupgradeneeded = () => {
          request.result.createObjectStore('saveSummaries', { keyPath: 'name' })
          request.result.createObjectStore('saveStates')
        }
        request.onerror = () => reject(new Error('The saved games could not be opened.'))
        request.onsuccess = () => {
          const transaction = request.result.transaction(['saveSummaries', 'saveStates'], 'readwrite')
          transaction.objectStore('saveSummaries').put({ name: savedName, side: savedSide, startTime: saved.startTime, warTime: saved.time, savedAt: Date.now() })
          transaction.objectStore('saveStates').put(saved, savedName)
          transaction.oncomplete = () => resolve()
          transaction.onerror = () => reject(new Error('The save could not be written.'))
        }
      }),
    { saved: state, savedSide: side, savedName: name },
  )
  await page.reload()
  await page.getByRole('tab', { name: 'Saved games' }).click()
  await page.getByRole('tabpanel', { name: 'Saved games' }).getByRole('row').filter({ hasText: name }).getByRole('button', { name: 'Load' }).click()
  await expect(page.locator('.clock')).toBeVisible()
}
