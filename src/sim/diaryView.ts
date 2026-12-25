import type { SimTime } from './core/clock.ts'
import type { Navy, ShipType } from './data/schema.ts'
import { shipRecord } from './data/ships.ts'
import type { EnemyAttacked, EnemyMadeOut } from './detect/afterAction.ts'
import type { DiaryEntry, DiaryReport, OwnHurt } from './diary.ts'
import { classOf, shipsById } from './logistics/fuel.ts'
import type { ShipState, SimState, World } from './state.ts'
import type { Side } from './unit/taskForce.ts'
import type { Position } from './world/geometry.ts'
import { placeInWords } from './world/places.ts'
import { lightAt } from './world/sky.ts'

/** A ship, or a base, by the name it is known by. */
export interface DiaryName {
  id: string
  name: string
  navy?: Navy
}

/** An enemy ship attacked, by name only where she had been identified. */
export interface AttackedView extends Omit<EnemyAttacked, 'of' | 'shipId'> {
  name?: string
}

/** One of the side's own ships lost or hurt. */
export interface OwnHurtView extends DiaryName {
  type: ShipType
  how: OwnHurt['how']
  detail?: string
  /** The enemy's hits on her: in an action all since she was last mended, in a day's raids those of the raids. */
  shells: number
  bombs: number
  torpedoes: number
  crashes?: number
  afire?: true
  /** When she went down, where it was within days of the action and not in it. */
  sank?: SimTime
}

/** What the side can say of an action, a day's strikes or a day's raids. */
export interface ReportView {
  /** The engagement it reports, for the claims told as it ended to find it by. */
  engagementId?: number
  /** It was fought after dark. */
  night: boolean
  forces: string[]
  began: SimTime
  ended: SimTime
  enemy: (Omit<EnemyMadeOut, 'estimate'> & { estimate: Omit<EnemyMadeOut['estimate'], 'shipIds'>; names?: string[] })[]
  attacked: AttackedView[]
  own: OwnHurtView[]
  strikes: { time: SimTime; from: DiaryName; aircraft: number; lost: number; special?: { wentIn: number; silent?: true }; attacked: AttackedView[] }[]
  raids: { time: SimTime; aircraft: number; shotDown: number; met: number; fightersLost: number; special?: number; hits: { name: string; bombs: number; torpedoes: number; crashes?: number }[] }[]
}

/** One entry of a side's war diary, with the names it is read by. */
export interface DiaryView extends Omit<DiaryEntry, 'report' | 'side'> {
  shipName?: string
  shipNavy?: Navy
  baseName?: string
  /** Where that was, by the nearest base. */
  near?: string
  report?: ReportView
}

/** So many of the latest entries go with every view; the rest are asked for with `diaryView`. */
export const DIARY_SHOWN = 100
/** A ship that was crippled or went down this soon after an action, and was hurt in it, is told of with it. */
const AFTER_SECONDS = 3 * 86_400

