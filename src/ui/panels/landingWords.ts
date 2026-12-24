import { MEN_PER_HOUR } from '../../sim/land/takeOff.ts'
import type { LandingPartyView } from '../../sim/landingView.ts'
import type { BaseView, TaskForceView } from '../../sim/view.ts'
import { contactAge } from '../format.ts'
import { plainName } from '../intel/bound.ts'

/** A base a landing is about, as the side knows it: from the force lying off it, or from the base itself. */
export type LandingPlace = Pick<NonNullable<LandingPartyView['at']>, 'attacking' | 'base' | 'enemy' | 'name' | 'ordered' | 'ours'>

const LEARNT_FROM = { fought: 'from the fighting', landingSeen: 'from what was seen to go in', patrols: 'from patrols by road' }

/** How the staff comes by a figure for the enemy's men, and how old it is. */
export function learnt({ from, asOf }: { from: 'fought' | 'landingSeen' | 'patrols' | 'record'; asOf: number }, time: number): string {
  if (from === 'record') return ' (from the lists as the war opened)'
  return ` (${LEARNT_FROM[from]}, ${contactAge(time - asOf)} ago)`
}

const men = (count: number): string => `${count.toLocaleString('en-GB')} men`
const storesFor = (days: number): string => (days > 365 ? 'stores for over a year' : days < 1 ? 'no stores left' : `stores for ${days} ${days === 1 ? 'day' : 'days'}`)

/** Whose men are fighting at a base, as the base's own panel has it; undefined where the side has none there in a fight. */
export function placeOf(base: BaseView, side: BaseView['side']): LandingPlace {
  const { ashore, believed } = base
  const own = base.side === side
  const ours = !ashore ? 0 : own ? base.garrison.reduce((sum, troops) => sum + troops.men, 0) : ashore.men ?? 0
  const enemy = own ? believed.ashore : believed.garrison
  const [weAttack, theyAttack] = own ? [ashore?.sallies, ashore?.attacks] : [ashore?.attacks, ashore?.sallies]
  return {
    base: base.id,
    name: plainName(base.name),
    ordered: ashore?.ordered ?? null,
    ...(ours > 0 && { ours: { men: ours, storesDays: ashore?.storesDays ?? 0 } }),
    ...(enemy && { enemy }),
    ...(ashore && { attacking: { ours: weAttack === true, theirs: theyAttack === true } }),
  }
}

/** The force lying off a base that a landing there is given to: one with men aboard before one without, then by name. */
export function forceOff(baseId: string, taskForces: readonly TaskForceView[]): TaskForceView | undefined {
  const aboard = (taskForce: TaskForceView): number => (taskForce.landingParty?.aboard ? 1 : 0)
  return taskForces
    .filter(each => each.landingParty?.at?.off && each.landingParty.at.base === baseId)
    .sort((a, b) => aboard(b) - aboard(a) || a.name.localeCompare(b.name))[0]
}

/** The men in the ships, and the room for them. */
export function aboardWords(party: LandingPartyView | undefined): string {
  if (!party) return 'No force of yours lies off here.'
  return party.aboard > 0 ? `${men(party.aboard)} aboard, with room for ${party.room.toLocaleString('en-GB')}.` : `No men aboard, with room for ${party.room.toLocaleString('en-GB')}.`
}

/** What is believed of the enemy there, after the base's name: how many men, how that is known, and how old it is. */
export function enemyWords(place: LandingPlace, time: number): string {
  if (!place.enemy) return 'no men known there.'
  return `${place.enemy.men > 0 ? `about ${men(place.enemy.men)}` : 'no men known there'}${learnt(place.enemy, time)}.`
}

/** How the fight stands, and an order the day's fighting has yet to follow. */
function fightWords(place: LandingPlace): string {
  const { attacking, ordered } = place
  if (!attacking) return ''
  if (ordered === true && !attacking.ours) return ' They attack from 00:00 GMT, as ordered.'
  if (ordered === false && attacking.ours) return ' They leave off attacking at 00:00 GMT, as ordered.'
  if (attacking.ours) return attacking.theirs ? ' Both sides are attacking.' : ' They are attacking, and the enemy is dug in.'
  return attacking.theirs ? ' The enemy is attacking, and they are dug in.' : ' Neither side is attacking.'
}

/** How the landing stands: the men ashore, what stores they have and how they fight; or men going ashore, or coming off. */
export function ashoreWords(party: LandingPartyView | undefined, place: LandingPlace | undefined): string {
  const ours = place?.ours
  if (party?.doing?.what === 'takingOff') {
    const hours = Math.max(1, party.at?.takeOffHours ?? 1)
    return `Taking the men off, ${MEN_PER_HOUR} an hour: ${men(party.doing.men)} so far, about ${hours} ${hours === 1 ? 'hour' : 'hours'} to go.`
  }
  const going = party?.doing?.what === 'landing' ? `${party.aboard > 0 ? 'The men are' : 'The stores are'} going ashore.` : ''
  if (ours) return `${men(ours.men)} ashore, with ${storesFor(ours.storesDays)}. ${going || fightWords(place).trim()}`.trim()
  if (going) return going
  if (!place) return 'Men are landed within 10 nmi of an enemy base.'
  return party?.at?.off === false ? 'They can land once it lies within 10 nmi.' : 'None of your men are ashore there.'
}
