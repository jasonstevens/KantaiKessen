# Damage: how ships are hurt, saved and lost

A design and a build brief, written 22 December 2026 by a Fable session for an Opus session to build from. It
replaces most of what `doc/simulation/damage.md` lists as judgement with figures taken from ships that were really
hit. It is being built on the branch `damage-build`; section 13 says what was built and what departed from it.

It lands after the carrier battles (`doc/simulation/carrier-battles-design.md`), whose builder is told to leave
`src/sim/combat/damage.ts` alone.

Where this says "the record" it means the 98 cases of section 3, every one read on 22 December 2026 in the report
named beside it. Where a figure is marked **J** it is judgement; **S** is a figure read in a source; **F** is fitted
to named cases of the fitting set; **P** is plain physics.

## 1. The user's answers

The four calls put to the user, and what the user answered on 22 December 2026.

1. **Ships hurt by torpedoes are months in the yard, where they were weeks.** The code charged 12 days a torpedo. The
   record: La Vallette 114 days in the yard after one aircraft torpedo, New Orleans about four months after losing her
   bow, Houston six and a half months, Naka eleven months from hit to service. Bomb damage stays at weeks (Enterprise
   27 days, Shokaku six to eight weeks). This changes the war more than anything else here: a torpedoed cruiser is out
   for a campaign. **The user: yes, torpedo damage costs the recorded months in the yard.**
2. **A badly hurt ship keeps a salvage party aboard and does not simply become "abandoned".** The record is that
   captains took most men off and left a few hundred to fight on (Northampton, Princeton, Houston, Franklin, the
   second day of Yorktown). The ship stays her side's, with fewer hands, and may yet be saved or towed. **The user:
   yes, a badly hurt ship keeps a salvage party aboard.**
3. **Scuttling may fail.** A scuttled ship always sank half an hour after the order. Hornet took nine American torpedoes and
   369 shells and stayed afloat. **The user asked first for a good reason for it, and on 23 December 2026 approved it for this one:**
   with a crippled ship and the enemy near, the player chooses whether to tow her, sink her or leave her, and it is a real decision
   because sinking her takes time and weapons and may fail. Section 4.14 is built, and section 15 says how.
4. **Japan's damage control is specific weaknesses, named and dated, that improve over time, with no general penalty for
   being Japanese.** The design set it down from what the United States Naval Technical Mission wrote in 1946, the
   victor's account, used for the particular things it reports and not for its verdict. The user accepted that Japanese
   damage control was bad, but wanted a better basis than that report's particulars. That research is
   `doc/japan-damage-control-design.md`, and **the user approved it on 23 December 2026**. Its values are in `crews/`,
   and every figure that is Japan's own is in that data. Its section 11 says how its ledger and its two further rules came out.

## 2. Causes found in the code

Line numbers are of `src/sim/combat/damage.ts` at commit 8b77fa63 unless another file is named.

### 2.1 The causes

| No. | Fault | Cause | Where |
| --- | --- | --- | --- |
| C1 | One torpedo sinks a destroyer, wherever it hits | Three things together. (a) A flat 35% chance of "broken in two" for any ship under 3,200 tons hit by 300 kg or more, bow, stern or midships. (b) The hole is 8 m² in the struck section and 2 m² in each neighbour, always (in a ship without wing tanks), and passes 4.6 m³ a second for each m²: 55 m³ a second, 3,400 tons a minute. (c) A destroyer founders at a third of her displacement in water (965 tons for a Fletcher), reached in under a minute. The record is about three quarters (Aaron Ward, 1,680 tons aboard on 2,380 and still afloat) | 580-583, 598-602, 769; `shipModel.ts` 85-106 (`reserve` 0.33) |
| C2 | A Fletcher capsizes where a Benson founders | `wide = beamM >= 12` gives a Fletcher (beam 12.0 m) wing tanks and a list, and a Gleaves (11.0 m) none. A destroyer's machinery spaces run the full beam | `shipModel.ts` 138 |
| C3 | Cruisers and battleships blow up when torpedoed near a turret | A torpedo that opens a magazine section sets it off one time in four (`TORPEDO_MAGAZINE_RISK` 0.25, times warhead over 490 kg). In the record one main magazine went up in about a dozen such hits (Juneau), and one destroyer in 31 | 560, 607-610 |
| C4 | A torpedoed ship floods at once and then stops, or sinks at once | Holes never slow with depth of water inside and are never too small to matter: the struck spaces fill in a minute or two. After that only two things move water: a sprung bulkhead (60% chance each within two sections, 0.125 to 0.375 m²) and a 1% a minute chance that a bulkhead beside a full space "gives way". Parties mend only holes under 1.5 m², pumps skip any space with a hole over 0.05 m². So the first two minutes decide everything; the hours of slow spread that sank Northampton, Yubari, Agano and Natori are a side effect of two random numbers | 563-565, 595-602, 616-621, 769-800, 826 |
| C5 | Gunfire does not sink a ship the way it sank the Savo cruisers | Only hits "at the waterline" (12% of side hits) let water in, each through a hole of six calibres squared (0.25 m² for an 8-inch shell, 68 tons a minute). Holes above the water are not kept. The deck-level spaces flood only from a hold below that is 95% full. So a riddled ship founders on an even keel as her holds fill; she never rolls over through her second deck as BuShips found all three did | 46, 379-382, 391, 769, 779 |
| C6 | A carrier with little aboard cannot be burnt out | The hangar fire is fed only when `hit.aircraft > 0`. With none, a bomb is one `burst` of at most 25 kg in one space, and fire-main risers exist in three sections only, so most bombs never touch the means of fighting the fire | 441, 465-475; `shipModel.ts` 251-252 (fire mains at 0.2, 0.5 and 0.8 of her length) |
| C7 | A carrier with aircraft aboard is lost to one or two bombs, and Japan's more readily before July 1942 than after | Each bomb adds `0.6 × aircraft` of fire to **every** hangar space at once. Two hits with a full hangar put all of it over 0.6; she is then "ablaze from end to end" and is given up after four hours, or after one hour without a fire main. Japanese ships after 1 July 1942 have the figure multiplied by 0.4 (`LINES_DRAINED`): a constant for a side and a date. The time a flight deck is out is another (1.5 hours a hole for the Allies, 4 for Japan) | 54-55, 63-64, 447, 468-473, 741-745 |
| C8 | Petrol does nothing | There is an `aviationFuel` system and no rule that uses it. Lexington, Wasp, Taiho, Shokaku in 1944 and Kaga were lost to petrol or its vapour; Liscome Bay and Princeton to aircraft bombs in the ship | `shipModel.ts` 254 |
| C9 | Ships are abandoned too readily, and all at once | `abandonShip` is raised at a list over 25 degrees, or water over 85% of the reserve, or 60% of the crew lost, or half her spaces burning with no power, or the hangar ablaze. A ship nobody is conning accepts it the same tick. Abandoning empties her of parties and puts her power to zero for good | 737-750 |
| C10 | Scuttling always works (mended 23 December 2026, section 15) | The hulk was sunk outright when `scuttleAt` came | `disabled.ts` |
| C11 | Every ship has the same pumps | Three pumps of 0.15 m³ a second each, 27 tons a minute, destroyer or battleship. An early-war American destroyer's portable pumps moved about 2 tons a minute | 33, 205, 791 |
| C12 | Magazines cook off in minutes | Heat rises by `fire / 480` a second: a magazine beside a fierce fire explodes in 8 to 20 minutes unless flooded. Monssen blew up the next forenoon, Princeton's bomb stowage after 5 h 45 min | 836-841 |
| C13 | The repair bill counts hits | `shellHits × 0.5 + bombHits × 3 + torpedoHits × 12 + …` days | `logistics/supply.ts` 320-338 |
| C14 | Fire-fighting adds no water to the ship | A party knocks fire down and nothing comes aboard. Ralph Talbot listed 20 degrees and Franklin 13 from their own hoses | 824 |

### 2.2 The present model walked through 29 cases

The real `applyShellHit`, `applyBombHit`, `applyNearMiss`, `applyTorpedoHit` and `damageStep` were run on one ship
at a time, with the recorded hits put where the record puts them, 40 seeds a case, no battle: 29 ships' cases and
two variants. The script is not in the repository (it is the pattern for the calibration script of section 8). Two
runs, 61 and 25 seconds, one process each. "Lost" is sunk within the hours run; "abandoned" is the officer's abandonment.

| Case | The record | The present model |
| --- | --- | --- |
| Strong: one Type 93 amidships | Broke in two, sank in 39 min | Lost 95%, median 1 minute: capsized 18, broken in two 14, foundered 6 |
| Selfridge: one Type 93 at the bow | Bow lost; 10 knots; saved | Lost 85%, median under a minute: foundered 15, broken in two 14, blown up 5 |
| La Vallette: one 237 kg aircraft torpedo, engine room | Saved | Lost 58%, median 2 minutes: capsized 17, foundered 6 |
| Oshio: one Mark 14 amidships | Afloat all night; broke in two next morning | Lost 100% in under a minute |
| Chicago at Savo: one Type 93 at the stem | Saved | Saved 100%; 7% of reserve flooded |
| New Orleans: one Type 93 by turret I | Bow lost; saved | Lost 33%, all blown up |
| Minneapolis: two Type 93, bow and fireroom | Saved | Lost 33% (foundered); abandoned 30% |
| Portland: one Type 93 at the stern | Saved | Saved 100% |
| Northampton: two Type 93 to port | Capsized after 3 h 15 min | Capsized 58%, median 2 minutes; the rest float for good with a list of 2.6 degrees |
| Astoria: 65 shell hits | Capsized after 10 h 20 min | Foundered 80%, median 1.8 hours, list 7 degrees; abandoned 78% at 1.3 hours |
| Quincy: 36 shell hits and two Type 93 | Capsized in about 40 min | Lost 100%, median 13 minutes: blown up 17, foundered 14, capsized 9 |
| Kirishima: nine 16-inch and forty 5-inch | Capsized in about 3.5 hours, sea valves open | Lost 53%, median 1.9 hours: foundered 15, blown up 6 |
| South Dakota: 26 shell hits | List under a degree | Saved 97%; list 3.2 degrees at half an hour, 12% of reserve flooded |
| North Carolina: one Type 95 abreast turret I | List off in 6 minutes; 25 knots | Blown up 30%; otherwise as recorded |
| Atago: four Mark 14 to starboard | Capsized in 20 min | Lost 100% in under a minute: capsized 25, blown up 15 |
| Kako: three Mark 10 | Capsized in 5 min | Lost 100% in a minute |
| Yubari: one Mark 14 in a fireroom | Sank after 24 hours of spreading flood | Saved 92%; flooding stops at 20% of reserve |
| Musashi: 16 bombs, 10 Mark 13 over five hours | Capsized 9 hours after the first | Saved 97%; list 0.8 degrees at the end |
| Yorktown: 3 bombs, then two aircraft torpedoes | Fires out in an hour; list 23 degrees; abandoned; afloat 62 hours | Fires out 3.5 hours; list 2.9 degrees; never abandoned |
| Hornet: 3 bombs, 3 aircraft torpedoes | Fires out in one to two hours; list 14.5 to 18; abandoned; would not sink | Blown up 10%; list 4.5 degrees; fires out 46 minutes |
| Enterprise, 24 August 1942: 3 bombs | Fires out; fought on | Saved; fires out 3.3 hours |
| Shokaku at Santa Cruz: six bombs, none aboard | Saved, deck out | Saved 100%; fires out 1.4 hours; nothing flooded; 34 knots |
| The same ship, ten bombs, none aboard | (no such case; Hiryu was lost to four) | Sunk 0%; abandoned 53% |
| Hiryu, June 1942: four bombs, few aboard | Steamed four hours; lost to fire | Abandoned 73% at 1.1 hours; sunk 33% |
| Akagi, June 1942: two bombs, hangar full | Burned 18 hours; scuttled | Abandoned 100% at exactly one hour |
| The same in August 1942 (`LINES_DRAINED`) | | Never abandoned; fires out 3.2 hours |
| Franklin, 1945: two bombs, strike on deck | Fires ten hours; not abandoned; saved | Abandoned 100% at exactly one hour |
| Princeton: one bomb, six armed aircraft below | Hangar ablaze in 15 min; lost at 5 h 45 min | Saved 100%; fire out in 18 minutes |
| Lexington: two aircraft torpedoes, two bombs | Vapour explosion at 1.5 hours; lost | Saved 100% |
| Wasp: two Type 95 at the petrol tanks, fuelling | Abandoned at 35 min | Lost 25% (blown up or capsized) |
| Taiho: one Mark 14 at the petrol tanks | Vapour explosion at 5 hours; lost | Saved 100% |

Scored as chance of loss against what happened (0 or 1), the mean squared error over the 29 real cases is about
0.28. Saying "even chance" for every ship would score 0.25.

Two things the walk shows that the benches had hidden:

- **With the recorded hits the Savo cruisers do not last too long in the present model; they go too soon and the
  wrong way.** Astoria founders upright in under two hours. `doc/verification.md` has the northern group "wrecked but
  mostly still afloat at two hours" in the bench of 5 December. Either the bench gives each of those ships fewer
  hits than the 36 to 65 they took, or it has changed since; it cannot be settled by reading and is listed in
  section 9 to measure.
- **A bow or stern torpedo on a cruiser is already survived** (Chicago, Portland). What sinks Chicago in the Savo
  bench is the rest of what hits her, and the one-in-four magazine (C3) wherever a torpedo lands by a turret.

## 3. The record

### 3.1 Sources opened

All read on 22 December 2026. United States reports are public domain as works of that government; the Naval
Technical Mission's and the Strategic Bombing Survey's likewise.

