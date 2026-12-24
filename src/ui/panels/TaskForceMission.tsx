import { useState } from 'react'
import type { Mission } from '../../sim/unit/taskForce.ts'
import type { BaseView, ContactView, TaskForceView } from '../../sim/view.ts'
import { distanceNmi } from '../../sim/world/geometry.ts'
import { formatNmi } from '../format.ts'
import { describeEstimate } from '../intel/describe.ts'
import { whyTip } from '../help/tip.ts'

/** "23 days' repairs": what a force's ships would want at a port, for its button and its place in a list. */
export const repairsInWords = (days = 0): string => `${days.toLocaleString('en-GB')} ${days === 1 ? "day's" : "days'"} repairs`

export type MissionOrder = { kind: 'intercept'; contactId: number } | { kind: 'retire'; base: string } | null

interface TaskForceMissionProps {
  taskForce: TaskForceView
  bases: readonly BaseView[]
  contacts: readonly ContactView[]
  taskForces: readonly TaskForceView[]
  onMission: (mission: MissionOrder) => void
}

/** What a mission has the force doing, in a sentence. One case per line, in name order. */
export function describeMission(mission: Mission, baseName: (id: string) => string, taskForceName: (id: number) => string): string {
  switch (mission.kind) {
    case 'barrier': return `Lying off ${baseName(mission.base)} by night to meet what comes, then back to ${baseName(mission.home)}.`
    case 'bombard': return mission.fired
      ? `Back to ${baseName(mission.home)} from ${baseName(mission.base)}.`
      : `Going in by night to shell the airfield at ${baseName(mission.base)}, then back to ${baseName(mission.home)}.`
    case 'cover': return `Covering the landing at ${baseName(mission.base)}, then back to ${baseName(mission.home)}.`
    case 'escort': return `Joining ${taskForceName(mission.taskForceId)} as its escort.`
    case 'fuel': return `Taking oil to ${taskForceName(mission.taskForceId)}, then back to ${baseName(mission.home)}.`
    case 'hunt': return mission.contactId !== undefined
      ? `Seeking battle with the carriers of contact ${mission.contactId}, then back to ${baseName(mission.home)}.`
      : `Standing off ${baseName(mission.base ?? mission.home)} to strike the enemy's landing there, then back to ${baseName(mission.home)}.`
    case 'intercept': return `Intercepting contact ${mission.contactId}, then back to ${baseName(mission.home)}.`
    case 'invade': return `Landing troops at ${baseName(mission.base)}.`
    case 'leave': return `Leaving the theatre ${mission.by}.`
    case 'picket': return `On picket ${mission.nmi} miles toward ${baseName(mission.toward)}, then back to ${baseName(mission.home)}.`
    case 'raid': return `Raiding ${baseName(mission.base)} with its aircraft, then back to ${baseName(mission.home)}.`
    case 'reinforce': return `Taking troops to ${baseName(mission.base)}.`
    case 'retire': return `Returning to ${baseName(mission.base)}.`
    case 'run': return mission.back
      ? `Back to ${baseName(mission.home)} from ${baseName(mission.base)}.`
      : mission.off
        ? `Bringing men away from ${baseName(mission.base)} by night, then back to ${baseName(mission.home)}.`
        : `Running men and stores to ${baseName(mission.base)} by night, then back to ${baseName(mission.home)}.`
  }
}

/** A task force's mission from the staff, and the orders that hand it one or take it back. */
export function TaskForceMission({ taskForce, bases, contacts: known, taskForces, onMission }: TaskForceMissionProps) {
  // The nearest first, as the ports are.
  const contacts = [...known].sort((a, b) => distanceNmi(taskForce.position, a.position) - distanceNmi(taskForce.position, b.position) || a.id - b.id)
  const ports = bases
    .filter(base => base.side === taskForce.side)
    .map(base => ({ base, nmi: distanceNmi(taskForce.position, base.position) }))
    .sort((a, b) => a.nmi - b.nmi)
  const [port, setPort] = useState(ports[0]?.base.id ?? '')
  const [contactId, setContactId] = useState(contacts[0]?.id)
  const contact = contacts.find(each => each.id === contactId) ?? contacts[0]
  const baseName = (id: string): string => bases.find(base => base.id === id)?.name ?? id
  const taskForceName = (id: number): string => taskForces.find(each => each.id === id)?.name ?? 'a task force'
  return (
    <section aria-label="Mission">
      <h3>Mission</h3>
      {taskForce.mission ? (
        <>
          <p>{describeMission(taskForce.mission, baseName, taskForceName)} {taskForce.staff ? 'The staff is running this task force.' : 'It was ordered to do this before the war, and will unless you take command.'}</p>
          <div className="panel-buttons">
            <button type="button" onClick={() => onMission(null)}>Take command</button>
          </div>
        </>
      ) : (
        <div className="panel-form">
          <label className="field">
            <span>Port</span>
            <select value={port} onChange={event => setPort(event.target.value)}>
              {ports.map(({ base, nmi }) => <option key={base.id} value={base.id}>{base.name} ({formatNmi(nmi)}{taskForce.repairs?.[base.id] === undefined ? '' : `, ${repairsInWords(taskForce.repairs[base.id])}`})</option>)}
            </select>
          </label>
          <div className="panel-buttons">
            <button type="button" disabled={port === ''} {...whyTip('Return to base', port === '' && 'Your side holds no port.')} onClick={() => onMission({ kind: 'retire', base: port })}>Return to base</button>
          </div>
          {contact && (
            <>
              <label className="field">
                <span>Contact</span>
                <select value={contact.id} onChange={event => setContactId(Number(event.target.value))}>
                  {contacts.map(each => <option key={each.id} value={each.id}>Contact {each.id}: {describeEstimate(each.estimate)} ({formatNmi(distanceNmi(taskForce.position, each.position))})</option>)}
                </select>
              </label>
              <div className="panel-buttons">
                <button type="button" onClick={() => onMission({ kind: 'intercept', contactId: contact.id })}>Intercept</button>
              </div>
            </>
          )}
          <p className="hint">{taskForce.ships.length === 1 ? 'The staff takes her there and brings her into port; "Take command" gives her back to you.' : 'The staff takes the task force there and brings it into port; "Take command" gives it back to you.'}</p>
        </div>
      )}
    </section>
  )
}
