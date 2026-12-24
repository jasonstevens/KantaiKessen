import { type ReactNode, useMemo, useState } from 'react'
import { formatTime, formatZone, zoneOffsetHours } from '../../sim/core/clock.ts'
import type { BattleOrdersChange } from '../../sim/command.ts'
import type { BaseView, ContactView, SideView, TaskForceView } from '../../sim/view.ts'
import { routeLengthNmi } from '../../sim/world/pathfinding.ts'
import { formatBearing, formatDuration, formatNmi, formatPosition } from '../format.ts'
import { boundOf, plainName, reachLine } from '../intel/bound.ts'
import { describeLight, describeWeather } from '../intel/conditions.ts'
import { BattleOrders } from './BattleOrders.tsx'
import { FunctionIcon, type FunctionIconName } from '../symbols/FunctionIcon.tsx'
import { SHIP_TYPE_LABELS, SHIP_TYPE_ORDER } from '../labels.ts'
import { FlightDeck } from './FlightDeck.tsx'
import { PanelFrame } from './PanelFrame.tsx'
import type { LoneParts } from './ShipPanel.tsx'
import { describeMission, repairsInWords } from './TaskForceMission.tsx'
import { ShipList, damageNote, fuelPercent, shipTitle } from './ShipList.tsx'
import { AwaitingMark } from '../symbols/AwaitingMark.tsx'
import { StaffMark } from '../symbols/StaffMark.tsx'
import { HelpButton } from '../help/HelpButton.tsx'
import type { ManualPageId } from '../help/manual/pages.ts'
import { tip, whyTip } from '../help/tip.ts'

/** What a task force's card opens as a sheet. In the order of its buttons. */
export const TASK_FORCE_FUNCTIONS = ['orders', 'airOperations', 'flightDeck', 'ships', 'supply', 'conditions'] as const
export type TaskForceFunction = (typeof TASK_FORCE_FUNCTIONS)[number]

const FUNCTION_LABELS: Record<TaskForceFunction, string> = {
  airOperations: 'Air operations',
  conditions: 'Conditions',
  flightDeck: 'Flight deck',
  orders: 'Orders',
  ships: 'Ships',
  supply: 'Supply',
}

/** What each function does, for its tooltip, and the Field Manual page its sheet's "?" opens. */
export const FUNCTION_HELP: Record<TaskForceFunction, { line: string; page: ManualPageId }> = {
  airOperations: { line: 'Searches, strikes and fighter patrols from her carriers.', page: 'air' },
  conditions: { line: 'The light, weather and sea where she is.', page: 'chart' },
  flightDeck: { line: "What is on each carrier's deck and in her hangar.", page: 'air' },
  orders: { line: 'Speed, destination and mission.', page: 'taskForces' },
  ships: { line: 'Each ship: her fuel and her damage.', page: 'taskForces' },
  supply: { line: 'Cargo, troops, landings and patrols.', page: 'supply' },
}

/** Why a function's button is dimmed, where it can be. */
const FUNCTION_UNAVAILABLE: Partial<Record<TaskForceFunction, string>> = {
  airOperations: 'No aircraft in this task force.',
  flightDeck: 'No carrier in this task force.',
}

/** A type's ships fold into one line on the card once there are more than this many. */
const FOLD_ABOVE = 6