| Key | Source |
| --- | --- |
| S41 | Bureau of Ships, "Summary of War Damage to U.S. Battleships, Carriers, Cruisers and Destroyers, 17 October 1941 to 7 December 1942" (15 September 1943). HyperWar, `https://www.ibiblio.org/hyperwar/USN/rep/WDR/` |
| W16 to W62 | Bureau of Ships War Damage Reports by number: 16 Lexington, 19 Saratoga, 24 Boise, 26 San Francisco, 29 Quincy, Astoria and Vincennes, 38 New Orleans, 41 Northampton, 43 Helena, 45 Liscome Bay, 50 destroyers by torpedo and mine, 51 destroyers by gunfire, bomb and suicide aircraft, 52 Independence and Denver, 53 Houston, 54 Canberra, 56 Franklin, 57 South Dakota, 61 North Carolina, 62 Princeton. Naval History and Heritage Command, `https://www.history.navy.mil/research/library/online-reading-room/title-list-alphabetically/w/war-damage-reports.html`. Reports 25 Yorktown, 30 Hornet, 37 Chicago and 39 Wasp on HyperWar at the address above |
| EWH | Bureau of Ships, "U.S.S. Enterprise (CV6) War History, 7 December 1941 to 15 August 1945". Naval History and Heritage Command, same place |
| J2 | U.S. Naval Technical Mission to Japan, report S-06-2, "Reports of Damage to Japanese Warships, Article 2: Yamato, Musashi, Taiho, Shinano" (January 1946). `https://www.fischer-tropsch.org/primary_documents/gvt_reports/USNAVY/USNTMJ%20Reports/USNTMJ-200H-0745-0786%20Report%20S-06-2.pdf` (a scan, read as pages). Summary, foreword and the Musashi, Taiho and Shinano sections read; the Yamato narrative not |
| J3 | The same mission, report S-06-3, "Article 3: Japanese Records of Major Warship Losses" (January 1946), `…/USNTMJ-200H-0787-0817%20Report%20S-06-3.pdf` in the same place, all of it. It warns that its Japanese enclosure "is inaccurate in many cases and woefully incomplete"; times from it are used, dates checked against the main report |
| U8, U10, U16 | U.S. Strategic Bombing Survey, "Interrogations of Japanese Officials", Nav. Nos. 8 (Cdr Sekino), 10 (Capt Yamaoka) and 16 (Cdr Okumiya). HyperWar, `https://www.ibiblio.org/hyperwar/AAF/USSBS/IJO/` |
| UC | The same survey, "The Campaigns of the Pacific War", chapter 4. HyperWar, `https://www.ibiblio.org/hyperwar/AAF/USSBS/PTO-Campaigns/` |

Not opened, and so not used: the Admiralty's "H.M. Ships Damaged or Sunk by Enemy Action" (Prince of Wales,
Repulse, Exeter, Hermes, Cornwall, Dorsetshire, HMAS Canberra), anything Dutch, and report S-06-1 on the ships sunk
at Kure in 1945. There is no British, Dutch or Australian case below. That is a gap, named again in section 11.

### 3.2 What the Bureau of Ships concluded

These are its own words and counts, and they shape the design more than any one case.

- Northampton's report, in capitals in the original: "IF THE SHIP DOES NOT SINK WITHIN A VERY FEW MINUTES AFTER
  DAMAGE, SHE PROBABLY WILL SURVIVE FOR SEVERAL HOURS" and "CASES OF LOSS BY BODILY SINKAGE, PLUNGING OR CAPSIZING
  SEVERAL HOURS AFTER DAMAGE HAVE BEEN ENTIRELY ATTRIBUTABLE TO PROGRESSIVE FLOODING" [W41].
- The Savo cruisers: "all three of these ships sank by capsizing… as the compartments flooded, the vessels trimmed
  down by the head putting the second deck under water. With the heel and trim by the bow, free flooding fore and
  aft through the riddled bulkheads on the second deck occurred, destroying a large portion of the water plane
  area with the result that the stability of the ship was reduced and finally eliminated completely" [W29].
- Destroyers, to December 1944: "31 of our destroyers have been torpedoed and seven of them were saved. Of the
  eight vessels damaged by enemy mines, five survived." Of 44 sunk, two capsized outright; "a far greater number
  have gone down by plunging than by bodily sinkage or capsizing". One had an immediate magazine explosion. "It is
  unusual for a fire to occur on destroyers after damage from a mine or a torpedo" [W50].
- The limit for a destroyer whose girder is cut: flooding "somewhat greater than two machinery spaces for the
  smaller classes, and somewhat greater than three machinery spaces for the larger". A hit outside the middle half
  of her length takes the bow or stern off and she floats [W50].
- Destroyers, to August 1945: 251 times damaged. By gunfire, bomb or suicide aircraft, 30 sunk and 162 survived
  (84%). By torpedo or mine, 27 sunk and 21 survived (44%). Of the 30: flooding 14, structural failure 6, magazine
  explosion 5 (one on the hit, four after fire). "More destroyer losses are attributable to progressive flooding
  than to fire." "Fires normally must be brought under control before control of flooding can be undertaken."
  About half of those damaged had fires to fight [W51].
- "During the first year of our participation in the war the Navy suffered severe losses due in large measure to
  inadequate fire protection in combatant ships." The answer was threefold: things that burn taken out, more
  fire-fighting gear and more widely spread (fog nozzles, foam, more pumps), and the Navy's fire-fighting schools.
  By 1944 Killen had 99% of her company through them [W51].
- Cruisers: "Only 7 out of 31 U.S. cruisers hit by torpedoes were sunk, whereas best presently available records
  indicate that 20 out of 24 Japanese cruisers hit were sunk." None of the American ones was lost to a single
  torpedo and two to a pair; three Japanese were lost to one and four to two. Japanese cruisers' centreline
  bulkheads in the machinery spaces "limited the extent of flooding", but "the resultant off-center flooding
  seriously reduced the range of stability" [W54].
- Warheads: the Type 93 "about 1086 pounds" of an explosive about as strong as TNT; Japanese aircraft torpedoes
  338 to 812 pounds [W50], the usual one worth 522 pounds of TNT [W54]. American torpex: 635 pounds "equivalent to
  between 900 and 1200 pounds of TNT" [J2]; the change from TNT "virtually complete" by December 1943 [J2].
- After Savo the Bureau ordered for heavy cruisers: two 100 kW diesel generators, fore and aft; a fire main in a
  vertical loop with cross-connections; a 1,000 gallon a minute diesel fire pump forward of the machinery; six
  petrol-driven portable pumps and twelve electric submersible ones [W29]. A destroyer's portable pumps early in
  the war were two of 60 gallons a minute and three electric submersibles; later three, two of 500 gallons a minute
  and five submersibles [W50].
- Of Japan: outboard spaces of the side protection were kept empty in every ship of cruiser size and up, with
  "great reliance in rapid counterflooding", by remote sea valves in the Yamato class. "The Japanese did not have
  portable submersible pumps." "In general, Japanese damage control technique and equipment were far below both
  U.S. and British standards" [J2].

### 3.3 The cases

In name order. Every third is held out of the fitting (section 8.2): the rule was fixed before any constant below
was set, and no constant in section 4 cites a held-out case as its ground. I had read every case before the rule
was applied, so the hold-out guards the builder's tuning and not my reading. "Lost" below means by the damage;
"scuttled" that her own side finished her.

