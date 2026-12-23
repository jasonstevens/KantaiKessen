import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { ClaimView, EnemyFleetView, EnemyTypeView, PlacedShips } from '../../sim/staffView.ts'
import { contactAge } from '../chart/draw.ts'
import { formatPosition } from '../format.ts'
import { tip, whyTip } from '../help/tip.ts'
import { SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'

interface EnemyFleetProps {
  fleet: EnemyFleetView
  time: number
  onJudge: (claimId: number, believed: boolean) => void
  /** Why no aircraft can be sent to look into a base, if none can. */
  whyNoLook: (baseId: string) => string | undefined
  onLook: (baseId: string) => void
}

/** The claims shown until the rest are asked for. */
const CLAIMS_SHOWN = 8

/** Why the staff has them there, and how long ago that was. */
export function placedBy(place: Pick<PlacedShips, 'asOf' | 'from' | 'notFound'>, time: number): string {
  const ago = place.asOf === undefined ? undefined : `${contactAge(time - place.asOf)} ago`
  switch (place.from) {
    case 'contact': return `Seen ${ago}`
    case 'lastSeen': return `Last seen near there ${ago}`
    case 'list': return place.notFound ? 'Not found when looked for, and put there for want of anywhere better' : ago ? `By the list; some seen there ${ago}` : 'By the list: nobody has seen them there'
    case 'look': return `Counted from the air ${ago}`
    case 'signals': return 'By signals intelligence'
  }
}

/** "4 fleet carriers, about 2 battleships": whole ships where they were counted, and a round number where they are shared out. */
export function placedText(types: PlacedShips['types']): string {
  const parts = SHIP_TYPE_ORDER.flatMap(type => {
    const count = types[type] ?? 0
    const ships = Math.round(count)
    return ships > 0 ? [`${Number.isInteger(count) ? '' : 'about '}${ships} ${(ships === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many).toLowerCase()}`] : []
  })
  return parts.length > 0 ? parts.join(', ') : 'perhaps a ship or two'
}

function TypeLine({ line }: { line: EnemyTypeView }) {
  return (
    <li>
      <span className="enemy-type">{SHIP_TYPE_LABELS[line.type].many}</span>
      <span className="enemy-count">{line.listed} listed, {line.claimed} claimed sunk, {line.afloat} believed afloat</span>
    </li>
  )
}

/** One place the staff has some of them, and the button that sends an aircraft to look. */
function PlaceLine({ place, time, why, onLook }: { place: PlacedShips; time: number; why: string | undefined; onLook: EnemyFleetProps['onLook'] }) {
  const { baseId } = place
  const refused = baseId === undefined ? 'They are at sea: search for them.' : why
  return (
    <li className="enemy-place">
      <span className="enemy-type">{place.baseName ?? `At sea near ${formatPosition(place.at)}`}</span>
      <span className="enemy-count">{placedText(place.types)}</span>
      <span className="enemy-places">{placedBy(place, time)}.</span>
      <button type="button" className="claim-judge" aria-label={`Look at ${place.baseName ?? 'them'}`} disabled={refused !== undefined} {...(refused ? whyTip('Look', refused) : tip('Look', { line: 'Send an aircraft to count what lies there.' }))} onClick={() => baseId !== undefined && onLook(baseId)}>Look</button>
    </li>
  )
}

const BY: Record<ClaimView['by'], string> = { aircraft: 'aircraft', ships: 'ships', submarine: 'a submarine' }
const STRUCK: Record<NonNullable<ClaimView['struck']>, string> = { count: 'struck out: more have been seen than that leaves', player: 'struck out by you', sighted: 'struck out: sighted since' }

function ClaimLine({ claim, onJudge }: { claim: ClaimView; onJudge: EnemyFleetProps['onJudge'] }) {
  const type = SHIP_TYPE_LABELS[claim.type].one
  const struck = claim.struck !== undefined
  return (
    <li className={struck ? 'claim-line claim-struck' : 'claim-line'}>
      <span className="claim-what">{claim.name ? `${claim.name}, ${type.toLowerCase()}` : type}</span>
      <span className="claim-how">
        {formatTime(claim.time).split(',')[0]}, by {BY[claim.by]}: {claim.grounds === 'seen' ? 'seen to sink' : 'claimed'}
        {claim.struck ? `; ${STRUCK[claim.struck]}` : claim.held ? '; confirmed by you' : ''}
      </span>
      <button type="button" className="claim-judge" aria-label={`${struck ? 'Restore' : 'Strike out'} the claim of ${claim.name ?? type.toLowerCase()}`} onClick={() => onJudge(claim.id, struck)}>{struck ? 'Restore' : 'Strike out'}</button>
    </li>
  )
}

/** The enemy's fleet as the staff believes it: what is listed, claimed sunk and believed afloat, and where; and the claims. */
export function EnemyFleet({ fleet, time, onJudge, whyNoLook, onLook }: EnemyFleetProps) {
  const [all, setAll] = useState(false)
  const types = SHIP_TYPE_ORDER.flatMap(type => fleet.types.find(each => each.type === type) ?? []).filter(line => line.listed > 0 || line.afloat > 0 || line.claimed > 0)
  if (types.length === 0) return null
  const claims = all ? fleet.claims : fleet.claims.slice(0, CLAIMS_SHOWN)
  return (
    <>
      <h3>The enemy's fleet, as believed</h3>
      <ul className="enemy-fleet">{types.map(line => <TypeLine key={line.type} line={line} />)}</ul>
      <h3>Where they are</h3>
      {fleet.places.length === 0 && <p className="hint">None of his heavy ships is believed afloat.</p>}
      <ul className="enemy-fleet enemy-where">
        {fleet.places.map(place => <PlaceLine key={`${place.from} ${place.baseId ?? `${place.at.lat} ${place.at.lon}`} ${place.asOf ?? ''}`} place={place} time={time} why={place.baseId === undefined ? undefined : whyNoLook(place.baseId)} onLook={onLook} />)}
        {fleet.places.some(place => place.notFound) && <li><span className="enemy-type">Not found</span><span className="enemy-places">Every harbour they might be in has been looked into lately, and the rest of his heavy ships were in none of them.</span></li>}
      </ul>
      <h3>Ships claimed sunk</h3>
      {fleet.claims.length === 0 && <p className="hint">No warship of his has been claimed sunk. Claims can be wrong: you can strike out one you doubt.</p>}
      <ul className="claim-list">{claims.map(claim => <ClaimLine key={claim.id} claim={claim} onJudge={onJudge} />)}</ul>
      {fleet.claims.length > CLAIMS_SHOWN && <button type="button" onClick={() => setAll(!all)}>{all ? 'Show the latest only' : `Show all ${fleet.claims.length}`}</button>}
    </>
  )
}
