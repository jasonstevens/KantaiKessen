import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { TASK_FORCE_FUNCTIONS } from '../panels/TaskForcePanel.tsx'
import { GLOSSARY } from './glossary.ts'
import { MANUAL_CONTENT } from './manual/content.tsx'
import { MANUAL_PAGES, MANUAL_PAGE_IDS } from './manual/pages.ts'

/** Every `data-guide` name the interface gives a control, read from its source. */
function guideNames(): Set<string> {
  const names = new Set<string>(TASK_FORCE_FUNCTIONS.map(name => `function-${name}`))
  const walk = (directory: string): void => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name)
      if (entry.isDirectory()) walk(path)
      else if (entry.name.endsWith('.tsx')) {
        for (const match of readFileSync(path, 'utf8').matchAll(/(?:data-guide|guide)="([^"]+)"/g)) names.add(match[1]!)
      }
    }
  }
  walk('src/ui')
  return names
}

describe('the Field Manual', () => {
  it('has a summary for every page', () => {
    for (const id of MANUAL_PAGE_IDS) expect(MANUAL_PAGES[id].summary.length, id).toBeGreaterThan(20)
  })

  it('points only at controls the interface has', () => {
    const names = guideNames()
    for (const [id, content] of Object.entries(MANUAL_CONTENT)) {
      for (const item of content.showMe ?? []) expect(names.has(item.guide), `${id}: ${item.guide}`).toBe(true)
    }
  })

  it('links only to its own pages', () => {
    for (const content of Object.values(MANUAL_CONTENT)) for (const other of content.related ?? []) expect(MANUAL_PAGE_IDS).toContain(other)
    for (const term of Object.values(GLOSSARY)) expect(MANUAL_PAGE_IDS).toContain(term.page)
  })

  it('states every figure with a value', () => {
    for (const [id, content] of Object.entries(MANUAL_CONTENT)) {
      for (const number of content.numbers?.() ?? []) expect(number.value, `${id}: ${number.label}`).not.toMatch(/NaN|undefined/)
    }
  })
})

describe('the keys', () => {
  it('are tested only through the one list, except Enter in a field', () => {
    const walk = (directory: string): string[] =>
      readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const path = join(directory, entry.name)
        if (entry.isDirectory()) return walk(path)
        return /\.tsx?$/.test(entry.name) && !entry.name.endsWith('.test.ts') ? [path] : []
      })
    for (const path of walk('src/ui')) {
      for (const match of readFileSync(path, 'utf8').matchAll(/event\.key\s*[!=]==\s*'([^']+)'/g)) expect(match[1], path).toBe('Enter')
    }
  })
})

describe('a disabled control', () => {
  it('says why in its tooltip', () => {
    const walk = (directory: string): string[] =>
      readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        const path = join(directory, entry.name)
        if (entry.isDirectory()) return walk(path)
        return entry.name.endsWith('.tsx') ? [path] : []
      })
    for (const path of walk('src/ui')) {
      const lines = readFileSync(path, 'utf8').split('\n')
      lines.forEach((line, index) => {
        if (!/\sdisabled=\{/.test(line)) return
        // The fighter patrol's field gives its reason on its label, the line above.
        const near = `${lines[index - 6] ?? ''}${lines[index - 5] ?? ''}${lines[index - 4] ?? ''}${line}`
        expect(/whyTip\(|why:/.test(line) || (/air-cap/.test(near) && /whyTip\(/.test(near)), `${path}:${index + 1}`).toBe(true)
      })
    }
  })
})
