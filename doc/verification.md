# Verification

- `npm test`: unit tests for every simulation module and the data checks.
- **Determinism:** one scenario, seed and command log, run twice headless, gives identical state.
- **Historical benches** (test fixtures, not something the player can open): the forces and conditions of recorded
  actions set up in the test harness and run over a few hundred seeds, checking that the spread of results brackets
  what happened. Surface: Java Sea, Savo Island, Cape Esperance, the two November nights off Guadalcanal,
  Tassafaronga, Surigao Strait. Air: Coral Sea, Midway, Eastern Solomons, Santa Cruz.
- **Headless wars:** AI against AI from each start date to the end without an error and inside the speed target,
  with monthly losses by type printed beside the historical figures.
- **In the browser** (`npm run dev`, Playwright): start each scenario as each side, sail a task force, fight a
  surface action from battle zoom and from a ship's conn, fly a search and a strike, open the damage control and
  flight deck panels, save and reload.
- `tsc -b` and `npm run build` clean.
