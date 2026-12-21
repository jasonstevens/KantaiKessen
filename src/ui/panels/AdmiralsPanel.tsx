import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { Command } from '../../sim/command.ts'
import type { AdmiralRank } from '../../sim/data/schema.ts'
import { BREAK_OFFS, type BreakOff, DAMAGE_ACCEPTED, type DamageAccepted, type Directive, NIGHT_ACTIONS, type NightAction, OBJECTIVES, type Objective, POSTURES, type Posture, RISKS, type Risk } from '../../sim/unit/admiral.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { AdmiralStatus, AdmiralView, TaskForceView } from '../../sim/view.ts'
import { formatPosition } from '../format.ts'
import { whyTip } from '../help/tip.ts'
import { Flag, SIDE_FLAGS } from '../symbols/Flag.tsx'
import { PanelFrame } from './PanelFrame.tsx'

/** One per line, in name order. */
const RANK_LABELS: Record<AdmiralRank, string> = {
  admiral: 'Admiral',
  rearAdmiral: 'Rear Admiral',
  viceAdmiral: 'Vice Admiral',
}

/** One per line, in name order. */
const STATUS_LABELS: Record<AdmiralStatus, string> = {
  ashore: 'Ashore',
  command: 'In command',
  killed: 'Killed',
  leave: 'On leave',
  port: 'Flag in port',
  relieved: 'Relieved',
  second: 'Second in command',
  travelling: 'On his way',
}

/** One per line, in name order. */
const POSTURE_LABELS: Record<Posture, string> = {
  avoid: 'Avoid battle: fight only at long odds',
  hold: 'As the staff would',
  seek: 'Seek battle',
}

/** One per line, in name order. */
const RISK_LABELS: Record<Risk, string> = {
  high: 'High: run fuel and aircraft low',
  low: 'Low: keep plenty in hand',
  medium: 'As the staff would',
}

/** One per line, in name order. */
const OBJECTIVE_LABELS: Record<Objective, string> = {
  carriers: 'Carriers',
  transports: 'Transports and supply ships',
  warships: 'Warships',
}

/** One per line, in name order. */
const NIGHT_LABELS: Record<NightAction, string> = {
  accept: 'As his character inclines him',
  avoid: 'Avoid it unless much the stronger',
  seek: 'Seek it',
}

/** One per line, in name order. */
const BREAK_OFF_LABELS: Record<BreakOff, string> = {
  beaten: 'Only when beaten',
  evenOdds: 'Unless at even odds or better',
  outgunned: 'When outgunned two to one',
}

/** One per line, in name order. */
const DAMAGE_LABELS: Record<DamageAccepted, string> = {
  heavy: 'Heavy: fight on while the odds allow',
  light: 'Light: a fifth of his force',
  moderate: 'Moderate: two fifths of his force',
}

const TRAIT_WORDS = ['', 'very low', 'low', 'middling', 'high', 'very high']

const day = (time: number): string => formatTime(time).split(',')[0] ?? ''

/** Where he is, in a line. */
function whereLine(admiral: AdmiralView): string {
  switch (admiral.status) {
    case 'ashore': {
      const at = admiral.ashore ? ` at ${admiral.ashore.baseName}` : ''
      if (admiral.availableFrom !== undefined) return `Ashore${at}; can be given a command again from ${day(admiral.availableFrom)}`
      return admiral.ashore?.flag ? `Flag ashore${at}, out of command at sea` : `Ashore${at}, free for a command`
    }
    case 'command': return `Commands ${admiral.taskForceName}, flag in ${admiral.flagshipName}`
    case 'killed': return `${admiral.killed?.how ?? 'Killed'}, ${day(admiral.killed?.time ?? 0)}`
    case 'leave': return admiral.leave?.until !== undefined ? `On leave until ${day(admiral.leave.until)}: ${admiral.leave.why}` : `Away from the fleet: ${admiral.leave?.why ?? ''}`
    case 'port': return `Flag in ${admiral.flagshipName}, in port`
    case 'relieved': return `Relieved ${day(admiral.relieved ?? 0)}; can be given a command again from ${day(admiral.availableFrom ?? 0)}`
    case 'second': return `Second in ${admiral.taskForceName}, flag in ${admiral.flagshipName}`
    case 'travelling': {
      const travel = admiral.travel
      if (!travel) return 'On his way to a new post'
      const to = travel.ashore ? `${travel.to}, to fly his flag ashore` : `${travel.to}${travel.taskForceName ? ` in ${travel.taskForceName}` : ''}`
      return `On his way to ${to}; arrives ${formatTime(travel.arrives)} GMT`
    }
  }
}

