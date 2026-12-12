import { GAME_KEYS, KEYS_SHOWN } from './keys.ts'

/** The game's keys as a table: the keys card's and the Field Manual's "Keys" page's. */
export function KeysTable() {
  return (
    <dl className="keys-table">
      {KEYS_SHOWN.map(id => (
        <div key={id}>
          <dt><kbd>{GAME_KEYS[id].shown}</kbd></dt>
          <dd>{GAME_KEYS[id].what}</dd>
        </div>
      ))}
    </dl>
  )
}

/** The card held up while "?" is held down. */
export function KeysCard() {
  return (
    <div className="keys-card" role="region" aria-label="Keys">
      <h2>Keys</h2>
      <KeysTable />
      <p className="hint">Tap <kbd>?</kbd> for the Field Manual.</p>
    </div>
  )
}
