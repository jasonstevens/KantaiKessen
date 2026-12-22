import { Fragment } from 'react'
import { formatTime } from '../../sim/core/clock.ts'
import type { BaseView } from '../../sim/view.ts'
import { tip } from '../help/tip.ts'

type Fields = NonNullable<BaseView['fields']>

/** A day by itself: "6 July 1942". */
const dayOf = (time: number): string => formatTime(time).split(',')[0]!

function fieldState(field: Fields['each'][number], time: number): string {
  if (field.open) return 'In use'
  if (field.begins !== undefined && field.begins > time) return `Work begins ${dayOf(field.begins)}`
  return field.work < field.days ? `Building: ${field.work} of ${field.days} days` : 'Built, opening soon'
}

/** A base's airfields for land aircraft: each in use or being built, how full they are, and how badly cratered. */
export function BaseFields({ fields, damage, time }: { fields: Fields; damage: number; time: number }) {
  return (
    <section aria-label="Airfields">
      <h3>Airfields</h3>
      <dl>
        {fields.each.map(field => (
          <Fragment key={field.name}>
            <dt>{field.name}</dt>
            <dd {...(field.open ? {} : tip(field.name, { line: 'The days count while 500 men and supplies are here and no enemy presses the base.' }))}>{fieldState(field, time)}</dd>
          </Fragment>
        ))}
          <dt>Land aircraft</dt>
          <dd {...tip('Land aircraft', { line: 'Those based here, and how many the fields in use have room for. A full field takes no more, and a crowded one loses more when it is raided.' })}>{fields.aircraft} of {fields.room}</dd>
          <dt>Damage</dt>
          <dd {...tip('Damage', { line: 'At 50% or more nothing can take off. 500 men with supplies mend half a field a day.' })}>{Math.round(damage * 100)}%</dd>
      </dl>
    </section>
  )
}
