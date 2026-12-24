import type { AttackView, CrashFate, MetLevelView } from '../../sim/air/strikeView.ts'
import type { AttackKind } from '../../sim/air/types.ts'
import type { FlightView, RaidView, SideView } from '../../sim/view.ts'
import { type Position, distanceNmi } from '../../sim/world/geometry.ts'
import { formatFeet } from '../format.ts'
import { PHASE_LABELS } from '../panels/airLabels.ts'

/**
 * Watching a strike (`doc/interface.md`, "Watching a strike"): the chart follows it and the clock is slowed to see
 * it, then put back. A strike not watched plays out as it would, at whatever speed the clock is set to.
 */

/** A strike being watched: one of the side's own flights, or a raid on the plot. */
export interface Watched {
  kind: 'flight' | 'raid'
  id: number
}

/** The clock while a watched strike is on its way, and while it is in close: a minute a second, then ten seconds a second. */
export const WATCH_RATE = 60
export const CLOSE_RATE = 10
/** How close the chart comes, in pixels to a degree, to follow a strike out, and to see it go in: near enough for the ships and their torpedo tracks (`chart/battle.ts`). */
export const WATCH_SCALE = 150
export const CLOSE_SCALE = 1600
/** A strike is in close, and the clock slowed further, this near the force it is going for. */
export const CLOSE_NMI = 30

export interface WatchedStrike {
  position: Position
  /** What it is: "Enterprise strike, 33 aircraft", "Raid, about 30 aircraft". */
  title: string
  /** Where it has got to. */
  status: string
  /** Its heights, and what met each: nothing known of them, an empty line. */
  heights: string
  /** Near the force it is going for, meeting its fighters or over it. */
  close: boolean
  /** Its attack is over and it is on its way home, or gone from the plot. */
  done: boolean
}

const capital = (text: string): string => `${text.charAt(0).toUpperCase()}${text.slice(1)}`

const plural = (count: number, one: string, many = `${one}s`): string => `${count} ${count === 1 ? one : many}`

/** How far those flown into ships have got: "3 of 5 in: 1 struck, 1 close aboard, 1 shot down". What their own side has is what its crews believe. */
function crashStatus(flown: AttackView['sections'], rest: string, own: boolean): string {
  const gone = flown.filter(section => section.fate !== undefined)
  if (gone.length === 0) return `${flown.length} going in`
  const count = (fate: CrashFate): number => gone.filter(section => section.fate === fate).length
  const said: [CrashFate, string][] = [['struck', own ? 'claimed to have struck' : 'struck'], ['close', 'close aboard'], ['down', 'shot down'], ['clear', 'missed']]
  return `${gone.length} of ${flown.length} in: ${said.flatMap(([fate, words]) => (count(fate) > 0 ? [`${count(fate)} ${words}`] : [])).join(', ')}${rest}`
}

/** How far an attack has got, as the viewing side sees it. */
function attackStatus(attack: AttackView, own: boolean, time: number): string {
  const sections = attack.sections.length
  const gone = attack.sections.filter(section => section.position !== undefined)
  const hits = gone.reduce((sum, section) => sum + (section.kind === 'crash' ? 0 : section.hits ?? 0), 0)
  const wrecked = gone.reduce((sum, section) => sum + (section.wrecked ?? 0), 0)
  const downed = gone.reduce((sum, section) => sum + (section.downed ?? 0), 0)
  if (sections === 0) return 'over the target'
  const flown = attack.sections.filter(section => section.kind === 'crash')
  if (flown.length > 0) return crashStatus(flown, sections - flown.length > 0 && gone.some(section => section.kind !== 'crash') ? `, ${own ? `${plural(hits, 'hit')} claimed` : plural(hits, 'hit')} by the rest` : '', own)
  if (gone.length === 0) return `${plural(sections, 'section')} going in`
  const run = `${gone.length} of ${plural(sections, 'section')} in`
  const field = attack.base?.what === 'airfield'
  // What a raid on guns, stores or men did is in its report.
  const struck = attack.base && ['guns', 'stores', 'troops'].includes(attack.base.what) ? 'bombs away' : field ? `${plural(wrecked, 'aircraft', 'aircraft')} ${own ? 'claimed' : 'wrecked'} on the ground` : own ? `${plural(hits, 'hit')} claimed` : plural(hits, 'hit')
  const lost = own ? `${downed} lost to flak` : `${downed} shot down`
  return `${attack.ended !== undefined && attack.ended <= time ? 'attack over' : run}: ${struck}, ${lost}`
}

