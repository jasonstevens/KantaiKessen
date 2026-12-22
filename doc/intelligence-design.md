# Intelligence, and radar's part in the air battle: design and build brief

22 December 2026. A design, not a build: nothing in `src/` is changed by the branch that carries this file. It is
written for a builder who knows only the repository and this document.

The subject (the work order of 22 December 2026): signals intelligence for both sides by date; coastwatchers; reports
that come late and wrong, and what each side then believes; the enemy's order of battle and sinkings claimed and
believed; fighter direction by navy and date; radar on ships and in aircraft; and what the player sees of it all, with
how sure each report is.

How to read it:

- Section 1: the calls that need the user's answer. Section 2: the causes, found in the code.
- Section 3: the record, from sources that were opened. Section 4: the mechanisms, each with its data structures,
  rules and constants.
- Section 5: data to add. Section 6: seams, files changed and who owns them. Section 7: the build steps. Section 8:
  tests. Section 9: what to measure. Section 10: what not to do. Section 11: what stays unbuilt. Section 12: Claude's
  calls that the user may overrule. Section 13: the sources.

Words used: a figure is **sourced** only where the source was opened for this document and the figure seen in it;
section 13 lists them by the short names in square brackets. Everything else is marked **judgement**. A few things are
remembered and were not opened: they are marked "from memory, not opened" and must not be written into data or docs as
fact until someone opens a source. "The estimate" is the staff's picture of the enemy, `state.estimates`, which the
theatre-staff design defines (its section 3.1). "The air staff" is `src/sim/air/staff.ts`; "the theatre staff" is
`src/sim/ai/`.

Line numbers are those of main at `8b77fa63`. Two other designs are built on:

- **Carrier-battles** (`doc/simulation/carrier-battles-design.md`, on its own branch and being built) moves the watch
  for aircraft out of `air/staff.ts` into `air/direction.ts` and adds height to the air model. Sections 4.6 and 4.7
  are written against its build at `e72a2f77` and are built after it is merged.
- **Theatre-staff** (`doc/theatre-staff-design.md` on its branch, commit `5513e0d8`) owns what a side believes of the
  enemy: the ships listed, the claims, where the heavy ships are placed, garrisons and airfields. This design defines
  no second structure. It feeds that one, and section 4.1 gives the exact additions it asks for.

## 1. Calls that need the user's answer

Each has Claude's recommendation, which the rest of the document assumes.

1. **Should your own scouts' reports reach you late and wrong?** Today a sighting by an aircraft is yours the instant
   it is made, with the enemy's true course and speed and nearly his true numbers. In the war a scout's report took
   five minutes to two hours to reach the admiral, gave cruisers as battleships and an oiler as a carrier, and put the
   enemy up to 45 miles from where he was. Recommended: yes, for aircraft, coastwatchers and signals intelligence. What
   a force's own lookouts and radar see stays instant and as good as now, since you also stand on that force's bridge.
2. **Should the two sides' signals intelligence be as unequal as it was?** By the record the Allies read part of
   Japan's fleet code from early 1942 (with blackouts), and its merchant ship code from late 1942; Japan read neither
   American code and had only traffic analysis and direction finding. Built so, an Allied player is sometimes told
   where and when a Japanese operation will fall, and a Japanese player never is. Recommended: yes, as it was, with no
   balancing. A what-if that keeps Japan's codes safe could be added later in the existing what-ifs' way.
3. **Should codebreaking correct your airmen's claims?** The theatre-staff design has each side believe its claims of
   ships sunk until a sighting or the count of ships contradicts them. This design adds one more corrector: a side
   that reads the enemy's fleet code learns within weeks whether a ship it claimed is gone. So from 1943 the Allies'
   count of the enemy is nearly right, and Japan, reading nothing, goes on believing its airmen, as off Formosa in
   October 1944. Recommended: yes. It is the same rule for both sides, and the difference comes from what each could
   read.
4. **Do you want a radar switch on each task force?** Late in the war Japanese ships and aircraft carried receivers
   that heard Allied radar from beyond its own range. If that is built (step 7), a force needs a way to keep its radar
   silent. Recommended: one switch in the Battle Orders panel beside lights and smoke, radar working by default; built
   only with step 7.

## 2. Causes found in the code

What makes intelligence thinner, surer and more one-sided than it was. Files are under `src/sim/`.

1. **A report is the side's the moment it is made.** `detect()` makes or updates the contact and tells the side in the
   same pass (`detect/contacts.ts` 222 to 237, 253). There is no time to code, send, relay and decode, and no report
   that never arrives.
2. **An aircraft's report is nearly the truth.** The types are wrong only by one fixed rule: a destroyer, light
   cruiser or heavy cruiser goes up one class, for one type in four, decided by arithmetic on the contact's number
   (`contacts.ts` 24 to 30). An oiler is never taken for a carrier, though `doc/simulation/detection.md` says it should
   be. The count is exact once types are made out (`contacts.ts` 192). The course and speed are the target's own,
   copied (`contacts.ts` 256, 257). The position's error is drawn afresh every five minutes on a random bearing
   (`contacts.ts` 215 to 220), so a shadower's reports scatter round the truth where a real navigator's were all
   displaced the same way.
3. **A contact is tied to the truth.** One contact for each enemy task force for each side (`contacts.ts` 211, 226),
   and an identified one carries the true list of ships (`contacts.ts` 191). Two reports of one force can never be
   taken for two forces. This design leaves that as it is (section 11).
4. **Signals intelligence is one roll.** When Japan's staff mounts its operation to draw the carriers out, the Allies
   are told the exact base at once with chance 0.7 from 1 April 1942 and 0.2 before (`ai/theatre.ts` 116 to 118, 526
   to 528), and their carriers act on it for 20 days (`ai/carriers.ts` 65, 226, 401). Nothing else is ever read:
   no other operation, no convoy, nothing for Japan, no direction finding, no traffic analysis, no blackout when the
   code changed, and never a wrong date or a wrong ship.
5. **There are no coastwatchers.** Nothing in `src/` or `src/data/`: no stations, no message kind. `doc/README.md`
   and `doc/interface.md` both list them.
6. **The staff reads the truth in places.** "The staff knows his order of battle" (`ai/theatre.ts` 491: the enemy's
   fleet carriers afloat) and "knows where his air groups are based" (`ai/carriers.ts` 111). These are the
   theatre-staff design's to mend, and its estimate does (its sections 1.8 and 3.1).
7. **Radar against aircraft is a circle.** A set finds aircraft at its listed range, times 1.4 for six or more, at any
   height, every time (`air/staff.ts` 19, 102). Nothing fades, nothing comes in under it, and it never fails. Any set
   with a range against aircraft counts, so the 20 miles of the FD fire-control set (`src/data/sensors/usn-fd.json`,
   on 325 ships) stands as air warning where a ship has no search set. A base has radar only if its file has
   `airWarning`, which five have, from memory (`air/staff.ts` 90).
8. **Fighter direction is a yes or no.** On main a warned patrol engages with share 1 and a surprised one 0.4
   (`air/attack.ts` 21, 22). The carrier-battles build adds height and one switch for a navy
   (`airPractice.patrol.directed`), with three stubs left for this job in `air/direction.ts`: a snooper is caught with
   chance 0.08 a check whatever the radar, a director handles any number of raids and fighters, and no director ever
   knows a raid's height.
9. **Radar on ships is by rule.** 833 older ships have their sets by a rule for navy and type, written from memory
   (`doc/data/sources.md`, "Radar"). The Type 13 is missing because a set's file must give a range against ships
   (`data/schema.ts` 279, `surfaceRangeNmi`). No aircraft carries radar. Nothing hears a radar. Surface radar in
   `detect()` is never blinded by land, though the gunnery in `combat/engagement.ts` (282 to 334) already is.
10. **The panel shows contacts and nothing else of the enemy.** `src/ui/panels/IntelligencePanel.tsx` lists contacts
    and the side's own ships lost. An enemy ship is known sunk only if she was a held contact when she went
    (`combat/damage.ts` 238, 239; `war/score.ts` 117), and what is known is always true. A strike's claims exist only
    as the words of its report (`air/attack.ts` 340, `air/strike.ts` 48).

## 3. The record

Only what was read in the sources of section 13. Section 3.9 lists what is remembered and was not opened.

### 3.1 Codebreaking, by date

| Date | What changed | Source |
| --- | --- | --- |
| 1 June 1939 | JN-25, the Japanese fleet's general-purpose code, comes in | [Wk-JNC] |
| 1 December 1940 | Changed (JN-25A to B) | [Wk-JNC] |
| 4 December 1941 | Changed again. Before the war "not more than perhaps 10 per cent" was broken; Station HYPO had "about 10%" of messages partly read before 1 December 1941 | [Wk-JNC], [Wk-HYPO] |
| February 1942 | The December change found to be "only a slight modification" | [P1] |
| April 1942 | Codebreakers read "about one in five words; traffic analysis was far more useful" | [Wk-JNC] |
| Mid-April 1942 | HYPO intercepting, decrypting, translating and sending out messages "within six hours of their original transmission" | [P1] |
| 26 May 1942 | Nimitz to King: "our present intelligence is mainly the decoding of 40 percent of the messages copied, and only 60 percent of possible messages are copied" | [P2] |
| 27 and 28 May 1942 | A new cipher "rendered unreadable the texts of almost all messages sent after the 27th", with a new call-sign system at the same time. It had been put off from 1 April and from 1 May | [P2], [Wk-JNC] |
| 15 August 1942 | The fleet's general-purpose system changed again, "only two months into the current cipher"; message serial numbers left out from the same day | [P2] |
| 1 October 1942 | "A major change in the Japanese call-sign system" | [P2] |
| November 1942 to January 1943 | The merchant ship code (JN-40) read: by November the Far East Combined Bureau could "read all previous traffic and break each message as they received it"; the submarines had it from January 1943 | [Wk-JNC], [Wk-Sub] |
| 1 April 1943 | JN-25D comes in; "large portions had been recovered two weeks later" | [Wk-JNC] |
| 14 April 1943 | A message of the 13th in it read within a day: Yamamoto's tour to the minute (Rabaul 06:00, Balalae 08:00), two bombers and six fighters. He was shot down on the 18th; the cover story was coastwatchers | [Wk-Ven] |

When the code of 28 May 1942 was read again, and how well the fleet code was read from August 1942 to March 1943 and
after April 1943, no opened source says (section 3.9).

What it gave, and how wrong it was:

- **Coral Sea.** A warning on 3 May that "one indication points to 10 May as X-ray day"; the main questions still
  open on 30 April and settled on 5 May. HYPO's report of 23 April "erroneously included the carrier Kaga". The light
  carrier Shoho was read as "Ryukaku" and believed a fleet carrier with 84 aircraft. Japanese deception from 1 to 5
  May, with false and tactical call signs, caused "some confusion" [P1], [Wk-CS].
- **Midway.** The objective "AF" was disputed with Washington until the water message of 22 May. On 25 May Rochefort
  predicted the Aleutians on 3 June and Midway on 4 June: right. The naval intelligence estimate of 2 June still
  placed Battleship Divisions 1 and 2 and Carrier Division 4 in home waters, and named Zuikaku as a fifth carrier [P2].
- **The convoy war.** The merchant code gave convoys' routes; it "alerted submarines to convoys" [Wk-Sub]. A lesser
  code for fleet auxiliaries (JN-11) was "important for information on troop convoys and orders of battle" [Wk-JNC].
- **The Philippine Sea.** No decrypt placed Ozawa: a submarine's sighting (Flying Fish, 15 June, sent after dark) and
  a direction-finding fix on 18 June, "approximately 355 miles west-southwest of TF 58", did [Wk-PS].

### 3.2 Traffic analysis, direction finding and listening afloat

- After 27 May 1942 the Allies had traffic analysis and direction finding and little else. Direction finding placed
  Japanese weather ships; Akagi's breaking of silence on 29 May was noted; Yamamoto was placed by a fix on 6 June. A
  report on 2 June of carrier aircraft "less than 400 miles south of Kiska" was wrongly taken to rest on a fix. A
  direction-finding site at Dutch Harbor and a temporary one on Midway are named, and a plotting centre at Melbourne
  [P1], [P2].
- Units went silent: Japanese commanders stopped sending on 28 and 29 May [P2]. The estimate of 2 June above shows
  what that did: ships not heard were left where they had last been placed.
- **Japan's side.** Its monitors counted 72 of 180 messages from Pearl Harbor as "Urgent" and concluded a task force
  was at sea. A radio intelligence unit in Yamato reported an American submarine's urgent message on 30 May; Yamamoto
  did not pass what he had to the carriers, so as to keep silence. Japanese monitors detected the decoy traffic of the
  Coral Sea [P2]. Nothing opened says Japan read an American naval cipher.
- **Listening afloat.** Radio intelligence units sailed in Lexington, Yorktown and Enterprise (Hornet had none) and
  gave value "through interception of Japanese plain language reports": a carrier knew when a snooper had reported
  her [P2].
- No opened source gives an accuracy for a fix. Wikipedia's article on high-frequency direction finding says only that
  at great distances "the fixes were not particularly accurate" [Wk-DF].

### 3.3 Coastwatchers

- The organisation: the Royal Australian Navy's, from 1922; Lieutenant Commander Feldt at Townsville, code name
  "Ferdinand"; about 400 more joined in the war; under the Allied Intelligence Bureau from June 1942 [Wk-Coast].
- Stations named, with their watchers: Tabar Island (Page, captured and killed after about five months); Malabita
  Hill in southern Bougainville over Buin (Mason, "about 350 miles" from Guadalcanal); Porapora over the Buka Passage
  (Read); on Guadalcanal, Gold Ridge (Hay) and Aola (Clemens); Segi on New Georgia (Kennedy); and others on Malaita,
  Santa Isabel, San Cristobal, Savo, Vella Lavella, Choiseul (Waddell and Seton), Kolombangara (Evans), the Russells
  and Rendova [WHN], [Wk-Coast]. In early August 1942 Segi, Guadalcanal, Malaita and San Cristobal were on the air
  [NHSA].
