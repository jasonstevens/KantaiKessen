# The submarine war: design and build brief

22 December 2026. A design, not a build: the branch that carries this file changes nothing in `src/`. It is written for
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
patrol panel), which waits for the user's word and a mockup; no mines; and the score stays a tool of the scripts.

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

## 2. Causes found

Read from the code; none confirmed by a run.

### 2.1 Why Allied boats sink little

1. **One look, from far off, and then never again** (`src/sim/combat/submarine.ts:199-203`). A boat's chance to get in
   is `min(1, 10 / miles)` times a speed factor, rolled the first hour a force is inside 40 miles. A convoy at 10
   knots is first seen at 30 to 40 miles, so the range factor is about 0.29. A failed roll on a force making 10 knots
   or more marks it `passedBy` for six hours (`:202`, `PASSES_ABOVE_KNOTS` at `:39`), and a convoy is through the
   circle in eight. In effect one roll at the worst range.
   - By day against a 10-knot convoy with two escorts: 0.29 x (1 - 10/24) / 1.4 = 0.12. By night 0.15.
2. **One ship, three torpedoes, a quarter of them hitting** (`:215-218`). A merchant ship gets three torpedoes
   (`WARSHIP_VALUE` under 2), each hitting at 0.32 x (1 - 10/50) = 0.26, at one ship only. Then the boat is held down
   for six hours (`:30`, `:242`) and the convoy is gone.
3. **The American torpedo fails at a flat rate** (`:217`, `reliability` at `src/sim/combat/torpedo.ts:175`). The Mark
   14's three faults have no `effect` in `src/data/torpedoes/usn-21in-mark-14.json`, so each standing fault takes 30%
   of hits: 0.33 of hits work to 1 August 1942, 0.47 to 24 June 1943, 0.67 to 30 September 1943, 0.95 after. The
   surface ships' Mark 15 has the worked-out faults (`goesOff`, `torpedo.ts:185`); the submarines' torpedo does not
   use them, and no submarine torpedo is ever an object in the water.
4. **Together:** hits an attack are 0.25 in early 1942 and 0.73 from October 1943. One hit sinks a small freighter
   three times in four, a 6,000-ton freighter under half the time and a transport one time in eight; two sink nearly
   anything (measured, section 9.1). So an attack sinks about 0.13 of a ship in 1942 and 0.36 in 1944, and a convoy
   passing a boat loses 0.02 to 0.05 of a ship. History's boats sank 0.5 of a ship a patrol in 1942 and 1.2 in 1944
   [F]; a boat here would need 25 to 30 convoys past her in a patrol to match either.
5. **She stops at the rim of her area and sits there** (`:335-341`). A boat is "on station" the first hour she is
   within the area's 60 miles of its centre, and her route is cleared: she lies stopped on the near edge, 60 miles
   from the point chosen, hunting 40 miles round herself (`STATION_REACH_NMI`, `:23`). A boat from Pearl Harbor sent
   to "Bungo Strait" stops 60 miles east of a point that is itself in open water: the lane is out of her reach. The
   radius a player gives a patrol changes nothing but where she stops.
6. **Nothing is searched for.** The hunt is a circle round a boat lying still (`:275`). Radar, hydrophones, the
   lookout's horizon and the light play no part in whether she attacks; her contacts (`detect/contacts.ts:124`,
   where she is an observer like any force, submerged or not) are not used by her. No American boat has a radar in
   the data.
7. **Boats with no patrol lie at sea for good.**
   - A boat whose home port has fallen has her patrol deleted (`:316`, `:329`), and the staff's rule that brings idle
     forces into port skips submarine forces (`src/sim/ai/theatre.ts:624`). The 19 boats at Manila and the 11 Dutch
     boats at Surabaya and Singapore lose their homes when those ports fall.
   - Boats in a port that falls leave as "Ships from ..." (`src/sim/land/invasion.ts:75`); if only boats got away
     the force is a submarine force and nobody brings it in.
   - Boats the scenario opens at sea have no patrol (the coordinator's finding; the ship-data job is giving them one
     where they lie, section 4.2).
8. **Thirteen fixed points, watched evenly** (`:83`, `:379-383`). The staff sends each boat to the point with fewest
   boats, then the nearest, within 35% of her endurance (`:48`). Where the enemy's ships have been found plays no
   part. From Pearl Harbor only five of the thirteen are in reach.
9. **Little sails where the boats are sent.** Japan's ships sail only as the staff's convoys: at most two oil and two
   supply convoys a day, of up to six ships, to bases below half their stocks (`src/sim/logistics/convoy.ts:183-184`,
   `:225`). The home ports' depots hold 5.1 million tons of oil and ask for a tanker only below 30% (a port wants
   six tenths of its depot, `:201`, and asks below half of that, `ASK_BELOW` at `:180`), and the home islands use
   none but what ships take. Call 1.

### 2.2 Why the Allies lose more merchant ships than they should

The first two were measured, by the theatre-staff design, in a war it watched on main: 150 days from 8 June 1942,
one seed (its 1.2 and 1.5). In it 195 ships were sunk, 126 Allied and 69 Japanese; less the warships, 112 Allied
merchant ships and auxiliaries and 52 Japanese. 90 of the 126 went to torpedoes alone. The rest below is read from
the code.

1. **Boats run dry on their stations, and tankers are sent to them alone.** A boat is sent up to 35% of her
   endurance away by the straight line (`:48`, `:381`), goes out two knots above her economical speed (`:391`), and
   is brought home only below 40% of her fuel (`:44`, `:349`); the way by sea is longer than the line, and she runs
   dry. The staff's `rescue()` then sends a tanker to her, alone: to the Luzon Strait, or to San Francisco.
   - In that war 175 such errands were sent, 123 Allied and 52 Japanese, and 59 of the tankers were sunk: 40 Allied
     and 19 Japanese. That is 36% of the Allies' merchant and auxiliary losses and 37% of Japan's.
   - The Allies send more than twice as many because their boats' stations are further from their bases: Bungo
     Strait is 3,723 miles from Pearl Harbor in a straight line and the limit for a fleet boat is 3,850.
   - Stopping the tanker is that design's (its R4). The boats' fuel is this one's (4.2).
2. **A convoy takes the shortest way from the nearest port with stock to spare**, whatever lies between, with two
   escorts or none: an Allied ship bound for Chittagong was sunk 30 miles off Yokosuka. Routes and escorts are that
   design's (its 3.11).
3. **Japan's boats attack convoys exactly as the Allies' do.** `patrol.targets` only chooses the ship within the force
   (`:205-213`); every force in reach is attacked. A boat "after warships" fires three torpedoes at a transport.
4. **Their torpedoes always work** (the Type 95 has no faults), so in 1942 a Japanese attack makes three times the
   hits of an American one.
5. **Their stations are the Allies' trunk routes, all war** (`:99-113`): San Francisco, Los Angeles, Oahu, "Hawaii to
   the west coast", Sydney, Fiji, Samoa, New Caledonia. Most Allied convoys begin at one of a few ports, each
   with a boat off it. In history most of the boats worked for the fleet [C][S]; that those off the west coast
   left in January 1942 is from memory, not opened.
