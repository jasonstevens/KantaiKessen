import type { SimState, World } from '../state.ts'
import { repairAirfields } from '../land/fields.ts'
import { stepLooks } from '../intel/looks.ts'
import { stepFlights } from './flights.ts'
import { airStaff, detectFlights, keepPatrols } from './staff.ts'

/** How often aircraft are looked for, patrols kept up and the staff's air orders given. */
const WATCH_EVERY_SECONDS = 300
const STAFF_EVERY_SECONDS = 600

/** The air war for one theatre tick: flights fly, raids are found, patrols are kept up and the staff gives its orders. */
export function airStep(state: SimState, world: World, seconds: number): void {
  if (state.squadrons.length === 0) return
  stepFlights(state, world, seconds)
  if (state.time % WATCH_EVERY_SECONDS === 0) {
    detectFlights(state, world)
    keepPatrols(state, world)
    stepLooks(state, world)
  }
  if (state.time % STAFF_EVERY_SECONDS === 0) airStaff(state, world)
  if (state.time % 3600 === 0) repairAirfields(state, world.data, 1)
}
