# Torpedo damage to large ships: why they survive too much, and the mend

A finding and a build brief, written 24 December 2026 by a Fable session for an Opus session to build from. It
follows `doc/damage-design.md` (the damage model and its 98 recorded cases) and takes up what its section 14 parked.

The fault it was asked about: thirty air strikes on Force Z average 8.6 torpedo hits (8 in history); Repulse is sunk
in 70% and Prince of Wales in 13%, and she usually survives four to six torpedoes (`doc/simulation/air.md`).

Marks, as in `doc/damage-design.md`: **S** a figure read in a source this session opened, **D** a figure the
22 December session read and recorded in `doc/damage-design.md` section 3, **J** judgement, **F** fitted, **P** plain
physics. Everything here is Claude's call except section 1, which is for the user.

The short of it. Prince of Wales was not sunk by four torpedoes as such. She was sunk by where the first one hit: it
threw her port outer shaft, and the turning shaft opened its tunnel to the sea as far as its engine room. The game
cannot place a hit there, has no shaft to throw, and lets a ship sink deep by the stern at no cost. Mending the first
two is safe and is stage A. It moves her only from 0% to about 7% with the recorded hits. The rest is how the game
handles a ship deep by the stern, which hangs on true freeboard, and that is still parked for want of data: stage B.

**Built:** stage A, 24 December 2026; what was built and what changed from this design is in section 10.

## 1. Calls for the user

The user approved the work on 24 December 2026: "start all four", to a list that included "Fable investigates, then Opus
fixes it" for big ships being too hard to sink. They were not asked calls 1 and 2 by themselves: those go as recommended below on the
coordinating session's word, and the user may overrule either.

1. **Build stage A now, and take up stage B as its own piece of work?** Stage A (section 6) puts torpedo hits along
   the whole hull and gives ships shafts that a stern hit can throw. It is small, it is sourced, and in the runs it
   pushes no ship that was saved into sinking. But it does not by itself make Prince of Wales sink: with her four
   recorded hits she is lost in about 7% of runs, where main loses her in none. What sinks her in the trials is
   stage B: true freeboard, a deck edge that goes under at the low end of a trimmed ship, and flooding that goes on
   spreading. Those were tried by throwaway switches and take her to 57 to 100%, at about the recorded hour and a
   half, but they also sink ships that were saved (Minneapolis, Nevada, Takao, Unyo; Hornet three times as often),
   as the freeboard trial of 23 December did. They need hull data nobody has gathered yet (section 7).
   **Recommended: build stage A now; then a research session gathers the stage B data for the battleships and
   carriers, and stage B is designed from it.**
2. **What should the Force Z strike be expected to do to Prince of Wales?** The record does not say four torpedoes
   sink a King George V. It says one in the wrong place did: the 2012 study's first conclusion, as reported, is that
   she "was doomed by the first torpedo hit", and that her side protection "apparently worked to specification"
   where a torpedo struck it abreast B turret. Two of her four hits were right aft and one on the stem. A strike
   that lands four hits at random along her will usually miss the shafts, so a right model still leaves her afloat
   after four hits more often than not: with switches 3, 5 and 10 of section 4 she is lost to four hits at random in 43% of
   runs and to six in 90%, where main has 17% and 57%. **Recommended: the strike bench reports her share lost and no figure
   is demanded of it; the test of the damage model is her four recorded hits run as a case (section 6.4), which
   should be lost in most runs once stage B is in.** If the user wants her lost in most strikes regardless, that is a
   different instruction, and it would be tuning.
3. **The two sources not opened.** The full 2012 paper (Garzke, Dulin and Denlay, "Death of a Battleship", the
   2012 update) was found whole only on pacificwrecks.com, whose robots.txt bars Claude, so it was not fetched; a
   partial copy elsewhere gave its contents, introduction and abstract. Bucknill's report is at The National
   Archives (ADM 116/4521) and was not found on line. What is here comes from the Ministry of Defence's 2019 wreck assessment,
   which reports the 2007 survey; the 1948 despatch in the London Gazette; Battle Summary No. 14; and a two-part
   article that summarises the 2012 paper. Stage A does not need more. **Recommended: if the user wants stage B
   checked against the 2012 paper, the user downloads it by hand into the source archive.** Note that
   `doc/simulation/air.md` on main already cites pages from pacificwrecks.com; that is for the user to know.

## 2. The record

### 2.1 Prince of Wales, 10 December 1941

King George V class, 43,786 tons full load. Aircraft torpedoes, Type 91 (205 kg in the data).

