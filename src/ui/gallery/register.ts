/**
 * The ship gallery's register: every class in the data with her ships, the plan her overhead was traced from, and
 * the small craft. Built from the game's data as it stands, outside any war, so it shows what the data holds and not
 * what a side has seen (`doc/interface.md`, "Ship gallery").
 */
import type { Craft, GameData, ShipClass, ShipRecord } from '../../sim/data/schema.ts'
import { FITS, TRACED } from '../chart/ships/records/index.ts'
import { SHIP_TYPE_ORDER } from '../labels.ts'

/** A plan a ship's overhead was traced from: a row of `art/plans/README.md`. */
export interface Plan {
  /** The plan's file, from `art/plans/`. */
  file: string
  /** The row's name for the ship: "Nagato", "Akatsuki class". */
  ship: string
  /** Where the plan came from, as the row says it. */
  source: string
  /** The manual, shortly: "ONI 41-42", "FM 30-50 (1943)"; or the collection a drawing is from, "Wikimedia Commons". */
  manual: string
  /** The name its tracing is kept under in `art/plans/traced/`, which is also the name it begins with. */
  name: string
}

/** How a class's overhead is drawn. */
export type Picture = 'plan' | 'record' | 'generated'

export interface ClassEntry {
  kind: 'class'
  id: string
  shipClass: ShipClass
  /** Her ships in the order they commissioned. */
  ships: { id: string; ship: ShipRecord }[]
  /** Ships of other classes that can be rebuilt or refitted (`refit`) as this one. */
  rebuiltFrom: { id: string; ship: ShipRecord; from: string; days: number; name?: string | undefined; refit?: true }[]
  /** Whether merchant shipping of the class sails in unnamed groups. */
  merchant: boolean
  plan: Plan | undefined
  picture: Picture
  /** Her records at other dates than her own (`FITS`), each with the plan it was traced from. */
  fits: { name: string; asOf: string; plan: Plan | undefined }[]
}

export interface CraftEntry {
  kind: 'craft'
  id: string
  craft: Craft
}

export type Entry = ClassEntry | CraftEntry

/**
 * The manual a plan was printed in, or the collection a drawing is from, by what its row says; the first that
 * matches. A drawing's collection is looked for first, and only in its credit before the row's first colon, as the
 * rest of its row may name a manual too.
 */
const MANUALS: [RegExp, string][] = [
  [/^[^:]*corrected photograph/, 'Photograph'],
  [/^[^:]*Wikimedia Commons/, 'Wikimedia Commons'],
  [/^[^:]*FM 30-51/, 'FM 30-51 (1941)'],
  [/^[^:]*Nationaal Archief/, 'Nationaal Archief'],
  [/^[^:]*National Archives of Australia/, 'National Archives of Australia'],
  [/^[^:]*Internet Archive/, 'Internet Archive'],
  [/^[^:]*Naval Technical Mission to Japan/, 'NavTechJap'],
  [/^[^:]*U-boat Archive/, 'U-boat Archive'],
  [/^[^:]*National Archives/, 'National Archives'],
  [/^[^:]*National Diet Library/, 'National Diet Library'],
  [/^[^:]*Naval History and Heritage Command/, 'Naval History and Heritage Command'],
  [/ONI 222-J/, 'ONI 222-J'],
  [/ONI 41-42/, 'ONI 41-42'],
  [/Recognition Pictorial Manual/, 'FM 30-50 (1943)'],
  [/FM 30-50/, 'FM 30-50 (1941)'],
]

/**
 * A plan file's name without its folder, its manual or collection and its kind: "ise-hybrid-oni-222-j.jpg" is
 * "ise-hybrid", "shokaku-commons-1942.png" is "shokaku", "kaga-photo-1936.png" (a corrected photograph) "kaga",
 * "soryu-nara-1942.png" (one held by the National Archives) "soryu", "australia-naa-1928.png" (one held by the National
 * Archives of Australia) "australia", "de-ruyter-nlna-1932.png" (one held by the Nationaal Archief) "de-ruyter", "type-ixc-uba-1942.png" (one
 * photographed by the U-boat Archive) "type-ixc", "buckley-nhhc-1944.png" (one held by the Naval History and
 * Heritage Command) "buckley".
 */
function nameOfFile(file: string): string {
  return (file.split('/').pop() ?? file).replace(/\.[a-z]+$/, '').replace(/-(oni|fm|commons|archive|naa|nara|navtechjap|ndl|nhhc|nlna|photo|uba)-.*$/, '').replace(/-plan$/, '')
}

/** The row's name for the ship as a class's id would spell it: "Yorktown class" is "yorktown". */
function nameOfShip(ship: string): string {
  return ship.split(',')[0]!.replace(/ class$/i, '').trim().toLowerCase().replaceAll(' ', '-')
}

