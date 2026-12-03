/** Simulation time is seconds since the Unix epoch, GMT. */
export type SimTime = number

export const SECONDS_PER_HOUR = 3600
export const SECONDS_PER_DAY = 86400

export function timeFromGmt(year: number, month: number, day: number, hour = 0, minute = 0): SimTime {
  return Date.UTC(year, month - 1, day, hour, minute) / 1000
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October',
  'November', 'December']

function pad(value: number): string {
  return value.toString().padStart(2, '0')
}

/** "8 December 1941, 00:00", shifted by a whole number of hours from GMT. */
export function formatTime(time: SimTime, offsetHours = 0): string {
  const date = new Date((time + offsetHours * SECONDS_PER_HOUR) * 1000)
  const month = MONTHS[date.getUTCMonth()] ?? ''
  return `${date.getUTCDate()} ${month} ${date.getUTCFullYear()}, ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`
}

/** The nautical time zone of a longitude, in whole hours from GMT (15° to the hour). */
export function zoneOffsetHours(lon: number): number {
  const offset = Math.round(lon / 15)
  return offset === 0 ? 0 : offset
}

/** "GMT+10", "GMT-11" or "GMT". */
export function formatZone(offsetHours: number): string {
  if (offsetHours === 0) return 'GMT'
  return offsetHours > 0 ? `GMT+${offsetHours}` : `GMT${offsetHours}`
}
