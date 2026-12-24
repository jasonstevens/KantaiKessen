import type { Loading } from '../../sim/logistics/convoy.ts'
import type { BaseView, FlotillaView } from '../../sim/view.ts'

/** What the men ticked need of the ships chosen, for the form to say before the order is given. */
export interface LoadingRoom {
  men: number
  room: number
  /** How many men have no room: none where they fit. */
  over: number
  /** The room in a line, and what would carry those left over. */
  says: string
}

const number = (value: number): string => value.toLocaleString('en-GB')

/** What was chosen of what is still at the base: ships, troops and craft that have gone since no longer count. */
export function stillThere(loading: Loading, base: BaseView, flotillas: readonly FlotillaView[]): Loading {
  const kept: Loading = { ...loading }
  if (loading.merchants) kept.merchants = Object.fromEntries(base.shipping.flatMap(({ classId, count }) => (loading.merchants?.[classId] ? [[classId, Math.min(count, loading.merchants[classId])]] : [])))
  if (loading.units) kept.units = loading.units.filter(unitId => base.garrison.some(troops => troops.unitId === unitId))
  if (loading.flotillas) kept.flotillas = loading.flotillas.filter(id => flotillas.some(flotilla => flotilla.id === id))
  return kept
}

/** The room for troops in the ships chosen at a base, warships and merchant ships together, against the men ticked. */
export function loadingRoom(base: Pick<BaseView, 'garrison' | 'shipping' | 'ships'>, chosen: ReadonlySet<string>, loading: Loading): LoadingRoom {
  const sailing = (classId: string): number => loading.merchants?.[classId] ?? 0
  const warships = base.ships.filter(ship => !ship.laidUp)
  const room = warships.reduce((sum, ship) => sum + (chosen.has(ship.id) ? (ship.carriesMen ?? 0) : 0), 0)
    + base.shipping.reduce((sum, { classId, troops }) => sum + troops * sailing(classId), 0)
  const men = base.garrison.reduce((sum, troops) => sum + (loading.units?.includes(troops.unitId) ? troops.men : 0), 0)
  const over = Math.max(0, men - room)
  const has = room > 0 ? `Room for ${number(room)} men in the ships chosen` : 'No room for men in the ships chosen'
  if (men === 0) return { men, room, over, says: `${has}.` }
  if (over === 0) return { men, room, over, says: `${has}; ${number(men)} ticked. They fit.` }
  // Only ships lying here, and enough of them; the class that needs fewest first.
  const more = base.shipping
    .filter(({ troops }) => troops > 0)
    .map(({ classId, name, count, troops }) => ({ name, need: Math.ceil(over / troops), spare: count - sailing(classId) }))
    .filter(({ need, spare }) => need <= spare)
    .sort((a, b) => a.need - b.need)
    .slice(0, 2)
    .map(({ name, need }) => `${number(need)} more ${name}${need === 1 ? '' : 's'}`)
  const all = base.shipping.reduce((sum, { count, troops }) => sum + count * troops, 0) + warships.reduce((sum, ship) => sum + (ship.carriesMen ?? 0), 0)
  const way = more.length > 0 ? `${more.join(', or ')}${more.length > 1 ? ',' : ''} would carry them.` : `every ship here together has room for ${number(all)}.`
  return { men, room, over, says: `${has}; ${number(men)} ticked. ${number(over)} too many: ${way}` }
}
