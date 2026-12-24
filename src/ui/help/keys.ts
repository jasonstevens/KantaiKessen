/**
 * Every key the game answers to, in one list: what the keys card and the Field Manual's "Keys" page show, and what
 * the handlers test an event against, so a key can't be added without being listed. Each handler still lives with
 * what it drives. One per line, in name order.
 */
export interface GameKey {
  /** The `KeyboardEvent.key` values that press it. */
  keys: readonly string[]
  /** How the card writes it. */
  shown: string
  what: string
  /** Where it works, where that isn't everywhere in a war. */
  where?: string
}

export const GAME_KEYS = {
  close: { keys: ['Escape'], shown: 'Esc', what: 'Close what is open: the choice of a destination, the layers, the ruler, the Field Manual, the ship gallery, the forces search, the what-ifs, "Save game" and "Load game"' },
  faster: { keys: ['+', '='], shown: '+', what: 'Run the clock faster' },
  keysCard: { keys: ['?'], shown: 'Hold ?', what: 'Show these keys while held' },
  manual: { keys: ['?', 'F1'], shown: '? or F1', what: 'Open the Field Manual at the page of what is under the pointer, or of the panel open' },
  pause: { keys: [' '], shown: 'Space', what: 'Stop or start the clock' },
  slower: { keys: ['-'], shown: '−', what: 'Run the clock slower' },
} as const satisfies Record<string, GameKey>

export type GameKeyId = keyof typeof GAME_KEYS

/** The order the card lists them in: the clock, then help, then closing. */
export const KEYS_SHOWN: readonly GameKeyId[] = ['pause', 'faster', 'slower', 'manual', 'keysCard', 'close']

export function isKey(id: GameKeyId, event: KeyboardEvent): boolean {
  return (GAME_KEYS[id].keys as readonly string[]).includes(event.key)
}

/** Whether a key goes to a field being typed in, and not to the game. */
export function typing(event: KeyboardEvent): boolean {
  const target = event.target
  return target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement || (target instanceof HTMLElement && target.isContentEditable)
}