- New Zealand's stations: the Gilberts, the Ellice Islands, Tokelau, Samoa, Fanning, the Cooks, Tonga and Fiji.
  Seventeen New Zealand coastwatchers were captured in the Gilberts in 1942 and killed at Tarawa that October. The
  Free French had 33 stations in New Caledonia by 1943 [Wk-Coast].
- What they sent: on 7 August 1942 Mason's "From STO. Twenty four torpedo bombers headed yours" (another account: "27
  bombers headed south east"); on 8 August Read's "45 bombers now going south east". Feldt: "warning signals two hours
  before impending enemy air raids". In late October 1942 they warned of ship convoys, and before Kolombangara they
  reported the Japanese ships' movement [WHN], [NHSA], [Wk-Kol].
- What else they did: rescues (31 airmen by one account; 22 by Kennedy's scouts; 23 by Waddell and Seton; the crew of
  PT-109 by Evans) [WHN], [Wk-Coast].
- How they were lost: hunted "with troops and radio detection equipment" [WHN]. Mason was ambushed in June 1943 and
  taken off in July; Read was taken off by USS Guardfish on 30 July 1943 [Wk-Mason], [Wk-Read]. The whole service's
  cost by one tally: "17 men killed by the enemy, 15 missing, 2 wounded, 1 death in service, and 1 prisoner of war"
  [NHSA].
- Arithmetic: Buin to Guadalcanal is about 300 to 350 miles, two hours at 170 knots, which is Feldt's "two hours".

### 3.4 Reports: late, and wrong

How long a scout's report took:

| Battle | Sent | In the admiral's hands | Delay | Why | Source |
| --- | --- | --- | --- | --- | --- |
| Midway, Tone's No. 4 aircraft | 04:28 | "about 0500" | about 32 min | Not said; other messages that morning were "delivered 4 or 5 minutes later" | [Nagumo] |
| Eastern Solomons, a scout's contact | 14:40 | 15:48 | 68 min | "Fighter direction was using the same general frequency employed by the scout planes" | [ES] |
| Santa Cruz, a patrol plane from Espiritu Santo | 04:10 | 06:12 | 122 min | "For some reason"; relayed through the base | [SC] |
| Midway, shore-based contacts to the carriers | | | "over 2 hours" | "Delay in the running of code schedules" | [MI] |
| Midway, Soryu's scout | | On landing | Hours | "Break-down in radio facilities" | [Nagumo] |

How wrong it was:

- **Type.** Shokaku's scouts took the oiler Neosho and the destroyer Sims for a carrier and a cruiser, confirmed it
  at 07:45 as "one carrier, one cruiser, and three destroyers", and knew their mistake only at 10:51 [Wk-CS]. Japanese aircraft claimed a "California-type" battleship among
  Crace's cruisers [Wk-CS]. On 6 June at Midway two heavy cruisers with destroyers were reported as "one BB and five
  DD's" or "5 BB, 1 CA, 3 DD"; "Composition of enemy force is still not clear" [MI]. On 7 May a wrongly set code pad
  turned "2 heavy cruisers and 2 light cruisers" into "2 enemy carriers", found only when the scouts were back, with
  the strike already gone [CS].
- **What was left out.** Tone's No. 4: "what appears to be 10 enemy surface ships" at 04:28; "5 cruisers and 5
  destroyers" at 05:09; "what appears to be a carrier" at 05:20: 52 minutes to find the carrier [Nagumo]. The patrol
  plane of 01:11 at Santa Cruz "omitted to give the course, speed, or composition", and Kinkaid would not strike on
  it [SC].
- **Position.** At the Coral Sea a scout's report "mistakenly placed the Japanese carriers 45 nmi south of their
  actual position" [Wk-CS]. At Midway two reports of one carrier 20 minutes apart were far enough apart to be read as
  two carriers [MI].
- **Course and speed** came in round figures: "course 150 degrees, speed 20 knots" [Nagumo]; "course 135°, speed 25"
  [MI].
- **Silence.** "When radio silence must be preserved the practice is for planes to return and drop a message to
  report contacts within 100 miles. A contact at a greater distance is reported when the plane returns" [MI].

### 3.5 Claims, and who believed them

- Off Formosa in October 1944 Japanese airmen reported that "practically the whole U.S. Third Fleet had been sunk".
  The Emperor sent congratulations. Some of the naval command doubted it; Toyoda "believed some kind of victory" and
  ordered a pursuit. The truth was two cruisers damaged (Canberra and Houston) and 89 American aircraft lost, for
  more than 300 Japanese [Wk-Form].
- Both sides: after the Coral Sea "the Americans claimed to have sunk between 18 and 37 ships" [Wk-CS].
- The game already has claims running ahead of hits: 0.09 false hits for each aircraft that attacks at sea
  (`air/strike.ts` 48, judgement).

### 3.6 Fighter direction, United States Navy

| Battle | Radar | What the director had, and did | Source |
| --- | --- | --- | --- |
| Coral Sea, 8 May 1942 | Raid found at 68 miles | One director for both carriers. Height "not determined, but was known to be over 10,000 feet". He "pulled in all his fighters. Then he sent them out piecemeal... we might just as well have had no fighters in the air instead of the 17". Yorktown's fighters had no radar identification: "fighters were being sent out continually to investigate planes which proved to be friendly". Yorktown's set out of action from 11:31 to 12:22. Lesson: "All carriers should have two long-range radars" | [CS] |
| Midway, 4 June | Midway's set at 93 miles, "altitude about 10,000 feet"; the carriers' at 46 miles | Fighters at 10,000 to 12,000 feet overran torpedo planes at 5,000 | [MI] |
| Eastern Solomons, 24 August | Raid at 88 miles, "faded from the screen almost immediately, and was not picked up again until 17 minutes later" at 44 miles; "altitude estimated at 12,000 feet". Saratoga's set held a group at 112 miles and lost it at 103 | 38 fighters up, 53 by first contact at 33 miles. The circuit was "so jammed... that the fighter director received very little information". A false raid at 44 miles was returning search planes. The radar lost the raid close in and the first dive bomber was seen in its dive. CINCPAC: still "distinctly superior at long range to any results achieved heretofore" | [ES] |
| Santa Cruz, 26 October | First radar contact at 45 miles; Hornet's set at 20 to 30; a later raid given "about 17,000 feet"; one at 9,000 feet "picked up... but the contact faded" | The raid "had not been previously identified because our own attack groups confused the radar screen". The plot was "adequate to enable the fighter director to handle a single enemy raid, but with several attack groups approaching the two separate targets, the timely vectoring of fighter planes proved most difficult... most enemy aircraft were intercepted too late". "Not more than one minute before the planes appeared, Radar Plot reported the screen clear" | [SC] |
| Philippine Sea, 19 June 1944 | Raids found at 150 miles | Raid 1 (68 aircraft) met at 70 miles, 41 shot down; Raid 2 (107) met at 60 miles, 97 destroyed; Raid 3 (47) met at 50 miles by 40 fighters. 243 of 373 Japanese carrier aircraft lost in the battle for 23 American on the first day. Destroyers Yarnall and Stockham stood as pickets | [Wk-PS] |

Between 1942 and 1944:

- The combat information centre: the idea "circa the winter of 1942–1943", in the ships through 1943, grown from
  "radar plot". By the Philippine Sea picket destroyers handled air control [Wk-CIC].
- Height. On the search sets "there is no elevation control... but height can be estimated roughly from positions of
  minimum signal strength" [FTP217]. The method (fade charts) needs "at least two ranges"; "the 'pick up' range will
  yield two or three possible heights"; it "requires time", is "only good for aircraft in level flight", and "within 20
  miles or less of the ship is of little if any value". Aircraft at 20,000 feet are "visible only a small portion of
  the time at short ranges"; an aircraft can "glide down a fade"; small groups "will often close a task group
  undetected at high altitude". A director wants "an actual altitude advantage of at least 2,000 feet". "Large numbers
  of aircraft saturate the radar" [R8A].
- The SM height finder, for carriers, "available for issue in latter part of 1943": bearing to half a degree,
  elevation to a third of a degree where the target is at least 2.5° above the horizon, 35 miles on a medium bomber
  500 feet above the optical horizon; "night interception requires AIA in the planes" [FTP217].
- Pickets. After the kamikazes at Leyte Gulf pickets multiplied; at Okinawa "a ring of 15 radar picket stations";
  "out of 101 destroyers assigned to radar picket stations, 10 were sunk and 32 were damaged" [Wk-Pick].
- Night. On 26 November 1943 Enterprise flew "the first-ever Navy nighttime fighter attack from an aircraft carrier":
  a radar-fitted Avenger leading two Hellcats, sent out by the ship's fighter director against torpedo bombers that
  had been coming nearly every night [Wk-OH]. The AIA set in the F4U-2 and F6F-3 reached 3 miles and was "designed to
  work in connection with SM or any GCI set" [FTP217]. Independence trained as a night carrier from August 1944 and
  flew night patrols and searches for Task Force 38 until January 1945 [Wk-Ind].

### 3.7 Fighter direction, the other navies

- **Royal Navy.** The Type 79 found an aircraft at 10,000 feet at 53 miles (79Y, 1938) and at 20,000 feet at 90
  (79B) [Wk-79]. Victorious was given an aircraft direction room in her refit of September 1942; working with
  Saratoga in mid-1943 she was found to have "superior fighter control", so that "Victorious's primary role was
  fighter cover and Saratoga mainly handled strikes" [Wk-Vic]. Nothing more on British practice was opened.
- **Japan.** Shokaku's Type 21, fitted in September 1942, was "the first such device to be fitted on any Japanese
  carrier"; at Santa Cruz it "enabled the early detection of the incoming U.S. planes", and her fuel lines were
  drained in time [Wk-Sho]. No Japanese ship's set found height: the only height finder in Favorite's table is a
  ground set of April 1945, one built [CF]. Japanese aircraft at dusk on 7 May 1942 tried to land on American
  carriers, whose radar watched them circle 30 miles off [CS]: one side had a plot and the other had not.

### 3.8 The sets

American, from the Navy's own handbook of 1 August 1943 [FTP217]:

| Set | For | Range given | Accuracy | Notes |
| --- | --- | --- | --- | --- |
| CXAM, CXAM-1 | Air search, large ships | 50 miles on large aircraft with the aerial at 130 feet; a large ship at 25,000 yards | ±200 yards, ±3° | "A" scope |
| SC, SC-1 | Air search, destroyers up | 30 miles on medium bombers at 1,000 feet; 75 with the preamplifier (SC-2, SC-3) | ±5° (SC-2, SC-3 ±3°) | "For control of interception" |
| SK | Air search, large ships | 100 miles on medium bombers at 1,000 feet | ±100 yards, ±3° | "A" and PPI scopes; "can be used for control of interception" |
| SA | Air search, small ships | 40 miles on medium bombers at 10,000 feet | | |
| SG | Surface search | 15 miles on large ships | ±2° | |
| SM | Height finding, carriers | 35 miles on a medium bomber 500 feet above the horizon | ±½° bearing, ±⅓° elevation above 2.5° | 9 tons; 15 men a day to work it |
| ASB (in SBD, TBF, SB2C, PBY-5) | Airborne search | A 4,000 to 8,000 ton ship at 25 miles; a surfaced submarine at 8; a coast at 60 | ±3° | ASE the same against ships, 6 on a submarine |
| ASG (AN/APS-2) | Airborne search | A ship at 40, a submarine at 18 | | ASD: 27 and 16. AN/APS-3 (late 1943): 40 and 20. ASH (AN/APS-4): a ship at 30, an aircraft at 5 |
| AIA | Night fighter | 3 miles on aircraft; follows to 360 feet | | In the F4U-2 and F6F-3 |

Japanese, from Favorite's table [CF]:

| Set | For | Range (a group of aircraft, one aircraft) | In service | Notes |
| --- | --- | --- | --- | --- |
| Type 11 | Shore, air warning | 250 km, 130 km | June 1943 | |
| Type 12 | Mobile, air warning | 100 km, 50 km | April 1944 | |
| Type 13 | Ships and shore, air warning | 100 km, 50 km; none against ships | March 1943 | About 2 m wavelength, 110 kg, about 1,000 built; "wide operational use" |
| Type 21 | Ships, air search | 100 km, 70 km; a ship at 20 km | Ise, April 1942; the escort carriers, January 1943 | |
| Type 22 | Ships, surface search | 35 km, 17 km; a large ship at 34.5 km | Hyuga, October 1942; Yamato and Musashi, October 1943 | |
| H-6 | Airborne search | 100 km, 70 km | August 1942, "probably not in common use until 1944" | In the H8K and G4M2; about 2,000 built. Its range against ships is not in what was read |
| E-27 | Radar detector | Hears sets of 75 to 400 cm, to 300 km | April 1944 | About 2,500 built |
| FT-B, FT-C | Airborne radar detectors | | May 1944 | |

At Kolombangara in July 1943, before the E-27's date in that table, the Japanese "could detect the electro-magnetic
impulses of the Allied radar systems" and were "aware of the Allied force for almost two hours", while "Ainsworth
assumed he had a complete surprise as the Japanese lacked radar" [Wk-Kol]. The two sources disagree on the date by
nine months; the data file for the detector should say so.

### 3.9 From memory, not opened

To be sourced before any of it is written into data as fact:

- How well the fleet code was read between the blackouts after 27 May 1942, and from mid-1943 to the war's end.
- That Japan never read the US Navy's main ciphers.
- The sites of each side's direction-finding stations beyond the three in section 3.2, and any accuracy for a fix.
- The teleradio's range and the time a coastwatcher's signal took; the dates each station went on the air; when
  Japan occupied each island.