function ownStatus(flight: FlightView, time: number): string {
  if (flight.attack && flight.phase !== 'returning') return attackStatus(flight.attack, true, time)
  if (flight.attack) return `returning: ${attackStatus(flight.attack, true, time)}`
  if (flight.met && flight.met.engaged > 0 && time - flight.met.time < 600) return `met by ${plural(flight.met.engaged, 'fighter')}, ${flight.met.lost} lost`
  if (flight.phase === 'outbound' && flight.target) return `outbound, ${Math.round(distanceNmi(flight.position, flight.target.position))} nmi to go`
  if (flight.phase === 'launching') return `taking off, ${flight.launched ?? 0} of ${flight.aircraft} off`
  return PHASE_LABELS[flight.phase]
}

/** What a height's aircraft are called: those flown into ships as the side that flies them says; the other side has its own words. One per line, in name order. */
const ATTACKERS: Record<AttackKind, string> = {
  crash: 'special aircraft',
  dive: 'dive bombers',
  level: 'level bombers',
  strafe: 'fighters',
  torpedo: 'torpedo planes',
}

/** What met the aircraft at one height, if anything did. */
function metText(met: readonly MetLevelView[] | undefined, kind: AttackKind): string {
  const its = (met ?? []).filter(level => level.kind === kind && level.engaged > 0)
  const words: Record<MetLevelView['when'], string> = { approach: 'met on the way in', over: 'met over the ships', retiring: 'met in retirement' }
  return its.map(level => `${words[level.when]} by ${plural(level.engaged, 'fighter')}`).join(', ')
}

/** A raid's heights as the side has seen them, the highest first: "dive bombers at 17,000 ft, not met; torpedo planes at 5,000 ft, met on the way in by 6 fighters". */
function raidHeights(raid: RaidView, met: boolean): string {
  // Until one has been seen to go into a ship, none can know what they are for.
  const suicide = met || raid.attack?.sections.some(section => section.fate !== undefined)
  const line = (text: string): string => (raid.levels.some(level => level.attack === 'crash') ? capital(text) : text)
  const called = (kind: AttackKind): string => (kind !== 'crash' ? ATTACKERS[kind] : suicide ? 'suicide aircraft' : 'aircraft')
  if (raid.levels.length === 0) return raid.attack?.ended === undefined ? 'Height not known' : ''
  return line(raid.levels.map(level => `${called(level.attack)} at ${formatFeet(level.altitudeFt)}, ${metText(raid.met?.levels, level.attack) || (raid.met && raid.attack ? 'not seen until they came down' : 'not met')}`).join('; '))
}

/** An own strike's: how high it flies, and which of it was met. */
function flightHeights(flight: FlightView): string {
  const met = [...new Set((flight.met?.levels ?? []).map(level => level.kind))].flatMap(kind => {
    const text = metText(flight.met?.levels, kind)
    return text === '' ? [] : [`${ATTACKERS[kind]} ${text}`]
  })
  return [flight.altitudeFt === undefined || flight.phase === 'returning' ? '' : `At up to ${formatFeet(flight.altitudeFt)}`, ...met].filter(text => text !== '').join('; ')
}

