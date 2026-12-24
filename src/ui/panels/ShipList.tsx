import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { ShipView, TaskForceView } from '../../sim/view.ts'
import { ShipTypeSymbol } from '../symbols/ShipTypeSymbol.tsx'
import { SHIP_PREFIXES, SHIP_TYPE_LABELS, SHIP_TYPE_ORDER, classOf } from '../labels.ts'
import { tip, whyTip } from '../help/tip.ts'

interface ShipListProps {
  ships: readonly ShipView[]
  /** With these, each ship that can sail has a tick box, for choosing ships to form up or detach. */
  chosen?: ReadonlySet<string>
  onChoose?: (shipId: string, chosen: boolean) => void
  /** With this, each ship's name opens her own panel. */
  onShip?: (shipId: string) => void
  /** With this, a ship lying where she can be rebuilt has the order for it. */
  onRebuild?: (shipId: string, classId: string) => void
  /** With this, a ship with a refit due or in hand can have it put off, or the putting off taken back. */
  onDeferRefit?: (shipId: string, defer: boolean) => void
  /** With this, a recalled ship can be kept in the theatre, or let go after all. */
  onKeepShip?: (shipId: string, keep: boolean) => void
  /** With this, a damaged ship in a yard's hands can be patched to go on elsewhere, or mended where she is after all. */
  onPatchShip?: (shipId: string, patch: boolean) => void
}

/** A reason for being laid up longer than this folds away under the day she is fit for sea. */
const LONG_REASON = 60

/** A rebuild open to a ship, in words: what she would become, where and how long. */
export function rebuildNote(rebuild: NonNullable<ShipView['rebuilds']>[number]): string {
  return `Can be rebuilt as ${rebuild.as} at ${rebuild.yards.join(' or ')}: ${rebuild.days} days in the yard.`
}

/** A ship's minor refit in words: "Refit due: <class> (<days> days)", or "In refit until <day>". */
export function refitNote(refit: NonNullable<ShipView['refit']>): string {
  return refit.until === undefined ? `Refit due: ${refit.as} (${refit.days} days)` : `In refit until ${formatTime(refit.until).split(',')[0]}`
}

/**
 * A ship's minor refit, with the switch that puts it off until she next sails from port (or takes that back). The
 * switch keeps its size whichever way it is set.
 */
export function RefitLine({ refit, onDefer }: { refit: NonNullable<ShipView['refit']>; onDefer?: ((defer: boolean) => void) | undefined }) {
  const label = refit.deferred ? 'Take refit' : 'Defer refit'
  return (
    <span className="ship-laid-up ship-rebuild">
      {refitNote(refit)}
      {onDefer && (
        <button
          type="button"
          className="refit-defer"
          aria-pressed={refit.deferred ?? false}
          {...tip(refit.deferred ? 'Put off until she next sails from port; take it back to have her refitted at the next yard she lies at' : 'Put off until she next sails from port')}
          onClick={() => onDefer(!refit.deferred)}
        >
          <span>{label}</span>
          <span aria-hidden="true">{refit.deferred ? 'Defer refit' : 'Take refit'}</span>
        </button>
      )}
    </span>
  )
}

/** A ship's recall in words: "Recalled 13 February 1943", or "Kept in the theatre". */
export function recallNote(recall: NonNullable<ShipView['recall']>): string {
  return recall.kept ? 'Kept in the theatre' : `Recalled ${formatTime(recall.time).split(',')[0]}`
}

/**
 * A ship's recall from the theatre, with the switch that keeps her here for good (or lets her go after all). The
 * words and the switch keep their size whichever way it is set.
 */
export function RecallLine({ recall, onKeep }: { recall: NonNullable<ShipView['recall']>; onKeep?: ((keep: boolean) => void) | undefined }) {
  const label = recall.kept ? 'Let her go' : 'Keep her'
  return (
    <span className="ship-laid-up ship-rebuild">
      <span className="recall-keep">
        <span>{recallNote(recall)}</span>
        <span aria-hidden="true">{recallNote(recall.kept ? { time: recall.time } : { ...recall, kept: true })}</span>
      </span>
      {onKeep && (
        <button
          type="button"
          className="recall-keep"
          aria-pressed={recall.kept ?? false}
          title={recall.kept ? 'She leaves from the first port she lies at once her recall has come' : 'Keep her in the theatre for the rest of the war'}
          onClick={() => onKeep(!recall.kept)}
        >
          <span>{label}</span>
          <span aria-hidden="true">{recall.kept ? 'Keep her' : 'Let her go'}</span>
        </button>
      )}
    </span>
  )
}