function strainWords(strain: number): string {
  return strain >= 0.7 ? 'Worn out' : strain >= 0.4 ? 'Tired' : strain >= 0.15 ? 'Feeling it' : 'Fresh'
}

interface AdmiralsPanelProps {
  side: Side
  admirals: readonly AdmiralView[]
  /** The side's own task forces, which an admiral can be given. */
  taskForces: readonly TaskForceView[]
  /** The side's harbours and fleet bases with no enemy ashore, where an admiral can fly his flag ashore. */
  bases: readonly { id: string; name: string }[]
  /** The admiral open, if one is. */
  openId: string | undefined
  onOpen: (id: string | undefined) => void
  onTaskForce: (id: number) => void
  onCommand: (command: Command) => void
  onClose: () => void
}

/**
 * The side's flag officers (`doc/admirals.md`): who commands what, and each admiral's directive, record and
 * character, with the orders to give him a command, relieve, rest or promote him.
 */
export function AdmiralsPanel(props: AdmiralsPanelProps) {
  const open = props.admirals.find(admiral => admiral.id === props.openId)
  if (open) return <AdmiralDetail key={open.id} {...props} admiral={open} />
  const commanding = props.admirals.filter(admiral => admiral.status === 'command').length
  return (
    <PanelFrame
      help="admirals"
      label="Admirals"
      title="Admirals"
      mark={<Flag name={SIDE_FLAGS[props.side]} height={18} />}
      tiles={[
        { label: 'Flag officers', value: props.admirals.filter(admiral => admiral.status !== 'killed').length },
        { label: 'In command', value: commanding },
        { label: 'Forces with none', value: props.taskForces.filter(taskForce => taskForce.commander === undefined && !taskForce.ships.every(ship => ship.type === 'submarine')).length },
      ]}
      onClose={props.onClose}
    >
      {props.admirals.length === 0 && <p className="hint">No flag officers yet.</p>}
      <ul className="contact-list">
        {props.admirals.map(admiral => (
          <li key={admiral.id}>
            <button type="button" className="contact-line admiral-line" onClick={() => props.onOpen(admiral.id)}>
              <span className="admiral-name">{RANK_LABELS[admiral.rank]} {admiral.name}</span>
              <span className="contact-age">{STATUS_LABELS[admiral.status]}</span>
              <span className="contact-what">{whereLine(admiral)}</span>
              <span className={admiral.strain >= 0.7 ? 'contact-level admiral-worn' : 'contact-level'}>{strainWords(admiral.strain)}</span>
            </button>
          </li>
        ))}
      </ul>
    </PanelFrame>
  )
}

type DetailTab = 'character' | 'directive' | 'record'

