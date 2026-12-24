import { formatTime } from '../../sim/core/clock.ts'
import type { ShipType } from '../../sim/data/schema.ts'
import type { AttackedView, DiaryName, DiaryView, OwnHurtView, ReportView } from '../../sim/diaryView.ts'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { describeEstimate, forceCalled } from './describe.ts'

type Hits = Pick<AttackedView, 'bombs' | 'crashes' | 'shells' | 'torpedoes'>

/** The words of the war diary and of the report of an action (`doc/interface.md`, "Being told what happened"): a claim is always called one. */

export const nameOf = ({ name, navy }: Pick<DiaryName, 'name' | 'navy'>): string => `${navy ? SHIP_PREFIXES[navy] : ''} ${name}`.trim()

/** "13:20", and "5 June, 13:20" where it was on another day than the one given. */
export function timeOn(time: number, day: number): string {
  const [date = '', clock = ''] = formatTime(time).replace(' GMT', '').split(', ')
  return formatTime(day).startsWith(`${date},`) ? clock : `${date.replace(/ \d+$/, '')}, ${clock}`
}

const many = (count: number, one: string, more = `${one}s`): string => `${count.toLocaleString('en-GB')} ${count === 1 ? one : more}`

function listed(parts: readonly string[]): string {
  return parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}`
}

/** "2 battleships and a destroyer": the unnamed by type, the heaviest first, after those known by name. */
function shipsInWords(ships: readonly Pick<AttackedView, 'name' | 'type'>[]): string {
  const counts = new Map<ShipType, number>()
  for (const { name, type } of ships) if (name === undefined) counts.set(type, (counts.get(type) ?? 0) + 1)
  return listed([
    ...ships.flatMap(({ name }) => (name === undefined ? [] : [name])),
    ...SHIP_TYPE_ORDER.flatMap(type => {
      const count = counts.get(type)
      return count ? [many(count, SHIP_TYPE_LABELS[type].one.toLowerCase(), SHIP_TYPE_LABELS[type].many.toLowerCase())] : []
    }),
  ])
}

const hit = ({ bombs, crashes = 0, shells, torpedoes }: Hits): number => bombs + crashes + shells + torpedoes

/** The hits on a ship, of each kind: shells believed to have hit are given to the nearest five where they are many. Aircraft flown into ships are called what each side calls them. */
export function hitsInWords({ bombs, crashes = 0, shells, torpedoes }: Hits, believed: boolean): string {
  const about = believed && shells > 10
  return listed([
    torpedoes > 0 ? many(torpedoes, 'torpedo hit') : '',
    bombs > 0 ? many(bombs, 'bomb hit') : '',
    crashes > 0 ? (believed ? `${many(crashes, 'hit')} by ${crashes === 1 ? 'a kamikaze' : 'kamikazes'}` : `struck by ${crashes === 1 ? 'a kamikaze' : `${crashes} kamikazes`}`) : '',
    shells > 0 ? `${about ? 'about ' : ''}${many(about ? Math.round(shells / 5) * 5 : shells, 'shell hit')}` : '',
  ].filter(Boolean))
}

/** A row of a report: an enemy ship attacked, or several of a type with nothing to tell between them. */
export interface AttackedRow {
  ship: string
  hits: string
  seen: string
  claim: string
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

const LOOKED: Record<AttackedView['looked'], string> = { burning: 'burning', stopped: 'stopped', sunk: 'sinking', underWay: 'under way' }

/** The enemy ships attacked, those hit first and the heaviest before the lightest; those of a type that were missed are one row. Of a gun action, those made out in the `enemy` that nobody hit are with the missed. `day`: the time the report is dated by. */
export function attackedRows(attacked: readonly AttackedView[], day: number, enemy: ReportView['enemy'] = []): AttackedRow[] {
  const worth = ({ claim, ...each }: AttackedView): number => (claim ? 2 : hit(each) > 0 ? 1 : 0)
  const sorted = attacked.toSorted((a, b) => Number(worth(b) > 0) - Number(worth(a) > 0) || SHIP_TYPE_ORDER.indexOf(a.type) - SHIP_TYPE_ORDER.indexOf(b.type) || worth(b) - worth(a) || hit(b) - hit(a))
  const rows: AttackedRow[] = []
  const missed = new Map<ShipType, AttackedView[]>()
  for (const each of sorted) {
    if (worth(each) === 0 && each.name === undefined) {
      const others = missed.get(each.type)
      if (others) others.push(each)
      else missed.set(each.type, [each])
      continue
    }
    const hits = hitsInWords(each, true)
    const gone = each.claim === 'claimed' && each.looked === 'underWay' && each.bombs + (each.crashes ?? 0) + each.torpedoes === 0
    rows.push({
      ship: each.name ?? SHIP_TYPE_LABELS[each.type].one,
      hits: hits === '' ? 'None' : `${capital(hits)}${(each.by ?? 0) > 1 ? `, by ${each.by} of your ships` : ''}`,
      seen: `${timeOn(each.seen, day)}, ${gone ? 'vanished under fire' : LOOKED[each.looked]}`,
      claim: each.claim === 'seen' ? 'Seen to sink' : each.claim === 'claimed' ? 'Claimed sunk' : hits === '' ? 'Not hit' : 'Damaged',
    })
  }
  const only = enemy.length === 1 ? enemy[0] : undefined
  if (only) for (const type of SHIP_TYPE_ORDER) {
    const unhit = (only.estimate.types?.[type] ?? 0) - attacked.filter(each => each.type === type && each.looked !== 'sunk').length
    if (unhit > 0) missed.set(type, [...(missed.get(type) ?? []), ...Array.from({ length: unhit }, (): AttackedView => ({ type, bombs: 0, shells: 0, torpedoes: 0, seen: only.lastSeen, looked: 'underWay' }))])
  }
  for (const [type, ships] of missed) {
    const last = ships.reduce((a, b) => (b.seen > a.seen ? b : a))
    rows.push({ ship: capital(ships.length === 1 ? SHIP_TYPE_LABELS[type].one : shipsInWords(ships)), hits: 'None', seen: `${timeOn(last.seen, day)}, ${LOOKED[last.looked]}`, claim: 'Not hit' })
  }
  return rows
}

/** The enemy as he was made out: "Contact 7: 2 battleships, 4 destroyers. Lost to sight at 13:10." */
export function enemyInWords({ attacked, enemy, ended }: Pick<ReportView, 'attacked' | 'ended' | 'enemy'>): string[] {
  // With one enemy force, his ships in sight of the guns are it, however long since it was last reported.
  const inSight = enemy.length === 1 ? Math.max(...attacked.flatMap(each => (each.looked === 'sunk' ? [] : [each.seen]))) : -Infinity
  return enemy.map(({ contactId, names, estimate, held, lastSeen }) => `Contact ${contactId}: ${names && names.length > 0 ? listed(names) : describeEstimate(estimate)}. ${held ? 'Still in sight as this was written.' : `Lost to sight at ${timeOn(Math.max(lastSeen, inSight), ended)}.`}`)
}

/** What became of one of the side's own ships. */
export function ownInWords(ship: OwnHurtView, day: number): string {
  const hits = hitsInWords(ship, false)
  const detail = ship.detail === undefined ? '' : `${ship.detail.charAt(0).toLowerCase()}${ship.detail.slice(1)}`
  const parts = ship.how === 'lost' ? [detail === '' ? 'sunk' : `sunk (${detail})`] : [hits, ship.how === 'crippled' ? `crippled${detail === '' ? '' : ` (${detail})`}` : hits === '' ? 'hit' : '', ship.afire ? 'burning' : '']
  return `${parts.filter(Boolean).join(', ')}${ship.sank === undefined ? '' : `; sank at ${timeOn(ship.sank, day)}`}`
}

const WORST: readonly OwnHurtView['how'][] = ['lost', 'crippled', 'hit']
/** The side's own ships, the worst hurt first and the heaviest before the lightest. */
export const worstFirst = (own: readonly OwnHurtView[]): OwnHurtView[] => own.toSorted((a, b) => WORST.indexOf(a.how) - WORST.indexOf(b.how) || SHIP_TYPE_ORDER.indexOf(a.type) - SHIP_TYPE_ORDER.indexOf(b.type))

const attackedIn = (report: ReportView): AttackedView[] => [...report.attacked, ...report.strikes.flatMap(strike => strike.attacked)]

/** The claims of a report in a sentence or two: "Claimed sunk: 1 battleship. Claimed hit: 2 destroyers." A strike may have gone for a ship another had, so theirs are counted by strikes. */
function claimsInWords(report: ReportView): string {
  const attacked = attackedIn(report)
  const seen = attacked.filter(each => each.claim === 'seen')
  const claimed = attacked.filter(each => each.claim === 'claimed')
  const hurt = attacked.filter(each => each.claim === undefined && hit(each) > 0)
  const parts = [
    seen.length > 0 ? `Seen to sink: ${shipsInWords(seen)}.` : '',
    claimed.length > 0 ? `Claimed sunk: ${shipsInWords(claimed)}.` : '',
    hurt.length === 0 ? '' : report.strikes.length > 1 ? `Hits claimed: ${hurtByStrikes(report)}.` : `Claimed hit: ${shipsInWords(hurt)}.`,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : 'No hits claimed.'
}

/** Over several strikes, the hits claimed on each type and not the ships, which nobody can say were not the same. */
function hurtByStrikes(report: ReportView): string {
  const by = new Map<string, number>()
  for (const each of attackedIn(report)) if (each.claim === undefined && hit(each) > 0) by.set(each.name ?? SHIP_TYPE_LABELS[each.type].many.toLowerCase(), (by.get(each.name ?? SHIP_TYPE_LABELS[each.type].many.toLowerCase()) ?? 0) + hit(each))
  return listed([...by].map(([on, hits]) => `${hits} on ${on}`))
}

/** The side's own losses in a report, by name. */
function lossesInWords(own: readonly OwnHurtView[]): string {
  const names = (of: (ship: OwnHurtView) => boolean): string => listed(worstFirst(own).filter(of).map(ship => ship.name))
  const lost = names(ship => ship.how === 'lost')
  const later = names(ship => ship.how !== 'lost' && ship.sank !== undefined)
  const crippled = names(ship => ship.how === 'crippled' && ship.sank === undefined)
  const hurt = names(ship => ship.how === 'hit' && ship.sank === undefined)
  return [lost && `Lost: ${lost}.`, later && `Sank later: ${later}.`, crippled && `Crippled: ${crippled}.`, hurt && `Hit: ${hurt}.`].filter(Boolean).join(' ') || 'None of your ships was hit.'
}

/** What a report is of: "Night action off Savo Island", "Strikes on contact 114", "Air attacks on Task Force 16". */
export function reportTitle(entry: DiaryView): string {
  const { report, near, baseName } = entry
  if (entry.kind === 'action') return `${report?.night ? 'Night action' : 'Action'} ${near ?? 'at sea'}`
  if (entry.kind === 'strike') return `${(report?.strikes.length ?? 1) === 1 ? 'Strike' : 'Strikes'} on ${baseName === undefined ? (entry.contactId === undefined ? 'ships' : `contact ${entry.contactId}`) : `ships at ${baseName}`}`
  return `${(report?.raids.length ?? 1) === 1 ? 'Air attack' : 'Air attacks'} on ${baseName === undefined ? forceCalled(entry.taskForceName ?? 'a task force') : `ships at ${baseName}`}`
}

/** What a report comes to. */
export function reportSummary(entry: DiaryView): string {
  const { report } = entry
  if (!report) return ''
  if (entry.kind === 'action') return `${claimsInWords(report)} ${lossesInWords(report.own)}`
  if (entry.kind === 'strike') {
    const lost = report.strikes.reduce((sum, strike) => sum + strike.lost, 0)
    const wentIn = report.strikes.reduce((sum, strike) => sum + (strike.special?.wentIn ?? 0), 0)
    // Nothing is claimed where nobody came back to claim it.
    const claims = report.strikes.every(strike => strike.special?.silent) ? 'None returned to report.' : claimsInWords(report)
    if (wentIn > 0) return `Kamikaze attack: ${wentIn} went in. ${claims}${lost === 0 ? '' : ` ${lost === 1 ? '1 other' : `${lost} others`} lost over the target.`}`
    return `${claims} ${lost === 0 ? 'No aircraft lost over the target.' : `${many(lost, 'aircraft', 'aircraft')} lost over the target.`}`
  }
  const down = report.raids.reduce((sum, raid) => sum + raid.shotDown, 0)
  const special = report.raids.reduce((sum, raid) => sum + (raid.special ?? 0), 0)
  return `${lossesInWords(report.own)}${special === 0 ? '' : ` ${many(special, 'kamikaze')}.`} ${down === 0 ? 'None shot down.' : `${many(down, 'aircraft', 'aircraft')} shot down.`}`
}

/** An entry of the war diary as a line. */
export function describeEntry(entry: DiaryView): string {
  const ship = entry.shipName === undefined ? 'A ship' : nameOf({ name: entry.shipName, ...(entry.shipNavy && { navy: entry.shipNavy }) })
  const base = entry.baseName ?? 'A base'
  const detail = entry.detail?.replace(/\.$/, '')
  const lower = detail === undefined ? '' : `${detail.charAt(0).toLowerCase()}${detail.slice(1)}`
  const where = entry.near === undefined ? '' : ` ${entry.near}`
  switch (entry.kind) {
    case 'action':
    case 'airAttack':
    case 'strike': return `${reportTitle(entry)}${entry.kind === 'action' ? '' : where && `, ${entry.near}`}. ${reportSummary(entry)}`
    case 'baseLost': return `${base} has fallen to the enemy${detail ? `: ${detail}` : ''}.`
    case 'baseTaken': return `${base} has been taken${detail ? `: ${detail}` : ''}.`
    case 'landing': return `${base}: ${detail ?? (entry.enemys ? 'the enemy has landed' : 'our men have landed')}.`
    case 'merchantsLost': return `${many(entry.count ?? 1, 'merchant ship')} lost in the day.`
    case 'shipCrippled': return `${ship} crippled${where}${lower ? `: ${lower}` : ''}.`
    case 'shipLost': return `${ship} lost${where}${lower ? `: ${lower}` : ''}.`
  }
}

/** The weight a line of the diary is marked with. */
export function entryWeight(entry: DiaryView): 'notable' | 'routine' | 'urgent' {
  switch (entry.kind) {
    case 'action':
    case 'airAttack': return entry.report?.own.some(ship => ship.how !== 'hit' || ship.sank !== undefined) ? 'urgent' : 'notable'
    case 'baseLost':
    case 'shipCrippled':
    case 'shipLost': return 'urgent'
    case 'landing': return entry.enemys ? 'urgent' : 'notable'
    case 'baseTaken':
    case 'strike': return 'notable'
    case 'merchantsLost': return 'routine'
  }
}

/** The whole diary: what was fetched of it with the latest entries put in their places. None where some between the two are missing, and it is to be fetched again. */
export function wholeDiary(fetched: readonly DiaryView[], latest: readonly DiaryView[], total: number): DiaryView[] | undefined {
  const first = latest[0]
  if (!first || latest.length === total) return [...latest]
  const older = fetched.filter(entry => entry.id < first.id)
  return older.length + latest.length === total ? [...older, ...latest] : undefined
}
