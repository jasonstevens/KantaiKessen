import { useState } from 'react'
import { SECONDS_PER_DAY, formatTime } from '../../sim/core/clock.ts'
import { TURN_SECONDS } from '../../sim/unit/fleet.ts'
import { FLEET_NAME_LENGTH, type FleetFlag } from '../../sim/unit/fleetCommand.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { AdmiralView, FleetView, TaskForceView } from '../../sim/view.ts'
import { tip, whyTip } from '../help/tip.ts'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import type { AdmiralsPanelProps } from './AdmiralsPanel.tsx'
import { OrdersFields } from './OrdersFields.tsx'
import { PanelFrame } from './PanelFrame.tsx'
import { forceTitle } from './ShipList.tsx'
import { RANK_LABELS, day, flagLine, shortDay, statusLabel } from './admiralLabels.ts'

/** The names offered for a new fleet: those the war's fleets had (`doc/admirals.md`, "Fleets"). One per line, in name order. */
const SUGGESTED_NAMES: Record<Side, readonly string[]> = {
  allies: ['Third Fleet', 'Fifth Fleet', 'Seventh Fleet'],
  japan: ['Second Fleet', 'Third Fleet', 'Eighth Fleet'],
}

const sameName = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase()

/** Why a fleet can't be called by a name, if it can't. */
function nameTaken(fleets: readonly FleetView[], name: string, own?: FleetView): string | undefined {
  if (name.trim() === '') return 'Give it a name first.'
  return fleets.some(fleet => fleet !== own && (sameName(fleet.name, name) || (fleet.next && sameName(fleet.next.name, name)))) ? 'You have a fleet of that name.' : undefined
}

const daysIn = (fleet: FleetView, time: number): number => (fleet.commander ? Math.floor((time - fleet.commander.since) / SECONDS_PER_DAY) : 0)
const count = (number: number, one: string): string => `${number} ${one}${number === 1 ? '' : 's'}`

