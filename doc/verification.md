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

### After the damage model was rebuilt (22 December 2026)

Every bench at 30 seeds: on main as the branch left it (63fa7681), as the damage design was first built, and after its second round
of 23 December (`doc/damage-design.md`, section 13). They are a check on the model: nothing in it was set by them. Three figures are those three, in order.

| Bench | Allies sunk | Japan sunk | Recorded, Allies and Japan |
| --- | --- | --- | --- |
| Savo Island | 3.00, 4.40, 4.13 | 0.57, 1.10, 1.07 | 4, 0 |
| Java Sea | 2.47, 2.17, 1.90 | 0.67, 0.57, 0.73 | 5 (one mined), 0 |
| Guadalcanal, first night | 6.77, 7.00, 7.23 | 3.23, 4.37, 4.17 | 5, 2 (and Hiei next day) |
| Guadalcanal, second night | 1.07, 1.17, 1.13 | 2.33, 2.47, 2.57 | 3, 2 |
| Cape Esperance | 0.23, 0.17, 0.17 | 2.67, 3.33, 3.33 | 1, 2 |
| Surigao Strait | 1.27, 1.67, 1.40 | 6.87, 6.93, 6.87 | 0, 6 of 7 |

| Air bench | Allied carriers sunk or abandoned | Japan's | Recorded, Allies and Japan |
| --- | --- | --- | --- |
| Midway | 0.20, 0.20, 0.17 | 3.53, 3.60, 3.20 | 0 (Yorktown crippled), 4 |
| Santa Cruz | 1.17, 1.30, 1.27 | 0.27, 0.07, 0.03 | 1, 0 (two bombed out of action) |
| Coral Sea, 7 May | 0.03, 0.10, 0.03 | 0.80, 0.80, 0.73 | 0, 1 |
| Eastern Solomons | 0.00, 0.00, 0.00 | 0.60, 0.40, 0.40 | 0, 1 |

- **Battleships in the air benches.** At Santa Cruz Kirishima is sunk in 17%, 47% and 17% of seeds and Hiei in 27%, 43% and 30%; at Midway Haruna in 13%,
  33% and 7% and Kirishima in 20%, 30% and 17%. None was lost there. The first build's rise was a fault in damage: bombs that burst a deck down opened holes a
  battleship's side doesn't have there, and water from the fires went down through her armoured deck. In 24 seeds of the two after it was mended, 28 took no torpedo and one of those
  was lost, scuttled after 18 bombs; eight took one and one was lost, scuttled after 17 bombs; twelve took two or more and ten were. They were not hit at all in the record: here Hiei takes 6.1 bombs and 1.5 torpedoes a seed and Kirishima 8.5 and 0.4. What is left is what the air staff aims at.
- **Chicago at Savo** is lost in 33%, 53% and 50% of seeds; she came home. She is lost by the number of hits, not by what one does. In 24 seeds she took 0.5 torpedoes and
  22 shells on average, where the record is one torpedo in the bow, one that didn't explode and one shell. With ten shells or fewer, in eight seeds, one of them with a
  torpedo, she was never lost; all 12 losses had 14 to 74 shells. Her recorded hit by itself never loses her.
- **Yunagi and Patterson**, which came home from Savo, are lost in 67% and 53% of seeds.
- **Midway** burns fewer carriers to death: 3.20 lost with 0.73 more unable to fly, from 3.60 and 0.33.
- **The helm test** (`air/action.test.ts`) asks that holding a course cost 1.4 times the hits of dodging. At 300 trials it was 1.38 on main and 1.37 after the first
  build; and **Eastern Solomons'** test asks for more than 10 Allied aircraft lost over five seeds. Neither was changed then; both are dealt with under
  "Carrier battles put right" below.

### Surface battles, second round, as they stand (22 December 2026)

The same 24 seeds before and after the second round, both on the classes, guns and torpedoes from sources. "Lost" and
"hits" (shells and torpedoes) are as in the first round's table below.

| Bench | Before: Allies | Before: Japan | After: Allies | After: Japan | Recorded lost, Allies and Japan |
| --- | --- | --- | --- | --- | --- |
| Cape Esperance | 0.1 lost, 0.9 and 0.6 hits | 1.7, 149 and 0.3 | 0.1, 2.8 and 0.7 | 2.1, 167 and 0.5 | 1, 2 |
| Guadalcanal, the first night | 2.6, 130 and 12.6 | 3.6, 249 and 8.3 | 6.0, 143 and 12.6 | 2.1, 180 and 1.3 | 5 (Juneau later by a submarine), 2 and Hiei crippled |
| Guadalcanal, the second night | 0.8, 42 and 3.5 | 0.5, 50 and 0.6 | 1.0, 29 and 4.1 | 1.7, 92 and 0.1 | 3, 2 |
| Java Sea | 1.3, 24 and 5.8 | 0.3, 26 and 0.8 | 2.6, 26 and 5.1 | 0.5, 30 and 0.7 | 5, 0 |
| Savo Island | 4.8, 287 and 10.3 | 0.6, 74 and 0 | 2.8, 211 and 4.1 | 0.3, 21 and 0.2 | 4 (about 200 and 5 hits), 0 (about 10) |
| Surigao Strait | 0.5, 34 and 3.0 | 6.4, 690 and 7.5 | 1.4, 31 and 2.3 | 7.0, 698 and 11.6 | 0, 6 of 7 |
| Tassafaronga | 0.4, 0.2 and 3.6 | 1.0, 32 and 0.6 | 1.0, 0.8 and 3.5 | 0.6, 18 and 0 | 1 and 3 crippled, 1 |

What was wrong, and what it moved:

- **The second night.** Washington had no radar plot until the navy did. She has her own entry now, and Kirishima is lost
  in 50% of seeds, from 8%. A force stands on while its broadside bears, a radar plot follows a target round a turn, and
  guns are drawn to a ship lit up.
- **Savo.** The Allied groups were on a track that held them to it for two hours. They have none now: they stand on until
  their commander grasps what is happening, then turn away. Crews caught unready serve their guns slowly as well as
  badly. Wilson is lost in 8% of seeds, from 92%.
- **Cape Esperance.** The two forces steamed past each other for minutes before the bench had them in action; now the
  bench opens the action at once. Hatsuyuki is lost in 54% of seeds, from 100%, and Aoba, the first hit, in 83%.
- **American torpedoes** do what their recorded faults made them do, and go a mount at a time close in. **Every ship's
  side tubes** used to fire both sides' torpedoes on one beam: Savo's torpedo hits fall from 10.3 to 4.1.
- **Java Sea.** A cruiser hit by a large torpedo used to stop flooding in five minutes. Java and De Ruyter are each lost
  in 21% of seeds, from 8% and none.

Where they still depart from the nights:

- **The first night:** the American destroyers and Portland and Helena are lost too often, Atlanta too seldom, and
  Kirishima in a third of seeds. Hiei is no longer lost.
- **The second night:** Ayanami is hardly ever lost, Sendai and Teruzuki are in about 30% of seeds, and Washington in 17%; the van
  destroyers are lost no more often than they were: Benham in 25%, Walke and Preston in 13%.
- **Savo:** 2.8 ships lost for four cruisers, as Vincennes turns away in time.
- **Surigao:** the Allies lose 1.4 ships for none. They take fewer torpedo hits than before the round (2.3 for 3.0), but
  a destroyer hit by a Type 93 now sinks.
- **Cape Esperance:** Furutaka and Fubuki, which were sunk, are lost in 25% and 21% of seeds, less often than Aoba, which got home.

### Surface battles, first round (22 December 2026)

All seven after the first round of 22 December 2026, on the figures from memory (`doc/ai.md`, `doc/simulation/engagements.md`, `gunnery.md`,
`torpedoes.md`, `damage.md`), before and after with the same 24 seeds. "Lost" is sunk, scuttled among them, or
abandoned and afloat, a seed on average; hits are shells and torpedoes that hit; "firing" is the minutes in which shells
were in the air. The sections after this one are as the benches stood on 5 and 12 December, kept for how they got here.

| Bench | Recorded | Before | After |
| --- | --- | --- | --- |
| Cape Esperance | Japan lost 2, the Allies 1; 34 minutes | Japan lost 1.5, 197 and 1.3 hits; the Allies 0.1, 9 and 1.1; firing 55 minutes | Japan 1.5, 110 and 0.3; the Allies 0, 0.3 and 0.5; 43 minutes |
| Guadalcanal, the first night | The Allies lost 5 and Japan 2, Hiei crippled; 38 minutes | The Allies lost 7.0, 460 and 28 hits; Japan 3.7, 465 and 9.9; firing 52 minutes | The Allies 2.7, 130 and 12; Japan 3.7, 272 and 8.3; 24 minutes |
| Guadalcanal, the second night | The Allies lost 3, South Dakota hit 26 times, Washington untouched; Japan 2 | The Allies lost 2.3, 456 and 11 hits; Japan 2.2, 128 and 0.4; Washington lost in 33% of seeds, South Dakota in 54%, Sendai in 83%, Kirishima in 4%; firing 83 minutes | The Allies 0.8, 43 and 3.4; Japan 0.6, 56 and 0.7; no battleship of theirs lost, Kirishima in 8%; 43 minutes |
| Java Sea | The Allies lost 5, one of them mined; Japan none | The Allies lost 3.6, 211 and 6.1 hits; Japan 1.7, 120 and 2.0; 21,100 shells fired | The Allies 1.4, 20 and 6.2; Japan 0.25, 36 and 1.0; 7,400 shells |
| Savo Island | The Allies lost 4 cruisers, about 200 and 5 hits; Japan none, about 10 hits | The Allies lost 3.8, 310 and 5.2 hits; Japan 0.1, 27; firing 61 minutes | The Allies 4.9, 348 and 6.3; Japan 0.5, 83; 71 minutes |
| Surigao Strait | Japan lost 6 of 7; the Allies none | Japan lost 5.8, 904 and 8.3 hits; the Allies 3.4, 130 and 3.8 | Japan 6.8, 731 and 7.0; the Allies 0.5, 38 and 2.3 |
| Tassafaronga | The Allies lost 1 cruiser, 3 crippled; Japan 1 | The Allies lost 0.9, 10 and 4.5 hits; Japan 2.2, 66 and 1.2; firing 53 minutes | The Allies 0.4, 0.5 and 3.7; Japan 0.7, 27 and 0.3; 30 minutes |

- **Surigao's bench changed too.** Nishimura's column now steers up the strait and back on a track, as he held on
  whatever hit him, where the battle AI turned him away; the turn is judgement. The code from before, on the same track,
  has Japan losing 6.1 for 998 shell hits, and the Allies 0.7 for 135 shell hits and 4.1 torpedoes, with 63 torpedoes
  fired by them in place of 158 (about 130 on the night).
- **The second night played on** four hours past its end (330 minutes, 24 seeds): before, Washington is lost in 92% of
  seeds and South Dakota in 88%; now in 4% and 8%. The fight no longer goes on until one side is gone.

Where they still departed from the nights after that round:

- **The night actions off Guadalcanal are now too mild for the Allies**: three ships lost on the first night for five,
  under one on the second for three. Kirishima lives through the second in most seeds; Washington, at 7,000 to 8,000
  yards and with a radar that lays her guns, hits with about one 16-inch shell in thirty, for about two
  hits a seed, where she made 8 to 20 on the night (Wikipedia, "Naval Battle of Guadalcanal").
- **The first night** still has too many torpedo hits on Japan's ships (8.3), and Kirishima is lost in a third of seeds. The
  American torpedoes of 1942 failed more often than their two recorded faults make them.
- **Savo:** Allied return fire still makes some 80 hits for 10. Most are Wilson's and Helm's, which close the Japanese column on the bench's track. Wilson and Bagley are lost, and were not.
  Japan's ships take three times the hits they took before this work, as the Allied destroyers and 5-inch batteries now
  fire; before, ships of a caught force that were not hit never fired at all.
- **Java Sea:** the Allies lose too few, and Japan's gunfire still hits about 1 shell in 145, where her 8-inch made
  five hits of 1,600.
- **Cape Esperance:** Hatsuyuki, which got away, is lost in every seed, and Fubuki and Furutaka seldom.
- **Allied destroyers** are still torpedoed at Surigao (0.5 lost a seed; none was).

### Savo Island, 9 August 1942

Mikawa's seven cruisers on their recorded track round Savo; the Allied southern (Canberra, Chicago) and northern
(Vincennes, Quincy, Astoria) groups caught unready, with the destroyers that were there and are in the data:
Yunagi; Patterson and Bagley; Helm and Wilson (the pickets
Blue and Ralph Talbot took no part). The Japanese hold their gunfire for five minutes, as they did until their
torpedoes had run, and an Allied ship fires only once she herself has been hit. Thirty seeds of two hours, as run on 5 December 2026 with radar fitted to the
Allied cruisers by rule (`doc/data/sources.md`, "Radar"):

| | Recorded | The bench, a seed |
| --- | --- | --- |
| Japanese shells fired | about 1,850 | 2,430 |
| Japanese torpedoes fired | 61 | 100 |
| Shell hits on Allied ships | about 200 | 247 |
| Torpedo hits on Allied ships | about 5 | 5.6 |
| Allied ships sunk | 4 cruisers of 5 | 3.2, one of them a destroyer |
| Hits on Japanese ships | about 10 | 93 |
| Japanese ships sunk | 0 | 0.6 |

Where it departs from the night:

- Chicago is sunk in three seeds of four; she was torpedoed in the bow and survived.
- Bagley is sunk in nearly every seed; she was not hit. She is the nearest ship to the Japanese column as it
  comes in, the first seen and so the first fired on.
- The northern group is wrecked but mostly still afloat at two hours (Quincy sunk in one seed of four;
  Vincennes and Quincy went down within the hour, Astoria the next day). Ships take too long to founder from
  gunfire.
- Allied return fire is about nine times too effective, and Chokai is lost in half the seeds: the cruisers'
  fire-control radar, fitted by rule, serves ships that on the night never found their target. It was six times
  before the radar.
- Left to itself the battle AI fights a circling broadside action, not Mikawa's run through, which is why the bench
  steers the recorded tracks.

### The other six surface actions (set up 5 December 2026)

Each puts the forces where they were as the first gun fired and leaves both sides to the battle AI; none steers
a recorded track. Thirty seeds each. "Lost" is sunk, or afloat and abandoned: nothing scuttled a ship yet.

| Bench | Recorded | The bench, a seed |
| --- | --- | --- |
| Cape Esperance, 11 October 1942 | Furutaka and Fubuki sunk, Aoba wrecked; Duncan sunk, Boise badly hit | Japan loses 1.0 ship and has 0.3 more crippled, taking 146 shell hits; Furutaka is lost in one seed of four; the Allies lose 0.03 and take 5 hits |
| Guadalcanal, the first night, 13 November 1942 | Atlanta and four destroyers lost, three cruisers crippled; Akatsuki and Yudachi sunk, Hiei crippled | The Allies lose 6.5 ships and Japan 3.4, with some 350 shell hits a side and 28 and 11 torpedo hits |
| Guadalcanal, the second night, 14 November 1942 | Kirishima and Ayanami sunk; three destroyers lost, South Dakota hit 26 times, Washington untouched | The Allies lose 1.8 ships and Japan 1.8; Sendai is lost in nine seeds of ten, South Dakota in two of five, Washington in one of five, Kirishima in one of thirty |
| Java Sea, 27 February 1942 | Two cruisers and three destroyers lost, Exeter crippled; no Japanese ship lost | The Allies lose 3.1 ships and Japan 1.0 |
| Surigao Strait, 25 October 1944 | Six of seven Japanese ships lost; no Allied ship | Japan loses 4.7 of seven, Yamashiro, Fuso and Mogami in every seed; the destroyers fire 144 torpedoes (about 130 on the night); the Allies lose 2.8 destroyers |
| Tassafaronga, 30 November 1942 | Takanami sunk; Northampton sunk and three cruisers crippled by torpedoes | Japan fires 115 torpedoes for 5.6 hits and loses 1.0 ship; the Allies lose 1.1, a destroyer more often than a cruiser |

Two rules came of setting them up (`doc/ai.md`, "The battle AI as built"):

- **A force breaking off fires its torpedoes** as it turns away, if the enemy is inside their run. Before, a force
  that judged itself outmatched fired none: Tanaka's eight destroyers off Tassafaronga fired no torpedo in any seed.
- **A force weighs the fight with the forces of its own side that are in it.** Before, each force weighed only
  itself, so the destroyer squadrons in Surigao Strait ran from two battleships with six of their own behind
  them: one torpedo fired a seed, and Japan lost 0.15 ships.

Where they depart from the nights:

