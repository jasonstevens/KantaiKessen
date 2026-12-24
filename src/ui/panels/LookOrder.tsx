import { useState } from 'react'
import type { Command } from '../../sim/command.ts'
import { formatTime } from '../../sim/core/clock.ts'
import { LOOK_AIRCRAFT } from '../../sim/intel/lookTimes.ts'
import type { PlacedShips } from '../../sim/staffView.ts'
import type { BaseView } from '../../sim/view.ts'
import { contactAge } from '../chart/draw.ts'
import { formatNmi } from '../format.ts'
import { describeEstimate } from '../intel/describe.ts'
import { whyTip } from '../help/tip.ts'
import { placedBy, placedText } from './EnemyFleet.tsx'
import type { Looker } from './lookers.ts'

interface LookOrderProps {
  base: BaseView
  /** The heavy ships the staff places here. */
  places: readonly PlacedShips[]
  lookers: readonly Looker[]
  /** Why none can go, if none can. */
  why: string | undefined
  time: number
  onCommand: (command: Command) => void
}

const COUNTS = Array.from({ length: LOOK_AIRCRAFT.most - LOOK_AIRCRAFT.least + 1 }, (_, index) => LOOK_AIRCRAFT.least + index)

/** What is known of an enemy base from the air, and the order that sends an aircraft to count what lies there. */
export function LookOrder({ base, places, lookers, why, time, onCommand }: LookOrderProps) {
  const [chosen, setChosen] = useState<number>()
  const [aircraft, setAircraft] = useState(1)
  const looker = lookers.find(each => each.squadron.id === chosen) ?? lookers[0]
  const { looks, looking } = base.believed
  const free = looker?.squadron.ready ?? 0
  const sent = Math.min(aircraft, Math.max(1, free))
  return (
    <section className="look-order" aria-label="From the air">
      <h3>From the air</h3>
      {(looks ?? []).map(look => (
        <p key={look.id}>
          {look.film ? 'Photographed' : 'Seen from the air'} {contactAge(time - look.time)} ago: {look.count === 0 ? 'no ships' : `${look.partial ? 'at least ' : look.film ? '' : 'about '}${look.count} ${look.count === 1 ? 'ship' : 'ships'}`}
          {look.count > 0 && (look.film ? `: ${describeEstimate(look)}` : Object.keys(look.types).length === 0 ? ', none of them heavy' : `, among them about ${placedText(look.types)}`)}
          {look.aircraft !== undefined && `; about ${look.aircraft} aircraft on its fields`}{look.partial ? '. Cloud hid part of it.' : '.'}
        </p>
      ))}
      {!looks && <p>Never looked at.</p>}
      {places.map(place => <p key={place.from}>The staff has {placedText(place.types)} here. {placedBy(place, time)}.</p>)}
      <form
        className="look-form"
        onSubmit={event => {
          event.preventDefault()
          if (looker) onCommand({ type: 'OrderLook', squadronId: looker.squadron.id, aircraft: sent, baseId: base.id })
        }}
      >
        <label className="field look-from">
          <span>Squadron</span>
          <select value={looker?.squadron.id ?? ''} disabled={!looker} {...whyTip('Squadron', why)} onChange={event => setChosen(Number(event.target.value))}>
            {!looker && <option value="">None can go</option>}
            {lookers.map(({ squadron, nmi }) => <option key={squadron.id} value={squadron.id}>{squadron.name}, {squadron.homeName.replace(/ \(.*/, '')}, {formatNmi(nmi)}</option>)}
          </select>
        </label>
        <label className="field look-count">
          <span>Aircraft</span>
          <select value={sent} disabled={!looker} {...whyTip('Aircraft', why)} onChange={event => setAircraft(Number(event.target.value))}>
            {COUNTS.filter(count => count <= Math.max(1, free)).map(count => <option key={count} value={count}>{count}</option>)}
          </select>
        </label>
        <button type="submit" className="primary" disabled={!looker} {...whyTip('Order a look', why)}>Order a look</button>
      </form>
      <p className="hint look-note">
        {looking ? (looking.filmAt === undefined ? 'An aircraft has been sent to look.' : `The film will be read at about ${formatTime(looking.filmAt).split(', ')[1]}.`) : why ?? (looker ? `It would be over ${base.name.replace(/ \(.*/, '')} by day, at about ${formatTime(looker.over)}. The enemy will most likely see it.` : '')}
      </p>
    </section>
  )
}