- The wavelengths of the American sets (remembered as 1.5 m for CXAM, SC and SK and 10 cm for SG and SM; the handbook
  [FTP217] and Favorite's table [CF] both give them and the builder is to read them there).
- Which carriers were given SM and when; when radar identification (IFF) reached the fleet's aircraft; the four-channel
  VHF radio's date; how many interceptions one director ran at once.
- Japanese fighters' radios, and British fighter direction before 1942.
- The CINCPAC tactical bulletins on fighter direction.

## 4. The mechanisms

Nine parts. Every constant is in a table with its standing. Nothing below multiplies anything by a side, a date or a
bench: where the sides differ it is because their data differs (what each could read, which sets each ship carried,
what each navy's practice was on the day).

New files are under a new folder, `src/sim/intel/`. Random numbers come from two new streams, `reports` and
`signals` (`core/random.ts`), so that nothing here shifts the draws of `detect` or `air`.

### 4.1 The staff's picture of the enemy: one structure, and what this design adds to it

What a side believes of the enemy is the theatre-staff design's `Estimate` (`state.estimates[side]`,
`src/sim/ai/estimate.ts`, `src/sim/detect/claims.ts`; its section 3.1): the enemy's ships as listed, the claims of
ships sunk and what strikes them, the heavy ships placed in `groups`, garrisons and airfields. Its panel section, "The
enemy's fleet, as believed", and its command `JudgeClaim` show it and let the player overrule it (its section 3.13).
This design keeps no list of the enemy's ships, no claims and no count of its own. (That design's interface is named
`Estimate`, as the count of ships in a contact already is, in `detect/messages.ts`; one of the two will want another
name when both are in. In the code below `Estimate` is the contact's, as it is on main.) It does three things to that
structure: it feeds `groups` through the door left for it (`placeBySignals`), it makes the reports that the claims
and the contacts rest on late and wrong (section 4.2), and it adds one way a claim is struck (section 4.5).

Two small types of this design's own, used by contacts, messages and placements (`src/sim/intel/sources.ts`):

```ts
/** How a side came by something it holds of the enemy. One per line, in name order. */
export const SOURCES = [
  'aircraft',
  'coastwatcher',
  'decrypt',
  'directionFinding',
  'radar',
  'receiver',
  'ship',
  'submarine',
  'trafficAnalysis',
] as const
export type Source = (typeof SOURCES)[number]

/** How far its staff trusts it. Worked out from the source and how well the thing was made out, never from the truth. */
export type Grade = 'certain' | 'doubtful' | 'probable'
```

**The exact additions asked of the theatre-staff design's structure.** Five, all optional fields or one more member
of a union, so its own rules and tests stand as written:

1. `PlacedGroup` gains `id?: number`, `source?: Source`, `due?: SimTime` and `radiusNmi?: number`. `due`: the day
   signals intelligence expects the group at `at`; unset, it is there now. `radiusNmi`: how far from `at` it may be,
   where the place is not a base.
2. `Estimate` gains `placed: PlacedGroup[]`: the placements made without a sighting that still stand. `groups` is made
   afresh each day, so what signals intelligence said last week has to be kept somewhere.
   `placeBySignals(state, side, group)` puts the group in `placed`, gives it an `id` and returns it; a group passed
   with the `id` of an earlier one replaces it.
3. Rule 3 of "Where they are" reads `placed`: each entry that still stands makes a group with `from: 'signals'`. An
   entry stands for `PLACEMENT_STANDS_DAYS` 21 from its `asOf`, or where it has `due`, until three days after `due`.
   It takes of each type no more than rules 1 and 2 have left of `afloat`. An entry with no `types` is a force of
   unknown make-up, taken as the enemy's carriers believed afloat, which is what that rule does today with the one
   warning it has.
4. `Claim.grounds` gains `'signals'` and `Claim.struck` gains `'signals'` (section 4.5). The count treats grounds
   `signals` as it treats `seen`.
5. `Estimate` gains `items: Item[]`: what signals intelligence has told the side that is neither a contact nor a
   placed group, kept for the panel and the chart, newest last, dropped after 30 days. The staff reads none of it.

```ts
/** One per line, in name order. `src/sim/intel/signals.ts`. */
export type Item =
  | { kind: 'convoy'; id: number; time: SimTime; source: Source; grade: Grade; from: string; to: string; sailed: SimTime; ships: number; knots: number; taskForceId: number }
  | { kind: 'fix'; id: number; time: SimTime; source: Source; grade: Grade; position: Position; radiusNmi: number; heard: SimTime }
  | { kind: 'operation'; id: number; time: SimTime; source: Source; grade: Grade; from?: string; objective?: string; near?: { position: Position; radiusNmi: number }; day?: SimTime; forces?: Partial<Record<ShipType, number>>; placedId?: number; taskForceId: number }
```

`time` is when the side had the item. `taskForceId` is the truth it came from, kept so that a later item about the
same force replaces the earlier one; the view strips it, as it strips a contact's.

**What feeds the estimate, and from where:**

| What | Door | Section |
| --- | --- | --- |
| A decrypt that gives an operation's objective | `placeBySignals`: a group at the objective with `due`, the types read, `source: 'decrypt'` | 4.3 A |
| Traffic analysis placing heavy ships at a base | `placeBySignals`: a group at the base, `source: 'trafficAnalysis'` | 4.3 B |
| A coastwatcher counting the heavy ships in a harbour he overlooks | `placeBySignals`: a group at the base, `source: 'coastwatcher'` | 4.4 |
| A coastwatcher seeing a raid leave a field he overlooks | `estimate.fields[base]`, as a raid on the side sets it | 4.4 |
| A decrypt bearing on a claim | `Claim.grounds` or `Claim.struck` | 4.5 |
| An aircraft's report with the wrong types | The contact, from which that design's claims take the type claimed | 4.2 |

`PLACEMENT_STANDS_DAYS` is judgement: three weeks without a ship being heard again and the staff no longer says where
she is.

### 4.2 Reports in transit: the delay, and the errors

A sighting becomes a **report**, and a report becomes the side's only when it arrives. `src/sim/intel/reports.ts`:

```ts
export interface Report {
  id: number
  side: Side
  source: Source
  /** The enemy force it is of, or the enemy flight: the truth, never shown. */
  taskForceId?: number
  flightId?: number
  /** When the thing was seen, and when the side has the report. */
  made: SimTime
  arrives: SimTime
  /** The aircraft whose radio failed: the report comes with her when she lands, and not at all if she doesn't. */
  onReturn?: number
  level: ContactLevel
  position: Position
  estimate: Estimate
  heading?: number
  speedKnots?: number
  /** Aircraft, for a report of a raid. */
  aircraft?: number
  /** How far out the staff allows its position to be, in miles. */
  errorNmi: number
}
```

`state.reports: Report[]` holds those on their way.

**The flow.** In `detect()` (`detect/contacts.ts`) the body that makes or updates a contact moves into one function,
`take(state, world, report)`. A sighting by a ship's or a base's own lookouts or radar is taken at once, as now, with
`made` and `arrives` both the present time. A sighting by an aircraft or a coastwatcher is filed in `state.reports`.
At the top of each `detect()` pass every report whose `arrives` has come is taken, oldest `made` first. `take`:

- sets `contact.lastSeen = report.made`, not the time it arrived, so a contact's age is the age of what was seen;
- ignores a report older than the contact's `lastSeen` for position, course and speed, but lets it raise the level and
  the estimate;
- copies the report's `heading` and `speedKnots`: the lines that copy the target's own (`contacts.ts` 256, 257) go;
- sets three new fields of `Contact`: `source: Source` (beside `by`, which stays for the code that reads it),
  `errorNmi: number` and `received: SimTime`;
- tells the side, with the message's new fields `asOf` (the report's `made`), `source`, `grade` and `errorNmi`.

A contact is **held** while a report made within `LOST_AFTER_SECONDS` has arrived. A report held up for an hour makes
a contact that is already lost when it appears: the chart shows where the enemy was an hour ago, with its run-on.

The carrier-battles build keeps a contact's track made good (`fix`, `madeGood`) from successive reports. It is to use
each report's `made` time and reported position, which it does if it reads `contact.lastSeen` and `contact.position`
after `take`. Because a scout's navigation error is the same for all its reports (below), the course and speed made
good from one scout's reports are right even where the position is not; reports from two scouts are not, and the
track jumps. That is as it was.

**The delay** of an aircraft's report, drawn once for a run of reports (one aircraft holding one force): the first
report of the run takes the drawn time, and each later one arrives `REPORT_SECONDS` after it was made or when the
first arrives, whichever is later.

| Name | Value | Standing |
| --- | --- | --- |
| `REPORT_SECONDS`, an aircraft of a ship or carrier | 300 to 600, drawn evenly | Sourced at the low end: "delivered 4 or 5 minutes later" [Nagumo]; the spread is judgement |
| `REPORT_SECONDS`, an aircraft of a base | 600 to 1,800 | Judgement: a patrol plane's report went through its base |
| `HELD_UP` | 0.25 of runs | Judgement. That it happened in each battle read is sourced (section 3.4) |
| `HELD_UP_SECONDS`, ship or carrier | 1,800 to 4,200 more | Sourced: 32 and 68 minutes [Nagumo], [ES] |
| `HELD_UP_SECONDS`, base | 3,600 to 7,200 more | Sourced: 122 minutes and "over 2 hours" [SC], [MI] |
| `RADIO_FAILS` | 0.05 of runs | Judgement. Sourced that it happened [Nagumo] |
| A coastwatcher's report | 600 to 1,800 | Judgement; nothing opened gives it |

A side has one view, so the time a report took to pass from one command to another is not separate: the delay stands
for the whole path to whoever acts on it (section 11).

**The errors**, drawn when an aircraft first makes a force out and kept for as long as it holds it. `Flight` gains:

```ts
/** Its navigation error: the bearing it is out on, and by what share of the distance it has flown from home. */
nav?: { bearing: number; share: number }
/** What it has made of each force it has reported: the type it takes each true type for, and since when. */
looks?: { taskForceId: number; since: SimTime; as: Partial<Record<ShipType, ShipType>> }[]
```

- **Position.** `nav` is drawn at the flight's first sighting: a random bearing, and a share drawn from an exponential
  spread with mean `NAV_ERROR` 0.04, capped at 0.25 (`share = min(0.25, −0.04 × ln(1 − u))`). Every position it
  reports is the truth moved `share × distance flown from home` on that bearing, then scattered by the present
  `rangeNmi × POSITION_ERROR[level]` on a random bearing. The fixed 5 miles goes. 0.04 is the constant already in the
  code (`contacts.ts` 215), now as the mean; the tail is there because the record has a scout 45 miles out [Wk-CS]:
  at 250 miles flown the mean is 10 miles, one report in 12 is over 25, one in 90 over 45. Judgement.
  `errorNmi = 5 + 0.08 × flown`: what the staff allows, twice the mean.
- **Types.** At first sight within the range that tells types, each true type is drawn against a table, and the answer
  kept in `looks`:

  | Seen | Taken for | Chance | Standing |
  | --- | --- | --- | --- |
  | `oiler` | `fleetCarrier` | 0.1 | Sourced that it happened (Neosho) [Wk-CS]; the chance is judgement |
  | `lightCarrier`, `escortCarrier` | `fleetCarrier` | 0.5 | Judgement |
  | `fleetCarrier` | `heavyCruiser` | 0.1 | Tone's No. 4 gave a carrier's force as cruisers and destroyers for 52 minutes [Nagumo]; the chance is judgement |
  | `heavyCruiser` | `battleship` | 0.25 | The rule in the code now; sourced that it happened [MI], [Wk-CS] |
  | `lightCruiser` | `heavyCruiser` | 0.25 | The rule in the code now |
  | `destroyer` | `lightCruiser` | 0.25 | The rule in the code now |
  | `seaplaneTender`, `seaplaneCarrier` | `fleetCarrier` | 0.1 | Judgement |
  | `cargoShip`, `transport`, `tender`, `repairShip` | `transport` | 1 | Judgement: merchant hulls are one kind from the air |

  At each later pass while it still holds the force that near, each wrong entry comes right with chance `CORRECTED`
  0.1 (half are right within 35 minutes; judgement, set against Tone's 52). `HEAVIER` and `garbled` (`contacts.ts` 24
  to 35) go.
- **Count.** From the air the count where types are made out is `round(true × (0.8 + 0.4 × u))`, at least 1, the
  difference put on the most numerous type. Drawn once for a look. Judgement; the record has 10 for 9 [Nagumo] and
  9 for 5 [MI]. A count from a ship's lookouts stays exact.
- **Course and speed.** The reported course is the true one moved up to 20° either way and rounded to 10°; the
  speed the true one moved up to 5 knots either way and rounded to 5. Drawn at each report. Sourced that reports gave
  round figures (section 3.4); the sizes are judgement.
- **A bare report.** By night, or through a search radar (section 4.8), an aircraft makes a force out only as
  `detected`: a position and a guessed count, no types, no course. That is the Santa Cruz report of 01:11 [SC]. The
  carrier-battles rule that the staff orders no strike on such a report then bites as it did for Kinkaid.

The grade of a contact, by rule:

| Source and level | Grade |
| --- | --- |
| A ship's or base's own sight, `identified`; a sinking seen | `certain` |
| A ship's or base's own sight or radar, less than that; an aircraft's or coastwatcher's report with types | `probable` |
| An aircraft's bare report; a direction-finding fix; a radar heard; traffic analysis | `doubtful` |

Files: `intel/reports.ts` (new), `detect/contacts.ts`, `detect/messages.ts`, `air/types.ts`, `air/flights.ts` (a
landing delivers its `onReturn` reports), `state.ts`, `view.ts`.

### 4.3 Signals intelligence

`src/sim/intel/signals.ts`, driven by a new kind of data, one entry for each reader, kind of traffic and date
(`src/data/signals/`, section 5.1):

```ts
export const signalsSchema = z.strictObject({
  /** The side that reads. The traffic is the other side's. */
  reader: side,
  /** The fleet's own code, or the merchant ships'. */
  traffic: z.enum(['fleet', 'merchant']),
  /** The day this held from, until the next entry for the same reader and traffic. */
  from: date,
  /** The share of the messages sent that it copies at all, 0 to 1. */
  copied: z.number().min(0).max(1),
  /** The share of those copied whose text it reads, 0 to 1. 0: traffic analysis and direction finding only. */
  read: z.number().min(0).max(1),
  /** How long from a message's sending to its sense in the commander's hands, in hours: least and most. */
  hours: z.tuple([z.number().positive(), z.number().positive()]),
  /** Whether its large ships carry a unit that listens to the enemy's aircraft. */
  afloat: z.boolean(),
  ...sourced,
})
```