/** The plans in `art/plans/README.md`'s table: each row whose files name one as "(plan)". */
export function plansOf(markdown: string): Plan[] {
  const plans: Plan[] = []
  for (const line of markdown.split('\n')) {
    const row = /^\| (.+?) \| (.+?) \| (.+) \|$/.exec(line)
    const file = row && /`([^`]+)` \(plan\)/.exec(row[2]!)?.[1]
    if (!row || !file) continue
    const source = row[3]!
    const manual = MANUALS.find(([pattern]) => pattern.test(source))?.[1] ?? source.split(',')[0]!
    plans.push({ file, ship: row[1]!, source, manual, name: nameOfFile(file) })
  }
  return plans
}

/**
 * The plan a class's overhead was traced from: the plan whose file begins with the name of her record or of a class
 * sharing it ("repulse" is drawn from Renown's), or failing that the one whose row names her class.
 */
export function planOf(classId: string, plans: readonly Plan[]): Plan | undefined {
  const record = TRACED[classId]
  if (!record) return undefined
  const names = Object.keys(TRACED).filter(name => TRACED[name] === record)
  return plans.find(plan => names.includes(plan.name)) ?? plans.find(plan => names.includes(nameOfShip(plan.ship)))
}

/**
 * A class as the gallery titles it: "Nagato class", "Nevada class (as rebuilt)"; a ship alone in her class by her
 * own name ("Hosho", "Saratoga (as rebuilt)"); merchant types and names that already say "class" as the data has them.
 */
export function titleOf(entry: Entry): string {
  if (entry.kind === 'craft') return entry.craft.name
  const name = entry.shipClass.name
  if (/\bclass\b/i.test(name) || entry.merchant) return name
  const [, base = name, state = ''] = /^(.*?)( \(.*\))?$/.exec(name) ?? []
  const members = new Set([...entry.ships.map(each => each.ship.name), ...entry.rebuiltFrom.map(each => each.name ?? each.ship.name)])
  return members.size === 1 && members.has(base) ? name : `${base} class${state}`
}

/** How many ships a class has, or for a class ships are only rebuilt or refitted as, how many can be: "2 ships", "rebuilt from 2", "refitted from 1". */
export function shipsOf(entry: ClassEntry): string {
  if (entry.ships.length === 0 && entry.rebuiltFrom.length > 0) return `${entry.rebuiltFrom.every(each => each.refit) ? 'refitted' : 'rebuilt'} from ${new Set(entry.rebuiltFrom.map(each => each.id)).size}`
  return entry.ships.length === 1 ? '1 ship' : `${entry.ships.length} ships`
}

/** Every class in the data, heaviest type first and by name within it, then the small craft by name. */
export function registerOf(data: GameData, plans: readonly Plan[]): Entry[] {
  const merchant = new Set(Object.values(data.merchants).map(group => group.class))
  const byCommission = (a: { ship: ShipRecord }, b: { ship: ShipRecord }) => a.ship.commissioned.localeCompare(b.ship.commissioned) || a.ship.name.localeCompare(b.ship.name)
  const classes: ClassEntry[] = Object.entries(data.classes).map(([id, shipClass]) => {
    const ships = Object.entries(data.ships).filter(([, ship]) => ship.class === id).map(([shipId, ship]) => ({ id: shipId, ship })).sort(byCommission)
    const rebuiltFrom = Object.entries(data.ships).flatMap(([shipId, ship]) =>
      [
        ...(ship.rebuilds ?? []).filter(rebuild => rebuild.class === id).map(rebuild => ({ id: shipId, ship, from: rebuild.from, days: rebuild.days, name: rebuild.name })),
        ...(ship.refits ?? []).filter(refit => refit.class === id).map(refit => ({ id: shipId, ship, from: refit.from, days: refit.days, refit: true as const })),
      ],
    ).sort((a, b) => a.from.localeCompare(b.from) || a.ship.name.localeCompare(b.ship.name))
    const plan = planOf(id, plans)
    const picture: Picture = plan ? 'plan' : TRACED[id] ? 'record' : 'generated'
    const fits = (FITS[id] ?? []).map(fit => ({ name: fit.name, asOf: fit.record.asOf, plan: plans.find(each => each.name === fit.name) }))
    return { kind: 'class', id, shipClass, ships, rebuiltFrom, merchant: merchant.has(id), plan, picture, fits }
  })
  classes.sort((a, b) => SHIP_TYPE_ORDER.indexOf(a.shipClass.type) - SHIP_TYPE_ORDER.indexOf(b.shipClass.type) || a.shipClass.name.localeCompare(b.shipClass.name))
  const craft: CraftEntry[] = Object.entries(data.craft).map(([id, each]) => ({ kind: 'craft' as const, id, craft: each })).sort((a, b) => a.craft.name.localeCompare(b.craft.name))
  return [...classes, ...craft]
}

/**
 * Whether an entry answers a search: by its own name, or by one of its ships', which is given back so the list can
 * say why the class is there. An empty search answers everything.
 */
export function searchFor(entry: Entry, query: string): { ship?: string } | undefined {
  const words = query.trim().toLowerCase()
  if (!words) return {}
  const name = entry.kind === 'class' ? entry.shipClass.name : entry.craft.name
  if (name.toLowerCase().includes(words) || titleOf(entry).toLowerCase().includes(words)) return {}
  if (entry.kind === 'craft') return undefined
  const ship = entry.ships.find(each => each.ship.name.toLowerCase().includes(words))?.ship.name ?? entry.rebuiltFrom.find(each => each.name?.toLowerCase().includes(words))?.name
  return ship ? { ship } : undefined
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** A date from the data ("1941-12-08") as the gallery writes it: "8 December 1941". */
export function formatDay(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return `${day} ${MONTHS[(month ?? 1) - 1]} ${year}`
}
