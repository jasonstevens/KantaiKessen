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

## Benches as run

`node scripts/bench.ts [bench] [seeds]` plays a bench over a number of seeds and prints the spread;
`src/sim/combat/combat.test.ts` holds each to broad brackets. A bench's forces can be made to steer the tracks
they steered on the day (`track`), firing as they can, and be set as caught unready (`surprised`).

### Savo Island, 9 August 1942

Mikawa's seven cruisers on their recorded track round Savo; the Allied southern (Canberra, Chicago) and northern
(Vincennes, Quincy, Astoria) groups caught unready. No destroyers on either side until step 3b has them. Sixty
seeds of two hours:

| | Recorded | The bench, a seed |
| --- | --- | --- |
| Japanese shells fired | about 1,850 | 1,700 |
| Japanese torpedoes fired | 61 | 87 |
| Shell hits on Allied ships | about 200 | 187 |
| Torpedo hits on Allied ships | about 5 | 6.0 |
| Allied cruisers sunk | 4 of 5 | 2.0 |
| Hits on Japanese ships | about 10 | 38 |
| Japanese ships sunk | 0 | 0.18 |

Where it departs from the night:

- Chicago is sunk in nine seeds of ten; she was torpedoed in the bow and survived.
- The northern group is wrecked but mostly still afloat at two hours (Astoria sunk in one seed of eight; Vincennes
  and Quincy went down within the hour, Astoria the next day). Ships take too long to founder from gunfire.
- Allied return fire is about four times too effective.
- Left to itself the battle AI fights a circling broadside action, not Mikawa's run through, which is why the bench
  steers the recorded tracks.

Still to be set up: Java Sea, Cape Esperance, the two November nights, Tassafaronga and Surigao Strait, which
need the destroyers.

## Headless wars as run

`node scripts/headless.ts [days] [scenario]` (`--engaged` prints the forces in action after any day spent mostly
fighting, to find a fight that never ends). With no theatre AI yet the forces only shuttle between bases, meeting
by chance: 120 days from 8 December 1941 run in about 13 seconds, with some 11 hours in action.
