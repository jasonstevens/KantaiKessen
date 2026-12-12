import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { formatTime } from '../../sim/core/clock.ts'
import type { WhatIfChoice } from '../../worker/protocol.ts'
import { isKey } from '../help/keys.ts'
import { whyTip } from '../help/tip.ts'
import { SIDE_LABELS } from '../labels.ts'
import { Flag, NAVY_FLAGS } from '../symbols/Flag.tsx'

interface WhatIfDialogProps {
  whatIfs: readonly WhatIfChoice[]
  chosen: readonly string[]
  onChange: (chosen: string[]) => void
  onClose: () => void
}

/** A day, as the list gives it: "4 July 1942". */
function day(time: number): string {
  return formatTime(time).split(',')[0] as string
}

/**
 * The what-ifs a war can be started with, over the setup: the Allies' and then Japan's, one line each (a box to
 * tick, its ships' ensign, its name and the day its first ship arrives), with a toggle that opens what went otherwise
 * beneath it. What is ticked is chosen at once; "Done" or Escape closes it.
 */
export function WhatIfDialog({ whatIfs, chosen, onChange, onClose }: WhatIfDialogProps) {
  const [opened, setOpened] = useState<string[]>([])
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (!isKey('close', event)) return
      event.stopPropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  // Drawn on the page itself, not where it is opened: the setup's slot clips what overflows it and its blur makes it
  // the box a fixed backdrop is placed in, so a dialog left inside it is squeezed into the slot.
  return createPortal(
    <div className="dialog-backdrop what-if-backdrop" onClick={event => event.target === event.currentTarget && onClose()}>
      <div className="dialog what-if-dialog" role="dialog" aria-modal="true" aria-label="What if">
        <h2>What if</h2>
        <p className="hint">Ships of other theatres that never came, brought into this one. Any number, for either side.</p>
        {(['allies', 'japan'] as const).map(side => {
          const ofSide = whatIfs.filter(whatIf => whatIf.side === side)
          if (ofSide.length === 0) return null
          return (
            <section key={side} className="what-if-side" aria-label={SIDE_LABELS[side]}>
              <h3>{SIDE_LABELS[side]}</h3>
              {ofSide.map(whatIf => {
                const open = opened.includes(whatIf.id)
                const first = whatIf.ships[0]
                return (
                  <div key={whatIf.id} className="what-if">
                    <label className="what-if-line">
                      <input
                        type="checkbox"
                        checked={chosen.includes(whatIf.id)}
                        onChange={event => onChange(event.target.checked ? [...chosen, whatIf.id] : chosen.filter(id => id !== whatIf.id))}
                      />
                      <Flag name={NAVY_FLAGS[whatIf.navy]} height={12} decorative />
                      <strong>{whatIf.name}</strong>
                      {first && <span className="hint">{day(first.arrives)}</span>}
                    </label>
                    <button
                      type="button"
                      className="what-if-more"
                      aria-expanded={open}
                      aria-label={`About ${whatIf.name}`}
                      title={open ? 'Hide what went otherwise' : 'What went otherwise'}
                      onClick={() => setOpened(open ? opened.filter(id => id !== whatIf.id) : [...opened, whatIf.id])}
                    >
                      <svg viewBox="0 0 10 10" aria-hidden><path d={open ? 'M1 3l4 4 4-4' : 'M3 1l4 4-4 4'} fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
                    </button>
                    {open && (
                      <p className="what-if-about">
                        {whatIf.summary}
                        {whatIf.ships.length > 1 && <span className="hint">{whatIf.ships.map(ship => `${ship.name}, arrives ${day(ship.arrives)}`).join('; ')}.</span>}
                      </p>
                    )}
                  </div>
                )
              })}
            </section>
          )
        })}
        <div className="dialog-buttons">
          <button type="button" onClick={() => onChange([])} disabled={chosen.length === 0} {...whyTip('Clear', chosen.length === 0 && 'None is ticked.')}>Clear</button>
          <button type="button" className="primary" onClick={onClose}>Done</button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
