import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { readData } from '../../sim/data/readData.ts'
import { TRACED } from '../chart/ships/records/index.ts'
import { type ClassEntry, plansOf, registerOf, searchFor, titleOf } from './register.ts'

const PLANS_DIR = new URL('../../../art/plans/', import.meta.url)
const plans = plansOf(readFileSync(new URL('README.md', PLANS_DIR), 'utf8'))
const data = readData()
const register = registerOf(data, plans)
const classes = register.filter((entry): entry is ClassEntry => entry.kind === 'class')
/** Each tracing in `art/plans/traced/` by its name, with the plan it was fitted to. */
const tracings = Object.fromEntries(readdirSync(new URL('traced/', PLANS_DIR)).map(file => [file.replace(/\.js$/, ''), /"file":"([^"]+)"/.exec(readFileSync(new URL(`traced/${file}`, PLANS_DIR), 'utf8'))?.[1]]))

describe('the ship gallery', () => {
  it('lists every class and every kind of small craft once', () => {
    expect(classes.map(entry => entry.id).sort()).toEqual(Object.keys(data.classes).sort())
    expect(register.filter(entry => entry.kind === 'craft').length).toBe(Object.keys(data.craft).length)
  })

  it("shows each plan in the README's table from a file that is there", () => {
    expect(plans.length).toBeGreaterThan(0)
    for (const plan of plans) expect(existsSync(new URL(plan.file, PLANS_DIR)), plan.file).toBe(true)
  })

  it('puts beside every class drawn from a tracing the plan the tracing was fitted to', () => {
    for (const entry of classes) {
      const tracing = Object.keys(tracings).find(name => TRACED[name] && TRACED[name] === TRACED[entry.id])
      if (!tracing) continue
      expect(entry.plan?.file, entry.id).toBe(tracings[tracing])
      expect(entry.picture, entry.id).toBe('plan')
    }
  })

  it('finds each plan its tracing by the name the plan is kept under', () => {
    for (const plan of plans) {
      const fitted = tracings[plan.name]
      if (fitted) expect(fitted, plan.file).toBe(plan.file)
    }
  })

  it('says which manual or collection every plan came from', () => {
    for (const plan of plans) expect(plan.manual, plan.file).toMatch(/^(ONI|FM) |^Wikimedia Commons$|^Internet Archive$|^NavTechJap$|^National Archives$|^National Archives of Australia$|^National Diet Library$|^Nationaal Archief$|^Naval History and Heritage Command$|^Photograph$|^U-boat Archive$/)
  })

  it('titles every class with "class" at most once', () => {
    for (const entry of classes) expect(titleOf(entry).match(/\bclass\b/gi)?.length ?? 0, entry.id).toBeLessThanOrEqual(1)
  })

  it("finds a class by any of her ships' names", () => {
    for (const entry of classes) {
      for (const { ship } of entry.ships) expect(searchFor(entry, ship.name), `${entry.id}: ${ship.name}`).toBeDefined()
    }
  })

  it('lists a class\'s ships in the order they commissioned', () => {
    for (const entry of classes) {
      const days = entry.ships.map(each => each.ship.commissioned)
      expect(days, entry.id).toEqual([...days].sort())
    }
  })
})
