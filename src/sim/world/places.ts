import type { GameData } from '../data/schema.ts'
import { type Position, bearingDegrees, distanceNmi } from './geometry.ts'

const POINTS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
/** This near a base, a place is "off" it. */
const OFF_NMI = 10

/** A place in words, by the nearest base to it on the chart, whoever holds it: "off Wake Island", "120 nmi north of Wake Island". */
export function placeInWords(bases: GameData['bases'], position: Position): string {
  let near: { name: string; position: Position; nmi: number } | undefined
  for (const base of Object.values(bases)) {
    // Further off in latitude alone than the nearest yet: no need of the distance.
    if (near && Math.abs(base.position.lat - position.lat) * 60 > near.nmi) continue
    const nmi = distanceNmi(base.position, position)
    if (!near || nmi < near.nmi) near = { name: base.name, position: base.position, nmi }
  }
  if (!near) return 'at sea'
  const name = near.name.replace(/ \(.*/, '')
  if (near.nmi < OFF_NMI) return `off ${name}`
  return `${(Math.round(near.nmi / 10) * 10).toLocaleString('en-GB')} nmi ${POINTS[Math.round(bearingDegrees(near.position, position) / 45) % 8]} of ${name}`
}