/** A report with its names, and without what the side was never told: which ships it truly fired on. */
function reportView(world: World, ships: ReadonlyMap<string, ShipState>, report: DiaryReport, position: Position | undefined, crippledSince: (shipId: string) => DiaryEntry | undefined): ReportView {
  const { data } = world
  const nameOf = (id: string): string => shipRecord(data, id)?.name ?? 'A ship'
  const attacked = (each: EnemyAttacked): AttackedView => {
    const { of: _of, shipId, ...told } = each
    return { ...told, ...(shipId !== undefined && { name: nameOf(shipId) }) }
  }
  const hurt = new Map(report.own.map(each => [each.shipId, each]))
  for (const { shipId, bombs, crashes = 0, torpedoes } of report.raids.flatMap(raid => raid.hits)) {
    const known = hurt.get(shipId) ?? { shipId, how: 'hit' as const, shells: 0, bombs: 0, torpedoes: 0 }
    hurt.set(shipId, { ...known, bombs: known.bombs + bombs, torpedoes: known.torpedoes + torpedoes, ...((known.crashes ?? 0) + crashes > 0 && { crashes: (known.crashes ?? 0) + crashes }) })
  }
  return {
    ...(report.engagementId !== undefined && { engagementId: report.engagementId }),
    night: position !== undefined && lightAt(report.began, position).level === 'night',
    forces: [...report.forces],
    began: report.began,
    ended: report.ended,
    enemy: report.enemy.map(({ estimate: { shipIds, ...estimate }, ...each }) => ({ ...each, estimate, ...(shipIds && { names: shipIds.map(nameOf) }) })),
    attacked: report.attacked.map(attacked),
    own: [...hurt.values()].map(({ shipId, ...each }) => {
      const record = shipRecord(data, shipId)
      const sunk = ships.get(shipId)?.sunk?.time
      // Told as crippled only once the raid had gone, by her fires or her flooding.
      const since = each.how === 'hit' ? crippledSince(shipId) : undefined
      return {
        id: shipId, name: record?.name ?? 'A ship', ...(record && { navy: record.navy }), type: classOf(data, shipId)?.type ?? 'cargoShip', ...each,
        ...(since && { how: 'crippled' as const, ...(since.detail !== undefined && { detail: since.detail }) }),
        ...(each.how !== 'lost' && sunk !== undefined && sunk >= report.began && sunk <= report.ended + AFTER_SECONDS && { sank: sunk }),
      }
    }),
    strikes: report.strikes.map(({ from, ...strike }) => {
      const record = 'shipId' in from ? shipRecord(data, from.shipId) : undefined
      return { ...strike, from: 'shipId' in from ? { id: from.shipId, name: record?.name ?? 'A ship', ...(record && { navy: record.navy }) } : { id: from.baseId, name: placeName(world, from.baseId) }, attacked: strike.attacked.map(attacked) }
    }),
    raids: report.raids.map(raid => ({ ...raid, hits: raid.hits.map(({ shipId, ...hits }) => ({ name: nameOf(shipId), ...hits })) })),
  }
}

/** Where each entry was, in words: it never moves, and the view is built ten times a second. */
const nearOf = new WeakMap<DiaryEntry, string>()

function nearPlace(world: World, entry: DiaryEntry): string | undefined {
  if (!entry.position || entry.baseId !== undefined) return undefined
  const near = nearOf.get(entry) ?? placeInWords(world.data.bases, entry.position)
  nearOf.set(entry, near)
  return near
}

const placeName = (world: World, baseId: string): string => (world.data.bases[baseId]?.name ?? 'A base').replace(/ \(.*/, '')

/** A side's war diary, the oldest first: all of it, or the last so many entries. */
export function diaryView(state: SimState, world: World, side: Side, last = Infinity): DiaryView[] {
  const own = state.diary.filter(entry => entry.side === side)
  const ships = shipsById(state)
  return own.slice(Math.max(0, own.length - last)).map(each => {
    const { side: _side, detail, report, ...entry } = each
    const near = nearPlace(world, each)
    const ship = entry.shipId === undefined ? undefined : shipRecord(world.data, entry.shipId)
    const crippledSince = (shipId: string): DiaryEntry | undefined => {
      for (let at = own.indexOf(each); at < own.length; at++) {
        const later = own[at] as DiaryEntry
        if (later.time > (report?.ended ?? 0) + AFTER_SECONDS) return undefined
        if (later.kind === 'shipCrippled' && later.shipId === shipId) return later
      }
      return undefined
    }
    // A boat doesn't come back: her side never learns how she was lost.
    const boat = entry.kind === 'shipLost' && ship !== undefined && world.data.classes[ship.class]?.type === 'submarine'
    return {
      ...entry,
      ...(entry.position && { position: { ...entry.position } }),
      ...(detail !== undefined && !boat && { detail }),
      ...(ship && { shipName: ship.name, shipNavy: ship.navy }),
      ...(entry.baseId !== undefined && world.data.bases[entry.baseId] && { baseName: placeName(world, entry.baseId) }),
      ...(near !== undefined && { near }),
      ...(report && { report: reportView(world, ships, report, entry.position, crippledSince) }),
    }
  })
}