**How many hits: four.** The 2007 survey of the wreck found four torpedo holes: one at the stern on the port side,
and three to starboard, on the stem (through and out of the port side), abreast B turret, and at the stern (S,
Ministry of Defence 2019, after Denlay 2007: "The starboard side of the ship bore the brunt of the torpedo damage
(3 hits)"). The count at the time was "four (possibly five) torpedoes and one bomb" (S, Layton's despatch). Bucknill
concluded there had been at least two hits aft in the first attack and disbelieved the stoker who saw the shaft
break; the dives of 2007 to 2009 found one (S, the summary of the 2012 paper).

| Time | What | Source |
| --- | --- | --- |
| 11:44 | One hit, port, right aft, where the port outer shaft leaves the hull. The shaft's bracket failed; the shaft, turning at 204 revolutions, tore the glands in the bulkheads along its tunnel as far forward as B Engine Room. It was stopped and then started again, and the water came in faster. | S, summary of the 2012 paper |
| 11:44 on | "B" Engine Room, "Y" Boiler Room, the port Diesel Room and "Y" Action Machinery Room flooded. "Both propeller shafts stopped" on the port side. List 11½ degrees to port and a trim by the stern. Steering "affected and the ship was never again under complete control". Power failed at both after groups of 5.25-inch guns. Speed 15 knots. | S, Skipwith's report and Layton's table in the Gazette |
| | About 2,400 tons of water taken "promptly". Five of her eight generators failed. Her pumping system could handle up to 8,900 tons an hour and had "no backup because the emergency diesels were also affected". | S, Wikipedia after Middlebrook and Garzke; the summary of the 2012 paper |
| soon after | Counter-flooding of the starboard voids ordered "very shortly after the hit"; the list came back to 9 or 10 degrees. | S, Battle Summary 14; the summary |
| 12:20 | "The port side of the quarterdeck being awash". | S, Skipwith |
| 12:23 to 12:25 | Three hits to starboard: stem; abreast B turret, where the side protection held; aft, bending the starboard outer shaft inboard and stopping it. List back to 3 degrees. Speed 8 knots, then 6. "Settled appreciably". | S, Gazette; Ministry of Defence 2019; the summary |
| 12:44 | One 500 kg bomb on the catapult deck; the armoured deck was not pierced. | S, Gazette |
| about 13:05 | "Some 18,000 tons of water aboard, reserve buoyancy was seriously reduced, and her stability was threatened by 'free surface'". | S, the summary |
| 13:18 to 13:20 | Capsized to port and sank, 1 hour 35 minutes after the first hit. | S, Gazette |

What killed her, in the order the sources give it: the shaft and its tunnel, which flooded the port machinery spaces
past every bulkhead from the stern to B Engine Room; the loss of power aft, so no pumps, no steering and no
ventilation there; then three more holes, which levelled her but took the freeboard she had left; then water above
the armoured deck aft, with the quarterdeck under.

### 2.2 Repulse, the same day

Renown class, 38,300 tons, built 1916. One hit amidships to port: "the ship stood this torpedo well" and steamed on
at 25 knots. Then one "in the vicinity of the Gunroom" which "apparently jammed the rudder", and "at least three"
more within minutes; she stayed afloat "six or seven minutes", hung at 60 to 70 degrees and went over at 12:33 (S,
Tennant's report). Five hits, four to port and one to starboard (S, Layton's table and the survivors as Battle
Summary 14 gives them); the wreck survey could reach two.

### 2.3 The set

Large ships torpedoed, sunk and saved, in name order. "As" names the ship she is run as where she is not in the
data. Rows marked D are the 22 December session's reading and stand in `doc/damage-design.md` section 3; the others
were read this session, most in the ship's Wikipedia article, which is a tertiary source and is marked so.

| Ship | When | Hits and where | What killed or saved her | Time | Mark |
| --- | --- | --- | --- | --- | --- |
| Ark Royal | 13 Nov 1941 | 1 submarine torpedo, starboard amidships | Hole 130 by 30 ft; a boiler room and the main switchboard flooded; list 18 degrees in 20 minutes; damage control not begun for 49 minutes; water spread to the centre boiler room, the uptakes choked and all power went; "no backup diesel generators" | Capsized after 14 h 38 min | S, Wikipedia |
| Barham | 25 Nov 1941 | 3 submarine torpedoes close together, port amidships, from 375 m | No time for anything; her magazine went as she rolled | Capsized in about 4 minutes | S, Wikipedia |
| Bismarck | 26 May 1941 | 1 aircraft torpedo at the stern | Port rudder jammed 12 degrees over | Steering lost | S, Wikipedia |
| California | 7 Dec 1941 | 2 aircraft torpedoes, port; 1 bomb | "The interior torpedo bulkheads nevertheless held"; a fire disabled her electrical system, so no pumps | Filled over three days | S, Wikipedia |
| Canberra (CA-70) | 13 Oct 1944 | 1 aircraft torpedo, amidships | Machinery spaces open to the sea, no power; towed | Saved | D |
| Chicago | 29-30 Jan 1943 | 2 aircraft torpedoes starboard aft, then 4 more | First two: a third of her length flooded, no steam, boundaries held. The four: nothing to be done | Capsized 19 minutes after the four | D |
| Hiei | 13 Nov 1942 | Shells, then bombs and aircraft torpedoes | Steering gone | Scuttled at about 21 h | D |
| Hornet | 26 Oct 1942 | 2 aircraft torpedoes, bombs; a third torpedo six hours later | All power lost at once; list 14.5 then 18 degrees; she did not sink | Abandoned; afloat until Japanese torpedoes | D |
| Houston (CL-81) | 14-16 Oct 1944 | 1 aircraft torpedo amidships, 1 more at the stern "directly above her rudder" | 6,400 tons aboard, three feet of freeboard; towed | Saved | D; S, Wikipedia |
| Indianapolis | 30 Jul 1945 | 2 submarine torpedoes (Type 95), starboard: bow and amidships | Heavy list, settled by the bow, "top-heavy" | Rolled over in 12 minutes | S, Wikipedia |
| Intrepid | 17 Feb 1944 | 1 aircraft torpedo near the stern, 15 ft down | Rudder jammed; several compartments flooded | Saved | S, Wikipedia |
| Kirishima | 15 Nov 1942 | About nine 16-inch and forty 5-inch shells | Flooding "extensive and rapid" | Capsized | D |
| Kongo | 21 Nov 1944 | 2 submarine torpedoes, port | Two boiler rooms flooded; steamed on at 16 knots, 11 by two hours; then "listing 45 degrees and flooding uncontrollably"; power lost; a magazine exploded | Sank 2 h 28 min after | S, Wikipedia |
| Lexington | 8 May 1942 | 2 aircraft torpedoes, port | List 7 degrees, taken off; lost to petrol vapour | Abandoned at 5.9 h | D |
| Littorio | 11 Nov 1940 | 3 aircraft torpedoes in harbour: two bow, one stern | The stern hit "destroyed the rudder"; decks awash forward, aground | Saved | S, Wikipedia |
| Maryland | 22 Jun 1944 | 1 aircraft torpedo, bow | | Saved | S, Wikipedia |
| Musashi | 29 Mar 1944 | 1 submarine torpedo, near the bow | Hole 5.8 m across; 3,000 tons | Saved | S, Wikipedia |
| Musashi | 24 Oct 1944 | 10 or more aircraft torpedoes, both sides, 16 bombs | Bow down to the forecastle deck; flooding forward spread; power lost late | Capsized at 9 h | D |
| Nelson | 27 Sep 1941 | 1 aircraft torpedo, bow | Hole 30 by 15 ft; down 8 ft by the bow | Saved | S, Wikipedia |
| Nevada | 7 Dec 1941 | 1 aircraft torpedo, port forward (and bombs later) | Torpedo bulkhead held and leaked at its joints; list 4 to 5 degrees, taken off | Under way after it | S, Wikipedia |
| North Carolina | 15 Sep 1942 | 1 submarine torpedo, port, abreast turret I | Four of five torpedo bulkheads torn, the fifth leaking; list off in 6 minutes | Saved, 25 knots | D |
| Northampton | 30 Nov 1942 | 2 destroyer torpedoes, port aft | After engine room at once; flooding spread until the second deck went under | Capsized at 3 h 15 min | D |
| Oklahoma | 7 Dec 1941 | Up to 8 aircraft torpedoes, port | | Capsized in under 12 minutes | S, Wikipedia |
| Pennsylvania | 12 Aug 1945 | 1 aircraft torpedo aft, at anchor | Hole about 30 ft; settled by the stern; flooding contained | Saved | S, Wikipedia |
| Prince of Wales | 10 Dec 1941 | 4 aircraft torpedoes, 1 bomb | Section 2.1 | Capsized at 1 h 35 min | S |
| Ramillies | 30 May 1942 | 1 midget submarine torpedo, moored | Large hole; counter-flooded at once | Saved | S, Wikipedia |
| Repulse | 10 Dec 1941 | 5 aircraft torpedoes | Section 2.2 | Capsized 6 or 7 minutes after the last four | S |
| Resolution | 25 Sep 1940 | 1 submarine torpedo, port | A boiler room flooded; serious list; 12 knots | Saved | S, Wikipedia |
| Royal Oak | 14 Oct 1939 | 1 submarine torpedo at the bow, then 3 amidships, in harbour | Power lost; a 15 degree list put open scuttles under | Capsized 13 minutes after the three | S, Wikipedia |
| Saratoga | 11 Jan and 31 Aug 1942 | 1 submarine torpedo each time | Three boiler rooms, 1,100 tons; then one fireroom and her drive short-circuited | Saved both times | D; S, Wikipedia |
| Scharnhorst | 8 Jun 1940 | 1 destroyer torpedo | Hole 14 by 6 m; 2,500 tons | Saved | S, Wikipedia |
| Scharnhorst | 26 Dec 1943 | 4 destroyer torpedoes; one aft | The one aft "damaged the port propeller shaft"; 12 knots | Sunk by gunfire and more torpedoes | S, Wikipedia |
| Shinano | 29 Nov 1944 | 4 submarine torpedoes, starboard; unfinished | The second hit "where the starboard outboard propeller shaft entered the hull and flooded the outboard engine room"; no pumps that worked | Capsized at about 7 h | S, Wikipedia; D |
| Shokaku | 19 Jun 1944 | Submarine torpedoes | Petrol | Burned and sank at 2.5 h | D |
| Taiho | 19 Jun 1944 | 1 submarine torpedo | Petrol vapour | Lost at 6.4 h | D |
| Takao | 23 Oct 1944 | 2 submarine torpedoes, starboard aft | "Shattered two shafts, broke her fantail and flooded three boiler rooms" | Saved, under tow | S, Wikipedia |
| Vittorio Veneto | 28 Mar 1941 | 1 aircraft torpedo, port aft | Port outer propeller sheared off, shaft damaged, rudder jammed, pumps aft out; 4,000 tons | Saved | S, Wikipedia |
| Wasp | 15 Sep 1942 | 2 submarine torpedoes, starboard forward | Petrol | Abandoned at 35 minutes | D |
| West Virginia | 7 Dec 1941 | About 7 aircraft torpedoes, port, one aft; 2 bombs | Counter-flooded at once, so she did not capsize | Sank upright | S, Wikipedia |
| Yamato | 25 Dec 1943 | 1 submarine torpedo, starboard aft | Hole 25 m long; a magazine flooded | Saved | S, Wikipedia; D |
| Yamato | 7 Apr 1945 | Many aircraft torpedoes and bombs | | Capsized | D |
| Yorktown | 4-7 Jun 1942 | 2 aircraft torpedoes port; two days later 2 submarine torpedoes | List 17 then 23 degrees; "all power lost, so no counter-flooding" | Capsized at 62 h | D |

### 2.4 What the set says

1. **Hits at the ends are as common as anywhere and do their own kind of harm.** Of 81 torpedo hits with a known
   place (35 in the cases of `doc/damage-design.md`, 46 read this session), 7 are in the first tenth of the hull and
   5 in the last: 15%, where an even spread gives 20%. Two of Prince of Wales's four were right aft and one on her stem. Of eleven hits right aft
   whose effect is told, six damaged a shaft or screw (Prince of Wales twice, Scharnhorst 1943, Shinano, Takao,
   Vittorio Veneto) and five the rudder or steering alone (Bismarck, Houston, Intrepid, Littorio, West Virginia).
2. **A thrown shaft can flood the engine room at its head.** Prince of Wales and Shinano; not Takao, nor Prince of
   Wales's second shaft, which jammed. Two of the four told.
3. **Ships lost to one or two hits lost their power and went on flooding for hours**: Ark Royal, California, Kongo,
   Northampton, and Yorktown's long list. Hornet lost all power too and did not sink.
4. **Several hits on one side inside a few minutes capsized the old ships in 4 to 15 minutes**: Barham, Oklahoma,
   Repulse, Royal Oak. West Virginia counter-flooded in time and sank upright.
5. **A modern side protection held one warhead near its design charge**: Prince of Wales abreast B turret, North
   Carolina, California, Nevada's leaking joints. Nothing in the record makes the side protection the cause.
6. **Water taken stayed aboard until the dockyard.** Houston's 6,400 tons, Vittorio Veneto's 4,000, Scharnhorst's
   2,500, Saratoga's 1,100. No large ship here pumped out thousands of tons at sea in a few hours.

## 3. What the game does

Thirty seeds each on main (0d9b520e) unless marked; the cases run by a harness outside the repository that calls
`runCase`. "Left afloat" is the median of the runs she survived, at the end of the run.

| Case | Record | Game: lost | Game: when | Left afloat |
| --- | --- | --- | --- | --- |
| Prince of Wales, her four hits and the bomb | Lost, 1 h 35 min | **0%** | | 10,700 tons (55% of her reserve), list 2 degrees, 18 knots, power never lost |
| Prince of Wales, the first hit alone | (2,400 tons, 11.5 degrees) | 0% | | Peaks near 6,000 tons at two hours, all on the centre line, list under 1.5 degrees, 23 knots; pumped down to 900 tons by eight hours |
| Prince of Wales, 4 hits at random | | 17% | 2.1 h | 7,100 tons, list 3 degrees |
| Prince of Wales, 6 hits at random | | 57% | 1.3 h | 12,700 tons |
| Repulse, her five hits | Lost, about 10 minutes | 87% | 45 min | 12,300 tons |
| Ark Royal | Lost, 14.6 h | **0%** | | 4,600 tons, list 5 degrees after counter-flooding four spaces, power kept |
| Barham, as Valiant | Lost, 4 minutes | 17% | 58 min | 5,000 tons, upright after counter-flooding four spaces |
| California | Lost, three days | **0%** | | 2,600 tons, list 7 degrees |
| Indianapolis | Lost, 12 minutes | **0%** | | 2,300 tons, list 5 degrees, power kept |
| Kongo | Lost, 2.5 h | 30% | 2.2 h | 7,600 tons, list 2 degrees |
| Northampton (D) | Lost, 3.2 h | **0%** | | |
| Royal Oak, as Royal Sovereign | Lost, 13 minutes | 73% | 39 min | |
| Yorktown, the four torpedoes (D) | Lost, 62 h | **0%** | | 2,500 tons, list 3 degrees, 22 knots, power never lost (the record: 23 degrees, no power) |
| Musashi, Oct 1944 (D) | Lost, 8.8 h | 100% | 1.8 h | |
| Shinano (D) | Lost, 7.3 h | 93% | 14 min | |
| Shokaku, 1944 (D) | Lost, 2.5 h | 100% | 15 min | |
| West Virginia | Sank upright | 97% | 12 min, capsized | |
| Oklahoma | Lost, under 12 minutes | 100% | 2 min | |
| Hornet (D) | Did not sink | 23% | | |
| Nevada, the torpedo alone | Saved | 13% | at the hit | Every loss a magazine explosion |
| Ramillies | Saved | 13% | at the hit | The same |
| Intrepid, Maryland, Musashi (Mar 1944), Nelson, North Carolina, Pennsylvania, Resolution, Saratoga twice, Yamato 1943 | Saved | 0% | | |

So there are three faults, not one.

- **Ships that should sink slowly from a few hits don't sink at all.** They float upright with a fifth to a half of
  their reserve taken, their power never lost, and they get lighter by the hour as the parties shore and the pumps
  empty what is not open to the sea. Prince of Wales is the worst of these.
- **Several hits on one side take the old battleships too slowly and the big carriers and Yamatos too fast.** That
  is the freeboard figure (section 5).
- **The saved are saved**, but for one battleship in eight blown up by a single torpedo abreast a magazine.

Prince of Wales in one run on main, to show where it parts from the record. After the first hit she has 5,200 tons
aboard by the time of the second attack, more than the record's 2,400, but all of it in her centre spaces aft and
the decks over them: trim 5.9 m by the stern and a list of 0.7 degrees, where she had 11.5. No machinery space
floods, both port shafts turn, and she makes 23 knots. The three starboard hits add 3,200 tons: the stem, two
voids abreast B turret, little aft where she is flooded already. She ends at 11,000 to 12,000 tons, down 8 to 9
metres by the stern, upright, and is never in danger: her stern's deck is 7.9 m above the water in the game and the
rules below let it go under for nothing.

## 4. The causes

Each was tried by a throwaway switch in a copy of the code, on 39 cases of battleships, battlecruisers and fleet
carriers (21 lost, 18 saved), 12 seeds each. The score is the mean square of the share lost less the record; less is
better, and main scores 0.174. Twelve seeds is coarse: a difference of two seeds in twelve is noise.

| | Switch | Score | Prince of Wales | Lost ships it lifts | Saved ships it sinks |
| --- | --- | --- | --- | --- | --- |
| 1 | Flooding spreads four times as fast (`SEEP_M2` × 4) | 0.127 | 57%, 4.0 h | Barham 50%, California 17%, Hiei 83%, Kongo 75%, Unryu 83% | Hornet 25% to 75% |
| 2 | True freeboard: depth less draught where known, else the type's share; reserve is all the hull above water | 0.150 | 0% | Barham 57% in 8 min, Royal Oak 100% in 13 min, Kongo 100% but in 2 min; Shinano at 8.3 h, Shokaku at 3.6 h | None alone (Hornet falls to 0%); with switch 5, Nevada 25% to 50%. On 40 cases of cruisers and small carriers, with 3, 5 and seepage by area, the score goes from 0.126 to 0.163, as the trial of 23 December found |
| 3 | A shaft thrown by every hit right aft, its tunnel open | 0.159 | 33%, 7.2 h; 16,400 tons aboard, where the record has 18,000 | Repulse in 25 min | None |
| 4 | Power by the share of generators working | 0.165 | 0% | Barham 33%, Hiei 83% | None |
| 5 | The deck edge at the low end of a trimmed ship | 0.167 | 8%, 1.4 h | | Minneapolis 8% to 40%, Takao 0% to 30%, Unyo 0% to 45% |
| 6 | Counter-flooding six times slower | 0.173 | 0% | | |
| 7 | A split bulkhead is never mended | 0.178 | 0% | | |
| 8 | A side protection opened once holds nothing after | 0.175 | 0% | | |
| 9 | A weather deck awash takes water through its hatches | 0.174 | 0% | | |
| 10 | Hits anywhere along her (random hits only) | | 13% of 4 random | | None. Steering is lost in 17 of the 26 runs she survives, where it was 5 of 25 |
| | 3 and 5 together | 0.150 | 57%, 1.9 h | Repulse in 20 min | As 5 |
| | 3, 5 and 4 | 0.140 | 67%, 2.2 h | | As 5 |
| | 3, 5 and 2 | 0.132 | 67%, 2.4 h | As 2 | As 2 and 5 |
| | 3, 5, 2 and seepage by the bulkhead's area | 0.129 | 92%, 1.5 h | | As 2 and 5 |

In order of how much each explains across the set:

1. **Flooding stops too soon** (switch 1). The largest single lever, and the cause behind Ark Royal, California,
   Kongo and Northampton as well as Prince of Wales. But a plain multiplier is tuning, and it sinks Hornet. Seepage
   scaled by the area of the bulkhead, which is the physical form of the same thing (the hole is 0.003 m² for a
   Yubari and for a battleship alike, F to Yubari), does not do it: 0.171, Hornet still 67%. What separates Hornet,
   which lost her power and held, from Kongo, which kept hers for two hours and did not, is not in any source
   opened. This is the first of the three things `doc/damage-design.md` section 14 said were missing, and it still
   is. The model's own damage control is also too good in a large ship: parties go by crew (eight in a battleship,
   two in a light cruiser) and holes do not, and what floods through a torn bulkhead is shored and pumped dry in
   hours, which no ship in the record did (2.4, item 6).
