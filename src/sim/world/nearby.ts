import type { Position } from './geometry.ts'

/** The chart is gone over in squares of this many degrees, and each is looked through once, when it is first asked about. */
const SQUARE_LAT = 3
const SQUARE_LON = 6

/**
 * Of a list of things that stay where they are while it is used, those that could be near a place, in the list's order:
 * all of those within `lat` degrees of latitude and `lon` of longitude of it are among them, and some that are not. For
 * looking each of many things over against each of many others, where most are half an ocean apart. `lon` is asked for
 * by the highest latitude, north or south, of the place's square.
 */
export function nearbyOf<T extends { position: Position }>(things: readonly T[], lat: number, lon: (highest: number) => number): (at: Position) => readonly T[] {
  const squares = new Map<number, T[]>()
  return at => {
    const row = Math.floor(at.lat / SQUARE_LAT)
    const col = Math.floor(at.lon / SQUARE_LON)
    const square = row * 1000 + col
    let near = squares.get(square)
    if (near) return near
    const middleLat = (row + 0.5) * SQUARE_LAT
    const middleLon = (col + 0.5) * SQUARE_LON
    const reachLat = SQUARE_LAT / 2 + lat
    const reachLon = SQUARE_LON / 2 + lon(Math.abs(middleLat) + SQUARE_LAT / 2)
    near = things.filter(({ position }) => {
      if (Math.abs(position.lat - middleLat) > reachLat) return false
      const east = Math.abs(position.lon - middleLon) % 360
      return Math.min(east, 360 - east) <= reachLon
    })
    squares.set(square, near)
    return near
  }
}