function AdmiralDetail(props: AdmiralsPanelProps & { admiral: AdmiralView }) {
  const { admiral } = props
  const [tab, setTab] = useState<DetailTab>('directive')
  const [forceId, setForceId] = useState<number>()
  const [baseId, setBaseId] = useState<string>()
  const base = props.bases.find(each => each.id === baseId)
  const travelling = admiral.travel !== undefined
  const flagThere = base !== undefined && admiral.ashore?.flag === true && admiral.ashore.baseId === base.id
  const killed = admiral.status === 'killed'
  const atSea = admiral.taskForceId !== undefined
  const engaged = atSea && props.taskForces.some(taskForce => taskForce.id === admiral.taskForceId && taskForce.engaged)
  const choices = props.taskForces.filter(taskForce => !taskForce.ships.every(ship => ship.type === 'submarine'))
  const chosen = choices.find(taskForce => taskForce.id === forceId)
  const commandsChosen = chosen?.commander?.id === admiral.id
  const send = (directive: Partial<Directive>): void => props.onCommand({ type: 'SetDirective', admiralId: admiral.id, directive })
  const objectives = admiral.directive.objectives
  const setObjective = (index: number, value: string): void => {
    const next = objectives.slice(0, index)
    if (value !== '') next.push(value as Objective)
    send({ objectives: next })
  }
  const killedWhy = killed && 'He was killed in action.'

  return (
    <PanelFrame<DetailTab>
      help="admirals"
      label="Admiral"
      back={{ label: 'Admirals', onBack: () => props.onOpen(undefined) }}
      title={`${RANK_LABELS[admiral.rank]} ${admiral.name}`}
      sub={whereLine(admiral)}
      mark={<Flag name={SIDE_FLAGS[props.side]} height={18} />}
      tiles={[
        { label: 'Grade since', value: day(admiral.rankSince) },
        { label: 'Strain', value: `${Math.round(admiral.strain * 100)}%`, note: strainWords(admiral.strain).toLowerCase() },
        { label: 'Days at sea', value: admiral.record.daysAtSea },
        { label: 'Actions', value: admiral.record.actions.length },
      ]}
      tabs={[
        { id: 'directive', label: 'Directive' },
        { id: 'record', label: 'Record' },
        { id: 'character', label: 'Character' },
      ]}
      tab={tab}
      onTab={setTab}
      onClose={props.onClose}
    >
      {tab === 'directive' && (
        <>
          <section aria-label="Command">
            <h3>Command</h3>
            <label className="field">
              <span>Task force</span>
              <select value={forceId ?? ''} disabled={killed || choices.length === 0} {...whyTip('Task force', killedWhy, choices.length === 0 && 'You have no task force at sea for him.')} onChange={event => setForceId(event.target.value === '' ? undefined : Number(event.target.value))}>
                <option value="">Choose a task force</option>
                {choices.map(taskForce => <option key={taskForce.id} value={taskForce.id}>{taskForce.name}{taskForce.commander ? ` (${taskForce.commander.title})` : ''}</option>)}
              </select>
            </label>
            <div className="panel-buttons">
              <button type="button" className="primary" disabled={!chosen || commandsChosen || admiral.cannotCommand !== undefined || chosen.engaged || engaged} {...whyTip('Give him the command', admiral.cannotCommand, !chosen && 'Choose a task force first.', commandsChosen && 'He already commands it.', chosen?.engaged && 'It is in action.', engaged && 'His own force is in action.')} onClick={() => chosen && props.onCommand({ type: 'AssignAdmiral', admiralId: admiral.id, taskForceId: chosen.id })}>Give him the command</button>
              <button type="button" disabled={admiral.taskForceId === undefined} {...whyTip('Go to his force', admiral.taskForceId === undefined && 'His flag is not at sea.')} onClick={() => admiral.taskForceId !== undefined && props.onTaskForce(admiral.taskForceId)}>Go to his force</button>
            </div>
            <label className="field">
              <span>Flag ashore at</span>
              <select value={baseId ?? ''} disabled={killed || props.bases.length === 0} {...whyTip('Flag ashore at', killedWhy, props.bases.length === 0 && 'Your side holds no harbour.')} onChange={event => setBaseId(event.target.value === '' ? undefined : event.target.value)}>
                <option value="">Choose a base</option>
                {props.bases.map(each => <option key={each.id} value={each.id}>{each.name}</option>)}
              </select>
            </label>
            <div className="panel-buttons">
              <button type="button" disabled={!base || killed || admiral.leave !== undefined || travelling || flagThere || engaged} {...whyTip('Fly his flag ashore', killedWhy, admiral.leave !== undefined && 'He is on leave.', travelling && 'He is on his way to his new post.', !base && 'Choose a base first.', flagThere && 'His flag flies there already.', engaged && 'His force is in action.')} onClick={() => base && props.onCommand({ type: 'FlyFlagAshore', admiralId: admiral.id, baseId: base.id })}>Fly his flag ashore there</button>
            </div>
            <div className="panel-buttons">
              <button type="button" disabled={killed || admiral.status === 'relieved' || admiral.relieved !== undefined || engaged} {...whyTip('Relieve him', killedWhy, admiral.relieved !== undefined && 'He has been relieved already.', engaged && 'His force is in action.')} onClick={() => props.onCommand({ type: 'RelieveAdmiral', admiralId: admiral.id })}>Relieve him</button>
              <button type="button" disabled={killed || admiral.leave !== undefined || engaged} {...whyTip('Rest him', killedWhy, admiral.leave !== undefined && 'He is on leave already.', engaged && 'His force is in action.')} onClick={() => props.onCommand({ type: 'RestAdmiral', admiralId: admiral.id })}>Rest him 30 days</button>
              <button type="button" disabled={killed || admiral.rank === 'admiral' || admiral.relieved !== undefined} {...whyTip('Promote him', killedWhy, admiral.rank === 'admiral' && 'He holds the highest grade there is.', admiral.relieved !== undefined && 'He has been relieved of his command.')} onClick={() => props.onCommand({ type: 'PromoteAdmiral', admiralId: admiral.id })}>Promote him</button>
            </div>
            <p className="hint">An admiral given a command or sent ashore goes there by boat or by air, and takes up his post when he arrives: until then the force has no flag officer. To command his force yourself, select it and give it orders: in action it is yours unless you tick Fight on its own, when he fights it as below. Left to the staff, he carries out its mission his way.</p>
          </section>
          <section aria-label="Directive">
            <h3>Directive</h3>
            <label className="field">
              <span>Posture</span>
              <select value={admiral.directive.posture} disabled={killed} {...whyTip('Posture', killedWhy)} onChange={event => send({ posture: event.target.value as Posture })}>
                {POSTURES.map(each => <option key={each} value={each}>{POSTURE_LABELS[each]}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Risk</span>
              <select value={admiral.directive.risk} disabled={killed} {...whyTip('Risk', killedWhy)} onChange={event => send({ risk: event.target.value as Risk })}>
                {RISKS.map(each => <option key={each} value={each}>{RISK_LABELS[each]}</option>)}
              </select>
            </label>
            {[0, 1, 2].map(index => (
              <label key={index} className="field">
                <span>{['First objective', 'Then', 'Then'][index]}</span>
                <select value={objectives[index] ?? ''} disabled={killed || index > objectives.length} {...whyTip('Objective', killedWhy, index > objectives.length && 'Choose the one before first.')} onChange={event => setObjective(index, event.target.value)}>
                  <option value="">{index === 0 ? 'As the staff would' : 'Nothing more'}</option>
                  {OBJECTIVES.filter(each => each === objectives[index] || !objectives.slice(0, index).includes(each)).map(each => <option key={each} value={each}>{OBJECTIVE_LABELS[each]}</option>)}
                </select>
              </label>
            ))}
            <h3>Standing orders</h3>
            <label className="field">
              <span>Night action</span>
              <select value={admiral.directive.nightAction} disabled={killed} {...whyTip('Night action', killedWhy)} onChange={event => send({ nightAction: event.target.value as NightAction })}>
                {NIGHT_ACTIONS.map(each => <option key={each} value={each}>{NIGHT_LABELS[each]}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Break off</span>
              <select value={admiral.directive.breakOff} disabled={killed} {...whyTip('Break off', killedWhy)} onChange={event => send({ breakOff: event.target.value as BreakOff })}>
                {BREAK_OFFS.map(each => <option key={each} value={each}>{BREAK_OFF_LABELS[each]}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Damage he accepts</span>
              <select value={admiral.directive.damageAccepted} disabled={killed} {...whyTip('Damage he accepts', killedWhy)} onChange={event => send({ damageAccepted: event.target.value as DamageAccepted })}>
                {DAMAGE_ACCEPTED.map(each => <option key={each} value={each}>{DAMAGE_LABELS[each]}</option>)}
              </select>
            </label>
            <h3>How he will fight</h3>
            <dl className="war-score">
              <dt>Breaks off below</dt><dd>{Math.round(admiral.doctrine.retireRatio * 100)}% of the enemy's strength</dd>
              <dt>By night</dt><dd>{admiral.doctrine.night === 'seek' ? 'Seeks action' : admiral.doctrine.night === 'avoid' ? 'Avoids action' : 'As by day'}</dd>
              <dt>Seeks carrier battle at</dt><dd>{Math.round(admiral.doctrine.seekOdds * 100)}% of the enemy's carriers</dd>
              <dt>Turns for home with</dt><dd>{admiral.doctrine.homeMargin.toFixed(2)} times the fuel to get there</dd>
              <dt>Brings carriers home under</dt><dd>{admiral.doctrine.fewestStrikers} strike aircraft</dd>
              <dt>Retires after losing</dt><dd>{admiral.doctrine.damageLimit === undefined ? 'Only on the odds' : `${Math.round(admiral.doctrine.damageLimit * 100)}% of his strength`}</dd>
            </dl>
          </section>
        </>
      )}
      {tab === 'record' && (
        <section aria-label="Record">
          {admiral.record.actions.length === 0 && <p className="hint">No actions yet.</p>}
          <ul className="lost-list">
            {admiral.record.actions.map(action => (
              <li key={action.engagementId}>
                <span className="ship-name">{day(action.from)}, {action.taskForceName}{action.until === undefined ? ' (in action)' : ''}</span>
                <span className="ship-class">{formatPosition(action.position)}. Lost: {action.lost.length > 0 ? action.lost.join(', ') : 'none'}. Sunk: {action.sunk.length > 0 ? action.sunk.join(', ') : 'none'}.</span>
              </li>
            ))}
          </ul>
          <h3>Ships lost under him</h3>
          <p className={admiral.record.shipsLost.length > 0 ? undefined : 'hint'}>{admiral.record.shipsLost.length > 0 ? admiral.record.shipsLost.join(', ') : 'None.'}</p>
        </section>
      )}
      {tab === 'character' && (
        <section aria-label="Character">
          <dl className="war-score">
            <dt>Aggression</dt><dd>{admiral.traits.aggression}: {TRAIT_WORDS[admiral.traits.aggression]}</dd>
            <dt>Prudence</dt><dd>{admiral.traits.prudence}: {TRAIT_WORDS[admiral.traits.prudence]}</dd>
            <dt>Nerve</dt><dd>{admiral.traits.nerve}: {TRAIT_WORDS[admiral.traits.nerve]}</dd>
            <dt>Aviator</dt><dd>{admiral.aviator ? 'Yes' : 'No'}</dd>
          </dl>
          <p className="hint">His traits are the game's reading of what was written of him, not a record.</p>
          {admiral.notes !== undefined && <p>{admiral.notes}</p>}
          <h3>In history</h3>
          <ul className="lost-list">
            {admiral.history.map(command => (
              <li key={`${command.from} ${command.command}`}>
                <span className="ship-name">{command.from}{command.until !== undefined ? ` to ${command.until}` : ' on'}</span>
                <span className="ship-class">{command.command}</span>
              </li>
            ))}
          </ul>
          <h3>Sources</h3>
          <ul className="admiral-sources">
            {admiral.sources.map(source => <li key={source}>{source}</li>)}
          </ul>
        </section>
      )}
    </PanelFrame>
  )
}
