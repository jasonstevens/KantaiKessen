import type { ReactNode } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { DiaryView, ReportView } from '../../sim/diaryView.ts'
import { formatDuration } from '../format.ts'
import { SHIP_TYPE_LABELS } from '../labels.ts'
import { tip } from '../help/tip.ts'
import { useCloseKey } from '../help/useCloseKey.ts'
import { type AttackedRow, attackedRows, enemyInWords, hitsInWords, nameOf, ownInWords, reportTitle, timeOn, worstFirst } from '../intel/report.ts'

interface ActionReportProps {
  entry: DiaryView
  onClose: () => void
  onGoTo: () => void
  /** Opens "War diary", which keeps it. */
  onDiary: () => void
  /** Opens one of the side's ships that is still to be seen. */
  onShip: (shipId: string) => void
  canOpen: (shipId: string) => boolean
}

function Table({ heads, children }: { heads: readonly string[]; children: ReactNode }) {
  return (
    <table>
      <thead><tr>{heads.map(head => <th key={head} scope="col">{head}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  )
}

function Attacked({ report }: { report: ReportView }) {
  const rows = attackedRows(report.attacked, report.ended, report.enemy)
  if (rows.length === 0) return <p>Your ships claim no hits on any enemy ship.</p>
  return (
    <Table heads={['Ship attacked', 'Hits claimed', 'When last seen', 'Claim']}>
      {rows.map((row, index) => <tr key={index}><td>{row.ship}</td><td>{row.hits}</td><td>{row.seen}</td><td className="report-claim">{row.claim}</td></tr>)}
    </Table>
  )
}

type StrikeView = ReportView['strikes'][number]

/** The ships a strike went for; of one from which nobody came back, only that. */
function rowsOf(strike: StrikeView, day: number): AttackedRow[] {
  const rows = attackedRows(strike.attacked, day)
  if (rows.length > 0 || !strike.special) return rows
  return [{ ship: 'Not known', hits: strike.special.silent ? 'None returned to report' : 'None', seen: '', claim: '' }]
}

/** Those lost, and apart from them those flown into ships. */
function lostOf({ lost, special }: StrikeView): string {
  return special ? `${special.wentIn} as kamikazes${lost > 0 ? `, ${lost === 1 ? '1 other' : `${lost} others`}` : ''}` : `${lost}`
}

/** The day's strikes, each with the ships it went for. */
function Strikes({ report }: { report: ReportView }) {
  return (
    <Table heads={['Strike', 'Aircraft', 'Lost', 'Ship attacked', 'Hits claimed', 'How she looked', 'Claim']}>
      {report.strikes.flatMap((strike, at) => rowsOf(strike, report.ended).map((row, index, rows) => (
        <tr key={`${at} ${index}`} className={index === 0 ? 'report-first' : undefined}>
          {index === 0 && <><td rowSpan={rows.length}>{timeOn(strike.time, report.ended)}, {nameOf(strike.from)}</td><td rowSpan={rows.length}>{strike.aircraft}</td><td rowSpan={rows.length}>{lostOf(strike)}</td></>}
          <td>{row.ship}</td><td>{row.hits}</td><td>{row.seen.split(', ').at(-1)}</td><td className="report-claim">{row.claim}</td>
        </tr>
      )))}
    </Table>
  )
}

function Raids({ report }: { report: ReportView }) {
  return (
    <Table heads={['Raid', 'Aircraft', 'Shot down', 'Your fighters', 'Hits']}>
      {report.raids.map((raid, index) => (
        <tr key={index} className="report-first">
          <td>{timeOn(raid.time, report.ended)}</td><td>{raid.aircraft}{raid.special ? `, ${raid.special} of them ${raid.special === 1 ? 'a kamikaze' : 'kamikazes'}` : ''}</td><td>{raid.shotDown}</td>
          <td>{raid.met === 0 ? 'None met it' : `${raid.met} met it, ${raid.fightersLost === 0 ? 'none' : raid.fightersLost} lost`}</td>
          <td>{raid.hits.length === 0 ? 'None' : raid.hits.map(hit => `${hit.name}: ${hitsInWords({ ...hit, shells: 0 }, false)}`).join('; ')}</td>
        </tr>
      ))}
    </Table>
  )
}

/** What the side can say of an action, a day's strikes on one enemy force or a day's raids on one of its own: a sheet, as a task force's functions are (`doc/interface.md`, "Being told what happened"). */
export function ActionReport({ entry, onClose, onGoTo, onDiary, onShip, canOpen }: ActionReportProps) {
  useCloseKey(onClose)
  const { report } = entry
  if (!report) return null
  const [day, from] = formatTime(report.began).replace(' GMT', '').split(', ')
  const lasted = report.ended - report.began
  const enemy = enemyInWords(report)
  return (
    <section className="sheet report-sheet" aria-label="Action report">
      <header>
        <h3>{reportTitle(entry)} <span className="sheet-of">· {day}, {from}{lasted < 60 ? '' : ` to ${timeOn(report.ended, report.began)}`} GMT{entry.kind !== 'action' || lasted < 60 ? '' : `, ${lasted < 3 * 3600 ? `${Math.round(lasted / 60)} minutes` : formatDuration(lasted)}`}</span></h3>
        <button type="button" className="panel-close" aria-label="Close report" {...tip('Close')} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden>
            <path d="M6 6L18 18M18 6L6 18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
      </header>
      <div className="sheet-body">
        <div className="action-report">
          {entry.kind !== 'airAttack' && (
            <div>
              <h4>The enemy, as your {entry.kind === 'action' ? 'ships' : 'airmen'} made him out</h4>
              {enemy.map(line => <p key={line}>{line}</p>)}
              {entry.kind === 'action' ? <Attacked report={report} /> : <Strikes report={report} />}
            </div>
          )}
          {entry.kind !== 'strike' && (
            <div>
              <h4>Your own ships</h4>
              {report.forces.length > 0 && <p>{report.forces.map(force => force.replace(', disabled', ' (disabled)')).join(', ')}</p>}
              {report.own.length === 0 ? <p>None was hit.</p> : (
                <ul>
                  {worstFirst(report.own).map(ship => (
                    <li key={ship.id}>
                      {canOpen(ship.id) ? <button type="button" className="link" onClick={() => onShip(ship.id)}>{nameOf(ship)}</button> : nameOf(ship)}, {SHIP_TYPE_LABELS[ship.type].one.toLowerCase()}: {ownInWords(ship, report.ended)}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {entry.kind === 'airAttack' && <div><h4>The raids</h4><Raids report={report} /></div>}
          <div className="report-foot">
            <p>{entry.kind === 'airAttack' ? 'Aircraft shot down are those your side counted.' : `A claim is what your ${entry.kind === 'action' ? 'ships believe' : 'airmen believe'}: a ship claimed sunk was not seen to sink.`} Kept in the <button type="button" className="link" onClick={onDiary}>War diary</button>.</p>
            {entry.position && <button type="button" onClick={onGoTo}>Go to</button>}
          </div>
        </div>
      </div>
    </section>
  )
}