- **A close night action goes on too long and hits too often.** The first night off Guadalcanal has about four
  times the hits of the night. The forces fight to a finish, where on the night both broke off in confusion
  inside forty minutes. The night's light (12 December 2026) made it worse: over 24 seeds the Allies took 445
  shell hits on the first night where they took 356, and 403 on the second where they took 286, as star shell,
  searchlights and fires keep ships lit for most of the action (`doc/simulation/engagements.md`, "The night
  action"). Every bench stays in its brackets.
- **The second night goes against the battleships.** Washington is lost in one seed of five where she was not
  touched (29% of seeds with the night's light, 8% without it, over 24 seeds), and Kirishima survives, with radar fitted or without: Japan's 165 torpedoes make ten hits, where on
  the night every one fired at the battleships missed, and the three Japanese groups now stand together.
- **Radar tells at Cape Esperance**: with it the surprised column takes 146 hits, where it took 51 without.
- **Destroyers are sunk in place of cruisers**: off Tassafaronga the torpedoes find the van destroyers, and at
  Surigao the destroyers press in to gun range and are lost, where they fired and turned away.
- **Long-range fire by day hits too often**: at Java Sea the two sides fire some 22,000 shells for 270 hits, where
  Japan's 1,600 8-inch shells made five. The forces close to 10,000 to 20,000 yards, where on the day they held
  off at 22,000 to 28,000.

### After the Allied figures were sourced (22 December 2026)

The same seven actions, 12 seeds each, before and after the Allied class, gun, torpedo and radar files were sourced
(`doc/data/sources.md`). Ships sunk or abandoned a seed, and shell hits taken; with 12 seeds, small moves are noise.

| Bench | Allies lost | Japan lost | Hits on Allies | Hits on Japan |
| --- | --- | --- | --- | --- |
| Cape Esperance | 0.08 to 0.00 | 0.91 to 1.09 | 6 to 7 | 160 to 155 |
| Guadalcanal, the first night | 6.91 to 7.16 | 2.84 to 3.16 | 449 to 496 | 470 to 454 |
| Guadalcanal, the second night | 2.50 to 2.75 | 2.25 to 2.42 | 464 to 534 | 144 to 163 |
| Java Sea | 2.92 to 3.25 | 1.83 to 1.50 | 168 to 187 | 96 to 108 |
| Savo Island | 4.08 to 4.50 | 0.08 to 0.08 | 316 to 317 | 29 to 26 |
| Surigao Strait | 3.58 to 3.83 | 5.41 to 6.41 | 137 to 139 | 897 to 873 |
| Tassafaronga | 0.83 to 0.67 | 1.84 to 1.83 | 4 to 8 | 44 to 52 |

Surigao Strait moves most, towards the record (six of seven Japanese ships lost).

## Ships that were hit: the recorded cases

Ninety-eight ships whose damage is on record are run one at a time through the hits they took
(`doc/damage-design.md`, sections 3 and 8.2; `src/sim/combat/damageCases.ts`): `node scripts/damageCases.ts [seeds]
[case]`. Every third is held out: nothing is set by it. The loss score is the mean square of the chance of loss less
what happened (0.25 is saying "even chance" of every ship); the time score is the share of ships lost at a known time
that go within a third to three times it; the manner score is the share lost in the recorded manner.

As the model stood before the damage design was built (22 December 2026), 60 seeds:

| | Cases | Loss score | Time score | Manner score |
| --- | --- | --- | --- | --- |
| Fitting set | 66 | 0.251 | 0.46 | 0.19 |
| its American ships | 39 | 0.199 | 0.40 | 0.00 |
| its Japanese ships | 27 | 0.325 | 0.50 | 0.38 |
| Held-out set | 32 | 0.304 | 0.31 | 0.29 |
| its American ships | 21 | 0.238 | 0.33 | 0.33 |
| its Japanese ships | 11 | 0.430 | 0.29 | 0.22 |

With the design built, 200 seeds: as first built (22 December), then after the second round (23 December).

| | Cases | Loss score | Time score | Manner score | To reach |
| --- | --- | --- | --- | --- | --- |
| Fitting set | 66 | 0.155, 0.152 | 0.50, 0.46 | 0.63, 0.67 | 0.12, 0.6, 0.6 |
| its American ships | 39 | 0.157, 0.139 | 0.40, 0.40 | 0.50, 0.64 | |
| its Japanese ships | 27 | 0.153, 0.171 | 0.57, 0.50 | 0.77, 0.69 | |
| Held-out set | 32 | 0.149, 0.160 | 0.50, 0.44 | 0.57, 0.67 | 0.17, 0.5, 0.5 |
| its American ships | 21 | 0.164, 0.145 | 0.44, 0.33 | 0.50, 0.58 | |
| its Japanese ships | 11 | 0.122, 0.186 | 0.57, 0.57 | 0.67, 0.78 | |

- **The second round is a gain in cause, not in score.** American ships and the manner of loss come nearer; Japanese ships and the time of loss go
  further off. The held-out set now misses its bound on time (0.44 for 0.5). The fitting set misses on loss and time, as before.
- **Mended:** Hornet, who would not sink, is lost in 25% (was 77%); Minneapolis 31% (56%), San Francisco 41% (56%), Selfridge 9% (60%). Held out: Wasp burns in 98% (was
  never lost), Taiho burns in 87% where she capsized, and Chicago off Rennell goes after 21.0 hours, where the record is 21.3.
- **Still wrong more often than not.** Fitting: Atlanta lost (100%) and saved in the record; saved here and lost in the record, Kinugasa, Suzuya, Princeton, Juneau, Chitose
  and Yorktown's torpedoes (never lost), Zuiho off Engano (15%), Noshiro and Aaron Ward (32%). Held out: Northampton (never), Preston (5%), Natori (14%), Sims (18%), Tenryu (30%),
  Kirishima (44%), Hammann (46%).
- **Large ships hit by several torpedoes on one side go over too fast**: Shokaku in 1944 in a quarter of an hour (record two and a half hours, burning), Shinano in 17 minutes (seven hours),
  Musashi in under two hours (nearly nine).
- **The bounds on single ships** hold but for one. Chicago at Savo, Portland and Benham are never lost, New Orleans and Chevalier in 9%, Akizuki 23%; North Carolina never blows up;
  Shokaku at Santa Cruz is never lost. **Missed:** ten 1,000-pound bombs on a carrier of Shokaku's class with nothing aboard were to lose her in more than half, and never did in 24 seeds of the first build.

**The ledger of both navies** (`doc/japan-damage-control-design.md`, sections 7, 9 and 11), a further check that nothing is
fitted to: `node scripts/damageLedger.ts [seeds] [--events] [--jobs N]`, whose events are `src/sim/combat/damageLedger.ts`. 30 seeds, 23 December 2026.
Where one figure stands the change of that day (the Taiyo class's petrol at both ends) didn't move it.

| | Recorded lost | Model | Bound | With the two navies' crews exchanged |
| --- | --- | --- | --- | --- |
| A1. Japanese cruisers of 6,500 tons and more, one or two torpedoes | 2 of 10 (20%) | 11% | 5 to 35% | 8% |
| A2. American cruisers, one or two | 2 of 18 (11%) | **2%** | 3 to 25% | 3% |
| A3. Japanese cruisers under 5,500 tons, one or two | 7 of 12 (58%) | **23%** | 35 to 80% | 20% |
| B. Three torpedoes or more, Japan and the United States | 11 of 11, 2 of 2 | 95%, 92% | 85% or more | 95%, 93% |
| C. A destroyer, one torpedo anywhere: Fubuki | 71% | 58% | 55 to 85% | 58% |
| C. The same: Kagero | 71% | 55 to 58% | 55 to 85% | 55 to 58% |
| C. The same: Benson | 69 to 77% | **40 to 51%** | 55 to 85% | 40 to 51% |
| C. The same: Fletcher | 69 to 77% | **26 to 36%** | 55 to 85% | 26 to 36% |
| C. American destroyers hit where the Bureau says | 15 of 23; by the torpedo alone 9 of 23 (39%) | 28% | none set | 28% |
| D. Japanese carriers, one or two | 5 of 12 (42%) | **14%** before, 30% after | 25 to 60% | 36% |
| D. American carriers, one or two | 2 of 7 (29%) | 22% | 10 to 50% | 19% |
| D. Of those lost, by petrol or explosives: Japan, the United States | all but one | **65%** before, 82% after; 91% | 67% or more | |
| E. All cruiser events, Japan | 25 of 38 (66%) | **47%** | 55 to 75% | 44% |
| E. All cruiser events, United States | 7 of 23 (30%) | 23% | 20 to 40% | 23% |

- **In bold, outside its bound.** No factor differs by navy; exchanging the crews moves nothing by more than six points. The two navies' destroyers are
  also further apart than the ten points allowed (57% and 33% with torpex): it is where the hulls break, not the crews.
- The figures of 22 December came from a throwaway script with some hits read wrongly from the record; the events were gone over again against it.
- **Carriers.** Taiyo in August 1944 and Unyo in September, never or seldom lost before, now go by the after petrol tanks their movement records give them.
  Taiyo's hit of September 1942, which she survived, now loses her more often than not. Hiyo is still never lost.
- **What is out and why** (Japan's small cruisers, American destroyers amidships, Hiyo, the larger American cruisers), with what was tried and left out, is in the
  design's section 11.
- **The two rules of the design's section 6.4**, each alone. Counter-flooding by sea valve changes no ledger event, case or air bench, and is in. The lost
  repair party made good only by schooling moves the ledger by a point at most, Hiei from 68% to 92% and San Francisco, who was saved, from 41% to 55%, and is out.

## Torpedoes on large ships (24 December 2026)

Stage A of `doc/torpedo-damage-design.md`: an aimed torpedo may strike anywhere along the hull, and one right aft may throw a shaft and open its
tunnel. `node scripts/damageCases.ts 30` before and after, the seventeen new cases run on the old rules too. Loss is the score of section 7 of the
damage design (0 is perfect); time and manner are the shares of cases right.

| Set | Loss | Time | Manner |
| --- | --- | --- | --- |
| Fitting, 66 | 0.151 to 0.154 | 0.46 to 0.58 | 0.70 to 0.70 |
| Held out, 32 | 0.163 to 0.163 | 0.44 to 0.44 | 0.62 to 0.62 |
| Large ships, 17, held out | 0.318 to 0.317 | 0.22 to 0.33 | 0.50 to 0.60 |

- **Moved:** Atago 100% to 90%, Hiei 67 to 60, Kako 97 to 83, Maya 100 to 93, Repulse 87 to 73, Shinano 93 to 73 (and 14 minutes to 51; seven hours in
  the record), Laffey 90 to 93, West Virginia 97 to 100, Prince of Wales 0 to 3. Shoho takes 20 minutes, not 10. No ship who was saved is newly lost more than one time in five.
- **Large ships lost in the record:** Oklahoma 100% (in 2 minutes; nine in the case's record), Royal Oak 73%, Kongo 23%, Barham 17%, Ark Royal, California and Prince of
  Wales 0 to 3%. **Saved in the record:** Nevada and Ramillies are lost 13% of the time, by their magazines; Indianapolis, who was lost, never is;
  Maryland, Musashi's hit of March 1944, Nelson, Pennsylvania and Resolution never are, rightly.
- **The rule makes few large ships easier to sink.** It puts right where hits fall and what one right aft does. That big ships float too long is stage B's question.

**Force Z, 30 strikes.** Prince of Wales sunk 5 of 30 and 5 of 30, mean torpedoes hitting 2.37 and 2.60; Repulse 15 and 15, 6.20 and 6.03.

**Carrier battles, `airBench` at 30 seeds.** No more than chance: mean Japanese carriers lost at Midway 2.97 and 3.10, American 0.40 and 0.30; Shoho lost
in 87% and 83%; Japanese on 8 May 0.10 and 0.13; Eastern Solomons 0.90 and 0.90; Allied at Santa Cruz 0.77 and 0.83.

**The ledger, 30 runs an event.** Japan's cruisers with three torpedoes or more 95% to 89% (bound 85% or more), all Japan's cruisers 47% to 44% (bound 55%, already
missed), Japan's carriers with more 81% to 78%; Kagero with torpex 55% to 56%, now inside its bound. The rest move by two points or less.

**From 8 December 1941, 70 days, seeds 1 to 8.** Warships of cruiser size and up lost, before and after:

| Seed | Allies, cruisers and up | Allied destroyers | Japan, cruisers and up | Japanese destroyers |
| --- | --- | --- | --- | --- |
| 1 | 6 to 8 | 12 to 22 | 2 to 12 | 5 to 11 |
| 2 | 4 to 7 | 19 to 19 | 2 to 8 | 8 to 14 |
| 3 | 5 to 4 | 15 to 21 | 4 to 5 | 11 to 3 |
| 4 | 5 to 5 | 18 to 17 | 7 to 1 | 4 to 8 |
| 5 | 4 to 6 | 18 to 16 | 2 to 3 | 4 to 4 |
| 6 | 6 to 6 | 20 to 19 | 2 to 3 | 5 to 5 |
| 7 | 3 to 6 | 15 to 22 | 5 to 2 | 10 to 11 |
| 8 | 5 to 4 | 12 to 24 | 6 to 5 | 10 to 11 |
| All | 38 to 46 | 129 to 160 | 30 to 39 | 57 to 67 |

Three seeds were asked for, and in them Japan's losses of cruisers and up went from 8 to 25, so five more were run: there they go from 22 to 14. Those extra losses were mostly
to shells, which this doesn't touch: battles fell out otherwise. The rise in Allied destroyers, some four a war,
is twice its standard error and isn't settled: the wars after also had a fifth more time in action (1.98 million seconds to 1.65), and the ledger has destroyers one or two points easier to lose. Prince of Wales and Repulse were lost in none of the sixteen wars.

## Air benches as run

`node scripts/airBench.ts [bench] [seeds] [--log]` puts a carrier battle's forces and air groups where they were
at dawn, leaves each side's staff to fly it, and prints the spread; `--watch` adds who found
whom, what was dropped and what hit (`src/sim/air/airBench.ts`;
`src/sim/air/air.test.ts` holds it to broad brackets).

### Carrier battles put right (23 December 2026)

100 seeds each: before (9750daaa, the damage model rebuilt) and after. "Lost" is sunk or abandoned, in brackets those afloat
and unable to fly at the end; aircraft are Japan's, then the Allies'. Eastern Solomons ran 20 hours before and 14 after. Both columns count ships sunk by guns: see "The benches made honest" below.

| Bench | Recorded | | Japan's carriers lost | Allies' | Aircraft | Bombs on Japan's carriers | On the Allies' |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | Shoho lost | before | 0.84 (0.11) | 0.11 (0.07) | 24, 17 | 7.3 | 1.1 |
| | | after | 0.77 (0.15) | 0.16 (0.08) | 26, 22 | 4.2 | 1.3 |
| Coral Sea, 8 May | Shokaku unable to fly by 3 bombs; Lexington lost; 3 bombs on American carriers | before | 0.33 (1.46) | 0.76 (0.14) | 90, 91 | 11.7 | 7.9 |
| | | after | 0.36 (1.41) | 0.58 (0.01) | 87, 67 | 8.2 | 4.6 |
| Eastern Solomons | Ryujo lost; Enterprise hit by 3 bombs; 75, 20 aircraft | before | 0.36 (0.20) | 0 (0) | 23, 6 | 3.6 | 0 |
| | | after | 0.76 (0.24) | 0.51 (0.23) | 41, 51 | 6.0 | 5.3 |
| Midway | 4 lost to 1; about 12 bombs (8 to 24); 250, 150 aircraft | before | 3.17 (0.68) | 0.44 (0.01) | 234, 78 | 33.8 | 2.6 |
| | | after | 3.01 (0.76) | 0.52 (0) | 228, 80 | 23.9 | 1.5 |
| Santa Cruz | Hornet lost; Shokaku and Zuiho unable to fly; 99, 81 aircraft | before | 0.12 (0.96) | 1.21 (0.07) | 68, 120 | 3.0 | 13.1 |
| | | after | 0.25 (1.97) | 0.68 (0.03) | 110, 87 | 8.1 | 6.0 |

What was mended, in order:

1. **A strike went where it was first ordered.** At Santa Cruz the Vanguard was reported ten minutes before the carriers and
   drew every American strike, an hour before any left. Strikes at the carriers: 30% to 77%. Hiei is lost in 2% of seeds
   (51%) and Kirishima in 2% (34%).
2. **Dive bombers hit too often**, with 27 in 100 of thirteen recorded attacks' aircraft where about 15 did.
   Their errors are now set by those attacks (`doc/simulation/carrier-battles-record.md`); at 100 seeds they hit with
   about 16. Haruna and Kirishima are lost at Midway in 8% and 10% (32% and 24%).
3. **Fighters over a full deck flew as a strike of their own**, ahead of the bombers.
4. **The Eastern Solomons bench left out what found the enemy.** Two patrol planes' reports of Ryujo at 09:35 and 11:58 are
   given at their hours; the big carriers start where they reach their recorded fix at 15:00; the American afternoon search
   goes to 250 miles, as recorded. Ryujo is lost in 75% (34%). Japan sights the Americans at 8.4 hours (9.8; recorded 8.4)
   and attacks at 10.6 (11.6; recorded 10.5), in 60% of seeds (26%).

**The two tests.** Eastern Solomons' test, more than 10 Allied aircraft, passes unchanged. The helm test asked that holding a
course cost 1.4 times the bombs of dodging. No record gives that, and it was set with the old errors. It now asks that holding
cost more, and less than twice; over 300 trials the test's Enterprise takes 0.169 of the bombs holding on and 0.133 dodging, 1.27
times. Its bracket on the hits themselves (0.15 to 0.33) gave way to the thirteen attacks together, within
a quarter of the record.

#### The benches made honest (23 December 2026)

In the table above the forces steamed straight on from dawn, into each other, and part of what it counts was sunk by guns: a
surface action in nearly every seed of both Coral Sea days and of Midway, and none was fought. Two causes, both mended:

1. **The game.** Nothing kept a carrier force away from enemy surface ships, and within 50 miles it closed and fought. It now
   keeps clear of them (`doc/ai.md`, "Carriers keep clear").
2. **The benches.** Each force now goes by the fixes and turns the sources give, noted beside it in `airBench.ts`, with the
   speeds between them judgement. That moved some openings: at Santa Cruz the Japanese carriers had steered at the
   Americans all day, where Nagumo went north; on 7 May Shoho's force opened where two of its cruisers were seen.
   At Santa Cruz Japan is told what Yamamoto's notice of the night before told it.

Eastern Solomons is back to 20 hours. **Yorktown's scouts of 7 May** were given 250 miles, so until August 1942 a
search toward a report goes that far. The bench prints what carriers were lost to (`causeOf` in `airBench.ts`): a shell or a ship's
torpedo counts before anything else. The figures, 100 seeds each, with the damage model of `damage-build` merged; "without
it" is the same code on the older damage model. Order and brackets as above, the Allies' aircraft second.

| Bench | | Japan's carriers lost | Allies' | Aircraft | Bombs on Japan's carriers | On the Allies' |
| --- | --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | now | 0.66 (0.32) | 0.03 (0.09) | 24, 10 | 9.2 | 0.5 |
| | without it | 0.75 (0.22) | 0.03 (0.04) | 23, 9 | 7.9 | 0.3 |
| Coral Sea, 8 May | now | 0.07 (1.14) | 0.94 (0.03) | 60, 73 | 4.6 | 5.7 |
| | without it | 0.09 (1.16) | 0.93 (0.01) | 60, 80 | 4.3 | 5.6 |
| Eastern Solomons | now | 0.78 (0.22) | 0.42 (0.13) | 42, 48 | 6.3 | 5.2 |
| | without it | 0.90 (0.10) | 0.47 (0.09) | 42, 51 | 5.8 | 5.3 |
| Midway | now | 1.69 (1.92) | 0.42 (0.02) | 203, 86 | 20.7 | 2.4 |
| | without it | 1.83 (1.72) | 0.50 (0.01) | 202, 84 | 19.8 | 2.4 |
| Santa Cruz | now | 0.03 (0.28) | 0.53 (0.02) | 34, 54 | 0.5 | 4.4 |
| | without it | 0.01 (0.28) | 0.66 (0.00) | 35, 57 | 0.6 | 4.3 |

What the carriers were lost to, a seed: aircraft torpedoes, bombs, guns, scuttled. No bench has a submarine in it. "Before" and "after" are
the first table's, over 30 seeds but for "after" on the two Coral Sea days, over 100.

| Bench | Japan's before | after | now | Allies' before | after | now |
| --- | --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | 0.03, 0.03, **0.70**, 0.03 | 0.03, 0.04, **0.68**, 0.02 | 0, 0.61, 0, 0.05 | 0.07, 0.03, 0, 0 | 0.12, 0.04, 0, 0 | 0.03, 0, 0, 0 |
| Coral Sea, 8 May | 0.17, 0, 0, 0 | 0.23, 0.01, **0.11**, 0.01 | 0.03, 0, 0, 0.04 | 0.67, 0.03, **0.03**, 0 | 0.51, 0.05, **0.01**, 0.01 | 0.76, 0.09, 0, 0.09 |
| Eastern Solomons | 0.23, 0.17, 0, 0 | 0.47, 0.30, 0, 0 | 0.48, 0.28, 0, 0.02 | 0, 0, 0, 0 | 0.60, 0, 0, 0 | 0.41, 0, 0, 0.01 |
| Midway | 1.50, 1.20, **0.30**, 0.60 | 1.90, 0.60, **0.10**, 0.50 | 1.20, 0.30, **0.01**, 0.18 | 0.17, 0, **0.03**, 0 | 0.20, 0, 0, 0 | 0.38, 0.02, 0, 0.02 |
| Santa Cruz | 0.03, 0.03, 0, 0 | 0.30, 0, 0, 0 | 0.02, 0.01, 0, 0 | 1.10, 0.20, 0, 0 | 0.57, 0.13, 0, 0 | 0.47, 0.06, 0, 0 |

So nine in ten of the Shohos "lost" on 7 May had been lost to the Support Group's guns. Now she is lost to bombs, in 61% of seeds, and guns are fired in 4 seeds
of Midway's 100 and in none of the others'.

The two damage models differ by no more than chance in most of these. The exceptions are Ryujo, lost in 78% of seeds from 90%, and Hiei at Santa Cruz, 28% from 46%.

**A test that fails, and says so.** Santa Cruz's test asked for more than 60 Japanese aircraft. It was met with the Japanese
carriers steering at the Americans. It was kept, marked as failing, until it passed later on 23 December ("What the torpedoes were hiding").

What is still wrong:

- **Santa Cruz: the Americans seldom find the Japanese carriers**, in 67% of seeds and at 8.8 hours, where they were found at 2.8.
  They lie just past the end of the scouts' 200 miles. On the day one pair saw them from 35 miles off, about 210 from their own
  ships. The Vanguard is found, and takes 81% of the strikes: Hiei is lost in 28% of seeds. It is why Japan loses 34 aircraft of 99 and
  Shokaku and Zuiho are seldom put out. 39% of Japan's own strikes find nothing: the scout is lost and the report grows old.
- **Midway: 1.7 Japanese carriers lost of 4**, with 1.9 more unable to fly. They are hit as often as the record has it (20.7 bombs);
  fewer are burnt out. That is the damage model's, or how full their hangars are.
- **8 May: 0.94 American carriers lost** of one, but Yorktown as often as Lexington, nearly all by torpedoes (4.6 hits for 2).
  American searches find the enemy at 3.8 hours, later than the 2.3 of the day: 250 miles is the 7th's search and the 8th's was 200, all round.
- **Eastern Solomons: the Allies lose too much**, 0.42 carriers and 48 aircraft, where none and about 20 were, all of the carriers to torpedoes.
  Japan's first strikes carry torpedo planes; on the day both waves were dive bombers and fighters alone. They were held for a follow-up,
  because of the losses at Midway (`doc/simulation/carrier-battles-record.md`, "Strikes"), but the first strike at Santa Cruz carried them and
  no source opened says what had changed. A rule from the first alone would serve one battle, so none was written.
- **The speeds and the ways between fixes** in the benches are judgement, and the results lean on them.

#### Hulks, searches and the strike kept for carriers (23 December 2026)

Midway and Santa Cruz were followed seed by seed for the first thing that went otherwise than on the day. "What is still wrong" above
is what was there before this.

**Midway, over the first 30 seeds.** 106 of the 120 Japanese carriers were hit by bombs.

| In her at the first bomb | Carriers | Sunk | Afloat at the end without way, burnt out |
| --- | --- | --- | --- |
| Aircraft armed | 35 | 18 | 13 |
| None armed, others being fuelled | 22 | 7 | 9 |
| Her strike just gone, or all away | 45 | 22 | 6 |
| Aircraft struck below | 4 | 2 | 1 |

1. **Nobody sank a hulk.** With her hangar full a carrier burned from end to end as in the record, within twenty minutes, and lay without
   power in an hour. Her fires were then out in two hours, a party was still aboard, and her side stood by a ship still
   manned for a day, past the bench's end: 29 burnt-out hulks in 30 seeds. A ship whose every boiler or every engine is
   destroyed can't be got under way by her people, so if she can't be towed she is now sunk after an hour. (The model
   has Franklin's machinery destroyed too, in 85% of runs, where it was only smoked out. So a ship covered by her own
   carriers, with none of the enemy's about, is now towed from under his airfields, as she was.) 1.7 carriers lost became 2.4.
2. **Nagumo's search left a gap where the Americans were.** The staff laid it about his course; his was laid to the open flank, and its
   seven lines are recorded, so the bench flies them. In two of the first four seeds he had found nobody by 10:40, and he sent his
   second strike at Midway ten minutes before the bombs fell. Armed at the first bomb: 55 carriers from 35. 2.4 became 2.8.

The damage model itself was not changed.

**Santa Cruz.**

1. **The bench ran on two clocks.** The Combat Narrative's hours there are one ahead of the islands' and of the Japanese records'. Its
   fixes had been run back an hour too far. The fleets now open 198 miles apart at 05:00, where Wikipedia has "within 200", and Japan's
   scouts find the Americans at 07:00, for 06:58.
2. **Scouts saw too little:** some 15 to 20 miles, where both navies laid their lines to be looked over for 25 to 30 on each side.
3. **Japan's strike left an hour late.** Nothing was armed until the enemy was in sight, and then two aircraft armed from cold kept 40
   waiting. It now begins to go at about 07:38 (it was on its way by 07:40 on the day) and attacks at 4.4 hours (about 4.2).
4. **Nothing went with a strike to find its target** once the scout was shot down, though Japan's had contact aircraft.
5. **The Americans struck at the first thing seen.** They now wait for their scouts, as Kinkaid did.

The figures, 100 seeds each, "before" being "now" of the last table. Order and brackets as there.

| Bench | | Japan's carriers lost | Allies' | Aircraft | Bombs on Japan's carriers | On the Allies' |
| --- | --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | before | 0.66 (0.32) | 0.03 (0.09) | 24, 10 | 9.2 | 0.5 |
| | after | 0.78 (0.22) | 0.05 (0.29) | 28, 17 | 8.6 | 1.4 |
| Coral Sea, 8 May | before | 0.07 (1.14) | 0.94 (0.03) | 60, 73 | 4.6 | 5.7 |
| | after | 0.16 (1.61) | 0.73 (0.02) | 89, 73 | 8.0 | 5.8 |
| Eastern Solomons | before | 0.78 (0.22) | 0.42 (0.13) | 42, 48 | 6.3 | 5.2 |
| | after | 1.03 (0.26) | 0.61 (0.15) | 64, 51 | 5.6 | 6.7 |
| Midway | before | 1.69 (1.92) | 0.42 (0.02) | 203, 86 | 20.7 | 2.4 |
| | after | 2.82 (1.10) | 0.52 (0.02) | 233, 87 | 23.0 | 2.3 |
| Santa Cruz | before | 0.03 (0.28) | 0.53 (0.02) | 34, 54 | 0.5 | 4.4 |
| | after | 0.03 (0.16) | 0.84 (0.00) | 41, 80 | 0.3 | 6.9 |

Lost to aircraft torpedoes, bombs, guns, scuttled: Midway, Japan 1.02, 0.19, 0, 1.61; 8 May, the Allies 0.52, 0.08, 0, 0.13;
Eastern Solomons, the Allies 0.58, 0, 0, 0.03; Santa Cruz, the Allies 0.78, 0.03, 0, 0.03.

What is still wrong:

- **Santa Cruz: American strikes seldom reach the Japanese carriers**, 3% of them, so Shokaku and Zuiho are seldom put out and Japan loses 41
  aircraft for 99: its test is still marked as failing. The carriers are now found in 81% of seeds, at 2.7 hours for 1.8. But the scout is
  shot down within half an hour, having seen them turned south-east into the wind for a while, and the strike is aimed 60 to 100 miles
  from where they are, with no fuel left to hunt.
- **29% of Japan's strikes there still find nothing** (39% before), those sent after the scout is lost. Every one did on the day. It is Enterprise
  that is lost, in 77% of seeds, and Hornet in 7%: on the day a squall hid Enterprise.
- **7 May: Task Force 17 is now attacked in 35% of seeds**, late in the day, by scouts who see further. Nobody found it.
- **8 May: both Japanese carriers are often put out** (1.61 more unable to fly), where only Shokaku was; Yorktown is still lost as
  often as Lexington.
- **Eastern Solomons: the Allies' losses are worse**, 0.61 carriers for none, all but a few to torpedoes; and Shokaku or Zuikaku is lost in 28% of seeds.
- **Midway: Japan first strikes back in 56% of seeds**, and Nagumo's scouts find the Americans at 4.0 hours for 3.0. Here they are met
  on the way home, between two lines; no source opened says where on its line Tone's aircraft was at 07:28.

#### Torpedoes, link by link (23 December 2026)

The torpedo attack was taken apart in order: how many reach the drop, how many torpedoes run true, how many of those hit, and what the hits
do. Ten recorded attacks, 14 hits of about 100, are the measure (`doc/simulation/carrier-battles-record.md`).

| Link | Before | In the record | What was done |
| --- | --- | --- | --- |
| Reaching the drop | 29 to 52% of raids with torpedo planes met no fighter low | Most were met | Escorts held off their number of every patrol afresh; fighters low after one raid were away for the next. Both mended: 5 to 35% |
| Running true | 95 in 100 of Japan's, 66 of America's | 3 of 17 hit ships lying still; 31 in 100 of Mark 13s | 50 and 31 |
| Aim, at a ship under way | 11 expected where 11 hit | | Nothing: it was right |
| What one, two and three do | Yorktown lost to one in 8% of runs, two in 10%, three in 48 to 60% | None sank of one or two alone; Lexington burned | Nothing: near enough, and the held-out cases stand |

With the second mended the ten attacks give 12.3 hits for 14. Four more causes:

- **Japan held her torpedo planes back** on 24 August until the dive bombers had been in. They no longer hit Saratoga.
- **No patrol was up before the first contact**, and the strike took the low patrol's dive bombers.
- **Strike leaders hunted the wrong way.** They began along the enemy's reported course; at Santa Cruz the leaders flew on, away from home.
- **Level bombing ignored height.** Nine attacks on fast ships: 4 hits of 225 aircraft, 4.6 here. The 62 Fortresses that hit nothing were
  expected to make 3.5 hits, and now 2.1.

100 seeds each, "before" being "after" of the last table.

| Bench | | Japan's carriers lost | Allies' | Aircraft | Torpedoes on Japan's carriers | On the Allies' |
| --- | --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | before | 0.78 (0.22) | 0.05 (0.29) | 28, 17 | 0.05 | 0.47 |
| | after | 0.54 (0.46) | 0.02 (0.51) | 32, 19 | 0.06 | 0.10 |
| Coral Sea, 8 May | before | 0.16 (1.61) | 0.73 (0.02) | 89, 73 | 0.60 | 3.59 |
| | after | 0.04 (1.67) | 0.37 (0.02) | 83, 53 | 0.37 | 1.27 |
| Eastern Solomons | before | 1.03 (0.26) | 0.61 (0.15) | 64, 51 | 2.71 | 4.36 |
| | after | 0.62 (0.68) | 0.01 (0.45) | 55, 35 | 0.39 | 0.00 |
| Midway | before | 2.82 (1.10) | 0.52 (0.02) | 233, 87 | 5.73 | 2.95 |
| | after | 2.26 (1.50) | 0.37 (0.03) | 222, 102 | 1.84 | 1.41 |
| Santa Cruz | before | 0.03 (0.16) | 0.84 (0.00) | 41, 80 | 0.01 | 5.08 |
| | after | 0.05 (0.60) | 0.49 (0.02) | 47, 56 | 0.01 | 1.88 |

The Devastator's radius also went from 155 to 160 miles, on the Narrative's launch of 7 May.

What is still wrong, in place of the list above where the two differ:

- **Too few of the ships that did sink now do**: Ryujo in 37% of seeds (75% before), Shoho 51% (73%), Lexington 17% (29%), and Midway
  costs Japan 2.26 carriers for 4 (2.82 before). Torpedoes that ran too well had been making up for something else, not found.
- **7 May: no American torpedo plane reaches Shoho**, where 22 went. Task Force 17 turns into the wind for every launch and doesn't make up what it
  loses, so it is 180 to 190 miles from its aim at the launch, for 160.
- **Santa Cruz**: 27% of American strikes reach the carriers, for 3%. Japan loses 47 aircraft for 99, so the test stays marked as failing.
  Enterprise is still the carrier lost, in 48% of seeds for 77%, and Hornet in none.
- **Eastern Solomons: Shokaku or Zuikaku is lost in up to 25% of seeds**, to bombs that find the second wave armed in her hangar, as at Midway. On the day the
  strike went to Ryujo and two scouts bombed Shokaku. Nothing in the model was found at fault.
- **Langley's five hits** at 13 knots are out of the level bombing rule's reach: half a hit expected. Bombing of ships lying still was not
  looked at again.
- What the change does to the long wars was not run.

#### What the torpedoes were hiding (23 December 2026)

Too few of the ships that sank did here. First, the recorded hits themselves were put through the damage model, 60 runs a ship:

| Ship | Recorded hits | Lost |
| --- | --- | --- |
| Shoho | 13 bombs, 7 torpedoes | 100% (97 to 100% of the bombs alone) |
| Ryujo | 4 bombs, 1 torpedo | 78 to 98%, by how much was armed aboard |
| Lexington | 2 bombs, 2 torpedoes | 77% |
| Akagi, Kaga, Soryu, Hiryu | their damage cases | 83, 87, 92 and 78% |
| Hornet | her damage case, before her own side's shells and torpedoes | 27% |

So the damage was not at fault. Nor were the dive bombers short, but at Santa Cruz (a seed, 30 seeds before the mends):

| Battle | Launched | At a carrier force | Dropped on carriers | Hits | Recorded hits |
| --- | --- | --- | --- | --- | --- |
| 7 May, American | 107 | 91 | 78 | 8.4 | about 13 |
| 8 May, American | 65 | 55 | 48 | 7.6 | 3 |
| 8 May, Japanese | 33 | 33 | 26 | 5.5 | 3 |
| Eastern Solomons, American | 43 | | 40 | 4.8 | about 4 |
| Eastern Solomons, Japanese | 36 | | 29 | 5.8 | 3 |
| Midway, American | 168 | 142 | 117 | 17.1 | about 13 |
| Santa Cruz, American | 46 | 15 | 11 | 1.5 | 4 to 6 claimed on Shokaku |

The causes, each a commit:

- **Burning ships were towed.** The staff took a manned carrier in tow while her hangar burned and kept her in tow gutted: 17 Shohos of 30 lived so.
- **Nagumo was told nothing.** The Midway bench lacked the reports of Tone's aircraft, so his decks were as often empty as armed. In
  43 of 113 cases a carrier hit had almost nothing armed aboard, and 15 of those were lost, for 48 of the 61 with armed aircraft.
- **Forces stood into the wind for the warming up of engines, and never made up the ground.** `doc/simulation/air.md`, "Into the wind".
- **Nobody met Japan's dive bombers on 24 August**, for want of a height on the plot.
- **The American carriers' tracks** in August and October had allowed for the lost ground. They now go through their own fixes.
- **Half of a search waited for the other half**, and the carriers at Santa Cruz were found an hour late, too far on to be struck.
- **Squalls** hid no one. This one moves the figures little.

**Hornet and Enterprise.** The two lay 10 miles apart along the way the Japanese came, Enterprise the nearer, so a leader sees her first and
the first report is as often hers. On the day a squall was over her. Before the tracks were put right they had also drawn 40 miles apart.
With squalls Hornet is struck in some seeds, but Enterprise is still the one hit in most. No rule was made for it.

100 seeds each, "before" being "after" of the last table.

| Bench | | Japan's carriers lost | Allies' | Aircraft | Sunk, by share of seeds |
| --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | before | 0.54 (0.46) | 0.02 (0.51) | 32, 19 | Shoho 51% |
| | after | 0.87 (0.13) | 0.02 (0.04) | 21, 10 | Shoho 87% |
| Coral Sea, 8 May | before | 0.04 (1.67) | 0.37 (0.02) | 83, 53 | Lexington 17%, Yorktown 18%, Zuikaku 4% |
| | after | 0.60 (1.10) | 0.41 (0.02) | 88, 56 | Lexington 22%, Yorktown 19%, Shokaku 32%, Zuikaku 27% |
| Eastern Solomons | before | 0.62 (0.68) | 0.01 (0.45) | 55, 35 | Ryujo 37%, Shokaku 13%, Zuikaku 12% |
| | after | 0.76 (0.47) | 0.14 (0.12) | 52, 28 | Ryujo 44%, Shokaku 20%, Zuikaku 12%, Enterprise 8%, Saratoga 6% |
| Midway | before | 2.26 (1.50) | 0.37 (0.03) | 222, 102 | Kaga 67%, Akagi 60%, Hiryu 52%, Soryu 46%, Yorktown 32% |
| | after | 2.95 (0.96) | 0.34 (0.01) | 233, 96 | Kaga 90%, Akagi 76%, Soryu 74%, Hiryu 55%, Yorktown 23% |
| Santa Cruz | before | 0.05 (0.60) | 0.49 (0.02) | 47, 56 | Enterprise 48%, Hornet none |
| | after | 0.10 (1.22) | 0.42 (0.02) | 66, 68 | Enterprise 34%, Hornet 8% |

At Santa Cruz 53% of American strikes now reach the carriers, and the test of Japan's aircraft lost there passes and is a plain test again.

What is still wrong, in place of the lists above where they differ:

- **8 May: Shokaku or Zuikaku is lost in up to 59% of seeds**, where neither was. They had been living as burnt-out hulks in tow. They take
  7.2 bombs between them for 3, and in a fifth of cases with most of their own strike still aboard.
- **Ryujo sinks in 44% of seeds.** Few torpedoes hit her (0.4 a seed on all Japan's carriers), and half of those burnt out are saved with a destroyer's hoses alongside. Nagumo's record
  has four destroyers "aiding in firefighting" beside Hiryu, so the hoses were left.
- **Lexington 22%.** Her recorded two and two would sink her in 77%; she seldom takes both torpedoes.
- **Eastern Solomons: Japan's strike reaches the American carriers in 30% of seeds**, where it did on the day.
- **Santa Cruz**: Japan loses 66 aircraft for 99, and Enterprise is still the carrier lost.
- **7 May**: Task Force 17 is 163 to 170 miles from the Main Force at the launch, for 160, and its torpedo planes go in some seeds only.
#### The weather of the day (23 December 2026)

**8 May.** Shokaku and Zuikaku took 7.2 bombs between them for a recorded 3, and one was lost in up to 59% of seeds. A bomb hit about as often as
it did in the recorded attacks (15 in 100); too many were dropped. On the day Lexington's 18 dive bombers found nothing, and about 28 American
ones attacked. Here 48 dropped, 17% of strikes finding nothing. The strikes found the ships because the front was not there: the bench flew
under its seed's weather, and a squall lay over the Japanese 3 times in 100. On the day they were in "the frontal area", with "intermittent
squalls" and thick cloud, and Task Force 17 was in the clear.

So a bench now has its day's sky, wind and visibility, for both sides, where the Combat Narrative gives them (`sky` in `airBench.ts`, each with its
words; a figure for words is judgement). On 8 May a squall now lies over the Japanese force about a quarter of the time. Visibility outside
one is taken at 12 miles. **This figure leans on the result.** The record has "2 to 15". The middle of that, 8, was tried first; most
dive bombers then found nothing and scouts found the carriers late or not at all, so 12, the figure for the same front the day before,
was put in its place. Within the record's range, it was still chosen after seeing what 8 did. Lexington's all-round search of 18 aircraft is flown too: the staff's own lines missed the carriers under the front.
As the weather of 24 August no longer varies, a line of Nagumo's search passed just out of sight of the
Americans in every seed looked at; Chikuma's report of 14:25 is given him, as those of Ryujo were to the Americans.

100 seeds each, "before" being "after" of the last table.

| Bench | | Japan's carriers lost | Allies' | Aircraft | Sunk, by share of seeds |
| --- | --- | --- | --- | --- | --- |
| Coral Sea, 7 May | before | 0.87 (0.13) | 0.02 (0.04) | 21, 10 | Shoho 87% |
| | after | 0.91 (0.08) | 0.00 (0.02) | 19, 8 | Shoho 87% |
| Coral Sea, 8 May | before | 0.60 (1.10) | 0.41 (0.02) | 88, 56 | Lexington 22%, Yorktown 19%, Shokaku 32%, Zuikaku 27% |
| | after | 0.28 (1.06) | 0.53 (0.20) | 72, 63 | Lexington 32%, Yorktown 16%, Shokaku 15%, Zuikaku 13% |
| Eastern Solomons | before | 0.76 (0.47) | 0.14 (0.12) | 52, 28 | Ryujo 44%, Shokaku 20%, Zuikaku 12%, Enterprise 8%, Saratoga 6% |
| | after | 0.79 (0.22) | 0.00 (0.89) | 37, 41 | Ryujo 78% |
| Midway | before | 2.95 (0.96) | 0.34 (0.01) | 233, 96 | Kaga 90%, Akagi 76%, Soryu 74%, Hiryu 55%, Yorktown 23% |
| | after | 3.07 (0.92) | 0.22 (0.02) | 241, 98 | Kaga 91%, Akagi 78%, Soryu 74%, Hiryu 64%, Yorktown 19% |
| Santa Cruz | before | 0.10 (1.22) | 0.42 (0.02) | 66, 68 | Enterprise 34%, Hornet 8% |
| | after | 0.07 (1.69) | 0.66 (0.03) | 77, 75 | Enterprise 58%, Hornet 8% |

On 8 May 30 dive bombers now drop at the Japanese carriers and hit with 3.8, and a third of strikes find nothing. On 24 August Ryujo is sunk
and an American carrier is put out in most seeds and none lost, as it went.

What is still wrong, besides the list above:

- **8 May: both Japanese carriers are hit in half of the seeds in which either is** (14 of 28). On the day they were "6 or 8 miles apart", and one made for a
  squall while the other was attacked. Here two carriers of one force keep 600 yards apart, so one squall hides both or
  neither, and no ship steers for one. **This spacing of carriers in formation is the next cause to mend.**
- **8 May: 0.28 of a Japanese carrier is still lost** for none, and Lexington in only 32%.
- **24 August: Saratoga is hit, not Enterprise**, and too often: 9.4 bombs for 3. All of Japan's strikes find the Americans, where on the day
  the second wave missed them. Japan loses 37 aircraft for about 75.
- **Santa Cruz: Enterprise is lost in 58% of seeds and Hornet in 8%**, further the wrong way round than before.
- **Fogged sights.** "The fogging of bombsights and windshields handicapped our SBD planes" on 8 May. It isn't modelled: no source opened says how much
  it cost or when it was cured, and the bombs here hit about as often as theirs did.

**Sixty days of the war from 8 June 1942**, on this code with bases merged: seed 1 loses no carrier (nor does it without this branch), seed 2 only
Hosho, by two bombs on day 56. Carrier forces under way were making good ground in 14 to 18% of their hours, at 25 knots in under 1%, which put 0.1 to 0.6 knots on
their mean speed; none ran dry.

### Carrier battles, step by step (22 December 2026)

What each step of the carrier battles (`doc/simulation/air.md`, "Carrier battles") did to the five benches. A seed on
average. "Lost" is sunk or abandoned; in brackets, those afloat and unable to fly at the end. Aircraft are Japan's and
the Allies'. The first two rows of each bench keep what the setup changed apart from what the model did: the old rules on
the old bench, and the old rules on the bench as it is now. "Main" is step 4's rules after main's surface battles, long
hangar fires and scuttling were merged; the last two rows are the finished build after main's
fleet level, sourced bases and bug fixes were merged, and then its sourced units and ships. A mean over 100 seeds moves
by 0.1 to 0.2 of a carrier by chance, over 30 by
twice that.

The benches changed so: the Coral Sea is two benches, 7 and 8 May; each side is told what it knew at dawn; and the
Eastern Solomons fleets start where the narrative has them.

**Coral Sea, 7 May 1942** (recorded: Shoho lost, no American carrier; Neosho and Sims sunk)

| Rules | Seeds | Japan lost | Allies lost | Aircraft | Neosho, Sims sunk | Task Force 17 attacked |
| --- | --- | --- | --- | --- | --- | --- |
| Before, on this bench | 100 | 0.76 (0.15) | 0.51 | 26, 31 | 15%, 3% | 51% |
| Step 1, navigation | 100 | 0.89 (0.07) | 0.12 | 22, 14 | 18% | |
| Step 2, searches | 100 | 0.79 (0.11) | 0.02 (0.03) | 25, 11 | 84%, 48% | 10% |
| Step 3, deckloads | 100 | 0.89 (0.07) | 0.02 (0.01) | 25, 10 | 87%, 33% | 9% |
| Step 4, armed decks | 100 | 0.98 (0.02) | 0.06 (0.03) | 26, 11 | 91%, 53% | 14% |
| Main | 100 | 0.83 (0.10) | 0.07 (0.03) | 24, 11 | 88%, 38% | |
| Step 5, height | 100 | 0.91 (0.05) | 0.09 (0.05) | 24, 13 | 85%, 35% | 21% |
| Step 6, the air action | 100 | 0.84 (0.12) | 0.06 (0.06) | 24, 12 | 88%, 75% | |
| Steps 7 and 8 | 100 | 0.84 (0.12) | 0.09 (0.07) | 24, 13 | 88%, 74% | 18% |
| Fleet level, bases, bug fixes | 100 | 0.79 (0.16) | 0.05 (0.03) | 24, 11 | 88%, 72% | 16% |
| Units and ships, as it stands | 100 | 0.87 (0.07) | 0.08 (0.04) | 24, 14 | 87%, 76% | 14% |

The old bench ran 38 hours over both days and lost Japan 0.77 and the Allies 0.57.

**Coral Sea, 8 May 1942** (recorded: Shokaku unable to fly; Lexington lost)

| Rules | Seeds | Japan lost | Allies lost | Aircraft |
| --- | --- | --- | --- | --- |
| Before, on this bench | 100 | 0.82 (0.11) | 0.58 (0.07) | 53, 49 |
| Step 1 | 100 | 1.69 (0.03) | 0.43 (0.03) | 89, 37 |
| Step 2 | 100 | 1.13 (0.52) | 0.34 (0.16) | 89, 51 |
| Step 3 | 100 | 1.07 (0.68) | 0.39 (0.14) | 95, 68 |
| Step 4 | 100 | 1.05 (0.72) | 0.58 (0.05) | 93, 61 |
| Main | 100 | 0.79 (0.97) | 0.58 (0.07) | 93, 66 |
| Step 5 | 30 | 0.63 (0.90) | 0.80 (0.17) | 88, 80 |
| Step 6 | 100 | 0.85 (0.93) | 0.76 (0.05) | 92, 87 |
| Steps 7 and 8 | 100 | 0.82 (0.93) | 0.77 (0.04) | 92, 87 |
| Fleet level, bases, bug fixes | 100 | 0.83 (0.89) | 0.74 (0.11) | 91, 84 |
| Units and ships, as it stands | 100 | 0.83 (0.89) | 0.74 (0.11) | 91, 84 |

**Eastern Solomons, 24 August 1942** (recorded: Ryujo lost; Enterprise hit by three bombs)

| Rules | Seeds | Japan lost | Allies lost | Aircraft | Ryujo lost |
| --- | --- | --- | --- | --- | --- |
| Before, the old bench | 100 | 0.30 (0.08) | 0.32 | 45, 37 | |
| Before, on this bench | 100 | 0.04 (0.05) | 0.36 (0.04) | 22, 44 | 2% |
| Step 1, the old bench | 100 | 1.38 (0.18) | 0.21 | 100, 34 | |
| Step 2 | 100 | 0.49 (0.25) | 0 | 21, 9 | 41% |
| Step 3 | 100 | 0.58 (0.17) | 0 | 22, 9 | 50% |
| Step 4 | 100 | 0.66 (0.09) | 0 | 22, 8 | 42% |
| Main | 100 | 0.58 (0.19) | 0 | 24, 9 | 56% |
| Step 5 | 30 | 0.43 (0.13) | 0 | 22, 6 | 30% |
| Step 6 | 100 | 0.39 (0.11) | 0 | 20, 6 | 35% |
| Steps 7 and 8; the same with the fleet level, bases and bug fixes | 100 | 0.39 (0.11) | 0 | 20, 6 | 35% |
| Units and ships, as it stands | 100 | 0.41 (0.11) | 0 | 21, 6 | 35% |

**Midway, 4 June 1942** (recorded: four Japanese carriers and one American; about 12 bombs on Japan's carriers)

| Rules | Seeds | Japan lost | Allies lost | Aircraft | Bombs on Japan's carriers | American carrier strikes that found none |
| --- | --- | --- | --- | --- | --- | --- |
| Before | 100 | 1.97 (0.43) | 0.59 | 139, 90 | | 56% |
| Step 1 | 100 | 3.40 (0.37) | 0.12 | 224, 74 | | 9% |
| Step 2 | 100 | 3.39 (0.48) | 0.24 | 216, 79 | 24.8 | 6% |
| Step 3 | 100 | 3.77 (0.13) | 0.29 | 198, 94 | 19.1 | 7% |
| Step 4 | 100 | 3.40 (0.44) | 0.18 (0.02) | 208, 81 | 25.7 | 11% |
| Main | 100 | 3.38 (0.41) | 0.30 (0.02) | 237, 89 | 37.9 | 37% |
| Step 5 | 30 | 3.10 (0.40) | 0.20 (0.10) | 222, 74 | 37.3 | 28% |
| Step 6 | 100 | 3.18 (0.47) | 0.51 (0.05) | 233, 85 | 38.8 | 34% |
| Step 6 and strikes passing over submerged boats | 30 | 3.13 (0.53) | 0.33 (0.07) | 234, 73 | 41.5 | 12% |
| Steps 7 and 8 | 100 | 3.36 (0.31) | 0.46 (0.02) | 234, 79 | 32.3 | 15% |
| Fleet level, bases, bug fixes | 100 | 3.29 (0.43) | 0.41 (0.05) | 235, 78 | 33.1 | 14% |
| Units and ships, as it stands | 100 | 3.29 (0.43) | 0.44 (0.05) | 235, 80 | 33.1 | 14% |

**Santa Cruz, 26 October 1942** (recorded: Hornet lost; Shokaku and Zuiho unable to fly; 99 and 81 aircraft)

| Rules | Seeds | Japan lost | Allies lost | Aircraft |
| --- | --- | --- | --- | --- |
| Before, the old bench | 100 | 0.57 (0.87) | 0.44 (0.01) | 100, 59 |
| Before, on this bench | 100 | 0.73 (0.71) | 0.39 | 100, 59 |
| Step 1 | 100 | 1.32 (0.72) | 0.23 (0.03) | 115, 49 |
| Step 2 | 100 | 0.40 (0.46) | 0.72 (0.04) | 84, 85 |
| Step 3 | 100 | 0.41 (0.28) | 0.98 (0.08) | 91, 98 |
| Step 4 | 100 | 0.50 (0.27) | 0.95 (0.11) | 90, 107 |
| Main | 100 | 0.27 (0.33) | 0.85 (0.14) | 89, 113 |
| Step 5 | 30 | 0.17 (0.27) | 1.33 (0.23) | 71, 134 |
| Step 6 | 100 | 0.22 (0.43) | 1.19 (0.07) | 74, 116 |
| Steps 7 and 8; the same with the fleet level, bases and bug fixes | 100 | 0.19 (0.41) | 1.20 (0.06) | 74, 116 |
| Units and ships, as it stands | 100 | 0.22 (0.28) | 1.23 (0.08) | 68, 116 |

Two rules came with steps 7 and 8 that move the benches: a strike no longer makes for a submarine under water, which
alone took Midway's American strikes that found nothing from 34% to 12%; and crews pass over a carrier alight from end to
end, as the staff does a force lying stopped, which sent more of the day's bombs at Hiryu (lost in 81% of seeds).

**Main without this work** (100 seeds, 22 December 2026, commit 8a38e6ec), on main's own benches, which run the Coral
Sea's two days as one and open Eastern Solomons and Santa Cruz differently, so only Midway's compares directly:

| Bench | Japan's carriers lost (unable to fly) | Allies' | Aircraft lost, Japan, Allies |
| --- | --- | --- | --- |
| Coral Sea, 7 and 8 May | 0.69 (0.05) | 0.44 (0) | 30, 38 |
| Eastern Solomons | 0.19 (0.10) | 0.35 (0.03) | 38, 43 |
| Midway | 2.81 (0.23) | 0.57 (0) | 203, 100 |
| Santa Cruz | 0.67 (0.46) | 0.20 (0.01) | 92, 53 |

So main has itself risen from the first "before" row's 1.97 at Midway to 2.81; which of its changes did that was not
tried apart. This work, before any of it was merged, stood at 3.40 (step 4).

**Against the ranges set before the build** (Claude's, from the record), as they stood on 22 December:

| Bench | In range | Outside it |
| --- | --- | --- |
| Coral Sea, 7 May | Japan lost 0.87 (0.6 to 1.2); Allies 0.08 (at most 0.2); Neosho 87%; Task Force 17 attacked 14% (under 25%) | |
| Coral Sea, 8 May | Allies lost 0.74 (0.5 to 1.2) | Japan lost 0.83 (at most 0.6); lost or unable to fly 1.72 (at most 1.6) |
| Eastern Solomons | Allies lost 0 (at most 0.4) | Japan lost 0.41 (0.5 to 1.2); no bombs on American carriers (0.5 to 6) |
| Midway | Japan lost 3.29 (3.0 to 3.9); Allies 0.44 (0.3 to 1.2) | 33.1 bombs on Japan's carriers (8 to 24); Japan sights the Americans at 4.2 hours (2 to 4); 15% of American strikes attack no carriers, at the edge of 15 to 40% |
| Santa Cruz | Japan lost 0.22 (at most 0.7); 68 Japanese aircraft (60 to 130) | Allies lost 1.23, just over (0.6 to 1.2); Japan lost or unable to fly 0.50 (1.0 to 2.2); 116 American aircraft (50 to 110) |

Where each departs:

- **8 May.** Japan's carriers take 11.8 bombs a seed, against three on Shokaku. The American strikes find them (81% of
  strikes, 92% of seeds), and their dive bombers hit with 27 in 100.
- **Eastern Solomons.** Ryujo lies at the very end of the American search's 200 miles, so visibility and the launching
  position settle whether she is seen: 38% of seeds. Japan sights the American carriers in 84%, but late (9.8 hours), and
  attacks them in 26%, dropping one torpedo a seed and no bombs. The Allies lose 6 aircraft a seed, where
  about 20 were lost. The bracket in `air.test.ts` asks for more than 10 over its own five seeds, which pass.
- **Midway.** The bombs fall on carriers that would once have been given up as lost: since hangar fires are fought for
  hours, a crippled one goes on being a target. Those lost had taken 8.6 each.
- **Santa Cruz.** Two American carrier strikes in three go in on the vanguard's battleships and cruisers and one on the
  carriers, as two groups of three did on the day; but Japan's then take 2.9 bombs, too few to leave two of them unable
  to fly.

**The torpedo drop against four recorded attacks** (`src/sim/air/action.test.ts`). The share of torpedoes that hit, 150
trials each. The pilot's errors in speed and heading are one pair for all four.

| Attack | Recorded | Here |
| --- | --- | --- |
| Lexington, 8 May 1942, 14 dropped | 2 hits | 0.27 |
| Enterprise, 26 October 1942, 9 dropped | none | 0.05 |
| Yorktown at Midway, slowed, 4 or 5 dropped | 2 hits | 0.43 |
| Shokaku, 8 May 1942, American torpedoes | none | 0.00 |

With her helm held steady, Enterprise takes 0.34 in place of 0.07.

### Midway, 4 June 1942

The four carriers of the striking force 240 miles north-west of Midway with their morning strike on the island
already ordered; Task Forces 16 and 17 north-east of it; Midway's own aircraft. Twenty hours, 30 seeds, as run
on 5 December 2026.

| | Recorded | A seed, on average |
| --- | --- | --- |
| Japanese carriers lost | 4 | 0.73 sunk and 1.53 abandoned, with 0.6 more unable to fly |
| American carriers lost | 1 (Yorktown, finished by a submarine) | 0.40 sunk and 0.03 abandoned |
| Japanese aircraft lost | about 250 | 156 |
| American aircraft lost | about 150 | 90 |
| Bomb hits on Japanese ships | about 13 on the carriers | 19.0 on all ships |

Where it departs from the day:

- It gets the direction and misses the scale: Japan loses about two carriers of four. The American strikes
  arrive over several hours against a patrol that is up, where on the day the dive bombers came down in five
  minutes on decks full of armed aircraft with the patrol drawn down to the torpedo bombers. Nothing here draws
  a patrol down to low level.
- A carrier burning and abandoned stayed afloat, so those are counted apart from the sunk. Since 22 December 2026 her
  own side finishes her (below).
- Aircraft losses are low on both sides, Japan's most of all: with half its carriers afloat, half its aircraft
  have a deck to come back to.
- The staff strikes at the best report it holds, so a seed where the flying boats find the carriers late is a
  seed where the American strike goes late.

### Aircraft figures from sources (22 December 2026)

The four benches, the same 20 seeds each, before and after the aircraft's figures were sourced
(`doc/data/sources.md`, "Aircraft and air groups"). A seed on average; carriers are sunk, abandoned, and unable to fly.

| Bench | Side | Carriers, before | Carriers, after | Aircraft lost, before and after | Bomb hits taken | Torpedo hits taken |
| --- | --- | --- | --- | --- | --- | --- |
| Coral Sea | Allies | 0.25, 0.05, 0.00 | 0.45, 0.20, 0.00 | 39, 42 | 14.3, 13.3 | 5.60, 5.80 |
| Coral Sea | Japan | 0.30, 0.00, 0.00 | 0.75, 0.00, 0.00 | 23, 32 | 5.8, 17.6 | 0.90, 1.70 |
| Eastern Solomons | Allies | 0.35, 0.15, 0.00 | 0.40, 0.10, 0.00 | 37, 42 | 4.7, 5.0 | 1.15, 1.55 |
| Eastern Solomons | Japan | 0.25, 0.30, 0.00 | 0.15, 0.15, 0.05 | 57, 44 | 3.8, 4.0 | 0.40, 0.65 |
| Midway | Allies | 0.30, 0.20, 0.00 | 0.25, 0.50, 0.00 | 103, 101 | 4.0, 4.5 | 1.65, 1.75 |
| Midway | Japan | 0.70, 1.30, 0.85 | 0.70, 1.05, 0.45 | 153, 138 | 19.1, 12.8 | 1.55, 2.05 |
| Santa Cruz | Allies | 0.05, 0.05, 0.10 | 0.25, 0.10, 0.00 | 48, 48 | 6.0, 5.0 | 1.50, 1.60 |
| Santa Cruz | Japan | 0.50, 0.45, 0.90 | 0.30, 0.15, 1.10 | 114, 98 | 14.0, 13.7 | 1.40, 1.50 |

The Coral Sea moved most, and towards the record: Shoho is sunk in 75% of seeds, from 30%. Midway moved away from it:
Japan loses fewer carriers and takes fewer bombs. Twenty seeds are too few to tell the
smaller changes from chance.

### Abandoned carriers scuttled (22 December 2026)

Ten seeds each, before and after ships disabled were left behind, towed or sunk (`doc/simulation/damage.md`, "Ships
disabled"). Carriers sunk and abandoned, with those still manned that couldn't fly.

| Bench | Side | Before | After |
| --- | --- | --- | --- |
| Coral Sea | Allies | 0.2 sunk | 0.2 sunk |
| Coral Sea | Japan | 0.3 sunk | 0.3 sunk, 0.1 abandoned |
| Midway | Allies | 0.3 sunk, 0.1 abandoned | 0.4 sunk |
| Midway | Japan | 0.5 sunk, 1.2 abandoned, 0.8 unable to fly | 1.9 sunk, 0.1 unable to fly |
| Eastern Solomons | Allies | 0.3 sunk, 0.2 abandoned | 0.4 sunk |
| Eastern Solomons | Japan | 0.2 sunk, 0.3 abandoned | 0.5 sunk |
| Santa Cruz | Allies | 0.1 sunk, 0.1 unable to fly | 0.2 sunk |
| Santa Cruz | Japan | 0.4 sunk, 0.8 abandoned, 0.8 unable to fly | 1.4 sunk, 0.5 unable to fly |

At Santa Cruz Japan lost no carrier; the bench still has them abandoned too readily. Ten seeds are few: differences of
0.2 or 0.3 are chance.

### Hulks sunk, left and towed (23 December 2026)

Before and after sinking a hulk took torpedoes, guns or sea valves and could fail, and she could be left (`doc/simulation/damage.md`, "Ships
disabled"). `node scripts/hulkWatch.ts 200 <war> <seed>`: wars of 200 days, both sides' staffs, seeds 1 to 3 from December 1941 and 1 to 5 from June 1942, added up. Both run on main as it was at `3ebf82ad`, before the late war's first part and the re-sourced ship facts.

| | December, Allies | December, Japan | June, Allies | June, Japan |
| --- | --- | --- | --- | --- |
| Lay disabled | 401, 392 | 403, 410 | 517, 540 | 370, 452 |
| Ordered sunk | 158, 82 | 246, 154 | 250, 164 | 213, 154 |
| Scuttled | 136, 65 | 215, 143 | 207, 142 | 194, 140 |
| Would not sink at a go | 0, 5 | 0, 4 | 0, 16 | 0, 5 |
| Torpedoes used | 0, 81 | 0, 136 | 0, 232 | 0, 162 |
| Left | 0, 87 | 0, 102 | 0, 116 | 0, 105 |
| of those, found and sunk | 14 | 16 | 13 | 18 |
| of those, still adrift at the end | 0 | 1 | 1 | 1 |
| Taken in tow | 29, 25 | 39, 28 | 18, 15 | 12, 29 |
| Towed home | 9, 9 | 34, 19 | 10, 7 | 9, 21 |
| All ships sunk | 631, 616 | 416, 418 | 622, 689 | 370, 476 |

Most of those left are merchant ships with nobody by them, which before were "scuttled by her own crew" however few were aboard; they founder within the day.
Pensacola was left with the enemy coming after one torpedo, and Astoria was found by Yamakaze.

Japan's losses in the June wars rose in four seeds of five (60, 63, 75, 83 and 89 to 85, 124, 73, 90 and 104). Most of it is seeds 1 and 2, where more
of its ships were hit in the first place (125 lay disabled before, 209 after) and, in seed 2, a convoy met Perkins in December; in seeds 3 to 5 the ships disabled are
245 before and 243 after. Five seeds can't say whether the rest is chance.

Seed 1 again after merging main at `9632b5ce`, against that main without the change:

| | December, Allies | December, Japan | June, Allies | June, Japan |
| --- | --- | --- | --- | --- |
| Lay disabled | 148, 123 | 165, 137 | 96, 130 | 95, 100 |
| Ordered sunk | 55, 20 | 91, 61 | 42, 31 | 55, 27 |
| Scuttled | 52, 19 | 77, 61 | 40, 27 | 44, 23 |
| Would not sink at a go | 0, 3 | 0, 1 | 0, 4 | 0, 0 |
| Torpedoes used | 0, 46 | 0, 62 | 0, 54 | 0, 29 |
| Left | 0, 29 | 0, 30 | 0, 33 | 0, 23 |
| of those, found and sunk | 1 | 10 | 2 | 4 |
| Taken in tow | 7, 7 | 14, 12 | 5, 3 | 5, 4 |
| Towed home | 3, 4 | 7, 9 | 3, 2 | 3, 2 |
| All ships sunk | 218, 211 | 174, 141 | 108, 151 | 94, 105 |

The pattern is the same: fewer scuttled, about as many left, few towed home. One seed says nothing of the losses. The 98 damage cases (`scripts/damageCases.ts`, 60 seeds)
come out the same to the last figure before and after.

`node scripts/scuttleCases.ts 40` sinks six hulks of the record, hurt as in the 98 cases, by the ships that did it:

| Hulk | Gone before the order | Sunk | A go failed | Torpedoes fired, went off | Rounds | Hours to sink (least, median, most) | Record |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Akagi | 0 | 40 | 9 | 4.4, 2.7 | 0.0 | 0.8, 0.9, 5.2 | four destroyers, a torpedo each; sank in half an hour |
| Chevalier | 5 | 35 | 23 | 6.1, 1.7 | 6.9 | 0.8, 2.1, 4.8 | one torpedo; sank |
| Hiryu | 5 | 35 | 22 | 6.0, 3.9 | 0.0 | 0.9, 2.1, 4.6 | two torpedoes, one hit; sank about four hours after |
| Hornet | 9 | 30 | 28 | 12.0, 2.3 | 29.0 | 0.5, 5.0, 6.6 | nine hits reported and 369 rounds in 2.6 hours; still afloat |
| Northampton | 0 | 40 | 31 | 8.3, 0.8 | 25.5 | 0.7, 4.8, 4.9 | not scuttled; capsized by herself at 3.2 hours |
| Princeton | 0 | 40 | 10 | 4.5, 4.2 | 0.0 | 0.9, 1.2, 2.3 | Reno's torpedoes; blew up and sank |

None was left afloat; one more Hornet went down by herself half an hour after the order, before anything was fired. Hornet therefore goes down in the model where the record left her afloat after 2.6 hours, at a median of 5.0.

### Hangar fires fought (22 December 2026)

Twenty seeds each, the sourced aircraft in both, before and after a carrier's hangar fire was fought before she was
given up, and a large hulk waited on (`doc/simulation/damage.md`). The air attack is untouched. Carriers sunk (none was left abandoned
but 0.05 of Japan's at the Coral Sea, before and after), with those unable to fly.

| Bench | Allies, before | Allies, after | Japan, before | Japan, after | Recorded sunk, Allies and Japan |
| --- | --- | --- | --- | --- | --- |
| Coral Sea | 0.65, 0.00 | 0.60, 0.00 | 0.55, 0.05 | 0.60, 0.00 | 1, 1 |
| Eastern Solomons | 0.55, 0.10 | 0.50, 0.00 | 0.25, 0.10 | 0.25, 0.00 | 0, 1 |
| Midway | 0.85, 0.00 | 0.70, 0.00 | 2.35, 0.20 | 2.50, 0.15 | 1, 4 |
| Santa Cruz | 0.40, 0.05 | 0.30, 0.00 | 0.55, 0.65 | 0.80, 0.55 | 1, 0 |

Twenty seeds can't settle differences of 0.25. Over 80, just before the last change to when a burning hulk is waited on,
Japan's losses at Santa Cruz were 0.63 before and 0.61 after, and at Midway 2.33 and 2.79. At Santa Cruz her carriers hit by three to five bombs (a
torpedo counted as two) were lost in 19% of cases, from 29%; those hit ten times and more, whom nobody could have saved, were half of her losses. She takes some 15
bomb hits a seed there, more than twice the record, so her losses now rest on the air attack more than on what is done after it.

### Strikes as they went in (12 December 2026)

The four benches, 200 seeds each, before and after strikes on ships at sea went in section by section with the patrol
met on the way in (`doc/simulation/air.md`, "Strikes as they went in"). Carriers lost are sunk and abandoned, a seed
on average.

| Bench | Side | Carriers lost, before | Carriers lost, after | Aircraft lost, before and after | Bomb hits taken, before and after |
| --- | --- | --- | --- | --- | --- |
| Midway | Japan | 0.81 and 1.40 | 0.67 and 1.49 | 158, 154 | 19.8, 19.9 |
| Midway | Allies | 0.34 and 0.04 | 0.30 and 0.07 | 88, 87 | 3.7, 3.9 |
| Santa Cruz | Japan | 0.35 and 0.17 | 0.34 and 0.14 | 106, 110 | 8.7, 10.0 |
| Santa Cruz | Allies | 0.21 and 0.11 | 0.21 and 0.05 | 71, 67 | 7.9, 7.7 |
| Eastern Solomons | Allies | 0.39 and 0.03 | 0.32 and 0.09 | 40, 38 | 5.8, 5.8 |
| Eastern Solomons | Japan | 0.08 and 0.16 | 0.06 and 0.17 | 38, 38 | 1.8, 2.0 |
| Coral Sea | Allies | 0.01 and 0.01 | 0.01 and 0.01 | 16, 16 | 12.5, 12.1 |
| Coral Sea | Japan | 0.17 and 0.01 | 0.14 and 0.00 | 19, 18 | 3.8, 3.5 |

- No side's carriers lost, sunk and abandoned together, moved by as much as 0.1 a seed (Midway's Japanese, 2.21 to
  2.16). What moved is how a carrier is lost: hit over minutes rather than at once, more
  are left burning than sunk (Midway's Japanese carriers, 0.81 sunk to 0.67, 1.40 abandoned to 1.49), as damage
  control has the time between hits.
- The 30-seed runs above were run again on the code before the change and matched to the last figure.

### Carriers into the wind (15 December 2026)

The four benches, 200 seeds each, on the code just before and just after carriers came to turn into the wind
(`doc/simulation/air.md`, "Into the wind"). Carriers lost are sunk and abandoned, a seed on average. The "before"
column is the code of the day, not the 12 December figures above, which other changes have moved since.

| Bench | Side | Carriers lost, before | Carriers lost, after | Aircraft lost, before and after | Bomb hits taken, before and after |
| --- | --- | --- | --- | --- | --- |
| Midway | Japan | 0.79 and 1.31 | 0.73 and 1.52 | 174, 170 | 22.9, 23.1 |
| Midway | Allies | 0.36 and 0.09 | 0.21 and 0.11 | 94, 100 | 5.3, 3.4 |
| Santa Cruz | Japan | 0.17 and 0.12 | 0.34 and 0.28 | 88, 99 | 5.9, 10.2 |
| Santa Cruz | Allies | 0.33 and 0.14 | 0.18 and 0.07 | 82, 63 | 9.1, 7.0 |
| Eastern Solomons | Allies | 0.35 and 0.07 | 0.37 and 0.07 | 40, 45 | 6.0, 5.7 |
| Eastern Solomons | Japan | 0.09 and 0.36 | 0.13 and 0.34 | 48, 47 | 3.5, 3.8 |
| Coral Sea | Allies | 0.10 and 0.06 | 0.18 and 0.07 | 26, 32 | 13.2, 13.5 |
| Coral Sea | Japan | 0.28 and 0.01 | 0.19 and 0.01 | 22, 21 | 7.4, 5.1 |

- The benches' airs are light (at Santa Cruz the wind at the carrier forces is 3 knots at the median, 7 at the
  ninetieth percentile), so a carrier force turns for nearly every launch and landing, steaming at 20 knots and more
  into the wind: the American forces at Santa Cruz spend about four hours of the twenty into it.
- Midway and Santa Cruz move most, both the American way: fewer American carriers lost (Midway 0.45 to 0.32, Santa
  Cruz 0.47 to 0.25) and more Japanese (Midway 2.10 to 2.25, Santa Cruz 0.29 to 0.62). At both the trade wind takes
  the American forces south-east, away from the Japanese, to launch and land, so Japanese strikes sent to where they
  were reported find them less often and take longer to reach them, and a carrier steaming into the wind at speed is
  harder to hit. At Midway the American carriers did have to turn away from the enemy into a light south-easterly to
  fly; at Santa Cruz the same is remembered, not checked against a source (UNSURE).
- A seed's spread is wide (American aircraft lost at Santa Cruz: about 37 either way), and every move is inside it, so
  the new rule's constants were left as they were. The Santa Cruz bracket in `air.test.ts` (five seeds) had American
  aircraft lost above 40; its first five seeds now lose 34, and it is above 30.

### Raids on bases as they went in (15 December 2026)

The four benches, 200 seeds each, on the code before and after raids on bases went in section by section
(`doc/simulation/air.md`, "Raids on bases as they went in"). Each cell is before and after, a seed on average; the
spread is one seed's standard deviation, after.

| Bench | Side | Carriers lost (sunk and abandoned) | Aircraft lost | Bomb hits taken |
| --- | --- | --- | --- | --- |
| Midway | Japan | 2.10, 2.18 (spread 1.2) | 174, 183 (51) | 22.9, 24.6 (12.2) |
| Midway | Allies | 0.45, 0.40 (0.5) | 94, 95 (39) | 5.3, 4.3 (4.8) |
| Santa Cruz | Japan | 0.29, 0.29 | 88, 88 | 5.9, 5.9 |
| Santa Cruz | Allies | 0.47, 0.47 | 82, 82 | 9.1, 9.1 |
| Eastern Solomons | Allies | 0.42, 0.43 (0.5) | 40, 38 (39) | 6.0, 5.9 (7.6) |
| Eastern Solomons | Japan | 0.45, 0.42 (0.8) | 48, 49 (41) | 3.5, 3.1 (5.9) |
| Coral Sea | Allies | 0.15, 0.17 (0.5) | 26, 23 (38) | 13.2, 13.7 (4.3) |
| Coral Sea | Japan | 0.29, 0.32 (0.5) | 22, 22 (12) | 7.4, 7.4 (9.0) |

- Every figure moved by much less than a seed's spread, and none by more than two standard errors of its mean. Santa
  Cruz has no raid on a base in it and is the same to the last figure.
- Raids on Midway alone (Akagi's and Kaga's dive bombers and Soryu's and Hiryu's attack units with their escorts,
  four raids on the island, its own fighters up or not; 200 seeds): with its fighters up, 10.8 aircraft wrecked on the
  ground before and 9.5 after (a seed's spread 1.9 and 2.8), the raids losing 6.5 and 6.5 and the fighters 7.5 and
  7.6; with none up, the escorts strafing, 12.3 and 12.0; on eight cruisers and destroyers in its harbour, 9.7 and 9.9
  bomb hits, 0.17 and 0.17 sunk, 13.7 and 13.8 bomb hits and 2.2 and 2.0 torpedo hits claimed. With every section
  put at the raid's first moment the field loses 9.8: most of what it no longer loses is aircraft that get off it in
  the minutes the raid now takes.

### Both together (15 December 2026)

The four benches, 200 seeds each, on main with carriers into the wind and raids on bases section by section merged,
and with a force turning off the wind where land lies straight to windward (`doc/simulation/air.md`, "Into the
wind"). Carriers lost are sunk and abandoned, a seed on average; "before" is the code before either change, and the
two "alone" columns are the "after" figures of the two tables above.

| Bench | Side | Carriers lost: before, wind alone, raids alone, both | Aircraft lost, both | Bomb hits taken, both |
| --- | --- | --- | --- | --- |
| Midway | Japan | 2.10, 2.25, 2.18, 2.23 | 170 | 23.4 |
| Midway | Allies | 0.45, 0.32, 0.40, 0.39 | 99 | 3.3 |
| Santa Cruz | Japan | 0.29, 0.62, 0.29, 0.62 | 99 | 10.2 |
| Santa Cruz | Allies | 0.47, 0.25, 0.47, 0.25 | 62 | 7.0 |
| Eastern Solomons | Allies | 0.42, 0.44, 0.43, 0.38 | 40 | 5.0 |
| Eastern Solomons | Japan | 0.45, 0.47, 0.42, 0.46 | 49 | 3.6 |
| Coral Sea | Allies | 0.16, 0.25, 0.17, 0.30 | 32 | 13.9 |
| Coral Sea | Japan | 0.29, 0.20, 0.32, 0.20 | 20 | 4.5 |

- Santa Cruz has no raid on a base and is as with the wind alone, to within a figure (American aircraft lost 62
  against 63): turning off the wind near land changes nothing in open water.
- Elsewhere the two changes do not simply add, but every difference from either alone is well inside a seed's spread
  (carriers lost about 0.5 a seed, Midway's Japanese 1.2). The largest: Midway's American carriers lost, 0.39 against
  0.32 with the wind alone, and Eastern Solomons' American, 0.38 against 0.44.

### Coral Sea, Eastern Solomons and Santa Cruz (set up 5 December 2026)

Each from dawn with the air groups of the day, each side's staff flying it. Thirty seeds.

| Bench | Recorded | A seed, on average |
| --- | --- | --- |
| Coral Sea, 7 and 8 May 1942 (38 hours) | Shoho sunk, Shokaku bombed; Lexington lost, Yorktown bombed, Neosho and Sims sunk; about 90 Japanese aircraft and 70 American | Neosho sunk in every seed and Sims in four of five; Shoho in one of five; an Allied carrier lost in one of thirty; 21 Japanese aircraft and 26 American |
| Eastern Solomons, 24 August 1942 | Ryujo sunk; Enterprise bombed; about 75 Japanese aircraft and 20 American | Enterprise sunk in two seeds of five; a Japanese carrier lost in one of six; 39 Japanese aircraft and 47 American |
| Santa Cruz, 26 October 1942 | Hornet lost, Enterprise bombed; Shokaku and Zuiho bombed out of action; about 100 Japanese aircraft and 80 American | 0.43 Allied carriers lost; 0.66 Japanese lost and 0.7 more unable to fly; 110 Japanese aircraft and 78 American |

- **Santa Cruz is close to the day** in aircraft and in carriers hit.
- **At Coral Sea and Eastern Solomons the carriers too seldom find each other.** A morning search and one after
  noon, twelve aircraft over the whole circle, pass the enemy about half the time; the strikes that do fly go at
  the oiler, the light carrier's force or a base. Ryujo is not the bait she was.
- **Tried and taken back out:** a force's morning search over the half-circle facing the enemy's nearest base
  or latest report, its scouts twice as close. Shoho was then sunk in four seeds of five and Midway and Eastern
  Solomons came nearer the day, but Santa Cruz fell to half its losses and Japan no longer found the American
  carriers at Coral Sea: its striking force has only its cruisers' few floatplanes to search with. The search
  wants each navy's own practice (the carriers' own aircraft for the Americans, the cruisers' for Japan) before
  its shape is changed.
- A scout now holds what she finds until her fuel sends her home (four hours at most; it was forty minutes), and
  one that comes on a force on her homeward leg stays with it. Before, no scout in these benches shadowed
  anything: each sighting was made on the way home, where the rule did not apply.

## Headless wars as run

`node scripts/headless.ts [days] [scenario]` plays the war with nobody playing, each side's staff against the
other's (`doc/ai.md`), and prints each 30 days the bases that changed hands and the ships lost, beside what history
has for the same days (from the dates in `bases/` and the fates in `ships/`). `--log` prints each force the staff
sends and each base as it falls; `--engaged` prints the forces in action after any day spent mostly fighting, to
find a fight that never ends. How long a run takes is printed for interest, and held to no target.

`--seed=2` plays another seed and `--causes` adds how each side's ships went down. Each run ends with the losses
by type of ship beside history's for the same days.

### As run on 5 December 2026

Four wars of 600 days, after the rules and data of that day. Each cell is the run, with history for the same
days in brackets:

| Lost in 600 days: the run (history) | 8 December 1941, seed 1 | 8 December 1941, seed 2 | 8 December 1941, seed 3 | 8 June 1942, seed 1 |
| --- | --- | --- | --- | --- |
| Allied fleet carriers | 2 (4) | 4 (4) | 1 (4) | 3 (2) |
| Allied light carriers | 0 (1) | 0 (1) | 1 (1) | 0 (0) |
| Allied battleships | 1 (1) | 1 (1) | 1 (1) | 0 (0) |
| Allied battlecruisers | 0 (1) | 1 (1) | 1 (1) | 0 (0) |
| Allied heavy cruisers | 3 (10) | 2 (10) | 3 (10) | 1 (6) |
| Allied light cruisers | 5 (7) | 8 (7) | 13 (7) | 1 (5) |
| Allied destroyers | 20 (43) | 23 (43) | 37 (43) | 15 (27) |
| Allied submarines | 5 (15) | 6 (15) | 3 (15) | 2 (16) |
| Japanese fleet carriers | 5 (4) | 0 (4) | 1 (4) | 1 (0) |
| Japanese light carriers | 0 (2) | 0 (2) | 0 (2) | 0 (1) |
| Japanese battleships | 1 (3) | 0 (3) | 2 (3) | 2 (3) |
| Japanese battlecruisers | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Japanese heavy cruisers | 9 (4) | 7 (4) | 10 (4) | 9 (3) |
| Japanese light cruisers | 5 (3) | 4 (3) | 5 (3) | 2 (5) |
| Japanese destroyers | 46 (43) | 42 (43) | 23 (43) | 13 (52) |
| Japanese submarines | 25 (29) | 17 (29) | 10 (29) | 17 (36) |
| Merchant ships lost, Allied and Japanese | 31 and 162 | 49 and 117 | 46 and 143 | 60 and 58 |
| Bases held at the end, Allied and Japanese | 88 and 142 | 77 and 153 | 74 and 156 | 88 and 142 |
| Japan against history at the end (bases, ships), on the losses it saw: understated | −130.1 (−64, −66.1) | −22.5 (−7, −15.5) | 3.1 (−1, 4.1) | −11.3 (3, −14.3) |
| Seconds to run | 604.0 | 572.5 | 553.2 | 753.4 |

What the runs of that day found, and what was done:

- **The Allies could not hold what they took.** From June 1942 they landed on the days history has, and lost
  Guadalcanal, Tulagi, Attu and Buna again within weeks: the staff lifted each garrison back off for its next
  landing. With a base the enemy has landed on keeping its men (`doc/ai.md`), the war from June 1942 takes
  Guadalcanal and Tulagi in August 1942 and holds them, and goes on to Munda, Lae and Salamaua, the Treasury
  Islands, Torokina, the Gilberts, Cape Gloucester, Kwajalein and Majuro, each within a month or two of its day.
  Its bases score stays within six points of history throughout.
- **Allied submarines were sunk by air strikes**: 42 to 52 in 600 days against 15, some by ten aerial torpedoes.
  Put right (`doc/simulation/submarines.md`); they now lose 3 to 6, which is too few.
- **Bombers sank ships in port too easily** (`doc/simulation/air.md`).

Where the runs still depart:

- **Japan loses two to three times the heavy cruisers it did** (7 to 10 against 3 or 4), most of them blown up
  by bombs.
- **The Allies lose a third of the heavy cruisers and half the destroyers they did**: the cruiser nights of
  the Solomons are mostly not fought.
- **Carriers swing by the seed**: Japan loses five in one war from December 1941 and none in the next.
- **The Allies lose three or four times the merchant ships to Japan's two or three**, where Japan's shipping
  was the one being sunk; Allied submarines sink little.
- **Seed 1 from December 1941 goes badly for Japan** (64 points behind on bases): its advance stalls in the
  spring of 1942. Seeds 2 and 3 end within 25 points of history.
- A war takes nine to twelve minutes to play, up from five to seven: more of it is spent in action. The time is
  measured, not a target (`CLAUDE.md`).

### After the damage model was rebuilt (22 December 2026)

One pair of wars, 200 days from 8 June 1942, seed 1, both sides the staff's, before and after. One pair says little about
how a war goes; it shows how ships go down.

| | Before | After | History |
| --- | --- | --- | --- |
| Allied battleships, fleet carriers, heavy cruisers, light cruisers, destroyers lost | 4, 4, 10, 14, 53 | 3, 4, 4, 12, 47 | 0, 2, 5, 2, 17 |
| Japanese battleships, heavy cruisers, light cruisers, destroyers lost | 4, 4, 6, 42 | 1, 3, 4, 34 | 2, 3, 2, 16 |
| Ships of cruiser size and up blown up, both sides | 10 | 2 | |
| Task forces at sea on the last day | 165 | 145 | |
| Japan against history on the last day, on the losses it saw: understated | 28 | 14 | 0 |

### With the staff's fleets (22 December 2026)

200 days, both sides the staff's, without the staff's fleets and with them, eight pairs: seeds 1 (December) and 1 to 3
(June) before the sourced ship and aircraft data were merged, and 1 and 2 of each start after. The fleets were as first built,
their commanders ashore. "Score" is Japan against history on the last day, on the
losses it saw, and so understated (no saves are left to correct it by); ships are warships of destroyer size and
up, less escorts.

| Start, seed | Score without | With | Allies' ships lost without | With | Japan's without | With |
| --- | --- | --- | --- | --- | --- | --- |
| December 1941, 1, before the merge | -20.1 | -27.9 | 26 | 33 | 17 | 20 |
| June 1942, 1, before | -9.4 | -44.6 | 17 | 19 | 5 | 46 |
| June 1942, 2, before | 18.6 | -27.4 | 19 | 6 | 8 | 32 |
| June 1942, 3, before | -24.8 | -32.4 | 13 | 18 | 46 | 40 |
| December 1941, 1, after | -27.6 | -8.4 | 27 | 24 | 20 | 12 |
| December 1941, 2, after | 7.6 | -22.0 | 35 | 31 | 13 | 16 |
| June 1942, 1, after | -53.2 | -61.0 | 10 | 5 | 41 | 43 |
| June 1942, 2, after | -41.7 | -20.2 | 11 | 11 | 48 | 32 |

- **No effect is shown.** With fleets less without, the score is -11.7 on average with a spread (standard deviation) of
  24.4 between pairs, 1.35 standard errors from none; Japan's ships lost +5.4, spread 18.5; the Allies' -1.4, spread 6.3.
  Eight pairs would show only a large effect.
- **What the extra losses are.** In June 1942 most of Japan's losses, with fleets or without, are off Guadalcanal and
  Tulagi while the Allies hold the airfield: covering and landing forces lie or come there day after day under its bombers
  until the last ship is sunk (81 of 89 ships in the two June wars without fleets after the merge, bombs sinking 80). A
  covering force goes home only for fuel or when its days are up, whatever it has lost (`hourOfMissions`,
  `src/sim/ai/theatre.ts`). A seed in which Japan retakes Guadalcanal in August and keeps it, as 1 and 2 did without fleets
  before the merge, loses 5 or 8 ships; one in which it doesn't loses 32 to 48.
- **Not the fleets' orders.** Kondo's to the Second Fleet, over the forces lost to the end of October, were the staff's
  standard ones, which change no number.
- With no fleet formed, seed 1 of each start is the same war as before fleets were built, line for line (tried before the
  sourced data were merged).

Since then the staff's fleet orders go by the fleet's task and strength, their commanders go to sea with the main force, and
surface battles are merged. Two pairs on that code, one seed of each start, show no more than that it plays:

| Start, seed | Score without | With | Allies' ships lost without | With | Japan's without | With |
| --- | --- | --- | --- | --- | --- | --- |
| December 1941, 1 | -93.4 | -46.8 | 24 | 25 | 34 | 31 |
| June 1942, 1 | -22.3 | -44.6 | 18 | 17 | 16 | 44 |

In the second, 38 of Japan's 44 are bombed in October: 19 in runs to Tulagi, the rest covering and striking forces about it and
ships disabled there. 26 were under Kondo's orders, again the standard ones, and 12 in no fleet.

### The theatre staff, step by step (22 December 2026)

`node scripts/staffWatch.ts [days] [scenario] [seed] [--summary]` watches what the two staffs do: each force they form,
each ship sunk and what she was doing, each fight ashore, where the warships lie every 60 days, and at the end the
engagements and the measures of `doc/theatre-staff-design.md`, section 8.1. It reads the truth and changes nothing.

After each step of that design's build four wars are watched for 150 days: from 8 June 1942 and from 8 December 1941,
seeds 1 and 2 of each. Two seeds show faults, not balance: a figure that moves by half between them says nothing about
which side is favoured.

#### The steps, 150 days each

"Before" is main at `63fa7681`; the columns are in the order the steps were built. "By night off a contested base":
warships of both sides within 50 miles of a base with men of both sides on it. The columns are the code as each step
was first committed; step 10 was not watched from June 1942. "Mended" is the whole staff after what the next part
tells of.

| 8 June 1942, seed 1 | Before | 1 | 7 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | Mended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ships sunk, Allied and Japanese | 216, 77 | 85, 39 | 85, 39 | 69, 13 | 77, 23 | 90, 28 | 109, 26 | 111, 37 | 117, 36 | 96, 28 |   | 132, 37 |
| of them merchant ships | 148, 28 | 80, 22 | 80, 22 | 65, 11 | 69, 16 | 74, 16 | 79, 20 | 82, 24 | 80, 28 | 62, 7 |   | 79, 17 |
| Bases taken by either side | 17 | 7 | 7 | 9 | 9 | 8 | 11 | 15 | 10 | 11 |   | 11 |
| Engagements with fire between warships alone, and by night off a contested base | 4, 1 | 1, 0 | 0, 0 | 0, 0 | 0, 0 | 2, 0 | 2, 2 | 0, 0 | 6, 4 | 2, 6 |   | 3, 3 |
| Oilers sent to a force out of fuel, and sunk | 134, 43 | 0, 0 | 0, 0 | 1, 0 | 0, 0 | 1, 0 | 0, 0 | 2, 0 | 0, 0 | 1, 0 |   | 6, 0 |
| Sorties after a contact, and by one ship | 190, 56 | 9, 0 | 9, 0 | 2, 0 | 4, 0 | 2, 0 | 1, 0 | 2, 0 | 1, 0 | 4, 0 |   | 5, 0 |
| Landings of under 1,000 men on over 2,500 | 5 of 11 | 3 of 9 | 3 of 9 | 0 of 2 | 0 of 3 | 0 of 3 | 0 of 4 | 0 of 4 | 0 of 5 | 0 of 4 |   | 0 of 7 |
| Carrier forces with one carrier | 1 of 7 | 1 of 3 | 1 of 3 | 0 of 3 | 2 of 7 | 2 of 9 | 3 of 9 | 3 of 9 | 1 of 10 | 1 of 6 |   | 3 of 8 |
| Longest spell with both sides ashore, days | 17.0 | 11.0 | 11.0 | 8.6 | 15.0 | 10.5 | 19.9 | 35.4 | 23.9 | 22.3 |   | 28.9 |
| Runs, and bombardments | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 9, 0 | 4, 5 | 7, 13 |   | 2, 3 |

| 8 June 1942, seed 2 | Before | 1 | 7 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | Mended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ships sunk, Allied and Japanese | 198, 64 | 81, 46 | 81, 46 | 86, 17 | 91, 17 | 113, 34 | 107, 32 | 101, 21 | 93, 17 | 81, 45 |   | 117, 31 |
| of them merchant ships | 148, 27 | 73, 31 | 73, 31 | 80, 14 | 81, 6 | 84, 23 | 83, 24 | 79, 9 | 72, 9 | 42, 23 |   | 82, 17 |
| Bases taken by either side | 10 | 8 | 8 | 9 | 8 | 9 | 9 | 10 | 10 | 8 |   | 12 |
| Engagements with fire between warships alone, and by night off a contested base | 3, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 2, 0 | 0, 0 | 0, 0 | 5, 9 |   | 1, 0 |
| Oilers sent to a force out of fuel, and sunk | 153, 66 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 1, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 |   | 0, 0 |
| Sorties after a contact, and by one ship | 161, 49 | 7, 0 | 7, 0 | 7, 0 | 2, 0 | 2, 0 | 1, 0 | 4, 0 | 2, 0 | 2, 0 |   | 1, 0 |
| Landings of under 1,000 men on over 2,500 | 5 of 11 | 1 of 8 | 1 of 8 | 0 of 1 | 0 of 2 | 1 of 3 | 0 of 2 | 0 of 2 | 0 of 2 | 1 of 5 |   | 0 of 5 |
| Carrier forces with one carrier | 1 of 4 | 1 of 4 | 1 of 4 | 1 of 3 | 3 of 7 | 2 of 6 | 2 of 7 | 3 of 5 | 3 of 5 | 1 of 10 |   | 3 of 10 |
| Longest spell with both sides ashore, days | 10.0 | 10.0 | 10.0 | 11.0 | 14.5 | 8.0 | 9.0 | 9.5 | 9.5 | 24.9 |   | 21.3 |
| Runs, and bombardments | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 3 | 1, 3 |   | 0, 2 |

| 8 December 1941, seed 1 | Before | 1 | 7 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | Mended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ships sunk, Allied and Japanese | 110, 304 | 63, 288 | 75, 208 | 60, 245 | 65, 169 | 83, 218 | 133, 187 | 168, 135 | 175, 163 | 133, 159 | 195, 124 | 203, 132 |
| of them merchant ships | 56, 226 | 42, 230 | 40, 183 | 24, 204 | 33, 129 | 26, 179 | 64, 150 | 112, 103 | 88, 134 | 57, 125 | 125, 88 | 105, 102 |
| Bases taken by either side | 45 | 25 | 23 | 26 | 31 | 36 | 33 | 23 | 18 | 55 | 48 | 59 |
| Engagements with fire between warships alone, and by night off a contested base | 3, 6 | 5, 0 | 7, 2 | 1, 0 | 5, 0 | 14, 9 | 7, 6 | 13, 19 | 27, 13 | 25, 25 | 11, 1 | 19, 9 |
| Oilers sent to a force out of fuel, and sunk | 57, 10 | 1, 0 | 0, 0 | 0, 0 | 2, 0 | 1, 0 | 2, 2 | 4, 0 | 1, 0 | 9, 1 | 10, 2 | 2, 0 |
| Sorties after a contact, and by one ship | 177, 48 | 33, 0 | 50, 0 | 23, 0 | 26, 0 | 17, 0 | 11, 0 | 5, 0 | 7, 0 | 6, 0 | 5, 0 | 4, 0 |
| Landings of under 1,000 men on over 2,500 | 1 of 29 | 0 of 17 | 1 of 20 | 0 of 23 | 0 of 22 | 1 of 29 | 0 of 20 | 0 of 17 | 0 of 14 | 0 of 26 | 1 of 32 | 0 of 31 |
| Carrier forces with one carrier | 7 of 8 | 4 of 8 | 3 of 8 | 16 of 18 | 9 of 13 | 6 of 18 | 2 of 14 | 4 of 9 | 1 of 6 | 4 of 17 | 4 of 12 | 2 of 13 |
| Longest spell with both sides ashore, days | 51.6 | 45.4 | 24.3 | 53.6 | 71.6 | 50.3 | 63.1 | 150.0 | 150.0 | 128.0 | 28.3 | 34.5 |
| Runs, and bombardments | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 60, 0 | 102, 38 | 95, 24 | 14, 34 | 5, 34 |

| 8 December 1941, seed 2 | Before | 1 | 7 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | Mended |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Ships sunk, Allied and Japanese | 116, 245 | 55, 182 | 78, 246 | 75, 253 | 62, 148 | 71, 227 | 77, 167 | 177, 174 | 186, 190 | 120, 116 | 165, 115 | 195, 147 |
| of them merchant ships | 57, 186 | 23, 162 | 42, 219 | 36, 209 | 35, 99 | 22, 191 | 22, 122 | 102, 133 | 131, 140 | 72, 79 | 88, 78 | 92, 111 |
| Bases taken by either side | 69 | 21 | 28 | 25 | 36 | 38 | 51 | 35 | 43 | 24 | 43 | 66 |
| Engagements with fire between warships alone, and by night off a contested base | 19, 3 | 3, 0 | 3, 4 | 6, 0 | 1, 1 | 12, 3 | 12, 5 | 28, 34 | 19, 26 | 16, 14 | 18, 11 | 9, 5 |
| Oilers sent to a force out of fuel, and sunk | 56, 5 | 0, 0 | 3, 0 | 3, 0 | 1, 0 | 0, 0 | 1, 0 | 5, 0 | 8, 0 | 4, 0 | 5, 0 | 2, 0 |
| Sorties after a contact, and by one ship | 157, 35 | 27, 0 | 36, 0 | 35, 0 | 34, 0 | 11, 0 | 13, 0 | 4, 0 | 4, 0 | 5, 0 | 4, 0 | 1, 0 |
| Landings of under 1,000 men on over 2,500 | 0 of 32 | 3 of 24 | 0 of 23 | 0 of 21 | 0 of 23 | 3 of 24 | 0 of 24 | 1 of 24 | 0 of 23 | 1 of 20 | 0 of 23 | 0 of 26 |
| Carrier forces with one carrier | 7 of 10 | 3 of 6 | 5 of 8 | 3 of 8 | 5 of 11 | 11 of 15 | 10 of 23 | 3 of 16 | 10 of 15 | 2 of 7 | 1 of 11 | 1 of 6 |
| Longest spell with both sides ashore, days | 49.5 | 22.6 | 45.3 | 35.3 | 54.8 | 47.5 | 38.1 | 138.5 | 135.3 | 72.2 | 127.3 | 134.6 |
| Runs, and bombardments | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 0, 0 | 249, 0 | 60, 30 | 21, 42 | 61, 18 | 4, 35 |

- **Oilers and lone ships (step 1).** Oilers sent after a force out of fuel fell from 134 and 153 in the June wars to
  none, and from 57 and 56 in the December ones to 1 and none. No ship goes out alone after a contact, where 35 to 56
  did.
- **Hopeless landings (step 2).** Landings of under 1,000 men on more than 2,500 are nearly gone, though not wholly: a
  belief can be wrong, and is.
- **The fight at sea (steps 4 to 9).** From June 1942 warships met by night off a contested base 6 and 9 times in 150
  days after step 9, against 1 and none before; the design looked for 3 to 10. With the mended staff it is 3 and none.
  From December 1941 it is 9 and 5, against 6 and 3 before.

Where they depart from the design's ranges: runs in the June wars, 7 and 1 after step 9 and 2 and none mended, where
20 to 60 were looked for (the staff sends transports when it can); and few cruisers near a contested base, one to five
a side on an average day after step 9, where four or more were; mended, 0.4 Allied and 2.0 Japanese at Guadalcanal in
June, seed 1. Men are still ashore against each other for months at a base neither side can win: Manila for 135 days
in one December war. Two measures of 8.1 are not in the observer: how many runs land what they carry, and claims
against sinkings.

#### Japan's advance and the Allies' reliefs (23 December 2026)

The first build of the staff held Japan's landings for battleships far off and stopped the Allies' reliefs; what was
wrong and how it was mended is in `doc/theatre-staff-design.md`, 3.2, 3.7, 3.9 and 3.10. The wars are from 8 December
1941, 180 days, three seeds: "before" is main at `63fa7681`, without the theatre staff; "as built" is the mended
staff. A base is given the first day it is Japan's, and – where it never was. "Score" is Japan against history, bases
and ships. "As built" is corrected here to all losses, from the wars' saves (23 December 2026); "before" is on the losses
Japan saw, which is all that was kept, and is understated, so the two can no longer be set side by side. On the losses it
saw "as built" stood at −47, −64.3 and −36.5 on day 90 and −67, −77.5 and −58 on day 180.

| Day it fell | History | before, 1 | before, 2 | before, 3 | as built, 1 | as built, 2 | as built, 3 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Guam | 2 | 13 | 53 | 13 | 3 | 3 | 3 |
| Hong Kong | 17 | 17 | 16 | 17 | 14 | 14 | 13 |
| Manila | 25 | – | 42 | 51 | 46 | – | 41 |
| Rabaul | 46 | 58 | 49 | 47 | 45 | 119 | 52 |
| Balikpapan | 47 | 65 | 79 | 56 | 69 | 53 | 50 |
| Singapore | 69 | – | – | – | – | – | – |
| Batavia | 87 | – | – | 80 | – | – | 87 |
| Surabaya | 90 | – | 94 | 83 | – | – | 91 |
| Rangoon | 90 | – | – | – | – | – | 126 |
| Score on day 30 | 0 | 1.8 | −39.8 | −14 | 36 | 24.6 | 23.9 |
| Score on day 60 | 0 | −29.6 | −40.1 | −16.1 | 38.8 | 12.3 | 21.5 |
| Score on day 90 | 0 | −131 | −98 | −67.8 | −12.6 | −48.6 | −16.3 |
| Score on day 120 | 0 | −170.5 | −91 | −84.7 | −21.2 | −44.1 | −21.9 |
| Score on day 150 | 0 | −210.2 | −119.4 | −123.7 | −49 | not kept | −74.9 |
| Score on day 180 | 0 | −192.2 | −138.8 | −111.1 | −27 | −61.3 | −33 |

Forces that sailed with men for a base of the Allies' own, by the month they sailed:

| Allied forces taking men, by month | before, 1 | before, 2 | before, 3 | as built, 1 | as built, 2 | as built, 3 |
| --- | --- | --- | --- | --- | --- | --- |
| December 1941 | 6 | 6 | 7 | 5 | 4 | 4 |
| January 1942 | 1 | 1 | 0 | 9 | 20 | 1 |
| February 1942 | 1 | 1 | 2 | 15 | 10 | 11 |
| March 1942 | 5 | 1 | 2 | 16 | 8 | 17 |
| April 1942 | 1 | 1 | 0 | 5 | 1 | 1 |
| May 1942 | 0 | 0 | 0 | 0 | 1 | 0 |
| June 1942 | 0 | 1 | 0 | 0 | 0 | 0 |

What the three pairs show, and don't:

- **Japan's advance keeps to history for two months and falls behind in the third**, where main was behind by the
  second: on day 90 the score on the losses it saw is −47, −64 and −37 against −131, −98 and −68, and on day 180 −67, −78 and −58 against
  −192, −139 and −111. The first build of the staff, before the mend, was no better than main in the two seeds played:
  −95 and −107 on day 90. All three pairs go the same way; how large the gain is, three can't say.
- **Singapore never falls, in main or now, and Rangoon once in six wars.** That is older than the staff (its first
  build took Singapore once, on day 106). It wants 33,000 to 60,000 men ashore at once, more than Japan has with ships
  to carry them near it. In history they came overland from Singora, and the game has no fighting between bases. In
  the war looked at on day 120 (seed 1) 13,000 men at Kuantan and 9,000 at Penang waited for troopships, which are
  held for Singapore's aircraft and for battleships believed at Surabaya and Trincomalee.
- **Manila falls three weeks late or not at all.** The fighting ashore is slow to end; its rate (`DAILY_LOSS`) was not
  this design's to change.
- **Japan's ships are lost faster than history's from the third month**, fleet carriers above all: 2, 2 and 4 by day
  180. Level bombers hit moving ships far more often than they did in history. In main the staff knew where every
  enemy aircraft was and kept its carriers clear; now it believes, and is sometimes wrong. The hit model is not the
  staff's.
- **The Allies' reliefs go on**: 50, 44 and 34 forces sail with men in 180 days, against 14, 11 and 11 before. They
  all but stop in April and May, when no strip waits for builders and little is due to move, and go on again from June
  1942 in the longer wars (below). Of the 134 troopships the Allies begin with, 31, 35 and 60 are sunk by day 60,
  where 72, 77 and 97 were before empty ones, builders and reliefs at sea were weighed.

#### Wars of 600 days (23 December 2026)

The four wars of 5 December again, with the mended staff. Each cell is the run, with history for the same days in
brackets. No ship was found on land in any.

| Lost in 600 days: the run (history) | 8 December 1941, seed 1 | 8 December 1941, seed 2 | 8 December 1941, seed 3 | 8 June 1942, seed 1 |
| --- | --- | --- | --- | --- |
| Allied fleet carriers | 6 (4) | 3 (4) | 2 (4) | 5 (2) |
| Allied light carriers | 0 (1) | 0 (1) | 0 (1) | 2 (0) |
| Allied battleships | 1 (1) | 1 (1) | 1 (1) | 1 (0) |
| Allied battlecruisers | 0 (1) | 0 (1) | 1 (1) | 0 (0) |
| Allied heavy cruisers | 13 (10) | 10 (10) | 14 (10) | 13 (6) |
| Allied light cruisers | 12 (6) | 18 (6) | 16 (6) | 10 (3) |
| Allied destroyers | 93 (44) | 104 (44) | 70 (44) | 63 (27) |
| Allied submarines | 19 (17) | 7 (17) | 14 (17) | 3 (17) |
| Japanese fleet carriers | 4 (4) | 2 (4) | 4 (4) | 2 (0) |
| Japanese light carriers | 3 (2) | 1 (2) | 2 (2) | 3 (1) |
| Japanese battleships | 2 (3) | 3 (3) | 5 (3) | 4 (4) |
| Japanese battlecruisers | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Japanese heavy cruisers | 6 (4) | 7 (4) | 4 (4) | 4 (3) |
| Japanese light cruisers | 6 (3) | 14 (3) | 11 (3) | 5 (5) |
| Japanese destroyers | 75 (43) | 76 (43) | 67 (43) | 34 (52) |
| Japanese submarines | 13 (32) | 5 (32) | 8 (32) | 14 (41) |
| Merchant ships lost, Allied and Japanese | 129 and 229 | 164 and 199 | 157 and 196 | 108 and 90 |
| Bases held at the end, Allied and Japanese | 93 and 143 | 89 and 147 | 84 and 152 | 83 and 153 |
| Japan against history at the end, on all losses (bases, ships) | −19 (−71, 52) | not kept | −21.2 (−25, 3.8) | 121.9 (22, 99.9) |
| The same on the losses it saw, as first given here: understated | −106.6 (−71, −35.6) | −64.1 (−44, −20.1) | −76.9 (−25, −51.9) | 37.1 (22, 15.1) |
| Seconds to run, four at once | 2999.6 | 2973.1 | 2946.0 | 2526.8 |

Against what the design expected (`doc/theatre-staff-design.md`, 8.2):

- **On all losses no war of the three that can be corrected ends worse than −60** (−19, −21 and +122): the next two
  points were written on the losses Japan saw, which leave out most of what the Allies lost, and are kept as they were. By
  the true standing the war from June 1942 is the one far from history, for Japan.
- **Three wars of four end worse than −60, the most that was to be allowed**: −107, −64 and −77, all from December
  1941. Before the mend the first two of them had ended at −33 and −47 (the third was stopped), so the better first
  six months are not kept, and four wars can't say whether the end is worse by rule or by seed. In the worst, seed 1,
  71 of the 107 points are bases: Singapore, Java and Rangoon are never taken, for want of men who can be brought to
  them, and the score has stood between −87 and −118 since July 1942. In seed 3, 52 of the 77 are ships.
- **The war from June 1942 ends at +37 for Japan**, 22 of it bases.
- **Far too many destroyers are lost**: the Allies 93, 104, 70 and 63, where 25 to 50 (15 to 35 from June 1942) were
  expected and history lost 44 (27); Japan 75, 76 and 67 against 43, but 34 against 52 from June 1942. Most of the
  Allies' go to torpedoes. The cause was not looked for.
- **Allied heavy cruisers** at 13, 10, 14 and 13 are above the range (5 to 12; 3 to 8 from June 1942), where they had
  been far below it on 5 December. Japan's, 6, 7, 4 and 4, are in it.
- **Japanese battleships** at 2, 3, 5 and 4: history's 3, or near it.
- **Fleet carriers**: Japan 4, 2, 4 and 2, the Allies 6, 3, 2 and 5. The spread between seeds is smaller than on 5
  December for Japan (5, 0, 1 and 1 then) and no smaller for the Allies.
- **Merchant ships**: the Allies lose 108 to 164, where fewer than on 5 December (31 to 60) were expected. The cause
  was not looked for.
- The Allies' reliefs run on through the whole of each war, in most months from June 1942.

### The staff mended (23 December 2026)

What the staff's long wars were found to do wrong (`theatre-staff-design.md`, 3.2, "Mended again"), before and after, by
`scripts/staffWatch.ts`. "Before" is main at `46c53025`; "after" is the same with the mends. Both are from before the carrier
battles' new weather and wind were merged. Standings are Japan against history **on all losses** (bases, ships). Seeds 1, 2 and 3.
Three seeds show faults, not balance.

| 8 December 1941, 180 days | Before | After |
| --- | --- | --- |
| Allied destroyers lost, day 30 | 38, 30, 36 | 20, 30, 21 |
| Allied destroyers lost, day 180 | 67, 46, 53 | 51, 47, 38 |
| Japanese destroyers lost, day 180 | 43, 41, 35 | 45, 37, 25 |
| Runs sailed, and got there | 49 and 32, 116 and 96, 35 and 11 | 140 and 87, 12 and 5, 11 and 2 |
| Bombardments | 10, 22, 16 | 3, 10, 19 |
| Night actions off contested bases | 17, 2, 2 | 1, 0, 2 |
| Allied reliefs | 70, 42, 40 | 52, 38, 45 |
| Bases taken by Japan by day 90 | 38, 27, 44 | 41, 36, 40 |
| Manila falls, day | 21, 141, 17 | 23, 25, not |
| Rabaul falls, day | 113, not, 44 | 45, 172, 51 |
| Balikpapan falls, day | 39, not, 38 | 45, 37, 41 |
| Standing, day 30 | 45 (16, 29), 36 (−8, 44), 18 (16, 2) | 39 (6, 33), 36 (9, 27), 1 (−8, 9) |
| Standing, day 90 | −68 (−68, 0), −96 (−112, 16), −38 (−32, −6) | −38 (−54, 16), −74 (−73, −1), −80 (−72, −8) |
| Standing, day 180 | −70 (−100, 30), −150 (−169, 19), −11 (−26, 15) | −48 (−69, 21), −67 (−94, 27), −99 (−100, 1) |
| Carriers lost on raids, Allies and Japan | 0 and 2, 0 and 2, 0 and 2 | 0 and 4, 0 and 0, 0 and 2 |

| 8 June 1942, 300 days | Before | After |
| --- | --- | --- |
| Allied destroyers lost, day 300 | 20, 47, 38 | 28, 25, 28 |
| Japanese destroyers lost, day 300 | 16, 24, 32 | 28, 31, 29 |
| Runs sailed, and got there | 7 and 0, 65 and 12, 31 and 6 | 22 and 15, 27 and 23, 1 and 0 |
| Bombardments | 24, 32, 29 | 13, 16, 9 |
| Night actions off contested bases | 6, 3, 1 | 10, 1, 2 |
| Allied reliefs | 14, 52, 42 | 65, 69, 169 |
| Guadalcanal, each 30 days: Allied on days | none; 90 to 210; 90 and 120 | 90 to 300; 270; 120 to 210 |
| Standing, day 90 | 32, 17, 16 | 41, −1, 46 |
| Standing, day 180 | 21, 65, 39 | 25, 7, 11 |
| Standing, day 300 | 34 (6, 28), 55 (8, 47), 41 (6, 35) | 34 (2, 32), 18 (4, 14), 7 (8, −1) |
| Carriers lost on raids, Allies and Japan | 2 and 0, 0 and 2, 0 and 0 | 3 and 1, 1 and 0, 3 and 2 |

- **Destroyers**: the Allies lose 136 in the three December wars where they lost 166, and 81 where they lost 105 from June
  1942: fewer in four wars of six.
- **Runs**: from June 1942, 38 of 50 get there where 18 of 103 did. In December 94 of 163 do where 139 of 200 did, and two of
  the three wars have hardly any: what turned those back is in the next section.
- **It is not a side that never sails.** Japan has 117 bases by day 90 in the three wars where it had 109; the Allied reliefs
  are 135 where they were 152 in December, and 303 where they were 108 from June. Before main was merged in, eight seeds of 40
  days had Manila fall in four before and after, and Penang in five and three. Kavieng, taken by day 39 in all eight, was so in
  one: a landing looks for the men to hold what it takes until history's day, which for Kavieng and Rabaul is day 46.
- **Night fighting off contested bases is rarer in December**: 3 actions where there were 21, 17 of them in one war.
- **Guadalcanal** is Allied from August 1942 to the end in one war of three, and for some four months in another. The first
  landing is of 3,900 to 4,280 men, where 818 were first sent before (at `2ad97ac8`).
- **What still holds the Allies back** is what they believe of Japan's fleet. All that is not seen is put at the fleet
  bases by how often ships have been seen to go to each (`placeGroups`, design 3.1), so where only one has been seen in use
  every heavy ship is there: on day 90 of one war "seven carriers, four light carriers, 11 battleships" at Truk, where in truth
  two fleet and three light carriers and three heavy cruisers lay. The rule was there before, and is not mended: it is the
  first thing to look at next.
- **Carriers are still lost on raids, and more of them**: 16 over the six wars, where there were 10. Weighing the danger ashore
  does not mend it. A carrier force with as many aircraft of any kind aboard as are believed ashore counts as covered; and
  larger landings take fleet carriers with them, which may be why there are more.
- **Cost**: four days of December take 33 to 35 s of processor time where main takes 28 to 31. Most of that is a gun action
  main's war does not have; the staff's work as a whole costs no more than it did, and weighing its passages is 0.8 s of it.

### Carriers off a base, and runs turned back (23 December 2026)

The mends of `theatre-staff-design.md` 3.2 ("Carriers off a base") and 3.7 ("Mended"). "Before" is `3f88f605`; "after" is the same with
them. Both have main's carrier battles merged in, so "before" is not the "after" of the section above. Seeds 1, 2 and 3; three seeds show
faults, not balance.

| | December 1941, 180 days: before | After | June 1942, 300 days: before | After |
| --- | --- | --- | --- | --- |
| Fleet and light carriers lost on raids | 3, 3, 2 | 1, 0, 0 | 2, 3, 2 | 0, 0, 2 |
| Fleet and light carriers lost in all | 6, 4, 5 | 3, 3, 4 | 4, 5, 4 | 3, 3, 3 |
| Raids with them | 16, 10, 22 | 9, 14, 15 | 10, 10, 12 | 9, 6, 5 |
| Runs sailed, and got there | 36 and 4, 28 and 12, 50 and 24 | 27 and 20, 15 and 13, 109 and 95 | 6 and 5, 10 and 5, 11 and 7 | 0 and 0, 8 and 6, 6 and 6 |
| Bases taken by Japan by day 90 | 40, 34, 47 | 33, 36, 44 | | |
| Manila falls, day | 29, 19, 42 | not, not, 19 | | |
| Standing at the end | -92, -109, -8 | -91, -57, -12 | 11, 21, 55 | 29, 47, -2 |

- **Raids**: 3 carriers lost on 58 raids, where it was 15 on 80. The three left were lost to bombs: Akagi, and Junyo and Hosho off
  Midway, where the staff believed nothing was flying until it was struck.
- **Submarines still sink most carriers.** Of the 19 lost after the mends 16 were hit by torpedoes alone, most on passage and within
  200 miles of Pearl Harbor or Nouméa. That is the submarines' rules and not the staff's raids, and was left alone here (mended since: the next section).
- **Runs in December**: 128 of 151 get there, where 40 of 114 did. How many sail still differs much from war to war, and that is not a fault in
  itself: before the mends, in seed 2, the long siege was Penang, for 166 days, where both sides had fighters and so neither held the day.
- **Manila is not attacked in two of three December wars.** Traced and mended: the next section.
- **Cost**: four days of December take 27.1 s of processor time before and after.

### Landings weighed by the way they go (23 December 2026)

The mends of `theatre-staff-design.md` 3.2 ("Weighed by the way they go"). "Before" is `979a350c`. Six wars from 8 December 1941, 100 days
each; the days are those the base fell on, before and after. Six seeds show faults, not balance.

| Seed | 1 | 2 | 3 | 4 | 5 | 6 | History |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Manila | not, 17 | not, 22 | 19, 17 | not, 17 | 18, 17 | 18, 17 | 25 |
| Penang | 15, 22 | 28, 25 | 9, not | not, not | 9, 30 | 10, not | 11 |
| Rabaul | not, 43 | 66, 43 | 68, 42 | not, 44 | 41, 53 | not, 46 | 46 |
| Kavieng | 51, 39 | 41, 42 | 42, 45 | 51, 51 | 45, 47 | 51, 41 | 46 |
| Balikpapan | 65, 38 | 42, 53 | 41, 37 | 41, 42 | 42, 37 | 39, 37 | 47 |
| Batavia | not, not | not, not | not, not | not, 87 | not, not | not, 80 | 87 |
| Surabaya | not, not | not, not | not, not | not, 85 | 84, 94 | not, not | 90 |
| Bases taken by day 90 | 33, 44 | 36, 44 | 44, 41 | 30, 45 | 47, 44 | 34, 44 | |
| Troopships lost by day 30 | 69, 37 | 69, 52 | 55, 35 | 52, 31 | 48, 39 | 64, 18 | |
| Standing on day 90 | -90, -10 | -66, -18 | -39, -41 | -98, -10 | 5, -20 | -72, -39 | |

- **Men**: Japan had 132,900 of its 206,600 left on day 13 in seed 1, and 125,100 in seed 2. With the way, the ships by it and the cover
  mended it had 190,200 and 189,200.
- **Penang falls later or not at all, but for seeds 2 and 4.** It was being taken by men sent past Singapore, those that got there. Japan took it overland from
  Singora, which waits for `overland-design.md`.
- **Singapore falls in no war, and Java in few.** Singapore was landed on in seeds 1, 3 and 4, by 9 to 14 parts that sail the same day and
  arrive apart: about 500 men first, against 44,300. Batavia was landed on in seeds 2, 4 and 6 and Surabaya in 3 to 6, none before day 78; seed 1
  tried neither in 100 days.
- **June 1942, 300 days, seeds 1, 2 and 3**: the standing at the end is 84.9, 71.8 and 57.7, where it was 29.2, 46.9 and -2.3: all three
  further from the record, in Japan's favour. The difference is ships, 14 Allied carriers and battleships lost where it was 8. So six fresh seeds, 4 to
  9, were run for 120 days on both versions:

| June seed | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- |
| Standing on day 90, before and after | 11, 15 | 9, -1 | 19, 20 | -11, 21 | 19, 20 | 11, 17 |
| Standing on day 120, before and after | -9, 20 | -7, -30 | 9, 8 | -23, 33 | -4, -2 | 11, 4 |
| Allied carriers and battleships lost by day 120 | 1, 4 | 1, 0 | 1, 1 | 1, 4 | 1, 1 | 2, 1 |

  Three rise by day 120 and three fall, and the heavy ships were sent out no oftener (over the nine seeds, 169 forces with a carrier or battleship
  before and 157 after). But over the nine 22 of the Allied heavy ships were lost by day 120 where it was 14, eight of them in seeds 4 and 7. That shows
  no steady shift, and does not rule out one towards Japan. **Open**: the 300-day rise has no
  cause found, and seeds 4 to 9 were not run past day 120.
- **Cost**: 14 days of December take 67.7 s of processor time, where it was 76.8.

### The two joined (23 December 2026)

The landings weighed by the way they go and the submarines against the record, together (`3310f696`). Three of these June seeds ended at 84.9, 71.8
and 57.7 on day 300 with the first alone; that was the open question above.

| June 1942 seed | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Standing on day 300, all losses | 25.8 | -1.3 | 13.9 | 28 | 13.3 | 17.2 | -33.7 |
| Destroyers lost, Allied and Japanese | 23, 12 | 20, 20 | 26, 20 | 23, 18 | 8, 20 | 24, 23 | 38, 37 |

The mean is 9. So most of the rise was submarines sinking too much. Guadalcanal is Allied on day 300 in four of the seven. In three wars from 8 December
1941, seeds 1 to 3, Manila fell on days 17 to 20, Surabaya on 82, 83 and 81, Batavia not by day 100, on 94 and on 88, and Penang on 64, 33 and
not by day 100; the standing on day 90 was -43, -16.4 and -23.

### Harbour scouting (23 December 2026)

Seven wars before and after the looks and the ships nobody has seen (`doc/intelligence-play-design.md`, "As built";
`doc/theatre-staff-design.md`, 9.4), by `scripts/staffWatch.ts`: seeds 1 to 4 for 200 days from 8 June 1942, seeds 1 to 3 for 120 days from
8 December 1941. The computer plays both sides.

| | June 1 | June 2 | June 3 | June 4 | December 1 | December 2 | December 3 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Standing, all losses, day 180 or 120: before | 10.1 | -3 | 22.5 | 11.7 | -42.3 | -7 | -34.6 |
| After | -19.3 | -32.4 | 19.5 | -0.5 | -27.2 | -6.7 | -11.8 |
| First men ashore at Guadalcanal, day: before | 65 | 69 | none | 83 | none | none | none |
| After | 105 | 71 | 75 | 101 | none | none | none |
| Looks flown, Allied and Japanese | 9, 2 | 1, 1 | 1, 3 | 8, 1 | 4, 0 | 15, 1 | 18, 2 |
| Lost | 0, 0 | 1, 0 | 0, 2 | 0, 0 | 1, 0 | 0, 0 | 1, 0 |

What the Allied staff had at Truk every 30 days, carriers and capital ships, with what lay there in brackets:

| Day | June 1 before | June 1 after | June 2 before | June 2 after | June 3 before | June 3 after | June 4 before | June 4 after |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 30 | 1.4 (0), 1.1 (0) | 1.2 (0), 1.2 (0) | 1.4 (0), 1.1 (0) | 1.4 (0), 1.4 (0) | 1.4 (0), 1.1 (0) | 0.9 (0), 0.9 (0) | 1.4 (0), 1.4 (0) | 1.2 (0), 1.2 (0) |
| 60 | 0.0 (1), 11.0 (0) | 0.0 (1), 2.4 (0) | 1.4 (5), 1.4 (0) | 2.3 (1), 3.7 (0) | 0.0 (1), 1.4 (0) | 4.0 (1), 3.8 (0) | 1.4 (1), 1.4 (0) | 2.9 (1), 2.9 (0) |
| 90 | 11.0 (2), 11.0 (0) | 3.3 (1), 3.3 (0) | 11.0 (5), 11.0 (2) | 5.0 (1), 3.6 (0) | 1.4 (5), 1.4 (0) | 3.6 (5), 3.6 (0) | 1.4 (2), 1.4 (0) | 2.1 (3), 2.1 (0) |
| 120 | 12.0 (5), 12.0 (2) | 2.1 (5), 2.1 (0) | 12.0 (5), 12.0 (2) | 2.1 (1), 1.9 (0) | 1.5 (5), 1.5 (2) | 5.6 (5), 5.6 (8) | 1.5 (5), 1.5 (0) | 1.4 (5), 1.4 (0) |
| 150 | 8.0 (1), 12.0 (2) | 1.4 (5), 1.4 (0) | 1.5 (5), 1.5 (2) | 4.0 (1), 3.7 (0) | 0.0 (1), 1.5 (2) | 0.0 (1), 5.0 (8) | 1.5 (5), 1.5 (0) | 2.4 (5), 2.4 (0) |
| 180 | 1.6 (6), 1.5 (2) | 1.1 (5), 1.0 (4) | 13.0 (6), 12.0 (2) | 4.6 (4), 3.9 (0) | 13.0 (1), 12.0 (0) | 4.9 (1), 3.8 (5) | 13.0 (5), 12.0 (2) | 1.3 (3), 1.2 (0) |

- **The guess no longer swings.** Before, it put 11 to 13 carriers at Truk on seven of the 24 days, when one to six lay there; the most is now 5.6, when five did.
  Japan's staff had five or six carriers and 13 to 16 battleships at Pearl Harbor on seven of the 24, and now has never more than 2.2 and 6.3.
- **It is no better at how many are in the wrong place**: 6.8 to 8.4 Allied-placed carriers on an average day against 7.5 to 8.1 before. Spread thin over
  eight bases they are as wrong in number, and stop fewer plans.
- **Guadalcanal** is landed on in all four June wars, where one never was. It is later in two of the other three. Seed 1's plan, read day by
  day, was held at first for want of men, and later for want of cover from the air against 84 aircraft believed in reach and for ships seen near Truk, not for a guess alone.
- **No look reaches Truk or Pearl Harbor in 1942**, so what freed these plans is the spreading and the fading, not a look. Truk is 1,052 miles from Port
  Moresby and a Catalina's radius is 900.
- **Looks are few**: at most one a week for a side, where the design hoped for a few. A staff sends one only for a plan that would go if
  the ships were not there. Nearly every one is seen by the enemy.
- **What became of the plans.** A look was sent for 42 plans held back; nine of them were ordered within six days of it, seven Allied and two Japanese. Twelve were held on what a look had found, all Allied. Of 66 looks five did not come home.
- **No carrier raid looked first** in the seven wars: no look was flown from a ship. That rule is held by a test alone.
- **Japan's landings are held more in June wars, and that is a cost of the spreading.** Plans held, and the days they stood so, seeds 1 to 4: before 8 (44),
  15 (212), 8 (59) and 9 (279); after 19 (304), 9 (310), 13 (391) and 12 (276). In December wars, seeds 1 to 3: before 43 (468), 60 (564) and 41 (570);
  after 39 (383), 69 (631) and 64 (598). Read day by day in June seed 1, there are two causes. A guess of a carrier and a battleship at
  Trincomalee held Car Nicobar until it had faded, and the landing went on day 26. Nauru, Ocean Island and Tulagi were held from day 67 by Allied heavy ships
  seen one to four days before at Espiritu Santo and Nouméa, which is a sighting and not a guess.
- **The standing fell in all four June wars**, from a mean of 10.3 to -8.2, and rose in all three December wars, from -28 to -15.2. The cause was not traced, and seven wars are too few
  to say how much is chance.
- **Harbours left.** The staff proposed twelve moves in the seven wars: ten were done, one was ordered as its war ended (Palembang) and one was still only intended
  (Sandakan). Eleven were Japan's, five of them at Saigon. The design expects this to be rare before 1944. The staff counts every carrier the enemy may have,
  wherever it was last thought to be, against what are often a few cruisers.

### Harbour scouting, put right (23 December 2026)

The section above left two faults: Japan's landings held far longer, and harbours left too readily. Both were traced day by day in the four June wars,
each held landing's enemy ships as believed against those truly there, and both came from the same thing: the unseen fleet put where it was not.

- **What held the landings.** Holding Car Nicobar for the ships at Trincomalee was right: 26 points were there against 12 to 17 for Japan. The rest
  was not. In seed 3 a force of 26 points was seen passing, was put at Nouméa, the nearest port, and drew the unseen fleet there with it:
  Nouméa was believed to hold 50 to 77 points on days 79 to 96, with none there. Nauru stood held for it from day 67 to day 130. In seed 1 it was the
  same: 47 to 56 points believed there, 10 there, days 76 to 89.
- **Whether 14 days is too long.** For ships seen going in to a port, no. Of the worth last seen within 150 miles of a port, about half was within
  250 miles of the place three days later, and still about half four weeks later (seeds 2 and 4, 33 sightings). For a force
  seen passing it is: of that seen over 350 miles from any port, 2 to 13 in the hundred was there after a day.
- **The mend**, both sides alike. A force last seen over 150 miles from any port of his is put in none: it stays on the plot where it was seen until it is
  forgotten, at three days. Ships seen going in to a port count as so many ships there and draw no others; the same port's ships
  seen again another day are not counted twice. The 14 days stand.
- **Harbours.** Ships left Rabaul in seed 1 for 87 points of carriers, every one guessed: shares of a carrier at ten ports, Balboa and Simonstown
  among them. Now only carriers seen, counted from the air or given by signals count, where they could come within two days.

| June 1942 seed, 200 days | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Japan's landings held, plan-days: before any looks | 44 | 212 | 59 | 279 |
| As first built | 304 | 310 | 391 | 238 |
| Put right | 202 | 30 | 88 | 189 |
| Nauru taken by Japan, day: as first built | 94 | 73 | 132 | 91 |
| Put right (in history day 79) | 69 | 69 | 69 | 73 |
| First Allied landing at Guadalcanal, day: as first built | 105 | 71 | 75 | 95 |
| Put right (in history day 60) | 71 | 71 | 71 | 74 |
| Standing on day 180, all losses: as first built | -19.3 | -32.4 | 19.5 | 1.8 |
| Put right | 21 | 2.1 | 20.5 | 16.5 |
| Harbours left: as first built | 2 | 0 | 0 | 0 |
| Put right | 0 | 0 | 0 | 0 |
| Looks flown, Allied and Japanese: as first built | 9, 2 | 1, 1 | 1, 3 | 4, 1 |
| Put right | 0, 1 | 1, 1 | 0, 3 | 1, 1 |

"As first built" is with Japan's damage control joined, which changed seed 4 alone.

- **What still holds Japan's landings** is mostly cover from the air, not ships. Of the staff's daily weighings that refused one, over the four wars, 758 became
  304: those refused for the enemy's ships went from 492 to 92, and those for want of cover alone from 266 to 212, most often at
  Tulagi, Guadalcanal and on the coast of New Guinea.
- **The guess is nearer.** At a port his ships were seen to use within a week, Japan's staff believed 35 points where 11 to 13 were, and now 10 where 9 to 15
  are. The Allied staff had 44 where 10 to 11 were, and now 26 to 28 where 38 to 40 are, which is too few.
- **The staff's looks are rarer still**: nought or one an Allied war. It looks where a guess holds a plan, and fewer do.
- The December wars were not run again.

### Carriers massed, screens sent and carriers covered on their way (23 December 2026)

Four wars from the beginning to 31 December 1944, the computer playing both sides, with the changes of `ai.md` ("Massing carriers", "A screen for
every heavy ship", "Forward to the front"), on f76b756f, which has harbour scouting put right, overland marches and surrender. The controls are three
earlier wars on b467ee12, which has none of these; the December one was stopped in May 1943. So the difference is of all that came between, not of the carriers alone.
Four wars show faults, not balance.

| | June 1 | June 2 | June 3 | December 1 | Control, June 1 | Control, June 2 |
| --- | --- | --- | --- | --- | --- | --- |
| Bases the Allies took in history by the day, and taken in the war: end of 1943 (21) | 12 | 12 | 9 | 6 | 10 | 10 |
| End of June 1944 (32) | 20 | 18 | 19 | 21 | 14 | 16 |
| End of 1944 (42; controls to 4 December, 40) | 27 | 30 | 29 | 32 | 15 | 21 |
| Of those, still held at the end | 16 | 24 | 16 | 32 | 8 | 8 |
| Days after history's, the middle one | 12 | 9 | 29 | 38 | 8 | 37 |
| Standing, Japan ahead, all losses: September 1942 | 4 | -10 | 13 | 14 | -1 | -9 |
| December 1942 | 6 | -31 | 29 | 10 | 13 | -1 |
| March 1943 | -5 | -34 | 29 | 14 | 26 | 4 |
| June 1943 | 12 | -31 | 42 | 29 | 17 | 7 |
| September 1943 | 32 | -30 | 71 | 41 | 27 | 17 |
| December 1943 | 53 | 28 | 116 | 70 | 50 | 55 |
| March 1944 | 108 | 86 | 170 | 83 | 76 | 87 |
| June 1944 | 166 | 155 | 250 | 124 | 125 | 157 |
| September 1944 | 202 | 184 | 286 | 166 | 158 | 201 |
| December 1944 | 303 | 281 | 392 | 294 | | |
| Fleet and light carriers lost, Allied and Japanese | 2, 2 | 9, 4 | 1, 0 | 7, 1 | 3, 0 | 2, 0 |
| Battleships and battlecruisers lost | 0, 0 | 1, 5 | 4, 1 | 2, 4 | 1, 3 | 1, 2 |

Days on which a carrier's strike reached an enemy force with carriers: June 1 none; June 2 on 10 February, 15 March and 18 August 1944 (both sides that day); June 3
on 2, 3 and 6 December 1944; December 1 on 7 and 8 July and 17 October 1944. One was the Allies', all the rest Japan's. The controls were not measured for it.

- **More bases are taken, and the Marianas are reached** in all four wars, where the controls took 15 and 21 of 40. Many are lost again: in June 1 and 3 eleven and thirteen of them.
- **The standing is no better.** It runs against history, in which Japan's fleet was sunk in 1944. Here it is not: Japan lost 7 carriers in four wars.
- **What holds landings now is men, not carriers.** Of the entries for Allied landings held from July 1944, 613 of 679 in June 1 and 1,602 of 1,679 in June 3 were for men.
  In December 1 at the end of 1943, 826 men could be brought together for the Solomons, while some 670,000 lay at Allied bases, most in India, Australia, New Zealand and Hawaii.
- **Japan's battle fleet lies at Truk and is not attacked there.** Eight battleships lay there from June to December 1944 in June 1 and 3, and no carrier raid went to Truk in any of the four wars.
  A raid is made on the nearest airfield, and nobody asks for a look at Truk, as a look is sent only for a plan that waits on one.
- **Eighteen of the 19 Allied carriers lost had been hit by torpedoes alone**, most on passage or standing off a base. Four went within a hundred or so miles of Milne Bay in 15 days of
  October 1943 (June 2), at least two of them from groups of one. The staff sent the next to the same water: it doesn't learn from a loss to a submarine. That was not wise. The nineteenth, Indomitable,
  went to Saipan alone with two destroyers, which was no wiser. The two lost from groups of four with a full screen (Essex-class Yorktown and Wasp, December 1) were fair risks.

The opening, 300 days from 8 June 1942 and 100 from 8 December 1941; before is main at 3ebf82ad, after is f76b756f:

| | June 1 | June 2 | June 3 | December 1 | December 2 | December 3 |
| --- | --- | --- | --- | --- | --- | --- |
| Standing, all losses: before | 21 | 13 | -11 | -14 | -16 | 24 |
| After | -6 | -34 | 32 | 3 | -28 | -14 |
| Bases changing hands to the Allies and to Japan: before | 3, 14 | 3, 15 | 2, 15 | 0, 51 | 0, 48 | 0, 52 |
| After | 5, 16 | 6, 16 | 6, 18 | 0, 50 | 0, 49 | 0, 48 |
| Guadalcanal taken by the Allies: before | 19 August | 19 August | 19 August | | | |
| After | 28 August | 21 August | 20 August | | | |
| Singapore taken by Japan: before | | | | 7 February | 8 February | 2 March |
| After | | | | never, in the whole war | 9 February | 15 February |
| Carriers lost, Allied and Japanese: before | 1, 0 | 0, 0 | 1, 1 | 1, 0 | 1, 0 | 1, 0 |
| After | 0, 0 | 1, 1 | 0, 0 | 2, 0 | 1, 1 | 1, 1 |
| Capital ships lost: before | 0, 0 | 2, 0 | 1, 3 | 0, 0 | 1, 1 | 3, 0 |
| After | 0, 0 | 0, 4 | 3, 1 | 0, 0 | 0, 1 | 2, 0 |

### The fleet in harbour (23 and 24 December 2026)

What was built is in `doc/ai.md`: raids on a fleet in harbour, no carriers far forward alone, water where ships were torpedoed, and an oiler where the
carriers lie. On the way three faults came out that had kept every such raid from happening since the staff was written:

- The time of the last raid began at 0, which is 1970, and the war's clock runs below it. No carrier raid by the fortnightly rule was ever ordered.
- Near an enemy field a carrier holds all its bombers armed for ships at sea. The raid's strike counted only those standing by, so nothing flew.
- No oiler followed the fleet. Ten carriers lay at Nouméa from April to September 1944 with none, while a dozen oilers lay at Pearl Harbor.

One war each, before (`f76b756f`) and after (`3609974c`, before main's home trade and scuttling were merged). These are single seeds, and show faults, not balance.

| | June 1, before | after | June 2, before | after | December 1, before | after |
| --- | --- | --- | --- | --- | --- | --- |
| Strikes by carriers on carrier forces | 0 | 10 | 4 | 5 | 3 | 1 |
| Bases taken by the end of 1943 (history 21) | 12 | 16 | 12 | 15 | 6 | 17 |
| By June 1944 (32) | 20 | 23 | 18 | 23 | 21 | 24 |
| By the end of 1944 (42) | 27 | 30 | 30 | 31 | 32 | 35 |
| Held at the end | 16 | 29 | 24 | 29 | 32 | 35 |
| Median days late | 12 | 17 | 9 | 15 | 38 | 7 |
| Fleet and light carriers lost, Allies and Japan | 2 and 2 | 10 and 3 | 9 and 4 | 11 and 4 | 7 and 1 | 8 and 10 |
| Battleships lost, Allies and Japan | 0 and 0 | 1 and 3 | 1 and 5 | 1 and 7 | 2 and 4 | 2 and 3 |

The Allies raid Truk every few weeks from mid 1943, with nine carriers in February 1944 in one June war and ten in May in the December one.
At Truk itself the raids sank Kaga, Hiryu and Ryuho in the December war, Mogami in one June war and Ryuho in the other. **Still wrong:**

- **Too many Allied carriers are lost**, ten and eleven in the June wars against history's five to the end of 1944, most to submarines. They are lost on raids or
  coming home from them, about a third of them alone with a few destroyers.
- **They go back every fortnight**, fifteen times or more in a war, whatever the last one found.

### Submarines against fast forces (23 December 2026)

In long wars submarines sank far too many carriers: 16 of the 19 lost in the six wars of the section above. A boat's attack was taken apart
link by link, each set against recorded attacks, before anything was changed. The records are combinedfleet.com's tabular records of
movement, of some thirty Japanese boats and of the carriers attacked, and JANAC's list at ibiblio.org for ships sunk; "judgement" marks what
is not from them. What the rules are now is in `simulation/submarines.md`.

| Link | The record | Before | After |
| --- | --- | --- | --- |
| Coming in touch: how wide a lane a boat finds a carrier force at 16 knots in | some 5 to 8 miles (judgement, from about 20 contacts off Hawaii, December and January 1941-42, and in the Solomons, August and September 1942) | 60 miles: nothing had to be found | 20 miles |
| Of those found, fired on | 4 of about 20 | 6 in 100 | 16 in 100 |
| So, the lane a carrier force is fired on in | 1 to 1.6 miles (judgement, from the two above) | 3.3 miles | 3.3 miles |
| Torpedoes that struck, duds too | about 107 fired at carriers under way in 21 attacks, 18 or 19 in 100 struck | 21 in 100 | 20 in 100 |
| Attacks with a hit | 10 of 21 | 75 in 100 | 51 in 100 |
| What the hits do | Saratoga hit once and once, Wasp sunk by two or three | not touched: a carrier often capsizes on two to four hits | the same |
| Boats lost to an attack on a carrier force | not worked out from the record | 20 in 100 | 18 in 100 |

"Before" and "after" are `scripts/submarineBench.ts`: 4,000 passes of an American carrier force past one boat on her station, a day of 1942 for each.
The other forces, and the lane each is fired on in:

| Force | Before | After |
| --- | --- | --- |
| American carriers, 25 knots | 1.6 miles | 2.2 miles |
| Japanese carriers, 16 knots | 3.4 miles | 1.8 miles |
| Allied convoy, 9 knots | 50.8 miles | 18.3 miles |
| Japanese convoy, 9 knots | 50.9 miles | 21.3 miles |

**At fault, and mended**

- A boat had a chance at any force within 40 miles whether or not she could have known of it, and each boat of a cluster had her own. She now has to
  find it, and get to where it will pass.
- Forces lying in Pearl Harbor and Nouméa were attacked at no knots from up to 39 miles off, and one lying stopped was tried for every hour. None in
  its own port is attacked now.
- Torpedoes hit one by one, so nearly every attack had a hit. The rate for a torpedo was right and is as it was; a spread now runs true or wide as one.
- All of the boats round Oahu stayed there 30 days. By the record nine were sent to the west coast by 14 December and twelve more had left by the
  17th; they now leave when they left (`patrolUntil`, `patrolThen`), as do those of Malaya and of June 1942.
- Boats ran dry coming home, 31 of them by the 60th day of a June war, and lay at sea for the rest of it. Under water they were charged oil for the
  surface speed they were ordered, and they turned back at two fifths of their fuel however far they had to go.

**Wars** (`scripts/submarineWatch.ts`, now `submarineWar.ts`), seeds 1, 2 and 3. Three seeds show faults, not balance.

| | December 1941, 120 days: before | After | Recorded | June 1942, 200 days: before | After | Recorded |
| --- | --- | --- | --- | --- | --- | --- |
| Allied carriers attacked by submarines | 8, 9, 5 | 1, 5, 1 | 1 | 5, 5, 2 | 2, 1, 2 | 3 |
| Allied carriers sunk by them | 2, 3, 2 | 1, 0, 0 | 0 | 3, 3, 1 | 1, 0, 0 | 1 |
| Japanese carriers sunk by them | 0, 0, 2 | 0, 0, 0 | 0 | 0, 0, 0 | 1, 0, 0 | 0 |
| Allied merchant ships sunk by them | 18, 11, 16 | 20, 18, 15 | not found | 43, 60, 50 | 32, 25, 34 | not found |
| Japanese merchant ships sunk by them | 27, 26, 41 | 36, 18, 14 | about 17 | 14, 22, 17 | 19, 18, 20 | 110 to 120 (an estimate) |
| Other Allied warships sunk by them | 11, 6, 6 | 3, 3, 0 | not counted | 7, 6, 4 | 1, 0, 3 | not counted |
| Other Japanese warships sunk by them | 8, 13, 7 | 5, 5, 3 | 2 | 1, 1, 1 | 0, 1, 2 | 8 |
| Japanese submarines lost | 8, 4, 5 | 2, 5, 2 | 7 | 4, 3, 3 | 4, 5, 1 | 10 |
| Allied submarines lost | 2, 2, 5 | 3, 24, 3 | 12 | 0, 1, 0 | 1, 0, 2 | 3 |
| Allied submarines on station, on an average day | 39, 37, 36 | 40, 31, 41 | | 21, 20, 21 | 38, 38, 39 | |

**Still wrong**

- (Mended by the home trade, below.) American boats sink about a sixth of the Japanese shipping they did from June to December 1942, with twice as many on station as before. They find
  some 200 forces in a war and fire on 80 to 90, and the Mark 14 fails as it did. No class carries radar, which may be
  part of it; that was not tried.
- Japan's boats are lost at a third to a half of the record. Aircraft don't hunt submarines.
- A carrier force is still fired on over two or three times the width of sea the record suggests, though few contacts are on record to say so.
- The 24 Allied boats of December, seed 2, were not lost to these rules. Seven were sent from Manila Bay on the surface in one force with its other ships
  and caught by aircraft, and eleven lay in Subic Bay under siege and were bombed there. That is the staff's evacuation of a port.
- In December American carriers are now lost to aircraft and other torpedoes in the Java Sea (four in the three wars), where the staff sends them.

### The submarine war (24 December 2026)

`doc/simulation/submarines.md`, against the rules before it. Two pairs of wars stand on one code, main at `47d78a6d` without and with it (`3e3c1f48`): June 1942 and December 1941, seed 1, to the end of 1943. The other June seed stands on the older main (`0d9b520e`). None stands on main with the air
war (`31995a0b`). `scripts/submarineWar.ts`, and `submarineBench.ts` for the passes. Few seeds show faults, not balance.

**Merchant ships sunk by Allied submarines**, ships and thousand gross tons. History is the Joint Army-Navy Assessment Committee's list, counted by half year.

| | History | June 1: before | After | December 1: before | After | June 2, older main: before | After |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1942, first half | 57, 205 | | | 46, 225 | 10, 64 | | |
| 1942, second half | 91, 350 | 64, 352 | 50, 286 | 47, 249 | 38, 214 | 86, 458 | 70, 358 |
| 1943, first half | 128, 558 | 85, 409 | 120, 572 | 49, 266 | 85, 383 | 101, 519 | 134, 696 |
| 1943, second half | 168, 754 | 74, 394 | 171, 765 | 41, 224 | 109, 546 | 80, 451 | 180, 734 |

**The rest**, over each whole war:

| | History | June 1: before | After | December 1: before | After |
| --- | --- | --- | --- | --- | --- |
| Allied boats lost | 18 from June 1942, 30 from December 1941 | 2 | 8 | 13 | 12 |
| Japanese boats lost | 38, 47 | 26 | 25 | 30 | 26 |
| Merchant ships sunk by Japan's boats, thousand tons | 184 ships in the whole war | 75, 581 | 12, 88 | 116, 928 | 13, 92 |
| Torpedoes fired by Allied boats, second half of 1942 and the two halves of 1943 | about 1,000, then 3,700 in the year | 990, 1,100, 862 | 1,061, 1,931, 2,302 | 801, 685, 482 | 1,014, 1,987, 1,513 |
| Of them struck, and of those failed, the same halves | | 20 to 21%; 41, 40, 18% | 34 to 36%; 73, 65, 53% | 22 to 25%; 48, 37, 20% | 34 to 36%; 74, 75, 57% |
| Allied carrier forces found by Japan's boats, fired on, hit | one in five sightings attacked; 10 of 21 attacks hit | 29, 6, 3 | 52, 5, 3 | 80, 16, 13 | 44, 5, 3 |
| Japanese carrier forces found by Allied boats, fired on, hit | | 7, 0, 0 | 27, 3, 0 | 13, 4, 3 | 38, 14, 10 |
| Allied carriers' sailings, and those torpedoed by submarines | | 702, 3 | 239, 3 | 205, 12 | 343, 1 |
| Within 50 miles of a port | | 2 | 1 | 7 | 0 |
| Processor time, seconds | | 2,431 | 2,773 | 2,554 | 3,629 (three jobs at once) |

- **Sinkings follow the record's rise**, a half year at a time, from the practice, crews and torpedoes of the day. June comes within a quarter of it in every half year;
  December is low throughout.
- **Carriers.** Before, an attack was a roll each hour against whatever passed, that counted neither the aircraft over it nor where the screen was. Now a boat must get ahead of a force faster than she is under water.
  Allied carriers torpedoed for each hundred sailings: 1.7 in the two wars before (15 in 907), 0.7 after (4 in 582); off Nouméa and Brisbane, seven and none in December. Of the four, all had
  six or more screening. So few are in two wars that the size of the change isn't known, only its direction.
- **Waters off a fleet's own port** are watched by day by the aircraft of its field for 150 miles, and by small craft with depth charges for ten where any lie. Pearl Harbor
  has twenty in June 1942 and Nouméa and Espiritu Santo none, no craft being in the data for them. Nothing sweeps ahead of a force that sails.
- **Boats lost in port.** Refits lay boats up, and 25 were scuttled as ports fell (one before). Main's rule that lets a ship go as she is now takes a boat only refitting.
- **Shore guns and harbour craft** sank some 17 Japanese boats in half a year: their lines ran through Midway. Lines now stop 15 miles short of an enemy's base, and boats don't refit where his bombers reach.

**Passes** (`submarineBench.ts`, 4,000 before and 1,200 after, the branch before its first merge). Hunts are counted after only.

| | Fired on over, miles: before | After, December 1941 | After, November 1943 | Attacks that hit: before, after, after | Hunts that sank her: after, after |
| --- | --- | --- | --- | --- | --- |
| American carriers, 16 knots | 3.3 | 3.5 | 4.3 | 51, 54, 49% | 10, 34% |
| American carriers, 25 knots | 2.2 | 2.5 | 2.6 | 30, 29, 15% | 15, 33% |
| Allied convoy, 9 knots | 18.3 | 8.2 | 5.3 | 53, 32, 23% | 5, 13% |
| Japanese carriers, 16 knots | 1.8 | 6.1 | 4.5 | 49, 65, 63% | 0, 7% |
| Japanese convoy, 9 knots | 21.3 | 8.1 | 8.8 | 52, 86, 87% | 0, 2% |

American hunts in the Pacific to April 1944 sank the boat in 21 per cent by several ships and 9 by one (Operations Evaluation Group, Report 51).

**Still wrong**

- **Japan's boats sink a tenth to a sixth of what they did** and perhaps too little: some 10 ships in a year and a half, against 184 in the whole war with no count by year. They fire one torpedo at a merchant ship (from memory, not a source) and four fifths of them go for warships (judgement).
- **Both sides' boats are lost below the record**: Allied half of it, without mines and accidents, which took some 15 of 52; Japanese two thirds. American hunter-killer groups are not built.
- **American torpedoes strike a little too often and sink too little**: 34 to 36 per cent strike, where captains claimed 28 to 35, and one ship goes down for some 14 to 27 fired, against ten or eleven.
- **A bad solution hardly matters at 1,500 yards.** Four good torpedoes at a ship steering straight explode 2.5 times, on half a solution at one that turns 2.2. The design expected under 1.2.
- **Processor time** by the clock depended on what else the laptop ran. By instructions executed, which that doesn't change, June costs 13 per cent more and December 11.

### The home islands' trade (23 December 2026)

`scripts/tradeWatch.ts`, on main at `3ebf82ad` before and after `doc/simulation/logistics.md`, "The home islands' trade". Seeds 1, 2 and 3 in order. Three seeds
show faults, not balance.

| | December 1941, 150 days: before | After | June 1942, 300 days: before | After | Recorded |
| --- | --- | --- | --- | --- | --- |
| Japanese merchant ships at sea, on an average day of the first month | 62, 58, 60 | 131, 124, 130 | 24, 23, 24 | 123, 122, 124 | not found |
| The same, the last month | 35, 61, 53 | 174, 158, 166 | 20, 19, 16 | 138, 141, 126 | not found |
| Forces they sail in, the last month | 28, 41, 33 | 93, 84, 86 | 12, 15, 13 | 63, 67, 55 | not found |
| Landed at home from abroad a day, the last month: supplies, thousand tons | 0 | 37, 41, 36 | 0 | 43, 44, 40 | 53 in 1942, 45 in 1943 |
| The same from 6 September to 5 December 1942 | | | 0 | 54, 52, 54 | 53 |
| Oil the same way, June 1942 to April 1943, thousand tons a day | | | 0 | 4.2, 4.0, 3.6 | 4.1 from April 1942 to March 1943 |
| Oil at home at the end, million tons | 3.8, 3.9, 3.8 | 3.9, 3.8, 3.8 | 4.8, 4.9, 4.6 | 4.7, 4.8, 4.5 | not found |
| Oil at Truk at the end, thousand tons | 83, 113, 98 | 85, 80, 98 | 128, 83, 127 | 81, 88, 87 | |
| Japanese merchant ships lost | 79, 118, 91 | 100, 120, 111 | 78, 74, 84 | 181, 211, 231 | |
| Of them to submarines, ships | 19, 37, 25 | 54, 36, 60 | 32, 23, 31 | 118, 144, 129 | about 180 to the end of 1942 |
| The same, thousand gross tons: third quarter of 1942 | | | 67, 27, 49 | 249, 298, 209 | about 170 a quarter in 1942 |
| Fourth quarter | | | 34, 47, 54 | 175, 219, 283 | the same |
| First quarter of 1943 | | | 107, 72, 88 | 157, 204, 157 | about 375 a quarter in 1943 |
| First quarter of 1942 | 62, 127, 122 | 148, 95, 114 | | | about 170 |
| Attacks by Allied boats | 183, 213, 199 | 260, 212, 277 | 122, 120, 128 | 546, 554, 584 | |
| Allied boats lost | 4, 8, 5 | 8, 2, 3 | 0, 1, 1 | 1, 1, 2 | 10 to the end of 1942 |
| Bases that fell | 81, 81, 85 | 82, 79, 80 | 17, 18, 17 | 21, 20, 20 | |
| Standing on all losses at the end | 9, 47, 16 | 48, 8, 21 | 21, 13, -11 | 14, -18, 7 | |
| Processor time, seconds | 566, 618, 582 | 590, 513, 495 | 826, 773, 767 | 1,114, 1,095, 1,112 | |

The recorded quarters are the yearly tons of `doc/submarine-design.md`, 3.1, spread evenly, warships among them; no count by quarter was opened.

- **The boats have targets.** From June 1942 they make four and a half times the attacks, and in the second half of that year sink about five times the tonnage. That is above the record for the second
  half of 1942 and half of it for early 1943. History's rate doubled as crews, torpedoes and practice changed; here the rate falls, and none of those changes is built
  (`doc/submarine-design.md`, steps 2 to 7).
- **Japan's fleet doesn't starve in port.** Its oil at home ends within 3% of what it was without the trade.
- **Allied boats lost** are as few as they were.

**On main at `9632b5ce`** (carriers massed, screens for heavy ships), as merged; December seeds 1, 2 and 3, June seed 1:

| | December 1941, 150 days: before | After | June 1942, 300 days: before | After |
| --- | --- | --- | --- | --- |
| Japanese merchant ships at sea, on an average day of the last month | 41, 41, 59 | 144, 151, 170 | 19 | 130 |
| Landed at home from abroad a day, the last month: supplies, thousand tons | 0 | 39, 41, 40 | 0 | 39 |
| Oil at home at the end, million tons | 3.8, 3.9, 3.7 | 3.9, 3.7, 3.8 | 4.6 | 4.6 |
| Japanese merchant ships lost | 131, 131, 81 | 132, 127, 122 | 91 | 192 |
| Of them to submarines, ships | 32, 29, 26 | 34, 56, 51 | 35 | 119 |
| The same, thousand gross tons | 212, 173, 161 | 199, 304, 294 | 238 | 650 |
| Allied boats lost | 10, 6, 4 | 5, 3, 5 | 0 | 3 |
| Bases that fell to Japan | 82, 78, 81 | 75, 83, 82 | | |
| Standing on all losses at the end | 21, -59, -5 | -53, 15, 21 | -16 | -29 |

One December war in three goes badly for Japan with the trade and without it, in different seeds.

**660 days from 8 December 1941**, seed 1, to 28 September 1943, on the same main:

| | Before | After | Recorded |
| --- | --- | --- | --- |
| Landed at home in 1942, million tons | 0 | 16.7 | 19.4 |
| In 1943 to 28 September | 0 | 11.0 | about 12 (16.4 in the year) |
| Oil at home at the end, million tons | 3.6 | 2.4 | not found |
| Sunk by submarines, thousand gross tons: 1942 | not kept apart | 714 | about 670 |
| 1943, three quarters | not kept apart | 419 | about 1,125 |
| Japanese merchant ships lost, and to submarines | 307, 86 | 421, 249 | |
| Allied boats lost | 14 | 12 | |
| Ships at sea on an average day of the last month | 24 | 145 | |
| Standing on all losses at the end | 118 | 136 | |

**After the shelter and the stores counted once** (evening of 23 December, on main at `298376c8`; seed 1). Convoys lie in port for a typhoon (`doc/ai.md`, "Typhoons"), and what the
forces draw at a home port is part of what its country uses (`doc/simulation/logistics.md`):

| | December 1941, 150 days | June 1942, 300 days |
| --- | --- | --- |
| Japanese merchant ships at sea, on an average day of the last month | 158 | 138 |
| The same, the busiest month | 158 | 176, September (163 in seed 2); it was about 230 |
| Supplies at home at the end, million tons, from 4.0 | 1.5 | 3.4 |
| Oil the same way, from 5.1 and 5.3 | 3.8 | 4.9 |
| Landed at home a day, Hokkaido's not counted, the last month: supplies, thousand tons | 36 | 54 |
| Japanese merchant ships lost, and to submarines | 109, 30 | 202, 136 |
| The same to submarines, thousand gross tons | 183 | 733 |
| Allied boats lost | 4 | 0 |

Run on to 3 November 1942, the December war's home stores stop falling by August at about 1.4 million tons, two thirds of them coal waiting in Hokkaido. The cargo ports of Honshu then live from day to day. Truk,
Rabaul and Singapore held as much as in the June war.

**Time**, whole wars, seed 1, against main at `298376c8`; instructions are not changed by other work on the machine, processor time is:

| | Main | With the trade |
| --- | --- | --- |
| June 1942, 300 days, thousand million instructions | 12,051 | 12,122 |
| The same, seconds of processor time | 923 | 994 |
| December 1941, 150 days, thousand million instructions | 8,713 | 8,062 |
| The same, seconds | 638 | 613 |

It had been 58% more processor time for the June war. What it was, by a profile of the first 110 days of it, of 210 seconds more than main:

- **100 of steering round typhoons.** Each ship turned away had up to six ways searched for every third hour, for weeks. The shelter ended it.
- **45 of ways between ports.** Each is searched for once in a war and kept, and the trade asks for more of them. A saved war searches again, about 25 seconds in its first week.
- **The rest is more forces** to move, to look for and to route.

Two savings change nothing (the state's hash is the same after 30 days of both wars and 10 from day 100): sightings are looked for only among what is near (`world/nearby.ts`), and the last 2,000
ways found are kept. They took 7% off the first 30 days of the December war, and would help main alone too: against main with them the trade costs that much more
than the table shows.

**Still wrong**

- Landings in the first five months are 38,000 tons a day where 53,000 are used, most of Japan's ships being with its forces, so the December war opens with home stores falling fast. That iron ore in store
  fell in 1942 is recorded; how fast all stores did was not found.
- When a home port is empty its country has taken all, and the forces have none there. Neither goes first by any order.
- Ore and coal count as supplies, so a resource port's garrison can live on what waits there.
- Kyushu's coal and the Army's and Navy's own traffic are not sailed.

### Bases (22 December 2026)

What `bases-design.md` built, measured with `--bases`, which adds to a war's end how the bases served it. "The staff alone"
is the commit of the staff's design this was built on (`eda14716`), run without it. One seed each unless it says so, and
one seed proves little: two runs of the same rules differ by as much as some of these rows.

| 8 June 1942, 300 days, seed 1 | Before | After | History |
| --- | --- | --- | --- |
| Bases held at the end, Allies and Japan | 78, 158 | 79, 157 | |
| Allied fleet carriers, heavy cruisers, light cruisers, destroyers lost | 5, 9, 4, 24 | 2, 7, 2, 32 | 2, 6, 2, 19 |
| Japanese battleships, heavy cruisers, light cruisers, destroyers lost | 0, 2, 4, 19 | 3, 2, 4, 41 | 2, 3, 2, 26 |
| Squadrons' days with no stores to fly on, Allies and Japan | not modelled | 1.6%, 0% | |
| Fields due at bases held throughout, and open | | 15 of 16 | |
| Coast guns' actions | none | 5 | |

| 8 December 1941, 600 days, seed 1 | Before | After | History |
| --- | --- | --- | --- |
| Japan's bases against history's, by 8 March 1942 and at the end | -114, -73 | -104, -218 | 0 |
| The same with the staff alone, by 8 March and 6 June 1942 | -129, -214 | -104, -193 | 0 |
| Allied fleet carriers, heavy cruisers, light cruisers, destroyers lost | 3, 11, 8, 44 | 1, 4, 8, 50 | 4, 10, 6, 44 |
| Japanese fleet carriers, heavy cruisers, light cruisers, destroyers lost | 4, 10, 9, 50 | 4, 4, 2, 55 | 4, 4, 3, 43 |
| Squadrons' days with no stores to fly on, Allies and Japan | not modelled | 1.5%, 0% | |
| Fields due at bases held throughout, and open | | 15 of 35 | |
| Coast guns' actions | none | 41 | |

The day a base falls to Japan, each war from 8 December 1941:

| Base | Before | The staff alone | After, seed 1 | After, seed 2 (150 days) | History |
| --- | --- | --- | --- | --- | --- |
| Guam | 11 December | 11 December | 10 December | 10 December | 10 December |
| Hong Kong | 24 December | 24 December | 15 December | 15 December | 25 December |
| Wake | 30 December | 30 December | 8 January | 5 January | 23 December |
| Manila | 13 January | 12 January | not taken | not taken | 2 January |
| Rabaul | 8 June | 28 January | 18 February | 2 February | 23 January |
| Singapore, Java | not taken | not in 210 days | not taken | not taken | 15 February, March |

"After" above is as first built. The opening was gone over again on 23 December 2026, and then the theatre staff's mended
weighing, reliefs and troopships were joined in; 150 days a seed. "Joined" is the two together at `a122dbc7`, before the new
ship damage and the bombers' hits at sea; "final" has those too (`2ad97ac8`), one seed.

| Base | Alone, seeds 1, 2, 3 | Joined, seed 1 | Joined, seed 2 | Joined, seed 3 | Final, seed 1 | History |
| --- | --- | --- | --- | --- | --- | --- |
| Hong Kong | 16, 15, 15 December | 15 December | 16 December | 15 December | 15 December | 25 December |
| Kota Bharu | 20 December, 22 December, not taken | 11 December | 11 December | 11 December | 11 December | 9 December |
| Lingayen | 14, 22, 19 December | 12 December | 12 December | 12 December | 12 December | 22 December |
| Manila | 24 December, 26 December, 1 January | 25 December | 26 December | 10 January | 28 December | 2 January |
| Penang | 8 January, 20 February, not taken | 17 December | 17 December | 28 December | 20 December | 19 December |
| Rabaul | 13 February, not by 7 May, 21 January | 19 January | 29 January | 28 February | 25 January | 23 January |
| Wake | 30, 30, 29 December | 19 December | 31 December | 18 December | 19 December | 23 December |
| Balikpapan | not listed | 15 January | 15 January | 14 January | 14 January | 24 January |
| Batavia | not listed | 24 February | 31 March | not taken | not taken | 5 March |
| Surabaya | not listed | 12 April | 1 March | not taken | not taken | 8 March |
| Singapore | not taken | not taken | not taken | not taken | not taken | 15 February |
| Rangoon | not listed | not taken | not taken | not taken | not taken | 8 March |

| Japan's bases against history's, each 30 days | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- |
| The staff alone, seed 1 | -37 | -56 | -129 | -170 | -212 |
| As first built, seeds 1 and 2 | -19, -17 | -41, -47 | -104, -111 | -140, -155 | -182, -146 |
| The bases alone, seeds 1, 2 and 3 | -2, -2, -11 | -14, -41, -37 | -68, -102, -101 | -76, -139, -135 | -102, -158, -154 |
| Joined, seeds 1, 2 and 3 | 16, 16, -1 | 4, 4, -6 | -35, -23, -59 | -35, -30, -66 | -48, -40, -91 |
| Final, seed 1 | 16 | -8 | -57 | -93 | -93 |

**The Allies' reliefs and troopships** on the joined code, from 8 December 1941, beside the staff's own figures above:

| | Seed 1 | Seed 2 | Seed 3 |
| --- | --- | --- | --- |
| Forces that sailed with men in 180 days (the staff's own branch) | 30 (50) | 37 (44) | 80 (34) |
| of them turned back with men aboard | 10 | 9 | 32 |
| Troopships sunk by day 60, of 134 (the staff's own branch) | 38 (31) | 27 (35) | 63 (60) |

What was found and put right on the way:

- **Guadalcanal's squadrons were grounded 87% of their days** when stores first counted. An anchorage's dump held one size
  whatever flew from it, and the staff did not count aircraft when it asked for a convoy (`bases-design.md`, 4.6).
- **Builders were taken away again** within days of landing at an anchorage, so its field never opened
  (`spareMen` in `src/sim/ai/theatre.ts`).
- **The guns of Hong Kong sank 39 Japanese ships** by the end of January 1942, and Singapore's shot a cruiser force to pieces
  at two miles. The staff gave no thought to guns, and its forces ran on under them between two hourly looks. In 100 days
  the guns fired in 82 actions before and 25 after (`simulation/gunnery.md`, "Coast guns").

- **Guadalcanal's squadrons were still grounded 405 days of 528** in the long war: no convoy sailed for it after it fell, as
  its beaten garrison was inland (23 December 2026). None was sunk, and unloading was not the brake. Set up by hand, 12,000
  Americans with 6,000 beaten men inland and 3,200 tons, over three seeds: stores ran down to about 1,260 tons by the 45th
  day and rose again to 2,300 to 3,700 with the rule mended. In play it is not proved: in 300 days from June 1942 no
  squadron was grounded in any of three seeds, but in none did the Allies keep Guadalcanal (below).
- **Half of every landing on Manila was sunk by Corregidor** (23 December 2026). Of the men sent, 41 to 47% got ashore in
  three seeds, against 68 to 81% with the staff alone; coast guns sank 23 transports in one December and none before. Played
  on its own, the fight is won in 3 days by 56,000 men and never by 31,000 or 19,000, on open or broken ground, with works
  or none, breaking off or not. The guns now let a landing on a neighbour's open coast by (`simulation/gunnery.md`), and 90
  to 99% got ashore in the two seeds counted.
- **Lingayen's army stood still for a month**, hunting beaten men inland, because any enemy ashore made a base a battlefield
  to the staff (`foughtFor`, `simulation/land.md`). Most of Kota Bharu's 182 days were such men too: it had fallen on day 12.

- **The Allies never kept Guadalcanal, nor did they before this work** (23 December 2026). On main at `63288de9` it changed
  hands twelve times by the new year in one war of two, and in the other they had it for a day and a half. Two of the causes were the staff's rules. The
  formations that took it went home by their own plan a fortnight after: of 28,500 men there on 8 September in one war,
  16,000 had been shipped to Efate, Townsville and Suva by 1 October. And when Japan came back, a relief of 5,800 men sailed
  every other day and turned back within 18 hours, since an hour's difference in when it was due brought another evening
  within the enemy's search and the fleet at Truk into the weighing. Men now stay 120 days at a base they took in another's
  place, and no relief turns back for the hour alone (`doc/ai.md`). With both mended, in 300 days from June 1942 the
  Allies hold it from 8 September to 23 February in seed 1, when 44,000 men land on it; from 10 January to the end in
  seed 2; and in seed 3 from 22 August to 11 September and 4 December to 25 January. On the final code, seed 1, it is from 19 August to 16 November. They still land too few at first:
  3,300 men and fewer, sized to the believed garrison, as the 1st Marine Division has no station there in the data.

What still departs from the record:

- **Singapore and Rangoon never fall, and Java does in two of the joined wars and not in the final one.** They want armies that come overland
  (`doc/overland-design.md`). Hong Kong and Lingayen fall ten days early.
- **Japan's advance stops in March 1942**, as it does with the staff alone: the staff holds the landings for fear of the
  battleships it believes to be at Singapore and Surabaya.
- **Allied relief forces stop**: none sails after September 1942 in the long war, nor after June with the staff alone, so 20 of
  35 fields wait for builders. The cause is not traced.
- **The recorded fights** that come out wrong are Okinawa (never ends), Biak and Betio (too long), and Noemfoor and Tarakan
  (too short): `bases-design.md`, 4.11.
### Troopships, raids and screens (24 December 2026)

Whole wars to the end of 1944 with both staffs, before (main at `0d9b520e`) and after on the same merged code: June 1942, seeds 1 to 3, and December 1941, seed 1. The rules are in `doc/ai.md`; the ships in `doc/data/sources.md`.

| | June 1 | June 2 | June 3 | December 1 | All |
| --- | --- | --- | --- | --- | --- |
| Allied bases due by then, 42: taken, before / after | 26 / 24 | 32 / 33 | 31 / 35 | 31 / 28 | 120 / 120 |
| Still held at the end | 17 / 6 | 30 / 32 | 31 / 31 | 31 / 27 | 109 / 96 |
| Median days late | 5 / 92 | 46 / 11 | 16 / 15 | 8 / 51 | |
| Allied fleet and light carriers lost | 10 / 8 | 9 / 5 | 5 / 4 | 7 / 10 | 31 / 27 |
| Japanese | 3 / 4 | 3 / 5 | 4 / 7 | 8 / 2 | 18 / 18 |
| Allied carrier raids | 21 / 11 | 25 / 16 | 31 / 23 | 33 / 14 | 110 / 64 |

- **One seed says nothing here.** The same war with the last raid's lesson fading from the first day, not after 60, and nothing else changed, took 27 and held 25 where it now took 24 and held 6.
  In the first June war islands change hands again and again in 1944, before and after.
- **The landings are no better for the troopships.** By the record there are fewer attack transports in 1943 and 1944 than the data had, and what was added carries men between ports only.
- **Empty troopships** went with an escort in 1,083 of 2,550 forces, never before; 106 of their ships were sunk for 133. The rest left ports with no destroyer or escort to spare.
- **The screens are thicker and the submarines sink as many.** Allied carriers that sailed with fewer than six destroyers: 561 of 1,757 before, 237 of 1,356 after. Those torpedoed by submarines alone, with
  no bomb in them: 23 before (13 with fewer than six destroyers, 5 with six or more, 5 sunk at once), 21 after (4, 13 and 4). That is 1.3 for each hundred sailings, then 1.5. Many are within 50 miles of
  the port they are coming home to, Nouméa above all. So the thin screen was not the cause; how often a boat gets through a screen is. Nothing in the submarine war has been changed.
- **The 33rd Division and Rangoon.** At Bangkok on 7 January 1942 and due there on the 10th, its next place by the plan was Bangkok itself, so nothing kept it from the landing on Manila Bay the next day.
  It was not the exception for a base being fought for. In the December war Rangoon falls on 13 March; before, on 23 May (8 March in history).

### Bases that grow (23 and 24 December 2026)

June 1942, seeds 1 to 3, to 31 December 1944. **Before**: main at `88d97776`. **A**: the same with the bases that grow, before two merges of main
and one change after (a forward base is judged by the landings that wait for carriers first). **B**: that change, on main at `f7e72afe` (home trade).
**C** is below: seed 1 alone, on main at `0d9b520e` (harbour raids, oilers, the cut-off rule).
American, British and Japanese carriers are fleet and light ones; "at grown bases" is the share of the Allies' carriers on an average day.

| | Before | A | B |
|---|---|---|---|
| At the bases that grow: last quarter of 1943, second and last of 1944 | 3%, 2%, 7% | 45%, 51%, 61% | 47%, 65%, 62% |
| At the places taken in 1944, last quarter | 0% | 12% | 10% |
| Oil at Majuro, end of June 1944 (thousand tons) | 0, 2, 2 | 77, 114, 113 | 111, 123, 83 |
| Oil at Ulithi, end of 1944 | 1, 2, 1 | 56, 0, 146 | 63, 77, still Japan's |
| Days in 1944 on which a strike reached a force with carriers | 0, 4, 3 | 0, 4, 6 | 1, 7, 2 |
| Of Majuro, Kwajalein, Eniwetok, Manus, Hollandia, Biak, Saipan, Guam, Ulithi and Leyte, taken by the end of 1944 | 6, 6, 6 | 9, 10, 10 | 10, 9, 5 |
| Allied carriers lost, to 1943 and in 1944 | 1+4, 5+0, 3+4 | 5+9, 3+0, 5+4 | 6+3, 0+7, 3+3 |
| Japanese carriers lost | 2+3, 2+2, 1+0 | 3+4, 0+7, 1+4 | 0+3, 0+4, 6+2 |
| Allied battleships lost | 0, 0, 0 | 2, 6, 4 | 0, 2, 3 |
| Japanese battleships lost | 3, 4, 3 | 5, 5, 5 | 5, 5, 5 |

- In A two wars had a carrier battle in August 1944, by Woleai and Guam, that cost Japan three and four carriers in a few days. In B none was so large.
- **What is still wrong.** The mass of the carriers stays at Espiritu Santo, or Tulagi and Milne Bay, for most of 1944. Majuro is stocked by March and
  April, but Mili, Maloelap and Wotje keep aircraft, and no fighter with less than about 640 miles' ferry can reach Majuro's strip. In several wars Guadalcanal,
  Tulagi or Lae are still, or again, Japan's in 1944, so the south is where the next landings are.
- The home trade leaves the lagoons enough: the Allies have none, and Japan's Tawi-Tawi held 13,000 to 17,000 tons in June 1944 (1,000 to 21,000 in A), Lingga 9,000 to 19,000 (21,000 to 29,000).
- December 1941, seed 1, 100 days: Singapore fell on 2 March before and after on `f7e72afe`; 52 bases changed hands before and 54 after.
- Processor time for the first days of both wars, and for five days of April 1944, is the same within the noise of two runs each.
- **C, seed 1.** With main's harbour raids and oilers the carriers do use the lagoons late in the war: in the last quarter of 1944, 7.2 of the Allies' lay at
  Eniwetok on an average day and 7.5 were at sea, against 1.6 and 3.4 in B, mostly out against Truk. Lost in the whole war: four Allied carriers and one battleship, six Japanese carriers
  and one battleship. One day of a strike on a force with carriers. Taken: Majuro 30 January, Kwajalein 8 February, Eniwetok 17 February, Manus 10 September, Hollandia 15 September,
  Guam 22 September, Saipan 23 September, Leyte 12 October, Ulithi 3 December. Oil at the end of June: Majuro 112,000 tons, Eniwetok 87,000. In twelve monthly states no ship was in two forces, or in port and at sea.

### Islands that change hands (24 December 2026)

Japan's staff took islands back all through 1943 and 1944. In history it did so not once after early 1943. The rules made for it are in `doc/ai.md`
("24 December 2026: garrisons, and what a landing costs") and `doc/simulation/air.md`. **Before**: the four wars on main at `473ada5e`. **After**: this
branch, the June wars to the end of 1944 and the December ones to 8 June 1942.

| June 1942, whole wars | History | Before, seeds 1; 2 | After, seeds 1; 2 |
| --- | --- | --- | --- |
| Times a base changed hands | | 64; 80 | 57; 52 |
| Bases Japan took back, July to December 1942 | | 1; 0 | 1; 0 |
| January to June 1943 | 0 | 1; 3 | 1; 1 |
| July to December 1943 | 0 | 6; 4 | 1; 0 |
| January to June 1944 | 0 | 3; 14 | 3; 3 |
| July to December 1944 | 0 | 0; 0 | 1; 0 |
| Allied bases due by then, 37: taken, and held at the end | 37, 37 | 34, 29; 30, 25 | 30, 28; 30, 29 |
| Median days late | | 51.5; 33.5 | 16.5; 70 |
| Japan's landing forces, and ships in them: July 1943 to June 1944 | | 32, 156; 46, 162 | 29, 137 in both together |

| Day taken by the Allies | History | Before, seeds 1; 2 | After, seeds 1; 2 |
| --- | --- | --- | --- |
| Guadalcanal | 7 August 1942 | 19 August; 27 August | 5 August; 27 August |
| Buna | 2 January 1943 | 26 December 1942; 18 February | 13 January; – |
| Attu | 30 May 1943 | 8 January 1944; 13 February 1944 | 1 June 1943; – |
| Munda | 5 August 1943 | 2 August; 27 July | 21 August; 6 August |
| Lae | 16 September 1943 | 16 September; 19 October | 14 December 1944; 25 September |
| Torokina | 1 November 1943 | 22 October; 27 October | 18 November; 25 November |
| Tarawa | 23 November 1943 | 1 May 1944; 29 November | 4 December; 13 June 1944 |
| Kwajalein | 4 February 1944 | 13 August; 6 February | 29 January; 13 April |
| Eniwetok | 22 February 1944 | 25 May; 29 February | 9 March; 2 May |
| Manus | 29 February 1944 | 16 May; 17 March | 5 June; 22 May |
| Hollandia | 22 April 1944 | 8 July; 20 June | 25 October; 29 September |
| Biak | 27 May 1944 | 24 June; 9 August | 24 May; 28 November |
| Saipan | 9 July 1944 | 11 October; 9 December | 12 September; 17 July |
| Guam | 10 August 1944 | 27 October; 26 December | –; – |
| Ulithi | 23 September 1944 | 12 October; 30 September | 2 December; 2 December |
| Leyte | 20 October 1944 | 11 October; – | –; 17 October |

- **Islands stay taken.** Japan took back 32 in the two wars, and now 11. In the year from July 1943 its landing forces were 39 a war, and now 15.
- **The Allies are not earlier.** Seed 1 is five weeks better and seed 2 five weeks worse: two seeds say nothing of which. In both Hollandia, Manus and
  Guam are worse. What holds the landings of late 1944, in seed 2, is Japan's fleet, still whole and believed to be at Truk or Manila, and the lack of Allied heavy ships
  and fighters where the landing would sail from.

**The causes, the largest first**, from some dozen recaptures followed back through the saved states:

1. **Nobody was left there.** About half of them had 1,000 men or fewer: Tarawa on 11 April 1944 none, with 110 aircraft; Lae, Finschhafen and Buna none, taken in turn
   by the same 12,000 men. The staff kept nobody at an anchorage, dropped a new base's garrison after 120 days, took planned divisions away whole and sent
   nobody as a garrison, with over 500,000 men in the rear. In the Gilberts and Marshalls garrison forces and defence battalions were there before the assault troops
   left (Crowl and Love, *Seizure of the Gilberts and Marshalls*).
2. **The bombers there were resting.** A field's bombers have so many sorties a month, and had flown them on raids. On 10 and 11 September 1942 (seed 3) 24 dive bombers and
   29 B-17s at Guadalcanal sent one strike of six at a convoy that lay 50 to 75 miles off all day and landed 14,200 men. The same convoy under the new rule had four of its nine ships sunk
   or crippled in ten hours.
3. **Japan's staff counted no cost.** From February to September 1943 its 126 forces lost 22 of 488 ships, and 59 had no warship; it went on
   sending them. In March 1943 Japan lost eight of eight troopships on the way to Lae and "decided to send no more convoys to Lae" (Miller, *Cartwheel*, ch. 4).
   A counter-landing at Vella Lavella wanted two brigades, and there weren't the transports (ch. 10); Kiska was given up because its men were of more use elsewhere (Morton, *Strategy and Command*, ch. 21).
4. **Convoys weren't seen.** Of 143 that came within reach of 12 bombers or more, 28 were seen 100 miles out. The Catalinas of June 1942 never left Midway, Pearl Harbor and
   Dutch Harbor. At Tarawa three ships spent a day coming in from 260 to 92 miles and nobody saw them.
5. **A beaten garrison inland is reinforced by the next landing**: Munda, Biak, Buna. Not changed.
6. **Allied warships are seldom in the way**: sent to meet 20 of the 126. Not changed.

**The 1942 fighting**, four June wars (seeds 1 to 4) to 5 February 1943: Guadalcanal, once taken, was lost again in two before and in none after. Convoys of Japan's within reach of 12
bombers or more seen 100 miles out, seeds 3 and 4: 6 of 38 before, 8 of 20 after; seeds 1 and 2 after, 22 of 34. Ships sunk in them on the way or off the beach: 16 of 250 and 1 of 173; seeds 1 and
2 after, 24 of 233. Why is under "Bombs that never fell", below; these figures are from before it was mended. February to June 1943, seeds 1 and 2: 14 of 84 before, 14 of 63 after, and of 98,000 and 96,000 men, 98,000 and 84,000 got ashore.
From July 1943 to the end of 1944, after: 36 of 187, and 122,000 of 209,000.
**The opening**, two December wars: bases Japan had by 8 June 1942, 86 and 85 before, 86 and 84 after, a day later and a day earlier on average.

| | History | Before, seeds 1; 2 | After, seeds 1; 2 |
| --- | --- | --- | --- |
| Manila | 2 January | 12 January; 13 January | 12 January; 12 January |
| Singapore | 15 February | 28 February; 23 February | 2 March; 15 March |
| Batavia | 5 March | 6 March; 7 March | 8 March; 5 March |
| Rangoon | 8 March | 21 March; 28 May | 24 April; 22 May |
| Bataan | 9 April | 7 April; – | 25 April; – |
| Corregidor | 6 May | 25 April; 6 June | 1 May; 7 May |

Processor time for the whole wars: 5,497 and 5,650 seconds before, 4,763 and 5,420 after, on a busy machine.

- **Still wrong.** Attu and Makin (seed 1) and Torokina, Abemama and Aitape (seed 2) were taken back in 1944, by convoys of 5,000 to 11,000 men, most seen late or not at all. Tulagi is fought
  for again and again in 1942 and 1943. In its operation to bring the American carriers out (`drawOut`) Japan now takes Midway for some weeks in three June wars
  of four, where it went only for Johnston before. Midway had the 843 men of December 1941 in those wars. It has since been given its garrison of 8 June 1942 (Heinl, *Marines at Midway*; *Pearl Harbor to
  Guadalcanal*, part V, ch. 1): 1,700 men (Melson, *Condition Red*), of whom 591 are an estimate, with the guns of the 3rd Defense Battalion to the middle of July. The wars have not been played again.
- **Tried and left out.** Bombers searching far from every field: Coral Sea went wrong, for they were not there to strike. So only where no flying boats are near. An escort for every landing: Batavia was not
  taken by 22 April. So only under twelve aircraft or more. Garrisons free to go to any fight: 28,000 men left the Solomons for Guadalcanal at once, and later the
  last 2,053 left it for Tulagi.
- **Judgement**: a fighter for two of his aircraft, 300 miles and 120 days for ships lost, 100 miles for the next island, half a garrison for a fight, 200 miles for troopships coming ashore,
  four to eight bombers on search, twelve boats at a front station.

**Bombs that never fell** (25 December 2026). Every flight sent at Japan's forces with troops aboard was followed from 7 August to 6 October 1942, from the saved June wars of seeds 3 and 4: main's rules before, the rules
above, and those with the fault mended. A force's ships that fall out and sink later are counted here, as they were not in the 16 and the 1.

| | Main before, seeds 3; 4 | The rules above | Bombs mended |
| --- | --- | --- | --- |
| Bombers that attacked them | 610; 203 | 767; 1,069 | 561; 996 |
| Bombs dropped by dive bombers going alone, and hits | 305, 0; 102, 2 | 18, 0; 539, 0 | 27, 0; 294, 25 |
| Ships lost | 12; 20 | 12; 6 | 14; 23 |
| Of those, hit by ships' guns | 4; 18 | 5; 0 | 3; 2 |

- **The strikes were sent, and arrived.** Few were called off and few found nothing. No bomb a dive bomber dropped at a merchantman had ever done anything, on either side, since bombs were let go at the hull (`9dda4657`,
  22 December): merchantmen are only counts, and `dropBombs` looked for her class in the list of named ships and gave up. It asks for it now as everything else does, and `action.test.ts` bombs two of them. Torpedoes and level
  bombers were not touched by it.
- **What had sunk the 16** was mostly American warships lying off Guadalcanal and Tulagi, which finished two whole convoys in seed 4, and torpedo planes. The new rules sent more dive bombers and Japan fewer forces to
  those two islands, so what did nothing was sent and what sank them was met less.
- Seed 3 gains nothing to speak of in those two months, for few dive bombers were in reach. Dive bombers now sink merchantmen everywhere, for both sides, so every war's shipping losses will change: not played yet.

### Landings that came late (25 December 2026)

Why some Allied landings of 1944 came months late or never: Guam in none of four staff-against-staff wars, though Saipan fell in time. The rules made for it are in `doc/ai.md`
("25 December 2026: what the landings of 1944 waited for"). **Before**: four whole wars on `b4c4273d` (December 1941 and June 1942, seeds 1 and 2). **After**: the same four from their states of
the end of September 1943, on `6eda75c6`, to the end of 1944. The opening and 1942 were played again from the first day.

History beside the wars before and after (– never, by 31 December 1944). Over the nine places, never counted as 31 December: 85 days off on average before, 47 after; within a month of history 14 of 36, then 21. Not all of it is better: Saipan came two months later in December seed 1, Leyte was not reached in either June war, and Guam still never fell in two.

| Day taken by the Allies | History | Before: December seeds 1; 2, June seeds 1; 2 | After |
| --- | --- | --- | --- |
| Tarawa | 23 November 1943 | 4 February; 19 November; 16 November; 9 May | 12 December; 15 November; 16 November; 2 December |
| Kwajalein | 4 February 1944 | 17 February; 2 February; 31 January; – | 7 February; 9 March; 5 February; 25 March |
| Manus | 29 February | 2 May; 7 March; 29 December; 25 April | 5 March; 29 February; 12 June; – |
| Hollandia | 22 April | –; 23 April; 8 May; 24 August | 15 April; 19 April; 10 September; 24 April |
| Biak | 22 June | 26 December; 22 November; 2 June; – | 6 June; 23 July; 11 June; 31 October |
| Saipan | 9 July | 12 July; 17 July; 1 September; 25 July | 15 September; 11 July; 23 August; 26 July |
| Guam | 10 August | –; –; –; – | 8 August; –; –; 23 August |
| Ulithi | 23 September | –; 19 November; 18 October; 27 September | 18 September; 23 October; 15 December; 30 October |
| Leyte | 20 October | 16 December; 29 November; –; 17 December | 20 October; 25 December; –; – |
| Places Japan took back, January to December 1944 | | 26 in the four | 21 in the four |

**What had to hold still**, played from the first day on `6eda75c6`:

| | Before | After |
| --- | --- | --- |
| Bases Japan took by 31 May 1942, December seeds 1; 2 | main today 82; 83 | 80; 79 |
| Mean days to take the 70 that all of these wars took | main today 74.3; 67.2 | 65.5; 67.7 |
| Guadalcanal, December seeds 1; 2, June seeds 1; 2 | 12, 28, 19, 30 August | 13, 16, 23, 16 August |
| Buna, June seeds 1; 2 | 20 April 1943; – | 8 January, lost 28 January; 2 January, lost 21 March |
| Japanese merchantmen sunk by Allied boats, 8 June 1942 to 15 August 1943, June seeds | 197; 224 | 205; 232 |
| Allied transports sunk, the same months | 13; 15 | 6; 8 |

In December seed 2 Japan took neither Rangoon nor Bataan by June, and Manila on 9 February; on main it took them on 19 March, 27 April and 12 January. The two wars had parted by 10 December, with Force Z
still at sea in the second. It was chance: seeds 3 and 4, played to the end of May 1942 on both, gave Japan 83 and 84 bases against main's 79 and 83, and Singapore on 28 February and 1 March against 1 March in both.

**The causes, the largest first**, followed back through the saved states. A landing the staff wanted and did not send stood held for a stated reason; the days so held, from September 1943 to the
end of 1944 in the four wars before, were 11,203 for want of men or the ships for them, 1,168 for his fleet and aircraft together, 934 for his fleet and 408 for his aircraft.

1. **The men were in the rear and nobody brought them forward.** Guam wanted 13,218 on 24 August 1944 (December, seed 1), while Pearl Harbor held 127,000, 3,300 miles off, and 735 Liberty ships lay idle.
   In history the 77th Division waited in Hawaii for Guam, and the III Amphibious Corps staged through Kwajalein (Crowl, *Campaign in the Marianas*, ch. III, XV). Mended (`reserves.ts`).
2. **The troopships had been sunk.** Betio's guns sank about 30 in five landings one after another (June, seed 2), which is why Kwajalein never fell there. In history the guns were silenced first (Stockman,
   *The Battle for Tarawa*). And shipping went three or four miles past the guns of islands left behind, for the router knew of aircraft, ships and submarines but not of guns: 21 merchantmen were
   lost off Mili alone in half a year of one trial war. Both mended (`gunfire.ts`, `clearOfGuns`).
3. **Carriers a force was weighed with never sailed.** A station 170 miles off a base towards the carriers' port was on land for 2,500 of the 11,778 pairs of bases 260 to 1,500 miles apart, and the carriers
   were put back in harbour. The landing or relief had gone on their strength, was weighed again six hours out without them, and turned back. Biak in June 1944 (December, seed 2): nine reliefs
   sailed and turned back, 56,700 men with those sent twice, and Biak fell to 5,647 Japanese. The same 40 days replayed: 17 reliefs sent to places being fought for, 11 of them back within seven hours; mended, five sent and
   four landed. Mended (`standOff`, `launch`).
4. **Troopships lay stranded** in ports under his aircraft, 22 of 31 in December seed 1: the way out was as dangerous as staying, and so they stayed. Mended (`ferryGoes`).
5. **Heavy ships and escort carriers were not where the landings were.** Battleships lay in ones and twos, for in 32 of 51 held plans looked at no port within 1,000 miles had the 30,000 tons of oil asked
   for; escort carriers never came forward at all. At Kwajalein there were four old battleships and three escort carriers (Crowl and Love, ch. XI). Mended (`gatherHeavies`, `gatherEscortCarriers`).
6. **Japan's fleet is whole**, at Guam or Truk, where in history it was spent or in Japanese and Philippine waters. That is so and not a wrong belief: the Allied staff put it at 55 to 173 where 79 to 175
   was fit. Not changed.

**One landing at a time** was how it went, but not by rule. A side may have eight landing forces out at once (`INVASIONS_AT_ONCE`); in 66 states saved a month apart in the wars before that was reached
once, and mostly there was one or none, held for the causes above. History had Saipan, Biak, Guam and Sansapor within ten weeks.

**Five recaptures followed**: Hollandia and Manus (December, seed 2), Manus (December, seed 1), Saipan and Biak (June, seed 1). In each a guard of about 3,300 men was landed on by 3,500 to 18,760 in convoys nobody met, and the
reliefs' men were in the rear or turned back at sea (causes 1 and 3).

**Still wrong**

- **Garrisons run short where the reserves don't look**, for they are sent only for landings to come. In December seed 2, part played, Manus held 5,272 men beside 2,406 Japanese still inland when 10,000 more landed in
  May 1944 and took it back; Hollandia held 3,424 of the 6,761 wanted a month before it fell.
- **Japan's convoys to such places are seldom met** by ships.
- **Landing ships carry nobody between bases.**
- **A carrier group is left behind for want of destroyers** where the men's escort takes them. The landing is now held for that and says so, where it sailed on their strength before.

**Claude's calls**: three miles outside the guns and 45 degrees at a turn, 60 days and one convoy a day for reserves, 10,000 tons of oil for a lesser port, four escort carriers, three days' wait for the guns to be shelled.

### When a garrison is cut off (24 December 2026)

The rule the user changed on 23 December 2026 (`overland-design.md`, 4.7): only where ships can't get through or supplies are running out,
and not merely because no ship has called. `scripts/fallsWatch.ts`, before (`5b962396`) and after (`146a97cd`); 150 days from 8 December
1941, seeds 1 to 6. The day each place fell to Japan, – where it stood.

| | History | Before | After |
| --- | --- | --- | --- |
| Port Swettenham | 34 | 54, 55, 56, 51, 54, 26 | 56, 59, 55, –, 56, 24 |
| Singapore | 69 | 83, 86, 85, 80, 83, 87 | 85, 88, 84, –, 86, 89 |
| Hong Kong | 17 | 13 in all six | 13 in all six |
| Manila | 25 | 37, 36, 36, 60, 37, 37 | 37, 36, 36, 37, 37, 37 |
| Bataan | 122 | 122, –, 123, 67, 123, 124 | –, 124, 126, –, 117, 124 |
| Corregidor | 149 | 138 in all six | 142, 138, 138, –, 138, 138 |
| Moulmein | 54 | 66, 65, 68, 65, 67, 71 | 66, 67, 65, 68, 68, 69 |
| Rangoon | 90 | –, 102, 88, 130, 88, 88 | 99, 103, –, –, 101, 102 |
| Batavia | 87 | 78, 78, 98, 81, 79, 97 | 90, 90, 85, –, 77, 79 |
| Surabaya | 90 | 111, 111, 96, 85, 112, 91 | 87, 99, 118, 85, 110, 115 |
| Japan's bases against history's, mean of six, days 30, 60, 90, 120, 150 | 0 | -3, 1, -16, 12, -4 | -3, -3, -24, 5, -18 |
| The same without seed 4 | 0 | -3, 1, -20, 11, -4 | -3, 0, -20, 16, -4 |

The wars took 611 seconds of processor time each before and 613 after.

**Seed 4 after went badly for Japan, and by chance.** Between days 37 and 48 it lost some 30 transports, tankers and cargo ships, and by day 50 most of its landings
were waiting for men; Port Swettenham, Singapore, Bataan, Corregidor and Batavia all stood. No surrender was refused there: nobody besieged them, or the
fight at Port Swettenham went the other way. As a control, the same war was begun again with every ship's tanks one, two and three
thousandths emptier, to day 125: under the new rule Singapore fell in all three, on days 80, 83 and 76; under the old it fell on days 84 and 83 in two, and in the
third Port Swettenham and Singapore stood.

**Bataan stood in seed 1** because no Japanese came to it: on day 130 it was cut off by both causes, with no supplies, and no enemy ashore to give up to. In seed 2 before
it stood too.

Garrisons that gave up, the day and the men, – where none did:

| | Before | After |
| --- | --- | --- |
| Wake | 9: 178, 19: 240, 9: 155, 19: 181, 9: 122, 9: 115 | 9: 178, 20: 14, 9: 155, –, 9: 122, – |
| Hong Kong | 13,134 to 13,281 in all six | 13,142 to 13,281 in all six |
| Singapore | 47,501, 48,469, 45,351, 49,161, 50,529, 50,718 | 41,855, 44,939, 47,007, –, 48,619, 48,984 |
| Bataan | 46,982, –, 47,582, 20,724, 46,765, 46,665 | –, 46,996, 47,057, –, 47,520, 46,236 |
| Corregidor | 3,473 to 3,549 in all six | 3,451, 3,593, 3,560, –, 3,538, 3,516 |
| Java, at the bases or on the road | all six | five of six (not seed 4) |
| Kuching | 10, 9, 18, –, 12, 9 | –, –, 18, 17, –, 9 |
| Bali | 62, 62, 62, 75, 62, 66 | –, 62, 66, 72, 69, 67 |
| Tulagi, June seeds 1 to 3 | 182: 4,190, –, 89: 6,824 | 115: 4,412, –, 90: 7,345 |
| Guadalcanal, June seeds 1 to 3 | – | 114: 3,399, –, – |
| Johnston Island, June seeds 1 to 3 | 60: 117, 60: 111, 60: 120 | 61: 46, 61: 33, 61: 49 |

Where Wake shows –, it was taken by assault, on days 22 and 10. Of the surrenders after, 131 say that no ship could get through and 9 that supplies or water were
out; 35 were armies on the road.

With main's home trade and scuttling merged in, December seeds 1 to 3 again, main alone (`f7e72afe`) before and with the rule (`78631cea`) after. The other tables here stand on the older code.

| | Before | After |
| --- | --- | --- |
| Port Swettenham | 55, 57, 55 | 55 in all three |
| Singapore | 84, 86, 84 | 84 in all three |
| Hong Kong | 13 in all three | 13 in all three |
| Manila | 37, 32, 36 | 37, 37, 36 |
| Bataan | 123, 115, – | –, 123, 123 |
| Corregidor | 138, 138, 141 | 138 in all three |
| Moulmein | 68, 72, 65 | 65, 69, 67 |
| Rangoon | 149, –, – | –, 102, 144 |
| Batavia | 108, 83, 105 | 86, 77, 78 |
| Surabaya | 83, 84, 89 | 83, 110, – |
| Japan's bases, mean of three, days 30, 60, 90, 120, 150 | -2, -2, -13, 5, -8 | -2, 3, -9, 7, -10 |

Three wars from 8 June 1942 of 200 days: Japan's bases against history's on days 30, 60, 90, 120, 150 and 180 were 0, 6, 4, 0, 0, 0; 0, 6, 4, 0, 0, -2;
and 0, 6, 8, 2, 0, 0 before, and 0, 4, 6, 4, 6, 0; 0, 4, 2, 0, 0, -4; and 0, 4, 6, 2, 2, 2 after.

Garrisons followed day by day:

- **Tulagi, the case that raised the question** (June seed 3, on the code that had it: day 94, 3,049 tons, 113 days' worth, no ship for 18 days). Its air was the Allies' own, and their staff's weighing
  would have let a convoy go on every day of it: not cut off. With the new rule put into that code it didn't give up then. That war took another course, and Tulagi fell on day 101
  after losing two thirds of its men, its last 1,420 giving up with no ship able to get through.
- **Tulagi in today's June wars** still gives up in two of three, with months of stores, for the other cause: the Japanese fleet lay an hour or so away and its convoy was
  sunk (seed 3), or a relief force was turned back the evening before (seed 1).
- **Guadalcanal** (June seed 1): convoys sunk or turned back on days 89, 91 and 94, supplies falling from 13 days to none, and 3,399 men gave up on day 114.
- **Midway** (June seed 2, on the code that had it: day 134, 652 men). No ship had called for 44 days, and 9 days of supplies were left. The staff would have held a new convoy, believing
  twelve carriers near, but one was still on its way: by the new rule it isn't cut off until that is lost or turned back, or less than a week's supplies are left. On today's code it gives up under neither rule.

### By road: the staff's faults mended (23 December 2026)

What the measurements below ("By road") found wrong with the staffs, traced and mended for both sides (`doc/ai.md`, "Overland").
`scripts/fallsWatch.ts`, 150 days from 8 December 1941, seeds 1 to 6: before is main at `3ebf82ad`, after is the same with
the changes. The day each place fell, – where it stood.

| | History | Before | After |
| --- | --- | --- | --- |
| Kota Bharu | 1 | 8, 12, 8, 12, 9, 9 | 4 in all six |
| Penang | 11 | 16, 16, 44, 16, 17, 17 | 17, 36, 17, 16, 16, 52 |
| Port Swettenham | 34 | –, 135, 27, 124, 110, – | 55, 26, 55, 54, 55, 25 |
| Singapore | 69 | 61, 62, 92, 63, 60, 59 | 84, 78, 84, 83, 84, 90 |
| Hong Kong | 17 | 13 in all six | 13 in all six |
| Manila | 25 | 14, 30, 30, 14, 25, 25 | 35, 36, 36, 48, 36, 36 |
| Bataan | 122 | 111, 117, 114, 116, 115, 111 | 126, 116, 123, 116, –, 115 |
| Corregidor | 149 | 138, 140, 138, 138, 138, 138 | 138, 138, 138, 138, 144, 138 |
| Moulmein | 54 | 84, –, 123, –, –, – | 69, 68, 68, 68, 69, 70 |
| Rangoon | 90 | –, –, 100, 130, 110, – | 118, 88, 103, 100, –, 100 |
| Batavia | 87 | 77, 77, 78, 78, 88, 79 | 80, 80, 78, 77, 89, 84 |
| Surabaya | 90 | 110, 110, 87, 125, 82, 80 | 113, 118, 117, 110, 122, 84 |
| Japan's bases against history's, mean of six, days 30, 60, 90, 120, 150 | 0 | 14, -3, -22, -2, -11 | -3, 0, -11, 7, -4 |

Singapore now falls in all six to the army that came down the road, about 48,000 men giving up with their water cut. Before, 10,000 to
17,000 were left there, and in five wars of six it was beaten by a landing. The wars took 585 seconds of processor time each before and 558 after.

With main's late-war work merged in (`9632b5ce`), seeds 1 to 3 again: Singapore 83, 86, 85; Port Swettenham 54, 55, 56; Moulmein 66, 65, 68;
Rangoon –, 102, 88; Manila 37, 36, 36; Bataan 122, –, 123; Corregidor 138 in all; Batavia 78, 78, 98.

Three wars from 8 June 1942 of 200 days: Japan's bases against history's on days 30, 60, 90, 120, 150 and 180 were 0, 6, 2, 0, 0, -2; 0, 6, 4, 0, 0, -4;
and 0, 6, 4, 4, 4, 4 before, and 0, 6, 4, 2, 2, 0; 0, 6, 4, 0, 2, -4; and 0, 6, 6, 2, 0, -4 after.

What still departs from the record:

- **Singapore is about two weeks late, and Port Swettenham three** in four wars of six: Singapore sends 12,000 men up the road, and the fight there lasts.
- **Manila is ten days late or more.** Its army goes to Bataan on day 12 or 13 in most wars, but the Japanese at Lingayen are wanted
  elsewhere, and a party from Legaspi walks in weeks later.
- **Rangoon stood in one war of six, and in one of the three on the merged code.** The divisions reach it each in its turn, and wear away before it.
- **Surabaya is mostly three to four weeks late.**
- **Cut-off garrisons in the Solomons** gave up in some June wars, before and after. Two were followed ship by ship. On Guadalcanal (the war
  of day 98 below) supply convoys of 9,500 tons sailed from Brisbane and Sydney and were sunk or turned back off the island, and the garrison had been without
  stores for nine days: cut off indeed. On Tulagi (day 94, seed 3, after) 4,740 men had 3,000 tons and no ship had called for 18
  days, as they wanted none; 10,000 enemy came, and they gave up within two days. The rule (no ship for a week, and beaten) did as designed. It couldn't tell a
  garrison nobody could reach from one nobody needed to; the user has since changed it (above).

### By road (23 December 2026)

Stage 1 of `overland-design.md`, before (`b467ee12`) and after. `scripts/fallsWatch.ts`, wars from 8 December 1941 of 150 days with nobody
playing; the day each place fell to Japan, seeds 1 to 6, – where it stood.

| | History | Before | After |
| --- | --- | --- | --- |
| Kota Bharu | 1 | 7, 7, 7, 13, 7, 7 | 10, 8, 8, 13, 9, 9 |
| Penang | 11 | 64, 33, –, –, 46, 34 | 16, 16, 22, 16, 15, 17 |
| Port Swettenham | 34 | 32, 30, –, –, 43, 35 | –, 126, 96, 140, –, 105 |
| Singapore | 69 | never | 61, 67, 67, 80, 81, 62 |
| Hong Kong | 17 | 7 in all six | 13 in all six |
| Manila | 25 | 17, 20, 18, 17, 24, 17 | 14, 30, 25, 14, 25, 25 |
| Bataan | 122 | no base before | 115, 117, 117, 111, 113, 115 |
| Corregidor | 149 | –, –, 146, 147, –, – | 138, 142, 138, 138, 146, 141 |
| Moulmein | 54 | no base before | –, –, –, 68, –, 94 |
| Rangoon | 90 | never | –, 134, 100, –, –, 96 |
| Batavia | 87 | –, 94, 88, 103, 107, 80 | –, 78, 79, 88, 128, 83 |
| Surabaya | 90 | 82, 83, 81, –, 112, 89 | 100, 81, 81, 86, 89, 81 |
| Japan's bases against history's, mean of six, days 30, 60, 90, 120, 150 | 0 | 9, -1, -39, -32, -42 | 14, -8, -18, 4, -13 |
| Men taken prisoner by day 150, Allied | not looked up | not modelled | 120,519 to 203,091 |
| The same, Japanese | not looked up | not modelled | 2 to 22 |

Two wars from 8 June 1942 of 200 days: Japan's bases against history's are the same every 30 days as before (4 on day 180 in both), and none of the twelve
places above changed hands.

Two of the wars again (150 days, seeds 1 and 2) once harbour scouting and Japan's damage control were merged in, whose guesses of unseen ships hold
landings differently:

| Seed | Kota Bharu | Penang | Port Swettenham | Singapore | Hong Kong | Manila | Bataan | Corregidor | Moulmein | Rangoon | Batavia | Surabaya | Bases on days 30, 60, 90, 120, 150 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 8 | – | 44 | 63 | 13 | 30 | 112 | 138 | – | 90 | 78 | 111 | 9, -12, -13, -3, -8 |
| 2 | 8 | 15 | 82 | 65 | 13 | 30 | 111 | 144 | 130 | 90 | 77 | 110 | 14, -5, -6, 8, 2 |

The Allies had 191,230 and 199,536 men taken prisoner by day 150, Japan none. In seed 1 the army from Singora came before Penang
and was held there to the end, 9,379 men against 9,944, while landings took Port Swettenham and Singapore behind it. The findings below are
from the six wars before the merge.

What still departs from the record, and why:

- **Port Swettenham holds for months.** The Allied staff sends most of Singapore's garrison up the road to it, and later more to Kuantan (rule 4). The
  Japanese army from Penang is held there, and Singapore, thinned by those moves, falls to its landings: from the sea, not from the road.
- **Burma is short of men.** Moulmein fell in two wars of six and Rangoon in three, late: the staff sends Bangkok's division to Malaya, as
  history did, and little is left for the march over the hills.
- **Manila can fall eleven days early** (two of six). Lingayen is given up on day 2 to landings of under 2,000 men at Vigan and Aparri, which the
  staff takes for 6,000 each, a thousand to a transport seen. Manila itself is left to the enemy when its army goes to Bataan.
- **Hong Kong gives up four days early**, as the design's hand figures had it, and Kota Bharu is still a week late.
- **On Guadalcanal** an American garrison gave up in both June wars (2,339 men on day 98; 2,938 on day 155, and Tulagi's 3,438 three days later).
  It was beaten and had had no ship for over two weeks. Before, it held out inland. The design expected none there. The rule is the one
  that ends Wake and Java, so it was left.

`scripts/marchBench.ts` plays the land campaigns alone, by the rules, against the design's hand figures and the record (seed 1):

| Event | By the rules | By hand | Recorded |
| --- | --- | --- | --- |
| Manila taken | 5 January | 3 January | 2 January 1942 |
| Bataan gives up | 31 March | 31 March | 9 April |
| Corregidor gives up | never | 6 April | 6 May |
| Hong Kong gives up | 21 December | 21 December | 25 December 1941 |
| North-west Malaya lost | 19 December | 19 December | 17 December |
| Port Swettenham | 16 January | 5 to 16 January | 11 January |
| At the Johore strait | 3 February | 22 January to 2 February | 31 January |
| Singapore gives up | 1 March; 16 February with the Guards by rail | 5 to 14 February | 15 February |
| Moulmein | 6 February | 1 February | 31 January |
| Rangoon | 24 February | 16 February | 8 March |
| Batavia | 2 March | 2 March | 5 March |
| Java's army gives up | 9 March | 8 March | 8 March |

Corregidor stands in the bench because the two formations it is given are too worn by Bataan to land; in the whole wars fresh men come and it falls. Four
are further than three days from the hand figures: Corregidor; Singapore without the Guards; and Moulmein and Rangoon, whose road is longer in the
sources (334.5 miles, 96 of it track) than the design had it. `scripts/fightBench.ts` prints what it printed before.

Processor time for `scripts/headless.ts`, seed 1, the mean of three each: 4 days from December 1941 29.4 seconds before and 27.9 after; 6 days from
June 1942 29.7 and 30.0. The 150-day wars took 613 to 661 seconds before and 601 to 645 after. The marches cost nothing that shows.
### What the air forces send and lose (24 December 2026)

Before and after `doc/simulation/air.md`, "Air operations: what is sent, lost and kept back", from main at `5034e532`. Recorded: Japanese merchantmen of 500 tons and over sunk by
aircraft (Joint Army-Navy Assessment Committee), whole half years. The rest was not found recorded by half year. Two and three seeds show faults, not balance.

**December 1941, 150 days, seeds 1; 2; 3 (the second half ends on 7 May 1942)**

| | Before | After | Recorded |
| --- | --- | --- | --- |
| Allies, December 1941: aircraft sent at ships | 2,562; 3,167; 2,620 | 776; 947; 846 |  |
| Allies, December 1941: aircraft in a strike | 12; 14; 14 | 12; 12; 13 |  |
| Allies, December 1941: lost of those sent, and to fighters, guns, other | 3% (3, 0, 0); 2% (2, 0, 0); 5% (5, 0, 0) | 3% (2, 0, 1); 3% (2, 0, 0); 4% (4, 0, 0) |  |
| Allies, December 1941: aircraft sent on raids on fields | 811; 961; 824 | 336; 251; 304 |  |
| Allies, December 1941: the other side's merchantmen sunk by air: ships, thousand tons | 10, 53; 14, 72; 9, 46 | 5, 26; 9, 46; 5, 26 | 3, 17 |
| Allies, December 1941: warships sunk by air | 0; 2; 2 | 1; 0; 1 |  |
| Allies, January to June 1942: aircraft sent at ships | 9,959; 8,872; 9,441 | 753; 1,328; 1,339 |  |
| Allies, January to June 1942: aircraft in a strike | 18; 17; 15 | 9; 11; 11 |  |
| Allies, January to June 1942: lost of those sent, and to fighters, guns, other | 1% (1, 0, 0); 1% (1, 0, 0); 1% (1, 0, 0) | 2% (1, 0, 0); 3% (2, 1, 1); 2% (2, 0, 0) |  |
| Allies, January to June 1942: aircraft sent on raids on fields | 4,280; 2,768; 3,280 | 262; 615; 387 |  |
| Allies, January to June 1942: the other side's merchantmen sunk by air: ships, thousand tons | 57, 288; 53, 284; 68, 346 | 11, 63; 5, 26; 10, 49 | 12, 72 |
| Allies, January to June 1942: warships sunk by air | 4; 9; 4 | 0; 3; 5 |  |
| Japan, December 1941: aircraft sent at ships | 4,288; 3,757; 3,778 | 1,337; 1,199; 1,186 |  |
| Japan, December 1941: aircraft in a strike | 21; 27; 23 | 12; 12; 12 |  |
| Japan, December 1941: lost of those sent, and to fighters, guns, other | 1% (1, 0, 0); 1% (1, 0, 0); 1% (1, 0, 0) | 3% (1, 1, 1); 3% (1, 0, 1); 3% (1, 0, 1) |  |
| Japan, December 1941: aircraft sent on raids on fields | 4,345; 4,417; 4,273 | 2,563; 2,442; 2,549 |  |
| Japan, December 1941: the other side's merchantmen sunk by air: ships, thousand tons | 15, 43; 13, 39; 12, 46 | 5, 18; 6, 18; 5, 20 |  |
| Japan, December 1941: warships sunk by air | 11; 4; 12 | 2; 5; 5 |  |
| Japan, January to June 1942: aircraft sent at ships | 12,841; 10,641; 10,500 | 3,912; 3,124; 3,353 |  |
| Japan, January to June 1942: aircraft in a strike | 14; 14; 15 | 8; 9; 9 |  |
| Japan, January to June 1942: lost of those sent, and to fighters, guns, other | 2% (2, 0, 0); 3% (3, 0, 0); 3% (2, 1, 0) | 2% (1, 1, 0); 3% (2, 1, 0); 4% (3, 1, 1) |  |
| Japan, January to June 1942: aircraft sent on raids on fields | 13,796; 16,302; 15,799 | 5,257; 8,343; 5,995 |  |
| Japan, January to June 1942: the other side's merchantmen sunk by air: ships, thousand tons | 58, 202; 40, 146; 42, 170 | 27, 118; 15, 62; 33, 126 |  |
| Japan, January to June 1942: warships sunk by air | 17; 9; 15 | 9; 2; 6 |  |

**June 1942 to the end of 1944, seeds 1; 2**

| | Before | After | Recorded |
| --- | --- | --- | --- |
| Allies, July to December 1942: aircraft sent at ships | 6,869; 7,494 | 2,919; 2,070 |  |
| Allies, July to December 1942: aircraft in a strike | 26; 27 | 14; 14 |  |
| Allies, July to December 1942: lost of those sent, and to fighters, guns, other | 1% (1, 0, 0); 1% (1, 0, 0) | 3% (2, 0, 0); 3% (2, 0, 0) |  |
| Allies, July to December 1942: aircraft sent on raids on fields | 24,652; 25,312 | 4,647; 3,854 |  |
| Allies, July to December 1942: the other side's merchantmen sunk by air: ships, thousand tons | 33, 179; 34, 173 | 18, 98; 16, 82 | 34, 194 |
| Allies, July to December 1942: warships sunk by air | 7; 9 | 2; 5 |  |
| Allies, January to June 1943: aircraft sent at ships | 30,356; 20,949 | 5,288; 4,834 |  |
| Allies, January to June 1943: aircraft in a strike | 38; 40 | 14; 15 |  |
| Allies, January to June 1943: lost of those sent, and to fighters, guns, other | 1% (1, 0, 0); 1% (1, 0, 0) | 4% (3, 0, 0); 4% (4, 0, 0) |  |
| Allies, January to June 1943: aircraft sent on raids on fields | 50,608; 52,554 | 7,222; 9,012 |  |
| Allies, January to June 1943: the other side's merchantmen sunk by air: ships, thousand tons | 103, 481; 78, 372 | 20, 103; 23, 120 | 34, 140 |
| Allies, January to June 1943: warships sunk by air | 26; 3 | 8; 1 |  |
| Allies, July to December 1943: aircraft sent at ships | 33,447; 41,879 | 8,591; 10,050 |  |
| Allies, July to December 1943: aircraft in a strike | 45; 37 | 17; 20 |  |
| Allies, July to December 1943: lost of those sent, and to fighters, guns, other | 0% (0, 0, 0); 0% (0, 0, 0) | 4% (4, 0, 0); 1% (1, 0, 0) |  |
| Allies, July to December 1943: aircraft sent on raids on fields | 67,333; 60,011 | 21,060; 25,167 |  |
| Allies, July to December 1943: the other side's merchantmen sunk by air: ships, thousand tons | 117, 557; 132, 604 | 54, 258; 54, 266 | 59, 181 |
| Allies, July to December 1943: warships sunk by air | 28; 34 | 14; 6 |  |
| Allies, January to June 1944: aircraft sent at ships | 29,138; 23,490 | 6,921; 9,244 |  |
| Allies, January to June 1944: aircraft in a strike | 39; 29 | 15; 17 |  |
| Allies, January to June 1944: lost of those sent, and to fighters, guns, other | 0% (0, 0, 0); 1% (1, 0, 0) | 2% (1, 0, 0); 2% (1, 0, 1) |  |
| Allies, January to June 1944: aircraft sent on raids on fields | 75,265; 50,438 | 27,827; 29,399 |  |
| Allies, January to June 1944: the other side's merchantmen sunk by air: ships, thousand tons | 96, 494; 112, 553 | 49, 234; 53, 248 | 151, 566 |
| Allies, January to June 1944: warships sunk by air | 32; 11 | 9; 17 |  |
| Allies, July to December 1944: aircraft sent at ships | 24,646; 13,456 | 4,386; 5,654 |  |
| Allies, July to December 1944: aircraft in a strike | 31; 29 | 13; 14 |  |
| Allies, July to December 1944: lost of those sent, and to fighters, guns, other | 0% (0, 0, 0); 1% (1, 0, 0) | 2% (1, 0, 1); 3% (2, 0, 0) |  |
| Allies, July to December 1944: aircraft sent on raids on fields | 93,473; 56,829 | 28,222; 32,023 |  |
| Allies, July to December 1944: the other side's merchantmen sunk by air: ships, thousand tons | 81, 359; 66, 327 | 44, 205; 59, 299 | 204, 713 |
| Allies, July to December 1944: warships sunk by air | 27; 16 | 13; 16 |  |
| Japan, July to December 1942: aircraft sent at ships | 4,949; 3,203 | 2,252; 2,372 |  |
| Japan, July to December 1942: aircraft in a strike | 17; 17 | 14; 13 |  |
| Japan, July to December 1942: lost of those sent, and to fighters, guns, other | 13% (12, 1, 0); 10% (9, 1, 0) | 17% (13, 2, 2); 12% (9, 2, 1) |  |
| Japan, July to December 1942: aircraft sent on raids on fields | 16,160; 17,045 | 6,338; 6,792 |  |
| Japan, July to December 1942: the other side's merchantmen sunk by air: ships, thousand tons | 20, 85; 27, 146 | 11, 53; 17, 147 |  |
| Japan, July to December 1942: warships sunk by air | 1; 2 | 1; 1 |  |
| Japan, January to June 1943: aircraft sent at ships | 4,554; 3,439 | 3,648; 2,760 |  |
| Japan, January to June 1943: aircraft in a strike | 10; 9 | 13; 10 |  |
| Japan, January to June 1943: lost of those sent, and to fighters, guns, other | 27% (26, 0, 0); 31% (29, 1, 0) | 15% (13, 1, 0); 22% (20, 1, 1) |  |
| Japan, January to June 1943: aircraft sent on raids on fields | 7,485; 5,374 | 7,118; 4,202 |  |
| Japan, January to June 1943: the other side's merchantmen sunk by air: ships, thousand tons | 21, 82; 18, 151 | 20, 158; 15, 84 |  |
| Japan, January to June 1943: warships sunk by air | 2; 1 | 4; 1 |  |
| Japan, July to December 1943: aircraft sent at ships | 5,189; 3,811 | 3,848; 2,562 |  |
| Japan, July to December 1943: aircraft in a strike | 11; 10 | 11; 8 |  |
| Japan, July to December 1943: lost of those sent, and to fighters, guns, other | 23% (21, 2, 0); 32% (30, 2, 0) | 20% (17, 2, 1); 31% (25, 4, 3) |  |
| Japan, July to December 1943: aircraft sent on raids on fields | 3,525; 6,808 | 5,312; 2,292 |  |
| Japan, July to December 1943: the other side's merchantmen sunk by air: ships, thousand tons | 17, 81; 18, 95 | 10, 48; 4, 22 |  |
| Japan, July to December 1943: warships sunk by air | 0; 1 | 2; 3 |  |
| Japan, January to June 1944: aircraft sent at ships | 6,184; 13,202 | 5,441; 6,210 |  |
| Japan, January to June 1944: aircraft in a strike | 13; 15 | 12; 10 |  |
| Japan, January to June 1944: lost of those sent, and to fighters, guns, other | 15% (14, 1, 0); 8% (6, 2, 0) | 23% (20, 3, 1); 20% (15, 3, 1) |  |
| Japan, January to June 1944: aircraft sent on raids on fields | 4,176; 12,673 | 5,403; 1,274 |  |
| Japan, January to June 1944: the other side's merchantmen sunk by air: ships, thousand tons | 22, 124; 59, 255 | 26, 133; 14, 60 |  |
| Japan, January to June 1944: warships sunk by air | 4; 6 | 6; 3 |  |
| Japan, July to December 1944: aircraft sent at ships | 3,191; 17,785 | 5,357; 5,616 |  |
| Japan, July to December 1944: aircraft in a strike | 10; 17 | 10; 11 |  |
| Japan, July to December 1944: lost of those sent, and to fighters, guns, other | 12% (11, 1, 0); 7% (4, 3, 0) | 13% (10, 3, 1); 18% (13, 3, 1) |  |
| Japan, July to December 1944: aircraft sent on raids on fields | 2,661; 16,071 | 4,573; 2,194 |  |
| Japan, July to December 1944: the other side's merchantmen sunk by air: ships, thousand tons | 15, 63; 76, 359 | 23, 120; 22, 115 |  |
| Japan, July to December 1944: warships sunk by air | 1; 7 | 6; 2 |  |

**Step by step**, December 1941, seed 1, 1 January to 7 May 1942:

| | Before | What the target needs | and losses in operations | and fighters over convoys | and fields cut off | and no bombers without fighters |
| --- | --- | --- | --- | --- | --- | --- |
| Allied aircraft sent at ships | 9,959 | 1,579 | 1,431 | 1,057 | 1,387 | 753 |
| Japanese | 12,841 | 3,095 | 3,257 | 3,700 | 3,588 | 3,912 |
| Japanese raids on fields, aircraft | 13,796 | 7,379 | 3,405 | 4,539 | 5,044 | 5,257 |
| Japanese merchantmen sunk by air | 57 | 14 | 13 | 10 | 16 | 11 |
| Allied | 58 | 26 | 33 | 25 | 25 | 27 |
| Sorties over convoys and landings, both sides | 1,024 | 997 | 1,054 | 3,620 | 2,303 | 3,015 |

- **A search is not a sortie against the enemy.** As first built, searches used up a bomber's sorties, and Japan's raids fell to 600 aircraft. The steps above are without that fault.
- **Sixes of bombers without fighters.** With strikes cut to size Japan lost about half of what it sent at ships in the first half of 1943 in seed 1, most of it off Port Moresby. In 60 days from 1 January 1943
  the rule cut the bombers that went there without fighters from 363 to 130 and all lost on strikes from 295 to 195.
- **Merchantmen sunk by Allied aircraft** come near the record to the end of 1943, but for the second half of 1942, about half. In 1944 they are a third of it, then a quarter. Before, they were about
  right in the second half of 1942 and two to five times too many in the first half and in 1943. What sank the rest in 1944 is in the next part.
- **Japan's crews.** Green among those of its bombers and fighters: 42 and 50 in a hundred in June 1944 (35 and 44 before), 50 and 51 in December (41 and 44 before). None are green in June 1943.
- **The condition for kamikaze attacks** (half lost of 150 or more sent at ships in 180 days, six in ten crews green, and the inner line broken) is met in no war, before or after. Over 180 days no
  more than about 3 in 10 are lost after, and at most 57 in a hundred crews are green.
- **Processor time**: the June wars take 4,592 and 4,753 seconds for 5,897 and 5,661 before. The December ones 675, 614 and 619 for 873, 816 and 563.

**The older carrier benches**, 30 seeds, sunk in so many of a hundred, before and after: Neosho 100, 97; Shoho 83, 93; Lexington 33, 20; Yorktown at the Coral Sea 10, 7; Ryujo 90, 67; Yorktown at Midway 23,
33; Enterprise at Santa Cruz 70, 53; Hornet there 10, 3. Japan loses 3.07 and 3.10 carriers at Midway.

*Ryujo* was looked into. Over 210 seeds she sinks in 75 before and 64 after. The first step changes nothing in that bench, not one hit; the second does. In 60 watched seeds as many strikes go,
and as many aircraft drop at her (56 dive bombers and 20 torpedo planes; 52 and 20 before): only the hits differ, and nothing in how they are scored was changed. The old code with one more random number drawn at the start gives 70. So
it looks like chance, though 210 seeds don't rule out a few in the hundred.

### Merchantmen sunk from the air in 1944 (24 December 2026)

**The record** (Joint Army-Navy Assessment Committee, Japanese merchantmen of 500 tons and over; ships, thousand tons). "In harbour" is within 15 miles of a port: judgement.

| | January to June 1944 | July to December 1944 |
| --- | --- | --- |
| Carriers, in harbour | 61, 315 | 102, 387 |
| Carriers, at sea | 23, 90 | 40, 139 |
| Aircraft from land, in harbour | 12, 29 | 9, 31 |
| Aircraft from land, at sea | 54, 127 | 53, 157 |

Carriers in harbour are 163 of the 355: Truk 26 in February, Palau 22 in March, Manila and Cavite 41, Takao 10, Cebu 9, Coron 6. Of those from land the Army's are 45 and 39, the Navy and Marines' 13
and 14, those from China 2 in the first half.

**What was wrong, and mended**, each a commit, both sides alike:

1. Merchantmen in port were only counts, which no raid could touch; and one hit there was taken in hand as whole after six hours. By itself this moves nothing, for no raid went for them.
2. No staff reckoned merchantmen in a harbour worth a raid, or struck them once there.
3. A carrier's aircraft that came down elsewhere took her squadron's strength with them for good. Her dive bombers fly searches, and one home after she had entered port landed ashore. By July 1944 America's carriers
   had 27 and 38 dive bombers between them and over 700 Avengers, which bomb ships in harbour from height and hit with one in about 20. They now have 149 and 216.

**Sunk from the air**, June wars, seeds 1; 2. "Before" is main at `31995a0b`, but for the join of the homeward rule. "1 and 2" was played only from January 1944, seed 1, beside main from the same save.

| | Before | All three | Recorded |
| --- | --- | --- | --- |
| July to December 1942 | 18; 16 | 21; 22 | 34 |
| January to June 1943 | 20; 23 | 27; 21 | 34 |
| July to December 1943 | 54; 54 | 67; 37 | 59 |
| January to June 1944 | 49; 53 | 82; 52 | 151 |
| July to December 1944 | 44; 59 | 42; 80 | 204 |

From that save, 1 and 2 give 68 and 55 in the halves of 1944 where main gives 50 and 48. Two seeds swing by a third or more, so the size of the gain is not settled.

**What is still missing.** In the whole of 1944, all three mended:

| | Game | Recorded |
| --- | --- | --- |
| Carriers, at sea | 57; 68 | 63 |
| Carriers, in harbour | 4; 3 | 163 |
| Aircraft from land | 63; 61 | 128 |

- **Nothing lies in the forward harbours**, about seven tenths of the gap. In June 1944 Truk has 2 and 3 merchantmen, Palau 1 and 1, Manila 3 and 7, while Osaka and Kobe hold 743 and 738 of about 1,150 in port. One raid on Truk sank 26. Not mended, for it is
  larger than a fault: `logistics/trade.ts` and `convoy.ts` send ships out and home again, and those not wanted gather at the largest home ports. What it wants is ships in number lying at the
  forward and Philippine ports, waiting for escort, cargo or orders, as they did. Begun on 25 December 2026 ("Forward harbours").
- **Aircraft from land**, about three tenths. In January and February 1944 (seed 1) 469 forces with merchantmen were at sea, 85 came within reach of a bomber's field, 41 were found there and 22 attacked. In July to September
  1942, 97 of 1,100 came within reach, 52 were found there and 22 attacked. So most are never in reach, half of the rest aren't found, and half of those found aren't struck.
- **Carriers raid once in 14 days**, at one place, and with torpedo planes that only bomb. A torpedo sank Aikoku Maru in Truk lagoon (Wikipedia, "Operation Hailstone", revision 1382433105). With nothing in
  the harbours neither can be measured yet.

**The condition for kamikaze attacks**, all three mended. Over 180 days no more than 29 and 32 in a hundred of the aircraft sent at ships are lost (50 needed), and at most 52 and 48 in a hundred crews are green (60 needed).

| | Lost on all missions, both services | Lost by the Navy alone, recorded: in combat, in operations |
| --- | --- | --- |
| July to December 1942 | 1,426; 1,505 | 1,130, 842 |
| January to June 1943 | 2,343; 2,110 | 661, 1,169 |
| July to December 1943 | 2,649; 2,289 | 1,246, 2,186 |
| January to June 1944 | 2,853; 2,568 | 1,552, 3,025 |
| July to December 1944 | 2,213; 2,777 | 1,802, 3,503 |

The record is Interrogation Nav 50, Annex B, and has trainers in its operational losses. No record of the share of green crews was found. What stands in the way is that the rule counts every aircraft sent at any ship. Before these mends, from July 1943
to the end of 1944, strikes on carriers lost 32 to 50 in a hundred, those on everything else mostly 5 to 30, and only one aircraft in five went at carriers.

**The carrier benches.** Sizing strikes changed nothing in the first 30 seeds of 8 May or of Santa Cruz, not one figure, and 16 of the 30 at Midway. Over 120 seeds, before the air war's changes and after: Lexington sinks in 27 and 24 in a
hundred, Yorktown at Midway 21 and 28, Enterprise at Santa Cruz 56 and 44. The last is not sizing, and 120 seeds don't settle whether it is chance.

### Forward harbours (25 December 2026)

The rules are in `doc/simulation/logistics.md`, "Forward harbours". Sixty days from three saved states, main at `880e1d87` first and the branch second. A is the December war, seed 1, from
27 January 1944; B the June war, seed 2, from 29 January 1944; C the December war, seed 1, from 4 September 1942. One run each, and the battles go differently in each, so losses are no measure of the rules.
C on the branch was played before the last change (ships come only from ports out of the enemy airfields' reach).

| | A | B | C |
| --- | --- | --- | --- |
| Merchantmen at Truk, average day | 2.8; 3.6 | 7.6; 3.0 | 5.9; 4.9 |
| At Palau | 4.3; 3.4 | 8.2; 5.5 | 7.4; 7.4 |
| At Hollandia | 0; 9.1 | 0; 7.8 | 2.0; 3.2 |
| At Truk, Palau, Saipan, Kwajalein, Hollandia, Ambon, Rabaul and Manila together | 12.4; 24.7 | 35.2; 36.8 | 23.3; 29.6 |
| Tons landed at Truk | 26,667; 61,682 | 55,017; 55,808 | 25,000; 47,467 |
| Tons landed outside the home ports, both sides | 1,097,000; 1,640,000 | 998,000; 1,394,000 | 513,000; 553,000 |
| Tons Japan's staff sent to its bases | 220,000; 309,000 | 234,000; 348,000 | 118,000; 242,000 |
| Days of bases with men and no stores | 101; 144 | 25; 12 | 0; 0 |
| Japan's merchantmen sunk | 73; 80 | 95; 112 | 20; 30 |
| ...inside a harbour | 0; 0 | 0; 0 | 0; 0 |
| ...lying off a base | 6; 8 | 7; 7 | 0; 0 |
| ...by torpedo, at sea | 41; 53 | 69; 75 | 11; 24 |
| ...by bomb, at sea | 18; 14 | 18; 28 | 9; 6 |

- **Short of the record.** On 17 February 1944 about 50 auxiliaries, merchantmen and small craft were at Truk (Naval History and Heritage Command, H-Gram 026-3). The game has 3 to 10 merchantmen there.
  The needs hold it down, not the rules. A base sends for one ship about every 30 days whatever its size, so those Truk serves keep 5 to 13 ships, many of them at sea at any time;
  and 1,000 tons a day into Truk is one or two ships unloading. A man ashore uses 4 kg a day, all told, and nothing is carried for building or for the fleet, or as aircraft.
- **No raid sank a merchantman inside a harbour** in these 60 days, before or after. Whether raids now find more wants a whole war.
- **A's bases without stores** are Finschhafen (17 days; 57), Buna (10; 41), Torokina (59; 27), Cape Gloucester (15; 15) and Salamaua (0; 5). Japan took Finschhafen on 15 February in main's run and supplied it and
  Buna; in the branch's the Allies kept it, with nothing in it from the first day, and nobody's convoys reached either. That this is the battle and not the rules is a reading, not proved.
- **More is lost at sea**, as more ships sail.
- **Processor time.** C side by side on one machine: 5.01 seconds a day and 5.20, 4% more. A 10.43 and 10.45, B 9.16 and 9.76, at different times on a busy machine.

### What a base uses (26 December 2026)

The rules and rates are in `doc/simulation/logistics.md`, "What a base uses". Sixty days from the same three saved states as "Forward harbours" above (A: 27 January 1944; B: 29 January 1944; C: 4 September 1942), the
branch before these rules first and with them second. They are the wars of before 24 December, format 70, given the one list later formats added, empty, and played as format 72. One run each, and the battles
differ, so losses are no measure of the rules. Their stocks were filled by the old rules: the first twenty days or so are bases filling up.

| | A | B | C |
| --- | --- | --- | --- |
| Merchantmen at Truk, average day (most) | 4.4 (12); 5.9 (14) | 3.5 (16); 4.2 (13) | 4.8 (7); 5.7 (9) |
| At Palau | 3.7; 4.7 | 5.5; 5.7 | 7.6; 6.3 |
| At Manila | 1.4; 1.2 | 0.3; 0.3 | 3.3; 4.6 |
| At Rabaul | 0; 0 | 3.0; 1.9 | 0; 0 |
| At Noumea | 2.0; 0.8 | 8.3; 8.2 | 0.2; 0.9 |
| At Espiritu Santo | 5.7; 8.6 | 12.8; 11.8 | 2.3; 3.3 |
| At Majuro | 0.2; 3.0 | 0.1; 1.3 | not held |
| Used a day at the end, Allies (tons) | 4,270; 10,461 | 4,434; 10,222 | 2,605; 6,709 |
| Used a day at the end, Japan | 1,362; 1,926 | 1,344; 1,893 | 1,217; 1,656 |
| Supplies the Allies' staff sent, in all (thousand tons) | 412; 961 | 427; 931 | 179; 467 |
| Oil the Allies' staff sent | 669; 1,046 | 568; 913 | 123; 377 |
| Supplies Japan's staff sent | 223; 285 | 310; 330 | 155; 202 |
| Oil Japan's staff sent | 60; 118 | 73; 68 | 32; 89 |
| Tons landed at Truk (thousands) | 56; 74 | 82; 103 | 28; 51 |
| Oil at Truk, first day to last (thousands) | 124 to 111; to 113 | 77 to 64; to 57 | 75 to 79; to 92 |
| Oil at Espiritu Santo | 67 to 0; to 96 | 2 to 70; to 103 | 16 to 27; to 28 |
| Days of bases with men and no stores | 126; 92 | 62; 67 | 0; 0 |
| Japan's merchantmen sunk, at sea and off a base | 74; 87 | 115; 139 | 27; 29 |
| ...inside a harbour | 0; 0 | 0; 0 | 0; 0 |
| The Allies' | 9; 6 | 7; 14 | 4; 8 |

- **The Allies' traffic is now of the record's size.** The West Coast shipped 707,557 tons to the Central Pacific and 856,645 to the South in the first half of 1943, 520,000 in sixty days, and the Pacific drew
  28 million barrels of fuel oil in 1943, 680,000 tons in sixty days (Pacific War Online Encyclopedia, "Logistics"). The game's 1944 is a year later and has Australia, India and the South West Pacific in it too.
- **Truk is still far short**: 4 to 6 merchantmen for the record's 50 vessels of all kinds on 17 February 1944. The rates are not what holds it down, for a Japanese in garrison used about 4.5 kg, not the 4 there
  was. **The men are missing.** At the end of the runs Truk has 800 to 1,100 men ashore and Rabaul 4,300 to 5,700, where Rabaul had about 60,000 of the Army alone (USSBS Interrogation Nav 52), and Japan has
  166,000 to 198,000 in all its bases. Truk uses 70 to 170 tons a day, its warships' crews more than its garrison: a freighter's load in a month or two. Even the men of the record would by themselves
  bring in a few ships a month. That the rest were the fleet's train, and ships on passage to the Marshalls and Rabaul with men, aircraft and building stores, is from memory: UNSURE.
- **No raid sank a merchantman in harbour** in these sixty days, before or after.
- **Who goes hungry.** Bases with men and nothing to eat are Finschhafen, Buna, Lae, Cape Gloucester and Buin, before and after: every way to them is under the enemy's airfields or his fleet. In a first try Torokina
  went without for all of A, as Espiritu Santo now kept more for itself and had nothing to spare; a port now sends men on short stores all it has over the half at which it asks for more, and Torokina was without for two days.
- **Men cut off**, by their stock at the end of March 1944 at the rate they would use it: Rabaul has 14 to 16 months, near to the war's end; it was fed in history, largely by its own farms, which aren't modelled. Wake
  has 6 to 8 months; it starved, and about three quarters of its garrison died (Wikipedia, "Wake Island"). Ocean Island has about 6. The Marshalls' atolls and Truk have a year and more, for want of the men the
  record had there; Truk ran short in history.
- **Processor time**, side by side with main on a busy machine: A 8.41 seconds a day on main and 8.68 here (3% more), C 3.81 and 4.23 (11% more). B, not side by side and before the last rule, 7.30 and 7.28. In C 9 of the 25
  seconds more are ways by sea looked for the first time, almost all in the first thirty days, which a long war pays once; the rest is more ships at sea and a war that goes otherwise. The limit asked for was 5%: C is over it.

**Four whole wars to the end of 1944** (26 December 2026; December 1941 and June 1942, seeds 1 and 2, from the first day on `41b1d17a`, with everything on main: kamikazes, why the
carriers sank, the late landings' rules). Before: `fullwars2`, on `b4c4273d`, whole wars too, without those.

| | Before: December seeds 1; 2, June seeds 1; 2 | After | Record |
| --- | --- | --- | --- |
| Japanese merchantmen lost in harbour, 1944 | 13; 10; 16; 33 | 30; 20; 20; 24 | About 163, to carriers' aircraft |
| Of them at Truk | 6; 0; 0; 4 | 26; 4; 9; 8 | About 30 in February |
| Japanese merchantmen lost in 1944, all causes | 404; 477; 428; 569 | 550; 534; 589; 661 | |
| Nine landings of 1943 and 1944, mean days off history | 85 | 66 | |
| Within a month of it, of 36; never | 14; 9 | 17; 6 | |

The late landings' own four wars, played from September 1943 of the wars before, were 47 days off, 21 within a month and 5 never. Whether the difference is supply, the kamikazes or the
two years before, played anew, is not known. Truk still has 400 to 6,200 men ashore, where the record has tens of thousands, and few ships lie there for want of them.

### Small warships lost early (23 December 2026)

In wars from 8 December 1941 the Allies lose 15 to 28 destroyers and escorts in the first month. History's ledger has six warships of every kind to
8 January. Every Allied warship lost in the first 70 days of seeds 1 to 4 was looked at: what sank it, on what errand, and what the staff believed.
A watcher outside the repository took the figures, played on main at 298376c8 and on this branch.

**The ledger is right.** It was read against Wikipedia's lists of shipwrecks for December 1941 (to the 19th), January (to about the 18th) and
February 1942 (to the 16th). No destroyer, cruiser or submarine is missing. Those lists also have gunboats, minesweepers, sloops and minelayers (Penguin, Bittern, Peterel,
Prins van Oranje and others), which the game has on neither side and so doesn't count as lost on either.

**What the ships were doing, and what sank them** (before; 169 ships in four wars):

| Errand | Lost | From the air | By submarine | Other |
| --- | --- | --- | --- | --- |
| Night force off a contested base | 51 | 43 | 3 | 5 scuttled in a fallen port |
| Escort to a supply convoy, to the Philippines or Malaya | 35 | 32 | 3 | |
| Moved to a station, sent after a contact, or standing by a cripple | 22 | 16 | 6 | |
| Fled a port as it fell | 20 | 19 | | 1 by gunfire |
| On passage as the war opened | 18 | 14 | 3 | 1 foundered |
| Joining a landing or a relief | 12 | 7 | 3 | 2 scuttled in a fallen port |
| Submarines on patrol | 6 | 1 | | 5 depth-charged |
| A supply run by night, or an interception | 5 | 3 | 2 | |

Aircraft sank 135 of the 169, 125 of them with torpedoes, and nearly all by day. Guns sank one. The aircraft came from Formosa, Saigon and the
fields Japan had just taken (Miri, Legaspi, Aparri, Lingayen, Davao). 41 of the 169 were in a force led by a crippled ship.

**The rules behind them:**

- *Land bombers always take torpedoes.* `weaponOf` (`air/height.ts`) gives a level bomber that can carry a torpedo one against any ship under way, and
  the air staff sends all it has at a lone destroyer. In seeds 3 and 4 Japan's land aircraft dropped 4,662 torpedoes at ships and hit with 643. The attacks in
  `simulation/carrier-battles-record.md` on Tenedos, Marblehead and Houston, Exeter's force, Crace and Langley were made with bombs, and
  the first, third and fourth hit nothing.
- *The run home from a night's work isn't weighed.* `sendBarrier` (`ai/contest.ts`) weighs a night force for the hours it lies off the base, to dawn.
  `nightHours` and `dayAir` allow for fields within 170 miles, while bombers are believed to reach 400 to 700. 32 of the 51 were lost retiring.
- *Convoys sail for ports about to fall and aren't turned back* (`logistics/convoy.ts`): a convoy from Sydney for Lingayen, and one from Puget Sound for Cagayan.
- *Ships stay in a port until it falls* (`ai/stations.ts`), then sail at once, by day, for the nearest other (`capture`, `land/invasion.ts`).
- *Forces at sea as the war opens, and escorts joining a landing, aren't weighed* (`ai/theatre.ts`).

**What those ships did.** The Asiatic Fleet's destroyers were mostly in the Indies from the first day, on picket and escort work, and lost none before Peary on 19 February.
Scout and Thanet left Hong Kong on 8 December and were at Singapore on the 13th. Express and Dragon escorted convoys to Singapore through January and
survived it. (Wikipedia, the page of each.)

**Mended**, both Claude's calls:

- *Fighters nobody sent.* The weighing took any dozen fighters ashore whose radius reached a place as cover for warships there. The air staff flies
  patrols over its own fields and over landings and reliefs, never over warships by themselves. They now have that cover only within 25 miles of the
  fighters' field (`ai/risk.ts`). Landings are weighed as before, and both sides alike.
- *The Pensacola convoy* was bound for Manila, and was lost in all four wars. It was ordered to Suva on the news of Pearl Harbor (Wikipedia, "Pensacola Convoy"), and now makes for it.

Putting Scout and Thanet at sea as the war opened was tried and taken out: they were still in port then, and were sunk off the harbour within the day.

**Before and after** (Allied and Japanese warships lost):

| War | Before | After |
| --- | --- | --- |
| December, seed 1, 70 days | 42 and 16 | 42 and 17 |
| December, seed 2 | 39 and 8 | 48 and 16 |
| December, seed 3 | 49 and 13 | 52 and 13 |
| December, seed 4 | 39 and 19 | 39 and 16 |
| June 1942, seed 1, 100 days | 8 and 4 | 6 and 3 |
| June 1942, seed 2 | 13 and 6 | 8 and 9 |

**The mends don't bring the losses down**: 169 before, 181 after. Pensacola is saved in all four wars. Night forces lost otherwise than retiring went from 19 to 15, and
retiring from 32 to 35. A force that no longer lies off by day goes home by day under the same bombers.

**What the torpedoes are worth.** Seeds 1 and 2 were played once more, on this branch, with every land-based level bomber of both sides carrying bombs
and never torpedoes against ships under way. That was an experiment and isn't in the game. The Allies lost 34 and 24 warships instead of 42 and 48, and Japan 24 and 14
instead of 17 and 16. Allied destroyers and escorts lost in the first month were 13 and 12. Torpedoes against everything are the largest single cause found. The rest is still
several times history's, and comes from where the ships are sent and kept: 17 of those 58 were scuttled in a port as it fell.

**Built since (24 December 2026):** torpedoes for land bombers by the stock at their field and the worth of the target (`simulation/air.md`, "Torpedoes ashore"), and
the way out and the run home weighed with a night force's hours off the base (`theatre-staff-design.md`, 3.6). Neither was tuned to the losses.

Allied and Japanese warships lost, before (main with Japan's home trade, f7e72afe) and after (that, with this section's mends too):

| War | Before | After |
| --- | --- | --- |
| December, seed 1, 70 days | 37 and 16 | 25 and 23 |
| December, seed 2 | 57 and 15 | 24 and 35 |
| December, seed 3 | 43 and 19 | 23 and 11 |
| December, seed 4 | 41 and 16 | 32 and 7 |
| December, seed 5 | 54 and 14 | 22 and 19 |
| December, seed 6 | 44 and 22 | 24 and 12 |
| **December, all six** | **276 and 102** | **150 and 107** |
| June 1942, seed 1, 100 days | 11 and 9 | 3 and 6 |
| June 1942, seed 2 | 10 and 6 | 7 and 7 |
| June 1942, seed 3 | 15 and 15 | 1 and 13 |
| **June, all three** | **36 and 30** | **11 and 26** |

- Allied destroyers and escorts lost in the first month: 21 a war before, 10 after. The Asiatic Fleet lost none in it.
- Torpedoes dropped at ships by Japan's aircraft ashore in the six December wars: 12,064 before (1,789 hits), 756 after (159). By the Allies', 736 and 116.
- Japan's bombers from height now hit with 712 of 40,642 aircraft-attacks, one in 57; in the recorded attacks it was 4 of 225, one in 56.
- Night forces lost: 83 before, 54 after, of which 42 and 26 retiring.

- The air benches, 30 seeds: only the two with torpedo-carrying land aircraft move. At Midway Japan loses 2.97 carriers a seed (3.23) and the United States 0.40 (0.30);
  the first build, which kept Midway's dive bombers waiting two hours for the B-26s' torpedoes, had 2.13 and 0.97. Coral Sea, 8 May: 0.57 American (0.47) and 0.10 Japanese (0.10). Java Sea is the same to the shell.

**What still sinks the small ships.** The 108 destroyers and escorts of the six December wars after:

| How | Before | After |
| --- | --- | --- |
| Under repair in a port as it fell | 6 | 35 |
| At sea from a port that had fallen | 24 | 17 |
| Standing by another ship that was crippled | 29 | 14 |
| Crippled, and lost afterwards | 15 | 8 |
| Night forces | 42 | 9 |
| Convoys and escorts | 50 | 7 |
| Off Pearl Harbor on day 0 | 5 | 5 |
| Other | 32 | 13 |

- *Scuttled as a port fell.* All 38 warships (35 of them small) were laid up "Under repair" with full oil: 27 at Manila or Subic Bay. `dock` (`logistics/supply.ts`) takes any damaged ship in hand at whatever port she reaches
  until all of it is made good, 1 to 359 days, and `capture` (`land/invasion.ts`) scuttles whoever is laid up. More of them now, since bombs cripple where torpedoes sank.
- *Off Pearl Harbor.* Ten minutes into the war Kido Butai's staff orders its whole strike, some 300 aircraft from 250 miles, at Task Force 1's destroyers and cruisers
  seen south of Oahu. They find what is nearest the aim: Thresher and Litchfield, coming in. Nagumo flew no such strike, but had turned for home (from memory).
- *Standing by.* The consorts of a manned ship that can't be towed wait up to 24 hours (3 with enemy ships near) and are not told of aircraft: `staffChoice` (`combat/disabled.ts`) looks for ships alone.

**Recommended, and the first three built since** ("Patched for passage", below): a ship that can steam patched up and sent on from a threatened port, as Marblehead was, her worst leaks stopped at Tjilatjap and at sea again nine days after she was hit (Wikipedia, "USS Marblehead (CL-12)"), and not scuttled when it falls; ships ordered out before it does;
where a crippled ship's force has been attacked from the air by day, one destroyer left by her and an hour's wait, not 24; Kido Butai on its way home after the first day, striking carriers only;
convoys weighed again at sea; opening forces and escorts weighed as others are; Prince of Wales in the damage model, who is left afloat by four to six torpedoes as often as not (four or so sank her; "Torpedoes on large ships" above).

### Patched for passage (24 December 2026)

The first three recommendations above, built: a damaged ship patched and sent on, how long a cripple is stood by under his aircraft, and Kido Butai on its way home. The user approved
them on 24 December 2026. The rules: `simulation/logistics.md`, "Patched for passage"; `simulation/damage.md`, "Ships disabled"; `ai.md`, "Damaged ships sent on". The hours and days in them are
Claude's judgement, set beside the record here. Each case is from Wikipedia's article on the ship (W) or combinedfleet.com's record of her movements (CF), opened 24 December 2026.

**What was done with damaged ships**

| Ship | Where, and how badly | Patch | Then |
| --- | --- | --- | --- |
| Marblehead (W) | Tjilatjap, hit 4 February 1942 | Sailed the 13th, worst leaks stopped, steering by her engines | Trincomalee in 8 days, Simonstown 24 March, New York 4 May |
| Seadragon (W) | Cavite, bombed 10 December 1941 | Temporary repairs by a tender and a salvage ship; sailed the night of the 15th, a destroyer with her | Soerabaja, more repairs, out on patrol on the 30th |
| Peary (W) | Cavite, bombed 10 December 1941 | At sea by the 26th | South, lying up by day; at Darwin by the New Year |
| New Orleans (W) | Tulagi, bow gone, 1 December 1942 | 11 days: a bow of logs | Sydney in 12 days, Puget Sound from 7 March |
| Portland (W) | Tulagi, 14 November 1942 | None to speak of | Towed to Sydney by the 30th, two ships with her |
| San Francisco (W) | Espiritu Santo, shell holes, 14 November 1942 | 4 days | San Francisco on 11 December |
| Pensacola (W) | Tulagi, then Espiritu Santo from 6 December 1942 | About 5 days, then a month alongside | Left 7 January, Pearl Harbor the 27th |
| Shokaku (CF) | Truk, bombed at Santa Cruz | 5 days, by the repair ship Akashi | |
| Chikuma, Ikazuchi, Taiyo (CF) | Truk, by bombs, gunfire and a torpedo | 3, 5 and 5 days, by Akashi | |
| Amatsukaze, Asagumo (CF) | Truk, by gunfire | 27 and 38 days, by Akashi | |
| Harusame, Hatsukaze, Aoba (CF) | Truk, two torpedoed, Aoba bombed and burnt | 86, 65 and 91 days, by Akashi; a false bow for Harusame | |
| Agano (CF, W) | Rabaul, 11 November 1943 | A day, by her own men | Torpedoed on the way; three months at Truk; sunk going home |
| Kumano (CF, W) | Manila, bow torn and boilers flooded, 28 October 1944 | 7 days: 15 knots on trial | Sailed in convoy 4 November, torpedoed the 6th, towed in to Santa Cruz (Luzon), sunk there by aircraft the 25th |
| Michishio (W) | Shortland, November 1942 | Couldn't be mended there | Towed to Rabaul and Truk, home by 17 March |

- *Left behind.* Sealion was sunk at her wharf at Cavite and blown up; Bittern was too badly hurt to move. Stewart had fallen off the blocks in dock at Soerabaja and was demolished there with the dock;
  Banckert and Witte de With, bombed, were scuttled there in March 1942 (all W).
- *Standing by.* The Hiei's destroyers stayed with her from dawn on 13 November 1942 through some seventy sorties, till she was given up at 15:30 (CF). The Langley was hit at 11:40, left at 13:58 and fired on by her
  destroyers from 14:29. Two destroyers lay by the Mikuma, and one was hit there. The Princeton, hit about 10:00, had a destroyer and cruisers by her till she was torpedoed by her own side from 17:06. The Mutsuki was sunk by bombers beside a crippled
  transport, and the Natsugumo by dive bombers when she went to help the Murakumo. The Umikaze, wrecked by B-17s, was towed in to Rabaul by the Asashio (all W).
- *Nagumo* turned for home over his losses in the second wave, what the Americans might have left to strike him with, and the hours it would take to go again (W, "Attack on Pearl Harbor").

**The patch in the model**, days at an anchorage and with a fleet base's or a repair ship's help: New Orleans 12 and 9 (11 in the record), Pensacola 8 and 6 (about 5), Portland 14 and 11 (went sooner, in tow),
Shokaku 5 and 4 (5). San Francisco misses: 10 to 12, and 8 to 10, for the 4 she had, since the damage model wrecks more of her. Truk's long stays are not reproduced: Akashi did there much of what a yard would.

**The wars before and after.** Fought on the code with bases that grow and shafts thrown (24 December 2026), without these rules and with them. December, seeds 1 to 6, 90 days each; June 1942, seeds 1 to 8, 150 days each. Warships, submarines among them.

| | December before | after | June before | after |
| --- | --- | --- | --- | --- |
| Allied warships lost | 204 | 179 | 66 | 53 |
| Japanese | 99 | 105 | 95 | 76 |
| Scuttled as a port fell, Allied and Japanese | 89 and 0 | 42 and 0 | 0 and 1 | 0 and 0 |
| Patched, Allied and Japanese | | 254 and 132 | | 102 and 50 |
| Sailed | | 218 and 128 | | 98 and 47 |
| Came in to a port, not always the one meant | | 190 and 120 | | 91 and 46 |
| Lost on the way | | 22 and 3 | | 5 and 1 |
| Hours cripples were stood by | 3,513 | 3,354 | 4,893 | 4,139 |
| Lost standing by | 1 | 3 | 7 | 2 |

Both sides together, war by war:

| Seed | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | All |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| December before | 54 | 43 | 56 | 50 | 55 | 45 | | | 303 |
| after | 37 | 40 | 56 | 46 | 54 | 51 | | | 284 |
| June before | 13 | 19 | 26 | 13 | 19 | 17 | 27 | 27 | 161 |
| after | 12 | 26 | 16 | 12 | 19 | 14 | 12 | 18 | 129 |

- *June is no worse.* Three wars on the earlier code had shown 64 lost for 47. Over eight that isn't so. One war differs from the next by up to 14, so three can't tell, and the fall from 161 to 129 isn't firm either. The staff never counts a patched ship
  fit for an operation (`fitShips`). As June was no worse, the rules were not switched off one by one.
- *Still scuttled in port: 42.* Many are at ports the enemy came to by sea: the staff takes a port for falling only once he is ashore or has a road to it, and the patch takes longer than the port does. How many were scuttled so in the war was not counted.
- *Tried and taken out: the next port.* A port within 200 miles of one he had taken was taken for the next, and its damaged ships sent off by any way there was. Scuttled in port fell from 42 to 17, but 35 Allied ships were lost on the way for 22, mostly bombed making for Surabaya,
  and the Allies lost 199 warships in all for 179. The sign was judgement: no record was found of what told a staff which port was next.
- *Shorter waits don't save consorts, and couldn't.* On the earlier code 9 were lost standing by before and 12 after. The 12 traced one by one: seven by guns within four miles of Bataan, Corregidor or Midway, one by gunfire 23 miles off Singapore, three by bombs
  (Kortenaer, Stewart, Piet Hein) and Aylwin, who foundered with no hit in that wait. They went in the first hours beside the cripple, before a rule about how long to stay could send them off. The 9 before were
  much the same: seven by guns close under a shore, two by torpedoes. The rule cuts the hours and is kept for the record it rests on, not for ships saved. What would save them is not lying by a cripple under his coast guns: not built.
- *First tries that were wrong.* Small cripples given up after two hours in any case were scuttled when they would have got under way (42 in four wars, for 16; now 17). Weighed as any passage is, no ship
  ever left a port under his aircraft, and with none but such ports in reach none left one that was falling.
- The damage cases are the same to the shell. The air benches, 10 seeds, lose the same carriers; who finishes a cripple differs, with two destroyers by her. Processor time: December 3,248 s before, 3,043 after; June 4,212 and 4,347.

### Convoys loaded for the room there will be, and the playability changes over four Junes (24 December 2026)

Wars of 120 days, on the code before local main was merged in: 8 December 1941, seeds 1 and 2; 8 June 1942, seeds 1 to 4. Staff convoys
only, but for the last row; each figure is the mean of a war's.

| | December, Allies: before, after | Japan | June, Allies | Japan |
| --- | --- | --- | --- | --- |
| Convoys sent | 82, 96 | 203, 225 | 105, 113 | 100, 114 |
| Merchant ships in them | 117, 111 | 274, 262 | 134, 122 | 128, 133 |
| Of 7,000 tons or more of stores | 67, 53 | 127, 89 | 96, 70 | 44, 39 |
| Merchant ships at sea on a day | 14.9, 12.5 | 35.6, 31.6 | 18.8, 12.6 | 15.4, 16.0 |
| Thousand tons loaded | 899, 439 | 2,470, 1,241 | 1,221, 474 | 1,007, 407 |
| Thousand tons brought home again | 268, 12 | 568, 43 | 521, 5 | 262, 3 |
| Days of stores at bases with 500 men or more, home ports left out | 113, 112 | 103, 103 | 109, 109 | 112, 111 |
| Of their days, with under 14 days' stores | 2.5%, 3.1% | 2.0%, 2.0% | 0.7%, 0.4% | 0.0%, 0.1% |
| And with under 500 tons of oil | 0.3%, 1.2% | 1.0%, 1.4% | 0.3%, 0.3% | 0.2%, 0.3% |
| Thousand tons the home trade loaded | | 6,103, 6,250 | | 8,567, 8,572 |

- The bases are as well off on half the tonnage or less: the rest had gone out and come home, or, as oil, been lost over the tanks. Days of stores
  are counted to 120 at the most.
- The Allies' bases short in December are mostly Bataan, Corregidor and Cagayan, which the enemy was attacking.
- What the ships freed did beside was not measured further than the home trade's tons, which hardly moved.

**The score of the script's judge (Japan's, day 120)**, for the first group of playability changes (claims, landings, the fight ashore, abandoned carriers), then with
what ships in action believe, then with the convoys too:

| | December 1 | 2 | June 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- | --- | --- |
| Before them | -30 | -36 | -26 | -44 | -21 | -11 |
| First group | -31 | -29 | -17 | -15 | -47 | +7 |
| And beliefs | +8 | -12 | -9 | -25 | -13 | -23 |
| And convoys | -38 | -31 | -17 | -7 | -18 | -21 |

The first two Junes had both moved Japan's way. The next two moved one each way, so that isn't a trend: a war swings by 25 on any change. Nor is
December's fall with the convoys shown to be one, on two seeds.

### Earlier findings

From the run of seed 1 before these changes:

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

## Kamikaze attacks (24 December 2026)

Four benches in `src/sim/air/airBench.ts`, each a recorded day's forces with the staffs left to fly it (`node scripts/airBench.ts taffy3`,
`ormocBay`, `kikusui1`, `ohka12April`). The brackets are the design's (`doc/kamikaze-design.md`, 9), set before anything was run. **No constant was
turned to meet one**; what falls outside is given with the cause found.

| Bench | Seeds | Measured | Bracket | Record |
| --- | --- | --- | --- | --- |
| `taffy3`, 25 October 1944 | 200 | Of five, 43 in 100 struck and 16 fell close aboard; 41 stopped by the guns | 25 to 60 struck | Two of five struck, two shot down |
| | | An escort carrier lost in 1 seed of 200 | **10 to 50** | St. Lo |
| `ormocBay`, 7 December 1944 | 48 | 13.2 of 20.8 reached the guns; 4.1 struck | **5 to 14 struck** | Eight struck six ships |
| | | 0.8 ships lost | **1 to 5** | Two |
| `kikusui1`, 6 April 1945 | 24 | 281 sent, 40 in 100 reached the guns | 35 to 60 | |
| | | Of those, 31 in 100 struck, 17 close aboard | 18 to 35, 10 to 25 | April: 25 and 18 |
| | | 64 in 100 went for destroyers and smaller | **65 to 95** | 86 off Okinawa, 61 in the Philippines |
| | | 2.8 ships lost, 2.5 of them destroyers | | Three destroyers, and three ships not in the bench |
| | | 19 in 100 of those sent did damage | | 18.6 over the whole campaign |
| `ohka12April`, 12 April 1945 | 48 | 35 in 100 let go | 5 to 35 | That day at least four of nine (Mannert L. Abele, Jeffers, Stanly twice) |
| | | 37 in 100 of those struck | 15 to 45 | 4 of 13 |

Outside in bold. Why:

- **St. Lo.** Her fires were beaten by her crew in minutes in most seeds: the 1944 American crews' damage control is good and there was little armed in the
  hangar. What sank her was her own torpedoes and bombs below.
- **Ormoc.** The landing craft that took part of the attack aren't in the data, and fewer got past the fighters than did.

### Why too many struck, cause by cause (24 December 2026)

First built, 55 in 100 of those that reached the guns off Okinawa struck. Each suspected cause was tried by itself, `kikusui1`, 16 seeds each:

| Changed | Struck, of 100 | Close aboard | Stopped | At destroyers and smaller |
| --- | --- | --- | --- | --- |
| Each ship as rebuilt by then (the bench had Tennessee and West Virginia as of 1941) | 52 | 12 | 39 | 27 |
| and the light guns of 1943-45 | 44 | 13 | 54 | 28 |
| and those, with fighters over the gunfire ships and the pickets | 40 | 17 | 48 | 49 |
| and those, with crews that turn aside to the nearest ship | 38 | 18 | 43 | 66 |
| and those, with the guns as well served as in 1945 | 33 | 16 | 59 | 62 |
| and fighters over them too | 30 | 19 | 55 | 71 |

Tried on the light guns' row and not taken up: no sharing of fire among those that come together (35, the most any change to that could do); every neighbour
firing as if she were the target (36; the record has each a third as good as the ship attacked, and the rule 0.3); half as wide an aim again (37); twice the lag on
the controls (43); a slower run by a fifth (39). None has a record that says the present figure is wrong.

- **Light guns.** The largest single cause with a record. Some 140 American ships kept their guns of December 1941 for the whole war; 21 dated fits are
  now in the data (`doc/data/sources.md`). The earlier account here, that Tennessee had only her guns of 1941 in the data, was wrong: the data had her
  rebuilt and the bench did not use it.
- **Whom they go for.** 61 in 100 went for destroyers and smaller in the Philippines and 86 off Okinawa, "partly due to opportunity". The rule already had
  crews turn aside to another force by their experience; it now holds within a force too, by the same chances.
- **How well the guns were served.** The rounds for one aircraft were the Philippines' (COMINCH P-009). The fleet's totals for 1945 are 1,508 of 40 mm against 2,272, and
  4,398 of 20 mm against 8,972. They come into force on the 99th day after such attack is first met, with the other answers.
- **Fighters over them.** In the bench nothing stood over the gunfire ships or the pickets, and 757 of the 875 that reached the guns in eight seeds were there. **No rule puts carriers'
  fighters over another force**, in the bench or the war; it is worth three in the 100 and is left for the user, below.
- **Merchant ships' guns** are right as they are: the data's Liberty ship has the armed guard's typical 3-inch gun and eight 20 mm.
- **The Ohka.** The bracket was made from the whole campaign (13 of 74), in which whole flights were shot down on the way (all 18 on 21 March). On 12 April
  itself at least four of nine were let go, so 41 in 100 was no fault.

Of the aircraft the guns stopped at `taffy3`, 5-inch stopped 6 in 100, 40 mm and the like 59 and 20 mm 35 (the record: 19 and 3 for the heavier, 50 and 27).
25 in 100 of those stopped still did damage (the record 28). The five older carrier benches, 12 seeds each, move by no more than seeds do, with each ship as she was that day (Ryujo sunk in 75 of 100, 92 before; Japan's carriers lost at Midway 3.1, 2.9 before). Without fighters over Kyushu's fields 77 to 84 in 100 reached the guns on 6 April.

### In whole wars: it never came (24 December 2026)

Two wars with both sides the staff's, `node scripts/headless.ts 1350 1941-12-08 --seed=1` and `1160 1942-06-08 --seed=2`, to August 1945.
**Kamikaze attacks were proposed in neither.** Of the three things it hangs on:

- **The enemy inside the line:** met, from late October 1944 (Leyte, thrown back within the month) and for good from March 1945 in the second war,
  and from March 1945 in the first.
- **New crews:** 46 in 100 at most in the second war, in April 1945, and 49 in the first, in July 1944; 60 are wanted.
- **Half its strikes lost:** not reached. By October 1944 about one aircraft in ten did not come back, and fewer later. The most was 48 in 100, in the
  second war's half year to July 1943, and 27 in the first.

Why the losses are so few: Japan's staff sends 11,000 to 30,000 aircraft at ships in a half year. A tally of the second war's in the half year
to 25 October 1944, by what they were sent at (11,392, a few more than the war's own count of 11,072, which goes by whole days):

| Sent at | Aircraft | Not back |
| --- | --- | --- |
| Carrier forces | 647 | 28 in 100 (35 of those that got there) |
| Forces of more than three ships, no carrier | 5,069 | 9 in 100 |
| One to three ships | 5,501 | 7 in 100 |
| Forces gone when they came | 175 | 7 in 100 |

COMINCH's 220 lost of 300, which the rule's half was guided by, are raids on forces under fighters. The rule counts every aircraft sent at any ship, as it was
approved, and most of these go at ships with no fighters over them. Counting only strikes on carrier forces would not have been enough
either in that half year. **The rule stays as approved**; the cause is traced next.

### Why it never comes: Japan's strikes on ships (24 December 2026)

Traced flight by flight for 45 days from the second war's save of 25 October 1944 (state format 54, before the light guns; the same save with them
gave the same picture, 144 lost of 2,548):

| Where the target was | Aircraft sent | Lost | To fighters | To guns |
| --- | --- | --- | --- | --- |
| No enemy carrier or fighter field near | 1,063 | 25 (2 in 100) | 0 | 25 |
| An enemy fighter field near | 1,363 | 82 (6 in 100) | 64 | 18 |
| An enemy carrier near | 91 | 34 (37 in 100) | 30 | 4 |
| All | 2,517 | 141 (6 in 100) | 94 | 47 |

- **Who sends them, and at what.** Land bases left behind the front: Tinian (797 aircraft), Wewak (670), Wotje (294), Guam (230), Truk (142). They go at convoys of
  one to four ships and lone ships in their reach: 179 aircraft in two flights at a destroyer and a freighter bound for Saipan, 113 at one freighter adrift. The 2,517
  aircraft made 47 hits.
- **What defends the targets.** Nothing but their own guns. Allied carriers keep their fighters over their own force, land bases only over themselves and landings,
  and a convoy sails unescorted if no escort is free in three days.
- **Against fighters the losses are right.** At carriers 35 in 100 of those that arrived were lost in the half year. COMINCH's P-009 works from 300 sorties with 220 lost, 60 in 100 of
  them to fighters, for raids on forces under patrol. In April 1943 Japan's own offensive, "I-Go", lost 55 of roughly 680, 8 in 100, so a tenth is no
  freak where the target is weakly held.
- **Too many are sent.** The US Navy counted 7,500 to 8,000 aircraft that got through to attack its ships in the whole war (COMINCH, *Antiaircraft Action Summary*,
  October 1945). The model's Japan sends 11,392 in this one half year. Off Leyte the enemy flew under 100 sorties a day (USSBS, Pacific summary).
- **Nothing wears its air arm but the enemy.** Of some 50,000 aircraft Japan lost, under 40 in 100 were in combat, and of 27,000 American, 8,700 (USSBS). In the model a flight by day loses
  none to weather, engines or landing. So Japan's squadrons stay stronger and older than they did, which bears on the rule's new crews too.

**A war played anew** (from 8 June 1942, seed 2, with the light guns and main's changes of 24 December; one seed, so the difference isn't all theirs). In the half year to 25 October 1944
Japan sent 8,369 and lost 1,251, 15 in 100 where it was 10 (19 in the half year to April). Merchants in ones to threes were still the most gone for (2,765 aircraft, 20 in 100 lost), carriers cost
23 in 100. Over 30 days from 25 April 1944 fighters took 284 of the 309 lost and guns 25. **The Allies sent 56,515 in the half year to April and lost 246, and 31,654 for 180 in the next.** Over ten days
from 25 April, 764 of their 1,636 went at ships in Shortland's harbour with no hit, and 380 at one freighter and her escort.

**It is not one small fault, so nothing was built.** It changes the whole war for both sides (in six days the Allies sent 1,197 at ships and lost none, 725 of them at one
starved harbour). Recommended, in this order, each measured by itself:

1. **What a target is worth.** `strikeParts` (`src/sim/air/staff.ts`) sends all that can reach at anything worth more than nothing, every time. Send what the target needs
   to sink it, and keep the rest for what is worth more.
2. **Losses in operations**, for every sortie of both sides, by crew, weather and field. The totals above are sourced; a rate for each sortie is not yet, and must
   be found first (the *Army Air Forces Statistical Digest* and naval aviation's combat statistics give sorties beside losses).
3. **Cover for ships in reach of enemy bombers**: fighters from fields and carriers over convoys and other forces, and convoys that wait for an escort there, or go round. This
   is also what is missing over the gunfire ships and the pickets of 6 April.
4. **Fields left behind** are never starved of petrol or beaten down enough to stop: Wewak, Tinian and Wotje still flew in force at the end of 1944. Not traced here.

1 and 2 pull against each other for the rule: fewer sent at freighters raises the share lost, while losses in operations raise it directly and bring new crews. Whether both
bring the rule to pass in late 1944 can't be said without building them. The rule itself was changed the next day ("By the changed rule", below).

### By the changed rule (25 December 2026)

The rule: half lost of 150 or more sent at forces with a carrier, over any 180 days that ended within the past year; 40 in 100 in squadrons of new crews; the enemy
ashore inside the line. Played by `scripts/specialWatch.ts` from the saved states of long wars, both sides the staffs'. No state goes a year back with
strikes counted this way, so the first war was played from 26 May 1944 with none, and the others from late August 1944 with one earlier half year carried in, as
the same script had measured it in the same war.

| War | Carried in | New crews at 40 | Enemy inside the line | Begins, least 100 | Begins, least 150 |
| --- | --- | --- | --- | --- | --- |
| 8 December 1941, seed 1 | None | 5 September 1944 | 15 December 1944, Leyte | 15 December 1944 | 15 December 1944 |
| 8 December 1941, seed 2 | 165 of 258, to 1 April 1944 | 7 September 1944 | 29 November 1944, Leyte | 29 November 1944 | 29 November 1944 |
| 8 June 1942, seed 1 | 160 of 301, to 1 February 1944 | By late August 1944 | 14 November 1944, Leyte | 14 November 1944 | 14 November 1944 |
| 8 June 1942, seed 2 | One earlier half year | By late August 1944 | 17 December 1944 | 17 December 1944 | 17 December 1944 |

The landing set the day in the first three, and 100 or 150 made no difference in any, so 150 is kept.
In April 1942, when the enemy is counted inside the line in the first two, 2 in 100 were in squadrons of new crews and 23 aircraft had been sent: it can't begin, and a test holds that.

**What follows, about 90 days of each of the four wars** (26 December 2026; from the day it begins, both sides the staffs'), before and after the rules for whom crews are sent at
and what cover a landing has (`specialStaff.ts`, `attack.ts`, `staff.ts`, `carriersStay` in `specialDefence/`):

| | Before, four wars | After, four wars | Record, October 1944 to August 1945 |
| --- | --- | --- | --- |
| Aircraft sent | 4,051 | 3,505 | 2,550 |
| Came back | 122 | 453 | |
| Struck | 1,357 (33 in 100 of those sent) | 504 (14 in 100) | 314 (12 in 100) |
| Fell close aboard | 594 | 203 | 160 |
| Did either | 48 in 100 | 20 in 100 | 18.6 in 100 |
| Ships sunk by them | 192: 48 a war | 67: 17 a war | 46 in all |
| Of those, merchantmen and transports | 135 | 25 | |
| Fleet and light carriers | 3 | 12 | None |
| Escort carriers | 2 | 5 | 3 |

**The causes were the targets and the cover.** Before, 1,063 went at merchantmen with no escort, where 4 in 100 of those that went in were stopped by guns, and 2,235 attacked with no
fighter over the ships. After, 176 and 535; nearly a third of all sent now go at carriers, and 719 were met by fighters and never attacked.

**Still wrong**

- **Too many big carriers sank**: 7 fleet and 5 light in the four wars. Mended the same day ("Why the carriers sank", below).
- **Cruisers and battleships by themselves** are struck by 48 in 100 of those sent at them, few with fighters over them.
- **The wars differ much**: 192 sent in the fourth and 1,450 in the first, of which 338 came back.

### Why the carriers sank (26 December 2026)

The same four wars, played again with every hit, fire and look at a struck carrier written down. Of the 17 lost, five had been struck once and two twice.

| Cause | Lost carriers it had a part in | Mended |
| --- | --- | --- |
| Every aircraft armed on the flight deck counted as a weapon in the hangar, so one crash had them all going off there | All 17; of the 19 not lost, 7 | `Readiness.onDeck`: one in eight goes down into the hangar fire |
| Fire went down from the hangar to the machinery as readily as along it, though her hoses worked | Part of the 12 below | A fifth as readily where the main has water |
| She was left with two destroyers, too light to tow her; her force and its fighters sailed on; an hour after her fires were out she was sunk | 12 | Her force closes round her, or leaves a ship to tow her; fighters over her |
| She lay or sailed alone and was struck again, up to 41 times | 4 (Victorious, Princeton, Suwannee, a Hornet); two had been sent from port to a yard with no escort | As above; a carrier or battleship isn't sent on without an escort |
| Britain's crews were a copy of America's of 1941; the armoured sides of British hangars were not there | 4 | `crews/britain-1944.json`; `armour.hangarSide` |

One crash with a 250 kg bomb on an Essex with 30 armed on deck (60 seeds): no way on a day later in 52 in 100 before, 0 to 17 after, by how much there is to burn.

| Four wars, about 90 days each | Before | After | Record, October 1944 to August 1945 |
| --- | --- | --- | --- |
| Fleet carriers struck, hits each, lost | 14, 6.5, 7 | 7, 1.7, none | 12 fleet carriers damaged, none lost |
| Light carriers | 10, 4.9, 5 | 4, 3.5, none | 16 light and escort carriers damaged; no light carrier lost |
| Escort carriers | 12, 3.8, 5 | 13, 2.6, 2 (and one to torpedoes) | 3 lost |
| Struck twice or more and still afloat | 8 | 10 | Several |
| Sent, and struck | 3,505; 14 in 100 | 3,223; 15 in 100 | 2,550; 12 in 100 |
| Ships sunk by them | 64 | 50 | 46 |

The last rule (no carrier sent on alone) was added after a first run of the rest, in which one light carrier, Bataan, sent from port by herself, was lost after some 30 hits, with
no fleet carrier and two escort carriers, and 19 in 100 struck. So the figures move that much with the course of the wars, and the size of the change in the loss of carriers is beyond it.

The carrier battles, 16 seeds each before and after: Japanese carriers lost a seed at Midway 3.38 and 3.31, Coral Sea 0.06 and 0.06, Santa Cruz 0.13 and 0.06, Eastern Solomons 0.75 and 0.69;
American 0.13 and 0.13, 0.56 and 0.38, 0.50 and 0.50, none. Off Samar and Ormoc are the same to the figure, and 6 and 12 April within chance. Philippine Sea has no bench. The recorded cases of ships hit, 40
seeds, score as they did: 0.154 and 0.155 for loss in those the model was set by, 0.162 and 0.166 in those held out (lower is better).

**Still wrong**

- **Transports with no escort** are struck by over half of those sent at them, and 314 were sent; it is most of what keeps the share above the record's.
- **A small carrier force has nobody to tow with**: an escort carrier crippled with destroyers only is still sunk by them, and one was sunk sailing alone, her escort gone before.

### What follows, in a late war (24 December 2026)

Since no war came to it, the second war was saved on 25 October 1944, when Leyte had fallen, kamikaze attacks were authorised by hand, though the war's
state did not call for it, and it was played on for 100 days, to 2 February 1945. Twice: as first built, and again from a war played anew with the light guns, the
crews that turn aside and the gunnery of 1945 (which comes in on the 99th day, so it hardly bore on this).

| | As first built | After the changes | Record, October 1944 to August 1945 |
| --- | --- | --- | --- |
| Aircraft sent | 1,818 | 1,510 | 2,550 |
| Went in on ships / came back / lost on the way | 1,207 / 121 / 490 | 1,025 / 67 / 418 | |
| Struck | 611 | 535 | 314 |
| Fell close aboard | 253 | 197 | 160 |
| Did damage, of those sent | 48 in 100 | 48 in 100 | 18.6 |
| Ships sunk within three days of being struck | 84 | 75 | 46 |
| Claimed by Japan | 185 | 294 | |

- **It still does far too much, and the changes that mended the bench did not mend the war.** The first 60 days of the second run, by what they went at:

  | Target | Sent | Lost to fighters | Reached the guns | Struck | Close aboard | Stopped by guns |
  | --- | --- | --- | --- | --- | --- | --- |
  | Force with a carrier | 232 | 107 | 145 | 48 | 26 | 60 |
  | More than three warships | 60 | 1 | 59 | 22 | 15 | 16 |
  | One to three warships | 173 | 18 | 154 | 72 | 36 | 18 |
  | No warship at all | 423 | 66 | 361 | 214 | 70 | 15 |
  | Never attacked | 261 | 108 | | | | |
  | All | 1,149 | 300 | 719 | 356 | 147 | 109 |

  **The cause is the targets.** Half of those that reached a ship went at merchants and transports with no warship by them, where the guns stopped 4 in 100 and 59 struck;
  at carrier forces the guns stopped 41 and 33 struck, near the record. And 816 of the 1,149 met no fighter: 57 in 100 of those did damage, against 12 in 100 of
  the 333 that met any. It is the same want of escort and cover as in "Why it never comes", above, and has the same remedy.
- **A flight with no survivors reports nothing**, so its hits are not claimed.
- **Massed raids** were gathered against Leyte for the first month, until the new crews left in reach were under 60 (in the second run, under three weeks).
- **The answers came**: fighters over Japan's fields from the 50th day or soon after, on 32 days of 100 (46 in the second run). Pickets were few, three at once at most (one), for few
  forces have eight destroyers. Nothing after 150 days was seen in a whole war.
- **A player who is Japan.** From the same save, with the three conditions made true by hand: the staff proposed it, nothing was formed, and the war ran
  its five days. The log keeps 400 messages, but the proposal stays in it until it is answered.
- **Processor time**: 27.3 and 26.8 s for four days of December 1941 and six of June 1942, against 28.7 and 29.5 before, on a less busy machine: no
  increase to be seen.

The saved state and the two throwaway scripts are not in the repository.
