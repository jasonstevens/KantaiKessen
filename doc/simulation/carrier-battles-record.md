# Carrier battles: design and build brief

22 December 2026. A design, not a build: nothing in `src/` is changed by the branch that carries this file. It is
written for a builder who knows only the repository and this document.

The aim (the user's, in the work order of 22 December 2026): carrier battles closer to history through better
modelling. Four things had to be covered: each navy's own search practice by date; height as part of the air model; a
ship's helm against air-dropped torpedoes and bombs, and the conn's part in it; and decks full of armed and fuelled
aircraft as a vulnerability. Before designing, the cause of each shortfall had to be found from the code and the
benches. That came first and it changed the list: the largest cause is none of the four (section 1).

How to read it:

- Section 1: what was measured, and which cause accounts for what.
- Section 2: the record, from sources that were opened, with what each says.
- Section 3: the mechanisms, each with its data structures, rules, constants (each marked sourced or judgement), files
  and tests.
- Section 4: data to add under `src/data/`.
- Section 5: the seams left for later work. Section 6: files changed. Section 7: the build order. Section 8: the bench
  targets and what not to do. Section 9: the calls made that the user may overrule. Section 10: what is left out.
  Section 11: the sources.

Words used: a figure is **sourced** only where the source was opened for this document and the figure seen in it;
section 11 lists them. Everything else is marked **judgement**. A few things are remembered and were not opened: they
are marked "from memory, not opened" and must not be written into data or docs as fact until someone opens a source.
"The staff" is `src/sim/air/staff.ts`. "The bench" is `src/sim/air/airBench.ts`, run by `node scripts/airBench.ts
[bench] [seeds] [--log]`.

## 1. What was measured

All figures are means a seed. "Lost" is sunk plus abandoned: nothing scuttles an abandoned carrier yet (the
surface-battles job is building that), and an abandoned carrier is a lost one.

### 1.1 The benches on main (331699e5)

| Bench | Seeds | Japan's carriers lost | Allied carriers lost | Recorded |
| --- | --- | --- | --- | --- |
| Midway | 10 | 1.70 (0.50 sunk, 1.20 abandoned) | 0.40 | 4 and 1 |
| Midway | 100 | 2.15 (0.75, 1.40) | 0.43 | 4 and 1 |
| Santa Cruz | 10 | 1.20 | 0.10 | 0 (two out of action) and 1 |
| Santa Cruz | 100 | 0.60 | 0.22 (0.13, 0.09) | 0 and 1 |
| Eastern Solomons | 100 | 0.51 | 0.35 | 1 and 0 |
| Coral Sea | 100 | 0.19 | 0.36 | 1 (Shoho) and 1 |

Ten seeds are too few to steer by: Midway reads 1.7 on ten and 2.15 on a hundred. Every figure below is on 30 or 100
seeds, and the builder should not judge a change on fewer than 100.

### 1.2 What an observer saw

A diagnostic script (not in the repository; section 7, step 0 asks for its like) stepped each bench a minute at a time
and recorded, from the state, what each search found and when, what each strike met and did, and what each carrier had
aboard at each hit. Thirty seeds each, main as it stands.

Midway:

- American carrier strikes: 7.23 a seed, and **3.47 of them (48%) found nothing**. Those that found the Japanese
  carriers attacked at a mean of 9.0 hours after the bench opens (04:30 local); on the day the decisive attack came
  5.9 hours in.
- One first strike traced: ordered on a contact at level `detected`, which carries no course or speed, so it was aimed
  at where the enemy had been; it arrived with the enemy 68 miles from the aim point, hunted 40 minutes on 30-mile
  legs, and went home on its F4F-4s' fuel.
- Bomb hits on Japanese carriers: 13.5 a seed (the day: about 12), yet only 2.13 lost. The carriers lost took a mean
  of 3.7 bombs; **those that survived took 5.2**.
- What a Japanese carrier had aboard when hit (`aircraftAboard` in `attack.ts`, 0 to 1): mean 0.33, 0.53 at the first
  hit; armed aircraft waiting on deck: median none.
- Dive bombers that dropped: 62.8 at carriers (12.6 hits, 20%) and **43.8 at other ships (41%)**.
- Japan sighted the American carriers in 0.73 of seeds, at a mean of 7.7 hours (the day: 3 hours). Its eastern sector
  fell to Type 95 floatplanes that reach 200 miles, with the Americans 209 miles off.
- American searches were flown by cruiser floatplanes (40 sorties a seed) and flying boats (22), and never by a
  carrier's dive bombers.
- `localDay` in `staff.ts` uses raw longitude, so near the date line the "day" turns over an hour into the bench and a
  second "morning" search is flown.

Santa Cruz:

- Allied carriers lost 0.17 (the day: 1). They took 4.6 bombs a seed with a mean of 0.09 aboard.
- Japanese dive bombers dropped 19.9 at carriers and **19.4 at other ships (49%)**; torpedo planes 12.7 at carriers
  (1.07 hits) and **14.8 at other ships (54%)**.
- Japanese carrier strikes: 5.4 a seed, 2.1 found nothing (39%).
- Both sides first sight the other's carriers 2.2 to 2.5 hours in, as on the day (about two hours).

Coral Sea and Eastern Solomons: each side held a contact on the other's carriers in 0.83 to 1.00 of seeds, but Allied
carrier strikes found nothing 61% and 65% of the time.

### 1.3 Switches on a scratch copy

To weigh the causes, a scratch copy of `src/` (outside the repository) was given switches, each crude and each alone.
A hundred seeds; carriers lost.

| Switch | Midway, Japan | Midway, Allies | Santa Cruz, Allies | Santa Cruz, Japan |
| --- | --- | --- | --- | --- |
| None (main) | 2.15 | 0.43 | 0.22 | 0.60 |
| A strike re-aims on every newer report (perfect navigation) | 3.64 | 0.21 | 0.34 | 1.08 |
| A carrier is worth six times as much to a section choosing its ship | 2.80 | 0.43 | 0.51 | 0.78 |
| A patrol fights only the torpedo planes of a mixed raid and is away for 15 minutes after | 2.52 | 0.27 | 0.34 | 0.79 |
| Aircraft below in a Japanese hangar weigh 0.6, not 0.3 | 3.21 | 0.51 | 0.22 | 0.80 |
| Re-aim and carrier worth | 3.84 | 0.23 | 0.61 | 1.16 |
| Re-aim, carrier worth and patrol | 3.90 | 0.16 | 0.69 | 1.11 |

With perfect re-aiming alone Eastern Solomons went from 0.51 to 1.24 Japanese carriers lost and Coral Sea from 0.19 to
0.76.

Perfect navigation is not the answer either. With it the Americans at Midway miss 4% of strikes (the record of 1942,
section 2.3, is nearer a third), drop twice the day's bombs, and Japan seldom strikes back.

### 1.4 The causes, and what each accounts for

In order of weight.

1. **Strikes miss carriers that have been reported.** This is the largest cause in all four benches and it is not one
   of the four things asked for. Its parts, from the code:
   - The aim reckons a strike's flight at 150 knots and its deck time at 40 minutes (`AIM_KNOTS`, `AIM_LAUNCH_SECONDS`
     in `aim.ts`). A deckload of 36 from a three-lift American carrier takes 77 minutes by the model's own arithmetic
     (arming 2,100 s, spotting 540 s, warming up 600 s, launching 1,080 s, forming up 300 s) and flies at 111 to 132
     knots (the slowest type's cruise). At 200 miles against a 25-knot target that is about 27 miles of error, against
     a 30-mile hunt.
   - The staff orders a strike on a contact that has no course or speed yet (level `detected`), so it is aimed with no
     run-on at all. The scout closes and makes the course out within ten minutes, too late.
   - The course a scout reports is the course at that instant. A carrier force flying aircraft all day spends half its
     time into the wind: at Santa Cruz the bench's Task Force 16 alternates between 330° and 141°, and a strike sent
     to where "330°, 20 knots" puts it is 70 to 90 miles out when ordered.
   - Nothing amends a strike in flight, though the target is often still shadowed.
   - The hunt is one diamond of 30-mile legs, where a formation in the bench's weather sees 11 to 18 miles.
2. **Target choice.** Each section draws its ship by a lottery weighted by type, and a carrier's weight (12) is under
   half the weight of a task force. 41 to 54% of sections go at escorts. This is the main cause at Santa Cruz (0.22 to
   0.51 alone) and worth 0.65 of a carrier at Midway.
3. **The state of decks and hangars.** The vulnerability is in the model (section 1.5), but a Japanese carrier is
   rarely loaded when she is hit, because nothing holds a strike armed below waiting for a target, and nothing rearms
   one. Worth about one carrier at Midway (2.15 to 3.21 with the hangar weight doubled).
4. **Height.** Nothing draws a patrol down or lets dive bombers arrive unseen above it. Worth 0.37 at Midway and 0.12
   at Santa Cruz by a crude switch.
5. **Search practice.** The wrong aircraft fly each navy's searches, Japan's eastern lines at Midway are flown by
   floatplanes that cannot reach, and the return leg of every search lies along the next aircraft's way out, so half
   the sector is looked at twice and the gaps not at all. Japan finds late at Midway. Elsewhere the forces do find
   each other; it is the strikes that then miss.
6. **Massing, and the deck.** Each carrier's strike is its own flight and meets the whole patrol alone. Japan's
   carriers sent one strike between them; in the model four small ones are cut up in turn, which holds down Allied
   losses at Midway (0.2 to 0.4 against 1). A deck also sends its whole air group as one flight, where a carrier could
   spot about half of it at once.
7. **The benches.** Their forces steam on one course: by the second day of the Coral Sea bench the fleets are hundreds
   of miles from where they were, and Eastern Solomons starts the fleets 250 miles apart and closing at 35 knots where
   on the day they were still 198 miles apart at 15:00. Section 3.1 mends both.
8. Outside this brief's reach, measured for whoever takes it up: carriers with little aboard soak bombs. With perfect
   navigation the Japanese carriers that survived Midway had taken a mean of 10.4 bombs. Shokaku lived through three
   at Coral Sea and three to six at Santa Cruz with her aircraft away; ten is another matter. That is
   `combat/damage.ts`, which the surface-battles job is in.

### 1.5 Item 4 checked: the vulnerability is there, the loaded deck is not

The model carries it. `aircraftAboard` (`attack.ts`) weighs aircraft struck below (0.3 each in a Japanese carrier, 0.1
in an Allied one), those in a flight not yet off (1 armed, 0.5 not) and those being serviced (0.3), over 30, capped at
one. `applyBombHit` (`combat/damage.ts`) adds `0.6 × aboard` of fire to every hangar compartment near the hit and half
that to the rest, and a ship is abandoned when every hangar compartment burns above 0.6. One bomb in a fully loaded
carrier is enough, as at Akagi.

What is missing is the loaded carrier. The staff orders a strike only when it has a target, so between targets a
carrier's bombers stand unarmed at 0.3 (or 0.1) each: Akagi at Midway, her reserve of 18 torpedo planes aboard, reads
0.33 where on the day those aircraft stood armed. There is no reserve strike, no change of load, and no ordnance lying
loose. Section 3.5 adds those and leaves the damage arithmetic alone.

### 1.6 The mechanisms tried on the scratch copy

To set the targets of section 8 the cheap parts of section 3 were roughed out on the scratch copy, in three lots:

- A: the honest aim, course and speed required, the track made good, amendment only while a friendly aircraft shadows
  the target, the wider hunt, each navy's search (who flies it, how many, which sector, the way home between the
  lines), and a snooper caught 8% of the time a check.
- C: A, with Japan's carriers striking as one wave, and carriers first when a section chooses its ship (roughly: the
  worth switch of section 1.3).
- F: C, with unarmed bombers below weighed as a held strike would be, and a patrol busy for ten minutes with the raid
  it has met.

Not tried: deckloads, a strike truly held and released, height, the helm, torpedoes in the water, armed scouts, the
last strike of the day. A hundred seeds; carriers lost, Japan's then the Allies'.

| Bench | Main | A | C | F | Recorded |
| --- | --- | --- | --- | --- | --- |
| Midway | 2.15, 0.43 | 3.15, 0.12 | 3.62, 0.15 | 3.80, 0.15 | 4, 1 |
| Santa Cruz | 0.60, 0.22 | 0.69, 0.59 | 0.84, 0.80 | 0.80, 0.93 | 0 (two out of action), 1 |
| Eastern Solomons as the bench places it | 0.51, 0.35 | 1.16, 0.58 | 1.56, 0.86 | 1.56, 0.96 | 1, 0 |
| Eastern Solomons re-placed (section 3.1) | 0, 0 | | 0.68, 0 | 0.85, 0 | 1, 0 |
| Coral Sea, 7 May (14 hours) | 0.19, 0.36 | | 1.30, 0 | 1.38, 0 | 1, 0 |
| Coral Sea, 8 May (trial bench, section 3.1) | 1.37, 0.10 | | 0.53, 0.80 | 0.64, 0.93 | 0 (one out of action), 1 |

Aircraft lost under F, Japan's then the Allies': Midway 207 and 73; Santa Cruz 77 and 79 (recorded 99 and 81 [Wk-SC]);
8 May 75 and 80. Sending an American carrier's strike as two bodies on top of F moved no figure by more than chance.

What the table says:

- Midway: Japan's losses reach 3.6 to 3.8 with no constant tuned to it. The Allies' fall to 0.15: Japan's carriers are
  hit before they strike, and the strikes that do go lose 26 aircraft a seed to a patrol that meets the whole of each.
  Height and the weapons' geometry (sections 3.6 and 3.7) bear on that and were not tried.
- Santa Cruz: the Allies' loss is the day's. Japan loses 0.8 where the day put two carriers out of action and sank
  none; the bombs landing on its ships (14 a seed) are near the record, and the ships die of them more easily (section
  10).
- Eastern Solomons: as placed, both sides lose far more than the day, because the bench steers the fleets together
  (section 3.1). Re-placed, Ryujo's force is found and struck as on the day and no Japanese strike reaches Enterprise:
  the report comes after 14:00, when the staff orders no more strikes (section 3.2, N8).
- Coral Sea, 7 May: Japan loses 1.3 where the day cost Shoho, because an all-round American search finds the big
  carriers 200 miles to the east in some seeds. On the day the search went north-west, toward the previous afternoon's
  reports (section 3.1).
- Coral Sea, 8 May: from Japan 1.37 and the Allies 0.10 on main to about 0.6 and 0.9.

The scratch code is rough and is not the specification; section 3 is. Its use is to show the direction and rough size
of each step, and that the steps together do not overshoot.

## 2. The record

Each line carries its source's key (section 11). Quotations are as read, but for two things: quotation marks inside
one are made single, and the narratives' "C0 2" is written CO2.

### 2.1 How each navy searched

The United States Navy, 1942: the carrier's own dive bombers.

- A carrier's air group had a scouting squadron beside its bombing squadron, both flying the same dive bomber; the
  scout bomber "was unique to the U.S. Navy and could both locate and attack an enemy carrier" [W].
- Coral Sea, 7 May: "Ten Yorktown scout planes" searched toward the Louisiades. 8 May: a "360° dawn search, 200 miles
  in the northern semicircle and 150 miles in the southern", flown by Lexington's scouts [CS]; 18 aircraft [Wk-CS].
- Eastern Solomons, 23 August: Enterprise sent "eight SBD's covering sectors 345° to 045°" to 180 miles. 24 August:
  "20 SBD's taking off at 0630 to cover a sector from 290° to 070° T., to a distance of 200 miles"; at 13:15 a
  "23-plane search to cover sector 270° to 090° to a distance of 250 miles" [ES].