2. **Freeboard** (switches 2 and 5). Where the depth is known the figure is 3 to 4 metres too high for a battleship
   and about a metre too low for a fleet carrier (`doc/damage-design.md`, section 14), and stability takes no account of trim, so a stern can sink metres at no cost. It sets the time of
   every capsize from several hits, in both directions, and with a shaft thrown it is what takes Prince of Wales
   over. It is also what sinks the saved cruisers hit at an end, as it did in the trial of 23 December.
3. **No shaft, and no hit where the shafts are** (switches 3 and 10). The cause the record names for Prince of
   Wales. It puts the water where she had it (port machinery spaces, a list, two shafts gone) and brings the total
   near the record. It sinks nothing that was saved.
4. **Power is all or nothing** (switch 4). Any one generator gives the whole ship full power, and two diesels far
   from amidships always survive. The record has all power lost at once in Hornet, Indianapolis and Yorktown, and
   by stages in Ark Royal, Kongo, Musashi, Prince of Wales and Shinano; in the game Ark Royal, Hornet, Indianapolis,
   Kongo, Prince of Wales and Yorktown lost it in no run they survived. But losing it changes little in the game as it stands, because nothing in the game needs power to stop
   flooding from spreading.
5. **Not causes**: the speed of counter-flooding, repeated hits on one stretch of side protection, split bulkheads
   being mended, decks awash, and the side protection's strength (2.4, item 5).

