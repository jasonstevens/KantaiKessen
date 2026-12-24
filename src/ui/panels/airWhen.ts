import { SECONDS_PER_DAY, formatTime } from '../../sim/core/clock.ts'
import type { AirMission } from '../../sim/air/types.ts'
import type { DeckTimes, FlightTimes } from '../../sim/air/flightTimes.ts'

/** An air officer's reckoning is good to about this: times are said to the nearest five minutes. */
const TO_SECONDS = 300

/** A time to come as a clock says it, "05:40", with its day where that is not today's: "05:40 on 9 June". */
export function clockAbout(at: number, now: number): string {
  const [date = '', clock = ''] = formatTime(Math.round(at / TO_SECONDS) * TO_SECONDS).split(', ')
  return Math.floor(at / SECONDS_PER_DAY) === Math.floor(now / SECONDS_PER_DAY) ? clock : `${clock} on ${date.replace(/ \d{4}$/, '')}`
}

/** A line of flights' times still to come, the last of them for each: "ready about 05:40 · away by 05:50 · back about 09:10". */
export function whenLine(times: readonly FlightTimes[], now: number): string {
  const last = (key: keyof FlightTimes): number | undefined => times.reduce<number | undefined>((most, each) => (each[key] === undefined ? most : Math.max(most ?? -Infinity, each[key])), undefined)
  const [ready, away, back] = [last('ready'), last('away'), last('back')]
  return [
    ready === undefined ? '' : `ready about ${clockAbout(ready, now)}`,
    away === undefined ? '' : `away by ${clockAbout(away, now)}`,
    back === undefined ? '' : `back about ${clockAbout(back, now)}`,
  ].filter(part => part !== '').join(' · ')
}

/** What goes before them, in a word. One per line, in name order. */
const BEFORE_THEM: Record<AirMission, string> = {
  baseAttack: 'strike',
  cap: 'patrol',
  look: 'look',
  search: 'search',
  strike: 'strike',
  transfer: 'transfer',
}

/** What a carrier's deck can do next. */
export function deckLine(deck: DeckTimes, now: number): string {
  if (deck.worksAt !== undefined) return `Her flight deck should work again about ${clockAbout(deck.worksAt, now)}.`
  const state = deck.clear ? 'Flight deck clear.' : `Flight deck in use${deck.clearAt === undefined ? '' : ` until about ${clockAbout(deck.clearAt, now)}`}.`
  if (deck.fightersUp === undefined) return state
  // Why not sooner: what is on the deck has been said; else it is the dark, what goes before them, or their own readying.
  const why = deck.waitsForLight || !deck.clear ? '' : deck.after ? `, after the ${BEFORE_THEM[deck.after]} being readied` : ', once armed, spotted and warmed up'
  return `${state} Fighters ordered up now would go ${deck.waitsForLight ? 'at first light, ' : ''}about ${clockAbout(deck.fightersUp, now)}${why}.`
}