Five products.

**A. Decrypts of an operation.** The one-off warning folds into this. An **operation** begins when a task force of
four or more ships, or with any carrier or battleship, or carrying troops (`cargo` or `landing`), leaves a base. It
does not matter whether the staff or a player sent it, and no operation is named in the code: the trigger is in the
daily pass of `signals.ts`, which looks for forces under way that were in port the day before (it keeps their ids in
`state.sailed: Record<number, SimTime>`).

1. Sailing sends `OPERATION_MESSAGES` messages: `min(8, 2 + ceil(ships / 4))`. A force of 12 sends 5. Judgement.
2. Each is copied and read with chance `copied × read` of the reader's entry on the day. `k` is the number read, drawn
   message by message from the `signals` stream.
3. `k = 0`: nothing is read (product B may still notice it). `k = 1`: one of the three fields is learned, drawn
   evenly: the objective, the day or the forces. `k = 2`: two. `k ≥ 3`: all three.
4. The fields, each right or wrong as drawn:

   | Field | What it is | How it can be wrong | Standing |
   | --- | --- | --- | --- |
   | Objective | The base nearest the end of the force's route as it stood on sailing | 0.7 the right base; 0.2 unresolved, given as `near` (the objective's position moved up to 300 miles, radius 600); 0.1 a wrong base, the reader's own base nearest the right one | Judgement. Sourced that the objective was the hardest field ("AF") and that estimates named wrong places (section 3.1) |
   | Day | The day the force reaches it at its ordered speed | 0.5 right; else a day early or late, evenly | Judgement. Sourced: right to the day at Midway, "one indication points to 10 May" at the Coral Sea |
   | Forces | Counts of carriers (light and escort carriers counted as fleet carriers), battleships, heavy cruisers, light cruisers, destroyers and transports | Each count right with chance 0.5, else one more or one fewer, evenly, never below 0; a kind not present can so gain one | Judgement. Sourced: Kaga added at the Coral Sea, Zuikaku at Midway, Shoho taken for a fleet carrier |

5. The item arrives after a delay drawn evenly between the entry's `hours`, with `source: 'decrypt'`; grade `probable`
   with a named objective, `doubtful` without. The reader is told: "Signals intelligence: Japan is mounting an
   operation against Midway about 4 June, with 5 carriers and 2 battleships." A field not learned is left out of the
   words, not guessed.
6. Where the objective was learned, the staff is given it: `placeBySignals` with a group at the objective base (or
   at `near.position` with its `radiusNmi`), `due` the day read (or, where the day was not read, the day the item
   arrived), `types` the heavy ships read (carriers as `fleetCarrier`, battleships, heavy cruisers; none where the
   forces were not read), and `source: 'decrypt'`. The theatre-staff design's barrier forces and carriers answer a `signals` group as they would
   a contact (its section 3.6). An item with no objective places nothing: the player is told, and the staff has
   nothing to steer by.
7. A later item for the same force replaces the earlier one and its placement. The force changing its route at sea
   sends nothing: orders made at sea under radio silence are not read, so a player who sails for one place and turns
   for another is ahead of the enemy's codebreakers. Judgement, and how it was.

What this does to the warning it replaces, by arithmetic. On 26 May 1942 `copied × read` is 0.6 × 0.4 = 0.24 (the
only sourced pair). The staff's operation to draw the carriers out sails two forces, the landing force and the
carriers; say they are of 12 and 20 ships, so 5 and 7 messages. The chance that the objective is learned in some form
is 0.40 from the one and 0.54 from the other, so 0.72 from either, and 0.55 that one of them names the right base. The
present constant is 0.7. Before April 1942, at 0.6 × 0.1, the two figures are 0.23 and 0.16, against the present 0.2.
The two old constants come out of the two shares in the record and one judged number, the messages an operation sends.
After 27 May 1942 `read` is 0 and there is nothing, where the present rule goes on giving 0.7 for the rest of the war.

`state.drawOut` loses `known`, and `ai/theatre.ts` 526 to 528 lose the roll and the message. `ai/carriers.ts` 226
and 401, which read `state.drawOut.known`, read instead the side's own bases that a standing `signals` group with
`due` is placed at (`warnedBases(estimate, time)` in `intel/signals.ts`). The theatre-staff design's rule 3 no longer
reads `drawOut`: every such group now comes through `placeBySignals`. Those files are the theatre-staff and
fleet-level designs' (section 6). `WARNING_FROM`, `WARNING_CHANCE` and `WARNING_CHANCE_BEFORE` go.

**B. Traffic analysis.** For both sides, whatever `read` is.

- *An operation noticed.* Where an operation sends 5 messages or more and at least 3 are copied (drawn at `copied`
  alone), and no decrypt was made of it, the reader gets an `operation` item with `from` (the base it sailed from) and
  nothing else, `source: 'trafficAnalysis'`, grade `doubtful`, after 12 to 48 hours: "Traffic analysis: heavy traffic
  from Truk. A major movement is under way." Sourced that this was what Japan's monitors concluded of Pearl Harbor,
  and what the Allies had after 27 May [P2]; the numbers are judgement.
- *Placements.* Each seventh day, for each enemy base: each enemy carrier, battleship, battlecruiser and heavy cruiser
  lying there is heard with chance `copied`, and those heard are placed there by type (`placeBySignals`, `source:
  'trafficAnalysis'`, replacing the last such placement at that base). A ship at sea sends nothing and is not heard:
  the placement of the week before stands, for three weeks. That is the estimate of 2 June 1942, three divisions "in
  home waters" that were at sea, and it needs no rule of its own. A placement of nothing is not made: silence is not
  news.

**C. Direction finding.** For both sides. A force keeps radio silence until it has to speak. It **transmits** in any
hour in which it is in an engagement (`taskForce.battle` set), is under air attack (an enemy flight has an `attack`
on it), has been fired on by a submarine (`submarineAlert` within the hour), or is a submarine that has attacked
(`attackedAt` within the hour). The hourly pass of `signals.ts` works these out from the state; no other module calls
it.

- The listener's **stations** are its bases whose file has `directionFinder` and, until those are sourced, its fleet
  bases (section 5.4). A fix needs two within `DF_REACH_NMI` 3,000 of the transmitter.
- The fix is made with chance `copied`. Its error is geometry: with `d` the distance from the transmitter to the
  farther of the two stations and `x` the angle at which their bearings cross (the pair that crosses best is used),
  `radiusNmi = max(10, d × sin(DF_BEARING_ERROR) / max(0.26, sin x))`, with `DF_BEARING_ERROR` 3°. At 1,000 miles
  with a good cross that is 52 miles; with bearings crossing at 15° it is 200. The reported position is the truth
  moved up to that far on a random bearing.
- It arrives 1 to 3 hours later as a `fix` item, grade `doubtful`, unless the listener already holds a contact on
  that force: "Direction finding: a transmitter near 31°N 179°E, good to 60 miles, at 14:10."
- 3° and 3,000 miles are judgement: no opened source gives a figure, only that distant fixes "were not particularly
  accurate" [Wk-DF] and that fixes were had at 355 miles and across the central Pacific [Wk-PS], [P2].

**D. Listening afloat.** When an aircraft's report on a force is filed (the first of a run), and that force has a
carrier or a battleship, and its side's entry has `afloat`, the force hears the report go out with chance
`HEARD_AFLOAT` 0.5 and its side is told at once: "Task Force 16: an enemy aircraft's contact report was heard. We
have been sighted." Sourced that the units were there and did this in three carriers of four [P2]; the chance is
judgement. It tells a force it is found when the snooper stood beyond its radar and its lookouts.

**E. The merchant code.** Where the reader's `merchant` entry has `read` above 0: a convoy the staff runs
(`taskForce.convoy`) or a force of merchant types alone sends 2 messages on sailing; one read gives a `convoy` item
(`from`, `to`, the day it sailed, its ships and speed) after the entry's `hours`, grade `probable`. The player sees
its route and where it should be now. Putting the staff's submarines on it is the submarine design's (section 6).

Constants:

| Name | Value | Standing |
| --- | --- | --- |
| `OPERATION_MESSAGES` | `min(8, 2 + ceil(ships / 4))` | Judgement |
| Objective right, unresolved, wrong | 0.7, 0.2, 0.1 | Judgement |
| Day right | 0.5 | Judgement |
| A count right | 0.5 | Judgement |
| Traffic analysis notices | 5 messages sent, 3 copied | Judgement |
| Placement every | 7 days | Judgement |
| `DF_BEARING_ERROR` | 3° | Judgement |
| `DF_REACH_NMI` | 3,000 | Judgement |
| `HEARD_AFLOAT` | 0.5 | Judgement |
| `copied`, `read`, `hours` | by date, in the data | Section 5.1 says which are sourced |

Files: `intel/signals.ts` (new), `step.ts` (the hourly and daily passes), `data/schema.ts`, `state.ts`,
`ai/theatre.ts` and `ai/carriers.ts` (the lines above).

### 4.4 Coastwatchers

A new kind of data, one file a station (`src/data/coastwatchers/`, section 5.2):

```ts
export const coastwatcherSchema = z.strictObject({
  /** The place, and the watcher where he is on record: "Malabita Hill (P. E. Mason)". */
  name: z.string().min(1),
  navy,
  /** On land. */
  position,
  /** How high the lookout stands above the sea, in metres. */
  heightM: z.number().positive(),
  /** The day it went on the air. It is not given a day it ends: the war decides that. */
  from: date,
  /** Whether there is country to hide in: a large, high island and not an atoll. */
  refuge: z.boolean(),
  ...sourced,
})
```

`state.coastwatchers: { id: string; lost?: SimTime; told?: true }[]`, one for each station whose day has come.

- **Whose it is.** A station serves the side its navy is on. All in the record are Allied; nothing in the code says
  so.
- **Ships.** In `observersOf` (`detect/contacts.ts`) each live station is an observer at its position with its height
  as `lookoutM` and no radar. What it sees goes by the same sighting rule as a ship's lookout, held to `classified` at
  best (watchers reported numbers and types, not names), and is filed as a report with source `coastwatcher`.
- **Aircraft.** In the watch for aircraft (`allWatchers`, `air/direction.ts`) each live station is a watcher with no
  radar that finds enemy flights of 6 or more within `COASTWATCH_AIR_NMI` 25 by day, and any within the lookouts' 12;
  at night the lookouts' 3. It files a report with `flightId`, `aircraft` (the count as `foundBy` guesses it), the
  flight's heading and where it was. When that arrives the flight is marked found as of the time it was seen
  (`flight.detected = report.made`, not the time of arrival), and the side is told with a message of the new kind
  `coastwatcherReport`: "Malabita Hill: 27 aircraft heading south-east at 10:20." The chart follows a found raid for
  15 minutes after it was last found, so a report that took longer than that shows nothing moving: the player has
  the message, with where the raid was, and must reckon it on. The air staff scrambles against a found raid within
  300 miles (`CAP_THREAT_NMI`), so a base two hours down the track gets its two hours. 25 miles is judgement: a
  formation is heard and seen further than one aircraft.
- **A harbour overlooked.** Each day at local noon, a live station that has an enemy base within its sight by the
  day's light and weather (the range at which its lookout would make out a battleship there) counts the carriers,
  battleships, battlecruisers and heavy cruisers lying at it, and after its delay they are placed there
  (`placeBySignals`, `source: 'coastwatcher'`, replacing its last count). A count of none removes its last.
  Judgement: the record read has watchers reporting ships' movements (section 3.3), not counts of a harbour.
- **A field overlooked.** A raid found by a station within 30 miles of an enemy field or seaplane anchorage is put
  down to that field in the estimate (`estimate.fields[base]`), as the theatre-staff design puts down a raid on the
  side's own ships or bases.
- **Loss.** Each day a station is **in enemy country** if the nearest base within `HUNTED_NMI` 60 is the enemy's and
  has a garrison. There it is lost with a daily chance: `HUNTED_REFUGE` 1/450 where it has refuge, `HUNTED_OPEN` 1/30
  where it has none. A lost station reports nothing more. Its side is told three days later, when its silence is
  noticed: "Nothing has been heard from Tabar Island since the 14th." Standing: sourced that stations in enemy
  country were hunted and that those on atolls were taken within weeks while Mason and Read lasted over a year
  (section 3.3); the two rates are judgement from those cases (the date Japan occupied Bougainville is from memory).
  A station's own side taking the island back takes it out of enemy country.
- A station is drawn on its own side's chart as a small mark while it is alive, and never on the enemy's.

Files: `intel/coastwatchers.ts` (new), `detect/contacts.ts`, `air/direction.ts`, `detect/messages.ts`,
`data/schema.ts`, `state.ts`, `view.ts`, `step.ts` (the daily pass).

### 4.5 Claims: one more way a claim is struck

Claims are the theatre-staff design's (`detect/claims.ts`): what makes one, the hits a staff holds enough to sink each
type, and the three things that strike one (a sighting, the count, the player). Nothing of that is defined again
here. Two things in this design bear on it.

**Wrong types make wrong claims.** That design claims a ship as the type the contact took her for. With section 4.2
a contact from the air has a cruiser as a battleship one time in four and an oiler as a carrier one in ten, where
today's rule never does the second. The claims it draws from them need no further rule.

**Signals strike or bear out a claim.** In the weekly pass of `intel/signals.ts`, for each standing claim of the side
with grounds `claimed`, made more than seven days ago: where the side's `fleet` entry has `read` above 0, it learns
what became of the ship with chance `1 − (1 − copied × read)³`. Three messages bear on a ship lost or brought in for
repair; that is judgement. Then:

- if the ship the claim was truly made on is sunk, its `grounds` become `signals`: it is borne out, and the count
  strikes it last, as it does one that was seen;
