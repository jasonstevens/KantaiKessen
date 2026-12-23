# The submarine war: design and build brief

22 December 2026. The design as written; steps 1 to 7 were built on 24 December 2026. It was written for
a builder who knows only the repository and this document. Nothing here was measured with a headless war (the job's
rules forbade long runs): the causes are from reading the code, the estimates are arithmetic, and what a run has to
confirm is listed in section 9 with its command.

Subject: the submarine war of both sides. Known faults (the work order's): Allied submarines sink little; in several
headless wars the Allies lose more merchant ships than Japan, whose shipping was the one destroyed; Allied boats are
lost too seldom (3 to 6 in 600 days against 15).

Words used. A figure is **sourced** only where the source was opened for this document and the figure seen in it:
section 13 lists them, and a letter in square brackets points there. **Judgement** is Claude's call. **From memory,
not opened** is something remembered and not checked: it must not go into data or docs as fact until a source is
opened. "The staff" is the side's own AI. Line numbers are those of `main` at `8b77fa63`.

**Approved by the user, 24 December 2026** ("start all four"), having been told what it brings: tactics that change over
time by navy, crews that gain experience, a proper approach and attack instead of a dice roll, and the torpedo's faults
corrected on their real dates. Steps 1 to 7 and 10 are to be built. Not step 8 (the conn of a submarine and the new
patrol panel), which waits for the user's word and a mockup; no mines; and the score stays a tool of the scripts. **Built that day.** What is built has been cut
from this file, and its section numbers kept.

## 1. The calls that need the user

Four. Each has the default this design takes if there is no answer.

1. **Does Japan's merchant fleet carry the home islands' trade?** Today Japan's 1,470 merchant ships lie in port as a
   count and sail only when a base runs short of oil or stores. The oil, ore, rice and bauxite that came home from the
   south and the mainland are not in the game, so the lanes where history's boats did most of their killing (the East
   China Sea, Luzon Strait, the South China Sea) carry little, and sinking ships there costs Japan nothing at home.
   - **Recommended: yes**, as the last step (section 4.17): the home ports use oil and stores every day, the resource
     ports make them, and the staff's ordinary convoys carry them home. No new kind of stock.
   - Without it, expect Allied boats to sink a third to a half of history's tonnage however well the rest is built
     (some 3 million of Japan's 6.4 million tons were needed for its imports [W]), and the tanker war not to happen.
   - It touches base stocks, which the bases design owns. Default taken: designed here, built last, and only with
     your yes.
   - **The user's answer, 23 December 2026: "yes to home trade".** Built that day, with the sailings of 4.12: section
     4.17 says what was built otherwise than designed, and `doc/simulation/logistics.md` ("The home islands' trade") the
     rules.
2. **Should merchant shipping sunk count in the score?** (No longer a call for the player's game: the user took the score out of the game on 23 December 2026 (`doc/simulation/war.md`),
   and it is now a tool for the scripts.) The score counts bases and warships. A side could lose its
   whole merchant fleet and the standing would not move.
   - **Recommended: yes.** Japan's tonnage lost is set beside history's for the same date (the record has it by year)
     and counts one point for each 50,000 gross tons ahead or behind, so a million tons is worth two fleet carriers.
     The weight is judgement. Default taken: shown in the standing and the headless report, not yet counted.
3. **How far does the conn of a submarine go?** It is listed as not built.
   - **Recommended:** the same conn a ship has, in the same battle view, from the moment a boat has an enemy in sight
     within 20 nautical miles: course, speed, a three-way depth switch (surface, periscope, deep), target, how many
     torpedoes, fire. The clock runs at whatever speed you choose until torpedoes are in the water. Patrols stay
     orders on the chart, as now. You see only what the boat's periscope, lookouts, radar and hydrophones give.
   - The other way would be a patrol-long conn on the theatre chart (steering her for weeks). Not recommended: that is
     the admiral's order, already there.
4. **Mines and accidents stay out?** Mines are on the list of suggestions not taken up. Eight American boats are
   presumed mined and six were lost to grounding or accident [L], and mines took 9.3% of Japan's merchant tonnage [U].
   - **Recommended: stay out for now.** The targets in section 9 leave them out, so Allied boats lost should come to
     about three quarters of history's count and no nearer.
   - **The user's answer, 22 December 2026:** roadmap them. The design is `doc/mines-design.md`.

## 3. The record

### 3.1 Tonnage and boats, by year

Japanese ships sunk by American submarines, as the Joint Army-Navy Assessment Committee had them. The whole war:
1,113 merchant ships of 4,779,902 tons and 201 warships of 540,192 tons [J]. By year, as quoted by Frank [F] and in
Wikipedia's table [A] (the yearly tons add to the committee's total for warships and merchant ships together, so they
are probably both):