| No. | Ship | Type | Date | Hits, by kind and place | What failed | Time, and how it ended | Set | Source |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Aaron Ward (DD-483) | DD, US | 7 Apr 1943 | Bombs and near misses | About 1,680 tons of water in 15 minutes on 2,380 tons; some 90 tons of buoyancy left | Sank under tow, on an even keel | Fit | W51 |
| 2 | Abukuma | CL, Japan | 25 Oct 1944 | 1 torpedo-boat torpedo | Two forward firerooms flooded; stopped | 10 knots later; saved from this (bombed and sunk next day) | Fit | J3 |
| 3 | Agano | CL, Japan | 16 Feb 1944 | 2 submarine torpedoes, starboard (bridge, No. 6 fireroom) | List 12 degrees; fire above the fireroom; four more firerooms flooded one after another | Sank after about 9 hours | Held out | J3 |
| 4 | Akagi | CV, Japan | 4 Jun 1942 | 2 bombs in a hangar holding about 40 armed aircraft | The whole hangar alight; induced explosions | Burned 18 hours; scuttled | Fit | J3 |
| 5 | Akizuki | DD, Japan | 19 Jan 1943 | 1 submarine torpedo, starboard, forward | No. 1 fireroom and the spaces ahead of it flooded; bow sagging | 20 knots to Truk; bow cut off; saved | Fit | J3 |
| 6 | Astoria | CA, US | 9 Aug 1942 | At least 65 shell hits, five 5-inch below the waterline; no torpedo | Every fire-main riser cut; fires fought with buckets; a 5-inch magazine exploded after 9 hours and opened her side | Abandoned, reboarded, capsized 10 h 20 min after the first hit | Held out | W29 |
| 7 | Atago | CA, Japan | 23 Oct 1944 | 4 submarine torpedoes, starboard | List 8, 18, 23 degrees; counter-flooded an engine room and fireroom | Capsized in 20 minutes | Fit | J3 |
| 8 | Atlanta | CL, US | 13 Nov 1942 | 49 shell hits and 1 destroyer torpedo, forward engine room | No power; moderate flooding | Scuttled with demolition charges | Fit | S41 |
| 9 | Barton | DD, US | 13 Nov 1942 | 2 destroyer torpedoes | Broke in two | Gone in 10 seconds | Held out | S41 |
| 10 | Beatty | DD, US (1,630 t) | 1943 | 1 torpedo amidships | No electrical power | Abandoned at 4 h 20 min; broke in two | Fit | W50 |
| 11 | Benham | DD, US | 15 Nov 1942 | 1 destroyer torpedo, starboard bow, frame 6 | Bow gone forward of frame 14; began to break up under way | Sunk by her own side | Fit | S41 |
| 12 | Blue | DD, US | 22 Aug 1942 | 1 torpedo, stern | Stern blown off; the tow failed | Scuttled | Held out | S41 |
| 13 | Boise | CL, US | 11-12 Oct 1942 | 8 shell hits; one burst in a 6-inch magazine | Powder fire put three turrets out and was quenched by the sea coming in | Fires out; rejoined in about two hours; saved | Fit | W24 |
| 14 | Bristol | DD, US (1,630 t) | 1943 | 1 German submarine torpedo amidships | No power; broke in two in about 4 minutes | Sank in 8 minutes | Fit | W50 |
| 15 | Canberra (CA-70) | CA, US | 13 Oct 1944 | 1 aircraft torpedo, frame 99, below the belt | Both engine rooms and two of four firerooms flooded through bulkheads torn by a whipping shaft; no propulsion | Towed; saved; repairs complete 15 Oct 1945 | Held out | W54 |
| 16 | Chester | CA, US | 20 Oct 1942 | 1 submarine torpedo, starboard frame 73 | Machinery damaged | Flooding "controlled with difficulty"; saved | Fit | S41 |
| 17 | Chevalier | DD, US | 1943 | 1 destroyer torpedo forward; then rammed in the after engine room | Bow blown off; the collision flooded her | Abandoned at 2 h 40 min, scuttled an hour later; BuShips: she would have steamed away but for the ramming | Fit | W50 |
| 18 | Chicago (Rennell Island) | CA, US | 29-30 Jan 1943 | 2 aircraft torpedoes starboard (after engine room, No. 3 fireroom); 21 hours later 4 more starboard | After the first two: a third of her length flooded, list 11 degrees, no steam; boundaries held, diesels ran pumps, list off in 7 hours. After the four: nothing to be done | Capsized 19 minutes after the last four | Held out | W37 |
| 19 | Chicago (Savo) | CA, US | 9 Aug 1942 | 1 destroyer torpedo at the stem, frame 3; a second a dud | Part of the bow blown off; moderate flooding | Fought on; saved | Fit | S41 |
| 20 | Chitose | CVL, Japan | 25 Oct 1944 | Bombs and three close near misses off the port bow | List 7 degrees, 15 in ten minutes, 20 in twenty | Sank in about an hour | Fit | J3 |
| 21 | Cushing | DD, US | 13 Nov 1942 | 17 shell hits | Fires not put out | Abandoned; blew up from her fires the next afternoon | Held out | S41, W51 |
| 22 | Denver | CL, US | 13 Nov 1943 | 1 aircraft torpedo, starboard frame 100, 9 ft down | 76 ft of her length flooded; list 7 degrees growing to 12 before the flooding was stopped | Saved | Fit | W52 |
| 23 | Duncan | DD, US | 11-12 Oct 1942 | At least 14 shell hits | Fires; flooding by the head | Abandoned and burned through the night; salvage failed next day | Fit | S41, W51 |
| 24 | Enterprise (Eastern Solomons) | CV, US | 24 Aug 1942 | 3 bombs and 4 near misses | Ready powder burned in a gun gallery; steering lost for 38 minutes; list 3 degrees | Fires put out; flew aircraft on; repairs complete 7 Oct | Held out | EWH |
| 25 | Enterprise (off Kyushu) | CV, US | 14 May 1945 | 1 suicide aircraft and its bomb at the forward lift | Fire in the hangar; cut fire mains and hoses put about 2,000 tons of water forward | Fires out in about half an hour; down 6 ft by the head, no list; saved | Fit | EWH |
| 26 | Enterprise (Santa Cruz) | CV, US | 26 Oct 1942 | 2 bombs and 2 near misses | Aircraft alight in the hangar, put out at once by the sprinklers; wing tanks opened | Fought on with two lifts | Fit | EWH |
| 27 | Foote | DD, US | 1943 | 1 torpedo, stern | Stern lost, no propulsion, list 5 degrees | Towed at 4 knots; saved | Held out | W50 |
| 28 | Franklin (off Japan) | CV, US | 19 Mar 1945 | 2 bombs in the hangar while launching: 31 armed and fuelled aircraft on deck, 22 below | Fire-fighting gear lost early; bombs and rockets exploding for five hours; machinery spaces left for smoke, all power lost; list 13 degrees from hose water | Not abandoned (706 stayed); towed; steam after 15 hours; saved | Fit | W56 |
| 29 | Franklin (off Samar) | CV, US | 30 Oct 1944 | 1 suicide aircraft and bomb through the flight deck; about 90 aircraft fuelled, petrol system purged | Great fires on flight and hangar decks; fire main kept | Fires out in about two and a half hours; home under her own power; back 26 Jan 1945 | Fit | W56 |
| 30 | Furutaka | CA, Japan | 11-12 Oct 1942 | Many shell hits: a turret, torpedo tubes (fire), three engine rooms | All power lost 17 minutes after the first hit; flooding spread | Capsized 2 h 40 min after the first hit | Held out | J3 |
| 31 | Hamakaze | DD, Japan | 7 Apr 1945 | Near misses, then 1 aircraft torpedo amidships | Broke in two | At once | Fit | J3 |
| 32 | Hambleton | DD, US (1,630 t) | 1942 | 1 German submarine torpedo amidships | Two machinery spaces flooded and 4 ft in a third; no electrical power; 15% of her girder left | Saved in a calm anchorage with other ships' pumps; back in service 15 Nov 1943 | Fit | W50 |
| 33 | Hammann | DD, US | 6 Jun 1942 | 1 submarine torpedo | Not given in the summary | Plunged | Held out | S41 |
| 34 | Helena | CL, US | 6 Jul 1943 | 3 destroyer torpedoes in 3 minutes: frame 32, then frames 82 and 85 | Bow lost; then broken amidships | Gone 22 minutes after the first | Fit | W43 |
| 35 | Hiei | BB, Japan | 12-13 Nov 1942 | Over 50 shell hits; next day bombs and aircraft torpedoes | Steering gone; fire control wrecked; stopped by the air attacks | Scuttled about 21 hours after the night action | Fit | J3 |
| 36 | Hiryu | CV, Japan | 4 Jun 1942 | Several bombs forward; most of her aircraft away | Fire grew; steamed 4 h 20 min until the engine rooms could not be manned; explosion at 7 hours | Scuttled at 12 hours | Held out | J3 |
| 37 | Hornet | CV, US | 26 Oct 1942 | 3 bombs, 2 crashed aircraft and 2 aircraft torpedoes; six hours later a third torpedo and 2 more bombs; petrol system purged | All power and fire-main pressure lost at once; fires in ten places out in one to two hours with destroyers' hoses and buckets; the third torpedo ended any hope of power, list 14.5 then 18 degrees | Abandoned at 6 h 40 min; 9 American torpedoes and 369 shells then failed to sink her | Fit | W30 |
| 38 | Houston (CL-81) | CL, US | 14 and 16 Oct 1944 | 1 aircraft torpedo under the forward engine room; two days later 1 more aft at the aviation petrol tank | All four machinery spaces flooded (4,500 tons), the after engine room in 30 minutes by a shaft gland; 6,400 tons aboard, list 12 degrees, 3 ft of freeboard; petrol fire aft out in 15 minutes | Abandon ordered and cancelled after 1.5 hours; towed; saved; back in service 6 Oct 1945 | Fit | W53 |
| 39 | Independence | CVL, US | 20 Nov 1943 | 1 aircraft torpedo, starboard frame 105 | 88 ft of her length flooded, 2,900 tons; list 12 degrees settling to 7 | Saved, steaming on one shaft | Held out | W52 |
| 40 | Johnston | DD, US | 25 Oct 1944 | Gunfire over two and a half hours, riddled along the waterline | Shallow flooding outside the machinery spaces with a large free surface; stopped at 09:40 | Rolled over at 10:10 | Fit | W50, W51 |
| 41 | Juneau | CL, US | 13 Nov 1942 | 1 destroyer torpedo in the night action; later 1 submarine torpedo | Magazine | Blew up; gone in about a minute | Fit | S41 |
| 42 | Kaga | CV, Japan | 4 Jun 1942 | At least 4 bombs; aircraft armed and fuelled | Hangar fire reached the petrol tanks | Vapour explosion at 9 hours; sank at once | Held out | J3 |
| 43 | Kako | CA, Japan | 10 Aug 1942 | 3 or 4 submarine torpedoes, starboard; scuttles open | Heavy list at once | Capsized in 5 minutes | Fit | J3 |
| 44 | Kinugasa | CA, Japan | 14 Nov 1942 | 1 bomb that burst below the waterline, and near misses | List 10 degrees, counter-flooded, listed again; petrol fire put out in 3 minutes; flooding boundaries not held | Sank | Fit | J3 |
| 45 | Kirishima | BB, Japan | 14-15 Nov 1942 | About nine 16-inch and forty 5-inch hits | Steering gone; flooding "extensive and rapid" | Abandoned with her sea valves open; capsized | Held out | J3 |
| 46 | La Vallette | DD, US | 30 Jan 1943 | 1 aircraft torpedo (about 522 lb of TNT), forward engine room | Two spaces flooded and 4 ft in a third; no list | 7 knots for 4 hours, then towed; saved; in the yard 1 Apr to 24 Jul 1943 | Fit | W50 |
| 47 | Laffey | DD, US | 13 Nov 1942 | Gunfire and 1 destroyer torpedo at the fantail | Fires | Abandoned; blew up | Fit | S41 |
| 48 | Lexington | CV, US | 8 May 1942 | 2 aircraft torpedoes to port (petrol stowage, boiler rooms) and 2 bombs | List 7 degrees, off in 1 h 20 min; petrol vapour from strained tanks exploded at 1.5 hours and again at 3.5; fire-main pressure failed | Abandoned at 5.9 hours; scuttled with 3 torpedoes at 8.8 hours | Held out | W16 |
| 49 | Liscome Bay | CVE, US | 24 Nov 1943 | 1 submarine torpedo by the after engine room | Aircraft bombs in an unprotected hold detonated | Sank in 23 minutes | Fit | W45 |
| 50 | Maya | CA, Japan | 23 Oct 1944 | 4 submarine torpedoes, port | Heavy list at once | Capsized in 8 minutes | Fit | J3 |
| 51 | Meredith (DD-726) | DD, US | 1944 | Mine | Girder cut | Broke in two 29 hours later | Held out | W50 |
| 52 | Minneapolis | CA, US | 30 Nov 1942 | 2 destroyer torpedoes: bow, and a fireroom | Bow gone forward of frame 20; three of four firerooms flooded | Saved | Fit | S41 |
| 53 | Monssen | DD, US | 13 Nov 1942 | 37 shell hits | Fires not put out | Abandoned; blew up from her fires the next forenoon | Fit | S41, W51 |
| 54 | Musashi | BB, Japan | 24 Oct 1944 | 10 certain aircraft torpedoes, five a side, and 16 bombs over five hours | List 10 to 12 degrees, bow down to the forecastle deck; flooding forward spread; all power lost 2.5 hours after the last attack | Capsized 4 hours after the last attack, 9 after the first | Held out | J2, J3 |
| 55 | Nagara | CL, Japan | 7 Aug 1944 | 1 submarine torpedo, starboard quarter; 18 minutes later 1 more amidships | List 22 degrees in 3 minutes from the first | Sank at once on the second | Fit | J3 |
| 56 | Naka | CL, Japan | 1 Apr 1942 | Submarine torpedo, forward machinery spaces | All power lost | Towed to Singapore; saved; back in service Mar 1943 | Fit | J3 |
| 57 | Natori | CL, Japan | 18-19 Aug 1944 | 1 submarine torpedo, No. 1 fireroom; next day 1 more in the bow | Speed much reduced; then down by the bow | Plunged 4 hours after the second | Held out | J3 |
| 58 | New Orleans | CA, US | 30 Nov 1942 | 1 destroyer torpedo, port bow by turret I | Aircraft bomb magazine and petrol exploded; bow and turret I severed | Reached Tulagi; saved; back in service early Aug 1943 | Fit | W38 |
| 59 | North Carolina | BB, US | 15 Sep 1942 | 1 submarine torpedo, port frame 46, abreast turret I | Hole 36 ft long; four torpedo bulkheads torn, the fifth leaking; flash in a handling room, no fire | List 5.5 degrees off in 6 minutes; 25 knots; kept station | Fit | W61 |
| 60 | Northampton | CA, US | 30 Nov 1942 | 2 destroyer torpedoes, port, frames 98 and 108 | After engine room at once, a fireroom slowly; list 10 degrees at once; oil fire never put out; flooding spread below the second deck until that deck went under | List 20 degrees at 1 h 20 min, 35 at 2 h 50 min; capsized at 3 h 15 min | Held out | W41 |
| 61 | Noshiro | CL, Japan | 26 Oct 1944 | 1 aircraft torpedo, No. 3 fireroom; two hours later 1 more by No. 2 turret | Three firerooms and an engine room flooded one after another; all power lost; list 16 degrees, counter-flooded to 8 | Plunged by the bow 34 minutes after the second | Fit | J3 |
| 62 | O'Brien | DD, US | 15 Sep 1942 | 1 submarine torpedo, bow | Girder strained | Broke up and sank on passage, 19 Oct | Fit | S41 |
| 63 | Oshio | DD, Japan | 20 Feb 1943 | 1 submarine torpedo, starboard forward engine room | Hole 35 ft; three machinery spaces flooded, about 700 tons; stopped | Broke in two next morning | Held out | J3 |
| 64 | Pensacola | CA, US | 30 Nov 1942 | 1 destroyer torpedo, port frame 102 | Intense oil fire | Saved | Fit | S41 |
| 65 | Portland | CA, US | 13 Nov 1942 | 1 destroyer torpedo, starboard frame 133 (stern) | Heavy structural damage aft | Saved | Fit | S41 |
| 66 | Preston | DD, US | 14 Nov 1942 | 5 shell hits, two 6-inch between the firerooms | Torpedo warheads on fire; riddled at the waterline | Capsized | Held out | S41, W50 |
| 67 | Princeton | CVL, US | 24 Oct 1944 | 1 bomb through to the second deck; six torpedo aircraft armed and fuelled in the hangar | Hangar ablaze in 15 minutes; torpedo warheads exploding from 24 minutes; all fire-main pressure lost at 32 minutes | Nearly out at 3 h 50 min with ships alongside, which then left; bomb stowage detonated at 5 h 45 min; scuttled | Fit | W62 |
| 68 | Quincy | CA, US | 9 Aug 1942 | At least 36 shell hits and 2 destroyer torpedoes to port | All firerooms out; list growing fast; water over the upper deck | Capsized about 40 minutes after the first hit, 25 after the torpedoes | Fit | W29 |
| 69 | Ralph Talbot | DD, US | 9 Aug 1942 | 5 shell hits | List of 20 degrees from fire-main water | Righted; 20 knots by noon; saved | Held out | S41, W51 |
| 70 | San Francisco | CA, US | 13 Nov 1942 | About 45 shell hits, two of them 14-inch; none below the waterline | Bridge and controls wrecked; a magazine group flooded by a cut switchboard | Fought on with two turrets; saved | Fit | W26 |
| 71 | Saratoga | CV, US | 11 Jan 1942 | 1 submarine torpedo, port, a boiler room | Three boiler rooms flooded, mostly through broken piping; 1,100 tons | Speed raised from 15 to 17 knots; saved | Fit | W19 |
| 72 | Selfridge | DD, US | 1943 | 1 destroyer torpedo, starboard frame 40, by the forward magazine | Bow lost; the next bulkhead shored | 10 knots to Purvis Bay; saved | Held out | W50 |
| 73 | Shinano | CV, Japan | 29 Nov 1944 | 4 submarine torpedoes, starboard; unfinished, doors open, crew untrained | List 10 degrees at once; one fireroom at once, others slowly; no pumps that worked; counter-flooding late; power lost at 2 h 40 min | Capsized at about 7 h 30 min | Fit | J2 |
| 74 | Shoho | CVL, Japan | 7 May 1942 | Several bombs and many aircraft torpedoes | Capsized | Within 15 minutes of the first hit | Fit | J3, UC |
| 75 | Shokaku (Coral Sea) | CV, Japan | 8 May 1942 | 2 bombs (bow and stern); about a dozen aircraft aboard | Petrol fire forward, put out; could land aircraft and not launch | Saved; one and a half to two months under repair | Held out | U8, U10 |
| 76 | Shokaku (Philippine Sea) | CV, Japan | 19 Jun 1944 | Up to 3 submarine torpedoes, one by the forward bomb magazine | Petrol tanks opened; fire put out by closing the spaces; vapour spread | Blew up "several hours later" | Fit | J3 |
| 77 | Shokaku (Santa Cruz) | CV, Japan | 26 Oct 1942 | 4 bombs amidships and 2 at the after lift; no aircraft aboard | Flight deck out | Saved; to Truk | Fit | U16 |
| 78 | Sims | DD, US | 7 May 1942 | 3 bombs, two in the engine rooms | Buckled amidships | Sank | Held out | S41 |
| 79 | Soryu | CV, Japan | 4 Jun 1942 | Several bombs; aircraft armed and fuelled | Vapour explosion by the petrol tanks within minutes; stopped in 15 minutes | Sank at 9 hours | Fit | J3 |
| 80 | South Dakota | BB, US | 14-15 Nov 1942 | At least 26 shell hits, 6-inch to 14-inch | Radars and circuits cut; one hit below the waterline, two near it | List three quarters of a degree; saved | Fit | W57 |
| 81 | Strong | DD, US | 1943 | 1 destroyer torpedo, port amidships | Three machinery spaces flooded to the waterline; list 15 degrees; a bulkhead split 35 ft from the hit | Broke in two and sank in 39 minutes | Held out | W50 |
| 82 | Suzutsuki | DD, Japan | 7 Apr 1945 | 1 bomb and 2 near misses | Hole from frame 51 to 70; magazines flooded; a bad fire | Reached Sasebo under her own power | Fit | J3 |
| 83 | Suzuya | CA, Japan | 25 Oct 1944 | Near misses only | Her own torpedoes exploded 10 minutes after; stopped, list 6 degrees; more explosions | Sank at 2 h 20 min | Fit | J3 |
| 84 | Taiho | CV, Japan | 19 Jun 1944 | 1 submarine torpedo by the forward petrol tanks | "The damage was considered minor"; no fire; the lift well filled with petrol; fans spread the vapour through closed hangars | Vapour explosion at 5 hours; sank 1.5 hours after it | Held out | J2 |
| 85 | Takao | CA, Japan | 23 Oct 1944 | 2 submarine torpedoes, starboard, well aft | No propulsion | Towed to Brunei; saved | Fit | J3 |
| 86 | Tama | CL, Japan | 25 Oct 1944 | 2 submarine torpedoes, starboard quarter | Capsized | In 12 minutes | Fit | J3 |
| 87 | Tenryu | CL, Japan | 18 Dec 1942 | 1 submarine torpedo, starboard quarter | Heavy flooding aft | Capsized, going down by the stern | Held out | J3 |
| 88 | Vincennes | CA, US | 9 Aug 1942 | At least 57 shell hits and 1 or 2 destroyer torpedoes to port | No steam (blowers drew smoke and flame); every fire-main riser cut | Capsized 55 minutes after the first hit | Fit | W29 |
| 89 | Walke | DD, US | 14-15 Nov 1942 | Gunfire and 1 destroyer torpedo, frame 45 | Bow blown off; her depth charges exploded | Stern plunged | Fit | S41 |
| 90 | Wasp | CV, US | 15 Sep 1942 | 2 submarine torpedoes, starboard forward (petrol tanks, bomb magazines) while fuelling aircraft | Petrol fires at once in three places; little water at the hangar plugs though the pumps were whole; three vapour explosions in 25 minutes | Abandoned at 35 minutes; burned all day; scuttled | Held out | W39 |
| 91 | Yamato (north of Truk) | BB, Japan | 25 Dec 1943 | 1 submarine torpedo, starboard quarter | Hole 25 m long; a turret magazine flooded through a small hole in the inner bulkhead; list 2 to 3 degrees | Saved | Fit | J2 |
| 92 | Yamato (off Kyushu) | BB, Japan | 7 Apr 1945 | 4 bombs and at least 9 aircraft torpedoes, 7 of them to port | List not to be corrected | Capsized 20 to 30 minutes after the last attack | Fit | J2, J3 |
| 93 | Yorktown (bombs) | CV, US | 4 Jun 1942 | 3 bombs, one in the uptakes; petrol system purged | Boilers out, stopped for an hour; fires | Fires under control in an hour; 20 knots 1 h 36 min after | Held out | W25 |
| 94 | Yorktown (torpedoes) | CV, US | 4-7 Jun 1942 | 2 aircraft torpedoes to port; two days later 2 submarine torpedoes to starboard | List 17 then 23 degrees; all power lost, so no counter-flooding | Abandoned 17 minutes after; afloat 62 hours; capsized 15.5 hours after the submarine's two | Fit | W25 |
| 95 | Yubari | CL, Japan | 27-28 Apr 1944 | 1 submarine torpedo, port, No. 1 fireroom | No steam; oil fire 7 minutes after; flooding spread aft for hours | Towed at 3 knots; plunged by the bow at 24 hours | Fit | J3 |
| 96 | Zellars, Hadley and Stormes | DD, US | 1945 | A suicide aircraft each | Severe petrol and ammunition fires | Fires out in 15, 25 and 20 minutes; saved | Held out | W51 |
| 97 | Zuiho (Cape Engano) | CVL, Japan | 25 Oct 1944 | 1 bomb, then a torpedo aft and seven close near misses | Large fire in the lower hangar put out in 12 minutes; later two firerooms flooded and all power lost | Sank 2 hours after the torpedo | Fit | J3 |
| 98 | Zuiho (Santa Cruz) | CVL, Japan | 26 Oct 1942 | 1 bomb by the after lift | Flight deck out | Saved | Fit | U16 |

