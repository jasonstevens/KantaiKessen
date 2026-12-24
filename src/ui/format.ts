import type { Position } from '../sim/world/geometry.ts'

function degreesMinutes(value: number, positive: string, negative: string, width: number): string {
  const totalMinutes = Math.round(Math.abs(value) * 60)
  const degrees = Math.floor(totalMinutes / 60).toString().padStart(width, '0')
  const minutes = (totalMinutes % 60).toString().padStart(2, '0')
  return `${degrees}°${minutes}′${value < 0 ? negative : positive}`
}

/** "21°00′N 158°00′W" */
export function formatPosition(position: Position): string {
  return `${degreesMinutes(position.lat, 'N', 'S', 2)} ${degreesMinutes(position.lon, 'E', 'W', 3)}`
}

/** "045°" */
export function formatBearing(degrees: number): string {
  return `${(Math.round(degrees) % 360).toString().padStart(3, '0')}°`
}

/** "1,250 nmi" */
export function formatNmi(nmi: number): string {
  return `${Math.round(nmi).toLocaleString('en-GB')} nmi`
}

/** "17,000 ft" */
export function formatFeet(feet: number): string {
  return `${(Math.round(feet / 100) * 100).toLocaleString('en-GB')} ft`
}

/** "3 days 4 hours", "5 hours", "40 minutes" */
export function formatDuration(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
  const hours = Math.round(minutes / 60)
  const days = Math.floor(hours / 24)
  const rest = hours % 24
  const hoursText = `${rest} ${rest === 1 ? 'hour' : 'hours'}`
  if (days === 0) return hoursText
  const daysText = `${days} ${days === 1 ? 'day' : 'days'}`
  return rest === 0 ? daysText : `${daysText} ${hoursText}`
}

/** How long ago, briefly: "25 min", "7 h", "3 d". */
export function contactAge(seconds: number): string {
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${minutes} min`
  const hours = Math.round(minutes / 60)
  return hours < 48 ? `${hours} h` : `${Math.round(hours / 24)} d`
}