/** The nearest of the side's task forces and bases to a place, and how far. */
function nearestForce(view: SideView, position: Position): { name: string; nmi: number } | undefined {
  let best: { name: string; nmi: number } | undefined
  const offer = (name: string, at: Position): void => {
    const nmi = distanceNmi(at, position)
    if (!best || nmi < best.nmi) best = { name, nmi }
  }
  for (const taskForce of view.taskForces) offer(taskForce.name, taskForce.position)
  for (const base of view.bases) if (base.side === view.side) offer(base.name, base.position)
  return best
}

/** The strike being watched as it now stands; undefined once it has landed or gone from the plot. */
export function watchedStrike(view: SideView, watched: Watched): WatchedStrike | undefined {
  if (watched.kind === 'flight') {
    const flight: FlightView | undefined = view.flights.find(each => each.id === watched.id)
    if (!flight) return undefined
    const close = flight.phase === 'attacking' || (flight.met !== undefined && flight.attack === undefined) || (flight.phase === 'outbound' && flight.target !== undefined && distanceNmi(flight.position, flight.target.position) <= CLOSE_NMI)
    return { position: flight.position, title: `${flight.homeName} strike, ${plural(flight.aircraft, 'aircraft', 'aircraft')}`, status: ownStatus(flight, view.time), heights: flightHeights(flight), close, done: flight.attack?.ended !== undefined || flight.phase === 'circling' || flight.phase === 'landing' }
  }
  const raid: RaidView | undefined = view.raids.find(each => each.id === watched.id)
  if (!raid) return undefined
  const force = raid.attack?.taskForceId === undefined ? undefined : view.taskForces.find(taskForce => taskForce.id === raid.attack?.taskForceId)
  const base = raid.attack?.base
  const baseName = base && view.bases.find(each => each.id === base.id)?.name
  const nearest = nearestForce(view, raid.position)
  const what = force?.name ?? (base ? `${base.what === 'airfield' ? 'the airfield at ' : `the ${base.what} at `}${baseName ?? 'the base'}` : 'our ships')
  const suicides = raid.attack?.sections.some(section => section.fate !== undefined) ?? false
  const status = raid.attack ? `${suicides ? '' : `attacking ${what}, `}${attackStatus(raid.attack, false, view.time)}` : raid.met && raid.met.engaged > 0 ? `met by ${plural(raid.met.engaged, 'of our fighters', 'of our fighters')}, ${raid.met.downed ?? 0} shot down` : nearest ? `${Math.round(nearest.nmi)} nmi from ${nearest.name}` : 'on the plot'
  return { position: force?.position ?? base?.position ?? raid.position, title: suicides ? `Raid on ${what}, ${plural(raid.aircraft, 'aircraft', 'aircraft')}` : `Raid, about ${plural(raid.aircraft, 'aircraft', 'aircraft')}`, status, heights: raidHeights(raid, view.war.special?.met !== undefined), close: raid.attack !== undefined || raid.met !== undefined || (nearest !== undefined && nearest.nmi <= CLOSE_NMI), done: raid.attack?.ended !== undefined }
}

/** Where a watched strike has got to, as far as the watch goes: on its way, in close, or its attack over. */
export type WatchStage =
  | 'close'
  | 'done'
  | 'out'

export const stageOf = (strike: WatchedStrike): WatchStage => (strike.done ? 'done' : strike.close ? 'close' : 'out')

/**
 * What a watch does as it reaches a stage: the most the clock runs at, and how close the chart comes. The speed the
 * player chose is left as it is, so a watch only ever slows the clock, and once the attack is over it is back at what they
 * chose, no faster than a minute a second while the strike is still followed home.
 */
export function atStage(stage: WatchStage): { limit: number; scale?: number } {
  if (stage === 'out') return { limit: WATCH_RATE, scale: WATCH_SCALE }
  if (stage === 'close') return { limit: CLOSE_RATE, scale: CLOSE_SCALE }
  return { limit: WATCH_RATE }
}
