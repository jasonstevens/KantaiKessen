import { useState } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { BaseRoadView, SiegeView } from '../../sim/marchView.ts'
import type { Side } from '../../sim/unit/taskForce.ts'
import type { BaseView } from '../../sim/view.ts'
import { formatNmi } from '../format.ts'
import { SIDE_LABELS } from '../labels.ts'
import { tip, whyTip } from '../help/tip.ts'

const men = (count: number): string => `${count.toLocaleString('en-GB')} men`
const days = (count: number): string => (count < 1 ? 'under a day' : `${Math.round(count)} ${Math.round(count) === 1 ? 'day' : 'days'}`)
const dayOf = (time: number): string => formatTime(time).split(',')[0] as string

interface ByLandProps {
  base: BaseView
  side: Side
  onMarch: (to: string, units: string[]) => void
}

/** The roads out of a base, and the order to march men along one. */
export function ByLand({ base, side, onMarch }: ByLandProps) {
  const [open, setOpen] = useState<string>()
  const [ticked, setTicked] = useState<ReadonlySet<string>>(new Set())
  const own = base.side === side
  const none = own ? base.garrison.length === 0 : (base.ashore?.men ?? 0) === 0
  return (
    <>
      <h3>By land</h3>
      {base.roads.length === 0 && <p className="hint">No road from here.</p>}
      {base.roads.length > 0 && (
        <ul className="plain-list by-land">
          {base.roads.map(road => {
            const why = road.cannot ?? (none ? 'There is no one here to march.' : undefined)
            const going = base.garrison.filter(troops => ticked.has(troops.unitId))
            const whole = !own || (going.length > 0 && going.length === base.garrison.length)
            const picking = open === road.to && why === undefined
            return (
              <li key={road.to} className={why ? 'by-land-road cannot' : 'by-land-road'}>
                <span className="by-land-name">{road.name}</span>
                <span className="by-land-sub">{SIDE_LABELS[road.side]} · {formatNmi(road.nmi)} · {days(road.days)}{road.blown ? ' · bridges blown' : ''}{road.crossing ? ` · ${road.crossing === 'causeway' ? 'causeway' : 'by boat at the end'}` : ''}</span>
                <button
                  type="button"
                  aria-expanded={own ? picking : undefined}
                  disabled={why !== undefined}
                  {...(why ? whyTip('March', why) : tip(own ? 'March' : 'March back', { line: own ? 'Choose who goes. They take ten days of supplies with them.' : 'The men ashore go back the way they came.' }))}
                  onClick={() => {
                    if (!own) onMarch(road.to, [])
                    else setOpen(picking ? undefined : road.to)
                    setTicked(new Set())
                  }}
                >
                  {own ? 'March' : 'March back'}
                </button>
                {picking && own && (
                  <form
                    className="panel-form by-land-form"
                    aria-label={`March to ${road.name}`}
                    onSubmit={event => {
                      event.preventDefault()
                      onMarch(road.to, going.map(troops => troops.unitId))
                      setOpen(undefined)
                    }}
                  >
                    {base.garrison.map(troops => (
                      <label key={troops.unitId} className="check">
                        <input
                          type="checkbox"
                          checked={ticked.has(troops.unitId)}
                          onChange={event => {
                            const next = new Set(ticked)
                            if (event.target.checked) next.add(troops.unitId)
                            else next.delete(troops.unitId)
                            setTicked(next)
                          }}
                        />
                        <span>{troops.name}: {men(troops.men)}</span>
                      </label>
                    ))}
                    <p className="hint by-land-left">{leaving(base, road, going.reduce((sum, troops) => sum + troops.men, 0), whole)}</p>
                    <button type="submit" className="primary" disabled={going.length === 0} {...whyTip('March', going.length === 0 && 'Tick who is to go.')}>{whole ? 'Withdraw' : 'March'}</button>
                  </form>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}

/** What a march would leave behind it, in words. */
function leaving(base: BaseView, road: BaseRoadView, going: number, whole: boolean): string {
  if (going === 0) return `${men(base.garrison.reduce((sum, troops) => sum + troops.men, 0))} here. Tick who is to go to ${road.name}.`
  if (whole) return base.ashore && !base.ashore.heldOut ? 'The base will be given up: the enemy ashore has it at once.' : 'The base will be given up: no one is left to hold it.'
  return `${men(base.garrison.reduce((sum, troops) => sum + troops.men, 0) - going)} are left to hold the base.`
}

/** The three things that can end a garrison, a line each, in its place whether or not it has anything to say. */
export function SiegeLines({ siege }: { siege: SiegeView | undefined }) {
  const lines = [
    {
      name: 'Cut off',
      text: siege?.cutOff && `Cut off: no road open, no ship ${siege.cutOff.since === undefined ? 'since the war opened' : `for ${siege.cutOff.days} days`}.`,
      line: 'No road leads to a port any ship of yours has called at in the last week. A garrison that is cut off gives up when it is beaten, when its water has been cut for two days, or after thirty days with no supplies. One ship in or out in the week lifts it. A Japanese garrison never gives up.',
    },
    {
      name: 'Water cut',
      text: siege?.waterCut !== undefined && `Water cut since ${dayOf(siege.waterCut)}.`,
      line: 'The water here comes from outside the ground the garrison holds. An enemy ashore for five days, a quarter as strong as the garrison, has cut it.',
    },
    {
      name: 'No supplies',
      text: siege?.noSupplies !== undefined && `No supplies since ${dayOf(siege.noSupplies)}.`,
      line: 'Men with no supplies fight at half their worth and waste away.',
    },
  ]
  return (
    <ul className="plain-list siege-lines" aria-label="How the garrison stands">
      {lines.map(each => <li key={each.name} className="siege-line">{each.text && <span {...tip(each.name, { line: each.line })}>{each.text}</span>}</li>)}
    </ul>
  )
}