Which would push saved ships into sinking: 1, 2 and 5, as the table shows. Not 3, 4 or 10.

## 5. Does freeboard matter once these are right?

Yes, and for Prince of Wales it is the larger half. With her shaft thrown and nothing else she is lost in 7 to 33%
of runs; with the deck edge counted at her low end, 57%; with true freeboard too, 67%; all three and seepage by
area, 92% at an hour and a half. With true freeboard alone, none.

For the rest of the set it matters more than anything else that can be sourced. It brings Barham, Repulse and Royal
Oak to within minutes of the record and takes Shinano and Shokaku from a quarter of an hour to hours. And it is
wrong in the same trial for Kongo (two minutes, where she took two and a half hours) and Nevada. Why is not
settled: Kongo's depth in the data is to her main deck amidships, and Nevada has none, so hers is the type's share.
A deck above that one along part of her length would explain either, and no figure for it was looked for.

So the finding of section 14 stands and is sharper: one figure amidships is not enough. What is wanted is the height
of the weather deck at the side at three points, and stability and plunging that use the low end's.

## 6. Stage A: what to build now

### 6.1 Hits along her whole length

Every torpedo that is placed at random is placed at `0.1 + 0.8 × roll`, so none lands on the first or last tenth.
One function in `src/sim/combat/damage/hits.ts`, `torpedoAlong(roll: number): number`, returns `roll` (the hit
already clamps to 0.999), and these call it: `src/sim/air/attack.ts` (478), `src/sim/combat/submarine.ts` (389),
`src/sim/logistics/flotilla.ts` (170), `src/sim/combat/scuttling.ts` (96), `src/sim/combat/damageCaseRun.ts` (70).
`src/sim/combat/torpedo.ts` (244) works the place out from the track and is left alone, unless it is found to be
held off the ends, in which case it is freed too.

