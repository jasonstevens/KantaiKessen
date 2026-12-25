import { navyAt } from '../data/check.ts'
import type { Base, GameData, Navy, ShipClass, SupplyPractice } from '../data/schema.ts'
import type { BaseState, Troops } from '../state.ts'

/**
 * What men, aircraft, ships and works use in a day, each navy's (and its army's) by its own rates (`supplyPractice/`;
 * `doc/simulation/logistics.md`, "What a base uses").
 */

const TONS = 0.001

/** What a navy's forces use. */
export const ratesOf = (data: GameData, navy: Navy | undefined): SupplyPractice => (navy && data.supplyPractice[navy]) ?? (data.supplyPractice.unitedStates as SupplyPractice)

/** The rates of whoever holds a base. */
export const ratesAt = (data: GameData, record: Base | undefined, base: Pick<BaseState, 'side'>, time: number): SupplyPractice => ratesOf(data, (record && navyAt(record, base.side, time)) ?? (base.side === 'japan' ? 'japan' : 'unitedStates'))

/** How men are living: as a garrison, in battle, or on no more than they can't do without. */
export type Living = 'battle' | 'garrison' | 'shortInBattle' | 'short'

/** What a man of a navy's uses in a day, in tons. Men on short stores have their food and, in battle, their ammunition. */
export function manTons({ men }: SupplyPractice, living: Living): number {
  const uses = living === 'battle' || living === 'shortInBattle' ? men.battle : men.garrison
  const kg = living === 'short' ? uses.foodKg : living === 'shortInBattle' ? uses.foodKg + uses.ammunitionKg : uses.foodKg + uses.ammunitionKg + uses.fuelKg + uses.storesKg
  return kg * TONS
}

/** What troops use in a day, in tons, each formation by its own army's rates. */
export function menTons(data: GameData, troops: readonly Troops[], living: Living): number {
  let tons = 0
  for (const each of troops) tons += each.men * manTons(ratesOf(data, data.groundUnits[each.unitId]?.navy), living)
  return tons
}

/** What a ship's crew uses in a day in port, in tons: its food and stores. */
export function crewTons(data: GameData, shipClass: ShipClass): number {
  const { foodKg, storesKg } = ratesOf(data, shipClass.navy).men.garrison
  return shipClass.crew * (foodKg + storesKg) * TONS
}

/** The oil a ship burns in an hour lying in port with steam for her pumps, dynamos and guns. */
export function lyingTonsPerHour(data: GameData, shipClass: ShipClass): number {
  const burns = ratesOf(data, shipClass.navy).lyingOilTonsPerDay
  return (burns[shipClass.type] ?? burns.other ?? 0) / 24
}