/** The side's fleets and the way to form another. */
export function FleetList(props: AdmiralsPanelProps) {
  const [name, setName] = useState('')
  const taken = nameTaken(props.fleets, name)
  return (
    <>
      {props.fleets.length === 0 && <p className="hint">You have formed no fleets. A fleet puts task forces under one commander, whose posture, risk and objectives every one of them follows.</p>}
      {props.fleets.length > 0 && (
        <ul className="contact-list">
          {props.fleets.map(fleet => (
            <li key={fleet.id}>
              <button type="button" className="contact-line admiral-line" onClick={() => props.onOpenFleet(fleet.id)}>
                <span className="admiral-name">{fleet.name}</span>
                <span className="contact-age">{count(fleet.taskForceIds.length, 'task force')}</span>
                <span className="contact-what">{fleet.commander ? `${fleet.commander.title}, ${fleet.commander.acting ? 'acting, ' : ''}${count(daysIn(fleet, props.time), 'day')}` : fleet.incoming ? `${fleet.incoming.title} on his way` : 'No commander'}</span>
                <span className={fleet.commander?.due ? 'contact-level admiral-worn' : 'contact-level'}>{fleet.commander?.due ? 'Relief due' : ''}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <form
        className="fleet-command"
        aria-label="Form a fleet"
        onSubmit={event => {
          event.preventDefault()
          if (taken) return
          props.onCommand({ type: 'FormFleet', name: name.trim() })
          setName('')
        }}
      >
        <h3>Form a fleet</h3>
        <label className="field">
          <span>Name</span>
          <input type="text" value={name} maxLength={FLEET_NAME_LENGTH} onChange={event => setName(event.target.value)} />
        </label>
        <div className="panel-buttons" role="group" aria-label="Suggested names">
          {SUGGESTED_NAMES[props.side].map(each => {
            const used = nameTaken(props.fleets, each)
            return <button key={each} type="button" disabled={used !== undefined} {...whyTip(each, used)} onClick={() => setName(each)}>{each}</button>
          })}
        </div>
        <button type="submit" className="primary" disabled={taken !== undefined} {...whyTip('Form the fleet', taken)}>Form the fleet</button>
      </form>
    </>
  )
}

type FleetTab = 'command' | 'forces' | 'orders'

/** One fleet: its commander's orders, its command and the turn after, and the task forces in it. */
export function FleetDetail(props: AdmiralsPanelProps & { fleet: FleetView }) {
  const { fleet } = props
  const [tab, setTab] = useState<FleetTab>(fleet.commander || fleet.incoming ? 'orders' : 'command')
  const { commander } = fleet
  return (
    <PanelFrame<FleetTab>
      help="admirals"
      label="Fleet"
      back={{ label: 'Fleets', onBack: () => props.onOpenFleet(undefined) }}
      title={fleet.name}
      sub={commander ? `${commander.title}${commander.acting ? ', acting commander' : ''}` : 'No commander'}
      mark={<Flag name={SIDE_FLAGS[props.side]} height={18} />}
      tiles={[
        { label: 'In command', value: commander ? count(daysIn(fleet, props.time), 'day') : '–', note: <span className={commander?.due ? 'admiral-worn' : undefined}>{!commander ? 'nobody' : commander.dueAt === undefined ? 'acting' : commander.due ? 'relief due' : `due ${shortDay(commander.dueAt)}`}</span> },
        { label: 'Task forces', value: fleet.taskForceIds.length, note: 'at sea' },
        { label: 'Ships', value: props.taskForces.filter(each => each.fleet?.id === fleet.id).reduce((sum, each) => sum + each.ships.length, 0), note: `${fleet.shipsInPort} more in port` },
      ]}
      tabs={[
        { id: 'orders', label: 'Orders' },
        { id: 'command', label: 'Command' },
        { id: 'forces', label: 'Task forces' },
      ]}
      tab={tab}
      onTab={setTab}
      onClose={props.onClose}
    >
      {tab === 'orders' && (
        <section aria-label="Orders">
          <h3>The commander's orders</h3>
          <p className="hint fleet-orders-line">{commander ? 'Every task force in the fleet follows these in place of its own admiral\'s.' : 'They stand once the fleet has a commander: until then each task force goes by its own admiral\'s.'}</p>
          <OrdersFields orders={fleet.orders} onChange={orders => props.onCommand({ type: 'SetFleetOrders', fleetId: fleet.id, orders })} />
          <p className="hint">Each task force's admiral keeps his own character and standing orders: whether he fights by night, when he breaks off and the damage he accepts.</p>
        </section>
      )}
      {tab === 'command' && <FleetCommandTab key={fleet.name} {...props} />}
      {tab === 'forces' && <FleetForces {...props} />}
    </PanelFrame>
  )
}

/** The admirals who could ever be given a fleet, the senior first. */
function officers(admirals: readonly AdmiralView[]): AdmiralView[] {
  const grade = { admiral: 0, rearAdmiral: 2, viceAdmiral: 1 }
  return admirals.filter(each => each.status !== 'killed' && !(each.leave && each.leave.until === undefined)).sort((a, b) => grade[a.rank] - grade[b.rank] || a.rankSince - b.rankSince)
}

const optionFor = (admiral: AdmiralView): string => `${RANK_LABELS[admiral.rank]} ${admiral.name} (${statusLabel(admiral).toLowerCase()})`

function FleetCommandTab(props: AdmiralsPanelProps & { fleet: FleetView }) {
  const { fleet } = props
  const { commander, incoming, next } = fleet
  const [admiralId, setAdmiralId] = useState('')
  const [place, setPlace] = useState('')
  const [nextId, setNextId] = useState('')
  const [nextName, setNextName] = useState('')
  const [name, setName] = useState(fleet.name)
  const choices = officers(props.admirals)
  const forces = props.taskForces.filter(each => each.fleet?.id === fleet.id)
  const chosen = choices.find(each => each.id === admiralId)
  const office = props.admirals.find(each => each.id === commander?.id)
  const relief = props.admirals.find(each => each.id === next?.id)
  const inOffice = chosen !== undefined && chosen.id === commander?.id && !commander.acting
  const flag: FleetFlag | undefined = place === '' ? undefined : place.startsWith('force ') ? { taskForceId: Number(place.slice(6)) } : { baseId: place.slice(5) }
  const engaged = (admiral: AdmiralView | undefined): boolean => admiral?.taskForceId !== undefined && props.taskForces.some(each => each.id === admiral.taskForceId && each.engaged)
  const coming = incoming && `${incoming.title} is on his way to take it over.`
  const send = (id: string, where?: FleetFlag): void => props.onCommand({ type: 'AppointFleetCommander', fleetId: fleet.id, admiralId: id, ...(where && { flag: where }) })
  const giveWhy = [!chosen && 'Choose an admiral first.', inOffice && 'He already commands it.', coming, chosen?.cannotCommandFleet, engaged(chosen) && 'His own force is in action.']
  const shiftWhy = [!commander && 'The fleet has no commander.', commander?.acting && 'He is acting commander: give him the fleet first.', !flag && 'Choose where his flag is to fly first.', coming, office?.travel !== undefined && 'He is on his way to his new post.', engaged(office) && 'His force is in action.']
  const handWhy = [!next && 'Nobody is next in turn.', coming, relief?.cannotCommandFleet, engaged(relief) && 'His own force is in action.']
  const nextTaken = nameTaken(props.fleets, nextName, fleet)
  const nextWhy = [nextId === '' && 'Choose an admiral first.', nextId === commander?.id && 'He commands it now.', nextTaken && nextName.trim() === '' ? 'Say what the fleet is called in his turn.' : nextTaken]
  const renamed = sameName(name, fleet.name) && name.trim() === fleet.name
  const renameWhy = [renamed && 'That is its name now.', nameTaken(props.fleets, name, fleet)]
  const no = (whys: readonly (string | false | undefined)[]): boolean => whys.some(each => typeof each === 'string')

  return (
    <>
      <section className="fleet-command" aria-label="Commander">
        <h3>Commander</h3>
        <p className="fleet-commander-line">
          {commander
            ? <><button type="button" className="link" onClick={() => props.onOpen(commander.id)}>{commander.title}</button>{commander.acting ? ', acting since ' : ', since '}{day(commander.since)}. <span className="hint">{office ? `${flagLine(office)}.` : ''}</span></>
            : <span className="hint">No commander: each task force goes by its own admiral's directive.</span>}
          {incoming && <> <button type="button" className="link" onClick={() => props.onOpen(incoming.id)}>{incoming.title}</button> is to take it over{incoming.arrives !== undefined ? `; he arrives ${formatTime(incoming.arrives)} GMT` : ' once the action is over'}.</>}
        </p>
        <label className="field">
          <span>Admiral</span>
          <select value={admiralId} disabled={choices.length === 0} {...whyTip('Admiral', choices.length === 0 && 'You have no flag officers.')} onChange={event => setAdmiralId(event.target.value)}>
            <option value="">Choose an admiral</option>
            {choices.map(each => <option key={each.id} value={each.id}>{optionFor(each)}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Flag</span>
          <select value={place} onChange={event => setPlace(event.target.value)}>
            <option value="">In its heaviest ship at sea</option>
            {forces.map(each => <option key={each.id} value={`force ${each.id}`}>With {forceTitle(each)}</option>)}
            {props.bases.map(each => <option key={each.id} value={`base ${each.id}`}>Ashore at {each.name}</option>)}
          </select>
        </label>
        <div className="panel-buttons">
          <button type="button" className="primary" disabled={no(giveWhy)} {...whyTip('Give him the fleet', ...giveWhy)} onClick={() => chosen && send(chosen.id, flag)}>Give him the fleet</button>
          <button type="button" disabled={no(shiftWhy)} {...whyTip('Shift the flag', ...shiftWhy)} onClick={() => commander && flag && send(commander.id, flag)}>Shift the flag there</button>
        </div>
        <p className="hint">The one in command keeps the fleet until the new man arrives, then goes ashore. One whose flag already flies in the fleet, or who holds a command ashore, commands from where he is. A fleet's flag leaves the force it flies in to that force's own admiral, if it has one.</p>
      </section>
      <section className="fleet-command" aria-label="Next in turn">
        <h3>Next in turn</h3>
        <p className="fleet-commander-line">
          {next
            ? <><button type="button" className="link" onClick={() => props.onOpen(next.id)}>{next.title}</button>, when it will be {next.name}.</>
            : <span className="hint">Nobody. The same ships can be held by two admirals in turn, under a name for each, one planning ashore while the other is at sea.</span>}
        </p>
        <label className="field">
          <span>Admiral</span>
          <select value={nextId} disabled={choices.length === 0} {...whyTip('Admiral', choices.length === 0 && 'You have no flag officers.')} onChange={event => setNextId(event.target.value)}>
            <option value="">Choose an admiral</option>
            {choices.map(each => <option key={each.id} value={each.id}>{optionFor(each)}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Fleet's name then</span>
          <input type="text" list={`fleet-names-${fleet.id}`} value={nextName} maxLength={FLEET_NAME_LENGTH} onChange={event => setNextName(event.target.value)} />
          <datalist id={`fleet-names-${fleet.id}`}>{SUGGESTED_NAMES[props.side].filter(each => !sameName(each, fleet.name)).map(each => <option key={each} value={each} />)}</datalist>
        </label>
        <div className="panel-buttons">
          <button type="button" disabled={no(nextWhy)} {...whyTip('Make him next', ...nextWhy)} onClick={() => props.onCommand({ type: 'SetNextInTurn', fleetId: fleet.id, next: { admiralId: nextId, name: nextName.trim() } })}>Make him next</button>
          <button type="button" disabled={!next} {...whyTip('Nobody next', !next && 'Nobody is next in turn.')} onClick={() => props.onCommand({ type: 'SetNextInTurn', fleetId: fleet.id, next: null })}>Nobody next</button>
          <button type="button" className="primary" disabled={no(handWhy)} {...whyTip('Hand over to him', ...handWhy)} onClick={() => next && send(next.id)}>Hand over to him</button>
        </div>
        <p className="hint">A commander's turn is up after {Math.round(TURN_SECONDS / SECONDS_PER_DAY)} days, the mean of Halsey's and Spruance's turns of 1944 and 1945. You are told; when he is relieved is for you to say.</p>
      </section>
      <section className="fleet-command" aria-label="Name">
        <h3>Name</h3>
        <label className="field">
          <span>Name</span>
          <input type="text" value={name} maxLength={FLEET_NAME_LENGTH} onChange={event => setName(event.target.value)} />
        </label>
        <div className="panel-buttons">
          <button type="button" disabled={no(renameWhy)} {...whyTip('Rename it', ...renameWhy)} onClick={() => props.onCommand({ type: 'RenameFleet', fleetId: fleet.id, name: name.trim() })}>Rename it</button>
          <button
            type="button"
            {...tip('Disband the fleet', { line: 'Its task forces go by their own admirals\' directives again.' })}
            onClick={() => {
              props.onCommand({ type: 'DisbandFleet', fleetId: fleet.id })
              props.onOpenFleet(undefined)
            }}
          >Disband the fleet</button>
        </div>
      </section>
    </>
  )
}

/** The side's task forces, by name, each ticked where it is in the fleet: a row is the same size either way. */
function FleetForces(props: AdmiralsPanelProps & { fleet: FleetView }) {
  const { fleet } = props
  const forces = props.taskForces.filter((each: TaskForceView) => !each.convoy && !each.ships.every(ship => ship.type === 'submarine')).sort((a, b) => forceTitle(a).localeCompare(forceTitle(b), 'en', { numeric: true }))
  return (
    <section aria-label="Task forces">
      <h3>Task forces at sea</h3>
      {forces.length === 0 && <p className="hint">You have no task force at sea to put in it.</p>}
      <ul className="contact-list">
        {forces.map(taskForce => {
          const elsewhere = taskForce.fleet && taskForce.fleet.id !== fleet.id ? taskForce.fleet.name : undefined
          return (
            <li key={taskForce.id} className="fleet-force">
              <label>
                <input type="checkbox" checked={taskForce.fleet?.id === fleet.id} onChange={event => props.onCommand({ type: 'SetTaskForceFleet', taskForceId: taskForce.id, fleetId: event.target.checked ? fleet.id : null })} />
                <span className="fleet-force-name">{forceTitle(taskForce)}</span>
              </label>
              <button type="button" className="link" onClick={() => props.onTaskForce(taskForce.id)}>Go to</button>
              <span className="fleet-force-note">{count(taskForce.ships.length, 'ship')}, {taskForce.commander?.title ?? 'no flag officer'}{elsewhere ? `, in ${elsewhere}` : ''}</span>
            </li>
          )
        })}
      </ul>
      <p className="hint">Ships that go into port stay the fleet's: a force formed mostly of them is in it again when it sails. Ships detached from one of its forces stay in it too.</p>
    </section>
  )
}