| | War patrols [F] | Ships sunk [F] | Tons [A][F] | A patrol | American boats lost [F] |
| --- | --- | --- | --- | --- | --- |
| December 1941 and 1942 | about 350 | about 180 | 725,000 | 0.5 | 7 (and Sealion, bombed at Cavite) |
| 1943 | about 350 | about 335 | 1,500,000 | 1.0 | 15 |
| 1944 | about 520 | 603 | 2,700,000 | 1.2 | 19 |
| 1945 | not given | 156 | 415,000 | | 8 |

- Japan's merchant fleet, all causes (Parillo, as Wikipedia gives him [A]): 6,384,000 tons on 7 December 1941; lost
  51,600 in December 1941, 1,095,800 in 1942, 2,065,700 in 1943, 4,115,100 in 1944 and 1,562,100 to August 1945;
  1,466,900 left.
- By what sank it: submarines 54.7% of the 8.9 million tons, carrier aircraft 16.3%, army aircraft 10.2%, navy and
  marine land aircraft 4.3%, mines 9.3%, gunfire under 1%, accidents 4% [U].
- British submarines sank 43 ships of 91,436 tons and Dutch 12 of 45,969 [J].
- American boats: 52 lost in the war, all but Dorado in the Pacific: 33 known sunk by Japan, eight presumed mined,
  six by accident or grounding, three by their own torpedoes, two by friendly fire [L]. Read from the list boat by
  boat [L]: Japanese surface ships about 22 (two in 1942, seven in 1943, eight in 1944, five in 1945), aircraft five
  and four more with ships, one by a submarine (Corvina, by I-176), one by a shore battery.
- The repository's own fates (`src/data/ships/`, each file sourced) give Allied boats lost as 4 in December 1941, 6 in
  1942, 14 in 1943, 20 in 1944 and 10 in 1945, Dutch and British among them.
- Japan's boats: 63 ocean-going at the start, 111 completed in the war, 128 lost [C]. The repository's fates have 121:
  3 in December 1941, 14 in 1942, 26 in 1943, 53 in 1944, 25 in 1945. Of American kills in the Pacific, surface ships
  made 60, ship-borne aircraft 9.5 and shore-based aircraft 3.5 [N]; the fates add about 14 to Allied submarines.
- Allied merchant ships sunk by Japanese submarines in the whole war: 184 of 907,000 gross tons (Bagnasco, as
  combinedfleet.com gives him [C]). No count by year was found.
- What Japan's boats did to warships in 1942: two fleet carriers and a cruiser sunk, with several destroyers; a
  carrier damaged twice and two battleships once [C][S].

### 3.2 How each navy used its boats

- **United States.** "Execute unrestricted air and submarine warfare against Japan" was ordered on the afternoon of 7
  December 1941 [A]. 27 Asiatic Fleet boats began patrols round the Philippines and Indochina that day; they fell
  back to Surabaya and on 1 March 1942 left for Fremantle, where they stayed [A]. Early doctrine wanted heavy
  warships, and boats were sent against guarded bases and fast ships [F][W]; in June 1943 Nimitz's order still listed
  carriers and battleships first [W]. In 1943 the weight moved to the shipping lanes and their narrows, the "Luzon
  bottleneck" above all [W]. Command boundaries kept boats out of Luzon Strait for a time [A].
- **Radar.** The SJ surface set went to sea in June 1942 and was "on all submarines by early 1943"; the later SJ-1
  reached "over thirty miles" [R]. No range by size of target was found.
- **Fire control.** The Torpedo Data Computer tracked its target and set every torpedo's gyro, so a boat need not be
  pointed at the firing point; other navies' gear was "none as advanced" [T]. Tambor of 1940 was the first class
  designed for it [T].
- **Wolf packs.** The first "coordinated attack group", Cero, Shad and Grayback under Momsen, sailed from Midway on 1
  October 1943. Packs "usually comprised three boats", under the senior captain, formed before sailing. Pearl
  Harbor's command used them; the South-West Pacific command preferred single patrols [P].
- **Codebreaking.** The "maru code" was broken in January 1943 [A], the merchant codes mastered that spring [F]. For
  the Take Ichi convoy of April 1944 the decrypts gave route, speed and daily noon positions, and boats were placed
  on its track [K]. The intelligence design owns this as a source.
- **Lifeguard.** From early 1944 boats were stationed to pick up airmen; 504 by the end of the war [A].
- **Britain and the Netherlands.** Dutch boats attacked the Malaya landings in December 1941 and lost three. British
  flotillas worked from Ceylon; the 8th moved to Fremantle late in 1944 and to Subic Bay in April 1945 [A].
