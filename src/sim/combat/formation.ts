import type { GameData } from '../data/schema.ts'
import { classOf } from '../logistics/fuel.ts'
import type { Formation, TaskForce } from '../unit/taskForce.ts'

/** Ships in column keep this far apart, in nautical miles: 600 yards. */
const COLUMN_SPACING_NMI = 0.3
/** Destroyers screen this far from the head of the column. */
const SCREEN_RADIUS_NMI = 1.2

export interface Station {
  shipId: string
  /** Nautical miles ahead and to starboard of the guide. */
  ahead: number
  right: number
}

/** The formation a task force takes when it hasn't been given one: a screen where it has destroyers and heavier ships, else a column. */
export function formationOf(data: GameData, taskForce: TaskForce): Formation {
  if (taskForce.formation) return taskForce.formation
  const types = taskForce.shipIds.map(id => classOf(data, id)?.type)
  return types.includes('destroyer') && types.some(type => type !== 'destroyer') ? 'screen' : 'column'
}

/** A task force's ships in the order they form up: heavier ships as listed, then destroyers. The first is the guide. */
export function battleOrder(data: GameData, taskForce: TaskForce): string[] {
  const light = (id: string): boolean => classOf(data, id)?.type === 'destroyer'
  return [...taskForce.shipIds.filter(id => !light(id)), ...taskForce.shipIds.filter(light)]
}

/** Where each ship of a task force keeps station on its guide. */
export function stations(data: GameData, taskForce: TaskForce): Station[] {
  const order = battleOrder(data, taskForce)
  const formation = formationOf(data, taskForce)
  if (formation === 'abreast') {
    return order.map((shipId, index) => ({ shipId, ahead: 0, right: Math.ceil(index / 2) * COLUMN_SPACING_NMI * (index % 2 === 1 ? 1 : -1) }))
  }
  if (formation === 'column') return order.map((shipId, index) => ({ shipId, ahead: -index * COLUMN_SPACING_NMI, right: 0 }))
  const heavy = order.filter(id => classOf(data, id)?.type !== 'destroyer')
  const screen = order.filter(id => classOf(data, id)?.type === 'destroyer')
  return [
    ...heavy.map((shipId, index) => ({ shipId, ahead: -index * COLUMN_SPACING_NMI, right: 0 })),
    ...screen.map((shipId, index) => {
      // Spread across the bow from 75 degrees on one side to 75 on the other.
      const angle = screen.length === 1 ? 0 : ((-75 + (150 * index) / (screen.length - 1)) * Math.PI) / 180
      return { shipId, ahead: SCREEN_RADIUS_NMI * Math.cos(angle), right: SCREEN_RADIUS_NMI * Math.sin(angle) }
    }),
  ]
}
