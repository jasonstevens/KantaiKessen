import type { BaseView, SquadronView } from '../../sim/view.ts'

/** One of the side's bases as the "Bases" list has it. */
export interface BaseRow {
  id: string
  name: string
  /** Its oil as a share of the tanks it has, in per cent; undefined where it has none. */
  oilPercent?: number
  /** How long its supplies last at what is used of them now, in days; undefined where nothing uses any. */
  suppliesDays?: number
  men: number
  /** How many men the merchant ships lying there can lift. */
  lift: number
  aircraft: number
}

/** Oil below this share of its tanks, or supplies below this many days, is running short. */
const SHORT_OIL_PERCENT = 25
const SHORT_SUPPLIES_DAYS = 30

export const oilShort = (row: BaseRow): boolean => row.oilPercent !== undefined && row.oilPercent < SHORT_OIL_PERCENT
export const suppliesShort = (row: BaseRow): boolean => row.suppliesDays !== undefined && row.suppliesDays < SHORT_SUPPLIES_DAYS

/** How near empty the worse of its two is: 1 where it begins to run short, 0 where there is none. */
const left = (row: BaseRow): number => Math.min(row.oilPercent === undefined ? Infinity : row.oilPercent / SHORT_OIL_PERCENT, row.suppliesDays === undefined ? Infinity : row.suppliesDays / SHORT_SUPPLIES_DAYS)

/** The keys over the list, in the order they stand. */
export type BaseKey = 'all' | 'short' | 'troops' | 'transports'

export const BASE_KEYS: readonly { id: BaseKey; label: string; shows: (row: BaseRow) => boolean }[] = [
  { id: 'all', label: 'All', shows: () => true },
  { id: 'short', label: 'Running short', shows: row => oilShort(row) || suppliesShort(row) },
  { id: 'troops', label: 'Troops', shows: row => row.men > 0 },
  { id: 'transports', label: 'Transports', shows: row => row.lift > 0 },
]

/** One of the side's bases as the list shows it, from the view. */
export function baseRow(base: BaseView, squadrons: readonly SquadronView[]): BaseRow {
  const { stocks } = base
  const used = (stocks?.usedDaily ?? 0) + (base.home?.suppliesTons ?? 0)
  return {
    id: base.id,
    name: base.name,
    ...(stocks && stocks.roomOilTons > 0 && { oilPercent: Math.floor(Math.min(1, stocks.oilTons / stocks.roomOilTons) * 100) }),
    ...(stocks && used > 0 && { suppliesDays: Math.floor(stocks.suppliesTons / used) }),
    men: base.garrison.reduce((sum, unit) => sum + unit.men, 0),
    lift: base.shipping.reduce((sum, ship) => sum + ship.count * ship.troops, 0),
    aircraft: squadrons.reduce((sum, squadron) => sum + ('baseId' in squadron.home && squadron.home.baseId === base.id ? squadron.strength : 0), 0),
  }
}

/** The rows a key shows: by name, but those running short with the shortest first. */
export function rowsFor(key: BaseKey, rows: readonly BaseRow[]): BaseRow[] {
  const shown = BASE_KEYS.find(each => each.id === key)!.shows
  const byName = (a: BaseRow, b: BaseRow): number => a.name.localeCompare(b.name)
  return rows.filter(shown).sort((a, b) => (key === 'short' ? left(a) - left(b) || byName(a, b) : byName(a, b)))
}

/** What a row says of its base, each figure only where there is any, and whether it is a warning. */
export function baseWords(row: BaseRow): { text: string; low: boolean }[] {
  const number = (value: number): string => value.toLocaleString('en-GB')
  const days = row.suppliesDays
  return [
    ...(row.oilPercent !== undefined ? [{ text: `Oil ${row.oilPercent}%`, low: oilShort(row) }] : []),
    ...(days !== undefined ? [{ text: `Supplies ${days > 365 ? 'over a year' : `${days} ${days === 1 ? 'day' : 'days'}`}`, low: suppliesShort(row) }] : []),
    ...(row.men > 0 ? [{ text: `${number(row.men)} men`, low: false }] : []),
    ...(row.lift > 0 ? [{ text: `transports for ${number(row.lift)}`, low: false }] : []),
    ...(row.aircraft > 0 ? [{ text: `${number(row.aircraft)} aircraft`, low: false }] : []),
  ]
}
