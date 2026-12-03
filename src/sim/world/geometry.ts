/**
 * Great-circle geometry on a spherical Earth. Positions are degrees, longitude -180 to 180; distances are nautical
 * miles; bearings are degrees true.
 */
export interface Position {
  lat: number
  lon: number
}

const RADIANS = Math.PI / 180
/** One nautical mile is one minute of arc on a great circle. */
const NMI_PER_RADIAN = (180 * 60) / Math.PI

export function normaliseLon(lon: number): number {
  const wrapped = ((((lon + 180) % 360) + 360) % 360) - 180
  return wrapped === -180 ? 180 : wrapped
}

export function distanceNmi(from: Position, to: Position): number {
  const lat1 = from.lat * RADIANS
  const lat2 = to.lat * RADIANS
  const halfLat = (lat2 - lat1) / 2
  const halfLon = ((to.lon - from.lon) * RADIANS) / 2
  const a = Math.sin(halfLat) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(halfLon) ** 2
  return 2 * Math.asin(Math.min(1, Math.sqrt(a))) * NMI_PER_RADIAN
}

/** The initial bearing of the great circle from one position to another, 0 to 360. */
export function bearingDegrees(from: Position, to: Position): number {
  const lat1 = from.lat * RADIANS
  const lat2 = to.lat * RADIANS
  const deltaLon = (to.lon - from.lon) * RADIANS
  const y = Math.sin(deltaLon) * Math.cos(lat2)
  const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(deltaLon)
  return (Math.atan2(y, x) / RADIANS + 360) % 360
}

/** The position a distance along a great circle that leaves `from` on `bearing`. */
export function destination(from: Position, bearing: number, nmi: number): Position {
  const angular = nmi / NMI_PER_RADIAN
  const lat1 = from.lat * RADIANS
  const theta = bearing * RADIANS
  const sinLat2 = Math.sin(lat1) * Math.cos(angular) + Math.cos(lat1) * Math.sin(angular) * Math.cos(theta)
  const lat2 = Math.asin(Math.max(-1, Math.min(1, sinLat2)))
  const lon2 = from.lon * RADIANS + Math.atan2(Math.sin(theta) * Math.sin(angular) * Math.cos(lat1),
    Math.cos(angular) - Math.sin(lat1) * sinLat2)
  return { lat: lat2 / RADIANS, lon: normaliseLon(lon2 / RADIANS) }
}

/** The position a fraction (0 to 1) of the way along the great circle between two positions. */
export function interpolate(from: Position, to: Position, fraction: number): Position {
  const total = distanceNmi(from, to)
  if (total < 1e-9) return { ...to }
  return destination(from, bearingDegrees(from, to), total * fraction)
}

/** Positions along the great circle between two positions, ends included, no further apart than `stepNmi`. */
export function samplePath(from: Position, to: Position, stepNmi: number): Position[] {
  const total = distanceNmi(from, to)
  const steps = Math.max(1, Math.ceil(total / stepNmi))
  const bearing = bearingDegrees(from, to)
  const points: Position[] = [{ ...from }]
  for (let step = 1; step < steps; step++) points.push(destination(from, bearing, (total * step) / steps))
  points.push({ ...to })
  return points
}
