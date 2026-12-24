import { describe, expect, it } from 'vitest'
import type { BaseView, SquadronView } from '../../sim/view.ts'
import { BASE_KEYS, type BaseRow, baseRow, baseWords, rowsFor } from './ownBases.ts'

const stocks = (oilTons: number, suppliesTons: number, usedDaily: number, roomOilTons = 1000) => ({ oilTons, suppliesTons, roomOilTons, roomSuppliesTons: 1000, usedDaily })
const base = (over: Partial<BaseView>): BaseView => ({ id: 'a', name: 'A', side: 'allies', garrison: [], shipping: [], ...over }) as BaseView
const row = (name: string, over: Partial<BaseRow> = {}): BaseRow => ({ id: name, name, men: 0, lift: 0, aircraft: 0, ...over })
const words = (each: BaseRow): string => baseWords(each).map(({ text }) => text).join(' · ')

describe('a base\'s row', () => {
  it('reckons each figure from the view', () => {
    const lae = baseRow(base({
      id: 'lae',
      stocks: stocks(249, 290, 8),
      home: { oilTons: 0, suppliesTons: 2 },
      garrison: [{ men: 1200 }, { men: 34 }] as BaseView['garrison'],
      shipping: [{ count: 3, troops: 1500 }, { count: 2, troops: 0 }] as BaseView['shipping'],
    }), [{ home: { baseId: 'lae' }, strength: 18 }, { home: { baseId: 'rabaul' }, strength: 30 }, { home: { shipId: 'enterprise' }, strength: 30 }] as SquadronView[])
    expect(lae).toEqual({ id: 'lae', name: 'A', oilPercent: 24, suppliesDays: 29, men: 1234, lift: 4500, aircraft: 18 })
    expect(baseWords(lae)).toEqual([
      { text: 'Oil 24%', low: true },
      { text: 'Supplies 29 days', low: true },
      { text: '1,234 men', low: false },
      { text: 'transports for 4,500', low: false },
      { text: '18 aircraft', low: false },
    ])
  })

  it('says only what there is any of', () => {
    expect(words(baseRow(base({ stocks: stocks(0, 100, 0, 0) }), []))).toBe('')
    expect(words(baseRow(base({ stocks: stocks(250, 5000, 10) }), []))).toBe('Oil 25% · Supplies over a year')
    expect(words(row('b', { suppliesDays: 1 }))).toBe('Supplies 1 day')
  })
})

it('each key shows its bases by name, and those running short with the shortest first', () => {
  const rows = [row('Truk', { oilPercent: 80, men: 5 }), row('Lae', { suppliesDays: 15 }), row('Buna', { oilPercent: 5, suppliesDays: 200 }), row('Rabaul', { lift: 100, men: 9, suppliesDays: 30, oilPercent: 25 })]
  const shown = (id: (typeof BASE_KEYS)[number]['id']): string[] => rowsFor(id, rows).map(each => each.name)
  expect(shown('all')).toEqual(['Buna', 'Lae', 'Rabaul', 'Truk'])
  expect(shown('short')).toEqual(['Buna', 'Lae'])
  expect(shown('troops')).toEqual(['Rabaul', 'Truk'])
  expect(shown('transports')).toEqual(['Rabaul'])
})