interface TaskForcePanelProps {
  taskForce: TaskForceView
  /** The side's other task forces and its bases, to name the ones this force can join or enter. */
  taskForces: readonly TaskForceView[]
  bases: readonly BaseView[]
  contacts: readonly ContactView[]
  time: number
  /** The name offered for a task force detached from this one. */
  suggestedName: string
  /** The enemy's airfields and how far his bombers reach, as the chart draws them. */
  enemyAir: SideView['enemyAir']
  /** "Set destination" is pressed: the next click on the chart is where it goes. */
  aiming: boolean
  onAim: (on: boolean) => void
  /** Sends it right in to an enemy base, or has it stop off it. */
  onRightIn: (base: BaseView, rightIn: boolean) => void
  onSpeed: (knots: number) => void
  onClearRoute: () => void
  onDetach: (shipIds: string[], name: string) => void
  onEnterPort: (baseId: string) => void
  onJoin: (intoId: number) => void
  onShip: (shipId: string) => void
  /** Opens an admiral in the Admirals panel. */
  onAdmiral: (admiralId: string) => void
  /** Opens a fleet in the Admirals panel, or the list of fleets with none given. */
  onFleet: (fleetId: number | undefined) => void
  onOrders: (orders: BattleOrdersChange) => void
  onLaunchTorpedoes: () => void
  onBattleView: () => void
  /** Whether the chart is following the force in its battle. */
  battleView?: boolean | undefined
  /** The sheet that is open, kept by the caller so it stays open from one task force to the next. */
  sheet: TaskForceFunction | undefined
  onSheet: (sheet: TaskForceFunction | undefined) => void
  onClose: () => void
  /** Its aircraft free to be given a mission; undefined where it has no squadrons. */
  aircraftReady: number | undefined
  /** How many of them are up. */
  aircraftAloft?: number
  /** Who is flying its aircraft, where it has any, and the way to leave them to the staff or take them back. */
  airLine?: ReactNode
  /** Since when it has been under attack from the air, while it is. */
  underAirAttack?: number | undefined
  /** Its air operations, where it has aircraft. */
  air?: ReactNode
  /** Its cargo, convoy run, landing or patrol, where it has one. */
  logistics?: ReactNode
  /** What its cargo and boats can be ordered to do: land troops, patrol. */
  logisticsOrders?: ReactNode
  /** The landing: for a force with men aboard, or lying off men of its side's who are fighting ashore. */
  landing?: ReactNode
  mission?: ReactNode
  /** Its fuel on the card: a ship running dry, ships in tow, a rendezvous for oil, fuelling at sea. */
  fuel?: ReactNode
  /** Its fuel on the orders sheet: whether it can get where it is going, and meeting an oiler. */
  fuelOrders?: ReactNode
  /** Where it is one ship: her own panel, given the force's parts, stands in place of its card. */
  lone?: ((parts: LoneParts) => ReactNode) | undefined
}

/** The functions a force of one ship keeps as sheets: her orders and her flight deck are tabs of her panel, and she has no ships to list. */
const LONE_FUNCTIONS: readonly TaskForceFunction[] = ['airOperations', 'supply', 'conditions']