By type: 29 destroyers (25 American, 4 Japanese), 35 cruisers (19 and 16), 7 battleships (2 and 5), 27 carriers
(14 and 13). Sixty-six for fitting (34 lost, 27 saved, 5 scuttled), 32 held out (22 lost, 9 saved, 1 scuttled).

What the table cannot give, said plainly:

- Times for the Japanese ships are from a Japanese enclosure the mission itself calls inaccurate. They are used to
  the nearest of "minutes", "an hour or two", "many hours".
- Shell hits on Japanese ships are mostly "many". Only Kirishima and Hiei have counts.
- Shokaku's damage is as her officers remembered it in 1945: two bombs at the Coral Sea (most accounts say three),
  six at Santa Cruz.
- Years only are given where I read the report and did not note the day.
- The American sample leans to 1942 and to ships that had a report written, which were the instructive ones.

## 4. The mechanisms

What stays: compartments and systems made from a class's data, water and fire by compartment, list and trim worked
out from where the water is, repair parties, an officer who recommends and a captain who may refuse. What changes:
where water comes in and how fast, what a torpedo does to bulkheads and to the hull's girder, the means of fighting
fire, petrol and ordnance, how long things take, and when a ship is given up. Nothing below names a side. Navies
differ through `crews/` (section 4.12), class data, and what carrier battles' `airPractice/` says of their fuel.

Symbols: `L`, `B`, `T` are a class's waterline length, beam and draught in metres; `F` is `model.freeboardM`;
`W` is a warhead's or bomb filling's weight in kilograms of TNT; `g` is 9.81; `s` is the step in seconds. Cases in
square brackets are the ground for a figure and are all from the fitting set. What a navy or a class had and did
(pumps, practice, a metacentric height) is taken from any report, a held-out ship's included; how a ship fared and
how long she took, from the fitting set only.

### 4.1 The ship model (`shipModel.ts`)

| No. | Change | Ground |
| --- | --- | --- |
| M1 | `BY_TYPE.reserve`: destroyer 0.33 and escort 0.32 to **0.74**; light cruiser 0.38, heavy cruiser 0.40 and light carrier 0.38 to **0.52**. Others as they are | S: Aaron Ward had 1,680 tons aboard and some 90 left on 2,380 [W51]. S: Houston floated with 6,400 tons aboard on 13,900 (0.46), 3 ft of freeboard left [W53]; 0.52 is a little past that. Heavy cruisers and light carriers take the light cruiser's figure (J; Independence is on Houston's hull). Battleships and fleet carriers: no case gives tons, left as J |
| M2 | `wide` is `beamM >= 12` **and the type is not `destroyer` or `escort`** | A destroyer's machinery spaces run the full beam: "largely four-compartment ships" [W51] |
| M3 | A class with `layout.centrelineBulkhead` has the centre hold of each machinery section made as two, `side: 'centrePort'` and `'centreStarboard'`, each half the width, centres a quarter of the centre's width off the line, neighbours of each other. Its boiler, turbine and generator systems are doubled, one a half. `Compartment['side']` gains the two members, one per line in name order; a helper `inboard(model, section, from)` returns the centre space a hit from `from` reaches | S: "centerline machinery space bulkheads… limited the extent of flooding", "the resultant off-center flooding seriously reduced the range of stability" [W54]. Atago and Maya: four hits on a side, over in 20 and 8 minutes |
| M4 | `Compartment` keeps `heightM` (it is passed to `add` and dropped): `T` for a hold, `F` for the deck level | Needed for heads of water |
| M5 | Each pump system moves `0.05 × sqrt(fullLoadTons / 2000)` m³ a second (0.05 for a destroyer, 0.12 for a 12,000-ton cruiser, 0.22 for a battleship), not 0.15 for all | J. No report read gives a ship's fixed pumping in figures |
| M6 | `gmM` comes from an optional `layout.gmM` where the class has it | S: Taiho 2.13 m, Shinano 3.5 m [J2]; Independence 5.6 ft [W52] |
| M7 | A ship that carries aircraft and has no flight deck gets an `aviationFuel` system too, in the hold of her last section but two | S: Houston's tank was at frame 145, well aft [W53]. J for other classes |

The test that every class has between 15 and 70 compartments rises to 90. A new test holds the model to a figure:
the centre holds of a Cleveland's machinery sections together take 4,500 tons within a quarter [S: Houston, W53].

### 4.2 Water

`ShipDamage` gains `riddled: number[]`, the area in m² of holes in the side of each deck-level compartment between
the waterline and the weather deck. `breach` stays the area open to the sea below the waterline, `leak` the area
open to neighbours.

