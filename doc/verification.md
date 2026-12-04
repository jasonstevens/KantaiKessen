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

`node scripts/headless.ts [days] [scenario]` plays the war with nobody playing, each side's staff against the
other's (`doc/ai.md`), and prints each 30 days the bases that changed hands and the ships lost, beside what history
has for the same days (from the dates in `bases/` and the fates in `ships/`). `--log` prints each force the staff
sends and each base as it falls; `--engaged` prints the forces in action after any day spent mostly fighting, to
find a fight that never ends. How long a run takes is printed for interest, and held to no target.

From 8 December 1941, seed 1, 600 days, with the score, escort groups and fighters over landings in
(5 December 2026). "Japan against history" is its score at the end of the 30 days (`doc/simulation/war.md`):

| 30 days from | Bases taken | In history | The same ones | Japan against history |
| --- | --- | --- | --- | --- |
| 8 December 1941 | 20 | 18 | 16 | −16.6 |
| 7 January 1942 | 15 | 15 | 10 | −19.1 |
| 6 February 1942 | 14 | 12 | 8 | −61.6 |
| 8 March 1942 | 20 | 19 | 11 | −39.9 |
| 7 April 1942 | 8 | 16 | 7 | −53.9 |
| 7 May 1942 | 10 | 3 | 3 | +2.9 |
| 6 June 1942 | 1 | 5 | 0 | −18.4 |
| 6 July 1942 | 1 | 2 | 1 | −20.8 |
| 5 August 1942 | 5 | 4 | 4 | −53.2 |
| 4 September 1942 | 3 | 3 | 2 | −70.9 |
| 3 December 1942 | 2 | 4 | 1 | −78.3 |
| 1 July 1943 | 1 | 0 | 0 | −43.5 |

- Japan's opening follows history, and its score stays within a draw or a defeat of it: behind chiefly on
  ships, since it loses cruisers history did not (nine in the 30 days from 5 August 1942).
- Prince of Wales and Repulse are sunk on 10 December 1941 (history: the same day), off southern Indochina
  where they went after a contact, not off Kuantan. On seeds 2 and 3 Prince of Wales goes the same day and
  Repulse that day or the next.
- **Carriers: the Allies lost five and Japan none** in that run: Lexington (January 1942), Indomitable
  (February), Enterprise (March), Illustrious (May) and Saratoga (February 1943). History to the same date:
  Lexington, Yorktown, Wasp and Hornet; Shoho, Akagi, Kaga, Soryu, Hiryu and Ryujo.
  - **What it was (found 5 December 2026):** not the air fighting. In 150 days the carriers of the two sides
    barely met: Japan's were bombed four times and the Allies' five. The Allied carriers were lost to other
    things: stationed forward in a harbour that fell, and scuttled in it (Lexington at Kavieng); sunk two in
    an afternoon by the submarines off a port, each boat attacking again every hour (Lexington and Enterprise
    off Darwin); and sent after sightings and landings a week's steaming away, deep in Japan's waters.
  - **Put right** (`doc/ai.md`, "Carrier battles"; `doc/simulation/submarines.md`): carriers leave a port
    being landed on; forward ports are 800 miles clear of his airfields; sightings and landings are met from
    no more than two or three days off; a submarine gets one approach at a fast force and must pass its
    screen; carrier forces search again after noon and close on a base that is being bombed; and Japan mounts
    an operation to draw the carriers out, which the Allies may have warning of.
  - **As run after it** (seed 1, 300 days, 5 December 2026, with the radar and army air units added the same
    day): no carrier of either side is lost before the summer. Japan goes against Johnston Island on 24 July
    1942 with a carrier striking force; an Allied carrier force sails the next day to meet it. Japan loses
    Zuikaku, Hosho and Zuiho in the 30 days from 6 July and Shokaku in the next 30; the Allies lose no carrier
    in the 300 days. The island falls to the landing on 6 August and the Allies retake it on 23 August.
    History to the same date: Lexington, Yorktown and Wasp; Shoho, Akagi, Kaga, Soryu, Hiryu and Ryujo.
  - **Still to watch:** it is one seed, and the result swings. Earlier runs of the same day, as each rule went
    in, had Enterprise and Hornet sunk off Johnston without sighting the enemy (before the afternoon search),
    and then all four of Akagi, Kaga, Soryu and Hiryu sunk for no Allied carrier. The Allies losing none in
    300 days is fewer than history's three. The table above is of the run before these changes and has not
    been redone.
- Japan loses 58 merchant ships and transports in the first 90 days (62 before escort groups and fighter
  cover; about 90 before transports left the beach when unloaded) and 94 in 600. Of its 103 landing forces
  in the first 120 days, 33 never had a warship with them, against 88 before.
- 0.6 million of the war's 52 million seconds had some force in action, and the run took 307 seconds. The time
  is measured, not a target (`CLAUDE.md`).
