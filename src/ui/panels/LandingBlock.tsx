import type { LandingPartyView } from '../../sim/landingView.ts'
import { tip, whyTip } from '../help/tip.ts'
import { LAND_ORDERS } from './landOrders.ts'
import { type LandingPlace, aboardWords, ashoreWords, enemyWords } from './landingWords.ts'

interface LandingBlockProps {
  /** What the force it is for has aboard and can do; none where men are ashore with no force of theirs off the beach. */
  party: LandingPartyView | undefined
  /** The force's name with the way to open it, on the base's own panel. */
  force?: { name: string; onOpen: () => void } | undefined
  place: LandingPlace | undefined
  time: number
  onLand: (baseId: string) => void
  onTakeOff: (stop: boolean) => void
  onLandOrders: (baseId: string, attack: boolean | null) => void
  /** Opens the base, from a force's card: its own force lies over it on the chart. */
  onBase?: ((baseId: string) => void) | undefined
}

const NOT_NEAR = 'It must lie within 10 nautical miles of an enemy base.'
const NO_FORCE = 'No force of yours lies off here.'

/**
 * A landing in one place (`doc/interface.md`, "Landings"): the men aboard and what is believed of the enemy there, the order to land them or
 * take them off, and the order to those ashore. On the card of a force with troops, and on the base's panel. Its lines
 * keep their room, and what can't be done yet is dimmed in its place.
 */
export function LandingBlock({ party, force, place, time, onLand, onTakeOff, onLandOrders, onBase }: LandingBlockProps) {
  const at = party?.at
  const landing = party?.doing?.what === 'landing'
  const takingOff = party?.doing?.what === 'takingOff'
  const stores = party !== undefined && party.aboard === 0 && at?.off === true && at.landRefused === undefined
  const noLand = !party ? NO_FORCE : landing ? 'They are going ashore.' : !at?.off ? NOT_NEAR : at.landRefused
  const noTakeOff = !party ? NO_FORCE : !at?.off ? NOT_NEAR : at.takeOffRefused
  const noOrders = place?.ours && place.attacking ? undefined : 'You have no men fighting ashore there.'
  const land = `${stores ? 'Land the stores' : 'Land troops'}${place ? ` at ${place.name}` : ''}`
  return (
    <section className="landing-block" aria-label="Landing">
      <p>
        {force ? <><button type="button" className="link" onClick={force.onOpen}>{force.name}</button>: </> : null}<b>{aboardWords(party)}</b>{' '}
        {place && <>The enemy at {onBase ? <button type="button" className="link" onClick={() => onBase(place.base)}>{place.name}</button> : place.name}: {enemyWords(place, time)}</>}
      </p>
      <div className="landing-buttons">
        <button type="button" className={noLand === undefined ? 'primary' : undefined} disabled={noLand !== undefined} {...(noLand === undefined ? tip(land, { line: 'Puts the men and stores ashore, 600 men an hour. The ships lie there until they are done.' }) : whyTip(land, noLand))} onClick={() => place && onLand(place.base)}>{land}</button>
        <button type="button" aria-pressed={takingOff} disabled={!takingOff && noTakeOff !== undefined} {...(takingOff || noTakeOff === undefined ? tip('Take the men off', { line: takingOff ? 'Press again to leave off.' : 'Brings your men ashore there back aboard, 600 an hour.' }) : whyTip('Take the men off', noTakeOff))} onClick={() => onTakeOff(takingOff)}>Take the men off</button>
      </div>
      <div className="landing-keys" role="group" aria-label="Orders to your men ashore">
        <span>Ashore</span>
        {LAND_ORDERS.map(each => <button key={each.label} type="button" aria-pressed={noOrders === undefined && place?.ordered === each.attack} disabled={noOrders !== undefined} {...(noOrders === undefined ? tip(each.label, { line: each.line }) : whyTip(each.label, noOrders))} onClick={() => place && onLandOrders(place.base, each.attack)}>{each.label}</button>)}
      </div>
      <p className="landing-stands">{ashoreWords(party, place)}</p>
    </section>
  )
}
