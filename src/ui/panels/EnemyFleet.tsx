import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { ClaimView, EnemyFleetView, EnemyTypeView, PlacedShips } from '../../sim/staffView.ts'
import { contactAge } from '../chart/draw.ts'
import { formatPosition } from '../format.ts'
import { SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'

interface EnemyFleetProps {
  fleet: EnemyFleetView
  time: number
  onJudge: (claimId: number, believed: boolean) => void
}

/** The claims shown until the rest are asked for. */
const CLAIMS_SHOWN = 8

const plainBase = (name: string): string => name.replace(/ \(.*/, '')

/** "2 at Truk, by their last sighting" */
function placed(place: PlacedShips, time: number): string {
  const count = Number.isInteger(place.count) ? `${place.count}` : place.count < 0.95 ? 'perhaps 1' : `about ${Math.round(place.count)}`
  const at = place.baseName === undefined ? `at sea near ${formatPosition(place.at)}` : `at ${plainBase(place.baseName)}`
  const ago = `${contactAge(time - place.asOf)} ago`
  switch (place.from) {
    case 'contact': return `${count} ${at}, seen ${ago}`
    case 'lastSeen': return `${count} ${at}, by a sighting ${ago}`
    case 'list': return `${count} ${at}`
    case 'signals': return `${count} ${at}, by signals intelligence`
  }
}

function TypeLine({ line, time }: { line: EnemyTypeView; time: number }) {
  const known = line.places.filter(place => place.from !== 'list')
  const rest = line.places.filter(place => place.from === 'list')
  return (
    <li>
      <span className="enemy-type">{SHIP_TYPE_LABELS[line.type].many}</span>
      <span className="enemy-count">{line.listed} listed, {line.claimed} claimed sunk, {line.afloat} believed afloat</span>
      {line.places.length > 0 && (
        <span className="enemy-places">
          {[...known.map(place => placed(place, time)), ...(rest.length > 0 ? [`${known.length > 0 ? 'the rest thought' : 'Thought'} to be at his fleet bases: ${rest.map(place => placed(place, time)).join(', ')}`] : [])].join('; ')}.
        </span>
      )}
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
export function EnemyFleet({ fleet, time, onJudge }: EnemyFleetProps) {
  const [all, setAll] = useState(false)
  const types = SHIP_TYPE_ORDER.flatMap(type => fleet.types.find(each => each.type === type) ?? []).filter(line => line.listed > 0 || line.afloat > 0 || line.claimed > 0)
  if (types.length === 0) return null
  const claims = all ? fleet.claims : fleet.claims.slice(0, CLAIMS_SHOWN)
  return (
    <>
      <h3>The enemy's fleet, as believed</h3>
      <ul className="enemy-fleet">{types.map(line => <TypeLine key={line.type} line={line} time={time} />)}</ul>
      <h3>Ships claimed sunk</h3>
      {fleet.claims.length === 0 && <p className="hint">No warship of his has been claimed sunk. Claims can be wrong: you can strike out one you doubt.</p>}
      <ul className="claim-list">{claims.map(claim => <ClaimLine key={claim.id} claim={claim} onJudge={onJudge} />)}</ul>
      {fleet.claims.length > CLAIMS_SHOWN && <button type="button" onClick={() => setAll(!all)}>{all ? 'Show the latest only' : `Show all ${fleet.claims.length}`}</button>}
    </>
  )
}