- **Japan.** Doctrine was the fleet action: boats were scouts to "locate, shadow, and attack Allied naval task
  forces", and lay off bases for fleets that did not come [C][S]. A German proposal to attack the supply line from the
  west coast to Hawaii was refused [I]. Commerce raiding from Penang in the Indian Ocean was "few" and brief [S]. The
  main base was Kwajalein until it fell in February 1944, then Saipan until July [S].
- **Supply runs.** From 16 November 1942, for three weeks, 16 boats ran food to Guadalcanal, one a night, 20 to 30
  tons each: "about one day's worth of food for the 17th Army" [G]. After 1942 the boats went more and more to
  supplying cut-off garrisons [S], in "hundreds of sorties"; 26 boats were built for the Army for it [C].
- **Japan's boats as targets.** No radar until June 1944, slow to dive, "easy to track on sonar" [C]. USS England sank
  six in twelve days of May 1944 [E].

### 3.3 The American torpedo, as the sources date it and as main models it

| Fault | The record [M] | In `usn-21in-mark-14.json` | In the model |
| --- | --- | --- | --- |
| Ran deep | Net tests 20 June 1942: set for 10 feet, through the net at 25; "an average 11 ft deeper". Conceded 1 August 1942. | until 1942-08-01, no `effect` | 30% of hits fail |
| Magnetic exploder | Early explosions (skippers said 10%, the Bureau 2%). Pacific Fleet boats ordered to switch it off 24 June 1943; the South-West Pacific's at the end of 1943. | until 1943-06-24, no `effect` | 30% of hits fail |
| Contact exploder | Tinosa, 24 July 1943: nine duds from 875 yards on the beam. Drop tests: 70% failed at 90 degrees, about half as many on a glancing blow. New pistols at sea in September 1943. | until 1943-09-30, no `effect` | 30% of hits fail |
| Circular runs | 24 reported cases; Tang and Tullibee lost to their own, perhaps Grunion; the Mark 14 never got the Mark 15's collars [M][L]. | not there | not there |

- The Mark 10 of the S boats ran four feet deep until 5 January 1942 (in its file, with its source).
- 800 torpedoes had been fired by June 1942; only 2,000 were built in 1942; 233 were lost at Cavite [M]. Skippers
  were sparing with them all that year.

### 3.4 Japan's convoys and escorts

- "Convoys were not routinely assembled until 1943" [K]. The first Hi convoy (tankers and fast ships, Japan to
  Singapore by the East China Sea, Formosa Strait and South China Sea) sailed on 10 July 1943; 86 sailed by February
  1945 [H].
- The Combined Escort Fleet was organised on 15 November 1943 [O]. From about the summer of 1943 an important convoy
  had a captain as its commodore [Y].
- After February 1944, the worst month of the war for merchant losses [O], the average convoy went from five ships
  to "large" convoys of ten to twenty, to give each more escorts [K].
- The First Escort Fleet had about ten destroyers, eight coast defence ships, three minesweepers and one or two
  chasers in May 1944; about four destroyers and 45 coast defence ships in November 1944 [Y].
- Radar detectors on most escorts by April 1944, radar from about September 1944 [O]. A secondary source has it
  that in 1943 the escorts "possessed neither active sonars nor radars, and their depth charges were ineffective"
  [W].
- Aircraft: 170 on the South China Sea route in 1944, at most 36 of them bombers for submarines, "half with radar and
  half with the magnetic device, which was very effective" [Y]. Oi called radar aircraft with the magnetic detector
  the best weapon they had [O]. Carrier raids on Formosa in October 1944 "practically eliminated" them [O].
- Escort carriers sailed with Hi-71 (Taiyo, with three destroyers and nine coast defence ships for 17 ships) and
  Hi-81 (Shinyo); both carriers were sunk by submarines [F].
- Routes hugged the coast; in October 1944 the Singapore route moved to the mainland shore; convoys between Japan and
  the south were given up in February 1945 for single sailings, and the route on 15 March 1945 [O][Y].
- "Convoying and re-routing decreased the freight moved per ship by ... 43 percent in the closing months" [U].
- Depth charges [D]: the Type 95 of 1940, 100 kg, sinking 1.9 metres a second, set for 30 or 60 metres; its later
  marks added 90 and 120 metres (no date given). The Type 2 of 1943, 105 to 162 kg, 3 metres a second, 30 to 145
  metres. "Attacks were often broken off too soon, and DC settings were too shallow." Early destroyers "carried
  almost no" depth charges, coast defence ships 12 to 18; late in the war about 30 and about 120.