- if she is afloat, it is struck, `struck: 'signals'`, and the side is told with the kind `enemyShipSunk`, as that
  design tells of a claim struck by a sighting: "Signals intelligence: the carrier claimed sunk off Santa Cruz on 26
  October is afloat."

For this the claim must remember its ship: `claim()` is passed the true id of the ship attacked and keeps it in a
field the view never carries (`of?: string`), beside the `shipId` it shows only where the contact had her
identified. That is the last of the additions asked of that design.

At `copied × read` of 0.24 a claim is settled with chance 0.56 a week; at 0, never. So the Allies' picture of
Japan's fleet is put right within weeks whenever the code is being read, and Japan's of the Allies' never is, except
by a ship it thought sunk being seen again. No number says one side is more credulous than the other. The record:
Japan believed two carriers sunk at the Coral Sea and three at Santa Cruz, and most of the Third Fleet off Formosa
(section 3.5, and the theatre-staff design's 2.2).

Not built: more false hits claimed by green crews, or in the dark. The air model's one figure (0.09 for each aircraft
attacking, `air/strike.ts` 48) stands for every crew by day and night (section 11).

Files: `intel/signals.ts`; `detect/claims.ts` and `ai/estimate.ts` (the theatre-staff design's, for the additions).

### 4.6 Radar against aircraft: lobes, the horizon and fades

To be built after the carrier-battles build is merged; file and function names are its.

The air-search sets of the war worked on wavelengths of a metre or two, and the sea reflected them. The direct and
the reflected ray made a fan of lobes: an aircraft in a lobe was seen at up to twice the set's plain range, one
between lobes not at all, and one low on the water lay under the lowest lobe. That is physics, not opinion, and it
gives fades, the gap low down, the horizon and height by fade chart with no chance invented for any of them.

`src/sim/air/lobes.ts` (new):

```ts
export interface Aerial { waveCm: number; heightFt: number }
const EARTH_NMI = 3440.065 * 4 / 3   // the earth's radius, taken a third larger for the bending of radio waves
const FEET_PER_NMI = 6076.12
const LOBED_FROM_CM = 30             // shorter waves than this make lobes too fine to matter

/** Whether a set holds aircraft at a height and a range. `freeNmi`: its listed range on them. */
export function holds(aerial: Aerial, freeNmi: number, rangeNmi: number, altitudeFt: number): boolean {
  const up = (altitudeFt - aerial.heightFt) / FEET_PER_NMI - rangeNmi ** 2 / (2 * EARTH_NMI)
  const elevation = Math.atan2(up, rangeNmi)
  if (elevation <= 0) return false
  if (aerial.waveCm < LOBED_FROM_CM) return rangeNmi <= freeNmi
  const factor = 2 * Math.abs(Math.sin((2 * Math.PI * aerial.heightFt * 0.3048 * Math.sin(elevation)) / (aerial.waveCm / 100)))
  return rangeNmi <= freeNmi * factor
}

/** The elevation of aircraft from an aerial, in degrees; for a height finder's rule. */
export function elevationDegrees(aerial: Aerial, rangeNmi: number, altitudeFt: number): number
```

The listed range is the `airRangeNmi` in the set's file, and for six aircraft or more the new `airGroupRangeNmi`
where the file has one, else `airRangeNmi × FORMATION_RADAR` (1.4, as now).

What the function gives for a CXAM (1.5 m, aerial at 130 feet, 50 miles listed, so 70 on a formation), worked by
arithmetic for this document. Ranges in miles at which a formation is held as it comes in:

| Height | Held | Against the record |
| --- | --- | --- |
| 200 feet | from 8 in | Under the lobes: lookouts see it first |
| 1,000 feet | from 30 in | |
| 5,000 feet | 72 to 38, 33 to 21, 19 in | |
| 10,000 feet | 101 to 70, 58 to 41, 37 to 28, then nearly unbroken | Midway's set: 93 miles at "about 10,000 feet" [MI] |
| 12,000 feet | 110 to 82, 66 to 48, 43 to 34, 31 to 26, then nearly unbroken | Eastern Solomons: found at 88, lost at once, back at 44 [ES]. The function has it back from 66 to 48 as well, which the ship did not |
| 17,000 feet | 130 to 110, 85 to 66, 59 to 47, 43 to 36, then nearly unbroken | Saratoga's set: held at 112, lost at 103. Coral Sea: found at 68. Santa Cruz: first contact at 45 [ES], [CS], [SC] |
| 20,000 feet | 138 to 127, 96 to 77, 67 to 55, 50 to 42, then broken to 12 | "Visible only a small portion of the time" [R8A] |

For an SK (87 miles in its file) a formation at 17,000 feet is held from 143 miles: the Philippine Sea's raids were
found at 150 [Wk-PS]. The existing constants (the listed ranges and 1.4) are unchanged, and the fades fall where the
narratives put them. Where the fades fall hardly moves with the listed range (with 43 miles for the CXAM in place of
50, the 12,000-foot bands are 106 to 84, 65 to 48 and 43 to 34): the aerial's height and the wavelength set them, and
both are data (section 5.3).

**The watch.** A `Watcher` (`air/direction.ts`) gains `sets`: every working air-search set in the force or at the
base, each with its listed ranges and its `Aerial`. A set is working if its ship's radar is not knocked out by
damage (`condition().radar`, as the gunnery already asks, `combat/engagement.ts` 313), and the force is not keeping
radar silence (section 4.8). In `detectFlights` the test `nmi <= radar` becomes: some set of the watcher `holds` some
level of the flight (`levelsOf` for a strike, `altitudeOf` for any other flight). The lookouts' rule beside it is
untouched. The coarse gate ahead of it (2.5° of latitude) widens to 3.5°, the horizon of an aircraft at 25,000 feet.

**The plot.** `Flight` gains what each enemy watcher's radar has made of it:

```ts
plots?: Plot[]

export interface Plot {
  /** Whose: a task force's or a base's. */
  taskForceId?: number
  baseId?: string
  /** When first held, when last, and whether at the last pass. */
  since: SimTime
  last: SimTime
  held: boolean
  /** Times the echo has faded or come back beyond 20 miles. */
  changes: number
  /** The height the plot gives, and when it first gave one. */
  height?: { feet: number; at: SimTime }
}
```

At each pass (every 300 seconds, as now) each watcher with a set updates its plot of each enemy flight inside the
gate: `held` as `holds` says; `changes` up by one where `held` has changed and the range is over 20 miles. A flight
held is found (`foundBy`), as now. Nothing else reads `held`: a raid that fades stays known to have been found
(`flight.detected`), and the view goes on showing it for 15 minutes after it was last held (`RAID_SHOWN_SECONDS`,
`view.ts`), then drops it from the chart until it comes back. The Eastern Solomons raid was off the screen for 17.

**Height.** A plot gets a height in one of two ways:

- *By fade chart*, where the watcher's navy's practice has `fadeCharts` (section 4.7): once `changes` is 2 or more.
  `feet` is the true height of the level with most aircraft among those the set has held, moved up to
  `FADE_HEIGHT_ERROR_FT` 2,000 either way and rounded to 1,000. The method, the two fades and the 20 miles are sourced
  [R8A], [FTP217]; 2,000 is judgement (the same handbook wants 2,000 feet of advantage in hand).
- *By a height finder*, where the watcher has a working set of role `heightFinder` that holds the flight (a
  centimetre set: no lobes) and the flight's elevation from it is at least 2.5°: at once. `feet` is the true height
  moved up to `rangeNmi × 6,076 × tan(elevationErrorDeg)` either way: with the SM's ⅓° that is 35 feet a mile, 1,400
  feet at 40 miles. Sourced [FTP217].

A height once given is kept; a height finder's replaces a fade chart's.

| Name | Value | Standing |
| --- | --- | --- |
| The lobe formula, the 4/3 earth | | Physics; not from an opened source |
| `LOBED_FROM_CM` | 30 | Judgement |
| `FORMATION_RADAR` | 1.4 | In the code now; fits the record above |
| Changes for a height | 2, beyond 20 miles | Sourced [R8A] |
| `FADE_HEIGHT_ERROR_FT` | 2,000 | Judgement |
| A height finder's error and its 2.5° | from the set's file | Sourced [FTP217] |
| `AERIAL_FT` by ship type | carriers and battleships 130, heavy cruisers 110, light cruisers and small carriers 100, destroyers 90, others 70; a base 100 unless its file says | 130 is the handbook's figure for the CXAM [FTP217]; the rest judgement |

Files: `air/lobes.ts` (new), `air/direction.ts`, `air/staff.ts`, `air/types.ts`.

### 4.7 Fighter direction

The three stubs of `air/direction.ts` get bodies, and `intercept` (`air/attack.ts`) changes in four lines. Everything
a director can do is data, by navy and date: `airPractice` (the carrier-battles job's kind) gains one block, required
where `patrol.directed` is true:

```ts
direction: z.strictObject({
  /** Raids one director follows and sends fighters to at once. */
  raids: z.number().int().positive(),
  /** Fighters he keeps in hand on his radio channels at once. */
  fighters: z.number().int().positive(),
  /** Whether height is read off the fades of a search set. */
  fadeCharts: z.boolean(),
  /** Whether the navy's aircraft answer a radar's challenge, so its own are told from the enemy's on the plot. */
  identification: z.boolean(),
  /** Whether a force with no carrier in it carries a director: a radar picket. */
  pickets: z.boolean(),
  /** How far apart forces and bases share one plot, in miles. */
  plotNmi: z.number().positive(),
}).optional(),
```

**Who has a director.** A watcher has one where its navy's practice on the day has `patrol.directed` and a
`direction` block, it has a working air-search set, and it is a base or a force with a carrier in it, or, where
`pickets` is set, any force.

**His plot** is every enemy flight with a `Plot` held in the last 900 seconds by a watcher of his side within
`plotNmi` of him, in the order they were first held. Where his navy has no `identification`, his own side's flights
that are not patrols, are beyond the lookouts' 12 miles and are held by his sets stand on the plot too, in the same
order, until they come within sight. The first `raids` entries of the plot are **followed**; the rest are not. That is
Santa Cruz, where "our own attack groups confused the radar screen", and the Coral Sea, where fighters went out "to
investigate planes which proved to be friendly".

**His fighters in hand** are the patrols on station within `CAP_COVER_NMI` of him, taken in order of their ids while
their aircraft together are no more than `fighters`. A patrol that would take the count over is out of hand.

```ts
/** Whether a patrol is sent to a raid by a director: he has one, he is following the raid, and the patrol is in hand. */
export function directed(state: SimState, world: World, watcher: Watcher | undefined, patrol: Flight, raid: Flight): boolean
/** The height a director has for a raid he is following and when he had it: the earliest of the plots shared with him. */
export function raidHeight(state: SimState, world: World, watcher: Watcher | undefined, raid: Flight): { feet: number; at: SimTime } | undefined
/** The chance a patrol catches a snooper at a check: 0.2 where it is sent to her off a plot that holds her, else 0.08. */
export function snooperCaught(state: SimState, world: World, watcher: Watcher, patrol: Flight, snooper: Flight): number
```

`raidHeight` replaces `heightKnown`. `SHARED_PLOT_NMI` gives way to the practice's `plotNmi` in `watcherOver`.

**In `intercept`** (the lines of the carrier-battles build that set `sent`, `known` and `seen`):

- `sent = directed(state, world, watcher, patrol, raid)`.
- `height = sent && warned ? raidHeight(state, world, watcher, raid) : undefined`.
- Where there is a height the patrol is stacked for it: `from = placed(station, height.feet + ADVANTAGE_FT, climb,
  minutes since height.at)`, with `placed(from, to, climb, minutes) = to >= from ? min(to, from + climb × minutes) :
  to`. Without one, `from = station`.
- `seen` is the levels within sight of `from` (`seesLevel(from, level.altitudeFt)`). The `known ||` goes: knowing a
  raid is at 17,000 feet puts the fighters there, and does not show them the torpedo planes two miles under them.
  That was Midway, and Santa Cruz.
- `reach` and `otherRaids` take `from` where they took `station`.

So a director with a height meets the high level, where a patrol at 10,000 feet without one never saw it; a director
with one raid slot and two raids sends his fighters to the first, and the second is met only by what sees it; and
past his radio's count the rest of his fighters go for the low raid the ships are firing at, as the carrier-battles
build has undirected fighters do.

**Pickets.** No picket is a thing of its own. A force of destroyers the player or the staff stations up-threat finds
a raid sooner, and finds the low raid that comes in under the main body's lobes; what it finds is the side's, as any
found raid is. Where it lies within `plotNmi` its plot is the carriers' director's too: a second aerial at another
height fills the first's fades, and its height counts. From the day its navy's practice has `pickets` it directs the
patrol flown over it. What is not built is a patrol over a picket meeting a raid that is only passing (section 11).

**Japan** has no director on any date (`patrol.directed` false in the carrier-battles data). Its sets warn: a raid
found by a Type 21 or a Type 13 is a raid its fighters are warned of, and its decks can be cleared, and no more.

| Name | Value | Standing |
| --- | --- | --- |
| `ADVANTAGE_FT` | 2,000 | Sourced [R8A] |
| `SNOOPER_CAUGHT` | 0.08 | The carrier-battles build's, judgement, kept for a patrol not sent |
| `SNOOPER_DIRECTED` | 0.2 | Judgement. Eastern Solomons: three snoopers on the plot, one shot down 30 miles after she was found [ES] |
| `raids`, `fighters`, `plotNmi` and the three switches | by navy and date, in the data | Section 5.5 says which are sourced |

Files: `air/direction.ts`, `air/attack.ts`, `data/schema.ts`, `src/data/airPractice/`.

### 4.8 Radar on ships and in aircraft, and what hears it

**The set's file** (`data/schema.ts`, `sensorSchema`) becomes:

```ts
export const sensorSchema = z.strictObject({
  name: z.string().min(1),
  navy,
  kind: z.enum(['radar', 'receiver']),
  /** What a radar is chiefly for: `SENSOR_ROLES` gains `airborneSearch` and `heightFinder`, in name order. */
  role: z.enum(SENSOR_ROLES).optional(),
  from: date,
  /** A radar's wavelength, in centimetres. */
  waveCm: z.number().positive().optional(),
  /** Its range on a large ship; unset, it finds no ships. */
  surfaceRangeNmi: z.number().positive().optional(),
  /** On a surfaced submarine, for an aircraft's set. */
  submarineRangeNmi: z.number().positive().optional(),
  /** On one aircraft, and on a formation where the source gives both. */
  airRangeNmi: z.number().positive().optional(),
  airGroupRangeNmi: z.number().positive().optional(),
  /** A height finder's error in elevation, in degrees. */
  elevationErrorDeg: z.number().positive().optional(),
  /** A receiver: the wavelengths it hears, in centimetres, and how far. */
  hearsCm: z.tuple([z.number().positive(), z.number().positive()]).optional(),
  hearsNmi: z.number().positive().optional(),
  ...sourced,
})
```

The data check (`data/check.ts`) holds a radar to a `role`, a `waveCm` and at least one range, and a receiver to
`hearsCm`. With `surfaceRangeNmi` optional the Type 13 can have a file.

**A ship's sets, and the layout the ship-data job is asked to fill.** The list stays where it is, in the ship's own
file, one entry a set:

```json
"sensors": [
  { "sensor": "usn-cxam-1", "from": "1941-10-01", "fix": "recorded" },
  { "sensor": "usn-sg", "from": "1942-10-10", "fix": "recorded" },
  { "sensor": "usn-sk", "from": "1943-07-01", "fix": "rule" }
]
```

- `fix` is new and required: `recorded` where the day is from the ship's own record (her war diary, her yard period,
  a history of her that names the set and the month), `rule` where it is the class rule of `doc/data/sources.md`. It
  is the word the berths and `joins` already use for the same thing.
- A set taken out has `until`. A set replaced by a later mark is two entries. Two sets of one role may stand together
  (a carrier's SK and SC-2: "all carriers should have two long-range radars").
- A month known without a day is its first day; a refit known only by its yard period is the day the period ended.
  The file's `notes` say so, as Enterprise's do now.
- Entries in order of `from`, then of the set's id.
- The file's `sources` name the record for each `recorded` entry. The "UNSURE: her radar is fitted by rule" note goes
  from a file once every entry is `recorded`.
- The test (one rule, never a list): every entry's `from` is on or after the set's own `from` and the ship's
  `commissioned`; `until` is after `from`; no set is listed twice over the same days.

The rule-fitted entries stay as they are until the record replaces them, marked `rule`.

**What reads them.** `radarOf` (`detect/contacts.ts` 86): the best `surfaceRangeNmi` of a ship's working sets, as
now. The watch for aircraft: sets of role `airSearch` or `heightFinder` only, so the FD fire-control set is no longer
an air-warning set (cause 7). In `sight()` (`contacts.ts` 180) a ship's radar no longer finds a force with land close
behind it: `landBehind` and `LAND_BLINDS` (`combat/engagement.ts` 282 to 296) are exported and used there as the
gunnery uses them.

**Aircraft.** An aircraft type's file gains `radar: { sensor, from }`: the set the type carried and the day it began
to (an aircraft mark that differs only in its radar is the same file). A flight any of whose aircraft carry a set in
service finds ships by it as well as by eye: in `sight()` and where a flight looks for its target (`air/flights.ts`
302), within `radarRangeNmi(set.surfaceRangeNmi, type)` (`detect/sighting.ts` 133, the scaling by size a ship's set
uses) of the largest type present, by day or night, in any weather. What it finds by radar alone is `detected`: a
position and a guessed count. Against a surfaced submarine the range is `submarineRangeNmi`. This is what makes a
night search worth flying: by eye an aircraft sees ships at 1.5 to 4 miles in the dark (`air/flights.ts` 82), by ASB
at 25.

**Receivers.** A ship's `sensors` may list a set of `kind: 'receiver'`, and an aircraft type's file may have
`receiver: { sensor, from }`. In `sight()`, an observer with a receiver in service hears a force that **radiates**: it
has a working radar whose `waveCm` lies in the receiver's `hearsCm`, and is not keeping radar silence. It is heard
within the lesser of `hearsNmi` and the radio horizon between the two aerials, `1.23 × (√feet + √feet)` miles (for an
aircraft, its height): 26 miles between two mastheads, 100 from an aircraft at 5,000 feet. A force heard and not
otherwise seen is a contact at `detected`, source `receiver`, reported on its true bearing (within 5°) at
three-quarters of the horizon range, with `errorNmi` the horizon range: the bearing is known and the distance is not.
A centimetre set (SG, SM) is not heard by a receiver of 75 to 400 cm. Sourced that the receivers existed, their band
and their date [CF], and that Japanese ships heard Allied radar before they were seen [Wk-Kol]; the horizon rule is
physics.

**Radar silence.** `BattleOrders` (`unit/taskForce.ts`) gains `radarSilent?: boolean`, set through `SetBattleOrders`
like `lights` and `smoke`. A silent force's sets find nothing and are not heard; they come on by themselves when it
is in an engagement. The staff's forces never keep it (section 11).

Files: `data/schema.ts`, `data/check.ts`, `detect/contacts.ts`, `combat/engagement.ts`, `air/flights.ts`,
`unit/taskForce.ts`, `command.ts`, the files under `src/data/sensors/`, `src/data/ships/` and `src/data/aircraft/`.

### 4.9 What the player sees

Everything is through the side's view. Nothing shown is worked out from the truth except by the rules above.

**Every report says where it came from, when, and how sure.** A message about a contact, a raid or an item carries
`source`, `asOf`, `grade` and `errorNmi`, and reads: "Aircraft report, probable: 2 carriers, 4 cruisers, 6 destroyers,
course 150°, 20 knots, good to 25 miles. Sighted 07:28, received 08:00." The words for the grades are "Certain",
"Probable" and "Doubtful" (`GRADE_LABELS` in `src/ui/intel/describe.ts`, beside `LEVEL_LABELS`), and for the sources
"Aircraft", "Coastwatcher", "Decrypt", "Direction finding", "Radar", "Radar heard", "Ship", "Submarine", "Traffic
analysis". The view carries the estimate's `items` with their `taskForceId` stripped.

**The contact panel** (`src/ui/panels/ContactPanel.tsx`) keeps its rows and gains three: "Source", "Received" under
"Reported at", and "Position good to" in miles. "Course" and "Speed" show the reported figures and, where the
carrier-battles build has a track made good, that beside them.

**The chart** (the globe first, then Mercator):

- A contact not held has a circle round its reckoned position: `errorNmi` and the miles it could have steamed since
  at 30 knots. This is the "uncertainty circle" `doc/interface.md` lists as not yet built. A held contact reported from the air shows its `errorNmi` as a thin ring.
- A `fix` is a broken circle of its radius with the hour beside it, for a day.
- An `operation` item with an objective marks that base with a small flag and the day; one with `near` draws the
  broken circle of its radius. A `convoy` item draws its route as a thin line with a mark where it should be now.
- A live coastwatcher station is a small mark, own side only.
- A raid that has faded from the radar is drawn where it was last found, with its heading and count, for the 15
  minutes any found raid shows, and then goes. A coastwatcher's raid is a mark where he saw it, with its count,
  heading and hour, from his message.

**The intelligence panel** (`src/ui/panels/IntelligencePanel.tsx`) keeps its frame and its three tiles and gains three
tabs, in words, under them: "Contacts" (what it shows now), "Enemy fleet" and "Signals". The tiles and the tabs do
not move when a tab is chosen.

- *Enemy fleet.* The theatre-staff design's section "The enemy's fleet, as believed", as its 3.13 has it: the line
  for each type, the claims under it, and its Strike out and Restore buttons. This design changes two things in what
  it says. A group placed by signals names its source and its day ("2 at Truk, by traffic analysis, 14 May"; "4
  expected off Midway on 4 June, by decrypt"). A claim struck or borne out by signals says so.
- *Signals.* The items, newest first, each with its source, grade and age, in the words of its message. A row goes to
  its place on the chart.

**The raid on the plot.** `RaidView` (`view.ts`) gains `heightFt?` (the plot's height, where the side has one) and
`followed?` (whether its director is following it). The air panel's line for a raid says "height not known" or "about
12,000 feet", as the carrier-battles design asked, and "not followed: the director's plot is full" where that is so.

**Alerts.** The new message kind `coastwatcherReport` and the existing `signalsIntelligence` are the two kinds
`doc/interface.md` already lists under "Intelligence". Both go in the group `contacts` (`GROUP_OF`).

Files: `view.ts`, `src/ui/intel/describe.ts`, `src/ui/panels/IntelligencePanel.tsx`, `ContactPanel.tsx`,
`BattleOrders.tsx`, the chart's layers under `src/ui/` that draw contacts and raids.

## 5. Data to add

Every file names its sources, as the rest do. Where a figure below is marked "from memory" the file's `notes` must say
"UNSURE: from memory, not from an opened source" until someone opens one.

### 5.1 `src/data/signals/`: what each side reads, by date

One file an entry, named `<reader>-<traffic>-<date>.json`. The test: for each reader and kind of traffic there is an
entry on or before the first scenario's first day, and no two share a day.

| File | `copied` | `read` | `hours` | `afloat` | Standing |
| --- | --- | --- | --- | --- | --- |
| `allies-fleet-1941-12-08` | 0.6 | 0.1 | 48, 240 | false | `read` sourced ("not more than perhaps 10 per cent") [Wk-JNC]; `copied` is Nimitz's figure of May 1942 carried back; `hours` judgement |
| `allies-fleet-1942-03-01` | 0.6 | 0.2 | 24, 120 | true | "About one in five" by April [Wk-JNC]; the day and `hours` are judgement. Units afloat: sourced for Lexington, Yorktown and Enterprise by May [P2], the day from memory |
| `allies-fleet-1942-04-15` | 0.6 | 0.4 | 6, 72 | true | Sourced: 40 per cent of 60 per cent [P2]; six hours [P1]. 72 is judgement |
| `allies-fleet-1942-05-28` | 0.6 | 0 | 6, 72 | true | Sourced: "unreadable... almost all messages" [P2]. Its notes record the further changes of 15 August and 1 October 1942 [P2] |
| `allies-fleet-1942-11-01` | 0.6 | 0.2 | 12, 72 | true | **From memory, not opened**: that the code was being read again in part by late 1942. Section 12, call 3 |
| `allies-fleet-1943-04-15` | 0.6 | 0.4 | 6, 36 | true | Sourced that "large portions had been recovered" two weeks after 1 April and a message was read within a day [Wk-JNC], [Wk-Ven]; 0.4 is the figure of May 1942 carried forward |
| `allies-merchant-1941-12-08` | 0.6 | 0 | 6, 24 | false | The older merchant code was read before the war and replaced in 1941 [Wk-JNC] |
| `allies-merchant-1943-01-01` | 0.6 | 0.9 | 6, 24 | false | Sourced that every message was being broken as received by November 1942 and that the submarines had it from January 1943 [Wk-JNC], [Wk-Sub]; the shares are judgement |
| `japan-fleet-1941-12-08` | 0.5 | 0 | 12, 48 | true | Sourced that Japan had traffic analysis and a unit in the fleet flagship [P2]. `read` 0 is from memory: nothing opened says Japan read an American naval cipher. `copied` is judgement |
| `japan-merchant-1941-12-08` | 0.5 | 0 | 12, 48 | false | As above |

Nothing after April 1943 is sourced. The last entry stands to the war's end until someone opens a history of the
later years; the builder is not to add entries for 1944 and 1945 from memory.

### 5.2 `src/data/coastwatchers/`: the stations

One file a station. The names and places are sourced; almost no dates are. The builder opens a source for each day a
station went on the air (Feldt's "The Coast Watchers" and the Australian War Memorial's pages are the places to look;
neither was opened) or gives the day as judgement and says so in the file.

| Station | Watcher | `refuge` | Sourced |
| --- | --- | --- | --- |
| Tabar Island | C. L. Page | false | The place, and that he was taken after about five months [WHN] |
| Malabita Hill, Bougainville, over Buin | P. E. Mason | true | The place and what he sent [WHN], [NHSA] |
| Porapora, Bougainville, over the Buka Passage | W. J. Read | true | The same |
| Gold Ridge, Guadalcanal | Hay | true | The place [WHN] |
| Aola, Guadalcanal | M. Clemens | true | The place [WHN] |
| Segi, New Georgia | D. G. Kennedy | true | The place; on the air in early August 1942 [WHN], [NHSA] |
| Malaita, Santa Isabel, San Cristobal, Savo, Vella Lavella, Choiseul, Kolombangara, the Russells, Rendova | Named in part | true, but Savo and the Russells false | That each had a station [WHN] |
| The Gilberts (the atolls the 17 were taken from), the Ellice Islands, Tokelau, Fanning | New Zealand's | false | That they had stations, and the Gilberts' fate [Wk-Coast] |
| Samoa, the Cooks, Tonga, Fiji; New Caledonia (French, 33 by 1943) | | true | That they had stations [Wk-Coast]. Add only those that overlook a base in the game |

`heightM` is 300 for a hill station (Malabita Hill, Porapora, Gold Ridge) and 20 for one on a shore or an atoll,
unless a source gives the height: judgement. The test checks that a station's `position` is on land by the land mask
and that its navy is one of the game's.

### 5.3 `src/data/sensors/`: the sets

- **Every existing radar file gains `waveCm`**, read from the handbook's entry for the set [FTP217] or Favorite's table
  [CF] (section 3.9). The British and German sets' are to be looked up by the builder.
- **The handbook's miles.** The existing files took the handbook's 30 and 100 miles for the SC and SK as statute (26
  and 87 in the files) and left the CXAM's 50 as it was. The builder reads which the handbook means and makes the
  three agree. Section 4.6 shows the fades do not turn on it.
- **`ijn-type-21`** gains `airGroupRangeNmi` 54 (100 km) [CF]. Its `from` in the file is 1 May 1942; Favorite has it
  first in Ise in April 1942.
- New files, each with only what the source gives:

| File | `kind`, `role` | Figures | Source |
| --- | --- | --- | --- |
| `ijn-type-13` | radar, `airSearch` | `airRangeNmi` 27 (50 km), `airGroupRangeNmi` 54 (100 km), `waveCm` 200, from March 1943; no range on ships | [CF] |
| `ijn-e-27` | receiver | `hearsCm` 75 to 400, `hearsNmi` 162 (300 km), from April 1944; the notes give Kolombangara, July 1943 | [CF], [Wk-Kol] |
| `usn-sm` | radar, `heightFinder` | `airRangeNmi` 35, `elevationErrorDeg` 0.33, from the "latter part of 1943" (1 October 1943, the day judgement) | [FTP217] |
| `usn-sc-2` | radar, `airSearch` | `airRangeNmi` 75 by the handbook's miles | [FTP217] |
| `usn-asb` | radar, `airborneSearch` | `surfaceRangeNmi` 25, `submarineRangeNmi` 8 | [FTP217] |
| `usn-asg` | radar, `airborneSearch` | 40 and 18 | [FTP217] |
| `usn-asd` | radar, `airborneSearch` | 27 and 16 | [FTP217] |
| `usn-ash` | radar, `airborneSearch` | 30 on a ship | [FTP217] |

- Not to be written until a source gives the missing figure: the H-6 (its range on ships), the FT-B and FT-C (their
  band), the SP height finder, the British height finder (Type 277), the SCR-270 and SCR-268 ashore.
- Which aircraft types carried which set, and from when, goes in each type's file as `radar`: the handbook names the
  SBD, TBF, SB2C and PBY-5 for the ASB [FTP217] and Favorite the H8K and G4M2 for the H-6 [CF]; the days are for the
  aircraft-data job to source.

### 5.4 Bases

Asked of the bases design and the base-data job (section 6):

- `airWarning` gains two optional fields: `sensor` (the set's id, where it is known) and `heightFt` (the aerial's
  height above the sea). Without them a base's set is taken as a 1.5 m set 100 feet up: judgement.
- A new optional field `directionFinder: { from: date, until?: date }` on a base that had a station. Sourced so far:
  Dutch Harbor; Midway from 4 June 1942, a temporary one; Melbourne, a plotting centre [P1], [P2]. Until the rest are
  sourced the rule in section 4.3 stands in: a side's fleet bases are its stations.
- More bases had air-warning sets than the five that have one now. Each is a fact to source, not a rule to write.

### 5.5 `src/data/airPractice/`: the director, by navy and date

The `direction` block for each entry the carrier-battles build has, and four new entries. A new entry carries every
other figure forward from the entry before it, as that job's own later entries do.

| Entry | `raids` | `fighters` | `fadeCharts` | `identification` | `pickets` | `plotNmi` | Standing |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `unitedStates-1941` | 1 | 24 | false | false | false | 25 | Sourced: one director for two carriers, 17 fighters, height "not determined", fighters with no identification [CS]. 25 is the carrier-battles build's. 24 is judgement |
| `unitedStates-1942-06`, `-08` | 1 | 24 | true | false | false | 25 | Sourced: heights given at Midway, Eastern Solomons and Santa Cruz; "a single enemy raid"; own groups confusing the screen in October; 38 to 53 fighters jamming one circuit [MI], [ES], [SC]. 24 is judgement, under the 38 that jammed |
| `unitedStates-1943-01` (new) | 2 | 32 | true | true | false | 25 | Sourced that the combat information centre came in through 1943 [Wk-CIC]. The numbers are judgement; the day of `identification` is from memory |
| `unitedStates-1943-11` (new) | 3 | 48 | true | true | false | 40 | Judgement; the day is the Gilberts, where night interception was first flown [Wk-OH] |
| `unitedStates-1944-06` (new) | 4 | 64 | true | true | true | 60 | Sourced that pickets handled air control by the Philippine Sea and that four raids in a day were each met 50 to 70 miles out [Wk-CIC], [Wk-PS]. The numbers are judgement |
| `britain-1941` | 1 | 24 | true | false | false | 25 | A placeholder like the entry it joins: nothing on British practice of 1941 was opened |
| `britain-1942-09` (new) | 2 | 32 | true | true | false | 25 | Sourced: Victorious's aircraft direction room, September 1942, and her "superior fighter control" in mid-1943 [Wk-Vic]. The numbers are judgement |
| `japan-1941`, `japan-1943` | no block | | | | | | `patrol.directed` is false |

`raids` and `fighters` are the two numbers in this design with least under them. Section 9 says what to measure to
set them, and they are data so that a source, when one is opened, changes a file and no code.

## 6. Seams, files changed, and who owns them

**New files, this design's:** `src/sim/intel/sources.ts`, `reports.ts`, `signals.ts`, `coastwatchers.ts`, their
tests; `src/sim/air/lobes.ts`; `src/data/signals/`, `src/data/coastwatchers/`; `doc/simulation/intelligence.md` (the
as-built page the builder writes, step by step).

**Changed, this design's subject:** `src/sim/detect/contacts.ts`, `detect/messages.ts`, `src/ui/intel/describe.ts`,
`src/ui/panels/ContactPanel.tsx`; `doc/simulation/detection.md`, `doc/interface.md` and `doc/data/sources.md`
("Radar") brought up to date as each step lands.

**Changed, and another's:**

| File | What changes | Whose |
| --- | --- | --- |
| `src/sim/ai/estimate.ts`, `detect/claims.ts` | The additions of sections 4.1 and 4.5: four fields on `PlacedGroup`, `Estimate.placed` and `Estimate.items`, a member each on `Claim.grounds` and `Claim.struck`, `Claim.of`, and rule 3 reading `placed` | Theatre-staff |
| `src/sim/ai/theatre.ts` 116 to 118, 526 to 528; `ai/carriers.ts` 65, 226, 401 | `drawOut.known` and its roll go; the carriers read `warnedBases()` | Theatre-staff and fleet-level |
| `src/ui/panels/IntelligencePanel.tsx` | Theatre-staff adds its section; this design puts the panel's parts under three tabs and adds the "Signals" list | Shared: theatre-staff's step 2 first |
| `src/sim/air/direction.ts`, `air/attack.ts` (`intercept`), `air/staff.ts` (`detectFlights`), `air/types.ts`, `air/flights.ts`, `src/data/airPractice/` | Sections 4.2, 4.6, 4.7 and 4.8 | Carrier-battles. It left `direction.ts` as the seam for this; steps 5 and 6 wait for its merge |
| `src/sim/combat/engagement.ts` | `landBehind` and `LAND_BLINDS` exported | Surface battles (merged) |
| `src/sim/data/schema.ts`, `data/check.ts`, `src/data/gameData.d.ts`, `vite.config.ts` | Two new kinds; the set's, the ship's, the aircraft's and the base's new fields. `DATA_KINDS` keeps name order | Shared; one member a line |
| `src/data/ships/` (`sensors[].fix`, real dates), `src/data/aircraft/` (`radar`, `receiver`), `src/data/bases/` | Section 5 | Ship-data, aircraft-data, base-data jobs |
| `src/sim/state.ts`, `view.ts`, `step.ts`, `command.ts`, `unit/taskForce.ts` | `reports`, `sailed`, `coastwatchers`; the view of them; the passes; `radarSilent` | Shared. `STATE_FORMAT` goes up by one in each step that changes the state's shape; the coordinator settles the number at each merge |

**What this design needs of the others, and gives them.**

- *Theatre-staff.* Its estimate is the one structure. This design needs its step 2 (the estimate, `claim()`, the
  panel's section) built before this design's step 2, and the additions of sections 4.1 and 4.5 made in that build or
  at the start of this one. They are: `PlacedGroup.id`, `source`, `due`, `radiusNmi`; `Estimate.placed` and
  `Estimate.items`; rule 3 of "Where they are" reading `placed`, with its standing time and its cap; `'signals'` in
  `Claim.grounds` and in `Claim.struck`; `Claim.of`. Its offer that `estimate.fields` and `estimate.garrisons` "may be
  set the same way" is taken for `fields` (section 4.4) and not for `garrisons`: nothing here counts men. If it comes
  to plan an operation days before the ships sail, it should start the operation's traffic then, by calling the
  function in `signals.ts` that the daily pass calls on sailing.
- *Fleet-level.* The three lines of `ai/carriers.ts`, and the theatre-staff design's note that its `carrierAircraft()`
  should read the estimate.
- *Submarine design.* To put the staff's boats on a `convoy` item's route, and to say when a boat reports what she
  sights (a report of source `submarine` can be filed with whatever delay it decides; until then a boat's sighting is
  her side's at once, as now). An aircraft's range on a surfaced boat is in the set's file (`submarineRangeNmi`); the
  rule for boats caught on the surface by it is the submarine design's.
- *Kamikaze design.* Nothing is needed of it. It gets: low flyers under the lobes (a raid at 200 feet is found by
  radar at 8 miles); the director's `raids` count, which many small raids overrun; pickets as forces with a director
  from the `pickets` day. It will want a picket's patrol to meet a raid that is only passing, which is not built
  here (section 11): that one is its to take.
- *Bases design and base-data.* Section 5.4.
- *Ship-data.* The layout of section 4.8, and the sets by ship: above all the first air-search set of each Japanese
  carrier and battleship (Shokaku's Type 21 is September 1942 by [Wk-Sho], against April 1943 by the rule), the Type
  13 and the E-27 where a ship's record names them, and the SK and SM of each American carrier.
- *Damage design.* Nothing new: `condition().radar` is read as it is.
- *Carrier-battles.* That `levelsOf`, `altitudeOf`, `seesLevel`, `reach`, `commit`, `watcherOver`, `foundBy` and
  `allWatchers` keep their meaning. The edit to `intercept` is the five lines of section 4.7. Its track made good
  (`fix`, `madeGood`) is to be reckoned from each report's `made` time (section 4.2).

## 7. Build steps

Each leaves the game playable and its tests green.

1. **Reports in transit.** `intel/sources.ts`, `intel/reports.ts`; `take()` in `detect/contacts.ts`; the delays; the
   navigation error, the type table, the count, the course and speed; `Contact.source`, `errorNmi`, `received`; the
   messages' new fields and words; the contact panel's rows; the circle on the chart. `STATE_FORMAT` up. After the
   carrier-battles merge, since both change `detect/contacts.ts` and `air/flights.ts`.
2. **Signals intelligence.** The `signals` kind and its files; operations on sailing; traffic analysis (noticing, and
   placements); direction finding; listening afloat; the merchant code's `convoy` items; the feeds to the estimate
   and the additions to it; `drawOut.known` gone; the claims' signals rule; the panel's tabs and its "Signals" list;
   the chart's marks. `STATE_FORMAT` up. After the theatre-staff design's step 2.
3. **Coastwatchers.** The kind and its files; stations as observers of ships and watchers of aircraft; harbours and
   fields overlooked; the loss rule; the message kind; the chart's mark. `STATE_FORMAT` up. After step 1; the two
   feeds to the estimate after step 2.
4. **The sets' data.** The schema of section 4.8; `waveCm` on every radar file; the Type 13 and the other new files;
   `fix` on every ship's entries; fire-control sets no longer air warning; land blinding a ship's radar in `detect`.
   No state change. Stands alone.
5. **Lobes and plots.** `air/lobes.ts`; `Watcher.sets`; `Flight.plots`; the raid that fades from the chart; damage
   stops a set. `STATE_FORMAT` up. After step 4 and the carrier-battles merge.
6. **The director.** The `direction` block and its entries; the three functions; the lines of `intercept`; `RaidView`
   and the air panel's words. No state change. After step 5.
7. **Aircraft radar, receivers and radar silence.** `radar` and `receiver` on aircraft types; searches by radar;
   ships and aircraft hearing radar; `BattleOrders.radarSilent` and its switch. `STATE_FORMAT` up. After step 4.

## 8. Tests

Unit tests beside each new file, seeded where a roll must be known. The data tests check rules, never lists.

Step 1:

- A contact made by an aircraft is not in the side's view until the report's `arrives`, and then its `lastSeen` is
  the report's `made`.
- A contact made by a ship's lookouts is in the view in the same pass (unchanged).
- One aircraft's reports of one force over an hour are all displaced the same way: the bearing from truth to report
  is the same within the scatter. Two aircraft's are not.
- Over 2,000 seeded first looks at an oiler, the share reported as a carrier is within 0.08 to 0.12; at a heavy
  cruiser as a battleship, 0.22 to 0.28.
- A report's course is a multiple of 10 within 20° of the truth, its speed a multiple of 5.
- A run drawn with `RADIO_FAILS` delivers nothing until the aircraft lands, and nothing at all if it is shot down.
- A contact whose only report was held up an hour appears already lost.
- The side's view never carries `taskForceId` from a report, a contact or an item.

Step 2:

- With the entry of 15 April 1942, 2,000 seeded sailings of a 12-ship force give an objective in some form in 0.37 to
  0.43 of them; with the entry of 28 May, none; with Japan's entry, none on any date.
- An item's day is the true day or a day either side; its counts are the truth or one off.
- A decrypt with an objective makes a `signals` group at that base with its `due`, and the staff's carriers go to it
  as they did for `drawOut.known` (the existing test of that warning, moved).
- A force that sails for one base and changes its route at sea leaves the placement at the first.
- Four carriers lying a week in a port are placed there by traffic analysis in about 6 seeds of 10 each; when they
  sail unseen the placement stands, and is gone 21 days after it was made.
- A placement never takes more of a type than `afloat` has left after the contacts.
- A force in an engagement 800 miles from two stations 600 miles apart is fixed within the radius the formula gives,
  and a force that is silent is never fixed.
- With `read` 0.4, a claim on a carrier that is afloat is struck by signals within four weekly passes in about 96
  seeds of 100, and one on a carrier that sank has grounds `signals`; with `read` 0, neither ever changes.
- The Allies get no `convoy` item before 1 January 1943.
- Change every enemy ship's place in the state with no ship sailing and no week passing: `placed` and `items` are
  unchanged.

Step 3:

- A raid of 27 passing 20 miles from a live station by day is found, after the delay, and the side is told its count
  and heading; one of 3 at 20 miles is not; none is found by a station that is lost.
- A station within 60 miles of an enemy base with a garrison is lost within 450 days in about 63 seeds of 100 where
  it has refuge, and within 30 days in about 63 of 100 where it has none; one in friendly country is never lost.
- A station overlooking a harbour with two battleships places two battleships there; when they sail, its next count
  removes them.
- The data: each station is on land and its navy exists.

Step 4: the data checks of section 4.8; a ship whose only set with a range on aircraft is fire control gives no air
warning; a ship's radar does not find a force with land close behind it beyond the share the gunnery uses.

Step 5:

- `holds` for a 1.5 m set at 130 feet, 70 miles listed: false at 12,000 feet and 75 miles, true at 60, false at 46,
  true at 40; false at 200 feet and 15 miles, true at 6. For a 10 cm set: true wherever the aircraft is above the
  horizon and inside the listed range.
- A raid flown in at 12,000 feet from 120 miles is found, lost and found again, and its `Plot` has `changes` 2 before
  it is 60 miles out.
- A ship whose radar is knocked out has no set in her force's watch.

Step 6:

- With `raids` 1, the second of two raids on a force is not `directed`; with 2 it is.
- With no `identification`, a returning strike of the director's own side held on his sets takes his one slot, and an
  enemy raid found after it is not followed; with `identification` it is.
- With `fighters` 24 and patrols of 16, 12 and 8 in id order, the first is in hand, the second is not, the third is.
- A patrol at 10,000 feet under a director whose plot gives 17,000 for a raid of dive bombers at 17,000 and torpedo
  planes at 200 engages the dive bombers on the way in and does not see the torpedo planes; with no height it
  engages neither on the way in.
- Japan's forces never have a director, on any date.

Step 7: a flying boat with a set in service finds a force at night at 20 miles and reports it `detected`; without one
it does not. A ship with a receiver hears a force whose 1.5 m set is working at 20 miles, and not one keeping radar
silence, and not one whose only set is 10 cm.

The browser test (`npm run test:e2e`) gains one check: the intelligence panel's tabs change what is listed without
moving the tiles or the tabs.

## 9. What to measure, and the ranges to expect

By reading and arithmetic, done for this document:

| What | Expected | From |
| --- | --- | --- |
| Chance the Allies learn the objective of a two-force operation, in some form, April and May 1942 | 0.72 | Section 4.3 |
| The same named rightly | 0.55 | Section 4.3 |
| The same from 28 May 1942 until the next readable entry | 0 | The data |
| An aircraft's report: median time to arrive | 7 to 8 minutes from a ship's aircraft, 20 from a base's; one run in four over 35 and over 70 | Section 4.2 |
| A scout's position at 250 miles flown | Mean 10 miles out; 1 in 12 over 25; 1 in 90 over 45 | Section 4.2 |
| A wrong type coming right | Half within 35 minutes | Section 4.2 |
| A fix at 1,000 miles | Good to 52 miles with a square cross, 200 with a poor one | Section 4.3 |
| A claim settled by signals at 0.24 | 0.56 a week; 0.96 in four weeks | Section 4.5 |
| Warning of a raid from Buin at Guadalcanal, by coastwatcher | About 2 hours less 10 to 30 minutes | Sections 3.3, 4.4 |
| A CXAM's first hold of a formation at 12,000 feet | 110 miles, lost at 82, back at 66 | Section 4.6 |
| A director's height for a level raid at 12,000 feet | By about 66 miles out, good to 2,000 feet | Section 4.6 |
| A formation at 200 feet | Found by radar at 8 miles, by lookouts at 12 | Section 4.6 |

**To measure when there is power.** None of these was run: the work order forbade long runs. Each is one command.

1. The carrier benches before and after steps 5 and 6, 100 seeds each, to see what direction does to them:
   `node scripts/airBench.ts coralSea8 100`, `node scripts/airBench.ts easternSolomons 100`,
   `node scripts/airBench.ts santaCruz 100`, `node scripts/airBench.ts midway 100`. Expect: the share of each raid's
   aircraft shot down before it attacks within a fifth of the carrier-battles build's own figure for the 1942
   benches (the director had one raid, no identification and at best a height, and the record is that he did
   little); Santa Cruz no better than Eastern Solomons. If the 1942 benches move more than that, the cause is
   `fighters` or `identification` and the numbers of section 5.5 are to be looked at, not the fight.
2. A bench the builder adds to `air/airBench.ts`, `philippineSea`: four raids of 68, 107, 47 and 49 on a force of
   four carrier groups with 1944's practice, sets and fighters. Expect well over half of each raid shot down before
   it attacks (the record: 41 of 68; 97 of 107), and the same bench with 1942's practice to do markedly worse. If
   1944's practice does not, `raids` and `fighters` are too low: raise them in the data and say so.
   `node scripts/airBench.ts philippineSea 100`.
3. The same benches after step 1 alone, to see what late and wrong reports do to the share of strikes that find
   their target, which the carrier-battles design measures. Expect it to fall, and by no more than a quarter of
   itself: a held-up report sends a strike to where the enemy was.
4. A headless war, `npm run headless`, with the log read for: how many decrypts of operations the Allies had in 1942
   and how many named the right base; how many contacts' first reports were held up; how many coastwatcher stations
   were lost and when; and the theatre-staff design's own measure of claims against sinkings, by side and by year.
   Expect the Allies' standing claims to fall toward the truth from April 1943, and Japan's not to.
5. The whole suite: `npm test`, `npm run typecheck`, `npm run lint`, after each step.

## 10. What not to do

- No multiplier for a side, a date or a bench. Where a result is wrong, find which datum or rule is wrong.
- Do not script what history's intelligence found. No "Midway is known" on a date. The Allies learn of an operation
  because a force sailed and their share of its messages was read.
- Do not end a coastwatcher on the day history ended him, or begin the blackout of 28 May by anything but its data
  entry.
- Do not keep a second list of the enemy's ships, claims or placements. The estimate is the theatre-staff design's;
  feed it through `placeBySignals` and the fields named in section 4.1.
- Do not let the view carry the truth: no `taskForceId` in a contact's, a report's or an item's view, no `Claim.of`,
  and no grade worked out from how wrong a report is.
- Do not delay or garble what a force's own lookouts and radar see.
- Do not take from the player what he has: his contacts list, his strike on any contact, his own ships' truth.
- Do not write a remembered figure into a data file as sourced. Mark it, or leave the file unwritten.
- Do not put the director's limits in code. They are in `airPractice`.
- Do not change the fight itself (`fight` in `air/attack.ts`) to make direction matter: what a director changes is
  who gets to the raid, at what height and when.
- Do not simplify the lobes to a chance of fading to save time in a run.

## 11. What stays unbuilt

- **Two reports taken for two forces**, and a report of ships that are not there. A contact stays tied to one true
  force. It was real (the two carriers of 5 June at Midway), and it needs contacts with no truth behind them, which
  the staff, the strike plot and the carrier-battles navigation all assume against.
- **The path of a report from one command to another.** A side has one view, so a patrol plane's report reaches the
  carriers when it reaches its base. The delays of section 4.2 stand for the whole path.
- **Call-sign changes** blinding traffic analysis for a time (28 May and 1 October 1942 are in the record). Traffic
  analysis is always on.
- **Deception by radio**: false traffic, a force imitated by a destroyer, Halsey's "bait" broadcasts. Sourced for
  both sides (sections 3.1, 3.5) and not built: it needs a control and a judge of whether it is believed.
- **Japan's reading of lesser Allied codes**, and anything it learned from the press. The Chicago Tribune's story of
  7 June 1942 is in [P2].
- **More false claims from green crews and in the dark.** Formosa is the record (section 3.5). The air model's one
  figure for false hits stands; changing it is the carrier-battles and theatre-staff designs' to weigh against the
  latter's measure of claims.
- **A patrol meeting a raid that is only passing its force.** The air battle meets a raid over its target. Pickets
  therefore warn, share their plot and direct over themselves, and no more.
- **Night fighters.** A deck does not launch by night (`air/flights.ts` 340) and the air staff flies no night patrol.
  The record is in section 3.6 for whoever builds night flying from decks: an interception at night needs a director
  with a height, and a set in the fighter that reaches 3 miles.
- **A set's own unreliability.** A set works unless its ship is damaged. Hornet's poor set at Santa Cruz and
  Yorktown's hour out of action at the Coral Sea are in the record; only a set stopped by damage happens here.
- **The staff keeping radar silence**, and using a receiver's bearing to lay an ambush.
- **Rescues by coastwatchers**, landing new stations by submarine, and taking a hunted one off.
- **Garrisons counted by intelligence.** The theatre-staff design offered `estimate.garrisons` to be set by signals;
  nothing here counts men.
- **Photographs.** Reconnaissance of a base by air, which is how both sides counted ships in harbour and aircraft on
  fields, is the bases and theatre-staff designs' if anyone's.
- **Prisoners and captured papers** (the Z Plan before the Philippine Sea [Wk-PS]).

## 12. Claude's calls that the user may overrule

Besides the four of section 1:

1. A force's own sightings stay instant; only aircraft, coastwatchers and signals are delayed.
2. Coastwatchers are lost by a daily chance in enemy country (1 in 450 with refuge, 1 in 30 without), not on their
   historical days.
3. The entry `allies-fleet-1942-11-01` (the code read again in part, 0.2) is from memory. The opened record alone
   supports nothing between 28 May 1942 and 15 April 1943. The recommendation is to write it, marked UNSURE, since
   the other course gives the Allies no decrypts through the whole Guadalcanal campaign on no evidence either.
4. One table of mistaken types for every navy and every kind of aircrew.
5. Radar by lobes: more arithmetic than a chance of fading, and it makes a set's aerial height and wavelength data.
6. A director's limits are two numbers (`raids`, `fighters`) and three switches, by navy and date.
7. A director is in a carrier force or at a base until the day pickets come in.
8. Knowing a raid's height stacks the fighters for it and shows them nothing further off than they would see anyway.
   The carrier-battles build's stub had a known height show every level.
9. A placement by signals stands three weeks, and is the staff's to act on as a sighting is.
10. What signals intelligence told the player (fixes, convoys, operations) is kept as `items` inside the
    theatre-staff design's estimate, and its panel section sits under a tab of the intelligence panel.
11. Grades are three words, by rule from the source.
12. Direction-finding stations are fleet bases until the real sites are sourced.
13. The merchant code's items are shown to the player and left to the submarine design to act on.
14. An operation's traffic begins when the force sails, because nothing in the game plans one earlier.

## 13. Sources

Opened for this document on 22 December 2026 unless it says otherwise. Those marked (copy) were read in the copies the
carrier-battles job had already fetched, not fetched again.

- [CF] combinedfleet.com, "Radar" (R. Favorite's table of Japanese sets).
- [CS] Office of Naval Intelligence, Combat Narrative, "The Battle of the Coral Sea" (1943), on HyperWar (copy).
- [ES] The same series, "The Battle of the Eastern Solomons", on HyperWar (copy).
- [FTP217] "U.S. Radar: Operational Characteristics of Radar Classified by Tactical Application", FTP 217 (1 August
  1943), on HyperWar: https://ibiblio.org/hyperwar/USN/ref/Radar/
- [MI] Combat Narrative, "The Battle of Midway", on HyperWar (copy).
- [Nagumo] "The Japanese Story of the Battle of Midway" (the First Air Fleet's report, translated, Office of Naval
  Intelligence, 1947), on HyperWar (copy).
- [NHSA] Naval Historical Society of Australia, navyhistory.au, pages on the coastwatchers.
- [P1], [P2] F. D. Parker, "A Priceless Advantage: U.S. Navy Communications Intelligence and the Battles of Coral
  Sea, Midway, and the Aleutians" (National Security Agency, 1993), parts one and two, on HyperWar:
  https://ibiblio.org/hyperwar/PTO/Magic/COMINT-CoralSea/
- [R8A] "RADEIGHT-A: Aircraft Control Manual" (Chief of Naval Operations, edition of 21 June 1950), on HyperWar:
  https://ibiblio.org/hyperwar/USN/ref/RADEIGHTA/ . A post-war edition of the wartime method.
- [SC] Combat Narrative, "The Battle of Santa Cruz Islands", on HyperWar (copy).
- [WHN] Warfare History Network, "Coast Watchers in the Solomons".
- Wikipedia, each read in summary: [Wk-79] "Type 79 radar"; [Wk-CIC] "Combat information center"; [Wk-Coast]
  "Coastwatchers"; [Wk-CS] "Battle of the Coral Sea" (copy); [Wk-DF] "High-frequency direction finding"; [Wk-Form]
  "Formosa Air Battle"; [Wk-HYPO] "Station HYPO"; [Wk-Ind] "USS Independence (CVL-22)"; [Wk-JNC] "Japanese naval
  codes"; [Wk-Kol] "Battle of Kolombangara"; [Wk-Mason] "Paul Mason (coastwatcher)"; [Wk-OH] "Edward O'Hare";
  [Wk-Pick] "Radar picket"; [Wk-PS] "Battle of the Philippine Sea"; [Wk-Read] "Jack Read (coastwatcher)"; [Wk-Sho]
  "Japanese aircraft carrier Shōkaku"; [Wk-Sub] "Allied submarines in the Pacific War"; [Wk-Ven] "Operation
  Vengeance"; [Wk-Vic] "HMS Victorious (R38)".
- The theatre-staff design (`doc/theatre-staff-design.md`, commit `5513e0d8`), sections 2.2, 3.1, 3.13 and 5, for the
  structure this design feeds and the record of what each side believed.

Tried and not reached: the Royal Australian Navy's Sea Power Centre, the Department of Veterans' Affairs' Anzac
Portal and the Engineering and Technology History Wiki each refused the fetch.
