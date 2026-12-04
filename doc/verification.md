# Verification

- `npm test`: unit tests for every simulation module and the data checks.
- **Determinism:** one scenario, seed and command log, run twice headless, gives identical state.
- **Historical benches** (test fixtures, not something the player can open): the forces and conditions of recorded
  actions set up in the test harness and run over a few hundred seeds, checking that the spread of results brackets
  what happened. Surface: Java Sea, Savo Island, Cape Esperance, the two November nights off Guadalcanal,
  Tassafaronga, Surigao Strait. Air: Coral Sea, Midway, Eastern Solomons, Santa Cruz.
- **Headless wars:** AI against AI from each start date to the end without an error, with how long it took
  printed (a measurement, not a target: `doc/architecture.md`), and monthly losses by type printed beside the historical figures.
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
(Vincennes, Quincy, Astoria) groups caught unready, with the destroyers that were there and are in the data:
Yunagi; Patterson and Bagley; Helm (Wilson reached the Pacific after 8 June 1942 and is not in yet; the pickets
Blue and Ralph Talbot took no part). The Japanese hold their gunfire for five minutes, as they did until their
torpedoes had run, and an Allied ship fires only once she herself has been hit. Sixty seeds of two hours:

| | Recorded | The bench, a seed |
| --- | --- | --- |
| Japanese shells fired | about 1,850 | 1,950 |
| Japanese torpedoes fired | 61 | 99 |
| Shell hits on Allied ships | about 200 | 215 |
| Torpedo hits on Allied ships | about 5 | 6.7 |
| Allied ships sunk | 4 cruisers of 5 | 2.8, one of them a destroyer |
| Hits on Japanese ships | about 10 | 66 |
| Japanese ships sunk | 0 | 0.27 |

Where it departs from the night:

- Chicago is sunk in seven seeds of ten; she was torpedoed in the bow and survived.
- Bagley is sunk in nearly every seed; she was not hit. She is the nearest ship to the Japanese column as it
  comes in, the first seen and so the first fired on.
- The northern group is wrecked but mostly still afloat at two hours (Quincy sunk in one seed of fifteen;
  Vincennes and Quincy went down within the hour, Astoria the next day). Ships take too long to founder from
  gunfire.
- Allied return fire is about six times too effective.
- Left to itself the battle AI fights a circling broadside action, not Mikawa's run through, which is why the bench
  steers the recorded tracks.

Still to be set up: Java Sea, which the data now has the ships for, and Cape Esperance, the two November nights,
Tassafaronga and Surigao Strait, which need ships that reached the theatre after 8 June 1942.

## Air benches as run

`node scripts/airBench.ts [bench] [seeds] [--log]` puts a carrier battle's forces and air groups where they were
at dawn, leaves each side's staff to fly it, and prints the spread (`src/sim/air/airBench.ts`;
`src/sim/air/air.test.ts` holds it to broad brackets).

### Midway, 4 June 1942

The four carriers of the striking force 240 miles north-west of Midway with their morning strike on the island
already ordered; Task Forces 16 and 17 north-east of it; Midway's own aircraft. Twenty hours, 100 seeds.

| | Recorded | A seed, on average |
| --- | --- | --- |
| Japanese carriers lost | 4 | 0.84 sunk and 1.25 abandoned, with 0.73 more unable to fly |
| American carriers lost | 1 (Yorktown, finished by a submarine) | 0.31 sunk and 0.03 abandoned |
| Japanese aircraft lost | about 250 | 155 |
| American aircraft lost | about 150 | 83 |
| Bomb hits on Japanese ships | about 13 on the carriers | 20.4 on all ships |

Where it departs from the day:

- It gets the direction and misses the scale: Japan loses about two carriers of four. The American strikes
  arrive over several hours against a patrol that is up, where on the day the dive bombers came down in five
  minutes on decks full of armed aircraft with the patrol drawn down to the torpedo bombers. Nothing here draws
  a patrol down to low level.
- A carrier burning and abandoned stays afloat: nothing scuttles her (the admiral's scuttle order is not built),
  so those are counted apart from the sunk.
- Aircraft losses are low on both sides, Japan's most of all: with half its carriers afloat, half its aircraft
  have a deck to come back to.
- The staff strikes at the best report it holds, so a seed where the flying boats find the carriers late is a
  seed where the American strike goes late.

Still to be set up: Coral Sea, which the data has the ships for, and Eastern Solomons and Santa Cruz, which need
ships and air groups from after 8 June 1942.

## Headless wars as run

`node scripts/headless.ts [days] [scenario]` (`--engaged` prints the forces in action after any day spent mostly
fighting, to find a fight that never ends). With no theatre AI yet the forces only shuttle between bases, meeting
by chance. With submarines, convoys and the air war in it, 45 days from 8 December 1941 run in about 27
seconds. That is measured for interest, and held to no target.