- Santa Cruz, 25 October: a search "to a distance of 200 miles in sector 290°-080°"; in the afternoon "12 scouts in
  pairs". 26 October: a "16-plane search group to cover sector 235°-345° T. to a distance of 200 miles"; "Aircraft
  operated in pairs, each of which covered a subsector" [SC].
- One carrier flew it: "The Enterprise assumed duty carrier status and conducted all inner air patrols, combat air
  patrols, and searches. The Hornet maintained a striking group on the alert" [SC]. At Midway Yorktown flew the
  "security search of the sector to the north" while Task Force 16 held its groups [MI].
- Scouts were armed and attacked what they found: at Coral Sea they carried "one 500-pound and two 100-pound bombs"
  [CS]; at Eastern Solomons two scouts "each dropped a 500-pound bomb" at Shokaku [ES]; at Santa Cruz two "each scored
  a 500-pound hit" on Zuiho [SC].
- No cruiser floatplane search appears in any of the four narratives. At Coral Sea "the cruiser planes also went up
  during the morning as an inner air patrol" [CS]. That American cruisers' floatplanes did not fly the fleet's search
  is judgement from that absence.
- Eight to ten dive bombers were held back as a low patrol against torpedo planes: "Eight SBD's were retained over the
  ship for use as antitorpedo plane patrol", Lexington's "on station at 2,000 feet at a distance of some 6,000 yards"
  [CS]; "8 or 10 SBD's available for intermediate air patrol" [ES].

The Imperial Japanese Navy, 1942: the cruisers' and battleships' floatplanes, few carrier aircraft, one phase.

- "No scouting units were assigned to the Japanese carriers"; "Reconnaissance was relegated to a few floatplanes,
  which would be catapulted from accompanying cruisers"; "Reluctance to weaken the carriers' striking power led to a
  single-phase search plan that was insufficient" [W].
- Midway, the plan: "There will be seven search lines: #1, 181 degrees, Akagi; #2, 158 degrees, Kaga; #3, 123 degrees;
  #4, 100 degrees; #5, 77 degrees; #6, 54 degrees; all four to be carried out by planes of CruDiv 8. Search distance,
  300 miles and 60 miles to the left. #7, to bear 31 degrees, distance 150 miles and 40 miles to left" [N]. They were
  flown by "1 ship-based torpedo plane each from Akagi and Kaga", "2 Type 0 Float Recco each from Tone and Chikuma"
  and "1 Type-95 Float Recco from the Haruna" [N]: seven lines about 23° apart over 150°, seven aircraft, the
  short-legged floatplane (it follows) on the short seventh line. The force's course was 135°: the fan lay ahead and
  to the open flank.
- The leg "60 miles to the left" at 300 miles is half the 120 miles between two lines there: the way home lies midway
  between two lines, which halves the gaps. (The arithmetic is this document's; the figures are [N].)
- Coral Sea, 7 May: the carriers "launched 12 Nakajima B5Ns at 06:00", with four flying boats from Tulagi and three
  land bombers from Rabaul. 8 May: "seven torpedo bombers to search the area bearing 140–230°, out to 250 nmi", with
  "three Kawanishi H6Ks from Tulagi and four G4M bombers from Rabaul" [Wk-CS].
- Eastern Solomons: "Seven floatplanes from Tone and Chikuma"; Chikuma's found the American carriers at 14:25 [Wk-T,
  Wk-ES]. Santa Cruz: seven floatplanes from Abe's force, the vanguard [Wk-T].
