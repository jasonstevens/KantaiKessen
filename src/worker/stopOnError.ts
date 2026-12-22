/** What the player is told when he asks something of a war that has stopped on an error. */
export const WAR_STOPPED = 'This war has stopped on an error in the game. Load a save from before it to go on.'

/**
 * Keeps an error in the simulation from being played on from. The work of a tick or an order is done through
 * `attempt`; one that throws may have been left half done, so the war it was done to is stopped: nothing more is
 * attempted on it until `clear`, when another war is in its place.
 */
export interface StopOnError {
  /** The war has stopped, and its state is not to be played on or saved. */
  readonly stopped: boolean
  /** Does a piece of the war's work, and gives what it gives. Undefined if it throws, or if the war had stopped already. */
  attempt: <T>(work: () => T) => T | undefined
  /** Another war is in the stopped one's place. */
  clear: () => void
}

/** `onStop` is told once, as the war stops. The error itself goes to the console. */
export function stopOnError(onStop: () => void): StopOnError {
  let stopped = false
  return {
    get stopped() {
      return stopped
    },
    attempt(work) {
      if (stopped) return undefined
      try {
        return work()
      } catch (error) {
        console.error('The war has stopped on an error:', error)
        stopped = true
        onStop()
        return undefined
      }
    },
    clear() {
      stopped = false
    },
  }
}