6. **Allied convoys are never flown over.** No aircraft patrols against submarines (`doc/simulation/air.md`, "Not
   built"), and the air staff flies nothing at a submarine contact (`src/sim/air/staff.ts:271`). A convoy's escort
   is up to two ships of type `escort` lying at its port (`convoy.ts:255-260`); the Allies have 16 in December 1941.
7. **The count itself is lopsided.** The headless report prints Japan's standing, in which Allied merchant losses are
   only those Japan saw (`src/sim/war/score.ts:117`, `scripts/headless.ts:96`) and Japan's are all of them; and Japan's
   include every transport sunk in a landing or scuttled with a port. Nothing records what sank a ship. The table of 5
   December 2026 (`doc/verification.md`) has 31 to 60 Allied and 58 to 162 Japanese in 600 days: it cannot say how many
   of either fell to submarines.

So much of what the wars count as merchant losses is not shipping found and sunk by a submarine's skill. A third
and more, on each side, is tankers thrown away on errands to boats; more is convoys sent past the enemy's ports and
transports lost at landings. Take those away and the Allied boats' own work is smaller than the counts suggest,
which is what 2.1's arithmetic says it should be: a few hundredths of a ship for each convoy that passes a boat.

### 2.3 Why Allied boats are lost too seldom

1. **Only an escort of a force just attacked can kill a boat** (`:246-255`), and attacks are few (2.1).
2. **Japan's convoys have at most two escorts, often none.** Japan has nine ships of type `escort` at the start and 15
   more by the end of 1943; destroyers are not taken; a flotilla of submarine chasers counts only if it is in company
   (`:252`), and the staff puts none in company.
3. **The rate is small and has nothing to do with the boat or the weapon** (`huntKills`, `:144-146`): 1.5% an escort
   to June 1943, 2.5% to June 1944, 4% after, whatever her depth and whatever the escort carries.
4. **Nothing else can sink her.** Aircraft: a raid catches a boat one time in ten (`src/sim/air/attack.ts:362`) and
   none is flown. No patrol finds her on the surface, no escort finds her before she fires, no boat attacks a boat
   (`:275` leaves submarine forces out), no torpedo circles, no mine, no rock.
5. **She is at sea nearly all the time, which hides it a little.** A boat rearms in an hour (`supply.ts:305`) and is
   sailed again the next day (`:371-374`): no refit, no rest.

### 2.4 Other things wrong or missing

- A submerged boat sees as if she were on the surface (`contacts.ts:114-125` takes no account of `submerged`).
- `patrol.home` is unset on a patrol ordered by the player, and `hourOfPatrols` (`:345`) then never brings her home.
- A lost boat leaves her side's forces list at once, so "overdue" (`:257-260`) tells the player nothing new.
- A boat fires at any range inside 15 or 40 miles; there is no firing position, so nothing for a conn to do.
- Tubes "fire on the beam" (`torpedo.ts:112-114`): right for a destroyer's mounts, wrong for a boat's bow and stern.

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

### 3.7 The game as it stands, against the record

The headless wars of 5 December 2026 (`doc/verification.md`), each 600 days: to 31 July 1943 from the 1941 start,
to 29 January 1944 from the 1942 one. No war has been run to 1945, so there is nothing by year to set beside 3.1;
step 0 gives the report that will.

| | 1941 start, seeds 1, 2, 3 | 1942 start, seed 1 | The record over the same days |
| --- | --- | --- | --- |
| Allied submarines lost | 5, 6, 3 | 2 | 15; 16 (the report's count, from the ships' fates) |
| Japanese submarines lost | 25, 17, 10 | 17 | 29; 36 (the same) |
| Japanese merchant ships lost, all causes | 162, 117, 143 | 58 | To American submarines alone about 375; about 490 |
| Allied merchant ships lost, those Japan saw | 31, 49, 46 | 60 | 184 to submarines in the whole war [C] |

- The 375 and 490 are arithmetic on Frank's yearly counts [F], each year spread evenly over its months: rough.
- The last row is the report's line as printed, which leaves out Allied ships Japan did not see sink (2.2, cause
  7). The sentence under that table says the Allies lose more merchant ships than Japan; the row says fewer, in
  three wars of four. The row cannot settle it. The theatre-staff design's war of 150 days from June 1942 had 126
  Allied ships of every kind sunk to Japan's 69.
- In that war 40 of the Allies' 112 merchant ships and auxiliaries lost, and 19 of Japan's 52, were tankers sent
  alone to boats out of fuel (2.2, cause 1). If the wars of the table are like it, a third of each row above is
  errands, and Japan's losses to submarines that found and sank a ship are well under the 58 to 162 shown.
- Read with that care: Japan loses under half the merchant ships it should, to every cause together, and a good
  part of those not to submarines at all; Allied boats are lost at a fifth to two fifths of history's rate;
  Japan's boats at a third to nine tenths of it.

## 4. The mechanisms

One principle: a boat finds, closes, fires and is hunted in the same world and by the same models as every other
ship. The hourly dice in `submarine.ts` (`approach`, `chance`, `huntKills`) go. Nothing below has a multiplier for a
side or a year: what differs by navy and date is data (a set fitted, a weapon in service, a practice recorded).