/** A ship's patching for passage in words: what it could come to until it is ordered, when it will be done once it is, or why it can't be. */
export function passageNote(passage: NonNullable<ShipView['passage']>): string {
  if ('refused' in passage) return passage.refused
  const by = formatTime(passage.ready).split(',')[0]
  if (passage.state === undefined) return `Could be patched by ${by}, ${passage.knots > 0 ? `for ${passage.knots} knots` : 'to go in tow'}`
  const knots = passage.knots > 0 ? `${passage.knots} knots` : 'in tow'
  return passage.state === 'patched' ? `Patched for passage, ${knots}; not mended` : `Patched for passage by ${by}, ${knots}`
}

const days = (count: number): string => `${count.toLocaleString('en-GB')} ${count === 1 ? 'day' : 'days'}`

/** How long she would be mending where she lies and by going on, in days from now, and what the staff does of itself. */
export function mendingNote(passage: NonNullable<ShipView['passage']>): string {
  if ('refused' in passage) return ''
  const { here, onward, staff, state } = passage
  const ways = onward ? `Mended here in ${days(here)}; at ${onward.name} in ${days(onward.days)}, with the way there.` : `Mended here in ${days(here)}; no better port is in her reach.`
  const itself = staff === undefined ? '' : state !== undefined ? ' The staff sends her on when she is ready.' : staff === 'keeps' ? ' The staff leaves her here unless the port is threatened.' : ' The staff sends her on by itself if that is much sooner.'
  return `${ways}${itself}`
}

/**
 * The switch that has a damaged ship patched to go on elsewhere, or mended where she lies after all. It keeps its place
 * and size whichever way it is set, and is dimmed where she can't be patched, with why beside it.
 */
export function PassageLine({ passage, onPatch }: { passage: NonNullable<ShipView['passage']>; onPatch?: ((patch: boolean) => void) | undefined }) {
  const refused = 'refused' in passage
  const set = !refused && passage.state !== undefined
  return (
    <span className="ship-laid-up ship-passage">
      <span className="passage-note">
        <span>{passageNote(passage)}</span>
        {!refused && passage.state !== 'patched' && <span aria-hidden="true">{passageNote({ ready: passage.ready, knots: passage.knots, here: passage.here, ...(!set && { state: 'ordered' }) })}</span>}
      </span>
      {onPatch && (
        <button
          type="button"
          className="refit-defer"
          disabled={refused} {...whyTip('Patch her', refused && passage.refused)}
          aria-pressed={set}
          {...(refused ? {} : tip(set ? 'Give her back to the yard, to be mended where she lies' : 'Stop her holes and send her on to a port that can mend her: she is slow, and what is wrecked stays wrecked'))}
          onClick={() => onPatch(!set)}
        >
          <span>{set ? 'Mend her here' : 'Patch her'}</span>
          <span aria-hidden="true">{set ? 'Patch her' : 'Mend her here'}</span>
        </button>
      )}
      {!refused && <span className="passage-note passage-ways"><span>{mendingNote(passage)}</span>{passage.state !== 'patched' && <span aria-hidden="true">{mendingNote({ ...passage, state: set ? undefined : 'ordered' })}</span>}</span>}
    </span>
  )
}