- Two-phase searches (a second aircraft down each line later, to see what the first passed in the dark) were not flown
  by Japan in 1942, and the Combined Fleet did not take them into its planning until May 1943 [PT, a summary of
  Parshall and Tully, not the book; given here in this document's words].
- Japanese scouts held contact and strikes took contact aircraft with them: the first strike at Santa Cruz had two
  [Wk-SC]. A scout could be lost and its report still count: at Eastern Solomons the one that found the American
  carriers "was shot down, its report was transmitted in time" [Wk-ES]. (The article on Tone has it shot down "before
  its report could be relayed" [Wk-T]; the battle's article is followed here, since the strike it brought is in both.)

Shore-based search:

- Midway's flying boats searched "to 700 miles"; on 4 June "to 425 miles unless four enemy carriers were discovered
  earlier". They "were ordered to return to Laysan and Lisianski, as keeping them on the scene of action would be to
  expose them unnecessarily", and the narrative judges flying boats unsuited to tracking under fighter opposition
  [MI].
- Reports from shore-based aircraft came late or not at all: a patrol plane's 04:10 report at Santa Cruz was not in
  Kinkaid's hands until 06:12 [SC]; at Eastern Solomons a 14:40 report reached Enterprise at 15:48 and one of two
  large carriers never did [ES].

### 2.2 Finding, and holding, the enemy

- Snoopers were shot down, but not at once and not all: at Eastern Solomons three were "detected by radar" and shot
  down in the day (at 55 miles, at 8 miles, and in sight) [ES], and the strike launched on Chikuma's 14:25 sighting
  still found Enterprise two hours later (its dive bombers began at 16:29) [Wk-ES]. At Coral Sea a flying boat "had
  been shadowing our ships from a distance of 20 or 25 miles" before a fighter found it [CS].
- From 1,200 feet at Santa Cruz scouts saw carriers 35 miles off [SC].
- Kinkaid, on a first report: he "considered it unwise to dispatch an attack group without securing" the enemy's
  course, speed and composition [SC].

### 2.3 How often strikes found their target

Counted from [CS], [MI], [ES], [SC] and the Wikipedia articles; a strike "missed" if it attacked no carrier force.

| Battle | Found | Missed, or took a lesser target |
| --- | --- | --- |
| Coral Sea, 7 May | The American strike found Shoho (sent, on a miscoded report, at something else) | Japan's morning strike sent at "a carrier" found an oiler; its dusk strike did not find the carriers it was sent for |
| Coral Sea, 8 May | Both sides' strikes | Part of Lexington's group, in cloud |
| Midway | Enterprise's and Yorktown's groups, Hornet's torpedo squadron, Hiryu's two strikes, the afternoon strike on Hiryu | Hornet's dive bombers and fighters (all ten fighters ditched); Hornet's late strike |
| Eastern Solomons | Saratoga's on Ryujo; Japan's first wave | Saratoga's of the 23rd ("launched on a hopeless mission"); Enterprise's late group; Japan's second wave |
| Santa Cruz | One American group of three, on the carriers; every Japanese strike | Two American groups, which attacked the vanguard's cruisers; the American strike of the 25th |

About a third of strikes failed to attack a carrier force. Why, where the narratives say:

- The target moved off its reported course: Midway ("Our carriers did not break radio silence… Consequently, the
  planes failed to find the enemy"); Saratoga's of the 23rd (the course change was not received) [MI, ES].
- Amendments in flight reached some and not others: at Coral Sea "At 1123 the word was passed to the attack groups.
  They changed course slightly" [CS]; at Eastern Solomons Felt heard a search plane's report in the air and altered
  course [ES]; at Santa Cruz one group heard the leader's broadcast and another, a minute behind it, did not [SC].
- Leaders hunted while fuel lasted: McClusky "for 45 minutes from an altitude of 19,000 feet" [MI]; the strike of 25
  October went 200 miles and searched 80 more [SC]; Parker, sighting cruisers, "scouted an area 50 miles to the north
  and west. Upon failure to locate the enemy carriers" he went back and attacked a cruiser [SC].
- The escort's fuel set the limit: asked to fly 90 miles further, Flatley "replied in the negative", and the torpedo
  planes attacked what was under them [SC].
- American groups went separately: "each of the three waves of planes proceeded toward the target independently" [SC];
  at Midway each squadron found, or failed to find, the enemy on its own [MI]. Japan's carriers sent one strike
  between them: at Eastern Solomons Nagumo "ordered his strike force launched from Shōkaku and Zuikaku" [Wk-ES]; at
  Santa Cruz one strike of 64 aircraft went first (21 dive bombers, 20 torpedo planes, 21 fighters and 2 contact
  aircraft) [Wk-SC].

### 2.4 Height

- American patrols stood at 10,000 feet: "Our combat patrol… was patrolling at 10,000 feet… the enemy bombers were at
  17,000 feet and the performance of our fighters was not sufficient to gain enough altitude" [CS]; "A combat air
  patrol of eight fighters was stationed 10,000 feet above the Hornet" [SC]; "Three sections over the carriers between
  10,000 and 15,000 feet" [ES].
- A Japanese strike came "stacked in layers extending from about 10,000 to 13,000 feet… At the lowest level… torpedo
  planes, then fighters, then dive bombers, then more fighters" [CS]. Its dive bombers were at 17,000 feet at Coral
  Sea [CS] and at 16,000 to 17,000 at Santa Cruz [SC], but at 12,000 at Eastern Solomons [ES] and Hiryu's at 8,000 to
  10,000 at Midway [MI]; torpedo planes at 5,000 feet at Midway [MI] and in "a fast weaving glide which had commenced
  at 6,000 feet" at Santa Cruz [SC].
- American dive bombers went out and dived from 17,000 to 19,000 feet [CS, MI], Yorktown's at Midway from 14,500 [MI],
  Saratoga's on Ryujo "from about 14,000 feet" [ES]. Torpedo Three flew at 1,500 feet and dropped to 150 [MI]. The
  Army's bombers bombed from 20,000 feet [MI].
- Dive bombers were seen late. Eastern Solomons: the first was sighted "at 12,000 feet" already in its dive [ES].
  Santa Cruz: "not seen until they were well into their dives" [SC].
- Radar gave range and bearing: raids were found at 68 miles [CS], 88 miles [ES], 46 miles [MI], 45 miles [SC]. Of
  height the plot had an estimate, better as the year went on. Coral Sea: "Exact altitude of the approaching enemy was
  not determined, but was known to be over 10,000 feet" [CS]. Eastern Solomons: the height "was estimated at 12,000
  feet", and the first pilot to meet the raid reported "36 Japanese bombers at 12,000 feet, with many other planes
  both above and below them" [ES]. Santa Cruz: "search radars reported another flight of planes approaching at an
  altitude of about 17,000 feet" [SC]. The article on the set itself says nothing of height-finding [Wk-CXAM].
- What failed was more often the direction than the knowledge. Eastern Solomons: the raid "was tracked all the way in
  from 44 miles distant, allowing our planes 22 minutes in which to intercept", and its success "was attributed to our
  poor radio discipline, which precluded satisfactory fighter direction, and to the interposition of enemy fighters"
  [ES]. Santa Cruz: the plot could "handle a single enemy raid", and with several "most enemy aircraft were
  intercepted too late, often not until they had completed their attack" [SC].
- How many fighters got in, with half an hour's warning: of 38 pilots at Eastern Solomons, 4 engaged before the
  push-over, 7 at it or in the dive, 7 in retirement, 12 were held by the escort, and 8 never engaged [ES]. So 11 of
  38 (29%) reached the dive bombers before their bombs fell.
- Fighters sent low missed the raid, and fighters drawn low were out of it: at Coral Sea four sent out "at about 1,000
  feet" met nothing [CS]. At Midway the torpedo attacks "forced the Japanese carriers to maneuver so that they could
  not launch" and the Japanese "concentrated their fighters on the low-flying VT's so that few were in position to
  interfere when our dive bombers arrived"; the dive bombers met "no fighter opposition until after bombs had been
  dropped" [MI]. Against Yorktown's patrol the same: fighters "at 10,000 to 12,000 feet, overran the enemy planes,
  which were coming in at 5,000 feet" [MI].
- The other reading: Parshall and Tully hold that the patrol was not kept down for want of climb, since a Zero could
  climb to the dive bombers' height in a few minutes [PT, in this document's words]; and "Most of the Japanese CAP was
  directing its attention to the torpedo planes of VT-3 and was out of position", "the poor control of the Japanese
  CAP meant they were out of position for subsequent attacks" [Wk-MI]. The model below keeps both: a Zero climbs fast,
  but a patrol that nobody directs goes where the fight is, and is not back when the next one comes.
- Hiryu's dive bombers came in on Yorktown "at 8,000-10,000 feet", were met "At 15 or 20 miles", and "only 8 bombers
  broke through" [MI].
- Climb: the Zero reached 6,000 m in 7 minutes 27 seconds; the F4F-3 climbed at 2,303 feet a minute; pilots of the
  heavier F4F-4 found "only 500 to 1,000 ft" a minute [Wk-A6M, Wk-F4F].

### 2.5 The helm

- Torpedo attack, Lexington: torpedo planes "approached in a high-speed glide at an angle of about 40°, dropping at an
  altitude of 300-500 feet. The range at the dropping point varied between 500 and 1,200 yards"; her captain
  "maneuvered with full rudder both ways"; two hits [CS], of 14 dropped in "a pincer attack on Lexington, which had a
  much larger turning radius than Yorktown"; four attacked Yorktown [Wk-CS].
- Yorktown at Coral Sea: "full right rudder and… emergency flank speed", "steadied on a course parallel to the
  torpedoes"; one aircraft "dropped at a distance of 2,000 yards in the face of the fire" [CS]; she took no torpedo.
  At Midway, slowed, four or five were dropped at her, two avoided, two hit [MI].
- Enterprise at Santa Cruz: "approximately 9 torpedoes were launched, 5 from the starboard and 4 from the port side,
  dropped from about 75 feet at ranges from 1,000 to 2,000 yards. Energetic evasive tactics enabled the Enterprise to
  avoid all torpedoes" [SC]. Hornet, in "a well-coordinated dive-bombing and torpedo attack from several directions":
  one ship "saw no torpedoes released less than 1,000 yards" from her, another "believed that they were launched from
  300 to 800 yards away"; two hits [SC, Wk-SC].
- Hornet again, in the afternoon, in tow: "from four to six torpedo planes… One or two of these planes made for the
  Northampton. She promptly cast off the towline and evaded the attackers by using hard left rudder. Of the two or
  three planes which concentrated on the Hornet, one scored a hit". Another ship counted "Six to eight planes…
  dropping their loads at ranges of from 250 to 700 yards. Although it seemed that all torpedoes should have hit, only
  two explosions were noted" [SC].
- Japanese carriers at Midway turned to keep Torpedo Six on their quarter, a stern chase [MI].
- Dive bombing: Yorktown's "course was changed, generally under the dives or toward the direction from which they
  started" [CS]; "an 'alert skipper' can maneuver from under bombs dropped from a high altitude" [MI]. A carrier held
  into the wind was the target the bombers wanted: Yorktown's dive bombers found theirs "turning southward into the
  wind in an attempt to launch her planes", and "dove from the south on the ships' fore-and-aft line" [MI].
- Dives: "at intervals of about 7 seconds for a period of approximately 4 minutes", at "65 or 70 degrees", bombs
  "released at from 1,500 to 2,000 feet" [ES]; at 70 to 80°, release about 800 feet [SC].
- Results to set against: 33 dive bombers at Coral Sea made two hits on Lexington and one on Yorktown, with up to 12
  near misses on Yorktown [Wk-CS]; three hits on Enterprise from 27 at Eastern Solomons [ES, Wk-ES]; three on Yorktown
  at Midway from Hiryu's 18, of which eight broke through and 13 were lost [MI, Wk-MI]; three on Hornet and two on
  Enterprise at Santa Cruz [Wk-SC]. On Japan's carriers at Midway: "Kaga sustained three to five direct hits", "Akagi
  sustained only one direct hit", Soryu "at least three", and "four bombs (possibly five) hit Hiryū" [Wk-MI]: about
  twelve.
- The screen: "Screening ships provide best protection… on a 1,500- to 2,500-yard circle" [CS]; New Orleans, 4,300
  yards off, was "too far away to render effective assistance" [CS]; cruisers at 2,000 yards and destroyers at 1,800
  at Eastern Solomons [ES]; a 2,000-yard circle at Santa Cruz, with "Radical evasive maneuvers at 28 knots" [SC].
- The torpedoes: the Type 91 ran at 42 knots for 2,000 m [Wk-91]; the Mark 13 at 33.5 knots for 6,300 yards [Wk-13].
  Of nine American torpedoes at Shokaku "Three were seen to make erratic runs" [CS].

### 2.6 Decks and hangars

- Japan's carriers kept and readied their aircraft below, "relying instead on the hangar deck to store and prepare
  aircraft for flight"; "the U.S. Navy, because of its innovative use of the deck park, was able to deploy more planes
  per carrier" [W].
- Midway: "There is a necessity for carrying out a second attack"; "Orders were issued for the ship-based attack
  planes to remove their torpedoes"; they "were already being re-equipped with #80 land bombs" when the American ships
  were reported; later, "Induced explosions from torpedoes stored in Akagi's hangars" [N]. "armed Japanese strike
  aircraft filled the hangar decks, fuel hoses snaked across the decks for hasty refueling"; "bombs and torpedoes were
  stacked around the hangars, rather than stowed safely in the magazines" [Wk-MI]. One bomb on Akagi "set off
  explosions among the fully armed and fueled B5N torpedo bombers" [Wk-A]. The flight decks themselves were nearly
  empty; the armed aircraft were in the hangars [PT, in this document's words].
- Both navies held a strike back for ships: Yorktown kept 17 dive bombers in reserve at Midway [MI]; Hornet "a
  striking group on the alert" [SC]; at Midway "Nagumo had kept half of his aircraft in reserve" [Wk-MI].
- A strike held ready went quickly. Eastern Solomons: the report came at 14:25 and the first wave "was in the air by
  14:50" [Wk-ES]. Santa Cruz: the report came at 06:58 and 64 aircraft were on their way by 07:40 [Wk-SC]. By the
  model's own deck arithmetic a Japanese carrier sends 36 aircraft that start unarmed in 71 minutes, and in 36 once
  they are armed (an American one in 77 and 42).
- American carriers made their fuel safe under attack from June 1942: Yorktown's "Fuel lines were drained and CO2
  introduced under pressure" [MI]; "the gasoline system of the Hornet was blanketed with CO2" [SC]. A month earlier
  Lexington was lost to gasoline vapour, and the lesson drawn was "Means must be provided for reducing the menace to
  carriers inherent in the carrying of large quantities of gasoline" [CS].

## 3. The mechanisms

Each part says what it is, the data it keeps, its rules, its constants and where each comes from, the files, and its
tests. Names are proposals: the builder may change one where the code reads better, and says so in the docs. New
constants live at the top of the file that uses them, each with a comment saying sourced (and from what) or judgement,
as the code does now.

One rule for all of it: where a constant is marked judgement and a bench comes out wrong, the builder does not turn
that constant until the bench comes right. Section 8 says what to do instead.

### 3.1 The benches and their instruments

**Counted apart.** `AirOutcome` gains `carrierBombHits` and `carrierTorpedoHits` (hits on ships with a flight deck),
beside the all-ship counts. The script prints them.

**A watcher.** `scripts/airBench.ts` gains `--watch`: it steps the bench a minute at a time and prints, as means a
seed for each side:

- when it first held a contact with carriers in it (hours from the opening, and the share of seeds in which it did);
- carrier strikes flown; of them, those that attacked a force with a carrier in it, those that attacked a lesser
  force, and those that found nothing;
- the hour of its first attack on a carrier force;
- aircraft that dropped, by kind (dive, torpedo, level), at carriers and at other ships, and the hits of each;
- its aircraft lost to fighters and to gunfire;
- for its own carriers: the fire load (section 3.5) at each hit, and the bombs taken by those lost and by those that
  lived.

It reads the state only (`state.flights`, `state.contacts`, `state.ships`, `flight.attack.sections`), as a test would.
The figures of section 1.2 are of this kind, so the builder's first run of it on main should give them back within the
noise of 30 seeds; that is step 0's check.

**What each side knew at dawn.** A bench opens with no contacts, so a staff has nothing to point its search at.
`AirBench` gains `known?: { side: Side; force: string; hoursOld: number }[]`: for each, the side is given a contact on
that force at its opening position, at level `detected`, that many hours old and no longer held. It is too old to
strike on and fresh enough to search toward (section 3.3).

**Coral Sea becomes two benches.** The present bench runs 38 hours with every force on one course, so its second day
is nowhere the fleets were, and on main all its action is on the first day (14 hours give the same losses as 38).

- `coralSea` keeps its key, forces, groups and brackets and becomes the 7th alone: `hours: 14`, `name: 'Coral Sea, 7
  May 1942'`, `recorded: 'Shoho sunk; Neosho and Sims sunk, taken for a carrier and a cruiser; neither carrier force
  found the other'`, and `known: [{ side: 'allies', force: 'Main Force', hoursOld: 14 }]`: Fletcher searched toward
  the ships "reported to be heading for Port Moresby through Jomard Passage", of which "no word… had been received
  since the previous afternoon" [CS].
- `coralSea8` is new: `name: 'Coral Sea, 8 May 1942'`, 14 hours from 06:00 local (`timeFromGmt(1942, 5, 7, 19, 0)`),
  `recorded: 'Lexington lost and Yorktown bombed; Shokaku bombed out of action; each side found the other about
  08:20'`, and each side knows of the other's carriers from the day before (`hoursOld: 12`). Positions from [CS]: Task
  Force 17 was "by 0800 of the 8th… at latitude 14°25' S., longitude 154°31' E., on course 125° true"; the Japanese
  carriers were sighted at 08:20 at "latitude 11°51' S., longitude 156°04' E.", "standing south at high speed". Run
  back to 06:00: Task Force 17 at 14.15° S, 154.05° E, heading 125°, 15 knots; the Carrier Striking Force at 10.9° S,
  156.07° E, heading 180°, 25 knots (both speeds are judgement). Ships as in `coralSea`, without the Support Group,
  the Fuelling Group and the Main Force. Bases as in `coralSea`.
- Its air groups are those of `coralSea` less the 7th's losses. Sourced for the day: Yorktown's strike was "6
  fighters, 7 scouts, 17 dive bombers, and 9 torpedo planes" with eight more fighters on patrol; Japan's was 18
  fighters, 33 dive bombers and 18 torpedo planes after seven torpedo planes had gone on search [CS, Wk-CS]. No source
  opened gives each squadron's strength at dawn, so these are judgement, consistent with those: Shokaku 18 fighters,
  17 dive bombers, 15 attack planes; Zuikaku 19, 17, 16; Yorktown 15 fighters, 17 and 16 dive bombers, 12 torpedo
  planes; Lexington 19, 17 and 16, 12; Rabaul's bombers 14 and 16, Tulagi's flying boats 5. The bench's comment says
  so.

On main's rules, 100 seeds, the trial of `coralSea8` on the scratch copy lost Japan 1.37 carriers and the Allies 0.10,
where the day cost Lexington and put Shokaku out of action: the plainest single measure of how far the model leans.

**Eastern Solomons starts where the fleets were.** The bench puts the big carriers 250 miles from the American ones at
dawn and steers the two at each other at 35 knots, so by noon they are at point-blank. On the day the big carriers
were still 198 miles off at 15:00 and each side got one strike home [ES]. With strikes that find their targets
(section 1.6) the bench as placed loses both sides more than a carrier, and its bracket ("neither fleet destroyed")
fails for a reason that has nothing to do with the air model. Its opening is corrected from three fixes in [ES]:
Ryujo's force at 09:35 at "latitude 04°40' S., longitude 161°15' E., on course 180°", then "281 miles from Task Force
FOX, bearing 343°"; the American "course made good… was 347°"; and "At 1500 two large carriers… bearing 340° T.,
distance 198 miles from our force". Worked back to 06:00 (the speeds made good are judgement):

| Force | At 06:00 | Heading | Knots |
| --- | --- | --- | --- |
| Task Force 11 | 9.73° S, 162.77° E | 347° | 10 |
| Task Force 16 | 9.78° S, 162.92° E (five to eight miles off, as now) | 347° | 10 |
| Detached Force (Ryujo) | 3.83° S, 161.25° E | 180° | 14 |
| Carrier Striking Force | 2.95° S, 160.90° E | 170° | 15 |

Nothing else in that bench changes. The flying boats that found Ryujo at 09:35 are not in it (their numbers were not
found in a source). Its brackets are kept as they are. Step 0 records the bench before and after this on main's rules.

**Not changed.** The benches' forces still steam on one course. Giving them missions is the carrier AI's business
(`ai/carriers.ts`) and a job of its own (section 10).

### 3.2 Finding the target: a strike's navigation

The largest cause (section 1.4, cause 1). Six rules.

**N1. The aim uses the strike's own speed and deck time.** `strikeAim(contact, time, from, knots, deckSeconds)`
replaces the fixed 150 knots and 40 minutes. `knots` is the slowest cruise among the strike's types (what `planFlight`
gives the flight). `deckSeconds` comes from a new exported `deckSeconds(info, parts, mission, held)` in `flights.ts`,
the same arithmetic `stepFlight` runs: arming (0 for a held strike, section 3.5), spotting (`count / lifts ×
LIFT_SECONDS`, a carrier only), warming up, launching (`count × DECK_LAUNCH_SECONDS[side]`, or the field's or
catapult's figure) and forming up. The staff works the parts out first, then the aim; three passes settle it, since
the aim moves the distance. `AIM_KNOTS` and `AIM_LAUNCH_SECONDS` go. The player's `OrderStrike` (`command.ts`) and the
strike plot (`src/ui/panels/strikeTargets.ts`) call the same function with the same arguments, so the plot shows the
aim the order will take. No new constants.

**N2. No strike on a report without course and speed.** In `runHome` a contact with `heading === undefined` is passed
over. A scout that sights a force closes it and makes its course out within ten minutes, so this costs one staff turn.
Sourced: Kinkaid (section 2.2). The player may still order one: the plot already shows him a bare position.

**N3. The track made good.** A reported course is the course at that instant, and a carrier force working aircraft
turns into the wind and back all day. `Contact` gains two fields, kept by `detect` (`detect/contacts.ts`):

```ts
/** The first fix of the present run of reports: where it was reported and when. */
fix?: { position: Position; time: SimTime }
/** Its course and speed made good between that fix and the last, once they are 45 minutes apart. */
madeGood?: { heading: number; speedKnots: number }
```

When a contact is updated: if it has no `fix`, or its last report is more than `TRACK_GAP_SECONDS` (3 hours) old,
`fix` becomes the previous report (`{ position: contact.position, time: contact.lastSeen }`, read before they are
overwritten) and `madeGood` is cleared. Then, if `state.time - fix.time >= TRACK_BASE_SECONDS` (2,700), `madeGood = {
heading: bearing from fix.position to the new report, speedKnots: distance / hours between }`. `runOn` (`aim.ts`) uses
`madeGood` where it is set and the reported course and speed where it is not. Both constants are judgement: a plotting
officer's rule of thumb, long enough that the error of two fixes (each up to 5 to 30 miles, `POSITION_ERROR` and the
navigation term in `detect`) does not swamp the run between them. The view gives a contact's `madeGood` to its side
(it is the side's own reckoning), and the strike plot draws the run-on from it.

**N4. The latest report as the leader leaves.** When a strike goes from `formingUp` to `outbound`, its
`target.position` is reckoned again from the contact as it then stands (`strikeAim` with no deck time). The staff had
up to 77 minutes of newer reports while the deck was at work, and the leader is given them before he goes. Judgement,
and plain practice.

**N5. Amendment in flight, only from an aircraft that holds the target.** While a strike is `outbound` and a flight of
its side has `shadowing.taskForceId` equal to its target's, each new report (every `detect`, 300 s) reaches the strike
with chance `HEARD_SHARE` 0.25, and it reckons its aim again from where it is. With no shadower there is nothing to
hear: the carriers kept radio silence (Midway, section 2.3). Sourced that it happened and that it was chancy (Coral
Sea's "word was passed", Felt at Eastern Solomons, the two groups at Santa Cruz); 0.25 is judgement: three reports in
four heard within half an hour. The roll is from the `air` stream. `Flight` gains `heard?: SimTime`, the `lastSeen` of
the report its aim was last reckoned from, so the view can say how old the leader's information is.

**N6. The hunt.** A strike that reaches its aim point and sees nothing flies an expanding square: legs of 30, 30, 60,
60, 90, 90, 120 and 120 miles, each 90° to the right of the last, the first along the target's course as last reckoned
(its `madeGood` or reported heading; the strike's own heading if neither). It hunts while its fuel allows the way home
with `RESERVE_SECONDS` in hand, as now. This replaces the single diamond of `HUNT_LEG_NMI`. Sourced that leaders
hunted for 45 minutes to an hour and 50 to 80 miles (McClusky, Parker, the strike of 25 October), and that they flew a
square: Lexington's group, "After flying to the end of their navigational leg without sighting the enemy… began flying
a 'box'" [CS]. The leg lengths are judgement, set so that successive legs lie about two sight-distances apart in the
bench's weather. The "Why?" line of a strike that missed (`whyMissed`) says how far it hunted in place of the fixed
"30-mile legs".

**N7. Carriers first, and the lesser force remembered.** `FlightTarget` gains `carriers?: true`, set when the contact
the strike was ordered on had carriers in its estimate. Such a strike, sighting a force with no flight deck in it,
does not turn aside: it notes it (`Flight.fallback = { taskForceId }`, the first such only) and goes on to its aim
point and its hunt. When the hunt ends, or fuel says home, it goes for the fallback if that is still in sight range of
its way home or within 40 miles (`FALLBACK_NMI`, judgement), and attacks it. A strike not sent for carriers attacks
the first force it sights, as now. Sourced: Parker at Santa Cruz did exactly this (section 2.3). The strike tells a
carrier force from another when it is within the distance at which an aircraft's sighting is `classified` (40% of
`airSightNmi`, the rule `detect` uses).

**N8. The last strike of the day.** The staff now orders a strike only with four hours of daylight in hand
(`STRIKE_DAYLIGHT_SECONDS`), so nothing is ordered after about 14:00. On the day the report that mattered at Eastern
Solomons came at 14:25 and the strike it brought attacked at 16:29 and came home in the dark, five of the second wave
being lost to "operational mishaps" [Wk-ES]. The rule becomes: a strike is ordered if, by N1's own arithmetic, it
reaches its aim point before the sun sets there. Aircraft that land on a deck after dark are each lost with chance
`NIGHT_LANDING_LOSS` (0.15 green, 0.06 trained, 0.03 veteran; judgement; a field's are not). `STRIKE_DAYLIGHT_SECONDS`
goes.

Left as it is: the escort's fuel still turns the whole strike home (Flatley at Santa Cruz, section 2.3). At Midway
Hornet's fighters instead left the bombers and ditched; either is history, and the simpler stands. Section 9.

Constants:

| Name | Value | Status |
| --- | --- | --- |
| `TRACK_BASE_SECONDS` | 2,700 | Judgement |
| `TRACK_GAP_SECONDS` | 10,800 | Judgement |
| `HEARD_SHARE` | 0.25 a report | Judgement; that amendments were heard by some and not others is sourced |
| Hunt legs | 30, 30, 60, 60, 90, 90, 120, 120 miles | Judgement; the extent of real hunts (45 minutes, 50 to 80 miles) is sourced |
| `FALLBACK_NMI` | 40 | Judgement |
| `NIGHT_LANDING_LOSS` | 0.15, 0.06, 0.03 by experience | Judgement; that night landings cost aircraft is sourced |

Files: `air/aim.ts`, `air/flights.ts`, `air/staff.ts`, `air/types.ts`, `detect/contacts.ts`, `command.ts`, `view.ts`,
`src/ui/panels/strikeTargets.ts`.

Tests (`air/strike.test.ts` or a new `air/navigation.test.ts`):

- A strike of 36 from a carrier 200 miles from a target steaming straight at 25 knots arrives within 5 miles of it
  (the present aim is about 27 miles out; this test fails on main).
- The staff orders nothing on a `detected` contact and orders the strike the turn after it is `classified`.
- A contact reported at two positions an hour apart on alternating headings has a `madeGood` that is the line between
  them, and `runOn` follows it.
- A strike out toward a stale aim point is amended when a scout of its side shadows the target, and is not when the
  scout has been shot down (seeded so that the roll is known).
- A strike that finds nothing flies the square and goes home when its fuel says, with a miss message that gives the
  distance hunted.
- A strike sent for carriers passes a cruiser force, finds no carriers, comes back and attacks the cruisers.
- A report at 14:30 local with sunset at 18:00 and the target 250 miles off brings a strike; the same report at 16:30
  does not. A flight landing on a deck after dark loses aircraft in some seeds and one landing by day none.

### 3.3 Search practice

**The data.** A new kind, `airPractice`, one file a navy and date under `src/data/airPractice/`, read as
`nightFighting` is: the navy's latest entry on or before the day. Section 4 gives the schema and the entries. A
carrier's practice is her navy's (`shipClass.navy`); a base's searches use the rules below with no practice file, as
they are the same for every navy here.

`air/practice.ts` (new): `practiceOf(data, navy, time): AirPractice`, cached as `light.ts` caches its lookup, and
`practiceFor(state, world, home): AirPractice`, the practice of a carrier's or a base's navy today. Every rule below
reads it through `practiceFor`, so an admiral's doctrine can later change a field for his own force in that one place
(section 5).

**Who searches together.** Carrier task forces of one side within `SEARCH_GROUP_NMI` (100) of one another plan one
search between them. (Now each task force flies its own, so Task Forces 16 and 17, ten miles apart, fly two.) A force
with no carrier, and a base, search as now, on their own. Judgement: Japan's vanguard steamed ahead of its carriers at
Santa Cruz and its floatplanes flew the search (section 2.1); how far ahead is from memory (60 to 100 miles), not
opened.

**When.** As now: once a local day at first light, with the enemy's bases or forces within `SEARCH_FRONT_NMI`, and
again after local noon for a force at sea (sourced for both navies, section 2.1). `localDay` and the local hour are
reckoned from chart longitude (`world/extent.ts`: 15 to 294), so the date line is no seam: a force at 177° W is at 183
on the chart. This mends the second "morning" at Midway.

**Where.** The search's axis is the bearing from the group to the freshest report of enemy ships no more than 24 hours
old and within 800 miles (`SEARCH_REPORT_SECONDS`, `SEARCH_REPORT_NMI`, judgement), carriers before others. With no
such report the axis is the group's own course: the bearing of its next route leg, or its heading if it has none or is
turned into the wind. The sector is `practice.search.sectorWithReport` degrees about the axis with a report and
`sectorWithout` with none; 360 is all round. Sourced by the plans of section 2.1: Japan's 150° fan at Midway lay about
its course of 135° (from 31° to 181°), and its 90° fan of 8 May lay toward the enemy found the day before; the
American sectors of August to October lay toward the last report.

It is not the bearing of the enemy's nearest base or fleet base: both were tried on the scratch copy and each put one
bench's enemy outside the fan (Santa Cruz with the fleet base, as Sydney bears 200° from there).

**How many, and who.** Lines: `round(sector / practice.search.lineDegrees)`, at least 3. Aircraft on each line:
`practice.search.perLine`. Then, in the order of `practice.search.flownBy`:

- `floatplane`: the floatplanes of every ship in the group whose radius is at least 0.9 of the search's range, each
  ship giving at most `FLOATPLANES_A_SHIP` (2; Tone and Chikuma gave two each at Midway, sourced). Floatplanes of less
  radius take the lines furthest from the axis at their own radius, as Haruna's Type 95 took the short line (sourced),
  and only where longer-legged aircraft have run out.
- `carrierAttack`: torpedo bombers that fly from a deck, up to `practice.search.carrierAircraft` for the group.
- `carrierScout`: dive bombers that fly from a deck, up to `carrierAircraft`. With `practice.search.dutyCarrier` they
  all come from one carrier, the first by ship id among those in the group with enough ready; the others' groups stay
  whole. (Which carrier had the duty changed by the day; the first by id is judgement. It gives Enterprise at Eastern
  Solomons and Santa Cruz, as it was.)

If the aircraft run out before the lines do, the lines are spread over the same sector further apart. The lines
nearest the axis go to the longest-legged aircraft.

Range: `practice.search.rangeNmi`, or the aircraft's radius where that is less.

**The legs.** `fanOut` (`flights.ts`) sends each line's aircraft out along its bearing to the range, then across, to
the left, for **half** the distance to the next line there (`range × sin(lineDegrees / 2)`, in radians), then home.
The way home so lies between two lines. Sourced for Japan (300 miles, lines 23° apart, "60 miles to the left": half of
120); applied to every search as judgement. Now the cross leg is the whole gap, to the right, so the way home lies
along the next aircraft's way out. `Flight.search` and `Flight.sector` gain `perLine`; with 2, a line's flight is two
aircraft.

**Two phases.** With `practice.search.phases === 2` (Japan from May 1943), the lines flown by aircraft that can leave
in the dark (catapult floatplanes, flying boats; a deck launches by day only) go in two flights each: the first leaves
`range / cruise` hours before first light, so as to be at the line's end as the light comes and to see its way home;
the second leaves at first light and sees the inner part the first crossed in the dark. A line with only deck aircraft
is flown once, at first light. The staff must look at searches before dawn for this (`airStaff` now does nothing at
night but bring patrols down). Built last (step 9) and held to unit tests: no bench is as late as 1943.

**What a scout does on finding the enemy** (`practice.search.onContact`):

- `hold`: as now, it holds contact while fuel lasts or for `SHADOW_SECONDS`, but stands off at 0.7 of its sight
  distance (`SHADOW_STAND_OFF`, judgement; a flying boat shadowed Task Force 17 "from a distance of 20 or 25 miles",
  sourced) where it now closes to 0.4. It closes to 0.4 once, to make out types, course and speed, then opens.
- `attack`: a carrier's scouts hold contact for `AMPLIFY_SECONDS` (1,200, judgement), then, if the force has a carrier
  in it and they carry a bomb (`practice.search.scoutBombKg`), attack her as a strike of their own number and go home;
  with no carrier there they hold as above. The flight gets `armed: true` and `Flight.bombKg = scoutBombKg` when it is
  planned, and `runSection` drops that in place of the type's usual bomb. Sourced: armed scouts at Coral Sea, attacks
  at Eastern Solomons and Santa Cruz.

Flying boats and a base's aircraft hold, whatever the navy.

**A base's search.** As now (all round, up to 22 aircraft, flying boats and floatplanes first), with three changes:
flying boats go to 700 miles or their radius (sourced, Midway; now 600); a base gives at most `BASE_BOMBERS_ON_SEARCH`
(4) of its land bombers, dive bombers and torpedo planes to a search (sourced for Japan: three and four land bombers
from Rabaul at Coral Sea; applied to all as judgement; now it gives up to 22 when it has fewer than four seaplanes);
and the legs are as above.

**The snooper.** The rule that a patrol shoots down a snooper it can reach moves, with its constants, out of
`detectFlights` into `air/direction.ts` (new; the seam of section 5): `snooperCaught(state, world, watcher, patrol,
snooper): number`, the chance at each five-minute check. Its value changes: `SNOOPER_CAUGHT` 0.08 a check, whatever
the patrol's size, where it is now `min(0.5, 0.04 × fighters)`. A section is sent after a snooper, not the patrol.
Calibration, stated: at Eastern Solomons three snoopers were shot down in a day by a patrol of 38 to 53 with radar,
and Japan's contact lasted hours (section 2.2); at 0.5 a check, which the present rule gives any patrol of 13 or more,
no snooper lives a quarter of an hour. 0.08 gives a snooper within reach a mean of an hour. Judgement, to be replaced
by fighter direction by radar and date.

Constants:

| Name | Value | Status |
| --- | --- | --- |
| `SEARCH_GROUP_NMI` | 100 | Judgement |
| `SEARCH_REPORT_SECONDS`, `SEARCH_REPORT_NMI` | 86,400; 800 | Judgement |
| `FLOATPLANES_A_SHIP` | 2 | Sourced (Midway) |
| Cross leg | Half the gap, to the left | Sourced for Japan (Midway); judgement for others |
| Flying boats' range | 700 miles | Sourced (Midway) |
| `BASE_BOMBERS_ON_SEARCH` | 4 | Sourced for Japan (Coral Sea); judgement for others |
| `SHADOW_STAND_OFF` | 0.7 of sight | Judgement; 20 to 25 miles is sourced once |
| `AMPLIFY_SECONDS` | 1,200 | Judgement |
| `SNOOPER_CAUGHT` | 0.08 a check | Judgement, from Eastern Solomons |

Files: `air/search.ts` (new: the planning, moved out of `staff.ts`'s `morningSearch`), `air/practice.ts` (new),
`air/direction.ts` (new), `air/staff.ts`, `air/flights.ts`, `air/types.ts`, `air/attack.ts` (`bombKg`),
`detect/contacts.ts` (the stand-off, where `shadow` is called), the data files and schema of section 4.

Tests (`air/search.test.ts`, new):

- Midway's Japanese force, with no report, plans seven lines over 150° about its course, to 300 miles: four flown by
  the long-range floatplanes of Tone and Chikuma, two by carrier attack planes, none by a dive bomber, and the
  short-legged floatplanes only on an outer line at their own radius.
- An American force of two carriers in October 1942 with a report in hand plans pairs over 140° toward it from one
  carrier, and the other carrier gives none; with no report it plans all round.
- In May 1942 an American carrier plans 18 single aircraft all round to 200 miles.
- An aircraft's way home lies between its line and the next: a force placed midway between two lines at 200 miles is
  sighted on the way home and not on the way out.
- A force at 177° W flies one morning search in its first day, not two.
- A base with 12 flying boats and 18 land bombers sends 12 and 4.
- A scout pair of October 1942 that finds a carrier holds for 20 minutes, attacks with 227-kg bombs and goes home; one
  that finds cruisers holds.
- Two-phase: in June 1943 a Japanese cruiser's floatplane leaves before first light on a line another follows at first
  light; in June 1942 one leaves, at first light.
- A snooper within reach of a patrol of 40 is alive after 15 minutes in more than half of 200 seeded trials (it is
  dead in nearly all of them on main).

### 3.4 How a strike is made up, and who it goes for

Three things the model lacks: a deck holds only so many aircraft at once; Japan's carriers struck as one body and
America's deckload by deckload; and a squadron went for one ship.

**S1. The deckload.** A deck spots for one launch no more aircraft than leave the foremost its run:

```
deckload = floor((flightDeck.lengthM − DECK_RUN_M) × flightDeck.widthM ÷ DECK_SPOT_M2)
```

with `DECK_RUN_M` 100 and `DECK_SPOT_M2` 105. Judgement, fitted to one recorded launch and checked on four: Lexington
sent 50 in one launch on 7 May 1942 (the formula gives 50) [CS]; Yorktown 35 at Midway and Enterprise 33 then 24 (36)
[MI]; Hornet 29 at Santa Cruz (36) [SC]; Japan's four carriers 108 between them at Midway, 27 each if shared evenly
(Soryu 28, Hiryu 29, Akagi and Kaga 43) [N]. It gives Shokaku 39, Zuiho 17, Ryujo 12, an Essex 50, an Independence 14.
`deckload(shipClass)` lives in `air/wind.ts` beside the deck's other rules. A base or a catapult ship has no such
limit.

**S2. A strike is ordered in deckloads.** New `planStrike(state, world, side, plan): Flight[] | string` in
`flights.ts`, used by the staff, by `OrderStrike` and `OrderBaseAttack` in `command.ts`, and by the bench's opening
orders, in place of their calls to `planFlight` for those two missions. For a carrier it cuts the parts into deckloads
and plans one flight for each; for a base or a catapult ship it plans one flight as now.

- The bombers are taken a squadron at a time, a squadron split only where it must be. Order: dive bombers, then
  torpedo and level bombers (sourced: "The order of launching was (1) fighters for patrol; (2) dive bombers; (3)
  torpedo planes; and (4) fighters to accompany the torpedo planes" [MI]). Where the practice is `force` (below),
  every second carrier of the task force, in the order of their ship ids, takes torpedo bombers first, so a wave has
  both kinds (sourced that waves had both in like numbers: 36 of each at Midway [N], 21 and 20 at Santa Cruz [Wk-SC];
  that each carrier gave one kind is how the Midway bench's opening orders already have it, and is judgement).
- The cut: the number of deckloads is the strike's aircraft over the deckload, rounded up. The escort is shared evenly
  among them (the odd ones to the last) and counts toward each load; each load is then filled with bombers in the
  order above until it is full. So Enterprise's 33 dive bombers, 14 torpedo planes and 10 fighters at Midway come out
  as 31 dive bombers with 5 fighters, then 2 dive bombers and the torpedo planes with 5; she sent 33, then the rest
  [MI].
- The deck sends them one after another by the rule it has now (a flight waits in `arming` while another is being
  spotted, warmed or launched). Each flight's fuel runs from its own launch, so a first deckload that waits for a
  second burns fuel doing it. That is deferred departure, and what it cost Hornet's fighters at Midway, with no rule
  written for it.

**S3. Waves.** `Flight.wave?: number`. Flights of one wave wait for each other in `formingUp` until all have formed up
or the first has waited `WAVE_WAIT_SECONDS` (2,700); they leave together and fly at the slowest's cruise. Which
flights share a wave is the navy's practice (`practice.strike.together`):

- `force`: deckload k of every carrier in the task force is wave k. The staff orders the force's carriers together:
  when one carrier's staff turn decides on a strike, every carrier of the task force with bombers ready is ordered at
  the same aim in that turn. Japan [N, Wk-ES, Wk-SC].
- `carrier`: a carrier's own deckloads are one wave: deferred departure. The United States to July 1942 ("Deferred
  departure was used, and the launching required about an hour" [MI]).
- `deckload`: no wave: each deckload goes as it forms up. The United States from August 1942 ("Beginning at 0830, the
  Hornet launched two waves… each of the three waves of planes proceeded toward the target independently" [SC]). The
  month is judgement between those two sourced days.

Each flight still navigates on its own (section 3.2), finds or fails on its own, and is met by the patrol as its own
raid (section 3.6). `WAVE_WAIT_SECONDS` is judgement: long enough for a second deckload of 36 to be spotted, warmed
and sent (about 41 minutes by the deck's own arithmetic).

**S4. A squadron's ship.** When a strike begins its attack, `planSections` gives each squadron in it a ship
(`AttackSection.aim?: string`, a ship id), and each section follows its squadron.

- The ships that count: those afloat whose worth (`TARGET_VALUE`, with the admiral's objectives and the "finished"
  tenth as now) is at least 0.6 of the highest there. With carriers present that is the carriers; with none, the
  heaviest ships.
- Squadrons are dealt among them, largest first, each to the ship with the fewest aircraft already told off for her
  for each point of her worth. Aircraft of other flights now attacking the same force count, so a squadron arriving
  while another is on one carrier takes the next.
- When its moment comes a section goes for its squadron's ship with chance `FOLLOW_SHARE` (0.85); otherwise, or if she
  has sunk or been abandoned, it draws by the present lottery among all the ships.

Sourced that squadrons took a ship each and that some aircraft went at escorts all the same: three squadrons on three
carriers at Midway [MI]; at Santa Cruz "One bomb hit" each on South Dakota and San Juan, and at Eastern Solomons
"about 10 dive bombers" on North Carolina [SC, ES]. 0.85 and 0.6 are judgement.

The `TARGET_VALUE` table is not changed. Raising a carrier's worth was the scratch switch of section 1.3; it is not
the mechanism.

Constants:

| Name | Value | Status |
| --- | --- | --- |
| `DECK_RUN_M`, `DECK_SPOT_M2` | 100; 105 | Judgement, fitted to Lexington's 50 and checked on four recorded launches |
| `WAVE_WAIT_SECONDS` | 2,700 | Judgement |
| `FOLLOW_SHARE` | 0.85 | Judgement; that some went at escorts is sourced |
| Ships that count | Worth at least 0.6 of the highest | Judgement |

Files: `air/flights.ts`, `air/wind.ts`, `air/staff.ts`, `air/attack.ts`, `air/strike.ts`, `air/types.ts`,
`air/airBench.ts`, `command.ts`, `view.ts` (a flight's `wave`), `src/ui/panels/FlightDeck.tsx` (deckloads shown in
order).

Tests:

- `deckload` gives 50 for the Lexington class, 36 for the Yorktown class, 28 for Soryu.
- A Yorktown-class carrier ordered to send 33 dive bombers, 14 torpedo planes and 10 fighters makes two flights, 31
  dive bombers and 5 fighters in the first, and the second is not spotted until the first is off.
- With the practice of June 1942 the first waits for the second and they leave together, the first with that much less
  fuel; with that of October 1942 it does not wait.
- Two Japanese carriers of one force ordered together send a first wave with dive bombers from one and torpedo planes
  from the other, leaving together; their second deckloads are the second wave.
- Two squadrons arriving on a force with two carriers take one each; a third flight arriving during the attack takes
  the carrier with fewer aircraft on her; with one carrier sunk, all go for the other.
- Over 200 seeded trials about 85% of sections drop at their squadron's ship.

### 3.5 Decks and hangars

The vulnerability exists (section 1.5). What is added is the state that made it deadly: a strike held armed, a change
of load, and where each navy kept its armed aircraft.

**L1. A held strike.** `Flight.hold?: true`. A strike planned with `hold` has no target. It is armed (its arming time
runs as now) and then waits in `arming`: it is not spotted and does not take the deck. `FlightPlan` gains `hold?:
true` and `load?: 'ships' | 'land'`; `Flight` gains `load`. Only the first deckload is held.

- An order for a strike or a base attack from that home takes the held aircraft: `planStrike` dissolves the home's
  held flights first, and the new flight's arming is already done for as many of each squadron as were held with the
  load the target needs (`ships` for ships at sea, `land` for an airfield or locks; a harbour's ships take either).
  The rest arm as now.
- A held flight is not a strike out: `runHome`'s test that a home is already striking passes over it.
- The staff holds one: by day, a carrier or base that is threatened (the test `runHome` already makes for its patrol)
  and has bombers ready and no strike ordered or out, holds its first deckload armed for ships. Sourced for both
  navies: Yorktown's 17 dive bombers "held in reserve" [MI], Hornet's "striking group on the alert" [SC], the half of
  Japan's aircraft kept for ships at Midway [Wk-MI].
- The player: a new command `HoldStrike { squadrons: FlightPart[]; load: 'ships' | 'land' }`. `CancelFlight` stands it
  down, as it does any flight not yet off. `OrderStrike` and `OrderBaseAttack` release it as above.
- A held strike is ready sooner: by the deck's arithmetic a Japanese carrier sends 27 held aircraft 31 minutes after
  the order, against 56 to 66 from cold. Recorded: 25 minutes at Eastern Solomons, 42 at Santa Cruz (section 2.6).

**L2. A change of load.** A torpedo-capable aircraft armed for ships carries a torpedo, and for land a bomb; a dive
bomber's bomb differs too. A held flight ordered at a target its load does not suit changes it: that takes
`REARM_FACTOR` (1.5) times its arming time, and the weapons taken off lie in the hangar or on the deck until
`LOOSE_SECONDS` (1,800) after the change is done (`Flight.loose?: SimTime`). Sourced that it happened and what it cost
(the attack planes "being re-equipped with #80 land bombs", the "Induced explosions" [N]; "bombs and torpedoes were
stacked around the hangars" [Wk-MI]); the two figures are judgement. (That the change at Midway took something like an
hour and a half is from memory, not opened.)

**L3. A second raid.** A carrier's staff with a held strike, no report of ships less than three hours old, and a raid
of its own task force's carriers on an enemy airfield that has come back with the field still working, orders the held
strike at that field once. That is the order Nagumo gave at 07:15; a ship report arriving while the load is being
changed finds the carrier as it found his. Claude's call: section 9.

**L4. The fire load.** `aircraftAboard` moves from `attack.ts` to a new `air/readiness.ts` as `fireLoad(state, world,
shipId, warned): number`, 0 to 1, the sum below over 30, capped at 1. `combat/damage.ts` is not touched: it is handed
this number where it is handed `aircraftAboard`'s now.

| Aircraft aboard | Weight each | Status |
| --- | --- | --- |
| Armed and not yet off, in a navy that arms in its hangars (`practice.strike.armedIn: 'hangar'`) | 1 | As now |
| Armed and not yet off, in a navy that arms on deck (`'deck'`) | 0.5 | Judgement: a bomb among a deck park burns in the open and its aircraft can go over the side; in a closed hangar the blast and the fire are held in |
| The same, while its load is being changed or lies loose | 1.5 times the above | Judgement |
| In a flight not yet off, not armed (fighters) | 0.5 | As now |
| Just landed, being serviced | 0.3 | As now |
| Struck below, unarmed | 0.3; or 0.1 where the navy purges its fuel lines (`practice.fuelPurged`) and the raid was seen coming (`warned`) | 0.3 and 0.1 are the present Japanese and Allied figures; the condition is sourced [MI, SC], and Lexington in May 1942, before the practice, now reads 0.3 |

`warned` is that the raid was detected before its attack began. The owner sees the number in the view
(`FlightDeckView.fireLoad`, with the count armed and the count loose) and the flight deck panel shows it; the enemy
does not.

Not built: a held strike parked on an American deck does not stop her landing aircraft, as a deck park did (section
10).

Constants:

| Name | Value | Status |
| --- | --- | --- |
| `REARM_FACTOR` | 1.5 | Judgement |
| `LOOSE_SECONDS` | 1,800 | Judgement |
| Fire load weights | As the table | As marked |

Files: `air/readiness.ts` (new), `air/attack.ts`, `air/flights.ts`, `air/staff.ts`, `air/types.ts`, `command.ts`,
`view.ts`, `src/ui/panels/FlightDeck.tsx`, `src/ui/panels/AirOperations.tsx`.

Tests:

- A held deckload ordered at a contact is spotted at once, and is off about half an hour sooner than the same aircraft
  ordered cold.
- A Japanese carrier with 27 aircraft held armed reads a fire load of 0.9 or more, and one bomb sets every hangar
  compartment near it burning at 0.5 or more; the same carrier with those aircraft away reads under 0.2.
- An American carrier of October 1942 with 30 unarmed aircraft below reads 0.1 when the raid was seen coming and 0.3
  when it was not; one of May 1942 reads 0.3 either way.
- A held strike armed for ships and ordered at an airfield is not spotted until 1.5 arming times have passed, and her
  fire load is higher during the change and for 30 minutes after than before it.
- The staff holds a deckload when threatened with nothing to strike, and releases it at the first report with a course
  and speed.
- A Japanese carrier whose raid found the field still working, with no ships reported, begins changing her held
  strike's load; with a ship report in hand she does not.

### 3.6 Height

Now every aircraft is at one height, and a patrol meets the whole of every raid it is warned of. Height is added as
one number a body of aircraft, and three consequences: what a patrol can see, what it can reach, and where it is
afterwards.

**H1. The heights flown.** From the navy's practice (section 4): dive bombers go out and tip over at `strike.diveFt`,
torpedo planes come in at `strike.torpedoFt`, level bombers at `strike.levelFt`; a patrol stands at `patrol.capFt`. A
base's aircraft use their navy's figures. `air/height.ts` (new) gives `levelsOf(state, world, flight): Level[]`: a
strike's bombers grouped by the height their kind of attack flies at (`weaponOf` already says which), its fighters
shared among the levels in proportion to the bombers at each.

```ts
interface Level { altitudeFt: number; kind: AttackKind; parts: number[]; bombers: number; escorts: number }
```

A flight keeps `altitudeFt` (its highest level, or its patrol height) for the view and for later work; the levels are
worked out when wanted.

**H2. What is seen.** A raid is `detected` as now, by radar or by eye, and that gives its range and bearing. Its
height is another matter:

- `direction.ts` answers `heightKnown(state, world, watcher, raid): boolean`. In this build it is false for every set,
  and a patrol goes by its own eyes (the next rule). That is true of May 1942, when the height "was not determined",
  and not of August and October, when the plot gave one (section 2.4). It is left so because a height alone is the
  lesser half of fighter direction: what the director could do with it (one raid at a time, a radio circuit that
  jammed, fighters sent late) is the next job's, and with the height switched on and none of that, every fighter would
  reach every bomber. The seam is here.
- A patrol sees a level of a raid it meets if the level is within `SIGHT_LEVEL_FT` (5,000) of the patrol's own height.
  Sourced at its edges: fighters at 10,000 feet met an enemy "1,000 or 2,000 feet" above them; a patrol at 10,000 did
  not reach bombers at 17,000; a patrol at 10,000 to 12,000 "overran" torpedo planes at 5,000 [CS, MI]. 5,000 is
  judgement between them.
- The ships see a low level (at or under `LOW_FT`, 6,000) at the lookouts' distance, as now. A high level they see as
  it tips over, `PUSH_OVER_SECONDS` (40) before its first bombs (sourced: "not seen until they were well into their
  dives" [SC]; the first sighted "at 12,000 feet" already diving [ES]; 40 is judgement, about the length of a dive
  from 15,000 feet).
- So `detectFlights` changes for the eye, and not for radar: lookouts find a raid at their distance if it has a low
  level, or a level within `SIGHT_LEVEL_FT` of a patrol standing over the force (the patrol's eyes); a raid that is
  all high, over a force with no radar and no patrol near its height, is found as it tips over.

**H3. The meeting, level by level.** `meetRaid` is reworked. When a patrol meets a raid (at `CAP_COVER_NMI` if the
raid was detected, else as the attack begins, as now), each patrol flight's free fighters (H5) are shared among the
raid flights then coming in on the place and not yet met, in proportion to their aircraft; then, for the raid in hand,
among its levels:

- (a) Levels the patrol sees, in proportion to their aircraft. Of the fighters sent at a level above them the share
  that gets there is

  ```
  reach = min(1, climbFtPerMin × minutes ÷ (level − patrol height))
  ```

  where `minutes` runs from the meeting to that level's first release (the distance still to fly at the raid's speed,
  and `RELEASE[kind].first`). At or below the patrol's height `reach` is 1. Those fight as now: the level's escorts
  first, the free fighters among its bombers, whose aim is spoiled (`harried`).
- (b) A low level the patrol did not see is met over the ships: by `SURPRISED_SHARE` (0.4, the present figure for a
  raid met late) of the fighters not sent under (a).
- (c) A high level the patrol did not see is met in retirement: `SURPRISED_SHARE` of the fighters still free when its
  last section has dropped fight it then. Its bombs have gone; its aim was not spoiled.

A raid not detected at all is met as now, by `SURPRISED_SHARE`, and its levels by (b) and (c).

**Directed or not.** `direction.ts` answers `directed(state, world, watcher): boolean`: the force or base has a
working air-search radar and its navy's practice has a fighter director (`practice.patrol.directed`). A directed
patrol commits (H5) only the fighters it sent. An undirected one goes for what it sees: when it meets a raid, all its
free fighters are committed to that raid, whatever share of them got into the fight. Sourced for each: "The Lexington
fighter director, who was directing fighters for both carriers" [CS]; the Japanese at Midway "concentrated their
fighters on the low-flying VT's so that few were in position to interfere when our dive bombers arrived" [MI]. This is
the whole of fighter direction in this build, and the seam for the job that follows.

`StrikeMeeting` gains `levels: { altitudeFt; kind; seen: boolean; engaged: number; when: 'approach' | 'over' |
'retiring' }[]`, so the report and the chart can say what happened at each height. `Interception.harried` becomes a
property of each level, and `runSection` asks for its section's.

**H4. Climb.** Aircraft data gains optional `climbFtPerMin`: the mean rate to 20,000 feet, not the best rate at sea
level. Section 4 gives the three values to add and their status. A fighter without one climbs at
`DEFAULT_CLIMB_FT_PER_MIN` (1,500, judgement).

**H5. Where a patrol is afterwards.** `Flight.committed?: { count: number; altitudeFt: number; until: SimTime }[]` on
a patrol flight. Fighters that fought under (a) or (b) are committed at that level's height until the raid they fought
has made its last drop, plus `REFORM_SECONDS` (300), plus the time to climb back to their station at their rate. A
patrol's free fighters are its strength less those committed, and stand at its station height. So fighters that went
down on torpedo planes are not there, and not high, when dive bombers come ten minutes behind; and fighters busy with
one raid are not the ones that meet the next. Sourced as the event (Midway, twice [MI]); `REFORM_SECONDS` is
judgement.

**H6. Stationing patrols.** `AirOrder` gains `capFt?: number` (the practice's figure when unset) and `lowCap?:
number`, a number of the patrol's fighters kept at `LOW_PATROL_FT` (2,000). `SetAirOrders` carries both. The patrol is
then two flights, high and low. The staff sets neither: it flies the practice's height with none low. The player's
trade is plain: fighters kept low meet torpedo planes on the way in and see nothing above 7,000 feet.

**H7. The inner air patrol.** Where `practice.patrol.inner` is set (8 for the United States), the duty carrier
(section 3.3) keeps that many of her dive bombers out of every strike while a raid threatens, and flies them as a
patrol at `LOW_PATROL_FT`. `planFlight` allows dive bombers in a patrol flight with `low: true`; in a patrol flight
every aircraft fights by its own `airCombat` (a Dauntless's is 3). Sourced three times (section 2.1). The smallest
piece of this section and the first to drop if time is short.

**What it does to the recorded days**, to check the rules against, not to tune them to:

- Midway, 10:20. An undirected patrol. Torpedo planes at 1,500 feet are seen by the ships at 12 miles and met under
  (b); every free fighter goes down after them and is committed low until that attack is over and it has climbed back,
  a quarter of an hour or so. Dive bombers arriving in that time meet no one before they drop.
- Coral Sea, 8 May. Radar at 68 miles, height not known; the patrol at 10,000 feet. Torpedo planes (5,000 feet by the
  practice file) are seen and met; dive bombers at 17,000 are 7,000 feet above and are met in retirement. As recorded
  [CS].
- Santa Cruz. The same heights and the same result, for a different reason on the day: "most enemy aircraft were
  intercepted too late, often not until they had completed their attack" [SC].
- Eastern Solomons, where the model departs. The practice files put the patrol at 10,000 feet and Japan's dive bombers
  at 17,000, so they are met only in retirement. On the day the bombers were at 12,000 with the patrol's sections
  between 10,000 and 15,000: 11 of 38 pilots were at them before or as they dived, 7 more after, 12 were held by the
  escort, and about six of 36 dive bombers were stopped before release [ES].
- Midway, noon, the same departure and a larger one. Hiryu's 18 dive bombers came in at 8,000 to 10,000 feet, under
  Yorktown's patrol, and eight broke through [MI]; the model has them at 17,000 and lets all 18 dive.

The last two are the cost of one height a navy (section 9, call 18; section 10).

Constants:

| Name | Value | Status |
| --- | --- | --- |
| `SIGHT_LEVEL_FT` | 5,000 | Judgement, between sourced cases |
| `LOW_FT` | 6,000 | Judgement; torpedo planes came in at 5,000 to 6,000 feet (sourced) |
| `PUSH_OVER_SECONDS` | 40 | Judgement |
| `REFORM_SECONDS` | 300 | Judgement |
| `LOW_PATROL_FT` | 2,000 | Sourced (Lexington's low patrol, [CS]) |
| `DEFAULT_CLIMB_FT_PER_MIN` | 1,500 | Judgement |

`WARNED_SHARE` and `SURPRISED_SHARE` keep their values.

Files: `air/height.ts` (new), `air/direction.ts`, `air/attack.ts`, `air/strike.ts`, `air/staff.ts` (`keepPatrols`,
`setCap`), `air/flights.ts`, `air/types.ts`, `command.ts`, `view.ts`, the aircraft schema and three aircraft files.

Tests (`air/height.test.ts`, new):

- A raid of torpedo planes at 1,500 feet and dive bombers at 17,000 on a force with no radar and a patrol at 13,000:
  no fighter reaches the dive bombers before they drop, some fight them after, and their sections are not `harried`.
- The same raid on a patrol at 16,000 feet: the dive bombers are met on the way in.
- `reach` for F4F-4s at 10,000 feet with ten minutes in hand is 1 for a level at 15,000 and 0.75 for one at 20,000;
  for A6M2s it is 1 for both.
- An undirected patrol that meets torpedo planes has no free fighters for dive bombers ten minutes behind; a directed
  one has those it did not send.
- A raid of dive bombers alone at 17,000 feet on a force with no radar and no patrol up is not detected until 40
  seconds before its first bombs.
- Two raids ten minutes apart: fighters committed to the first are not counted against the second, and are again once
  the first has gone and they have had time to climb.
- A patrol with four fighters ordered low meets a low level on the way in with those four.
- With dive bombers in a low patrol, a torpedo raid loses aircraft to them.

### 3.7 The air action: torpedoes in the water, bombs on a hull, and the helm

Now a section's run is one roll: her speed enters as a factor of 1, 1.4 or 2 and her helm not at all. Ships under air
attack have no place or motion of their own unless a surface action happens to be on. This part gives them both, puts
air torpedoes in the water as ships' torpedoes are, and tests a dive bomber's bomb against the hull where she has
steered to.

**A1. The air action.** `state.airActions: { taskForceId: number; began: SimTime }[]`. One opens for a task force at
sea when a raid on it is met on the way in (`approach`) or begins its attack (`beginAttack`), whichever is first. It
closes when, for `AIR_ACTION_QUIET_SECONDS` (120), no enemy flight is attacking the force or inbound on it within
`CAP_COVER_NMI`, and no air torpedo dropped at it is running. While it is open:

- Its ships have a place and motion of their own, as in a surface action: `enterBattle` and `leaveBattle`
  (`combat/engagement.ts`) are exported and used. The force gets `battle = { heading: its course, speedKnots: the best
  its ships make together, mode: 'orders', gunsFree: true }`.
- `battleStep` gains a second pass, after its engagements, over the forces of `state.airActions` that are in no
  engagement: `steer`, then `moveShip` for each ship with the same guard against the land, each ship added to
  `inBattle` so the torpedoes are run against her, and the force put where its guide is. No guns, no `forceAi`. A
  force already in a surface action when a raid arrives is moved by its engagement as now; the air action adds only
  the helm orders of A5.
- `tick` (`step.ts`) runs `battleStep` at the theatre's pace when there are air actions and the war is not hot, as it
  does for engagements, so the ships work up to speed while the raid comes in.
- `updateEngagements` does not take a force in an air action out of battle, and sets `state.hot` while any flight is
  in its attack on such a force or an air torpedo is running. So the attack itself is stepped by the second.
- `theatre` counts such forces as engaged: it does not move them along their routes, and `turnIntoWind` leaves them be
  (`holdsCourse` is passed the same set).
- When it closes and the force is in no engagement, `leaveBattle` puts it back on its route, as after a surface
  action.

New file `air/action.ts`: `airActionStep(state, world)`, called by `tick` each second while hot, before `battleStep`.
It opens and closes actions, calls `stepAttack` for each flight attacking a force at sea, and gives the helm orders of
A5.

**A2. A carrier evading does not fly aircraft.** No rule is added: `deckPace` already reads a ship's own heading and
speed in action, and a carrier circling under attack has no wind down her deck. A carrier held into the wind to launch
is a carrier on a steady course, which A4 punishes: the recorded bargain [MI].

**A3. A torpedo section's run.** A section's time `at` becomes the moment it drops, not the moment its torpedoes
arrive.

- `TORPEDO_RUN_IN_SECONDS` (60) before `at`, it commits: the bearing it comes in on is fixed then, from its ship's
  heading at that moment, `TORPEDO_BOW_DEGREES` off either bow by turns as now. From then the defenders see it
  (`AttackSection.commit = { time, shipId, from }`).
- At `at` its losses to her fire are taken as now. Each aircraft left drops one torpedo, from a point `dropYards` from
  the ship on the committed bearing, the aircraft `TORPEDO_ABREAST_YARDS` (100) apart across it:

  ```
  dropYards = clamp(DROP_YARDS[experience] + DROP_YARDS_PER_FIRE × fire, 300, 2000) × (0.75 + 0.5 × roll)
  ```

  with `DROP_YARDS` 300 for veterans, 500 trained, 800 green, `DROP_YARDS_PER_FIRE` 20 for each unit of fire as the
  model weighs it, and `roll` one roll of the `air` stream for the section. Sourced that crews dropped from 300 to
  2,000 yards and from further in heavier fire (Lexington 500 to 1,200; Hornet 300 to 800 and over 1,000; Enterprise
  1,000 to 2,000; one at Yorktown from 2,000 "in the face of the fire" [CS, SC]); the rule and its figures are
  judgement, and give about 1,100 yards against Lexington's fire and 1,300 against Enterprise's in October.
- `reliability` (`combat/torpedo.ts`) is rolled at the drop, not at the hit: a torpedo that fails dives, breaks up or
  runs wild and is not put in the water. For the Type 91 that is 0.95 by the present figures and for the Mark 13 of
  1942 0.67; the record has three of nine Mark 13s "seen to make erratic runs" [CS].
- Each that runs is aimed with `leadCourse` at the ship as the pilot judges her:

  ```
  judged speed   = her speed × (1 + AIM_SPEED_ERROR × e1 ÷ skill)
  judged heading = her heading + AIM_HEADING_ERROR_DEGREES × e2 ÷ skill + TURN_SEEN × her turn rate × run seconds ÷ 2
  course         = lead course + AIR_GYRO_DEGREES × e3
  ```

  `e1` to `e3` are bell rolls from the `air` stream: twelve rolls summed, less six, which has a mean of nothing and a
  spread of one (`bellRoll` in `air/action.ts`; the simulation has no other, and A4 uses it too); `skill` is
  `EXPERIENCE_FACTOR`. Where no lead course exists it is dropped straight at her.
- It is a `Torpedo` in `state.torpedoes` like any other, at the torpedo's own speed and run from its data file, with
  `air: { flightId, section }` and, by day, `sighted: true` (the drop is seen). `stepTorpedoes` runs it against the
  hull as it does a ship's, does not roll `reliability` again for one with `air`, and its event carries `air` so the
  hit is counted into that section's run.
- The attack ends when every section has dropped and the flight's torpedoes have hit, run out, or run
  `TORPEDO_WATCH_SECONDS` (180); the report is made then, the flight having turned for home at its last drop.

**A4. A dive bomber's bomb.** For a dive section on a ship at sea the chance is replaced by where the bomb falls.

- At `at − DIVE_SECONDS` (35) the section tips over along her length as she then lies: the dive's line is her heading
  at that moment (`AttackSection.line`). From `PUSH_OVER_SECONDS` before `at` the defenders see it.
- At `at − BOMB_LAG_SECONDS` (8) the pilot's sight is on where she will be if she holds the course and speed she has
  then, with an error along her track of `LEAD_ERROR` (0.2) of that run times a bell roll. Her turn in the last eight
  seconds is what he cannot allow for.
- At `at` each bomb falls off that point by a bell roll times `DIVE_SIGMA_ACROSS_M` (25) across the dive's line and
  another times `DIVE_SIGMA_ALONG_M` (60) along it, each spread divided by the square root of (`EXPERIENCE_FACTOR` ×
  `spoiled`), where `spoiled` is the present factor for fire, fighters and cloud. A bomb inside her hull's rectangle
  (length and beam, where she is and as she heads at `at`) hits, at that place along her length; one within
  `NEAR_MISS_M` (15) of it is a near miss on that side.
- Hits are applied as now (`applyBombHit`, the fire load of section 3.5, `wreckAboard`).

The two spreads are judgement, set so that a 247 m carrier turning under full helm at 30 knots is hit by about 25
bombs in 100, which is the present base chance, and so nothing else moves: the benches' dive bombing rests on that
figure. What changes is that the helm now makes it. By the design calculation the same ship on a steady course takes
about 42 in 100, and under half helm 34; a battleship 44, 36 and 27; a heavy cruiser 27, 20 and 14; a destroyer 10, 7
and 6; with near misses of 20 to 33 in 100. Recorded, for scale: three hits from 33 dive bombers on two carriers at
Coral Sea with up to 12 near misses; three on Enterprise from 27; three on Hornet from 21; three on Yorktown from the
eight of 18 that broke through to her [Wk-CS, ES, Wk-SC, MI].

Level bombing at sea, and every attack on a harbour, a field or a canal, keep their present chances.

**A5. The helm.** Every `HELM_EVERY_SECONDS` (5) `air/action.ts` orders the helm of each ship in an air action that
the player does not conn. She is told `orderedSpeed` her best, and, first that applies:

1. Torpedoes in the water that she has sighted, within 2,500 yards: she tries 24 headings, 15° apart, running her own
   motion (`moveShip` on a copy) and the torpedoes' tracks `HELM_LOOK_SECONDS` (75) ahead, and takes the heading that
   is hit by fewest, then misses by most, then turns her least. This is combing the tracks where they are parallel and
   more where they are not.
2. A torpedo section committed on her and not yet dropped: she turns to put it right ahead or right astern, whichever
   is the smaller turn. (Sourced: the Japanese carriers at Midway kept Torpedo Six on their quarter; Yorktown
   "steadied on a course parallel to the torpedoes" [MI, CS].)
3. A dive section seen tipping over on her: full helm towards the side it comes from, kept on until it has dropped
   ("generally under the dives or toward the direction from which they started" [CS]).

She sets `combingUntil` a tick ahead, so `steer` leaves her to it, as it does a ship combing in a surface action.
Ships not under attack keep station on the guide by `steer`.

**A6. The conn.** `TakeConn` already asks only that a ship be in action, so the player may take any ship of his in an
air action; A5 then leaves her alone and she answers `SetHelm`. The view gives him what her bridge saw (section 3.8):
torpedo sections from the moment they commit, dive sections from the moment they tip over, torpedoes in the water.
Holding a carrier into the wind to get a strike off, or throwing her about, is his to choose.

**A7. The neighbours' guns by distance.** `runSection` gives a section the target's own fire and a share of every
other ship's heavy guns. The share becomes 0.3 for a ship within 2,500 yards of the target, falling in a straight line
to nothing at 5,000. Sourced: New Orleans at 4,300 yards was "too far away to render effective assistance"; screens
belong "on a 1,500- to 2,500-yard circle" [CS]. Ships have true places in an air action, so a formation that has
opened out under attack covers its carrier the less.

**Calibration.** The pilot's-eye figures of A3 are not known from any source opened. They are set against four
recorded attacks, each a unit test that drives one scripted ship through the real code with the drop range forced to
the recorded one. One attack is a small sample, so the bands are wide.

| Recorded attack | Set-up | Hits for each torpedo dropped, mean of 200 trials |
| --- | --- | --- |
| Lexington, 8 May 1942: two hits; 14 attacked from both bows, some shot down first [CS, Wk-CS] | 270 m, 30 knots; five sections, both bows; Type 91 from 500 to 1,200 yards | 0.08 to 0.30 |
| Enterprise, 26 October 1942: none of nine [SC] | 247 m, 28 knots; three sections, both bows; 1,000 to 2,000 yards | At most 0.08 |
| Yorktown, 4 June 1942: two of the four or five dropped, the ship slowed [MI] | 247 m, 19 knots; two sections, both bows; 500 to 900 yards | 0.25 to 0.60 |
| Shokaku, 8 May 1942: bombs only, from 20 torpedo planes [CS, Wk-CS] | 257 m, 34 knots; four sections, one side; Mark 13 from 900 to 1,100 yards | At most 0.08 |

By the design calculation (the same rules outside the game, 200 trials) the starting values below give 0.26, 0.03,
0.44 and 0.01; the same ships holding their course take 0.44, 0.25, 0.60 and 0.22. If the code lands outside a band
the builder may move `AIM_SPEED_ERROR` (between 0.2 and 0.4), `AIM_HEADING_ERROR_DEGREES` (15 to 30) and `TURN_SEEN`
(0 to 0.25), and nothing else: not the torpedo's speed or run, not her turning, not the recorded range. If those
cannot bring it in, the builder stops and reports. No multiplier goes on a hit, and no share of torpedoes is made to
fail beyond `reliability`.

What the calculation says of the rule, so the builder knows what to expect:

- Range decides most. A 247 m carrier at 28 knots under A5's helm takes 0.46 of torpedoes dropped from 300 to 800
  yards and 0.06 of those dropped from 1,000 to 1,500. Fire is what sets the range, so the screen's guns and the
  patrol do their work there.
- On main the observer's figure for Santa Cruz was 1.07 hits from 12.7 torpedo planes at carriers, 0.08 each. The new
  rule gives less than that from long drops and several times it from short ones.
- A ship that cannot move is hit by nine in ten. The one record of it is fewer: Hornet in tow, one hit from the two or
  three that came at her, and by another ship's count two explosions from six to eight dropped at her and her tug
  [SC]. Torpedoes that ran under, had not armed or broke up on entry would account for it; none of that is modelled,
  no source for it was opened, and the gap is left open and listed in section 10, not closed with a constant.

Constants:

| Name | Value | Status |
| --- | --- | --- |
| `AIR_ACTION_QUIET_SECONDS` | 120 | Judgement |
| `TORPEDO_RUN_IN_SECONDS` | 60 | Judgement |
| `TORPEDO_ABREAST_YARDS` | 100 | Judgement |
| `DROP_YARDS`, `DROP_YARDS_PER_FIRE` | 300, 500, 800; 20 | Judgement; the range of recorded drops is sourced |

| `AIM_SPEED_ERROR`, `AIM_HEADING_ERROR_DEGREES`, `TURN_SEEN`, `AIR_GYRO_DEGREES` | 0.35; 25; 0; 2 | Judgement, calibrated as above |
| `TORPEDO_WATCH_SECONDS` | 180 | Judgement |
| `DIVE_SECONDS`, `BOMB_LAG_SECONDS`, `LEAD_ERROR` | 35; 8; 0.2 | Judgement; bombs "released at from 1,500 to 2,000 feet" [ES] fall for about five seconds |
| `DIVE_SIGMA_ACROSS_M`, `DIVE_SIGMA_ALONG_M` | 25; 60 | Judgement, set to give the present chance against a ship under full helm |
| `NEAR_MISS_M` | 15 | Judgement |
| `HELM_EVERY_SECONDS`, `HELM_LOOK_SECONDS` | 5; 75 | Judgement |
| Neighbours' share | 0.3 within 2,500 yards, none beyond 5,000 | 0.3 as now; the distances sourced [CS] |

`RELEASE` keeps its values; its comment ("from memory, UNSURE") can now cite the dives "at intervals of about 7
seconds for a period of approximately 4 minutes" [ES], which is a section every 20 to 30 seconds.

Files: `air/action.ts` (new), `air/strike.ts`, `air/attack.ts`, `air/types.ts`, `combat/engagement.ts`,
`combat/torpedo.ts`, `state.ts` (`airActions`, `Torpedo.air`), `step.ts`, `air/wind.ts` (`holdsCourse`'s set),
`view.ts`. `combat/damage.ts`, `combat/kinematics.ts` and `ai/battleAi.ts` are used and not changed.

Tests (`air/action.test.ts`, new), beside the four calibration cases:

- A strike on a force at sea opens an air action, its ships get places of their own and work up to speed, the war
  steps by the second while sections go in, and after it the force is back on its route.
- A torpedo dropped at a ship is in `state.torpedoes`, runs at its type's speed, and hits her if she holds her course
  and misses if she turns as A5 orders, in a set-up built for it.
- A 28-knot carrier attacked from both bows from 1,000 to 1,500 yards is hit by torpedoes at least twice as often
  holding her course as steered by A5 (the calculation: five times), and by dive bombers at least 1.4 times as often
  (1.7).
- A conned ship is not steered by A5 and answers `SetHelm` during an attack.
- A carrier ordered to launch while she is circling under attack launches nothing until it is over.
- A section's fire is less with the screen at 5,000 yards than at 2,000.
- A harbour raid and a raid on a field give the same results as before for the same seed.
- Determinism: the same seed gives the same attack, second by second.

### 3.8 What the player sees

Through the view only, as everything is. The globe first, zoomed in and out, then the flat chart.

- **Heights.** `FlightView.altitudeFt` for the side's own flights. A patrol over a force or base is labelled with its
  height in thousands of feet; a low patrol is drawn as a second, smaller mark inside the first; fighters that have
  been drawn down are shown at the height they are at until they are back. An enemy raid's `RaidView` gains `levels: {
  altitudeFt: number; aircraft: number; kind: 'high' | 'low' }[]`, holding only the levels the side has seen (section
  3.6, H2); a raid known only by radar shows range, bearing and numbers and says its height is not known. Each seen
  level is its own mark, the high one set off from the low so both read at a glance. This replaces the line in
  `doc/interface.md` that a patrol's height is not drawn "since height is not modelled".
- **The attack.** `strikes.ts` draws runs from what the model now holds: a torpedo section's line from its commit to
  its drop point, then its torpedoes, which are real and come through `view.torpedoes` (the cosmetic `running` time in
  `RUNS` goes); a dive section from its tipping over, along its line. The defender is shown a section only from the
  moment his ships see it. `strikeView.ts` and `strikeWatch.ts` name each level and what met it ("dive bombers at
  17,000 feet, not seen until they dived; met in retirement by six fighters").
- **The ship's side of it.** `view.airActions: { taskForceId; began }[]` for the side's own forces, and its ships in
  one have places of their own on the chart as in a surface action, so the ship panel's conn works as it does there.
- **The deck.** `FlightDeck.tsx` shows deckloads in their order, a held strike with its load ("held, armed for
  ships"), a change of load with its time left, and the fire load as a plain word and a number ("Fire risk: grave,
  0.9") for the owner only. `AirOperations.tsx` gains the patrol's height and the number kept low, and the order to
  hold a strike. Controls keep their size on and off, and a mark that comes and goes keeps its room (the rule in
  `CLAUDE.md`).
- **Search.** The strike plot (`strikeTargets.ts`) draws a contact's track made good where it has one, and the aim the
  order would take. A planned search draws its lines with the dog-leg home between them.
- **Reports.** A missed strike says how far it hunted; a strike that took a lesser force says it found no carriers; a
  scout that attacked says so.

## 4. Data to add under `src/data/`

### 4.1 A new kind: `airPractice`

One file a navy and date, `src/data/airPractice/<navy>-<yyyy>[-<mm>].json`, on the pattern of
`src/data/nightFighting/`: a navy's practice on a day is its latest entry on or before it. The schema goes in
`src/sim/data/schema.ts` as `airPracticeSchema` (a `z.strictObject` with `...sourced`), the type `AirPractice` is
exported, and the kind is registered in `src/sim/data/assemble.ts` and `check.ts` as `nightFighting` is. Its rule, for
the data test: every navy with a class that has a flight deck has an entry dated on or before 7 December 1941, and no
navy has two entries of one date.

```ts
export const airPracticeSchema = z.strictObject({
  navy,
  /** The day this practice came in. */
  from: date,
  search: z.strictObject({
    /** Who flies a carrier force's search, in the order they are called on. */
    flownBy: z.array(z.enum(['carrierAttack', 'carrierScout', 'floatplane'])).min(1),
    /** Whether one carrier of a group flies all its carrier aircraft's searches. */
    dutyCarrier: z.boolean(),
    /** The most carrier aircraft a group gives to one search. */
    carrierAircraft: z.number().int().min(0),
    rangeNmi: z.number().positive(),
    /** Degrees between neighbouring lines. */
    lineDegrees: z.number().positive(),
    /** The sector searched with a report to steer by, and with none; 360 is all round. */
    sectorWithReport: z.number().positive().max(360),
    sectorWithout: z.number().positive().max(360),
    /** Aircraft flying each line together. */
    perLine: z.number().int().min(1).max(2),
    /** 2 where a second aircraft followed each line later, to see what the first passed in the dark. */
    phases: z.number().int().min(1).max(2),
    /** What a carrier's scout does on finding the enemy. */
    onContact: z.enum(['attack', 'hold']),
    /** The bomb a carrier's scout carried, where it carried one. */
    scoutBombKg: z.number().positive().optional(),
  }),
  strike: z.strictObject({
    /** Who leaves together: a carrier's deckloads, each deckload alone, or the task force's carriers as one wave. */
    together: z.enum(['carrier', 'deckload', 'force']),
    diveFt: z.number().positive(),
    torpedoFt: z.number().positive(),
    levelFt: z.number().positive(),
    /** Where aircraft are armed and wait. */
    armedIn: z.enum(['deck', 'hangar']),
  }),
  patrol: z.strictObject({
    capFt: z.number().positive(),
    /** Whether fighters are directed from the ship on a radar plot. */
    directed: z.boolean(),
    /** Dive bombers kept as a low patrol against torpedo planes. */
    inner: z.number().int().min(0),
  }),
  /** Whether fuel lines are drained and filled with inert gas when a raid is coming. */
  fuelPurged: z.boolean(),
  ...sourced,
})
```

The entries. "S" is sourced (the key says where, section 11); "J" is judgement, and each file's `notes` says which
figures are which, in the words below.

| Field | `japan-1941` (7 December 1941) | `unitedStates-1941` (7 December 1941) |
| --- | --- | --- |
| `search.flownBy` | floatplane, carrierAttack. S [W, N] | carrierScout. S [W, CS, ES, SC] |
| `search.dutyCarrier` | false. J | true. S [SC, MI] |
| `search.carrierAircraft` | 12. S: 12 on 7 May 1942 [Wk-CS]; two at Midway [N] | 18. S: 18 on 8 May 1942 [Wk-CS] |
| `search.rangeNmi` | 300. S [N] | 200. S [CS] |
| `search.lineDegrees` | 23. S [N] | 20. S: 18 aircraft all round [CS, Wk-CS] |
| `search.sectorWithReport` | 90. S: 140° to 230° on 8 May [Wk-CS] | 180. J: ten scouts toward the last report on 7 May, the width not given [CS] |
| `search.sectorWithout` | 150. S [N] | 360. S [CS] |
| `search.perLine` | 1. S [N] | 1. S [CS] |
| `search.phases` | 1. S [W, PT] | 1. J |
| `search.onContact` | hold. S [Wk-ES, Wk-SC] | hold. J: the scouts of 8 May held contact |
| `search.scoutBombKg` | none | 227. S: "one 500-pound" [CS] |
| `strike.together` | force. S [N, Wk-ES, Wk-SC] | carrier. S: "Deferred departure" [MI] |
| `strike.diveFt` | 17,000. S for two days of four [CS, SC]; 12,000 at Eastern Solomons [ES] and 8,000 to 10,000 (Hiryu's) at Midway [MI]. Taking the higher is J | 17,000. S [CS, MI, SC]; 14,000 to 14,500 twice [MI, ES] |
| `strike.torpedoFt` | 5,000. S [MI]; 6,000 at Santa Cruz [SC] | 1,500. S [MI] |
| `strike.levelFt` | 15,000. S: "eight horizontal bombers… at 15,000 feet" [ES] | 20,000. S: the Army's bombers at Midway [MI] |
| `strike.armedIn` | hangar. S [W] | deck. S [W] |
| `patrol.capFt` | 13,000. J: no source opened gives it | 10,000. S [CS, SC] |
| `patrol.directed` | false. S: "the poor control of the Japanese CAP" [Wk-MI, MI]; that its carriers had no radar then is from memory, not opened | true. S [CS] |
| `patrol.inner` | 0. J | 8. S [CS, ES] |
| `fuelPurged` | false. J: no source opened says they did | false. S: Lexington, and the lesson drawn [CS] |

Later entries change only what is listed; every other field is carried from the entry before.

| Entry | From | Changes |
| --- | --- | --- |
| `japan-1943` | 1 May 1943 | `search.phases` 2. S [PT, a summary] |
| `unitedStates-1942-06` | 1 June 1942 | `fuelPurged` true. S: Yorktown at Midway [MI] |
| `unitedStates-1942-08` | 1 August 1942 | `search.carrierAircraft` 23, S [ES]; `search.perLine` 2 and `search.lineDegrees` 14, S: 16 aircraft in pairs over 110° [SC]; `search.sectorWithReport` 140, S: 290° to 070° [ES]; `search.onContact` attack, S [ES, SC]; `strike.together` deckload, S [SC], the month J |
| `britain-1941`, `germany-1941` | 7 December 1941 | The whole of `unitedStates-1941`, `notes`: "UNSURE: not researched. Set as the United States Navy's of 1941 so that this navy's carriers can fly; every figure is a placeholder." |

`doc/data/sources.md` gains a paragraph for the kind: what it holds, that it was drawn from the four Combat
Narratives, Nagumo's report and the two secondary accounts named in section 11, and which navies are placeholders.

### 4.2 Aircraft: mean rate of climb

`aircraftSchema` gains `climbFtPerMin: z.number().positive().optional()`, "the mean rate to 20,000 feet". Three files
get it; the rest use the default.

| File | Value | Status |
| --- | --- | --- |
| `a6m2.json` | 2,640 | Sourced: 6,000 m in 7 minutes 27 seconds [Wk-A6M] |
| `f4f-4.json` | 750 | Sourced: pilots found "only 500 to 1,000 ft" a minute [Wk-F4F] |
| `f4f-3.json` | 1,700 | Judgement: three quarters of its best rate of 2,303 feet a minute, which is sourced [Wk-F4F] |

Each file's `sources` gains the article, and its `notes` say that figure alone was checked.

### 4.3 Two torpedo files

`ijn-45cm-type-91.json` and `usn-22in-mark-13.json` say their figures are from memory. The speed and run of each were
seen for this document (Type 91: 42 knots, 2,000 m; Mark 13: 33.5 knots, 6,300 yards [Wk-91, Wk-13]) and agree with
the files. Their `sources` may add the articles and their `notes` say which figures were checked; the warheads were
not.

### 4.4 Nothing else

No ship, class or base file changes. A class's flight deck already has its length and width, which is all the deckload
needs.

## 5. Seams

- **Fighter direction by radar and date** (the next job). `air/direction.ts` holds all of it: `snooperCaught`,
  `heightKnown` and `directed`, each a function of the watcher and the day, with `practice.patrol.directed` beside
  them. That job replaces their bodies and may make `directed` a quality from 0 to 1; nothing outside the file reads a
  radar for a patrol's sake.
- **Kamikazes** (later still). They need what height gives: an approach low under the radar or high above the patrol
  (`levelsOf`, H2's rules for what is seen), a patrol that must be at the right height (H3 to H5), and a ship's helm
  against a diving aircraft (A4's geometry with the aircraft as the bomb, A5's third rule). `AttackKind` is the list
  that gains a member, and `AttackSection.aim` already names the ship.
- **Scuttling** (the surface-battles job, in parallel). This design counts a carrier lost when she is sunk or
  abandoned. When abandoned ships are scuttled the bench's two counts move between each other; the targets of section
  8 are on their sum and do not move.
- **Admirals' doctrine** (`doc/admirals.md`, "Doctrine"). The practice file is a navy's habit. The staff reads it
  through one function, `practiceFor(state, world, home)`, so that an admiral's doctrine can later override a field
  for his own force (how much of his air group he spends on search, whether he holds a strike) in that one place.
- **Reports that came late or never.** A contact is the side's the moment it is made. `detect` is the one place a
  delay by source would go (a shore-based aircraft's report an hour or two late, as recorded). Not built.
- **How carrier forces manoeuvre** (`ai/carriers.ts`): standing off, opening the range after a strike, running into
  weather. Not built; the benches still set courses.
- **The damage model.** Untouched. Section 3.5 hands it the same number by the same door.

## 6. Files changed

New: `src/sim/air/action.ts`, `direction.ts`, `height.ts`, `practice.ts`, `readiness.ts`, `search.ts`; their test
files and `navigation.test.ts`; `src/data/airPractice/` (seven files).

Changed in `src/sim/air/`: `aim.ts`, `airBench.ts`, `attack.ts`, `flights.ts`, `staff.ts`, `strike.ts`,
`strikeView.ts`, `types.ts`, `wind.ts`, `air.test.ts` (new brackets added; none loosened).

Changed elsewhere in the simulation: `command.ts` (`HoldStrike`; `SetAirOrders` gains `capFt` and `lowCap`;
`OrderStrike` and `OrderBaseAttack` call `planStrike`), `view.ts`, `state.ts` (`airActions`, `Torpedo.air`,
`STATE_FORMAT`), `step.ts`, `detect/contacts.ts` (`fix`, `madeGood`, the stand-off), `combat/engagement.ts`
(`enterBattle` and `leaveBattle` exported, the second pass, `hot`), `combat/torpedo.ts` (`air`), `data/schema.ts`,
`data/assemble.ts`, `data/check.ts`.

Data: three aircraft files, two torpedo files.

Interface: `src/ui/chart/strikes.ts`, `src/ui/shell/strikeWatch.ts`, `src/ui/panels/FlightDeck.tsx`,
`AirOperations.tsx`, `strikeTargets.ts`; the worker's messages only if a view field needs one.

Scripts: `scripts/airBench.ts`.

Docs: `doc/simulation/air.md`, `doc/simulation/detection.md`, `doc/ai.md`, `doc/interface.md`, `doc/verification.md`,
`doc/data/sources.md`, `doc/build-order.md`. Not the Field Manual's pages.

The state's shape changes (`Flight`, `FlightTarget`, `AttackSection`, `StrikeMeeting`, `Contact`, `AirOrder`,
`Torpedo`, `airActions`): `STATE_FORMAT` goes up by one, once, in the first step that changes it.

Likely to meet the surface-battles job: `combat/engagement.ts`, `ai/battleAi.ts` (read, not changed), `state.ts`,
`step.ts`, `command.ts`, `view.ts`, `detect/contacts.ts`, `data/schema.ts`. `combat/damage.ts` is not touched here.

## 7. Build order

Ten steps. Each is committed on its own, with its tests, and leaves the game playable. While working, run only the
test files a step touches; at the end of each step run `npm run typecheck`, `npm run lint`, the air and data tests,
and the five benches on 100 seeds, and add the step's row to a table in `doc/verification.md`. Run the whole suite at
the end of steps 2, 6 and 9. The machine's limits in the job's common rules apply (two heavy processes).

| Step | What | Sections | It is done when |
| --- | --- | --- | --- |
| 0 | Instruments and benches: carrier hits counted apart, `--watch`, what each side knew at dawn, Coral Sea as two benches. No rule of the model changes. | 3.1 | Every existing test passes untouched; the watcher gives section 1.2's figures back on main within the noise of 30 seeds; the five benches' figures on main, 100 seeds, are written down as "before". |
| 1 | A strike's navigation: the honest aim, course and speed required, the track made good, the leader's last report, amendment from a shadower, the hunt, carriers first, the last strike of the day. `STATE_FORMAT` goes up here. | 3.2 | Its tests pass. Strikes that attack nothing fall to a third or less at Midway. |
| 2 | Search practice: the data kind and its seven files, `practice.ts`, `search.ts`, the legs, armed scouts, the base's search, the stand-off, `direction.ts` with the snooper. Then Eastern Solomons is re-placed. | 3.3, 4.1, 3.1 | Its tests and the data tests pass; every bracket in `air.test.ts` passes. Japan sights the American carriers at Midway in at least 80% of seeds, at a median under four hours. |
| 3 | Deckloads, waves, a squadron's ship. | 3.4 | Its tests pass. Under half as many sections go at escorts as on main. |
| 4 | Held strikes, loads, the second raid, the fire load. | 3.5 | Its tests pass. The watcher shows Japan's carriers at Midway with a fire load above 0.6 at more than half their first hits. |
| 5 | Height: levels, what is seen, reach, commitment, directed or not, patrol orders, the inner patrol; the three climb figures. | 3.6, 4.2 | Its tests pass. |
| 6 | The air action, in four commits: (a) ships in an air action have places, move and are stepped by the second, with sections still rolled as before; (b) the dive bomber's bomb on the hull, the helm against it, the neighbours' guns by distance; (c) air torpedoes in the water, the helm against them, the four calibration cases; (d) the conn through the commands. | 3.7, 4.3 | After (a) the benches are within noise of step 5's. After (c) the calibration bands hold. The whole suite passes. |
| 7 | What the player sees: the view's new fields, the chart, the panels, the reports; the browser test extended to take the conn in an air attack. | 3.8 | Checked on the globe zoomed in and out, then the flat chart; `npm run test:e2e` passes. |
| 8 | Two-phase search. | 3.3 | Its two unit tests pass; no bench moves. |
| 9 | Docs: `doc/simulation/air.md` and `detection.md` rewritten where the model changed, `doc/ai.md` (the staff), `doc/interface.md`, `doc/data/sources.md`, `doc/build-order.md`, and the before-and-after table with a line for each step in `doc/verification.md`. Claude's calls and the user's are marked as such. This file is then cut down to what the others do not say, or removed. | | The whole suite, typecheck and lint pass. |

Steps 1 and 2 are the two halves of one thing. After step 1 alone the Eastern Solomons bracket ("neither fleet
destroyed") may fail, because strikes then find fleets the bench has steered together; it is put right by the
re-placement at the end of step 2 and by nothing else. If a bracket fails at the end of step 2, stop and report.

What the scratch copy suggests each step does (section 1.6), as a guide to whether a step has gone wrong, not as a
target: steps 1 and 2 take Japan's losses at Midway from 2.2 to about 3.2 and the Allies' at Santa Cruz from 0.2 to
about 0.6; step 3 adds about 0.5 and 0.2; step 4 a little more at Midway. Steps 5 and 6 were not tried. Expect step 5
to raise the Allies' losses, since Japan's dive bombers then pass an American patrol that now meets them all, and
Japan's at Midway, where the patrol is drawn down: the crude switch of section 1.3 moved each by 0.1 to 0.4 of a
carrier.

## 8. The targets, and what not to do

After step 6, on 100 seeds. "Lost" is sunk or abandoned.

| Bench | Japan's carriers lost | Allied carriers lost | Also | Recorded |
| --- | --- | --- | --- | --- |
| Midway | 3.0 to 3.9 | 0.3 to 1.2 | Japan first sights the American carriers at a median of 2 to 4 hours; 15 to 40% of American carrier strikes attack no carrier force; 8 to 24 bombs on Japan's carriers | 4 and 1; about 12 bombs |
| Santa Cruz | At most 0.7; lost or out of action 1.0 to 2.2 | 0.6 to 1.2 | Aircraft lost: Japan 60 to 130, the Allies 50 to 110 | None lost and two out of action; 1; 99 and 81 aircraft |
| Eastern Solomons, re-placed | 0.5 to 1.2 | 0 to 0.4 | 0.5 to 6 bombs on American carriers; the first Japanese sighting of them after local noon in most seeds | 1 and none; three bombs; sighted at 14:25 |
| Coral Sea, 7 May | 0.6 to 1.2 | 0 to 0.2 | Neosho or Sims sunk in at least half the seeds; the big carriers attacked in under a quarter | Shoho; none; both sunk; not attacked |
| Coral Sea, 8 May | At most 0.6; lost or out of action 0.6 to 1.6 | 0.5 to 1.2 | Each side sights the other within three hours in at least 80% of seeds | None lost and one out of action; 1 |

Why Midway's is not 4. The day went as it did partly by chance: three squadrons from two carriers arrived within five
minutes of each other over a force caught between strikes. A bench that loses Japan four carriers in every seed has
made that certain. Between 3 and 3.9 says it is the likeliest day and not the only one.

Where a range depends on something outside this brief, it says so here. Japan's "at most" at Santa Cruz and on 8 May
leans on the damage model: Shokaku took three bombs at Coral Sea and three to six at Santa Cruz with her aircraft
away, and lived. If the bombs landing on Japan's carriers are within half and twice the recorded number and carriers
lost are still over the range, the cause is in `combat/damage.ts`: write the figures down for its owner and leave it.

A mean over 100 seeds moves by 0.1 to 0.2 of a carrier by chance alone. A difference smaller than that is not a
finding.

**When a bench is outside its range.** Run the watcher and walk the chain: did each side find the other, and when;
were strikes sent, and did they find; what met them and at what height; what did they drop at; what hit; what was
aboard. Find the link that differs from the record in section 2, and mend the rule or the sourced figure behind that
link. Then run all five benches again, since every rule is shared.

**What not to do.**

- No multiplier on hits, damage, losses or sightings, for a side, a navy, a date or a bench.
- No constant that differs by side without a source for the difference. Where the navies differ it is in the practice
  files, their aircraft, their ships and their radar, each with its source.
- No branch on which bench or scenario is running, and nothing that reads the seed.
- No judgement constant turned until a bench comes right. A judgement constant may change for a reason drawn from the
  record, written beside it, with all five benches run again and the table updated.
- Not `TARGET_VALUE`, the fire load's weights, or `combat/damage.ts`, to reach a number.
- No test loosened, skipped or deleted, and no bracket widened. A bracket that fails for a reason this brief did not
  foresee is reported.
- No simplifying a rule to make a bench run faster ("Modelling before speed", `CLAUDE.md`).
- No more seeds until it passes: 100, the same 100.

## 9. Calls made that the user may overrule

All of these are Claude's calls. None is the user's. The builder marks them so in the docs.

1. **The largest change is one the work order did not name.** Strikes that cannot find a reported fleet are the main
   cause in every bench, so navigation (section 3.2) is built first, ahead of the four things asked for.
2. **Deckloads and waves** (section 3.4) are added though not asked for: they are what makes a Japanese strike one
   body, an American one several, and a hangar full while the first deckload goes. The two deck figures are fitted to
   recorded launches.
3. **The snooper's chance is changed now** (0.08 a check, from up to 0.5), though fighter direction is a later job:
   with the present figure no scout lives to guide a strike, and navigation depends on it.
4. **Three benches are altered**: Coral Sea split into its two days; each side told what it knew at dawn; Eastern
   Solomons started where the narrative puts the fleets. The old Eastern Solomons figures stop being comparable. Its
   brackets are kept.
5. **Midway's target is 3.0 to 3.9, not 4**, for the reason in section 8.
6. **The search's axis** with no report is the force's own course. The enemy's nearest base and fleet base were tried
   and each lost one bench's enemy.
7. **The duty carrier** is the first by ship id.
8. **American cruisers' floatplanes fly no fleet search**, from their absence in four narratives.
9. **Japan's patrol height (13,000 feet) and that it did not purge its fuel lines** are unsourced judgement.
10. **An armed aircraft on an American deck weighs half one in a Japanese hangar** in the fire load. Now both weigh
    the same.
11. **A carrier's staff sends its held strike at a base** its own raid has just left unfinished (section 3.5, L3). The
    staff has never sent a carrier's aircraft at a base before. It is what makes Midway's rearming arise from the
    rules; without it the bench's Japanese carriers are loaded for ships and never caught changing. Dropping it costs
    only that.
12. **The last strike of the day** may now land after dark, at a cost in aircraft (section 3.2, N8).
13. **A strike sent for carriers will not turn aside** for cruisers on the way out (N7).
14. **The escort's fuel still turns a whole strike home.** Fighters parting from their bombers, as Hornet's did at
    Midway, is not built.
15. **Britain's and Germany's practice files are placeholders**, copies of the American one of 1941.
16. **The chances that stay judgement**: a report heard in the air (0.25), a section following its squadron (0.85),
    the pilot's-eye errors of a torpedo drop, the bomb's spread. Each is named and bounded in section 3.
17. **Level bombing at sea keeps its present chance.** Only dive bombing and torpedoes meet the hull.
18. **One height a navy for each kind of attack.** Japan's dive bombers always come in at 17,000 feet, the figure of
    Coral Sea and Santa Cruz, above an American patrol's sight. On two days of four they came lower and were met
    (section 3.6). The lower figure would have the patrol meet all of them every time, as now.
19. **No director knows a raid's height** in this build, though the plots of August and October 1942 gave one (section
    3.6, H2). It is left to the fighter direction job with the rest of what a director could and could not do.

## 10. Not done, and where it will still depart from history

- **Carriers that soak bombs, or die of few.** A carrier with little aboard survives ten bombs in the benches, and one
  a third loaded is abandoned after about four. Shokaku lived through three, and through three to six. This is
  `combat/damage.ts`, left to its owner; it is the likeliest reason Japan's losses at Santa Cruz and on 8 May stay
  above the record.
- **The benches' fleets steer one course all day.** They do not stand off, open the range or hide in weather.
- **Reports arrive at once and are never garbled.** The miscoded report that sent 93 aircraft at Shoho's escorts, and
  the reports that reached a flagship two hours late, cannot happen.
- **A deck park does not foul the deck.** A strike held on an American deck does not stop her landing aircraft.
- **A reserve against carriers not yet found** (Fletcher's 17 dive bombers at Midway) is not kept: once a carrier is
  reported, every deckload goes.
- **Fighters' ammunition and fuel in a long fight** are not counted; a patrol that has fought is only away for a time.
- **Fighter direction** is one yes or no. The plot's estimate of a raid's height, and the mistakes of a director
  (fighters sent low and too far out at Coral Sea, sent late at Santa Cruz), are for the next job.
- **A strike's height on the day.** A leader chose it by the cloud and the target; here it is one figure a navy.
  Eastern Solomons and Hiryu's strike at Midway will go better for Japan's dive bombers than they did.
- **Japan's habit in late 1942 of sending dive bombers first and holding its torpedo planes** was not sourced and is
  not built. At Eastern Solomons its first wave had none [Wk-ES], so that bench will see torpedo hits the day did not.
- **A torpedo's entry into the water.** The height and speed of the drop, and torpedoes that run under or have not
  armed from a very short drop, are not modelled; only `reliability` fails one. Against a ship that cannot move the
  rule hits with nine in ten, where the one record opened has one of two or three (section 3.7). Crippled carriers
  will be finished by torpedo planes more surely than they were.
- **Weather over the target** is the seed's. The front that hid Japan's carriers on 8 May is there or not by chance.
- **Night**: no carrier flies at night but to land.
- **Two-phase search** is built and tested but no bench reaches 1943.
- **Aircraft data** is still mostly from memory (its files say so). Only the figures in section 4 were checked.

## 11. Sources

Opened for this document between 21 and 22 December 2026. A key in square brackets above points here.

- [CS] Office of Naval Intelligence, Combat Narrative: The Battle of the Coral Sea (1943).
  `https://www.ibiblio.org/hyperwar/USN/USN-CN-Coral/` (pages `USN-CN-Coral-1.html` to `-5.html`).
- [MI] Office of Naval Intelligence, Combat Narrative: The Battle of Midway (1943).
  `https://www.ibiblio.org/hyperwar/USN/USN-CN-Midway/` (pages `USN-CN-Midway-1.html` to `-14.html`).
- [ES] Office of Naval Intelligence, Combat Narrative: The Battle of the Eastern Solomons (1943).
  `https://www.ibiblio.org/hyperwar/USN/USN-CN-ESols/` (pages `USN-CN-ESolomons-1.html` to `-8.html`).
- [SC] Office of Naval Intelligence, Combat Narrative: The Battle of Santa Cruz Islands (1943).
  `https://www.ibiblio.org/hyperwar/USN/USN-CN-SantaCruz/` (`index.html` and pages `USN-CN-SantaCruz-2.html` to
  `-10.html`).
- [N] "The Japanese Story of the Battle of Midway", Office of Naval Intelligence's translation of Nagumo's report
  (1947). `https://www.ibiblio.org/hyperwar/Japan/IJN/rep/Midway/Nagumo/index.html`.
- [W] Thomas Wildenberg, "Midway: Sheer Luck or Better Doctrine?".
  `https://www.ibiblio.org/hyperwar/PTO/TideTurns/sheerluck_midway.html`.
- [PT] A reader's chapter summaries of J. Parshall and A. Tully, Shattered Sword, on
  `https://drmanhattan16.substack.com/`. The book itself was not opened: what is taken from it is at second hand and
  marked.
- [Wk-CS], [Wk-MI], [Wk-ES], [Wk-SC] Wikipedia, "Battle of the Coral Sea", "Battle of Midway", "Battle of the Eastern
  Solomons", "Battle of the Santa Cruz Islands". `https://en.wikipedia.org/wiki/`.
- [Wk-T], [Wk-A] Wikipedia, "Japanese cruiser Tone", "Japanese aircraft carrier Akagi".
- [Wk-91], [Wk-13], [Wk-CXAM] Wikipedia, "Type 91 torpedo", "Mark 13 torpedo", "CXAM radar".
- [Wk-A6M], [Wk-F4F] Wikipedia, "Mitsubishi A6M Zero", "Grumman F4F Wildcat".

The four Combat Narratives were written within a year of the battles from American reports. They are good for what
American ships and aircraft did, saw and were ordered to do, and for times, ranges, heights and bearings. Their counts
of hits on the enemy are claims, and are not used as hits here. Wikipedia is used for both sides' numbers of aircraft
and hits, which its articles draw from later histories that were not opened (Lundstrom; Parshall and Tully).

Not opened, so not used: Lundstrom's The First Team and its sequel; Shattered Sword itself; the Naval War College's
"Doctrine Matters" (the page refused the request); the Naval History and Heritage Command's site (its certificate
failed).

The scratch copy, the watcher and the design calculations are not in the repository. Their figures are in sections 1
and 3 so that the builder's own instruments (step 0) can be checked against them.
