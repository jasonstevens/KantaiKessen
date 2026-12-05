/**
 * Draws the game's seal, 艦隊決戰 cut into a vermilion stamp, and writes `public/logo/seal.png` and `public/favicon.png`:
 *
 *   node scripts/buildLogo.ts <path to chongxi_seal.otf>
 *
 * The characters are in seal script from Chongxi Small Seal (崇羲篆體, Academia Sinica), which is under Creative
 * Commons Attribution-NoDerivatives 3.0 Taiwan or later: used as it is, at its own line weight, with credit
 * (`doc/data/sources.md`). The font is not kept in the repo. The stamp reads as a seal does, down the right column and
 * then the left. Its rough edge and the specks in its ink are drawn by the script, the same each run. Runs in a
 * browser (Playwright's) for its text and filters.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'

const SIZE = 512
const ICON = 96
const source = process.argv[2]
if (!source) throw new Error('Give the path to chongxi_seal.otf')
const font = readFileSync(source).toString('base64')

const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: SIZE + 80, height: SIZE + 80 } })
await page.setContent(`<!doctype html>
<style>
  @font-face { font-family: Seal; src: url(data:font/otf;base64,${font}); }
  html, body { margin: 0; background: transparent; }
  .stage { width: ${SIZE}px; height: ${SIZE}px; display: grid; place-items: center; }
  .seal { width: ${SIZE - 36}px; height: ${SIZE - 36}px; box-sizing: border-box; padding: 20px 14px; border-radius: 9%; background: #c8392b; color: #f6efe2;
    display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; direction: rtl; place-items: center; font: 216px/1 Seal; filter: url(#stamp); }
</style>
<svg width="0" height="0" style="position: absolute">
  <filter id="stamp" x="-10%" y="-10%" width="120%" height="120%">
    <feTurbulence type="fractalNoise" baseFrequency="0.014" numOctaves="2" seed="4" result="wobble" />
    <feDisplacementMap in="SourceGraphic" in2="wobble" scale="18" result="rough" />
    <feTurbulence type="fractalNoise" baseFrequency="0.36" numOctaves="2" seed="9" result="grain" />
    <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -14 11.3" result="specks" />
    <feComposite in="rough" in2="specks" operator="in" />
  </filter>
</svg>
<div class="stage"><div class="seal"><span>艦</span><span>決</span><span>隊</span><span>戰</span></div></div>`)
await page.evaluate(`document.fonts.load('216px Seal', '艦隊決戰').then(() => document.fonts.ready)`)
const seal = await page.locator('.stage').screenshot({ omitBackground: true })
const out = join(import.meta.dirname, '../public')
mkdirSync(join(out, 'logo'), { recursive: true })
writeFileSync(join(out, 'logo/seal.png'), seal)

// The tab's icon: the same picture, smaller.
await page.setViewportSize({ width: ICON, height: ICON })
await page.setContent(`<body style="margin: 0; background: transparent"><img width="${ICON}" height="${ICON}" src="data:image/png;base64,${seal.toString('base64')}">`)
writeFileSync(join(out, 'favicon.png'), await page.locator('img').screenshot({ omitBackground: true }))
await browser.close()
console.log('public/logo/seal.png and public/favicon.png written')