- In June 1943 Congressman May told the press the charges were set too shallow; Lockwood said the Japanese "set them
  deeper now" and put the cost at "as many as 10 submarines and 800 crewmen" [Q].
- A destroyer hunting Gurnard dropped about 100 charges without harm, going "too great a speed for her detection
  gear to function" [K].

### 3.5 The Allies' anti-submarine weapons [N]

- Depth charges: Mark 6 (1938), 300 lb of TNT, 8 feet a second, to 300 feet (later 600); Mark 7, 600 lb, to 600
  feet from August 1942; Mark 9 (1943), 200 lb, 14.5 to 22.7 feet a second, 300 or 600 feet.
- "A single pattern had about a 3% lethal chance" early; the Mark 9 "about 6%"; Hedgehog (in production late 1942,
  24 contact-fuzed bombs of 35 lb thrown ahead) 8% a pattern in mid-1944 and 10% by mid-1945.
- By the end of 1943 about 30% of submarines detected were damaged and 20% killed; in the last year 35% and 30%.

### 3.6 What was looked for and not found

Patrol length and refit time; how many boats were on station at once; torpedoes fired and hits by year; hit rates;
the ranges of the SJ and SD sets by target; Japanese sonar sets and their ranges; Allied merchant losses to Japan's
boats by year; how Allied merchant ships sailed in the Pacific (the page opened was the Atlantic chapter). Each is
marked where the design leans on it.

## 4. The mechanisms

One principle: a boat finds, closes, fires and is hunted in the same world and by the same models as every other
ship. The hourly dice in `submarine.ts` (`approach`, `chance`, `huntKills`) go. Nothing below has a multiplier for a
side or a year: what differs by navy and date is data (a set fitted, a weapon in service, a practice recorded).