/** A damaged ship's state in a few words. */
export function damageNote(ship: ShipView): string | undefined {
  const damage = ship.damage
  if (!damage) return undefined
  if (damage.abandoned) return 'Abandoned'
  const parts = [
    damage.salvageParty ? 'salvage party aboard' : '',
    damage.fires > 0 ? 'on fire' : '',
    damage.flooding > 0.05 ? `flooding (${Math.round(damage.flooding * 100)}%)` : '',
    Math.abs(damage.list) >= 3 ? `listing ${Math.abs(damage.list).toFixed(0)}°` : '',
    damage.turretsOut > 0 ? `${damage.turretsOut} ${damage.turretsOut === 1 ? 'turret' : 'turrets'} out` : '',
    damage.maxSpeedKnots < ship.maxSpeedKnots * 0.9 ? `best speed ${Math.round(damage.maxSpeedKnots)} knots` : '',
  ].filter(Boolean)
  const text = parts.length > 0 ? parts.join(', ') : 'damaged'
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function shipTitle(ship: ShipView): string {
  return `${SHIP_PREFIXES[ship.navy]} ${ship.name}`.trim()
}

/** What a task force is listed and charted as: a force of one ship is her own title, and says so if she is a hulk adrift. */
export function forceTitle(taskForce: TaskForceView): string {
  const ship = taskForce.ships.length === 1 ? taskForce.ships[0] : undefined
  return ship ? `${shipTitle(ship)}${taskForce.disabled?.left === undefined ? '' : ', adrift'}` : taskForce.name
}

/** A ship's fuel as a share of what her tanks hold. */
export function fuelPercent(ship: ShipView): number {
  return Math.round((ship.fuelTons / ship.fuelCapacityTons) * 100)
}

/** Ships listed under their types, the heaviest first, each with its class, fuel and whether it can sail. */
export function ShipList({ ships, chosen, onChoose, onShip, onRebuild, onDeferRefit, onKeepShip, onPatchShip }: ShipListProps) {
  const [asked, setAsked] = useState<string>()
  return (
    <>
      {SHIP_TYPE_ORDER.map(type => {
        const ofType = ships.filter(ship => ship.type === type).sort((a, b) => a.name.localeCompare(b.name))
        if (ofType.length === 0) return null
        return (
          <section key={type} className="ship-group">
            <h3>
              <ShipTypeSymbol type={type} />
              {ofType.length === 1 ? SHIP_TYPE_LABELS[type].one : SHIP_TYPE_LABELS[type].many}
            </h3>
            <ul>
              {ofType.map(ship => {
                const percent = fuelPercent(ship)
                const title = shipTitle(ship)
                const damage = damageNote(ship)
                const name = onShip ? <button type="button" className="link" onClick={() => onShip(ship.id)}>{title}</button> : title
                return (
                  <li key={ship.id}>
                    {chosen && onChoose && !ship.laidUp ? (
                      <label className="ship-name">
                        <input type="checkbox" checked={chosen.has(ship.id)} onChange={event => onChoose(ship.id, event.target.checked)} />
                        {name}
                      </label>
                    ) : (
                      <span className="ship-name">{name}</span>
                    )}
                    <span className="ship-class">{classOf(ship.className)}{ship.berth && ` · berth ${ship.berth.name}`}</span>
                    <span className={percent <= 25 ? 'ship-fuel low' : 'ship-fuel'} {...tip(`${Math.round(ship.fuelTons).toLocaleString('en-GB')} of ${ship.fuelCapacityTons.toLocaleString('en-GB')} tons of fuel`)}>
                      {percent}%
                    </span>
                    {ship.passage && <PassageLine passage={ship.passage} onPatch={onPatchShip && (patch => onPatchShip(ship.id, patch))} />}
                    {damage && <span className="ship-damage">{ship.damage && ship.damage.decisions > 0 ? `${damage}. Decision waiting` : damage}</span>}
                    {ship.laidUp && ship.laidUp.why.length <= LONG_REASON && <span className="ship-laid-up">{ship.laidUp.why}; fit for sea {formatTime(ship.laidUp.until).split(',')[0]}</span>}
                    {ship.laidUp && ship.laidUp.why.length > LONG_REASON && (
                      <details className="ship-laid-up">
                        <summary>Laid up; fit for sea {formatTime(ship.laidUp.until).split(',')[0]}</summary>
                        {ship.laidUp.why}
                      </details>
                    )}
                    {ship.refit && <RefitLine refit={ship.refit} onDefer={onDeferRefit && (defer => onDeferRefit(ship.id, defer))} />}
                    {ship.recall && <RecallLine recall={ship.recall} onKeep={onKeepShip && (keep => onKeepShip(ship.id, keep))} />}
                    {ship.rebuilds?.map(rebuild => {
                      const key = `${ship.id}:${rebuild.class}`
                      if (rebuild.cannot || !onRebuild) return <span key={key} className="ship-laid-up">{rebuildNote(rebuild)}</span>
                      return (
                        <span key={key} className="ship-laid-up ship-rebuild">
                          {asked === key ? (
                            <>
                              {rebuild.days} days in the yard, and it can't be cancelled.
                              <button type="button" className="primary" onClick={() => { setAsked(undefined); onRebuild(ship.id, rebuild.class) }}>Rebuild</button>
                              <button type="button" onClick={() => setAsked(undefined)}>Not now</button>
                            </>
                          ) : (
                            <button type="button" onClick={() => setAsked(key)}>Rebuild as {rebuild.as}</button>
                          )}
                        </span>
                      )
                    })}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </>
  )
}
