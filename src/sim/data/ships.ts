import type { GameData, ShipRecord } from './schema.ts'

/**
 * Merchant ships have no names: one at sea is a ship of her class with a number, and her id is the two together
 * ("liberty-ship~412"). In port she is only one of a count (`BaseState.shipping`).
 */
const UNNAMED = '~'

export function unnamedId(classId: string, number: number): string {
  return `${classId}${UNNAMED}${number}`
}

export function isUnnamed(shipId: string): boolean {
  return shipId.includes(UNNAMED)
}

/** The class of an unnamed ship, from her id. */
export function unnamedClass(shipId: string): string {
  return shipId.slice(0, shipId.indexOf(UNNAMED))
}

const made = new WeakMap<GameData, Map<string, ShipRecord>>()

/** A ship's record: the data's for a named ship, and one made from her class for an unnamed one. */
export function shipRecord(data: GameData, shipId: string): ShipRecord | undefined {
  const named = data.ships[shipId]
  if (named || !isUnnamed(shipId)) return named
  let records = made.get(data)
  if (!records) made.set(data, (records = new Map()))
  let record = records.get(shipId)
  if (!record) {
    const classId = unnamedClass(shipId)
    const shipClass = data.classes[classId]
    if (!shipClass) return undefined
    record = { name: `${shipClass.name} ${shipId.slice(classId.length + 1)}`, class: classId, navy: shipClass.navy, commissioned: '1941-01-01', fate: { kind: 'survived' }, sources: ['An unnamed ship of her class.'] }
    records.set(shipId, record)
  }
  return record
}