**W1. Through a hole below the waterline** water comes at `INFLOW × breach` m³ a second, `INFLOW = 2.7` (P: an
orifice passes 0.6 of `sqrt(2 g h)`, at a metre's head). It was 4.6. A torpedo's hole still fills a space in a
minute; a shell's takes an hour.

**W2. Through holes above the waterline** water comes only when the sea reaches them. For a deck-level compartment
at `x` metres forward of amidships:

```
sinkage   = floodTons / (1.025 × 0.7 × L × B)          // 0.7: waterplane coefficient, J
immersion = sinkage + trimM × x / L + (B / 2) × tan(|list|)
under     = clamp(immersion / F, 0, 1)                  // holes lie evenly up the side
in        = 0.6 × riddled × under × sqrt(2 g × immersion / 2)   when immersion > 0
slop      = 0.6 × riddled × min(1, 0.5 / F) × sqrt(2 g × 0.25) × sea
```

`sea` is 0.2 in a calm and 1 in heavy weather, from the weather where she is (J; Boise's holes above the water
"shipped" water "on turns" [W24]). Water standing higher inside than the sea outside runs back out through the
same holes and through `SCUPPER_M2 = 0.02` a compartment (J). Deck-level compartments span the beam, so their free
surface (already in `stability()`) is what rolls her over: this is the Bureau's account of Savo made mechanical.

**W3. Between compartments** water moves at `0.6 × leak × sqrt(2 g × h)`, `h` the difference in level in metres
(the difference of the two fractions full, times `heightM`). Up from a hold to the deck level only when the hold is
95% full, as now, or where a torpedo has opened the deck above (T5).

**W4. Seepage.** A hold more than half full seeps into each neighbouring hold as through `SEEP_M2 = 0.003` until a
party has set the boundary there: 30 minutes' work at full strength for each neighbour. This replaces the 1% a
minute "gives way" rule. It is piping, glands, cable holes and strained seams: Saratoga's three boiler rooms
"principally through fractured piping" [W19]; Houston's after engine room in 30 minutes by a shaft gland [W53];
Denver's list growing from 7 to 12 degrees "before progressive flooding was stopped" [W52]. F: at this size one
flooded fireroom passes about 40 tons an hour each way, which sinks a 3,500-ton Yubari in about a day [J3].

**W5. Mending.** Plugging a hole in the side, `breach` or `riddled`: 0.0002 m² a second a party, as now, for holes
under 1.5 m². Shoring a bulkhead, `leak`: **0.00002** m² a second a party, a tenth of that: a sprung bulkhead of
0.05 m² takes 40 minutes, a split one is not mended at sea (J; the held-out cases are its test). "Halting leaks was one of the weakest phases of damage control" [W51].
Parties go to fires before floods, as now and as the Bureau says they had to.

**W6. Pumps.** Fixed pumps need power and move M5's figure. Portable pumps need none and move what `crews/` says for
her size (4.12). Together they are applied as now, to spaces whose holes are 0.05 m² or less, counting `riddled`
that is under water as a hole.

**W7. Water from fighting fire** stays aboard. A party on a fire with water from the fire main adds
`HOSE_M3_PER_S = 0.03` to the space it fights, times its strength. A cut riser pours `RISER_M3_PER_S = 0.1` into its
deck-level compartment while the main has pressure, for `ISOLATE_SECONDS = 1200` ("not isolated for more than
twenty minutes" [EWH]). Hangar sprinklers that are on add `SPRINKLER_M3_PER_S = 0.3` a hangar compartment. F: about
2,000 tons in half an hour forward in Enterprise in 1945, three sections [EWH]; Franklin's 13 degrees [W56].

**W8. Counter-flooding** of wing spaces needs power; machinery spaces can always be flooded from the sea, at the cost
of what is in them. S: Yorktown, "damage control measures could not be taken because of loss of all power" [W25];
Atago and Shinano flooded firerooms and engine rooms to right themselves [J3, J2]. The rest of the rule (8 degrees,
two spaces, 60% of the room left) is as now. Added 23 December 2026: a Japanese ship floods her wing spaces by sea valve,
with no power (`seaValveCounterFlooding`), and in any ship a wing space let in from the sea takes no more than 0.55 of its
room while she lists 16 degrees or more [J2] (`doc/japan-damage-control-design.md`, section 6.4).

### 4.3 Shell hits

Where a shell lands is decided as now (turret, deck, side). On the side:

| Step | Now | Becomes | Ground |
| --- | --- | --- | --- |
| At or below the waterline | 12% of side hits; hole of 6 calibres squared | **5%**; hole of **2** calibres squared for armour-piercing shell (0.08 m² for an 8-inch), 6 for others | F: San Francisco 0 of 45, South Dakota 1 to 3 of 26, Boise 2 of 8: about 4 of 79. The hole size is J: an armour-piercing shell's own bore and a half |
| The belt's height, 40% of the rest | Tested against the belt; through it, a burst inside and a hole of a calibre squared in the hold | The same test and burst; the hole goes to **`riddled` of the deck-level compartment**: 2 calibres squared for armour-piercing, **40** for other shell, 3 m² at most | S: a shell "blew a 4 ft. by 5 ft. hole" in Boise's light plating [W24] (1.9 m²; 40 calibres squared of an 8-inch is 1.6) |
| Upper works | A burst on the deck level | The same | |

Every burst in a deck-level compartment adds `0.1 × sqrt(charge)` m² to that compartment's `leak` (0.18 for an
8-inch armour-piercing shell), 1 m² at most, in place of the chance of 0.05 to 0.1 now: the "riddled bulkheads".
J, to be checked by how long Quincy and Vincennes last (section 9).

A shell bursting in a magazine, or flash from a turret pierced (4% of such hits, as now), starts a **powder fire**:
the magazine's fire goes to 0.8 and its heat to 0.5, its turrets are out, and it explodes by the rule of 4.11 unless
flooded. It detonates on the hit one time in a hundred, plus `charge / 1000`. S: Boise's forward magazine burned
and was drowned by the sea through the same hole [W24]; one destroyer of the 30 lost to gunfire, bombs or suicide
aircraft blew up on the hit [W51]; no magazine went up on a hit among the 93 and more on Quincy and Vincennes [W29].

### 4.4 Bombs and near misses

**B1. Where it bursts** is as now, by `bombPenetrationMm` against the decks.

**B2. What it does where it bursts** is `burst()` as now, with two additions. A burst within one section of a
fire-main riser cuts that riser one time in two (now only a burst in the riser's own compartment can). And a bomb
that bursts on the deck level adds a hole of `0.02 × bombKg` m², 6 at most, to `riddled` there one time in three
(a side blown out: Hornet's contact bomb left an 11-foot hole [W30]).

**B3. A hangar burns by what is in it.** `FLAMMABILITY.hangar` is no longer 2 for all: it is `0.8 + 1.7 × load`,
`load` being carrier battles' fire load (0 to 1) when the first fire started there, raised if a later hit finds
more. A bomb in a hangar sets alight the compartment it bursts in, by `burst()`, and no longer adds
`0.6 × aircraft` to every hangar compartment. Fire then spreads along the hangar by the ordinary rule, which at
`load` 1 takes it from end to end in about a quarter of an hour (Princeton, 15 minutes [W62]) and at `load` 0
leaves a fire two parties put out in a quarter of an hour (Zuiho in 1944, 12 minutes [J3]). `LINES_DRAINED` and
`LINES_DRAINED_FROM` go.

**B4. Sprinklers.** Where `crews/` gives her hangar sprinklers and the fire main has pressure in that third of the
ship, they come on at each hit one time in two and count as two more parties in every hangar compartment, with
W7's water. F: on in Enterprise at Santa Cruz and in 1945, not got on in Princeton, cut in Franklin in 1945.

**B5. The flight deck.** A bomb through it stops flying for `crews.flightDeckHours` a hole, or until she reaches
a yard where that is null. The 1.5 and 4 hours by side go.

**B6. A near miss** is a charge in the water. Its filling is half the bomb's weight (J, a general-purpose bomb); it
bursts between 2 and 15 m off, evenly (J). With `R = 0.9 × cbrt(W)`:

- nearer than `R`: the plating is opened. `breach += 4 × (1 − d / R)²` m² in the outboard hold there; where there is
  no side protection and the ship is under 15,000 tons, half as much again in the hold next aft or forward, and a
  chance of 0.15 for each system in the section to be put out by shock;
- farther: seams start, `breach += 0.02 + bombKg / 5000` as now.

F: Chitose, three close off one bow, 7 degrees at once and 20 in twenty minutes [J3]; Aaron Ward, 1,680 tons in
a quarter of an hour [W51]; Enterprise at Santa Cruz, three wing tanks opened and nothing inboard [EWH]. S: bombs
"can not do sinking damage unless they are capable of penetrating below the waterline in case of hits, or well
below the surface in case of close near misses" [J2].

### 4.5 Torpedoes and mines

`W` is the warhead in TNT: `warheadKg` times 1.5 for torpex and 1 for the rest (data, section 5). With
`size = (W / 490)^(2/3)` and the hit placed in its section by `hit.along`:

**T1. The hole.** `breach += 8 × size` in the outboard hold of the struck section (the wing if she has wings, else
the centre, or the half M3 gives).

**T2. Side protection.** With `r = W / (70 × torpedoDefenceDepthM)`: under 0.8 it holds, and the space inboard seeps
(W4) only; from 0.8 to 1.3 the inboard space gets `leak += 0.3 × (r − 0.8) / 0.5`; over 1.3, or with no protection,
it is opened, `breach += 4 × size`. The 70 is the present figure and stands: North Carolina's 405 kg against 5.6 m
is 1.03, and her inner bulkhead's "seams were opened" and "several compartments inboard" flooded [W61]; Yamato's
torpex hit of 1943 is 1.27 and let water into a magazine "from a small hole" [J2].

**T3. The bulkheads at either end of the struck section**, each `d` metres from the hit. With
`R = 1.35 × cbrt(W)`: nearer than `R / 2`, split, `leak += 0.5` in the next hold; nearer than `R`, sprung,
`leak += 0.2 × (1 − d / R)`; else nothing more than W4. This replaces the 2 m² breaches in both neighbours and the
random springing two sections away. F: both of Houston's engine-room bulkheads, 16 and 24 ft from a 237 kg
warhead, gave [W53]; Denver flooded for 76 ft [W52]; La Vallette and Hambleton each had two spaces and part of a
third [W50]. In a ship with side protection that held (T2), the bulkheads are those of the wing.

**T4. Shock** on systems: `SHOCK` as now (J).

**T5. Upwards.** One hit in two opens the deck above: `riddled += 2 × size` and `leak += 0.1` in the deck-level
compartment of the struck section (J; Denver flooded "on the third deck and first platform" at once [W52]).

**T6. Oil fire**: a chance of **0.1** in destroyers and escorts and **0.25** in others, not 0.6. S: "unusual" in
destroyers [W50]. F: fire in Pensacola and Yubari; none in North Carolina, Denver, Houston's first, Chicago at Savo,
Saratoga or Yorktown.

**T7. Magazines and stowed explosives.** Three cases, in place of `0.25 × size`:

- A hit that opens a **main magazine's** compartment sets it off **0.08** of the time, and she is destroyed.
  F: Juneau, against North Carolina, Yamato in 1943, Helena, Vincennes, Quincy, New Orleans' 8-inch magazine and
  Hornet, where it did not. S: one destroyer of 31 [W50].
- A **carrier's** magazine compartment is her bomb and torpedo stowage. Opened, it goes **0.5** of the time where
  nothing lies between it and her side (`torpedoDefenceDepthM` 0, or `r` over 1.3 there), else 0.08. Under 15,000
  tons full load she is destroyed; above, that end is wrecked (4.6) and the two sections next to it are opened.
  F: Liscome Bay, bombs "stowed in the hold" of a merchant hull, gone in 23 minutes [W45]; not Hornet or Wasp.
  The 0.5 is J.
- The **foremost magazine section of a cruiser that carries aircraft** holds their bombs. Opened by a torpedo, they
  go **0.2** of the time and take the bow off (4.6) without destroying her. F: New Orleans, whose bomb magazine
  "extended to the shell with no armor or liquid protection" [W38], against Helena, Minneapolis, Vincennes and
  Quincy.

**T8. Men lost**: as now.

A mine is a torpedo hit under the bottom: the same rules with the hole in the centre hold.

### 4.6 The girder

`ShipDamage` gains `girder?: number`, the share of the hull's strength amidships that is gone, and
`ends?: ('bow' | 'stern')[]`.

A torpedo, mine or the explosion of T7 takes `loss = min(0.97, 1.5 × cbrt(W) / (T + F + B / 2))`: the hole's
length against half the hull's girth. A Type 93 takes 0.80 of a Fletcher and 0.53 of a New Orleans; a 237 kg
aircraft torpedo 0.63 of a Fletcher.

- **In the first or last fifth of her length** the loss counts half as much again. At 0.6 or more that end is
  wrecked: `ends` gains it, every section beyond the hit is flooded and its systems lost, the wrecked end's water
  counts half in the trim (its own weight has gone with it, J), the bulkhead inboard is sprung by T3, and she makes
  no more than `END_LOST_KNOTS = 10` (J). A wrecked stern takes the steering, and the shafts seven times in ten
  (J; Takao was towed [J3]). F: bows off Chevalier, Benham, Walke, Minneapolis, New Orleans, Helena and Akizuki,
  none of which sank from that alone.
- **Amidships** the losses of hits in the same or neighbouring sections add. At 1 or more she breaks at once
  (Helena: two Type 93 three frames apart [W43]). Otherwise she breaks at once with chance
  `clamp((loss − 0.6) / 0.3, 0, 1)`: 0.1 at 0.63, 0.37 at 0.71, 0.73 at 0.82. F: Bristol broke and Hambleton did not,
  same class and warhead, 0.71; Hamakaze broke at 0.82; La Vallette held at 0.63.
- **After that**, with 0.6 or more gone, she may break as she works: each hour a chance of `GIRDER_HAZARD = 0.02`,
  ten times that while the flooded machinery sections (60% full or more) number more than her limit, which is 2
  under 2,600 tons full load and 3 above (S: W50's limits for "the smaller" and "the larger" classes); three times
  in heavy weather; twice making more than 10 knots; a quarter at anchor or alongside. F: Beatty broke after 4 h
  20 min; Hambleton, in a calm anchorage, did not; O'Brien broke up on passage a month on.

`sinkShip(… 'Broken in two')` as now. The flat 35% goes.

### 4.7 List, trim, capsizing and plunging

`stability()` is unchanged but for M3's halves, which need nothing new: they are compartments off the centreline.
`CAPSIZE_LIST` stays 35 and the rule that she goes with no metacentric height and a list over 5 degrees stays; so do
foundering at the reserve (M1) and plunging by the trim. What is new is that water now reaches the deck level (W2,
W7, T5) where it has a free surface the width of the ship, so a ship can roll over hours after she was hit, and
that a destroyer's reserve (M1) and girder (4.6) make her more likely to plunge or break than to founder or
capsize, as the Bureau counted.

### 4.8 Fire

**F1. Water to fight with**, by thirds of the ship (bow, middle, stern), the best of:

| Means | Rate against `PARTY_FIRE` | When |
| --- | --- | --- |
| The fire main | 1 | Power, a working pump, and that third's riser; or, with `crews.loopedFireMain`, any riser |
| Diesel fire pumps | 0.7 | `crews.dieselFirePumps` for her size is 1 or more and a diesel generator's compartment is neither flooded nor burning |
| A ship alongside, or portable pumps | 0.5 | `damage.alongside`, or `crews.portablePumps` for her size over 3 m³ a minute |
| Buckets | 0.15 | Otherwise |

Now it is 1 with a fire main or with ships alongside (`damage.ts` 763) and 0.3 without. F: Hornet, no power, destroyers alongside, ten fires out in one to
two hours [W30]; Princeton nearly out in under four hours the same way [W62]. The 0.15 is J (Astoria's bucket
brigades held her fires and did not put them out, but she is held out).

**F2. How well the parties fight**: `PARTY_FIRE × (0.6 + 0.4 × crews.fireSchooled)`; a fire in a `fuel` or `hangar`
compartment, or one of petrol (4.9), is fought at half rate without `crews.fogAndFoam`. F: Houston's petrol fire
out in 15 minutes in 1944 "with only the most modest of firefighting facilities" [W53]; Franklin's of October 1944
out in two and a half hours [W56]; Enterprise's of 1945 in half an hour [EWH].

**F3. What burns.** `quarters` and `stores` burn at 0.75 of their figure where `crews.stripped` (J for the figure;
S for the practice: Hornet's fires were "fed by excess clothing, upholstered furniture", "program of removal of
inflammable material was evidently not complete" [W30]; Enterprise's stripping [EWH]).

**F4. Heat and smoke below.** A machinery section whose deck-level compartment (or hangar) burns over 0.6 loses
its watch: each minute a chance of `0.02 × fire` that its boilers, turbines and generators stop until the fire
above is under 0.3. F: Princeton's after fireroom and engine room left "almost immediately", fire-main pressure aft
gone in three minutes [W62]; Franklin's left after 2 h 20 min [W56]; Vincennes' blowers "drawing smoke and flame
into firerooms" [W29].

Growth, spread, burning out and what fire does to systems are as now.

### 4.9 Petrol and ordnance

`ShipDamage` gains, for a ship with an `aviationFuel` system:

```ts
fuel?: { state: 'inUse' | 'purged' | 'secured'; leakingSince?: SimTime; vapour: number }
/** Armed aircraft, and weapons lying loose, where a hangar fire can reach them. */
ordnance?: number
```

`state` is fixed at the first hit: `'inUse'` if carrier battles' `Readiness.fuelling` is true (asked for in section
6); else `'purged'` if her navy's `airPractice` has `fuelPurged` and the raid was seen coming; else `'secured'`.
`ordnance` is `Readiness.armed + Readiness.loose` at each bomb hit, the largest seen.

**P1. The tanks are opened** by a torpedo or mine in their section or the next (0.9), or by a bomb or near miss
that bursts in or opens their compartment (0.5); half those chances where `crews.tanksProtected`. F: Shokaku in
1944 and Houston, torpedoes at the tanks, both opened [J3, W53]; Kinugasa, a near miss [J3]. S: after Taiho
"all gasoline tanks were to be surrounded by a three-foot layer of reinforced concrete" [J2].

**P2. Opened while in use**: petrol fire at once, 0.8 in the tanks' deck-level compartment and in each hangar
compartment within one section.

**P3. Opened while secured**: no fire. `vapour` rises by `s / 3600`, to 1. From 0.3, each minute an explosion with
chance `0.004 × vapour`. That is about four hours on. F: Shokaku in 1944, fire "extinguished promptly… by closing all access", "gasoline fumes,
however, began to seep throughout the ship. Several hours later an enormous explosion" [J3]. The held-out cases
are the test (Lexington 1.5 hours, Taiho 5).

**P4. Opened while purged**: P3 one time in five, else nothing (J; no fitting case).

**P5. Fire over the tanks**: their compartment heats as a magazine does (4.11) and ends in P6. F: Soryu, minutes,
with the fire at the tanks [J3].

**P6. A vapour explosion**: `burst()` of 60 kg in the tanks' hold, the deck level above and every hangar compartment
within two sections; fire 1 in each; one time in two `breach += 2` at the tanks; shock as T4 within two sections.
(J for all of it. Taiho, held out: flight deck split, hangar sides out, hull opened below the water, sank in an
hour and a half.)

**P7. Ordnance in a hangar fire.** While any hangar compartment burns over 0.5 and `ordnance` is above 0, each
minute each item goes off with chance 0.02: `burst()` of 30 kg in that compartment; one time in three the same in
the space below, unless `armour.deck` is 60 mm or more; one time in three the nearest riser is cut. F: Princeton,
six torpedo aircraft, first explosions 24 minutes after the hit and 9 after the hangar was alight [W62]; Franklin,
"intermittent heavy explosions" for five hours and her vitals whole under "the armored portion of the hangar deck"
[W56].

**P8. Bomb and torpedo stowage** is a magazine for 4.11. Princeton's went after 5 h 45 min.

### 4.10 Power

As now, with F4 and these two:

- A ship whose class has `layout.emergencyDiesels: 0` has none. S: the 1,630-ton destroyers [W50].
- Portable electric pumps are counted in `crews.portablePumps` only while she has power of any kind, the diesels'
  included; petrol-driven ones always. S: the pumps and the diesel generators were ordered together [W29].

### 4.11 Magazines

Heat in a magazine with fire in it or beside it rises by `fire × s / MAGAZINE_HEAT_SECONDS`, with
`MAGAZINE_HEAT_SECONDS = 14400`, not 480: four hours beside a full fire, longer beside a lesser one. F: Monssen
the next forenoon, Princeton 5 h 45 min, Duncan burning all night and not blown up. S: four of the 30 destroyers
were lost to "magazine explosion following fire" [W51]. Flooding a magazine is as now, a decision; it needs power
or a hold below the waterline that the sea can be let into, which every magazine in the model is.

### 4.12 Crews' damage control: `crews/`

A new data kind, one file a navy and date, named and checked as `nightFighting/` is
(`src/sim/data/check.ts` 217-230): `src/data/crews/<navy>-<year>.json`, with the month added only for a navy's
second change in a year, and every navy with ships having an entry from 7 December 1941. `doc/data/README.md` already
names the kind for gunnery, night fighting, radar, pilots and damage control; this design fills only the last and
leaves room for the others as sibling blocks.

```ts
export const crewsSchema = z.strictObject({
  navy,
  from: isoDate,
  damageControl: z.strictObject({
    /** Fire pumps with their own diesel engines, by size of ship. */
    dieselFirePumps: bySize(z.number().int().min(0)),
    /** How much of portablePumps is by electric ones, which need the ship's power (added in the building). */
    electricPumps: bySize(z.number().min(0)),
    /** The share of a ship's company taught at a fire-fighting school, 0 to 1. */
    fireSchooled: z.number().min(0).max(1),
    /** Hours to make a holed flight deck fit to fly from at sea; null where it was left for a yard. */
    flightDeckHours: z.number().positive().nullable(),
    /** Fog nozzles and foam at the repair stations in quantity. */
    fogAndFoam: z.boolean(),
    /** Sprinklers and water curtains in carriers' hangars. */
    hangarSprinklers: z.boolean(),
    /** A fire main in loops with cross-connections: a cut riser is shut off and the rest keeps its pressure. */
    loopedFireMain: z.boolean(),
    /** What her portable pumps move together, in cubic metres a minute, by size of ship. */
    portablePumps: bySize(z.number().min(0)),
    /** Wing spaces are flooded from the sea by valves worked from a distance, and need no pump and no power (added 23 December 2026). */
    seaValveCounterFlooding: z.boolean(),
    /** Paint, linoleum, wooden furniture and loose bedding taken out of ships. */
    stripped: z.boolean(),
    /** Petrol tanks walled in with concrete or water. */
    tanksProtected: z.boolean(),
  }),
  ...sourced,
})
```

`bySize` is `{ capital, cruiser, destroyer }`: destroyers and escorts; cruisers and light and escort carriers;
the rest. A ship's entry is the latest of her navy's on or before the day, found as `nightFighting`'s is.

The entries to write, with what each figure rests on:

| Entry | Figures | Ground |
| --- | --- | --- |
| `unitedStates-1941`, from 7 December 1941 | `fireSchooled` 0; `fogAndFoam` false; `stripped` false; `loopedFireMain` false; `dieselFirePumps` 0, 0, 0; `portablePumps` destroyer 2.2, cruiser 4.4, capital 6.6; `hangarSprinklers` true; `flightDeckHours` 1.5; `tanksProtected` false | S: "inadequate fire protection" in the first year [W51]; Lexington's "nonavailability of fog nozzles" [W16]; the loop, diesel pump and pumps ordered only after Savo [W29]; a destroyer's two 60-gallon pumps and three submersibles [W50]; Lexington's water curtain and Enterprise's sprinklers [W16, EWH]. J: a submersible's 150 gallons a minute, which no report read gives; the cruiser's and capital ship's pumps (twice and three times a destroyer's); 1.5 hours, the present figure |
| `unitedStates-1943`, from 1 June 1943 | `fireSchooled` 0.5; `fogAndFoam` true; `stripped` true; `loopedFireMain` true; `dieselFirePumps` 0, 1, 1; `portablePumps` 2.2, 8.2, 12 | S: the Savo orders, six 60-gallon pumps and twelve submersibles in a heavy cruiser, one 1,000-gallon diesel pump [W29]; Enterprise's stripping [EWH]. J: the date (when the orders were carried out was not read), 0.5, and the capital ship's pumps |
| `unitedStates-1944`, from 1 June 1944 | `fireSchooled` 0.9; `portablePumps` 7.3, 8.2, 12; the rest as 1943 | S: Killen's 99% in 1944; a destroyer's three 60-gallon pumps, two of 500 and five submersibles [W50, W51]. J: the date |
| `japan-1941`, from 7 December 1941 | `fireSchooled` 0; `fogAndFoam` false; `stripped` false; `loopedFireMain` false; `dieselFirePumps` 0, 0, 0; `portablePumps` 0.45, 0.9, 1.0; `hangarSprinklers` false; `flightDeckHours` null; `tanksProtected` false | As `doc/japan-damage-control-design.md`, section 6.3, gives them, with its sources. S: a capital ship's four to six hand pumps, no submersibles, a single fire main with too few valves, no school for whole companies, wooden furniture to the end. J: the smaller ships' hand pumps; that schooling is 0 |
| `japan-1942`, from 1 September 1942 | `hangarSprinklers` true; `dieselFirePumps` 0, 0, 1; the rest as 1941 | S, second hand: foam in carriers' hangars and added fire pumps after Midway. J: the day; that battleships had the pumps |
| `japan-1944`, from 1 August 1944 | `fogAndFoam` true; `tanksProtected` true; `portablePumps` 0.55, 1.1, 1.8; the rest as 1942 | S: the concrete, after Taiho; petrol pumps from late 1943 and their faults; portable foam gear by 1945. J: the day; petrol pumps counted at half. The carriers' "large capacity fog foam systems" [J2] were aboard before Taiho was lost: that they were fitted because of her was a misreading here |
| Every other navy with ships | A copy of `unitedStates-1941`, its notes saying so | Generated: no report of theirs was opened. UNSURE throughout |

### 4.13 The officer: salvage parties, abandoning, reboarding

`DECISION_KINDS` gains `'salvageParty'`. `ShipDamage` gains `salvageParty?: SimTime`. The present single test (C9)
becomes two steps.

**O1. "Take off all but a salvage party"** is put to the captain when another ship of her side is within 2 nmi to
take the men, and any of:

- a list of 15 degrees or more and no power [Yorktown 23 degrees, Hornet 14.5 to 18];
- water over 85% of her reserve [Houston, 6,400 tons aboard, 88% of M1's figure, with all but a salvage party off];
- fire over 0.6 in a quarter of her compartments and no water better than buckets (F1) [Princeton at 32 to 42
  minutes];
- a hangar on fire with `ordnance` going off.

Accepted: her parties are halved (two at least), the watch below stays while there is steam, and
`salvageParty` is set. She is still hers and still fought. A ship that sinks or blows up loses to `crewLost` the men
then aboard: all who are left, or one in five of them with a salvage party only.

**O2. "Abandon ship"** is put only when she is going:

- the deck edge at her low side is under (`immersion` of W2 at amidships is `F` or more) and her list has grown a
  degree or more in the last ten minutes; or
- water is over 95% of her reserve and rising; or
- her trim is within a metre of the plunging rule and growing; or
- 60% of her crew are lost, as now; or
- O1's fire condition has stood for `FIRE_HOPELESS_SECONDS = 10800` with a magazine or bomb stowage heating.

The 25-degree and 85% tests, "half her spaces burning with no power", and `HANGAR_FOUGHT_SECONDS` and
`HANGAR_LOST_SECONDS` go. S: the Bureau's rule that a ship which has not gone in the first minutes has hours
[W41]; its test for danger, "weather deck at low side or end continuously awash and flooding progressing" [W50].
F: Franklin was not abandoned through ten hours of fire; Atago at 23 degrees and growing; Shinano's men were
taken off four and a half hours after, three before she went.

**O3. A ship nobody is conning** accepts O1 at once and O2 at once. A conned ship's captain is asked, with the
deadline as now (the player keeps the power to refuse both).

**O4. Left by her staff.** The staff's decision in `disabled.ts` to leave or scuttle a ship that cannot move, with
the enemy near, is as it is, and is how Hornet's abandonment at 18 degrees comes about.

**O5. Reboarding** (`disabled.ts`, `salvageable` and `reboard`) is as now, and sets `salvageParty` where it
clears `abandoned`. Yorktown's second day is that.

### 4.14 Scuttling

Built on 23 December 2026 with some departures: section 15.

`disabled.ts` 320-327 sinks the hulk when `scuttleAt` comes. Instead, at `scuttleAt` the ship standing by does one
of three things, the first she can:

1. **Torpedoes**, if she has any in her tubes: she fires up to four, one at a time five minutes apart, at a stopped
   target at 1,000 yards. Each is rolled for by `torpedo.ts`'s own faults (`goesOff` and its fellows) with no
   chance of missing, lands evenly along the hulk's engaged side by `applyTorpedoHit`, and is taken from her tubes.
2. **Guns**: 30 rounds a five minutes from her main guns by `applyShellHit` at 2,000 yards, for half an hour.
3. **Sea valves**, where a salvage party or crew is aboard the hulk: every hold is flooded deliberately over
   `SEA_VALVES_SECONDS = 7200` (J; the one ship read of that was sunk so, Kirishima, is held out).

If the hulk is afloat an hour after the last of it, the staff is told "She will not sink" and chooses again between
standing by and leaving her (the existing `staffChoice`, with scuttling struck out once tried). F: Hornet, nine
torpedo hits reported "apparently not all detonated" and 369 rounds, "burning fiercely and slowly sinking" [W30];
Princeton, one torpedo into her magazines [W62]; Chevalier, one [W50].

### 4.15 The repair bill

`repairDays` (`logistics/supply.ts` 320-338) is worked out from what is wrong with her, not from counts of hits.
`ShipDamage` gains `opened: number`, the count of hold compartments a torpedo, mine or near miss ever opened by
1 m² or more. In days at a fleet base's yard:

| Item | Days | Ground |
| --- | --- | --- |
| The first hold opened by a torpedo, mine or close near miss | 90 | F: La Vallette 114 days in the yard; New Orleans about 120; Houston 196 for two hits [W50, W38, W53] |
| Each further one | 20 | F: the same three |
| Each machinery section that was 60% flooded | 15 | F: Houston's four |
| A wrecked end (4.6) | 30 | F: New Orleans |
| Girder cut (0.6 or more gone) | 60 | F: Hambleton, a year from hit to service [W50] |
| Each bomb that burst inside | 12 | J. The two ships with times read are held out and are its test: Enterprise, three bombs, 27 days in the yard; Shokaku, two, six to eight weeks |
| Each compartment burnt out (`burnt` over 0.5) | 8; a hangar compartment 15 | F: Franklin of October 1944, 88 days hit to service [W56] |
| Each shell hit | 3, 60 at most | J: A. W. Grant, 22 hits, four months hit to service [W51], is the one figure read |
| Each system destroyed | Turret 30; boiler, turbine or generator 10; the rest 5 | J |
| Days of storm damage | As now | |

The bill is the largest item plus half the sum of the rest (work goes on in several places at once; J). Pace by
port, dock and repair ship, the cap of a year, and `dock()` are as now. Checked against the cases: La Vallette
90 + ½(20 + 30) = 115 (114); New Orleans 90 + ½(20 + 30 + 30 + 30) = 145 (about 120); Houston
90 + ½(5 × 20 + 4 × 15 + 60) = 200 (196).

### 4.16 A ship caught unready

A ship hit while her task force's `readyAt` is still ahead (surprised), or in port, has her doors open: for
`CLOSE_UP_SECONDS = 300` after her first hit every compartment leaks to its neighbours as through 0.05 m² more, and
each deck-level compartment has 0.3 m² of `riddled` that is shut when the time is up (scuttles and doors in the
side). F: Kako, "all portholes were open", gone in five minutes [J3]; Shinano, steaming with "watertight doors on
and above the armored deck… open" [J2]. J for the sizes.

## 5. Data to add

| Kind | What | Who writes it |
| --- | --- | --- |
| `src/data/crews/` (new) | The entries of 4.12: `unitedStates-1941`, `-1943`, `-1944`; `japan-1941`, `-1942`, `-1944`; one for each of `australia`, `britain`, `germany`, `netherlands`, `newZealand` from 1941, copied and marked UNSURE. Each names its sources and says in `notes` which figures are sourced and which judged | The builder of this design, from section 4.12 |
| `classes/*.json`, `layout.gmM` (optional) | Taiho 2.13 [J2]. Independence 1.7 [W52]. Shinano 3.5 [J2] is in the data (this said she was not) | The builder |
| `classes/*.json`, `layout.aviationFuel` (optional) | Where a carrier's petrol is about her machinery. `aft` and `forward` for the Taiyo class (their movement records; added 23 December 2026). Absent means as the model makes them: both in a fleet carrier, forward in a smaller | The builder, that one only |
| `classes/*.json`, `layout.emergencyDiesels` (optional, a count) | 0 for the Benson and Gleaves classes ("1630-tonners have no emergency diesel" [W50]). Absent means as the model makes them now | The builder, those two only |
| `torpedoes/*.json`, `tntFactor` (optional, default 1) | 1.5 for a torpex warhead [J2, W54]. Which entries are torpex, and from when, is for the owners of that data: the present files hold one warhead a torpedo, and the Mark 13's 183 kg and Mark 14's 303 kg are of different years. Until they say, `W = warheadKg` | Asked of the submarine and carrier battles jobs (section 6) |
| `doc/data/sources.md` | A "Crews" section saying how the entries were made, and the entries of sections 3.1 and 4.12 by key | The builder |
| `doc/data/README.md` | `crews/` is begun, for damage control only | The builder |

Not data: the cases. They are a test fixture (section 8.2), in `src/sim/combat/damageCases.ts`.

## 6. Seams, files changed, and who owns them

| File | Change | Owner while this is built |
| --- | --- | --- |
| `src/sim/combat/damage.ts` | Most of section 4. It is 866 lines and will pass 1,200: split into `damage.ts` (state, stability, condition, the step), `damage/hits.ts` (shell, bomb, near miss, torpedo, girder), `damage/fire.ts` (fire, petrol, ordnance, magazines) and `damage/officer.ts` (decisions) | This design. Carrier battles leaves it alone and must have landed first |
| `src/sim/combat/shipModel.ts` | 4.1 | This design. The ship-data jobs change class data, not this file |
| `src/sim/combat/disabled.ts` | 4.13 (a ship with a salvage party is aboard, not abandoned) and 4.14 | This design. Surface battles last changed it on 22 December |
| `src/sim/logistics/supply.ts` | `repairDays` only (4.15) | This design, that function only. Bases design owns ports and docks and is not touched |
| `src/sim/state.ts` | `ShipDamage` gains `ends`, `fuel`, `girder`, `opened`, `ordnance`, `riddled`, `salvageParty`; `DECISION_KINDS` gains `salvageParty`; `STATE_FORMAT` rises by one from whatever it is then (31 today), with a line in its comment | Shared. Every job raises it; take the next number at merge |
| `src/sim/data/schema.ts`, `check.ts`, `assemble.ts` | The `crews` kind, as `nightFighting` is plumbed (those three files name it; the entry for a navy and day is found as `combat/light.ts` finds its own); `layout.gmM`, `layout.emergencyDiesels`, `tntFactor` | Shared with every data job: add, in name order, and expect conflicts on the lists |
| `src/sim/air/attack.ts` | Passes the whole `Readiness` and the raid's `warned` to `applyBombHit`, not one number; near misses get a distance | Carrier battles owns the file. This is a change to three call sites after it lands |
| `src/sim/air/readiness.ts` | `Readiness` gains `fuelling: boolean`: any squadron of hers has a batch in `servicing`, or a flight of hers is being armed or spotted | **Asked of carrier battles.** If it has landed without it, the builder of this adds it |
| `src/sim/combat/torpedo.ts`, `submarine.ts`, `logistics/flotilla.ts` | Pass `tntFactor`; nothing else | Surface battles and submarine design own them: one argument |
| `src/sim/view.ts`, `src/ui/panels/` (the ship panel's damage control tab), `ShipList.tsx` | What section 7 step 9 shows | This design for the damage tab; the flight deck panel is carrier battles' |
| `doc/simulation/damage.md`, `doc/verification.md`, `doc/interface.md`, `doc/data/*` | Brought up to date as each step lands | This design |

What this design needs from others and leaves to them:

- **Carrier battles**: the fire load, `armed`, `loose` and `warned` as it has built them, plus `fuelling`. Its
  `airPractice.fuelPurged` is used as it stands; whether Japan purged after Midway is its call (its section 9, item
  9), and this design takes whatever the data says. This design removes `LINES_DRAINED`, which was standing in for
  that entry.
- **Kamikaze design**: a suicide aircraft's hit is a bomb hit with petrol. It should call `applyBombHit` with the
  aircraft's bomb and add its fuel as fire in the compartment struck; the fire rules here do the rest. It needs no
  change to this design.
- **Submarine design**: torpedo data (`tntFactor`, warheads by date). Its hits come through `applyTorpedoHit` as now.
- **Bases design**: yards, docks and their pace stay as they are in `repairDays`; a raid on ships in port is a ship
  caught unready (4.16).
- **Theatre staff, fleet level, intelligence**: nothing asked. They will see ships out of action for months (4.15)
  and should not assume a damaged ship returns in weeks.

## 7. Build steps

Each leaves the game playable and the tests green. The case script of section 8.2 is written first and run after
every step; its table goes in the commit message. None may be skipped to reach a number.

1. **The cases and the script.** `src/sim/combat/damageCases.ts`, `scripts/damageCases.ts` and the test of 8.2
   with its bounds set loose enough for the present code to pass. Nothing in the simulation changes. Record the
   present scores in `doc/verification.md`.
2. **`crews/`.** Schema, check, plumbing, the entries, the docs. Nothing reads it yet. Test: the data check's rules.
3. **The ship model** (4.1): reserve, `wide`, halves, `heightM`, pumps by size, `gmM`, the second fuel system.
   `STATE_FORMAT` rises here if compartment counts change what a save holds (they do: arrays are by compartment).
   Expect: destroyers stop foundering; Japanese cruisers hit on one side list harder.
4. **Water** (4.2) and **shells** (4.3). Expect: Astoria lasts hours; Quincy and Vincennes capsize inside the hour;
   South Dakota's list falls under 2 degrees.
5. **Torpedoes** (4.5) and **the girder** (4.6). Expect: destroyers hit at the ends live and those hit amidships
   mostly break; New Orleans and North Carolina stop blowing up; Northampton's and Yubari's slow ends appear.
6. **Fire, power and magazines** (4.8, 4.10, 4.11), with `crews/` read. Expect: Hornet's fires out with help
   alongside; destroyers burning all night.
7. **Bombs, petrol and ordnance** (4.4, 4.9), after carrier battles has landed. `LINES_DRAINED` and the two deck
   times by side go in this step and not before, so that the carriers are never without either rule.
8. **The officer and scuttling** (4.13, 4.14).
9. **What the player sees.** In the damage control tab, in the style it has (`doc/interface.md`, "Damage control
   as rebuilt"): holes above the water shown on the profile as holes below are; "Fire-fighting water" in the list
   of what is aboard; "Hull strained" or "Hull broken" in the officer's assessment; for a ship with petrol,
   "Petrol system: in use", "secured" or "purged", and "Petrol vapour in the ship"; "Salvage party aboard"; the new
   decision in the brass-edged box with "Take off all but a salvage party" and its reason. The enemy's ships show
   nothing more than now. Messages: "Bow lost", "Stern lost", "Petrol vapour exploded", "Salvage party left
   aboard", "She will not sink".
10. **The repair bill** (4.15). Last, because it changes the war and not the battle.
11. **The unready ship** (4.16).

After step 8, and again at the end, the measurements of section 9.

## 8. Tests

### 8.1 Rules, one test each

In `src/sim/combat/combat.test.ts` or beside the new files:

- A hole above the waterline passes nothing to an upright ship in a calm, and passes water once she is heeled so
  that it is under.
- A shell hole below the waterline takes more than half an hour to fill a cruiser's wing space; a torpedo's hole
  fills it in under three minutes.
- A torpedo 2 m from a bulkhead splits it and one 12 m from it does not.
- A ship with a centreline bulkhead hit in an engine room lists more, and loses less steam, than her sister
  without.
- A destroyer with three machinery sections flooded and her girder cut breaks within the hour in most seeds; with
  two, in few.
- A torpedo in the first section of a cruiser never sinks her by itself in 200 seeds.
- A carrier with a fire load of 0 hit by one bomb in the hangar has the fire out within half an hour with her fire
  main whole; with a fire load of 1 the hangar is alight from end to end within half an hour.
- Tanks opened while in use burn at once; secured, they explode some hours later in most seeds; purged, in few.
- A party fighting a fire puts water into the ship, and a ship fought for hours lists from it.
- With no power, a ship with diesel fire pumps fights a fire faster than one with buckets.
- A magazine beside a fire does not explode in the first hour.
- "Abandon ship" is not raised for a ship listing 20 degrees and steady; "salvage party" is.
- A scuttling torpedo that is a dud leaves the hulk afloat, and the staff is asked again.
- `repairDays` for one torpedo hit amidships is over 90 at a fleet base.
- A save of the old format is refused as the others are.

### 8.2 The calibration test, from the recorded cases

`src/sim/combat/damageCases.ts` holds the 98 cases of section 3.3, one object each, in the table's order:

```ts
export interface DamageCase {
  id: string                       // 'northampton'
  name: string                     // as the table
  source: string                   // the keys of 3.1
  heldOut: boolean                 // every third, as the table says
  ship: string                     // a ship or class in the data; the nearest class where she is not there, and say so
  time: SimTime                    // for crews/ and airPractice/
  before?: { fireLoad?: number; armed?: number; fuel?: 'inUse' | 'purged' | 'secured'; unready?: boolean; alongsideFrom?: number }
  events: { atSeconds: number; kind: 'bomb' | 'mine' | 'nearMiss' | 'shells' | 'torpedo'; along?: number; from?: 'port' | 'starboard'; weapon: string; count?: number; rangeYards?: number }[]
  /** What happened, by the damage alone: a ship her own side sank counts as she stood before that. */
  recorded: { lost: boolean; hours?: [least: number, most: number]; manner?: 'blownUp' | 'brokeInTwo' | 'burned' | 'capsized' | 'foundered' | 'plunged'; listDegrees?: [number, number]; firesOutHours?: [number, number] }
  hours: number                    // how long to run
}
```

Where the record gives no place for a hit the case gives none and the script spreads it by seed. Scuttled ships
are scored on what the record says of them before the scuttling (Hornet: not lost; Hiei: lost). A case whose ship
has no class in the data (Shinano) is kept in the file and skipped, with the reason printed.

`scripts/damageCases.ts [seeds] [case]` runs each case as section 2.2's walk did: one ship, the real hit functions,
`damageStep` at 10 seconds for the first hour and 60 after, no battle. It prints, for the fitting set and the held-
out set apart:

- **Loss score**: the mean over cases of `(p − lost)²`, `p` the share of seeds in which she was lost (sunk, or
  abandoned and not afloat and reboardable at the end).
- **Time score**: among cases lost in the record with `hours`, the share where the model's median time to loss,
  in the seeds that lose her, lies between a third of `least` and three times `most`.
- **Manner score**: among those, the share where the commonest manner is the recorded one.
- Each case's line: `p`, median hours, manners, list at 30 minutes, fires out.

The numbers the build must reach, at 60 seeds:

| | Present code (29 walked cases) | To reach, fitting set | To reach, held-out set |
| --- | --- | --- | --- |
| Loss score | about 0.28 | 0.12 or less | 0.17 or less, and within 0.06 of the fitting set's |
| Time score | not measured | 0.6 or more | 0.5 or more |
| Manner score | not measured | 0.6 or more | 0.5 or more |

And these whatever the scores, because each is a known fault: a torpedo at either end of a cruiser loses her in
under 5% of seeds (Chicago at Savo, Portland); New Orleans is lost in under 10%; North Carolina never blows up in
200 seeds more than three times; a destroyer torpedoed at the bow (Chevalier's torpedo alone, Benham, Akizuki) is
lost in under 25%; Franklin in 1945 is not abandoned in more than a quarter; Shokaku at Santa Cruz survives in
more than 80%; and a carrier of her class with nothing aboard hit by ten 1,000-pound bombs is lost, or abandoned
and not reboarded, in more than half (judgement: there is no such case, and it is the fault as it was put to me).

**The rule of the hold-out.** Constants marked F or J in section 4 may be moved, within a factor of two unless a
note says why further, to bring the fitting set's scores in. The held-out set is run and printed but nothing is
moved to improve it. If it misses its bound, that is written in `doc/verification.md` as it stands, with the cases
that miss, and the user is told; the constants are not then re-fitted to it. A constant marked S or P is not
moved at all.

`src/sim/combat/damageCases.test.ts` runs the same at 12 seeds, the flagship bounds only and the fitting set's loss
score under 0.16, and must take under 30 seconds. The full script is not part of `npm test`.

## 9. What to measure, and what to expect

By arithmetic or the walk, before any long run:

| What | Now | Expect after |
| --- | --- | --- |
| Destroyer, one Type 93 amidships: lost | 95%, in a minute | 75 to 90%, most within an hour, by breaking |
| Destroyer, one Type 93 at the bow: lost | 85% | under 25% |
| American destroyers lost of those torpedoed, taking hits evenly along the length | nearly all | 60 to 80% (the record: 24 of 31) |
| Heavy cruiser, one Type 93 in the machinery: lost | about 30% | under 10% (no American cruiser was lost to one) |
| Heavy cruiser, two Type 93 on one side amidships: lost | 58%, in 2 minutes | 40 to 70%, over one to five hours |
| Japanese heavy cruiser, four torpedoes on one side | lost at once | lost in 5 to 30 minutes by capsizing |
| A cruiser's main magazine going up on a torpedo hit abreast it | 25% | 8% |
| Astoria's 65 hits | founders in 1.8 hours | afloat at 3 hours in most seeds; lost in 5 to 15 |
| South Dakota's 26 hits: list | 3.2 degrees | under 2 |
| Hornet's fires, no power, ships alongside | out in 46 minutes | out in 1 to 3 hours |
| Carrier, fire load 1, two bombs: hangar alight end to end | at once | in 10 to 30 minutes; lost or burnt out in most seeds where her fire main is cut |
| Carrier, fire load 0, six bombs | 34 knots, nothing flooded, never in danger | fires out in 1 to 3 hours; flight deck out; lost in under 20% |
| Repair of one torpedo hit at a fleet base | about 25 days | 100 to 150 |

To measure when there is power (each line is a command to run in the repository, and what to look for):

- `node scripts/damageCases.ts 200`: the full table at 200 seeds, both sets.
- `node scripts/bench.ts savoIsland 30 600`: how many hits Quincy, Vincennes and Astoria each take, and when each
  goes. This settles whether the bench's slow sinkings (section 2.2) were hits or damage. Expect Quincy and
  Vincennes gone inside 90 minutes in most seeds, Astoria afloat at two hours, Chicago lost in under one seed in
  five.
- `node scripts/bench.ts javaSea 30 600`, `guadalcanalFirst`, `guadalcanalSecond`, `capeEsperance`, `surigaoStrait`
  the same: ships lost a seed against `doc/verification.md`'s table. Expect fewer ships sunk inside the bench's
  hours and more left crippled; that is a move towards the record at Guadalcanal and away from nothing known.
- `node scripts/airBench.ts midway 30`, `santaCruz 30`, `coralSea 30`, `easternSolomons 30`: carriers lost a side.
  Expect Japan's losses at Santa Cruz to fall towards none, and at Midway to stay near four only if carrier
  battles' fire loads are near 1 for the three hit at 10:25.
- `node scripts/headless.ts` as `doc/verification.md` runs it: heavy cruisers "blown up by bombs" should all but
  vanish (4.3's powder fire, 4.11's hours).

None of these was run for this design. The benches are a check on it and never a thing to fit it to.

## 10. What not to do

- No multiplier for a side, a date or a bench anywhere. Where navies differ it is by a field of `crews/` or
  `airPractice/` that names a practice or a piece of equipment and a source, or by class data.
- No fitting to the battle benches. If Midway or Savo comes out wrong after this, the cause is looked for; a
  constant here is not moved to mend it.
- No tuning to the held-out cases (section 8.2).
- No scripting of what happened: no ship is saved or lost because she was. Lexington's explosion at 12:47 is a
  chance each minute, not an appointment.
- No hit points, and no "damage level" summed over hits, here or in the repair bill.
- Do not let the player see an enemy ship's water, fires or petrol. He sees what he sees now.
- Do not make new controls for what the officer can decide. One new decision, in the existing box.
- Do not hand-roll a data loader for `crews/`: copy `nightFighting/`'s plumbing.
- Do not touch `air/` beyond the three call sites and the one field, or ports and docks in `supply.ts`.
- No git hooks.

## 11. What stays unbuilt

- **British, Dutch and Australian practice and cases.** No report of theirs was opened. Their `crews/` entries are
  copies. The Admiralty's "H.M. Ships Damaged or Sunk by Enemy Action" is the source to open
  (Prince of Wales, Repulse, Exeter, Hermes, Cornwall, Dorsetshire, Canberra).
- **Armoured flight decks and closed hangars** as things in themselves. The model has the armour's thickness and
  nothing of a hangar closed in on all sides, which Taiho's inquiry called "a major obstacle" to clearing vapour.
  It needs a field of class data nobody has sourced.
- **Bombs in the uptakes** (Yorktown stopped for an hour by one).
- **Smoke** as something that hides a ship or drives men from more than the machinery spaces.
- **Oil moved from tank to tank** to take off a list without taking on weight, which is how Lexington and Chicago
  were righted. The game counter-floods.
- **Jettisoning** aircraft, depth charges and topweight. Torpedoes only, as now.
- **Slowing or turning to fight a fire**, and the wind over the deck.
- **Men saved and lost** as a thing the war counts. `crewLost` is kept and used as now.
- **Suicide aircraft**, left to the kamikaze design.
- **Shock from her own guns** (South Dakota's power).
- **Tows that part**, and weather on a tow, beyond the girder's hazard.
- **Ships sunk in shallow water and raised**, which `state.ts` has for ports and this does not change.

## 12. Other calls, which are Claude's and which you may overrule

None of these is yours yet. Each is the default the build will take.

1. **Every third case in name order is held out.** It keeps Northampton, Astoria, Lexington, Taiho, Strong and
   Selfridge, six of the most instructive, out of the fitting. A different third would fit better and test worse.
2. **A destroyer's reserve of buoyancy is three quarters of her displacement** on one ship's figures (Aaron Ward),
   and cruisers' a little over half on one other's (Houston). Battleships and fleet carriers stay at the old
   guesses.
3. **Yorktown's captain took everyone off at 23 degrees; the game keeps a salvage party aboard** in the same
   state, and so will save a few ships he might have lost and lose men he saved.
4. **Japanese crews fight an ordinary fire as well as American crews of 1941.** The cases read do not show
   otherwise (Zuiho's hangar fire out in 12 minutes, Kinugasa's petrol fire in 3). What Japan lacks in the data is
   pumps, loops, schools and, until 1944, portable foam.
5. **The dates the American improvements take effect** (June 1943 and June 1944) are judgement. The orders are
   sourced; when the fleet had them is not.
6. **Other navies copy the American entry of 1941.**
7. **Torpex is counted at one and a half times TNT**, the low end of what the sources say (1.4 to 1.9).
8. **The present torpedo defence figure of 70 kg a metre stands**, because the two hits that test it (North Carolina,
   Yamato) agree with it.
9. **Yard times are what the yards took, alterations and all.** New Orleans and Houston came back with more than
   was mended. The bill is therefore somewhat long for a navy in a hurry.
10. **A scuttling ship fires at most four torpedoes** before asking again.
11. **A ship caught unready has five minutes of open doors**, on Kako alone.
12. **`damage.ts` is split in four.** It could stay one file of 1,200 lines.

## 13. As built (22 December 2026)

Built on the branch `damage-build` in the order of section 7, one commit a step, by an Opus session. Not built then: 4.14 and
its message and tests, which came on 23 December 2026 (section 15). Items 6 and 7 of `doc/japan-damage-control-design.md`, section 10, were
built on 23 December 2026, but for the rule on lost repair parties, which was tried and left out (its section 11).
`doc/simulation/damage.md` says how it works now and `doc/verification.md` how it does; the targets of section 8.2
that it misses are listed there and nothing was moved to meet them.

**Where the build departs from the design.** All of these are the builder's (Claude's) calls.

Water and strength:

- **Stability** (4.7) weighs the water: below the waterline it steadies her, above it makes her top-heavy, a
  part-flooded space's water runs only as far as it can, and her righting arm goes with her freeboard. The linear rule
  the design kept capsized ships by formula at a list of 5 degrees.
- **Cuts in the girder add up where they overlap**, by how near they are, and not over the whole hull.
- **A lost end counts half** in the water aboard, since its own weight has gone with it.
- **A space flooded on purpose has its sea valves shut when it is full** (`shut`). Nothing in the design or the old code
  did, and a flooded magazine filled ships from the sea without end through any leak.
- **The ship's own pumps draw only from her holds.** Water on the decks above is for portable pumps and the scuppers.

Bombs, fire and petrol:

- **A bomb opens the side above the water only where nothing keeps its burst in or up**: not through a flight deck, which
  is above the hull, and not behind 60 mm or more of belt. As first built to the letter of B2 it capsized battleships and
  carriers, against the design's own source that bombs "can not do sinking damage unless they are capable of penetrating
  below the waterline" [J2].
- **A loaded hangar catches along its length by a rule of its own.** By the ordinary rule, which the design says takes a
  quarter of an hour, it took an hour and a half.
- **One shell in four that bursts in a magazine's part of the ship finds its powder.** The fitting ships had one such
  fire (Boise) in some 200 hits; without this the model gave four.
- **A cruiser's petrol burns and makes no vapour**, and what explodes of it is small. It is floatplanes' petrol.
- **Deck armour of 60 mm keeps a fire's heat from a magazine under it.**
- **A carrier has bomb stowage at both ends of her machinery**, not forward alone.
- **Spare parties go to the fires.**

The officer:

- **A ship is also given up burnt out, with no power and only buckets**, after three hours of fires past fighting, though
  no magazine is heating. So Akagi, Kaga, Soryu and Hiryu were left; Franklin, no less burnt, had water.
- **A ship going down by an end is given up when half her last ten minutes' settling would take her under**, not all of
  it: most settle slower and slower, and stop.
- **A burnt-out ship can't be boarded again** (`gutted`).

The rest:

- **Crews:** portable pumps say which of them need the ship's power (`electricPumps`); a navy may have two entries in a
  year.
- **Repair** (4.15): the shells' days are one item, since they share a cap; a hold holed by less than 1 m² costs none.
- **Unready** (4.16): a force with no action-stations time set counts as surprised only in an action. A ship torpedoed
  out of the blue by a submarine is therefore closed up, unless her case says otherwise as Kako's and Shinano's do.
- **What the player sees** (step 9): no "Hull broken", since a ship whose hull breaks has sunk; the messages are one new
  kind, "Ship badly damaged".

**The second round (23 December 2026).** The first build lost American destroyers too seldom to one torpedo, carriers too seldom to
their own petrol, and cruisers and battleships too often to shells and bombs. The causes, and what was changed, all of it the
builder's (Claude's) calls:

- **Sections are 10 m long in destroyers and escorts**, one machinery space each, as W50's bulkheads have them (29 to 36 ft). At 13 m a
  Benson had three such spaces for four, and a blast reached too few bulkheads. Her draught is what floats her weight at a block of 0.50
  (Hambleton), where the data's is "at most", to the foot of the screws. The same rule serves both navies.
- **A shaft thrown out of line** tears the next bulkhead it runs through one time in two: a further space flooded so in five ships of ten
  (Beatty, Wadleigh, Chevalier when she was rammed, Canberra, Houston; not Hambleton, La Vallette, Denver, Independence or Reno).
- **More machinery spaces flooded than she bears** now multiplies the girder's hazard by 20, not 10. Beatty and Fechteler broke in some six
  hours of it between them, which is about 0.3 an hour; this gives a third of that.
- **Trim** goes by the waterplane's own inertia. The rule before, a hundredth of the displacement to the centimetre, trimmed every ship two
  or three times too far. Killen, some 700 tons forward, trimmed about nine feet [W51]: 75 tonne-metres a centimetre, where the old
  rule gave 29 and this gives 68.
- **A hole above the water is on one side.** A list puts the holes of one side under and lifts the other's clear; before, all were taken as on the low side.
- **A warship's reserve of buoyancy** is 0.48 of her hull between waterline and main deck, in place of a share of displacement by type (M1).
  That is Aaron Ward's; Houston floated at 0.36. It keeps destroyers where they were (0.65 to 0.8 of displacement), and raises cruisers (0.52 to about 0.6) and fleet
  carriers (0.40, a guess, to about 0.55). Merchant hulls and escort carriers keep the old guesses.
- **A bomb blows out the side** only of a ship with less than two decks above the water, since it bursts one deck down; and what bursts
  in a hangar opens no way for water, nor does what bursts over an armoured deck open that deck.
- **A torpedo hit notes what is in a carrier's hangar**, as a bomb hit did; before, the aircraft and weapons aboard a torpedoed ship counted for nothing.
- **Petrol opened in use goes on leaking as it burns**, and explodes in minutes (Soryu); before, it burned once and was spent. Fleet carriers
  have tanks before and abaft the machinery (Franklin's "forward" and "after" systems [W56]); others keep one group, forward.
- **A vapour explosion** reaches as far along the hangar as the vapour has filled the ship, and the petrol it throws there burns as aircraft do.

W50 counts 24 of 31 destroyers lost, but that includes ships hit by more than one torpedo or by other weapons. By the Bureau's three summaries,
October 1941 to December 1944, a single torpedo amidships lost about 10 of 13 and one near an end about half, most of those later or by another hand
(rammed, scuttled, a magazine, broken weeks after).

**Corrections to the text above.** Shinano is in the data after all, with her class, so her case runs. A shell's hole
does not take over half an hour to fill a cruiser's wing tank, as 8.1 has it: the tank is too small. The rule's test
fills a fireroom.

## 14. True freeboard: the figures found, and a correction tried and left out (23 December 2026)

**The fault.** `shipModel.ts` gives every class `0.6 × draught + 2` metres of freeboard. True freeboard is hull depth less draught, and for destroyers and
cruisers it is 1 to 2 metres less; for the newest American battleships 3 to 4 less, for most fleet carriers about a metre more. Three other figures were
fitted on top of it and make up for it: the 0.48 of M1, the girder's 1.5 (4.6), and the "+ 1" metre past which a trimmed ship plunges.

**What was found.** `dimensions.depthM` in 82 class files (51 Japanese, 31 American) is the hull's depth to the main deck at the side amidships, a carrier's to her hangar deck, with
its source in the file. Nothing reads it yet. How good each is:

| Kind | Classes |
| --- | --- |
| Printed on a sheet or in a table opened | Clemson, Bagley, South Dakota; all the Japanese, which are the Japanese Wikipedia's quotations of the navy's tables, not the tables themselves |
| From a damage report's draught, list and freeboard | Cleveland (Houston, W53) |
| Measured on a midship section | Allen M. Sumner, Fletcher, Porter, Wickes; Yorktown at frame 36 |
| Measured on a profile by its frames, to half a foot or a foot | Atlanta, Baltimore, Benson, Brooklyn, Essex, Farragut, Gleaves, Iowa, Mahan, New Orleans, Northampton, Omaha, Pensacola, Portland, Ranger, Sims, Tennessee, Wasp |

The measuring was checked where a figure is also printed: Bagley 19 ft 6 in against 19 ft 8, Clemson 21 ft against 20 ft 8, Fletcher the same. Cleveland's came out a foot over
Houston's, which is the deck's camber. Hambleton's draughts make a Gleaves 19 ft deep, not 20 ft 10; which is right isn't settled. **Not found:** Japan's heavy cruisers, battleships but
Kongo, and Akagi, Kaga, Shokaku and Taiho (only to the flight deck); Lexington, Independence, and America's older battleships but Tennessee. Two figures need care: the New Orleans class (33 ft 6 in) and other cruisers
have a deck more forward of amidships, and Akatsuki's page gives none, though she was a Fubuki.

Most of these battleships and carriers, and the heights of the weather deck at three points, were found or measured the day after: `doc/data/sources.md`, "Weather decks", and `doc/torpedo-damage-design.md`, section 11.

**Draught.** Several files give a cruiser's normal draught beside her full-load displacement. A block of 0.55 of length by beam by draught gives the full-load draughts sources
have: Kitakami, Omaha, Oyodo and Yubari, each within about 0.15 m. Seven Japanese destroyer classes average 0.53 (0.51 to 0.55); Hambleton is 0.50.

**What was tried**, both navies alike:

- Freeboard is depth less full-load draught; where depth is unknown, the mean share of draught of the classes of her type (destroyers 0.61, light cruisers 0.67, heavy 0.7, battleships 0.43, fleet carriers 1).
- The reserve is all of the hull between waterline and deck, not 0.48 of it. That leaves Houston her three feet at 6,400 tons. It gives a Gleaves 0.82 of her displacement, where Aaron Ward's was 0.74.
- The girder breaks by load on what is left, not by a chance at the hit. Hambleton (0.85 gone, 606 tons aboard amidships, at her steel's yield by W50) is a strain of 1; a hull holds
  below it, works above it with a chance by the hour, and parts at 1.6, the steel's strength over its yield. The hole's constant follows from her too: 1.37.
- A ship plunges when her stern's deck is under, with the freeboard the water has left her; the bow stands 0.02 of her length higher.

**Why they lived.** Hambleton and La Vallette had two machinery spaces full and a third part full, and lay in quiet water under tow; Bristol and Beatty, the same class and hit as Hambleton, had three full and
broke. So the load decides, and the old rule's chance at the hit was wrong. With this rule Akizuki and La Vallette live in
every seed (main loses them 30% and 12%) and so does Kearny; Hambleton is lost in 33% (main 40%), when a torn shaft gland fills her third space, as it did Beatty's. How
much water Akizuki had in her no source opened says; the rule saves her because few of her spaces fill. It is the right shape of rule and should be kept in any
further try.

**What it gave**, against main. The score is the mean square of the share lost less the record; less is better.

| | Main | Tried |
| --- | --- | --- |
| Ledger, 115 events (30 seeds) | 0.184 | 0.190 |
| Cases to fit (60 seeds; 30) | 0.151 | 0.164 |
| Cases held out (60; 30) | 0.167 | 0.186 |
| Japan's small cruisers (recorded 7 of 12) | 23% | 43% |
| Tatsuta; Oi (lost) | 57%, at once; 23% | 73%, by the stern in 4 hours; 80% |
| Kitakami, 1944 (saved) | 0% | 100% |
| Yubari (ledger); Agano (lost) | 60%, at once; 27% | 7%; 0% |
| Japanese cruisers, all (25 of 38); American (7 of 23) | 47%; 23% | 49%; 20% |
| American cruisers, three hits or more (2 of 2) | 92% | 62% |
| Japanese carriers lost to one or two, by petrol or explosives | 82% | 43% |
| Destroyers, torpex: Fubuki, Kagero, Benson, Fletcher | 58, 55, 40, 26% | 50, 30, 57, 22% |

So it is not better, and it is out. The two navies' destroyers do come level (40% and 40% with torpex, 57% and 33% on main).

**What is missing before it can go in.**

1. *Bulkheads that give way hours later.* Agano, Chicago, Natori, Noshiro and Yubari went that way, and with a true reserve they float for ever. Tatsuta and Oi don't need it: hit aft, they go by
   the stern from freeboard alone. A rate would have to come from ships that lived as well as ships that sank, and no source opened gives one. Taking it from the losses would be tuning.
2. *Capsizing after many hits on one side.* With its true reserve a heavy cruiser stays up with four torpedoes in her in one seed in five (Atago, Maya, Kako), one Maya with 12,600 tons aboard. The metacentric heights are
   judgements by type and were settled with the old freeboard. They need sourcing too, from inclining tables.
3. *Freeboard along her length.* One figure amidships is too little for a stern hit (Blue, Takao and Kitakami lived; the trial loses them 40%, 43% and 100%) and too much for a raised forecastle. The profiles would give it at three points.
4. *Escort carriers and merchant hulls*, whose reserve is a guess by type and whose freeboard has no figure here.

**Taken further, 24 December 2026.** `doc/torpedo-damage-design.md` tries the same question on battleships and fleet carriers, with Prince of Wales and Repulse: what freeboard
explains there, what it does not, and the data a second try needs (its sections 5 and 7).

## 15. Sinking, leaving and finding a hulk, as built (23 December 2026)

Built from 4.14 on the user's approval (section 1, call 3). `doc/simulation/damage.md`, "Ships disabled", says how it works now and
`doc/verification.md`, "Hulks sunk, left and towed", what it does.

**What the record says**, in pages opened on 23 December 2026:

- *Hornet.* Mustin and Anderson came back about 19:05 and ceased fire at 21:40: "Nine torpedo hits were reported to have been made on the
  port side. Apparently not all of the torpedoes detonated", and 369 rounds of 5-inch [W30]. Makigumo and Akigumo were sent "to evaluate for possible capture,
  and otherwise, to dispose of it"; each fired two torpedoes, "three hits are claimed", and she sank (combinedfleet.com, both ships' records).
- *Hiryu.* Makigumo's first torpedo "ran too deep"; the second hit. She left without waiting, and Hiryu sank about four hours after (combinedfleet.com).
- *Chevalier.* One torpedo from La Vallette (Wikipedia). *Princeton.* Irwin gave up after torpedo malfunctions; Reno's torpedoes blew her up (Wikipedia).
- *Northampton* was not scuttled.
- *An enemy's hulk taken in tow or boarded at sea:* none in any page opened. Japan meant to look at Hornet for capture; no page opened says a
  tow was tried, which Claude had taken as known. **So no side can take the other's hulk.** She is sunk.

**Where it departs from 4.14.** All are Claude's calls.

- *The staff tries again.* 4.14 struck sinking out once tried. Mustin and Anderson went on for two and a half hours, first with torpedoes and then with
  guns; so the staff goes on while a torpedo is left, then fires its guns once, then leaves her. The enemy's coming ends it sooner.
- *Sea valves also serve a ship with nothing by her but unarmed ships*, or nothing by her at all, while her own men are aboard.
- *Leaving her* is a choice of its own, half an hour's work where her men are aboard, and can break off a sinking.
- *The enemy's coming is reckoned in time.* His warships reported in the last three hours are taken to come at 25 knots, or at their reported speed if
  more, from where they were last seen, to within 10 miles.
- *Tubes with reloads* are loaded again after twenty minutes while the ship lies by the hulk.
- *A hulk drifts* down the wind at 3% of its speed, and stops at the shore.
- *Those who find her*, the enemy or her own side's warships after an hour, within 10 miles, fire four torpedoes and then their guns, and go on their
  way. Forces under the player's own battle orders do not: they fire on her as the player tells them.
- *No action is opened with a hulk nobody is aboard*, or every passing force would be held in battle by her.