New files: `src/sim/combat/submarineAi.ts` (the boat's own decisions), `submarineAction.ts` (the attack and the hunt),
`src/sim/logistics/patrols.ts` (the staff's patrols, moved out of `submarine.ts`), `src/sim/air/antiSubmarine.ts`.
`submarine.ts` keeps diving, the battery and the marks of a submarine force.

### 4.1 Instruments first (no rule of the model changes)

- **Who sank her.** `TorpedoHit`, `ShellHit`, `BombHit` and the near miss gain `by?: Agent`; `ShipDamage.hitsBy:
  Partial<Record<Agent, number>>` counts them; `sinkShip` gains an optional `agent` and otherwise takes the agent with
  most weight (a torpedo 10, a bomb 4, a shell 1, as `scripts/headless.ts` does now) into `sunk.agent`. `Agent`, one a
  line in name order: `accident`, `aircraft`, `depthCharge`, `gunfire`, `mine`, `scuttled`, `shipTorpedo`, `storm`,
  `submarine`. The damage design owns `combat/damage.ts`: it is asked for this one field and door.
- **Gross tons.** `grossTons` on every class of type `cargoShip`, `oiler` or `transport`, from the file's own cited
  source (several quote it already: type 1A 6,400, 1B 4,500, 1D 1,900, 1TM 5,200, 2A 6,600). The data check requires
  it for those types. Tonnage sunk is the sum of it.
- **A log of the submarine war.** `submarineLog.on?: (event) => void` in `submarine.ts`, called at each of: patrol
  sailed, on station, contact made, approach begun, approach given up (and why), action opened, torpedo fired, hit,
  dud (and which fault), pass made, boat damaged, boat lost (and to what), boat home. It reads nothing back, so the
  war is the same with it on or off.
- **The report.** `node scripts/headless.ts ... --submarines` prints, by side and year: patrols, boat-days on
  station, contacts, approaches, attacks, torpedoes fired, hits, duds by fault, ships and gross tons sunk by
  submarines, boats lost by agent; and merchant ships lost by agent. The monthly line counts both sides' merchant
  losses in full (`ledgersNow` with no `knownTo`).

### 4.2 Bases, boats without a patrol, refits and time on station

- **A submarine base** is a base of the side, not under attack from troops ashore, that is a `fleetBase` or has a
  submarine tender lying in port (`tends: 'submarines'` on the tender's class; data). `submarineBases(state, world,
  side)` in `patrols.ts`.
  - Of the ports the scenarios open boats in, Kwajalein is an anchorage and Fremantle a harbour: each is a
    submarine base only with its tender there. The data has six classes of tender that may be submarine tenders
    (Canopus, Fulton, Griffin, Holland, Jingei, Taigei); where each lay on the opening days is the ship-data job's.
  - So that a gap in that data never strands a boat: she sails on patrol from wherever she lies; and with no
    submarine base in reach she comes home to the nearest harbour or fleet base, where her refit takes half as
    long again (judgement).
- **Every staff patrol has a home**: the nearest submarine base she has the fuel for. `comeHome` picks it afresh, so
  a boat whose port has fallen goes to the next. A patrol from the player with no `home` gets one when the staff is
  told to bring her in ("End patrol" then offers "and return to {base}").
- **No orphans.** Once a day a submarine force of a side whose staff runs patrols, with no patrol, no route and no
  mission, is given `patrol.back` to the nearest submarine base. (The player's own, not handed to the staff, are
  left alone.)
- **Boats the scenario opens at sea** (the ship-data job's `patrolFrom`: a staff patrol centred where she lies). It
  does not matter to this design, for two reasons, and one thing is asked of that job.
  - Boats are counted as watching an area by where their patrol's centre lies, not by matching an area's own centre
    (`:363` goes), so an opening boat inside an area counts and one outside counts for none.
  - Her patrol runs out like any other (below) and she comes home.
  - Asked: that the opening patrol carries `home` (her squadron's base) and `task` where history gives it (that
    Japan's boats round Oahu on 8 December 1941 were there for the fleet is from memory, not opened). Without
    `home` she gets the nearest base.
- **Tenders go forward.** The staff moves one submarine tender to a base its side has held for 30 days, of any
  kind of port, with 20,000 tons of oil or more, when that base is 800 miles or more nearer the areas its boats
  are working than their present base and 800 miles clear of any enemy airfield (the figure the carriers' forward
  ports use, `doc/ai.md`). Judgement. This is how Midway, Fremantle, Brisbane, Majuro and Guam come about, or do
  not.
- **Refit.** A boat that enters port from a patrol is laid up (`laidUp`, "Refit after patrol") for
  `practice.refitDays`. Judgement: 18 days American, 21 British and Dutch, 25 Japanese (not found in a source,
  section 3.6).
- **Time on station** is what her fuel allows, by the way she really sails. `ON_STATION_SECONDS`,
  `HOME_BELOW_FUEL` and `STATION_WITHIN` go. Each hour, for a boat on a staff patrol and not yet bound home:

  ```
  homeNmi = routeLengthNmi of the way by sea (findRoute) from where she is to her home
  left    = rangeNmi(her class, her fuel now, fuel.atKnots)        // logistics/fuel.ts
  she turns for home when  left < homeNmi x 1.25 + 150
  ```

  - 1.25 is the quarter over; 150 miles is a day on her line, so the hourly check cannot overshoot. Both are
    judgement.
  - She goes out and home at her economical speed (`fuel.atKnots`), not two knots above it, and a boat bound home
    slows to the best speed she can make it at (`fastestToMake`) if she is short.
  - She also turns for home when her torpedoes are gone, when she is damaged, or `practice.patrolDays` after
    sailing (judgement: 60).
  - **Before she sails** the same sum says whether an area is hers to take: `days(A)` in 4.3 is `(range on full
    tanks - the way out by sea - 1.25 x the way home by sea) / the miles a day she steams on her line` (4.4: about
    150 off an enemy coast, 240 in open water). Under five days, the area is out of reach. A fleet boat from Pearl
    Harbor has some 3,900 miles of sea to Bungo Strait (3,723 by the straight line): 11,000 - 3,900 - 4,875 leaves
    2,225 miles, two weeks on her line. From Midway, or from Fremantle to the South China Sea, she has about four.
  - So no boat on a staff patrol runs dry (2.2, cause 1), and `rescue()` has none to send a tanker to. A boat that
    is dry all the same (the player's, or one damaged) is the theatre staff's stranded force like any other, and by
    its R4 no tanker is sent to her alone.
- **Crews.** `ShipState.patrols?: number`, the patrols she has finished. Green before her second, veteran from her
  sixth (judgement), in the `Experience` words the air squadrons use. It enters in three places only, each named
  where it is used: how fast her solution grows (4.7), how fast she dives (4.9) and how well she slips a hunt (4.8).

### 4.3 Practice, patrol areas, and how boats are allotted

**Practice** is a new kind of data, `src/data/submarinePractice/`: one file for each navy and the day a practice
began (`unitedStates-1943-10-01.json`), as the carrier design's `airPractice` and the theatre-staff design's
`shippingPractice` are laid out. `submarinePracticeFor(world, navy, time)` gives the latest on or before the day;
the data check wants one for every navy with submarines on or before the first scenario's day. Each file is whole:

```
{ "from": "1943-10-01",
  "tasks": { "commerce": 0.85, "fleet": 0.15 },   // the share of boats the staff gives each task
  "salvo": { "merchant": 3, "escort": 2, "cruiser": 4, "capital": 6 },
  "merchantsWhenAfterWarships": "unescorted",     // "never" | "unescorted" | "always"
  "nightSurface": true,    // attacks on the surface at night
  "endAround": true,       // runs round a target on the surface to get ahead of it
  "daySubmergedWithinNmi": 150,                   // of an enemy airfield
  "packSize": 3, "lifeguard": false,
  "patrolDays": 60, "refitDays": 18,
  "plot": true }           // a tracking fire-control computer
```

| Navy | From | What changes | Standing |
| --- | --- | --- | --- |
| United States | 1941-12-08 | tasks 0.5 commerce, 0.5 fleet; salvo 3, 2, 4, 6; no night surface attack, no end-around; submerged by day within 500 miles; single boats; plot | The split is judgement on [F][W]. Salvoes are judgement, here and below (the present rule's 3 and 6, `:215`). 500 miles is from memory, not opened. Plot [T]. |
| | 1943-01-01 | tasks 0.7 and 0.3; night surface attack and end-around; submerged by day within 150 miles | The radar's date [R]; the rest judgement on [W]. |
| | 1943-10-01 | tasks 0.85 and 0.15; packs of three | [P] |
| | 1944-01-01 | lifeguard; salvo at a merchant ship 4 | [A]; the salvo is judgement. |
| Japan | 1941-12-08 | tasks 0.8 fleet, 0.2 commerce; salvo 1, 1, 3, 6; merchant ships attacked only unescorted; night surface attack; no end-around; 300 miles; single boats; no plot | Doctrine [C][S][I]. The salvo of one is from memory, not opened. |
| Britain, Netherlands | 1941-12-08 | commerce; salvo 4, 2, 4, 6; no plot | Judgement. |
| Germany | 1943-01-01 | commerce; night surface attack; no plot | Judgement. |

**Patrol areas** become data, `src/data/patrolAreas/<id>.json`: `{ name, side, task: "commerce" | "fleet", centre,
radiusNmi, lane?, sources, notes }`. `lane` is the bearing ships mostly steer through it. The 26 points of
`PATROL_AREAS` move there as they are, their notes saying they are Claude's points, and `PATROL_AREAS` goes; the
panel's list reads the data. To add, each from a source the data job opens: Luzon Strait and the East China Sea as
the record names them, the approaches to Truk, Palau, Rabaul and Singapore as fleet areas for the Allies; for Japan
the Indian Ocean lanes off Ceylon and Madagascar (commerce), and fleet areas off Pearl Harbor, Midway, Espiritu
Santo, Noumea, Guadalcanal, the Gilberts and the Marshalls. An area has no dates: the staff's choice below decides
when it is used.

**Allotment** (replaces `:379-383`). For a boat lying ready at base H:

```
task       = the task of practice.tasks that is furthest below its share of the side's boats now out
             on commerce and fleet patrols (supply runs, scouts and lifeguards are not counted)
then, for each area A of her side with that task:
found(A)   = 1 + 0.5 x min(8, seen(A)) + 2 x min(4, sunk(A))
days(A)    = days on station her fuel gives from H, by 4.2; under 5, A is out of reach
watching(A)= boats with a patrol whose centre lies in A, on passage or there
score      = found(A) x days(A) / (1 + watching(A))
```

The area with the highest score is hers. If no area of that task is in reach she takes the other task.

- `seen(A)` and `sunk(A)` are two numbers an area kept in the state (`state.patrolLog[side][areaId]`): each enemy
  force of the area's kind (merchant ships for commerce, a cruiser or bigger for fleet) first reported inside A adds
  one to `seen`, each ship a boat of the side sinks there adds one to `sunk`, and each loses half its value in 30
  days. So boats go where ships have been found, and a navy whose practice sends half its boats to watch bases gets
  half the hunting: the dispersion of 1942 without a rule about 1942.
- The 0.5, 2, the caps and the 30 days are judgement.
- The player's patrols are his own: any centre, radius, task and targets.

### 4.4 On station

- **She goes to her line and works it.** A patrol's line is the diameter of its area across `lane`; with no `lane`,
  across the bearing from the nearest enemy harbour or fleet base. She is on station within 5 miles of its nearer
  end, then steams end to end: on the surface at the lesser of 10 knots and her cruising speed, submerged at her
  battery's `atKnots`. `:335-341` goes.
- **When she is down** (replaces `:293`): held down by a hunt; by day within `practice.daySubmergedWithinNmi` of an
  enemy airfield; within sight of an enemy force (4.5); for 30 minutes after she sights an aircraft. A flat battery
  brings her up as now.
- **Three depths.** `TaskForce.depth?: 'deep' | 'periscope'` while `submerged`. At periscope depth she sees and
  fires and can be seen; deep she does neither and is harder to hit (4.8).
- **Her battery by speed.** An hour at `v` knots drains `(v / atKnots)^2.5 x atKnots / enduranceNmi`. The power is
  judgement, chosen so a fleet boat's battery gives about an hour at her top submerged speed (from memory, not
  opened); at `atKnots` it is the present rate.

### 4.5 Finding

A boat attacks only a force her side holds a contact on. Finding is `detect` (`detect/contacts.ts`), with four
changes.

- **A submerged boat sees less.** An observer that is a submerged force at periscope depth has a lookout of 1.5
  metres and sees nothing beyond 8 miles; deep, nothing by eye. Judgement.
- **Hydrophones.** A submerged boat hears a force within 6 miles, 8 if it has four ships or more, as `detected`, by a
  new `by`: `sound`. Judgement (no range found).
- **A surfaced boat is a small thing.** Ships' lookouts sight her by day no further than 8 miles (now 14 from a
  merchant ship's bridge, by the masthead rule). Judgement. Aircraft keep their own rule.
- **Radar.** As for any ship, from her dated `sensors`. The sets are data to add (section 5).
- **What she goes after.** Each hour a boat on patrol with no approach in hand takes the best contact of her side
  that is held or under two hours old, of a kind her task and practice allow, within 40 miles of her; or within 150
  miles where the contact came from another boat of her pack. Best is worth over
  hours to reach it.
- **Convoys read from the merchant code** are the intelligence design's (its 4.3, E): a `convoy` item in its
  ledger, with the ports a convoy sails between, the day it sailed, its ships and its speed. Rates and dates are
  that design's. It leaves to this one what the staff's boats do with an item, in `patrols.ts`, once a day:
  - The convoy's track is the route that design shows for it, and where it should be now follows from the day it
    sailed and its speed.
  - The boat on a commerce patrol, with no approach in hand, that can soonest reach a point on the track ahead of
    the convoy, and within two days, is sent there: a line 20 miles long across the track, kept until six hours
    after the convoy should have passed. Then she goes back to her area. A pack goes together.
  - One boat or pack to a convoy, and no boat is taken off her patrol twice in three days (judgement).
  - She still has to find it: the item puts her on the track, and her eyes, radar and hydrophones do the rest.
  - With no item (before the code is read, or that design not built) nothing changes: the submarine war runs on
    its own eyes and radar.
- A boat's own sighting is the side's at once, as every sighting is now. A delay until she can transmit is the seam
  the carrier design names in `detect`; not built here.

### 4.6 The approach

`TaskForce.approach?: { contactId: number; began: SimTime; phase: 'ahead' | 'closing' | 'shadowing'; attacks: number }`,
steered each theatre tick by `steerApproach` in `submarineAi.ts`, from the contact as her side holds it (never the
target's true track). `passedBy` goes. `attackedAt` stays as the time she last fired, because the intelligence
design's direction finding reads it (a boat that has attacked transmits), but it holds nothing down.

1. **Her speed.** On the surface, her best less a knot, if it is night or she is beyond the range at which the
   target's lookouts and radar would find her (4.5), she has seen no aircraft for 30 minutes, and by day her
   practice has `endAround`. Otherwise submerged: her top submerged speed while her battery is above half, her
   `atKnots` below.
2. **Closing.** If `leadCourse` (`torpedo.ts:68`) gives a course that meets the target at that speed within six
   hours, she steers it.
3. **Getting ahead.** If not, and she may run on the surface, she steers to a point on the target's track 12 miles
   ahead of where it will be when she gets there, keeping outside the range she would be seen at, then dives on the
   track (by day) and closes as it comes to her. This is the end-around: a 20-knot boat against a 9-knot convoy
   gains 11 miles an hour.
4. **Shadowing.** If neither, and night comes within six hours, she keeps station outside sighting range and tries
   again at dusk. Otherwise she gives it up, takes no other approach at that force for six hours, and goes back to
   her line.
5. **A contact lost for two hours** ends the approach.
6. **Within three miles** of the force, with the contact classified, the submarine action opens (4.7).

Nothing is rolled. What the old factors stood for comes out of the motion: a fast force cannot be caught submerged,
a slow one can; night and a surface speed of 20 knots make the difference they made.

### 4.7 The attack: a submarine action

`state.submarineActions: { id: number; boatsId: number; targetId: number; opened: SimTime; lastSeen: SimTime }[]`.

- **Places.** While one is open the target force's ships have places and motion of their own, as in a gun action,
  and so has the boat: `enterBattle` and `leaveBattle` (`combat/engagement.ts:132`, `:153`) are exported and used,
  and `updateEngagements` does not take such a force out of battle. This is the same door the carrier design opens
  for a force under air attack (its section 3.7, A1, being built now). Whichever lands second uses what the first
  made; the builder of this must not write a second mechanism.
- **Pace.** The action is stepped with the theatre (60 seconds) until a torpedo is in the water; then the war is
  hot, as it already is whenever a torpedo runs (`engagement.ts:173`), and steps by the second until the last has
  run out. No guns: a boat in an action is in no engagement.
- **The boat's part** (`actionStep` in `submarineAi.ts`, unless the player has her conn):
  - She picks the ship worth most to what she hunts (the rule of `:205-213`, kept).
  - She works to a firing position: 1,500 yards off the target's track by day at periscope depth, 2,000 by night on
    the surface where her practice has `nightSurface`, forward of its beam. Judgement; the record has shots from 875
    to 4,000 yards [M].
  - Her solution grows from 0 to 1 over 15 minutes of holding the target, 10 for a veteran crew and 20 for a green
    one (judgement), and falls by half when the target turns more than 20 degrees. It is kept where a ship's is
    (`ship.battle.solution`), which is what the launch reads.
  - She fires at the first of: she is within 300 yards of her firing position with a solution of 0.6 or more; or
    the range has stopped closing, is under 4,000 yards and inside her torpedo's reach, and the solution is 0.3 or
    more (a snap shot, with its wider errors). Otherwise she does not fire, and follows as 4.6 has it. So many
    shots are long and from abaft the beam, as they were; the 4,000 is judgement.
  - How many: `practice.salvo` for the kind of ship, no more than are loaded at the end that bears.
  - Then she goes deep and turns away at her `atKnots`.
- **Firing** is a new `launchSpread` in `torpedo.ts` for tubes with `placing: 'submerged'`: the first group is the
  bow's, a second the stern's (as the classes are entered). An end bears when the target is within 60 degrees of it
  with `plot`, 20 without [T, in kind; the angles are judgement]. The torpedoes are the same objects as a
  destroyer's (`state.torpedoes`), aimed by `leadCourse` at the target as judged: the errors of `JUDGED`
  (`torpedo.ts:45`), halved with `plot` as they are with a radar plot now, and scaled by the solution as a snap shot
  is. The fan covers 1.2 times the target's length at the range fired (judgement; `FAN_DEGREES`, the fixed
  fan of a destroyer's salvo, is for a line of ships).
- **Hits and duds** are `stepTorpedoes` and `goesOff`, unchanged, once the Mark 14's three faults carry the `effect`
  the Mark 15's do (section 5). A torpedo set to strike half-way up a 7.6-metre draught and running 3.35 metres
  deep, give or take, passes under a loaded freighter one time in three and under a small one seven in ten; the
  contact pistol then fails on 35 to 70% of those that strike. That is main's model of the faults, now used.
  - Together, before August 1942, about one square hit in six on a freighter explodes, against one in three by
    the flat rule the boats use now. So this step makes the boats of 1942 worse at the moment of the hit. Report
    what it does; do not soften it. Section 12 has the one doubt about that model.
- **Circular runs.** A fault with `effect: 'circular'` and no end on the Mark 14 and Mark 18. One torpedo in 600
  circles (24 reported cases [M] over some 14,700 fired, the second figure from memory, not opened); one that
  circles sinks the boat that fired it one time in eight (three boats in 24 cases [L][M]).
- **The target's part.** Ships comb sighted tracks as they do now. A force that has been fired on is alert for six
  hours (`submarineAlert`, kept): it zigzags, which costs it a tenth of its speed made good and halves the growth of
  a boat's solution. Warships zigzag always when out of action in waters where their side has lost a ship to a
  submarine in 30 days. Judgement.
- **Again.** Tubes reload one torpedo each ten minutes at each end while she is not being hunted (judgement; a
  rule of the boats' own, since `reloadTubes` fills every tube at once after 20 minutes, and the present attack
  reloads on the instant, `:158-160`). When
  she has torpedoes loaded, is not held down and still has the contact, she begins another approach on the same
  force. A boat that can end-around at night attacks a convoy two or three times; one that cannot, once.
- **It closes** when the boat is eight miles from the force, sunk, or has had no contact for two hours;
  `leaveBattle` puts both back on their routes.
- **A boat on the surface is a target too.** `:275` no longer leaves submarine forces out: a boat may approach a
  surfaced boat she has a contact on, as I-176 did Corvina and Batfish three boats in four days [I][L].

### 4.8 Escorts: finding her, and the hunt

Per pass, from sonar, weapon and crew, as `doc/simulation/submarines.md` planned.

- **Gear is data.** A class gains `asw?: { sonar?: id; depthCharges: number; throwers: number; ahead?: id }`; sonar
  sets are `sensors` of a new kind `sonar` with `rangeYards`, `maxKnots` (the speed above which it hears nothing
  [K]) and `holds` (the chance a pass is made with contact); weapons are a new kind
  `src/data/aswWeapons/<id>.json`: `{ name, navy, from, kind: "depthCharge" | "aheadThrown", chargeKg, sinkMps,
  depthsM: number[], lethalPerPattern, sources }`. A craft's `depthCharges` and `sonar` (there already) are read
  the same way.
  - No sonar set was opened in a source (3.6). Until the ship-data job enters real ones, two stand in, their notes
    saying they are judgement: `sonar-listening` (hydrophones and an early echo set: 1,500 yards, 12 knots, holds
    0.1) and `sonar-echo` (a working echo set with a trained team: 2,500 yards, 15 knots, holds 0.5).
  - The 0.5 is set so two escorts making six passes each with the Mark 9 kill a third of the boats they hunt, the
    order of the record's 20 to 30% of submarines detected [N]. The 0.1 is judgement on escorts that "possessed
    neither active sonars nor radars" in 1943 [W] and for whom "depth could not be found" [D].
  - Until a class has its own, Allied destroyers and escorts carry the second and Japanese ones the first. That is
    a stand-in by navy and must go as the sets are sourced: it is data, in the class files, not a rule in code.
- **Before she fires.** Each minute a boat at periscope depth lies within an escort's sonar range, and the escort is
  under its sonar's `maxKnots`, the escort finds her with a chance of 0.03 (judgement: one in two over 20 minutes).
  Found, she is hunted at once and her attack is spoiled unless she fires within two minutes. `SCREEN_EACH` goes.
- **After she fires.** Tracks sighted or a hit give the escorts a datum: where she fired from, if a track was seen;
  else the ship hit. One escort in three, at least one, goes to it (judgement); the rest stay with the convoy.
  - A boat that fired on the surface at night and is seen by no escort is not hunted: she runs off on the
    surface. Against escorts without radar that is most night attacks.
- **A pass.** Every ten minutes each hunting escort with charges left makes one:
  - It has contact with chance `holds` of its sonar, less a quarter of that if the boat is deep and her crew
    veteran. Without contact, or with no sonar, it drops on the datum on its first two passes only, and such a
    pattern is a tenth as lethal (judgement).
  - Holding, it fires a pattern: an ahead-thrown weapon if it has one, else charges, as many as its throwers and
    racks give, up to ten.
  - `kill = lethalPerPattern x reach x min(1, charges / 9)`, with `reach = clamp(1 - (boatDepthM - deepestSetting -
    8) / 20, 0, 1)` for depth charges and 1 for a contact weapon.
  - `lethalPerPattern` is sourced for the Allies [N]: 0.03 for the Mark 6 and 7, 0.06 for the Mark 9, 0.08 for
    Hedgehog (0.10 from mid-1945). Japan's Type 95 and Type 2 are charges of the Mark 6's size (100 to 162 kg
    against 136): 0.03, judgement by likeness, no Japanese figure having been found.
  - `boatDepthM` is her class's `testDepthM` when deep (61 for an S boat, 76 for the boats of 1936 to 1941, 91 for
    Gato, 122 for Balao; in the data). `deepestSetting` is the weapon's: 60 metres for the Type 95 as issued, 120
    for its later marks, 145 for the Type 2 [D]. So a Gato lying deep is out of reach of the first Japanese charge,
    an older boat is at 0.6 of it, and an S boat wholly in it; and from the day the deeper charges are general,
    every boat is. That day is not in the source: the data takes 1 September 1943 (judgement: the Type 2 came in
    during 1943 [D], and Lockwood dated the change to after June [Q]).
  - A pattern that does not kill damages her 1.5 times as often as it would have killed (the ratio of damaged to
    killed [N]). Damaged once, she ends her patrol and is laid up as for a torpedo hit; damaged again before she is
    home, she is forced up and lost.
- **How long.** `huntPasses` on the navy's shipping practice: Japan 3, and 6 from 15 November 1943, when the
  Combined Escort Fleet was formed [O] ("often broken off too soon" [D]; the numbers are judgement); the Allies 6;
  and no limit for a force whose mission is to hunt (4.9). An escort without contact for three passes goes back
  to its convoy.
- **Held down.** While hunted she is deep at her `atKnots` and her battery drains (4.4). Flat, she must come up: by
  night she may get away on the surface if no escort is within its sighting range of her, otherwise she is taken
  under fire and lost. This is how a long hunt kills where a pattern does not, and how England's six came about.
- **Her side learns** only that she is overdue (4.15).

The arithmetic, as a check on the constants and not a target.

- **1944.** Some 520 patrols make perhaps 1,300 attacks, 900 of them on escorted convoys, half of those by night
  on the surface and unseen: 450 hunts. Two escorts of six hunt, six passes each, with contact one pass in ten:
  1.2 patterns a hunt at 0.03. That is 16 boats in the year (history: eight to surface ships, four more to ships
  and aircraft together [L]).
- **1943.** Perhaps 900 attacks, 500 on escorted ships, 350 hunted. One escort, three passes: 0.3 patterns a hunt,
  at 0.03 times a reach of about a half over the year's boats and charges. That is two boats (history seven).
- **1942.** Fewer escorts, and the charge as issued does not reach a boat of 1941 lying deep: one or none
  (history two).
- The order is right and the years are not. If runs come out so, the things to look at are `holds`, the passes
  and how many escorts leave the convoy, which are judgement; not the weapons' sourced figures, and not a factor
  for a navy.

### 4.9 Aircraft against submarines

A new mission, `antiSubmarine`, in the air staff (`air/staff.ts`, after the carrier design's changes to it are in).

- **From a base:** by day, a base with patrol or scout aircraft keeps a third of those ready flying sectors out to
  150 miles, or to their radius if less (judgement). **Over a convoy** within that reach of a base of its side, one
  section stays over it, as a fighter patrol stays over a landing now. **From an escort carrier** in a convoy's or
  a hunting force's company: four aircraft by day to 60 miles round it (judgement).
- **What it does.** Each aircraft is an observer, as every flight is. A boat on the surface inside its sighting
  range dives.
  - Whether she is down in time: she has seen it first if her lookouts or her air-warning radar reach further than
    the aircraft's eye or radar does to her. Then she is deep before it arrives and is not attacked. Otherwise it
    attacks her as she dives: a kill one time in 12 and damage one in six (judgement; history gives shore aircraft
    3.5 and carrier aircraft 9.5 of Japan's boats against 60 for ships [N]). A green crew takes half as long again
    to dive (judgement), which is the third place crew skill enters. `CAUGHT_SURFACED` goes.
  - By night only an aircraft with radar finds her (`sensors` on aircraft: data, and the aircraft-data job's). The
    intelligence design opened the Navy's radar handbook of 1943 for its own table of sets (its 3.8), which has a
    surfaced submarine at 8 miles for the ASB set and 18 for the ASG. Not opened here: taken from that design's
    data when it is entered.
- **What it is for.** The sighting is a contact, a datum for ships; and a boat that has seen an aircraft stays down
  30 minutes (4.4). A boat kept down by day cannot charge, cannot run round a convoy and crosses patrolled water at
  three knots. That, far more than kills, is what air cover did.
- **Magnetic detectors** (Japan's from 1944 [Y]): an aircraft with one finds a submerged boat within half a mile of
  its track. It is a `sensors` entry of kind `magnetic`; with none in the data nothing changes. Data.
- **Hunting groups.** The theatre-staff design sends no gunship after a submarine and leaves the hunt to this one
  (its R1). `dayOfHunts` in `patrols.ts`, for a side whose staff runs its operations:
  - **When.** A datum (4.8) or a submarine contact under 12 hours old lies within 200 miles of a base of the side
    with, lying ready, two or more of: ships of type `escort`; a flotilla of craft with depth charges and sonar;
    destroyers, where the port has more than six (judgement) and, once the theatre-staff design's stations are
    built (its 3.5), only those over what they want.
  - **What.** Two to four of them, escorts first, and an escort carrier lying there if there is one. One group to a
    datum, and one out from a base at a time. Its mission is the present `intercept`, on that contact.
  - **How.** It goes to the datum at its best speed and sweeps a circle that widens from it at three knots, a
    boat's speed submerged, for 48 hours. Its ships find a submerged boat as an escort does before she fires (4.8),
    and a surfaced one by eye and radar; its aircraft fly the patrol above. Finding her, it hunts with no limit of
    passes. Then it goes home.
  - The 200 miles, 12 hours and 48 hours are judgement. The player sends his own with "Intercept" on the contact.
- **Harbour defence.** A flotilla of craft with depth charges lying at a base works its approaches: a submerged boat
  within 10 miles of the base is found as by one escort for each six craft, four at most, with the craft's own
  gear, and hunted for three passes. Judgement. It is what most of the 400 Japanese chasers and minesweepers in
  the data are for, and what makes lying off a guarded harbour the risk it was.

### 4.10 Packs and picket lines

- **A pack** is two or three boats, each a force of her own, sharing a `patrol.pack` (the id of the senior boat's
  force). The staff forms one when `practice.packSize` is over 1 and that many boats lie ready at one base, and
  gives it one area.
- On station they take lines side by side, 20 miles apart (judgement), so the pack sweeps three times one boat's
  width.
- A contact any of them makes is the side's, as now; the others may go for it from 150 miles (4.5). They attack one
  after another as each gets in.
- The South-West Pacific command's preference for single boats [P] is not modelled: practice is a navy's.
- **A picket line** is the same thing for the fleet: boats on a `fleet` area with `line: true` in its data take
  stations along its lane, 30 miles apart. Which lines Japan kept, and where, is the areas' data, from sources
  the data job opens. They report first (4.13) and then attack.

### 4.11 Japan's doctrine, and supply runs

- **Warships first** is three things, all in the practice file, none a rule about Japan: four boats in five go to
  `fleet` areas, which are where the enemy's warships lie and pass, not where his cargo does; a boat on a fleet
  task goes after a force of merchant ships only if it has no escort (`merchantsWhenAfterWarships`); and she gives
  a merchant ship one torpedo. A player commanding Japan may change every one of them boat by boat: the patrol's
  "Hunt" and "Task" are his.
- **Supply runs.** `patrol.task: 'supply'` with `patrol.to`, a base. The boat loads what her class's
  `carries.cargoTons` gives (data to add for submarines: the record's 20 to 30 tons for a fleet boat [G]) in place
  of her reloads, lies off the base by night, lands it in an hour, and comes home.
  - The staff orders one for a base of its side with a garrison, under ten days of food, that no convoy has reached
    in 20 days though one was sent, or that the theatre staff marks as cut off (asked of it: `cutOff(base)`). One
    boat a night to a base, taken from the boats lying ready, before any patrol is allotted. So a navy with starving
    garrisons spends its boats on them, as Japan's did from November 1942, and has fewer to fight with.
  - The player has it as a task of "Patrol".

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

### 4.13 Scouts and lifeguards

- **Scout** is `patrol.task: 'scout'`. She holds her fire until her side has her contact report classified, then is
  free. A contact she makes carries a new `by`: `submarine`. The staff posts scouts on what the theatre staff asks
  (asked of it: `watchFor(operation)` names bases or straits to watch before an operation of its own); on its own
  it posts none.
- **Lifeguard** is `patrol.task: 'lifeguard'`, with `patrol.to` the base. Where `practice.lifeguard` is true the
  staff sends the nearest boat on patrol within 300 miles to lie 30 miles off a base its side's carriers are ordered
  to raid, from the day before to the day after.
  - Each aircraft the side loses within 60 miles of her by day has its crew picked up one time in four (judgement:
    504 airmen in some 18 months [A] sets the order of it).
  - A crew picked up goes back to its squadron: the next replacement that squadron takes is not counted among its
    new crews (`air/replacements.ts`). Her side is told ("{boat} picked up {number} airmen off {base}.").
  - On lifeguard she attacks nothing unless it comes to her.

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

## 5. Data to add

| What | Where | Who | Notes |
| --- | --- | --- | --- |
| `effect` on the Mark 14's three faults (`deep`, `early`, `contactSquare`), and a fourth, `circular`, with no end, on the Mark 14 and Mark 18 | `torpedoes/` | this job | The dates are in the file already [M]. `TORPEDO_FAULTS` gains `circular`. |
| `grossTons` on merchant classes | `classes/` | this job, step 0 | From each file's own source. |
| `submarinePractice/`, one file a navy and day (the eight rows of 4.3's table) | new kind | this job | Each line's standing goes in the file's notes. |
| `shippingPractice/`: four fields, and three days for Japan | the theatre-staff design's kind | this job and that one | Section 4.12. |
| `patrolAreas/`: the 26 points moved, and history's areas | new kind | ship-data or bases job | Each new one from an opened source. |
| `aswWeapons/`: Mark 6, 7, 9, Hedgehog; Type 95 (as issued and later marks), Type 2 | new kind | this job | All from [N] and [D], opened here. |
| The two stand-in sonar sets, `sonar-echo` and `sonar-listening` (4.8) | `sensors/` | this job | Judgement, said in their notes; they go as real sets come. |
| `asw` on destroyer, escort and minelayer classes; real sonar sets | `classes/`, `sensors/` | ship-data job | Not opened here. Until then a class carries its navy's stand-in set and the depth charges its type usually had [D]: judgement, marked. |
| The SJ and SD sets, and their dates on American boats; the SJ-1 | `sensors/`, `ships/` | ship-data job | [R] has the dates in general; ranges by target not found. |
| `tends: "submarines"` on tender classes (of Canopus, Fulton, Griffin, Holland, Jingei, Taigei, those that were); where they lay on each scenario's first day; `carries.cargoTons` on submarine classes | `classes/`, `scenarios/` | ship-data job | Kwajalein and Fremantle are submarine bases only with a tender (4.2). |
| Radar and magnetic detectors on patrol aircraft | `aircraft/` | aircraft-data job | [Y] for Japan's in 1944. |
| `home` and `fromTheGround` on bases | `bases/` | bases design | Only with call 1. |

Each kind has one entry a file and a test of the rule every entry follows (`CLAUDE.md`), and its line in
`doc/data/sources.md`.

## 6. Seams and files

**Asked of other designs.**

The other designs were being written at the same time. Each was read in its worktree on 22 December 2026, as far
as it then went; none had read this one. So what follows is offered and asked, not agreed.

- **Intelligence** (read to its 4.5; its data and seams sections were to come):
  - It owns the merchant code: rates, dates, and the `convoy` item. This design owns what the boats do with one
    (4.5).
  - Its direction finding reads `submarineAlert` and `attackedAt`: both stay (4.6).
  - It has a rule for claims, as the theatre-staff design has (4.15).
  - Its table of sets has airborne radar's reach on a surfaced submarine (4.9). It has no submarine's set: the SJ
    and SD are still to find (section 5).
- **Theatre staff** (finished: its branch's commit `5513e0d8`):
  - It owns a sailing's route and source, the number of its escorts, and when to hold it (4.12); a rule for
    claims (4.15); and stopping tankers sent to boats (its R4).
  - It leaves to this design the hunt for a submarine (its R1; 4.9 here), patrol stations, what boats attack, and
    the boats' fuel by the way home by sea (4.2 here).
  - One kind of data, `shippingPractice`, between the two, in its layout (4.12).
  - It offers `dangerAt`. Nothing here needs it.
  - Asked of it: `cutOff(base)` (4.11) and `watchFor(operation)` (4.13). Without them supply runs go by this
    design's own rule and no scouts are posted.
  - It reads `WARSHIP_VALUE` and `STATION_WITHIN` from `combat/submarine.ts`: the first stays there, the second goes.
  - It leaves submarines' supply runs out of its fast runs (its section 10): they are 4.11 here.
- **Bases** (a draft when read: only the shape of its data): `home` and `fromTheGround` (4.17) are two more fields
  on `baseSchema`, which the base-data job is editing now; and which airfields have aircraft (4.4 reads them).
- **Damage:**
  - Asked of it: the `by` on a hit and the `agent` on a sinking (4.1). Nothing else in `combat/damage.ts`.
  - It asks this job which torpedoes had torpex warheads and from when (`tntFactor`). Not opened here: it stays
    with the torpedo data's owners, and every warhead is as its file has it until then.
  - It takes away the flat chance that a small ship breaks in two and changes how holes flood. The table of 9.1
    was measured before that and must be measured again after it.
  - A boat's hits reach it through `stepTorpedoes` and `applyTorpedoHit`, as a destroyer's do, so its one new
    argument is passed in one place.
- **Kamikazes:** it leaves kaiten to this design, with their record (its 3.7: two or three ships for eight
  submarines lost carrying them). They stay unbuilt (section 11).
- **Carrier battles (being built):** `enterBattle` and `leaveBattle` exported and a force kept in battle outside an
  engagement (4.7); the air staff's shape (4.9). Step 6 waits for it.
- **Ship data:** `patrolFrom`'s `home` and `task` (4.2), and the data of section 5.

**Files.** New: `combat/submarineAi.ts`, `combat/submarineAction.ts`, `logistics/patrols.ts`, `air/antiSubmarine.ts`,
their tests, and the data kinds of section 5. Changed: `combat/submarine.ts`, `combat/torpedo.ts` (`launchSpread`,
`circular`), `combat/engagement.ts` (the two exports), `combat/damage.ts` (the one field), `detect/contacts.ts`,
`detect/sighting.ts`, `detect/messages.ts`, `logistics/convoy.ts` (`sailingPlan`), `logistics/supply.ts`,
`logistics/flotilla.ts` (craft with a convoy and off a harbour), `air/staff.ts`, `air/attack.ts`,
`air/replacements.ts`, `land/invasion.ts` (boats that get away), `command.ts`,
`view.ts`, `state.ts`, `step.ts`, `unit/taskForce.ts`, `war/score.ts`, `data/schema.ts`, `data/check.ts`,
`scripts/headless.ts`, `src/ui/panels/SubmarinePatrol.tsx`, `ShipPanel`'s conn, the battle view, and the docs.
`ai/theatre.ts` is not touched: boats without orders are brought in by `patrols.ts` (4.2).

**Likely to collide:** `logistics/convoy.ts` (the theatre staff's step 9 rewrites `dayOfConvoys`, which this splits
into sailings), `combat/submarine.ts` (one call to `claim()` from that design or the intelligence design),
`air/staff.ts` and `air/attack.ts` (carrier battles, kamikazes), `detect/contacts.ts` (carrier battles, intelligence),
`combat/engagement.ts` and `combat/torpedo.ts` (surface and carrier battles), `combat/damage.ts` (damage),
`war/scenario.ts` (ship data), `state.ts`, `command.ts`, `view.ts`, `data/schema.ts` (everyone).

## 7. Build steps

Each is committed on its own with its tests and leaves the game playable. Run only the test files a step touches
while working; typecheck, lint and the whole suite at the end of steps 2, 5 and 8.

| Step | What | Done when |
| --- | --- | --- |
| 0 | Instruments (4.1): agents, gross tons, the log, `--submarines`, the full merchant count. No rule changes. | Every test passes untouched. The "before" wars of 9.2 are run and written into `doc/verification.md`. |
| 1 | Bases, homes, no orphans, refits, time on station by fuel, crews' patrols counted (4.2). `STATE_FORMAT` up. | Its tests. In a 200-day war no submarine force lies stopped at sea without a patrol for a day, and no boat on a staff patrol runs out of fuel. |
| 2 | Practice and areas as data, allotment, the line, the dive rule, depths and battery (4.3, 4.4). The old hourly attack still decides hits. | Its tests and the data tests. A boat sent to an area is on its line, moving, within a day of arriving. |
| 3 | Finding and the approach (4.5, 4.6). The old hourly attack is called only when she is within three miles, and without `approach`, `passedBy` or the screen factor. | Its tests. The log shows approaches given up for cause, and end-arounds only where practice has them. |
| 4 | The submarine action and real torpedoes; the Mark 14's `effect`s; circular runs; repeat attacks; boat against boat (4.7). The old attack goes. | Its tests and section 8's calibration cases. `submarine.test.ts`'s cases are re-pointed, none loosened. |
| 5 | The hunt: gear and weapons as data, finding before she fires, passes, reach, damage, held down (4.8); harbour defence (4.9); sailings (4.12). `huntKills` goes. | Its tests. |
| 6 | Aircraft and hunting groups (4.9). After the carrier design's air staff is merged. | Its tests; the four air benches within a seed's spread. |
| 7 | Packs, picket lines, supply runs, scouts, lifeguards (4.10, 4.11, 4.13). | Its tests. |
| 8 | The conn, the patrol panel, overdue boats, claims (4.14, 4.15). The browser test takes a boat's conn and fires. | `npm run test:e2e` passes; checked on the globe, then flat. |
| 9 | With the user's yes only: the home islands' needs (4.17), then shipping in the score (4.18). After the bases design. | Its tests; section 9's ranges. |
| 10 | Docs: `doc/simulation/submarines.md` rewritten; `logistics.md`, `torpedoes.md`, `detection.md`, `air.md`, `doc/ai.md`, `doc/interface.md`, `doc/data/sources.md`, `doc/build-order.md`, `doc/verification.md` (before and after, by step). Claude's calls and the user's marked. This file cut down to what they do not say, or removed. Not the Field Manual. | Suite, typecheck, lint. |

Beside the other designs' steps:

- Step 1 here and the theatre-staff design's step 1 (its first repairs) do not depend on each other. With both in,
  no boat runs dry and no tanker is sent to one.
- Step 5's sailings touch `dayOfConvoys`, which that design's step 9 rewrites. Whichever goes second keeps the
  other's work: `sailingPlan` splits the ships, its rule routes them and gives them escorts.
- Step 4 uses the door the carrier design's step 6 makes, or makes it (4.7). Step 6 here waits for that design.
- Step 9 waits for the bases design and the user's yes.

## 8. Tests

Unit tests, each on a small made-up sea as `submarine.test.ts` does now.

- **Homes:** a boat whose port falls goes to the next submarine base; a force of boats that fled a port is brought
  in; a boat with an opening patrol and no home comes home.
- **Allotment:** with equal shares the boat goes to the area with reports; with a `fleet` share of 0.8, four boats
  in five go to fleet areas; an opening boat inside an area counts as watching it.
- **The line:** she reaches it, steams it, is submerged by day inside the practice's miles of an airfield and not
  outside them; her battery lasts about an hour at her top submerged speed.
- **Finding:** a submerged boat does not see beyond 8 miles; she hears a convoy at 6; a ship does not see a surfaced
  boat at 10.
- **Approach:** submerged by day she closes a 9-knot convoy that will pass within 3 miles and not one that will
  pass at 15; with `endAround` she gets ahead of the second and attacks it; without, she does not; a 20-knot force
  is never reached submerged from abeam.
- **The action:** torpedoes are objects in `state.torpedoes`; a boat with `plot` fires at a target 50 degrees off
  her bow and one without does not; a second attack follows a first at night and not when she is held down.
- **Calibration cases** (a few hundred salvos each, under a minute, in the test file): four Mark 14s after October
  1943 at a 120-metre ship making 9 knots on a steady course from 1,500 yards abeam with a full solution hit with
  between 1.5 and 3 on average; the same in March 1942 explode with between 0.15 and 0.4 of that (main's three
  faults together leave 0.18 of square hits on a ship of that draught and 0.39 of glancing ones); the same at a
  zigzagging ship with half a solution hit with under 1.2. Judgement brackets: if the model falls outside them,
  report it; do not move the model's constants to fit.
- **The hunt:** a Gato deep is never killed by a Type 95 as issued and is by its later marks; an S boat is by
  either; a boat held down until her battery is flat by day is lost; an escort above its sonar's speed never holds.
- **Aircraft:** a boat with warning is down before an aircraft arrives; one without is attacked; a boat that has
  seen an aircraft stays down 30 minutes.
- **Fuel:** a boat sent to an area whose way by sea is half as long again as the straight line comes home with
  fuel in hand; an area she could not work for five days is not given her.
- **Hunting groups and harbour defence:** a datum 100 miles from a base with three escorts lying ready sends a
  group, and one 300 miles off sends none; no second group sails for the same datum; a submerged boat lying 5
  miles off a base with a flotilla of chasers is found within a few hours, and one 20 miles off never is.
- **Supply and lifeguard:** a boat on a supply run lands her tons and has no reloads; a crew lost within 60 miles
  of a lifeguard is sometimes returned and then is not a new crew.
- **Knowledge:** a lost boat is in her side's view until posted overdue; the enemy's view never has her; the conn's
  view deep has bearings and no ranges.
- **Determinism:** the same war twice with the log on and off is the same state.

No existing test is loosened, skipped or deleted. Where a case in `submarine.test.ts` tests a rule that is gone (the
one approach, the screen's fifth), it is rewritten to test what replaced it, and the report says so.

## 9. What to measure, and what to expect

### 9.1 Measured for this design

One short run (30 seconds, one process: 300 trials a cell, 24 hours of damage control after the hit), because reading
could not settle it: how often torpedo hits sink a merchant ship in the damage model as it stands.

| Mark 14, 303 kg | One hit | Two |
| --- | --- | --- |
| Small freighter, 4,300 tons full | 0.76 | 1.00 |
| Freighter, 11,000 | 0.44 | 1.00 |
| Tanker, 14,500 | 0.43 | 1.00 |
| Transport, 12,500 | 0.13 | 0.95 |
| Liberty ship, 14,245 | 0.08 | 0.94 |

The Type 95's 405 kg does a little more, the Mark 10's 225 kg a little less. The damage model is not the fault.
The damage design changes what a torpedo does to a small ship (section 6): measure this again once it is built.

### 9.2 To measure when there is power

Before step 0 is merged and again after each of steps 1, 4, 5, 7 and 9, one process at a time:

```
node scripts/headless.ts 600 1941-12-08 --seed=1 --causes --submarines
node scripts/headless.ts 600 1941-12-08 --seed=2 --causes --submarines
node scripts/headless.ts 600 1942-06-08 --seed=1 --causes --submarines
node scripts/headless.ts 1350 1941-12-08 --seed=1 --causes --submarines
```

Say with each run whether the theatre-staff design's first repairs (its step 1, which stops the tankers) were in
main when it was made: the merchant counts mean different things before and after.

Questions the "before" runs settle, which reading could not:

- How many of each side's merchant losses fall to submarines at all, and how many are tankers sunk on the way to a
  boat out of fuel (that design counted 59 of 195 ships in 150 days).
- How many boats run dry, by side.
- How many Japanese convoys sail in a day, and how many ever pass within 40 miles of a boat.
- How many Allied boats are orphans by March 1942 (2.1, cause 7).
- Whether the home ports ever ask for oil (2.1, cause 9).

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