New files: `src/sim/combat/submarineAi.ts` (the boat's own decisions), `submarineAction.ts` (the attack and the hunt),
`src/sim/logistics/patrols.ts` (the staff's patrols, moved out of `submarine.ts`), `src/sim/air/antiSubmarine.ts`.
`submarine.ts` keeps diving, the battery and the marks of a submarine force.

### 4.1 to 4.11, and 4.13: built

`doc/simulation/submarines.md` has the rules as they are, and `doc/verification.md` ("The submarine war") how they measure. What was built
otherwise than designed here, all Claude's calls:

- The gear to hunt submarines with is dated by navy (`src/data/antiSubmarine/`), not entered on each class of ship.
- Night attacks on the surface are a share of a navy's night attacks, not all or none: the record has 30 per cent of American attacks made so in 1942.
- A zigzag is steered in real legs, whose turns spoil a boat's plot. The plot itself grows no slower for it, which would have counted it twice.
- She fires from 3,000 yards on the surface at night, not 2,000: Dienesch has such shots at 2,100 to 6,700.
- Second damage doubles the chance the next pattern sinks her. It does not sink her outright.
- Boats go home to a much nearer port that has oil, if they can be refitted there or it is 800 miles clear of the enemy's airfields. Tenders do not move forward.
- Boats are not posted as scouts, the theatre staff asking for none.
- Escorts sent after a boat, and harbour craft, search a circle by arithmetic, ship by ship but not steered.
- Aircraft patrols against submarines are reckoned by the hour and are not flights.
- An escort within 1,500 yards by day may see a periscope. The design said she can be seen, and gave no rule.

### 4.12 Sailings: single ships and convoys

What sails and with what, not which way it goes (the theatre staff's).

The kind of data is the theatre-staff design's `shippingPractice` (its 4.2): one file for each navy and the day a
practice began, with `escortsMost` and `routesByLosses`. Routes, the source of a convoy and the number of its
escorts are that design's, and its figures stand. This design adds two fields, and three days to Japan's:
`shipsPerSailing: [least, most]`, and `huntPasses` (4.8). Whichever design is built first makes the kind; the
other adds its fields.

| File | Ships a sailing | `huntPasses` | `escortsMost` (that design's) | Standing of this design's two |
| --- | --- | --- | --- | --- |
| `japan-1941-12-07` | 1 to 3 | 3 | 1 | "Not routinely assembled until 1943" [K] |
| `japan-1943-07-01`, added | 4 to 6 | 3 | 1, carried on | The first Hi convoy [H]; five ships [K] |
| `japan-1943-11-15` | 4 to 6 | 6 | 4 | The Combined Escort Fleet [O] |
| `japan-1944-03-01`, added | 10 to 20 | 6 | 4, carried on | [K] |
| `japan-1945-02-01`, added | 1 to 3 | 6 | 4, carried on | Single sailings [O] |
| the Allied navies, `-1941-12-07` | up to 6, as now | 6 | 6 | Not found (3.6); judgement |

- For that design's owner: with ten to twenty ships a convoy its rule wants four to seven escorts and its 4 caps
  them, where Hi-71 had twelve for seventeen [F] and the First Escort Fleet 45 coast defence ships by November
  1944 [Y]. A later day with a higher figure would fit the record. It is that design's number and is not changed
  here.
- One thing is asked of its escort rule: after ships of type `escort` and before destroyers, a flotilla of craft
  with depth charges lying at the source sails in company (so `:252`'s count has something to count).

- `dayOfConvoys` (`convoy.ts:213`) asks one new function, `sailingPlan`, how to split the ships it would send:
  into sailings of `shipsPerSailing`, each given its escorts by that design's rule (or, until it is built, by the
  present one: up to two ships of type `escort` lying there). The staff takes what is there and sails short of
  escorts if there are none: Japan's weakness is its nine escorts, not a rule.
- A convoy sails at its slowest ship's best speed less a knot.
- `CONVOYS_A_DAY` counts sailings; with single ships it rises to 8 a day a kind (judgement).
- Asked of the theatre-staff design: it gives a sailing its route and source and decides when to hold one (its
  3.11). This design changes nothing in routing. What it gives that design's danger sum: `sunk.agent` (4.1) for "a
  ship sunk or hit by a submarine", and the datum (4.15) as a submarine contact.

### 4.14 The conn of a submarine

Call 3's recommendation. The ship panel's "Conn" tab, in its present style (`doc/interface.md`, "Ship panel").

- "Take the conn" is offered when she is in a submarine action or holds an enemy in her own sight or hearing within
  20 miles. Taking it outside an action opens one. One ship is conned at a time, as now.
- The battle view opens on her. It shows what she has: at periscope depth or on the surface, the ships her eye or
  radar reaches, as contacts are drawn; deep, bearings by sound only (a line from her, no range). Never the convoy's
  true plot.
- Controls, each the same size whatever its state: "Course (degrees)", "Speed (knots)" (to her best for her depth),
  "Depth" (three buttons, "Surface", "Periscope", "Deep", the one in force lit, "Surface" dimmed while she is held
  down by a hunt within sight), "Target", "Torpedoes" (a number, 1 to those loaded at the end that bears, with "Bow
  6 loaded, 10 to reload" and "Stern 4 loaded, 4 to reload" beside it), "Fire torpedoes", "Release the conn".
- Readings: "Battery" (per cent and hours at this speed), "Solution" (per cent), "Range" and "Angle on the bow" as
  she judges them, "Escorts hunting" (a count she hears, not where they are).
- Commands, one a line in name order: `FireTorpedoes` gains `count?`; `SetDepth { shipId; depth }` is new; `SetHelm`,
  `SetTarget`, `TakeConn`, `ReleaseConn` as they are. `SetPatrol` gains `task?` and `to?`.
- The clock is the player's until a torpedo runs. "Ship attacked by a submarine" and "Submarine lost" keep their
  alert settings.
- The patrol panel gains "Task" ("Hunt shipping", "Hunt warships", "Scout", "Lifeguard", "Supply run") beside
  "Hunt", and "Station" lists the areas from the data. "Radius" now means what it says: the length of her line.
- Checked on the globe first, then the flat chart, zoomed in and out (`CLAUDE.md`).

### 4.15 What each side knows

- **Claims.** A boat reports what her captain believes: the hits he heard, and a torpedo that hit and failed as
  "heard to hit", as now. Whether the ship is then claimed sunk is not this design's: the theatre-staff design
  (its 3.1) and the intelligence design (its 4.5) each have a rule for claims and each asks one call of the
  submarine's attack. Which of the two stands is theirs and the coordinator's to settle. The action gives either
  what it asks when it closes: the hits heard, on the ship as the boat's contact had her. Until one is built
  nothing is claimed sunk that was not seen to sink.
- **Overdue.** A boat lost at sea stays in her side's forces list as she was last heard of ("On patrol, last report
  {day}") until her patrol's days are up and a week more, then "Submarine overdue", the present `submarineLost`
  kind. `state.overdue: { side; shipId; name; position; lastHeard; posted }[]`; `view.ts` shows it as a force with
  no orders to give.
- **The side attacked** sees tracks and hits as now, and the datum as a contact with a `by` of `attack`: something
  is there, one ship, no type.
- The enemy's patrol aircraft, his hunts and his kills are his own. A side learns of a kill only as "probable"
  unless the boat came up.

### 4.16 State and format

`TaskForce`: `approach`, `depth`; `patrol` gains `task`, `to`, `pack`, `line`; `passedBy` goes.
`ShipState`: `patrols`; `sunk.agent`. `ShipDamage`: `hitsBy`, `depthCharged`. `SimState`: `submarineActions`,
`patrolLog`, `overdue`. `STATE_FORMAT` goes up by one, once, in the first step that changes the shape (step 1).

### 4.17 The home islands' needs (only with a yes to call 1)

No new stock. Three small things in `logistics/supply.ts` and the base data.

- A base may have `home: { oilPerDay, suppliesPerDay }`: what the country behind the port uses each day, taken from
  the port's stock in `dayOfSupply` before anything else. Short of it, the port has nothing to send out and nothing
  for the ships lying there, as any empty base now.
- A base's `suppliesPerDay` may be marked `fromTheGround: true` (rice, ore, bauxite), and then goes to whoever holds
  it, as oil does now where "the oil comes out of the ground there".
- The staff's convoys are unchanged: ports that fall below half are sent what they lack from ports with more than
  four fifths, in the ships lying there. With the home ports drawing every day, that is the trade.
- The figures are data, and the bases design's to settle. What this design can source: bulk imports of 19.4 million
  tons in 1942, 16.4 in 1943 and 10 in 1944 [F] (53,000 tons a day at the start); 43 million barrels of oil in
  store at the outbreak [U], against the data's 5.1 million tons of depots, which is the same order; imports of oil
  falling from August 1943 and ended by April 1945 [U]. What Japan used a day is from memory, not opened.
- Check by arithmetic before building: 53,000 tons a day in ships of 3,000 to 7,500 tons is ten to twelve arrivals
  a day, and as many sailing empty. With military sailings that is perhaps 300 ships at sea, 100 forces in 1942 and
  30 to 40 in 1944.

**As built (23 December 2026).** The rules are in `doc/simulation/logistics.md`, "The home islands' trade"; the figures
and their sources in `doc/data/sources.md`. What differs from the above, all Claude's calls:

- **The staff's convoys are not unchanged.** They send a port what it lacks when it falls below half, from the port
  whose way is cheapest, in up to twelve ships a day: too few and too late for 73,000 tons a day. The trade is a
  pass of its own (`logistics/trade.ts`), which starts from what waits at the resource ports.
- **Only the ships left to the country carry it** (`tradeShare` in `shippingPractice/`). In December 1941 Japan's Army
  and Navy had 3.7 of its 5.4 million tons of cargo ships.
- **A ship lies in port between voyages**, 18 days for a cargo ship and 8 for a tanker. The Survey's figures give about
  1.5 tons moved a month for each gross ton in service, a loaded voyage every four weeks, most of it not at sea.
- **So the arithmetic check was wrong about the ships at sea.** The arrivals are as it says. But most of the tonnage came
  from Korea, Manchuria, north China and Hokkaido, two to five days off. It is 120 to 160 merchant ships at sea in 1942
  and not 300.
- **Hokkaido's coal is in it** (7.3 million tons in 1941), beside the 19.4 million of imports. Kyushu's 13.8 million is
  not: it went a few hours by sea.
- The marks are `home` and `suppliesFromTheGround`. What is so marked is worked only for a side with a home port on the
  chart, since ore is no use as stores to a garrison; and no garrison is sent it.
- **An oil field taken from the enemy is a year coming back to all it gave**, in a straight line, by the East Indies'
  recorded output. The design had them give all of it from the day they fell.
- **What the forces draw at a home port counts in the country's use.** Until this the home ports' war stores (26,000 tons a day, from
  memory) were made from nothing beside it.
- Of 4.12, `shipsPerSailing` is built, for the forces' convoys too, with the added days for Japan. `huntPasses` belongs to
  the hunt, which isn't built, and small craft with depth charges don't sail with convoys.

### 4.18 Shipping in the score (only with a yes to call 2)

`Standing` gains `shippingLostTons` for each side and Japan's in history at the date, from Parillo's years [A] run
together day by day within each year. With the yes: `shipsScore` gains (Japan's tons lost less history's) / 50,000
for the Allies, and the same against Japan. No figure by year was found for Allied shipping, so it is shown and not
scored.

## 7. Build steps

Steps 0 to 7, 9 (its home trade) and 10 are done. Step 8 is not: the conn, the patrol panel, overdue boats and claims (4.14, 4.15). It waits for the user's
word and a mockup. Section 8's tests are `src/sim/combat/submarine.test.ts` and `submarineWar.test.ts`.

## 9. What to measure, and what to expect

### 9.3 What to expect when it is built

Ranges, not targets: a result outside one is a finding to report, with its cause from the log, not a number to
steer to. Three seeds at least.

| | 1942 | 1943 | 1944 | 1945 | History |
| --- | --- | --- | --- | --- | --- |
| Ships sunk by Allied submarines, with call 1 | 100 to 300 | 220 to 450 | 400 to 800 | 80 to 250 | 180, 335, 603, 156 |
| The same without call 1 | a third to a half of those | | | | |
| A patrol | 0.3 to 0.8 | 0.7 to 1.3 | 0.9 to 1.5 | | 0.5, 1.0, 1.2 |
| Allied boats lost (no mines, no groundings) | 2 to 8 | 4 to 14 | 9 to 22 | 3 to 10 | 7, 15, 19, 8 with them |
| Japanese boats lost | 8 to 20 | 16 to 34 | 35 to 65 | 12 to 30 | 14, 26, 53, 25 |
| Allied merchant ships sunk by Japan's boats | 60 to 200 in the whole war, most before 1944 | | | | 184 |

- Shares to watch, from the log: American duds over hits before August 1942 against after October 1943; attacks a
  contact before and after night surface attack comes in; Japan's boats on supply runs by month; the share of
  Japan's boat losses that are held-down kills.
- In 600 days from December 1941 the Allies should lose fewer merchant ships to submarines than Japan in every seed.
- **After step 1 alone**, with nothing changed in how a boat attacks: no boat runs dry, so no tanker goes to one,
  and both sides' merchant losses fall, by up to a third on the theatre-staff design's count. Allied submarines'
  own sinkings stay as small as they are. That is the step working: the losses it removes were never the boats'
  work, and the comparison with the record that matters is the report's "sunk by submarines", from step 0, not
  the merchant total.
- The rows above are sinkings by submarines only. They do not move with what the theatre-staff design does to
  routes and escorts, except that better-escorted, better-routed Allied convoys should bring the last row down.
- Torpedoes fired for each ship sunk. From memory, not opened, history's boats fired some 14,700 for some 1,300
  ships, eleven a ship. On a steady target from a good position the model's salvo of three or four will mostly
  hit (section 8's case), so expect the game's boats to spend fewer. If they spend under half, the aim errors
  (`JUDGED`, main's, for a destroyer's director and judgement there too) are too kind to a periscope, and that is
  where to look: at the model of the aim, not at a factor on hits.
- Time: an attack is hot for the minute or three its torpedoes run. At 4,000 attacks a war that is under half a
  million hot seconds, on top of the 0.6 million a war has now (`doc/verification.md`); the sailings of 4.17 add
  forces to every pass of `detect`. Measured for interest, held to no target (`CLAUDE.md`); if `detect` grows
  slow, give it an index by latitude band, which changes no result.

## 10. What not to do

- No multiplier for a side, a year or a bench, and no scripting of what history's boats did on a day. If Japan's
  escorts kill too many boats, the things to look at are the sonar's `holds` and the passes, which are judgement, and
  the data's dates; not a factor on Japan.
- Do not move a sourced figure to fit a range: the weapons' 3, 6 and 8%, the torpedo's 11 feet and 70%, the depth
  settings, the dates.
- Do not keep the hourly dice beside the new model "for forces nobody is watching". One model.
- Do not give a boat the target's true course, speed or position while she approaches; she has her side's contact.
- Do not write a second way of giving ships places outside an engagement (4.7).
- Do not let the staff's boats do what the player's cannot, or the reverse.
- Do not make switches that move what is round them: the depth buttons and the task list are the same size in
  every state.
- Do not loosen a test. Do not touch the Field Manual's pages.

## 11. What stays unbuilt

- Mines, and loss by grounding or accident (call 4): about 14 of 52 American boats, and 9% of Japan's merchant
  tonnage.
- The depth of the water: a boat always has her test depth to go to, so the shallow seas where Perch was caught are
  as safe as the deep.
- A delay before a boat's sighting reaches her side, and radio direction-finding on boats that talk.
- Named submarine captains and their relief. Crews have experience; nobody commands.
- Kaiten, which the kamikaze design leaves to this one: by its record they sank two or three ships for eight
  submarines lost. The boats that carried them are ordinary boats here.
- Midget submarines, aircraft flown from submarines, boats shelling the shore, landing parties and agents.
- The U-boats that worked only off South Africa (`doc/build-order.md`).
- The South-West Pacific command's later date for the magnetic exploder and its dislike of packs: practice and
  faults are a navy's, not a command's.
- Smoke on the horizon, thermal layers, and sound conditions by sea and season.
- Allied merchant sailings by their own record (4.12 leaves them as built).
- Submarine tankers and boats fuelling at forward anchorages (Midway as a stop on the way out).

## 12. Other calls made, which the user may overrule

- Attacks are fought with real torpedoes by the second, for every boat, not only one the player conns. It follows
  the rule of modelling before speed and costs minutes a headless war.
- A lost boat is posted overdue weeks later, not announced when she sinks.
- Whether a ship is claimed sunk on a boat's report is left to the theatre-staff and intelligence designs (4.15).
- Tenders move forward by a rule; history's submarine bases are not scripted.
- Japan's doctrine is its practice file. An AI Japan never turns to a war on commerce; a player can.
- Refits of 18, 21 and 25 days and patrols of 60 are judgement, the sources opened giving none.
- Convoys are the staff's from the first day for the Allies; Japan's ships sail singly until July 1943.
- The date Japan's deeper charges are general, 1 September 1943.
- The hunting groups' rule and the harbours' defence (4.9), which the theatre-staff design left to this one.
- When a boat turns for home: a quarter over what the way home by sea takes, and a day in hand (4.2).
- The theatre-staff design's most escorts for a Japanese convoy, 4 from November 1943, is left as it is, though the
  record has convoys of 1944 with twelve (4.12).
- Main's model of the Mark 14 is used as it stands. In it a torpedo that runs deep passes under and is lost, though
  the magnetic exploder was made to fire there (from memory, not opened), and the three faults multiply: one
  square hit in six explodes in early 1942. If 1942's sinkings come out low, look there first. Changing it is a
  change to the torpedo model (`doc/simulation/torpedoes.md`), not to the boats.
- Every constant marked judgement in section 4: the 8 miles a surfaced boat is seen at, 6 miles by hydrophone, the
  firing ranges, the 15 minutes to a solution, the 0.03 a minute for an escort to find her, one escort in three to the
  datum, the two stand-in sonar sets and which navy carries which, the damage rule, the aircraft's one in 12, the
  lifeguard's one in four, the allotment's weights.

## 13. Sources

All opened on 22 December 2026.

- [A] Wikipedia, "Allied submarines in the Pacific War": the order of 7 December 1941, the Asiatic boats and
  Fremantle, the maru code, rescues, British and Dutch boats, the two tables by year (Parillo; JANAC).
- [C] combinedfleet.com, "Submarines of the Imperial Japanese Navy" (ss.htm): numbers, doctrine, Bagnasco's counts.
- [D] NavWeaps, "Japanese ASW weapons" (WAMJAP_ASW.php): depth charges, settings, load-outs, tactics.
- [E] Wikipedia, "USS England": six boats in twelve days.
- [F] Richard B. Frank, "American Subs Were a Far More Lethal Force in the Pacific War Than Previously Known"
  (historynet.com): patrols, ships and boats lost by year, imports, the convoys Hi-71 and Hi-81.
- [G] Wikipedia, "Battle of Tassafaronga": the submarine supply runs of November 1942.
- [H] Wikipedia, "Hi convoys".
- [I] Wikipedia, "Imperial Japanese Navy submarines": doctrine, Wenneker's proposal, boats' fates.
- [J] JANAC, "Japanese Naval and Merchant Shipping Losses During World War II by All Causes" (ibiblio.org/hyperwar),
  tables I to V.
- [K] Wikipedia, "Take Ichi convoy".
- [L] Wikipedia, "List of lost United States submarines".
- [M] Wikipedia, "Mark 14 torpedo".
- [N] NavWeaps, "United States ASW weapons" (WAMUS_ASW.php).
- [O] USSBS Interrogation Nav No. 11, Captain Oi Atsushi, 18 October 1945 (ibiblio.org/hyperwar).
- [P] Wikipedia, "Wolfpack (naval tactic)".
- [Q] Wikipedia, "Andrew J. May".
- [R] Wikipedia, "SJ radar".
- [S] Wikipedia, "6th Fleet (Imperial Japanese Navy)".
- [T] Wikipedia, "Torpedo Data Computer".
- [U] United States Strategic Bombing Survey, Summary Report (Pacific War) (anesi.com/ussbs01.htm).
- [W] warhistory.org, "USN, Submarine Campaign against Japanese Shipping (1941-1945)": a secondary piece citing
  Blair, Parillo and Lockwood; used for doctrine by date and the share of tonnage on trade, and marked where used.
- [Y] USSBS Interrogation Nav No. 47, Rear Admiral Horiuchi (ibiblio.org/hyperwar).

Not opened, though they would settle section 3.6: Blair, "Silent Victory"; Roscoe, "United States Submarine
Operations in World War II"; Parillo, "The Japanese Merchant Marine in World War II"; the USSBS's "The War Against
Japanese Transportation" (a scan at ibiblio.org); Alden and McDonald. A page of usni.org and one of
history.navy.mil refused to open.
