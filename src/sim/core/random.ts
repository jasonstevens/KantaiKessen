/**
 * Seeded random numbers, one stream per subsystem, so adding a draw in one subsystem doesn't shift another's.
 * A stream's whole state is one 32-bit number held in the simulation state, so a save restores it exactly.
 */
export type RandomState = Record<string, number>

function hashString(text: string): number {
  let hash = 2166136261
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

/** The next number in [0, 1) from a stream, creating the stream from the seed on first use. */
export function nextRandom(random: RandomState, seed: number, stream: string): number {
  let state = random[stream] ?? (hashString(stream) ^ seed) >>> 0
  state = (state + 0x6d2b79f5) >>> 0
  random[stream] = state
  let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
  mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
  return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
}