export function TaskForcePanel(props: TaskForcePanelProps) {
  const { taskForce, time, aircraftAloft: aloft = 0 } = props
  // The speed being typed, until it is entered; undefined shows the task force's own.
  const [typed, setTyped] = useState<string>()
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set())
  const [typedName, setTypedName] = useState<string>()
  const zone = zoneOffsetHours(taskForce.position.lon)
  const remaining = routeLengthNmi(taskForce.position, taskForce.route)
  const under = taskForce.route.length > 0 && taskForce.speedKnots > 0 && !taskForce.outOfFuel
  const picked = taskForce.ships.filter(ship => chosen.has(ship.id)).map(ship => ship.id)
  const name = typedName ?? props.suggestedName
  const lowest = taskForce.ships.reduce<number | undefined>((least, ship) => Math.min(least ?? 100, fuelPercent(ship)), undefined)
  const base = props.bases.find(candidate => candidate.id === taskForce.atBase)
  const alongside = props.taskForces.filter(other => taskForce.alongside.includes(other.id))

  function enter(): void {
    if (typed === undefined) return
    const knots = Number(typed)
    if (typed.trim() !== '' && knots >= 0) props.onSpeed(knots)
    setTyped(undefined)
  }

  const carriers = taskForce.ships.filter(ship => ship.deck)
  const has: Record<TaskForceFunction, boolean> = {
    airOperations: props.aircraftReady !== undefined,
    conditions: true,
    flightDeck: carriers.length > 0,
    orders: true,
    ships: true,
    supply: true,
  }
  const sheet = props.sheet !== undefined && has[props.sheet] && (!props.lone || LONE_FUNCTIONS.includes(props.sheet)) ? props.sheet : undefined
  const bound = boundOf(taskForce, props.bases)
  /** The enemy's base it has reached, or one of its own being fought for. */
  const off = props.bases.find(candidate => candidate.id === taskForce.offBase)
  const { landingParty: party } = taskForce
  const ashore = party?.at && party.doing && `${party.doing.what === 'takingOff' ? 'Taking men off' : 'Landing'} at ${party.at.name}.`
  const lone = taskForce.ships.length === 1
  const it = lone ? 'she' : 'it'
  const { position, route, speedKnots } = taskForce
  const reach = useMemo(() => reachLine(position, route, speedKnots, props.enemyAir, props.bases), [position, route, speedKnots, props.enemyAir, props.bases])
  const enemyBase = bound?.base && bound.base.side !== taskForce.side ? bound.base : undefined
  // Only a force of the player's own, going there for nothing already ordered, can be told to go in or stand off.
  const mayChoose = !taskForce.staff && !taskForce.mission && taskForce.landing?.base !== enemyBase?.id && taskForce.bombarding?.base !== enemyBase?.id
  const carrier = taskForce.standOffNmi > 100
  const choosing = `Click the chart where ${it} is to go, or a base on it. Esc cancels.`
  const doing = taskForce.mission && describeMission(taskForce.mission, id => props.bases.find(each => each.id === id)?.name ?? id, id => props.taskForces.find(each => each.id === id)?.name ?? 'a task force')
  const note = (
    <div className="route-note" aria-label="The way" role="group">
      {lone && props.aiming ? <span>{choosing}</span> : (
        <>
          {enemyBase && bound?.offNmi !== undefined && (
            <span>
              Stops {formatNmi(bound.offNmi)} off {plainName(enemyBase.name)}{carrier ? ': striking distance, clear of its guns' : ', clear of its guns'}.{' '}
              {mayChoose && <button type="button" className="link" onClick={() => props.onRightIn(enemyBase, true)}>Go right in</button>}
            </span>
          )}
          {enemyBase && bound?.offNmi === undefined && (
            <span>
              Goes right in to {plainName(enemyBase.name)}.{' '}
              {mayChoose && taskForce.standOffNmi > 0 && <button type="button" className="link" onClick={() => props.onRightIn(enemyBase, false)}>Stop {formatNmi(taskForce.standOffNmi)} off</button>}
            </span>
          )}
          {lone && !bound && taskForce.mission && <span>{doing}</span>}
          {reach && <span className="reach">{reach}</span>}
        </>
      )}
    </div>
  )

  // Set apart from what comes and goes with its state, and above it, so that never moves them.
  const way = (
    <>
        <div className="panel-buttons force-actions">
          <button type="button" className="set-destination" aria-pressed={props.aiming} {...tip('Set destination', { line: `Then click the chart where ${it} is to go, or a base. A right-click on the chart does the same.`, page: 'taskForces' })} onClick={() => props.onAim(!props.aiming)}>Set destination</button>
          <span className={taskForce.awaitingOrders ? 'awaiting-label' : 'awaiting-label none'} aria-hidden={!taskForce.awaitingOrders}><AwaitingMark />Awaiting orders</span>
        </div>
        {note}
        {props.airLine}
    </>
  )
  const actions = (
    <>
        {taskForce.outOfFuel && <p className="warning">Out of fuel: a ship's tanks are dry, and the task force can't make way.</p>}
        {props.fuel}
        {taskForce.intoWind && <p className="hint">Into the wind for flight operations, {formatBearing(taskForce.intoWind.heading)} at {taskForce.intoWind.speedKnots} knots: its route waits until its carriers are done.</p>}
        {!taskForce.intoWind && taskForce.keepingClear && <p className="hint">Keeping its carriers clear of enemy warships, {formatBearing(taskForce.keepingClear.heading)} at {taskForce.keepingClear.speedKnots} knots: its route waits until they are far enough off.</p>}
        {props.underAirAttack !== undefined && <p className="warning">Under attack from the air since {formatTime(props.underAirAttack)} GMT: her ships dodge for themselves, and any of them can be conned.</p>}
        {taskForce.engaged && <BattleOrders taskForce={taskForce} contacts={props.contacts} time={time} onOrders={props.onOrders} onLaunchTorpedoes={props.onLaunchTorpedoes} onBattleView={props.onBattleView} battleView={props.battleView} />}
        {(base || alongside.length > 0) && (
          <div className="panel-buttons">
            {base && <button type="button" className="primary" disabled={taskForce.unloading?.base === base.id} {...whyTip(`Enter port at ${base.name}`, taskForce.unloading?.base === base.id && 'Its cargo is going ashore: it goes in when it is empty.')} onClick={() => props.onEnterPort(base.id)}>Enter port at {base.name}{taskForce.repairs?.[base.id] === undefined ? '' : `: ${repairsInWords(taskForce.repairs[base.id])}`}</button>}
            {alongside.map(other => (
              <button key={other.id} type="button" onClick={() => props.onJoin(other.id)}>Join {other.name}</button>
            ))}
          </div>
        )}
    </>
  )
  const functions = (names: readonly TaskForceFunction[]) => (
        <div className="card-functions" role="group" aria-label="Functions">
          {names.map(name => (
            <button key={name} type="button" disabled={!has[name]} {...tip(FUNCTION_LABELS[name], { ...FUNCTION_HELP[name], why: has[name] ? undefined : FUNCTION_UNAVAILABLE[name] })} data-guide={`function-${name}`} aria-label={FUNCTION_LABELS[name]} aria-pressed={sheet === name} onClick={() => props.onSheet(sheet === name ? undefined : name)}>
              <FunctionIcon name={name satisfies FunctionIconName} height={name === 'flightDeck' || name === 'ships' ? 15 : 34} />
            </button>
          ))}
        </div>
  )
  const orders = (
              <>
                {props.mission}
                <section>
                  <label className="field">
                    <span>Speed (knots)</span>
                    <input
                      type="number"
                      min={0}
                      max={taskForce.maxSpeedKnots}
                      step="any"
                      value={typed ?? taskForce.speedKnots}
                      onChange={event => setTyped(event.target.value)}
                      onBlur={enter}
                      onKeyDown={event => {
                        if (event.key === 'Enter') enter()
                      }}
                    />
                  </label>
                  <dl className="orders-route">
                    <dt>Destination</dt>
                    <dd>{bound ? bound.where : taskForce.mission ? 'The staff sets it as the clock runs' : 'None yet'}</dd>
                    <dt>Distance to run</dt>
                    <dd>{bound ? formatNmi(remaining) : '–'}</dd>
                    <dt>Arrives</dt>
                    <dd>
                      {!bound ? '–' : under
                        ? `${formatTime(time + (remaining / taskForce.speedKnots) * 3600)} GMT, in ${formatDuration((remaining / taskForce.speedKnots) * 3600)}`
                        : 'Never, while stopped'}
                    </dd>
                  </dl>
                  <button type="button" disabled={!bound} {...whyTip('Clear route', !bound && 'It has no destination.')} onClick={props.onClearRoute}>Clear route</button>
                </section>
                {props.fuelOrders}
                {props.logisticsOrders}
              </>
  )

  return (
    <aside className="function-panel" aria-label="Task force">
      {props.lone ? props.lone({ actions: <>{way}{props.landing}{actions}</>, functions: functions(LONE_FUNCTIONS), orders, mark: taskForce.staff && <StaffMark side={taskForce.side} /> }) : (
      <PanelFrame
        help="taskForces"
        title={taskForce.name}
        sub={props.aiming ? choosing : bound
          ? <>To {bound.where}, {formatNmi(remaining)}{under ? `, arrives ${formatTime(time + (remaining / taskForce.speedKnots) * 3600)} GMT` : ''}</>
          : doing ?? ashore ?? (off ? `Lying off ${off.name}.` : 'No destination yet.')}
        subClass="bound-line"
        mark={taskForce.staff && <StaffMark side={taskForce.side} />}
        tiles={[
          taskForce.intoWind
            ? { label: 'Speed', value: `${taskForce.intoWind.speedKnots} knots`, note: `into the wind, ${formatBearing(taskForce.intoWind.heading)}` }
            : taskForce.keepingClear
            ? { label: 'Speed', value: `${taskForce.keepingClear.speedKnots} knots`, note: `clear of the enemy, ${formatBearing(taskForce.keepingClear.heading)}` }
            : { label: 'Speed', value: under ? `${taskForce.speedKnots} knots` : 'Stopped', ...(under && { note: `on ${formatBearing(taskForce.heading)}` }) },
          ...(lowest !== undefined ? [{ label: 'Fuel', value: `${lowest}%`, note: 'lowest ship' }] : []),
          ...(props.aircraftReady !== undefined ? [{ label: 'Aircraft', value: props.aircraftReady, note: aloft > 0 ? `ready, ${aloft} aloft` : 'ready, none aloft' }] : []),
        ]}
        onClose={props.onClose}
      >
        {/* First, so nothing said below moves them. */}
        {functions(TASK_FORCE_FUNCTIONS)}
        {way}
        <p className="flag-line">
          {taskForce.commander
            ? <>Commanded by <button type="button" className="link" onClick={() => taskForce.commander && props.onAdmiral(taskForce.commander.id)}>{taskForce.commander.title}</button></>
            : taskForce.incoming
              ? <span className="hint">No flag officer until <button type="button" className="link" onClick={() => taskForce.incoming && props.onAdmiral(taskForce.incoming.id)}>{taskForce.incoming.title}</button> arrives, {formatTime(taskForce.incoming.arrives)} GMT: until then, the staff's standard doctrine.</span>
              : <span className="hint">No flag officer: it fights by the staff's standard doctrine.</span>}
        </p>
        <p className="flag-line">
          {taskForce.fleet
            ? <>In <button type="button" className="link" onClick={() => props.onFleet(taskForce.fleet?.id)}>{taskForce.fleet.name}</button>{taskForce.fleet.ordersStand ? ', under its commander\'s orders' : ', which has no commander'}</>
            : <span className="hint">In no <button type="button" className="link" onClick={() => props.onFleet(undefined)}>fleet</button>.</span>}
        </p>
        {props.landing}
        {actions}
        <div className="card-ships">
          {SHIP_TYPE_ORDER.map(type => {
            const ofType = taskForce.ships.filter(ship => ship.type === type).sort((a, b) => a.name.localeCompare(b.name))
            if (ofType.length === 0) return null
            const lines = ofType.map(ship => {
              const damage = damageNote(ship)
              const percent = fuelPercent(ship)
              return (
                <div key={ship.id} className="card-ship">
                  <button type="button" className="link" onClick={() => props.onShip(ship.id)}>{shipTitle(ship)}</button>
                  <span>{SHIP_TYPE_LABELS[type].one}</span>
                  <span className={percent <= 25 ? 'ship-fuel low' : 'ship-fuel'}>{percent}%</span>
                  <i className={damage ? 'state hurt' : 'state'} {...tip(damage ?? 'Sound')} />
                </div>
              )
            })
            if (ofType.length <= FOLD_ABOVE) return lines
            const least = Math.min(...ofType.map(fuelPercent))
            const hurt = ofType.filter(ship => damageNote(ship)).length
            return (
              <details key={type}>
                <summary className="card-ship">
                  <b>{ofType.length} {SHIP_TYPE_LABELS[type].many.toLowerCase()}</b>
                  <span />
                  <span className={least <= 25 ? 'ship-fuel low' : 'ship-fuel'}>{least}%</span>
                  <i className={hurt > 0 ? 'state hurt' : 'state'} {...tip(hurt > 0 ? `${hurt} damaged` : 'Sound')} />
                </summary>
                {lines}
              </details>
            )
          })}
        </div>
      </PanelFrame>
      )}
      {sheet && (
        <section className="sheet" aria-label={FUNCTION_LABELS[sheet]}>
          <header>
            <h3>{FUNCTION_LABELS[sheet]} <span className="sheet-of">· {taskForce.name}</span></h3>
            <HelpButton page={FUNCTION_HELP[sheet].page} />
            <button type="button" className="panel-close" aria-label="Close" {...tip('Close')} onClick={() => props.onSheet(undefined)}>
              <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden>
                <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
              </svg>
            </button>
          </header>
          <div className="sheet-body">
            {sheet === 'orders' && orders}
            {sheet === 'airOperations' && props.air}
            {sheet === 'flightDeck' && carriers.map(ship => (
              <section key={ship.id} className="sheet-carrier">
                <h4>{shipTitle(ship)}</h4>
                {ship.deck && <FlightDeck deck={ship.deck} ship={ship} time={time} />}
              </section>
            ))}
            {sheet === 'ships' && (
              taskForce.ships.length > 1 ? (
                <>
                  <ShipList
                    ships={taskForce.ships}
                    onShip={props.onShip}
                    chosen={chosen}
                    onChoose={(shipId, on) => {
                      const next = new Set(chosen)
                      if (on) next.add(shipId)
                      else next.delete(shipId)
                      setChosen(next)
                    }}
                  />
                  <form
                    className="panel-form"
                    onSubmit={event => {
                      event.preventDefault()
                      props.onDetach(picked, name.trim())
                      setChosen(new Set())
                      setTypedName(undefined)
                    }}
                  >
                    <label className="field">
                      <span>Name</span>
                      <input type="text" required value={name} onChange={event => setTypedName(event.target.value)} />
                    </label>
                    <button type="submit" disabled={picked.length === 0 || picked.length === taskForce.ships.length || name.trim() === ''} {...whyTip('Detach', picked.length === 0 && 'Tick the ships to detach first.', picked.length === taskForce.ships.length && 'Leave at least one ship: the rest stay together as this task force.', name.trim() === '' && 'Give the new task force a name.')}>
                      Detach{picked.length > 0 ? ` (${picked.length})` : ''}
                    </button>
                    <p className="hint">Tick ships to detach them as a task force of their own.</p>
                  </form>
                </>
              ) : (
                <ShipList ships={taskForce.ships} onShip={props.onShip} />
              )
            )}
            {sheet === 'supply' && props.logistics}
            {sheet === 'supply' && (
              <dl>
                <dt>Top speed</dt>
                <dd>{taskForce.maxSpeedKnots} knots</dd>
                {lowest !== undefined && (
                  <>
                    <dt>Fuel</dt>
                    <dd>{lowest}%{taskForce.ships.length > 1 && ' in the lowest ship'}</dd>
                  </>
                )}
                {taskForce.rangeNmi !== undefined && (
                  <>
                    <dt>Range</dt>
                    <dd>{formatNmi(taskForce.rangeNmi)} at {taskForce.speedKnots} knots</dd>
                  </>
                )}
              </dl>
            )}
            {sheet === 'conditions' && (
              <dl>
                <dt>Position</dt>
                <dd>{formatPosition(taskForce.position)}</dd>
                <dt>Local time</dt>
                <dd>{formatTime(time, zone)} ({formatZone(zone)})</dd>
                <dt>Course</dt>
                <dd>{under ? formatBearing(taskForce.heading) : 'Stopped'}</dd>
                <dt>Light</dt>
                <dd>{describeLight(taskForce.conditions)}</dd>
                <dt>Weather</dt>
                <dd>{describeWeather(taskForce.conditions.weather)}</dd>
                <dt>Visibility</dt>
                <dd>{taskForce.conditions.weather.visibilityNmi.toLocaleString('en-GB')} nmi</dd>
                <dt>Wind</dt>
                <dd>{taskForce.conditions.weather.windKnots} knots from {formatBearing(taskForce.conditions.weather.windFrom)}, sea state {taskForce.conditions.weather.seaState}</dd>
              </dl>
            )}
          </div>
        </section>
      )}
    </aside>
  )
}
