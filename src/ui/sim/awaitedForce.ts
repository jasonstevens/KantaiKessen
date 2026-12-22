/** A task force the player has just ordered formed or detached, to be selected when it appears. */
export interface AwaitedForce {
  /** The task forces there were when it was ordered. */
  among: readonly number[]
  /** How many orders had been refused by then. */
  refusals: number
}

/** The awaited force's id once it is there; 'refused' if its order was, so it isn't waited for; else undefined. */
export function awaitedForce(awaited: AwaitedForce, taskForceIds: readonly number[], refusals: number): number | 'refused' | undefined {
  if (refusals > awaited.refusals) return 'refused'
  return taskForceIds.find(id => !awaited.among.includes(id))
}