Even spread is **J**, with the count of 2.4 item 1 behind it (**S**, 15% at the ends against 20%).

### 6.2 Shafts

A torpedo, not a mine, that strikes at `along ≥ SHAFT_RUN_FROM` in a section abaft her aftermost machinery section,
on a ship of two shafts or more:

1. **Throws the wing shaft on that side** with chance `SHAFT_THROWN`. The shaft's engine room is, in a ship of four
   shafts with engine rooms in more than one section, the foremost engine-room section (the outer shafts are driven
   from the forward engine rooms: Prince of Wales's port outer from B Engine Room, **S**; **J** as a rule for
   others); otherwise the aftermost. Where the room is divided on the centre line it is the half on the struck
   side. That room's turbines are out for good: all of them in a half, one of them in an undivided room.
2. **A thrown shaft opens its tunnel** with chance `TUNNEL_OPENS`. The engine room takes the sea as through
   `TUNNEL_M2`, and the bulkhead between it and the machinery space next abaft on the same side is torn by the
   present `SPLIT_M2` (Prince of Wales's Y Boiler Room, **S**). The opening is not a hole in her side: no party can
   plug it, so `shore` and `needsShoring` pass it over, and the room cannot be pumped. It is kept as a list of
   compartments, `tunnel: number[]`, in `ShipDamage`.
3. The present rule in `throwShaft` (a hit that opens the hull at or abaft the foremost engine room tears one
   bulkhead, one time in two) stands for every other hit. For a hit this rule covers it is not applied, whether or
   not the shaft is thrown: that is how the figures of 6.8 were measured.

`TorpedoHit` and a case's torpedo event gain `shaft?: boolean` and `tunnel?: boolean`, which say what the record
says and take the place of the rolls. Nothing else sets them.

| Constant | Value | Mark | From |
| --- | --- | --- | --- |
| `SHAFT_RUN_FROM` | 0.85 | J | The wing shafts leave the hull over about the last seventh of her length; Prince of Wales's hit is at 0.89 as run |
| `SHAFT_THROWN` | 0.5 | S | Six of eleven hits right aft (2.4, item 1) |
| `TUNNEL_OPENS` | 0.5 | S, on four ships | 2.4, item 2. The physical cause is a bent shaft that goes on turning; the game has no engine-room orders to decide it by |
| `TUNNEL_M2` | 0.5 | J | The size of `SPLIT_M2`. It fills the half engine room in about twelve minutes; the first hit alone then leaves 2,000 tons and a list of 3 degrees, 6 at most (the record: 2,400 tons and 11.5) |

Not built here: any rule that the shaft must be turning. Pennsylvania was at anchor and is saved in every run
either way.

### 6.3 Data

- `src/data/classes/ark-royal.json`: `layout.emergencyDiesels: 0`, with the source ("Ark Royal had no backup diesel
  generators", Wikipedia, after the Bucknill Committee's finding). The field exists; the default is two.
- `src/data/crews/britain-1941.json` is a copy of the American entry and says so. No British source for it was
  opened here; it stays, and is on the list for stage B.

### 6.4 Cases

These go into `src/sim/combat/damageCases.ts` as held-out cases, so the repository's own scripts run them. None is
used to fit anything. Times are seconds after the first hit; `along` is this session's reading of the source and is
good to about a tenth of her length. Weapons: `ijn-45cm-type-91`, `ijn-53cm-type-95`, `km-53cm-g7e`, or a weight in
TNT. The places given for Kongo's forward hit and for Ramillies are not in what was read: the builder checks them or
leaves `along` out, which places the hit at random.

| Id | Ship | Start | Events | Recorded |
| --- | --- | --- | --- | --- |
| `ark-royal` | ark-royal | | 0: g7e, starboard 0.42 | Lost, capsized, 14 to 15 h |
| `barham` | valiant (her class, rebuilt; Barham was not) | | 0, 1, 2: g7e, port 0.45, 0.5, 0.55 | Lost, capsized, 3 to 5 min |
| `california` | california | unready | 0: Type 91 port 0.33; 10: port 0.65; 2400: 250 kg bomb 0.37 and a near miss port 0.1 | Lost, 60 to 80 h |
| `indianapolis` | indianapolis | | 0: Type 95 starboard 0.05; 3: starboard 0.45 | Lost, capsized, 11 to 13 min |
| `kongo` | kongo | heavy sea (memory, not in what was read: check it or drop it) | 0: 432 kg port 0.2; 5: port 0.45 | Lost, 2.2 to 2.7 h |
| `maryland-1944` | maryland | | 0: 240 kg port 0.02 | Saved |
| `musashi-1944-3-29` | musashi | | 0: 432 kg port 0.06 | Saved |
| `nelson-1941` | nelson | | 0: 170 kg port 0.08 | Saved |
| `nevada-torpedo` | nevada | unready | 0: Type 91 port 0.27 | Saved |
| `oklahoma` | oklahoma | unready | Type 91 port: 0 at 0.35, 20 at 0.42, 40 at 0.5, 120 at 0.56, 180 at 0.62, 400 at 0.45, 420 at 0.55 | Lost, capsized, 9 to 15 min |
| `pennsylvania-1945` | pennsylvania | | 0: 240 kg starboard 0.95 | Saved |
| `prince-of-wales` | prince-of-wales | | 0: Type 91 port 0.89, `shaft` and `tunnel` true; 2340: starboard 0.02; 2345: starboard 0.92, `shaft` true, `tunnel` false; 2430: starboard 0.3; 3600: 500 kg bomb 0.5 and two near misses port 0.6 | Lost, capsized, 1.55 to 1.65 h |
| `ramillies-1942` | ramillies | | 0: 350 kg port 0.2 | Saved |
| `repulse` | repulse | | Type 91: 0 port 0.5; 200 port 0.86; 260 port 0.6; 270 port 0.72; 280 starboard 0.5 | Lost, capsized, 9 to 12 min |
| `resolution-1940` | resolution | | 0: 310 kg port 0.45 | Saved |
| `royal-oak` | royal-sovereign (her class) | unready | g7e starboard: 0 at 0.03; 720, 722, 724 at 0.4, 0.5, 0.6 | Lost, capsized, 12 to 27 min after the first |
| `west-virginia` | west-virginia | unready | Type 91 port: 0 at 0.3, 30 at 0.42, 60 at 0.47, 120 at 0.52, 180 at 0.57, 240 at 0.61, 300 at 0.96; 900: two 800 kg bombs | Lost, foundered |

The weights not in the data (170, 240, 310, 350 kg) are this session's memory of the warheads and are **not
sourced**: the builder looks each up or leaves the case out. 432 kg is the torpex figure the present cases use.
The other large ships of 2.3 are in the present cases or the ledger already.

### 6.5 Files

| File | Change |
| --- | --- |
| `src/sim/combat/damage/hits.ts` | `torpedoAlong`; the shaft rule of 6.2 beside `throwShaft`; `TorpedoHit.shaft`, `.tunnel`; the four constants |
| `src/sim/combat/damage/water.ts` | `shore` and `needsShoring` pass over a tunnel's opening |
| `src/sim/combat/damage/state.ts`, `src/sim/state.ts` | `ShipDamage.tunnel`, empty at first; `STATE_FORMAT` raised by one from whatever main has then |
| `src/sim/air/attack.ts`, `src/sim/combat/submarine.ts`, `src/sim/combat/scuttling.ts`, `src/sim/logistics/flotilla.ts` | Call `torpedoAlong` |
| `src/sim/combat/damageCases.ts`, `damageCaseRun.ts` | The cases of 6.4; `shaft` and `tunnel` on a torpedo event; `torpedoAlong` |
| `src/sim/combat/damage/rules.test.ts` | The tests of 6.7 |
| `src/data/classes/ark-royal.json` | 6.3 |
| `doc/simulation/damage.md`, `doc/simulation/torpedoes.md`, `doc/simulation/air.md`, `doc/verification.md` | What is built, and the benches measured again |

### 6.6 Build steps

1. `torpedoAlong` and its five callers. Run the cases and the ledger; the scores should not move by more than 0.01.
2. The shaft rule, the state, the mending. Tests of 6.7.
3. The data and the cases. Run `node scripts/damageCases.ts 60` and `node scripts/damageLedger.ts 30 --jobs 2`.
4. The air benches again, Force Z among them, and `doc/verification.md` and `doc/simulation/air.md` brought up to
   date with what they give. The rule adds rolls to a torpedo hit, so every seeded run shifts a little.
5. The documents.

### 6.7 Tests

Rules, in `rules.test.ts`, each on a built ship and not on a list of ships:

- A torpedo at 0.95 with `shaft` and `tunnel` true on a ship of four shafts: the engine room at the head of that
  side's wing shaft is open to the sea and its turbines are out; after an hour of two parties' work it is as open as
  it was; it is full and is not pumped.
- The same with `tunnel` false: the turbines are out and the room is dry.
- The same hit on a ship of one shaft, and a hit at 0.5 on the first ship: no shaft is thrown.
- A mine at 0.95: no shaft is thrown.
- `torpedoAlong` over a thousand rolls gives places below 0.05 and above 0.95.
- A save made with a tunnel open loads with it open.

No test is loosened. If a pinned figure moves, the builder reports the old and the new and leaves the test failing
for the user to see, and does not change its bound.

### 6.8 What to expect

Measured with the throwaway switches set as stage A is designed, 30 seeds unless said.

| | Main | Stage A | Accept |
| --- | --- | --- | --- |
| The 98 cases, to fit (30 seeds) | 0.151 | 0.154 | Within 0.01 of main |
| The 98 cases, held out | 0.163 | 0.163 | Within 0.01 |
| Cases that move 14 points or more | | Kako 97% to 83%, Shinano 93% to 77% (both lost) | No saved case above 20% that was not before |
| `prince-of-wales`, lost | 0% | 7% | 0 to 20% |
| `prince-of-wales`, at the end | 10,700 tons, list 2 degrees, 18 knots | 11,400 tons, list 5.5 degrees, 14 knots | List 2 to 8 degrees to port; under 16 knots |
| Prince of Wales, the first hit alone | 900 tons, list 0.6, 27 knots | 2,000 tons, list 3 (6 at most), 23 knots | Saved; 1,500 to 3,000 tons |
| `pennsylvania-1945` | 0% | 0% | Under 10% |
| `repulse` | 87%, 45 min | 73%, 46 min | 60% or more |
| 4 hits at random on Prince of Wales (60 seeds) | 17% | 12% | 5 to 25% |
| 6 hits at random (60 seeds) | 63% | 58% | 45 to 75% |
| Force Z, thirty strikes: Prince of Wales lost | 13% | Not measured; expect it little changed | Report it |
| Steering lost, 4 hits at random | 11 of the 50 runs she survives | 29 of 53 | More than main |

One run of `prince-of-wales` under stage A, beside the record: before the second attack 4,100 tons, a list of 5
degrees to port and 20 knots (the record: 11.5 degrees, cut to 9 or 10 by counter-flooding, and 15 knots); after the
three starboard hits 1.5 degrees to port (the record: 3); at the end 13,300 tons, 3 degrees to port, 7 metres down
by the stern, afloat.

So stage A is a true mend of where the water goes and of what a stern hit costs, and it is not what makes her
sink. The user should be told so in those words.

## 7. Stage B: what is not built, and what it needs

Designed as far as the sources allow. Nothing here is to be built until its data is in and a trial has been run on
the fitting set, both navies alike, with the held-out cases as its test (`doc/damage-design.md` 8.2).

**B1. The weather deck's height at three points.** `dimensions.freeboardM: { forward, amidships, aft }` at full
load, to the deck that keeps the sea out at each point (the forecastle deck where there is one, the quarterdeck
aft), each with its source. First the classes of this document's set that have no `depthM` at all: Ark Royal,
Colorado, Fuso, Illustrious, Ise, King George V, Lexington, Nagato, Nelson, Nevada, New Mexico, North Carolina,
Pennsylvania, Renown, Repulse, Revenge, Shokaku, Taiho, Warspite and Yamato; then the Japanese heavy cruisers
section 14 lists as not found; then the 82 classes that have `depthM`, whose profiles give the ends. British figures were not looked for here: the
ships' covers and the "as fitted" drawings at the National Maritime Museum are where they are, and whether any is on
line is not known.

**B2. Stability and plunging by the low end.** The righting wedge is summed along her length with the deck edge at
each station lowered by her sinkage and her trim there (**P**), in place of one freeboard lessened by
`tons / reserve`. She goes by an end when that end's weather deck is under by more than a margin, with sinkage
counted (the trial of 23 December had this; main's rule, `|trim| / 2 > freeboard + 1`, leaves sinkage out). As a
two-halves approximation on main's freeboard this was switch 5: right for Prince of Wales, wrong for Minneapolis,
Takao and Unyo, which is why it waits for B1 and a fit.

**B3. The three figures that stood in for it are fitted again** on the fitting set: the 0.48 of the reserve, the
"+ 1" metre, the girder's 1.5. Metacentric heights by type are judgement and were settled against the old
freeboard; they want sources too (inclining figures).

**B4. Flooding that goes on.** What the switches show: four times the seepage is worth more than anything else, and
is not a cause. The causes to look for in sources, each of which would be a rule and not a factor: way on (Kongo
steamed at 16 knots for two hours with two boiler rooms flooded; Ark Royal's hole grew as she moved); the ends
outside the citadel, where Prince of Wales flooded; the age and build of the hull (Barham, Kongo, Repulse and Royal
Oak were all ships of the First World War); readiness (Royal Oak's open scuttles); and whether anything stops the
spread when power is gone. Two things in the code to settle at the same
time: parties are by crew and holes are not, and water behind a shored bulkhead is pumped dry at sea. Sources to
open: the Bureau of Ships reports on Hornet and Yorktown that `doc/damage-design.md` cites (W30, W25), read again
for hour-by-hour flooding; the Admiralty's "H.M. Ships Damaged or Sunk by Enemy Action"; Bucknill.

**B5. Power.** A ship's power should be lost as the record loses it: with her steam, with her switchboards, and
not held up for ever by two diesels. No rule is offered: the switch that graded it changed little, because nothing
in the model depends on it yet. It belongs with B4.

**B6. A battleship's magazine at a torpedo hit.** `MAGAZINE_GOES` (0.08) blows up Kongo, Nevada and Ramillies in
about one run in eight, at the hit. No large ship in this record went that way at the hit: Barham's went as she rolled over,
Kongo's two and a half hours later. To be looked at by type.

What stage B gave in the trials, for the judging of it later: section 4's last four rows.

## 8. What is uncertain

- The 2012 paper was read only in summary, and Bucknill not at all (section 1, call 3).
- The trials are 12 seeds on 39 cases; the ranges of 6.8 are 30 or 60 seeds on a few.
- `along` for the new cases is read from prose. A hit at 0.86 or 0.84 decides whether a shaft can be thrown.
- Barham and Royal Oak are run as rebuilt or sister ships.
- `TUNNEL_OPENS` rests on four ships and `SHAFT_THROWN` on eleven hits.
- Most of the set's rows marked S are from Wikipedia. They are enough to say what happened; none is used for a
  constant but the two counts above.

## 9. Sources opened, 24 December 2026

- Ministry of Defence, "HMS Prince of Wales and HMS Repulse: Stage 2 Wreck Assessment Report" (2019), deposited
  paper DEP2023-0636, `https://data.parliament.uk/DepositedPapers/Files/DEP2023-0636/FOI20190_7097_HMSPOW_repulse_FINAL.pdf`
- Supplement to the London Gazette, 26 February 1948, issue 38214, pages 1237 to 1244: Layton's despatch with
  Tennant's and Skipwith's reports, `https://www.thegazette.co.uk/London/issue/38214/page/1237/data.pdf` and on
- Admiralty, Battle Summary No. 14, "Loss of H.M. Ships Prince of Wales and Repulse",
  `https://www.ibiblio.org/hyperwar/UN/UK/RN/BS-14_POW+Repulse/index.html`
- Navy General Board, "The loss of Prince of Wales and Repulse", parts 2 and 3 (a summary of Garzke, Dulin and
  Denlay), `https://www.navygeneralboard.com/loss-prince-wales-repulse-part-2/` and `https://www.navygeneralboard.com/?p=813`
- Garzke, Dulin and Denlay, "Death of a Battleship" (2012 update): contents, introduction and abstract only,
  `https://docslib.org/doc/1690596/death-of-a-battleship-the-loss-of-hms-prince-of-wales-december-10-1941`
- Wikipedia, the article of each ship marked so in 2.3, as plain text through its API
- The freeboard trial's patch, `s3://kantaikessen-source-archive/experiments/freeboard/trial.patch`, read only

Not fetched, because the site bars Claude: pacificwrecks.com, armouredcarriers.com, uboat.net. The harness, the
switches and the downloads were kept outside the repository and are not committed; the switches are described in
section 4 closely enough to make again.

## 10. Stage A as built, 24 December 2026

Built as section 6 has it, `STATE_FORMAT` 57. What was marked "from memory" was looked up first, and the shaft's chances were counted
again on more ships. Changes from the design:

- **`TUNNEL_OPENS` is 0.3, not 0.5**: two of the seven ships now told of, not two of four. `SHAFT_THROWN` stays 0.5.
- **The seventeen cases are a list of their own** (`LARGE_SHIP_CASES`), all held out, so that the 98 and their scores stay comparable.
- **Six cases differ from the table of 6.4.** Kongo's hits are at the port bow (0.07, the chain locker) and "aft of amidships, port side,
  under the No. 2 stack" (0.54), not 0.2 and 0.45, and she sank 2 h 23 min after them. Maryland's hit was to starboard. The side is not told
  for Nelson and Musashi and is left out. Pennsylvania's threw a shaft, and West Virginia's hit aft took the rudder alone; the cases say so.
- Prince of Wales's first hit alone, and four or six at random on her, were not measured again.

**The warheads of 6.4.** 170 kg: the Italian 450 mm aircraft torpedo (regiamarina.net). 240 kg: the Type 91 Modification 3; 310 kg: the
French 550 mm of the submarines; 350 kg: the 45 cm Type 97 of the midget submarines (NavWeaps). Which modification of the Type 91 hit Maryland and Pennsylvania is
not told, and 240 is judgement there: Modification 4 carried 308 and Modification 7, 420.

**Kongo's sea.** Fairly calm when she was hit and a gale after, which wrenched the hole in her bow wider (Tully). The case is run in a heavy sea.

**Hits right aft, whether a shaft or screw was hurt.** Fourteen of 25 told of:

| | Ships |
| --- | --- |
| Hurt | Agano 1943, Glasgow 1940, Lexington (CV-16) 1943, Myoko October 1944, Pennsylvania 1945, Portland 1942, Prince of Wales (both hits), Richelieu 1940, Scharnhorst 1943, Shinano, Taiyo 1943, Takao, Vittorio Veneto |
| Not told of as hurt, or the rudder alone | Bismarck, Houston, Intrepid, Junyo 1943, Littorio, Natori, Prinz Eugen 1942, Repulse, Taiyo 1942, Unyo 1944, West Virginia |

Two sets are left out of the count. Hits abreast the after turret, forward of the last seventh, hurt a shaft four times in four (Gneisenau 1941, Hobart 1943,
Manchester 1941, Scharnhorst 1940), so the run may begin further forward than 0.85. Destroyers and escorts did too, four in four (Barr, Donnell, Foote,
Kendrick). Kent, Kitakami, Myoko in December 1944 and Tenryu are not told clearly enough.

**Whether the tunnel opened as far as the engine room.** Two of seven: Prince of Wales to port, and Shinano; not Agano, Hobart, Lexington (CV-16), Prince of Wales to
starboard, or Takao. The two that count are small numbers still: chance alone could make 0.3 anything from 0.04 to 0.7 (95%).

**What it gave** is in `doc/verification.md`, "Torpedoes on large ships". Prince of Wales's recorded hits lose her in 3% of runs, not the 7% of 6.8.

**Sources opened for this**, besides those of section 9:

- Anthony Tully, "Kongo Solved?" and the tabular records of Agano, Junyo, Kongo, Myoko, Natori, Shinano, Taiyo, Takao and Unyo, `http://www.combinedfleet.com/eclipkong.html` and the ships' pages
- NavWeaps, torpedoes of Britain, France, Italy and Japan, `http://www.navweaps.com/Weapons/WTJAP_WWII.php` and the like; regiamarina.net, "Torpedo Bombers"
- Bureau of Ships, "Summary of War Damage" (Lexington, 1943; Portland; Houston; Intrepid), from the project's source archive
- *Dictionary of American Naval Fighting Ships*, Intrepid and Pennsylvania; a letter of one of Pennsylvania's crew, usspennsylvania.org
- Wikipedia, the article of each other ship

The partial copy of the 2012 paper in section 9 stood on a page that is not its authors', and the whole is on a site that bars Claude. Nothing in the build rests on it,
and it is not to be fetched again.

## 11. Stage B: the data, the causes and a trial, 24 December 2026

No rule was changed. The weather decks of B1 are in 50 class files; how they were read, and what wasn't found, is in `doc/data/sources.md`, "Weather decks".

### 11.1. Why flooding went on

| Ship | By what the water spread | What was done | Source |
| --- | --- | --- | --- |
| Northampton | Bulkhead 90, bent on to the boilers, open at its seams and its cable glands leaking, into No. 4 fireroom; a cracked seam 4 ft long; then the second deck, a space the ship's full width, by a cause not reported, perhaps hatches or a scuttle left open by men escaping | Pumps mostly whole. No boundaries set aft for the oil fire. Metacentric height 1 ft, then none, then 2 ft 6 in negative; lost in 3 h 15 min | Bureau of Ships |
| Chicago, the same report's comparison | Worse flooding | Boundaries set; stopped in four hours with portable pumps and buckets | the same |
| Yorktown, 4 June | The third deck, by blast-damaged doors, others not fully closed, and fragment holes in the uptakes; engine rooms by pipes and cable glands | No power, so no pumps and no counter-flooding. List 17 to 24 degrees, then hardly changed for two days | Bureau of Ships, Yorktown and Hornet |
| Yorktown, 6 to 7 June | "Weakened many bulkheads, piping and fittings", after two submarine torpedoes | Salvage party taken off; capsized next morning | Bureau of Ships |
| Hornet | The after engine room by cable glands, slowly; a magazine by a weakened bulkhead. No leak by the shaft glands of two shafts | Voids flooded at once; list 10.5 to 7 degrees, then constant for hours without power | Bureau of Ships |
| Kongo | At 16 knots bulkheads crushed one after another, the hole in her bow wrenched wider, seams and pipes sprung | Counter-flooding late; valves failed | Tully |
| Ark Royal | The boiler uptakes choked; the fan flat over the boiler rooms ran the ship's full width; covers and hatches left open as men came up | Power all by steam. Damage control parties not at work for 49 minutes. Way on enlarged the hole | Wikipedia, reporting Bucknill and the wreck's survey |
| Prince of Wales | The thrown shaft's tunnel; ventilation; hatches and doors left, or forced by the water; seams sprung by near misses | Five of eight generators lost, and the pumps with them | The 2012 study as others report it; Middlebrook; Garzke |
| Shinano | Speed kept up | Trimming valves out of the water; pumps not working | Tully |

What they share:

- **Water went by particular ways**, each with an end to it: a gland, a seam, an uptake, an open hatch. Yorktown and Hornet, without power, stopped filling when those spaces were full. Lack of
  power alone did not sink a ship.
- **Setting boundaries is what stopped it.** "To date such leakage has always been controlled when prompt measures have been taken" (Northampton's report, paragraph 57). It failed where men were kept off by fire, or had left.
- **Way on made it worse** in Kongo, Shinano and Ark Royal.
- **A wide space high in the ship is what turns her over**: Northampton's second deck, Yorktown's third, Ark Royal's fan flat.
- **No report gives a rate.** None would let a figure for seepage be set.

So there are three rules that could be drawn from causes, none built: hatches and doors left open when a ship is being abandoned or her parties are away; the strain of way on
a torn bulkhead; and the uptakes as a way between boiler rooms once the deck over them floods.

**Bucknill.** His report was not found on line. By J. R. Stevenson's Edinburgh dissertation it is at The National Archives as ADM 116/4521, with an interim report in ADM 167/116 and the
Director of Naval Construction's own in ADM 239/349; the Liddell Hart Centre has a copy. Getting them means ordering copies.

### 11.2. The trial

An uncommitted patch on stage A, kept for whoever takes stage B up (the project's temporary folder, `trial/stage-b-trial.patch`). In it freeboard at each section is the weather deck
less the full-load draught (where a class has none, its depth, or the mean share for its type); the righting wedge is summed along her length with her sinkage and trim at each; and she goes by an
end when a third of her length is under (judgement). It has none of the girder rule of `doc/damage-design.md`, section 14. Four forms were tried, 30 seeds, both navies alike:

| | Stage A | Reserve: all the hull above water | The same, amidships to the main deck | Reserve 0.48 of it, as now | The same, amidships to the main deck |
| --- | --- | --- | --- | --- | --- |
| Loss, fitting 66 | **0.154** | 0.177 | 0.181 | 0.160 | 0.170 |
| Loss, held out 32 | 0.163 | 0.175 | 0.174 | 0.146 | **0.145** |
| Loss, large ships 17 | 0.317 | 0.405 | 0.307 | 0.280 | **0.233** |
| Prince of Wales, lost | 3% | 0% | 0% | 10% | 10% |
| Kongo, lost; when (2.3 h) | 23%; 2.0 h | 0% | 100%; 23 min | 77%; 1.6 h | 100%; 23 min |
| Royal Oak, Barham, lost | 73%, 17% | 37%, 0% | 100%, 0% | 100%, 7% | 100%, 37% |
| Shinano, when (7.3 h) | 51 min | 4.2 h | 4.2 h | 5.1 h | 5.1 h |
| **Saved:** Takao, lost | 7% | 40% | 100% | 47% | 100% |
| **Saved:** Minneapolis, lost | 27% | 20% | 20% | 77% | 77% |
| **Saved:** Hornet, lost | 23% | 0% | 0% | 0% | 0% |

"Amidships to the main deck" is for ships whose forecastle side is pierced by casemates. The manner of loss is scored worse in all four (0.33 to 0.41 on the fitting set, 0.70 in stage A), mostly because
the trial calls a ship that settles level "plunged"; it isn't a fair comparison.

**The fourth form** (0.48 kept) was run on the ledger and Force Z too. It is as good as stage A or better on most cruiser lines: all Japan's cruisers 44% to 48% (bound 55%), her small ones 23 to
28 (35), American ones or twos 2 to 5 (3, now inside), Japan's with three or more 89 to 93; but the two American cruisers with three or more go from 92 to 83 (85, now outside), Japan's carriers
with one or two 30 to 27 and American carriers with more, or bombed as well, 46 to 40, where all four were lost. Prince of Wales is sunk in 5 strikes of 30, as before, and Repulse in 19, not 15.

**Does it earn building? Not yet, but it is the right shape.** With real decks and the reserve as it is, both held-out sets are better, Kongo and Shinano take about as long as they took, and Hornet is saved. Against it:
the fitting set is a little worse, and Takao and Minneapolis, who came home, are lost one time in two and three in four. So long as it sinks those two it isn't fit to build. Four forms
were judged on the held-out sets, so those sets are no longer a clean test for choosing among the four.

**What would settle it, in order:**

1. The ends of the New Orleans class, whose drawing's scale is uncertain, and Takao's printed depth: hers are off an outline good to half a metre, and she has 2 m of freeboard aft in the trial.
2. What Takao and Minneapolis did to stay up, from their reports, as above for Northampton. Minneapolis lost her bow and flooded forward: how much of her was open?
3. The 0.48 fitted again (B3), then new cases for a clean test.
4. Metacentric heights: Northampton's was 1 ft when hit, and the model gives every heavy cruiser 1.4 m unless her file says otherwise.

**Prince of Wales is not explained by freeboard.** She has 6 to 8 m of it, near what the old rule gave her, and is lost in one run in ten. What the reports add is 11.1's list, hatches, doors and ventilation
above all. No figure was tuned to sink her.
