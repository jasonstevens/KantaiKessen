# Japan's damage control: the record tested, and how to model it

Research and design, 22 December 2026; approved by the user on 23 December 2026 and built (section 11): weaknesses that are
named, dated and improve over time, and no general penalty for being Japanese. It answers one question left open by
`doc/damage-design.md` (its call 4 and section 4.12): how well Japanese crews saved their ships, how that can be
established from more than one American report of 1946, and what the game should do about it.

The user's view, as it was put to this job: Japanese damage control was terrible, to judge by the sheer number of
ships lost, and there must be a better way to establish and model it than that one report. The job was to test
that view and not to assume it, and to leave no penalty for being Japanese that no cause explains.

Markers are those of the damage design: **S** sourced (the page was opened and the figure seen), **F** fitted,
**J** judgement. "Second hand" means a source quoted by a page I opened, not opened itself. Everything proposed
here is Claude's call unless it says otherwise; section 2 lists what needs the user's answer.

## 1. The answer

**The count of ships lost does not show what the crews did. Taken like for like, most of the gap is not there.**

- The Bureau of Ships wrote that 20 of 24 Japanese cruisers hit by torpedoes were sunk against 7 of 31
  American [W54]. It had most of the losses and few of the survivors. The Japanese ships' own movement records
  give 38 torpedo attacks that hit a cruiser, and she came through 13 of them [T]. The Bureau's own yearly
  summaries give 23 American ones to December 1944 with 7 lost [B42, B43, B44]. That is 66% against 30%, before
  allowing for hits.
- Allowing for hits and size, on ships of 6,500 tons and more struck by one or two torpedoes and nothing else,
  Japan lost 2 of 10 and the United States 2 of 18. No Japanese heavy cruiser was lost to one torpedo (four
  attacks) or to two (Takao, Kumano). The rest of the gap is weight of attack and small old ships: 16 of the 25
  Japanese losses took three or more torpedoes, or torpedoes with heavy gunfire or bombs; 7 more were cruisers of
  2,900 to 5,200 tons commissioned between 1919 and 1925, a kind of ship the United States never had torpedoed
  at sea.
- Destroyers: 71% of Japanese destroyers hit by a torpedo were lost (47 of 66 recorded events), and 69 to 77% of
  American (20 of 29 in the Bureau's tables, 24 of 31 in its destroyer report [W50]). To the end of 1943, before
  torpex, Japanese destroyers survived half the submarine torpedoes that hit them (8 of 16). Where she was hit
  decided it, in both navies.
- Under air attack the share of destroyers lost follows who held the air. Japanese: 9% of recorded events in
  1942, 26% in 1943, 32% in 1944, 39% in 1945. American, by bombs: 50% in the first year of the war, 25% in the
  second, 9% in the third.
- Carriers struck by one or two torpedoes and nothing else: Japan saved 7 of 12, the United States 5 of 7. Every
  one of those losses but one, in both navies, came through petrol or stowed bombs and not through flooding. The
  American ones were in 1942 and 1943 (Wasp, Liscome Bay), the Japanese all in 1944 (Taiho, Hiyo, Taiyo, Unryu).

**But Japanese damage control was worse in particular ways, and Japanese officers said so.** The Naval Technical
Mission's reports are mostly what Japanese constructors and officers told it, among them the last executive
officer of Yamato [N84]. The particulars: hand pumps, and small electric ones that needed the ship's power, until
late 1943, then a petrol pump "inferior in output and pressure" that crews could not start [N18]; no portable
submersible pumps [J2]; plain nozzles and no fog [N13]; fire mains with too few valves to cut a broken length out
[N13]; fire-fighting taught by demonstration to those sent on courses, with no school for whole ships' companies
[N84]; wooden furniture in every ship to the end [N61]; petrol tanks unprotected until after Taiho. Their mark in
the record is the ship that floats for hours and then goes: Tatsuta after 7 hours, Yubari after 24, Oi after 5,
Agano after 9, Unyo after 7, Kongo after two and a half. And the Japanese committee that investigated Taiho's
loss, as the mission reports it, "found the TAIHO's crew guilty of poor damage control practice on three
counts": no foam laid over the petrol, the ship opened up, and every fan turned on [J2].

So the premise is half right. "Terrible, as the number lost shows" does not hold: the number lost shows the
weight of American attack in 1944 and 1945, when 30 of the 38 cruiser attacks came. "Worse equipped and slower
to stop slow flooding and petrol vapour, in ways that can be named and dated" does hold. The same mission that
called the damage control "poor by U.S. and British standards" also wrote that Japanese warships "resisted the
effects of damage in a manner generally comparable to that of vessels of corresponding age belonging to other
major naval powers" [N61].

**The better way to establish it** is the one used here: a ledger of every recorded attack on each navy's ships
that hit, survivors as well as losses, by weapon and number of hits, set side by side (sections 4 and 9). **The
way to model it** is the damage design's own: each difference is a named piece of equipment or practice with a
date and a source, and the ledger is the test that the model gives the gap for the right reason (section 7).

**What this changes in the game** is small, because the provisional values were close: a few figures move, one
entry is added for the changes made after Midway, and nothing is added that penalises a Japanese ship for being
Japanese (sections 6 and 10).

## 2. Calls that need your answer

The user approved the design on 23 December 2026, so each stands as recommended.

1. **No general handicap on Japanese damage control.** The record supports the particular shortfalls of section
   5 and no more. A Japanese heavy cruiser hit by one torpedo in the game should come home about as often as an
   American one. *Recommended: yes. It is rule 1 of the damage design's section 10 already.*
2. **New ships with green crews.** Taiho, Shinano and Unryu were lost ten days to four months after
   commissioning (the game's ship data). The mission called Shinano's company "undertrained and over-confident"
   and Taiho's training "quite thorough, although brief" [J2]; damage control courses were cut by a third to a
   half in wartime [N84]. This could be a rule for every navy (a ship in her first months fights damage less
   well), never a Japanese number. *Recommended: not in the present build; decide when crews' training is
   designed as a whole.*
3. **The ships at Kure in July 1945**, without fuel, part manned, morale "extremely low", one "prematurely
   abandoned" [N61]. That is the state of those ships in that month and belongs to a scenario, not to how well a
   navy fought damage. *Recommended: leave it out of `crews/`.*
4. **Two small rules beyond the values** (section 6.4): counter-flooding by sea valve, and a lost repair party
   made good from a schooled ship's company. Both are sourced in kind and judged in size. *Recommended: the
   values now, the two rules after the damage build has its scores, so that their effect can be seen apart.*

## 3. Sources opened

All opened and read on 22 December 2026. United States government reports are public domain as that
government's works. The movement records and the Japanese pages are in copyright or under a free licence; facts
are taken from them and only short phrases quoted.

| Key | Source | What it gave |
| --- | --- | --- |
| N84 | U.S. Naval Technical Mission to Japan, report S-84(N), "Japanese Damage Control" (February 1946), all of it. `https://www.fischer-tropsch.org/primary_documents/gvt_reports/USNAVY/USNTMJ%20Reports/USNTMJ-200I-0718-0742%20Report%20S-84%20N.pdf` | The organisation ashore and afloat, the schools and course lengths, the equipment list. Informants named: Constructor Admiral Katayama, Constructor Captain Yada, Commanders Muto and Baba, Captain Mayuzumi, Captain Nomura (last executive officer of Yamato) |
| N18 | The same mission, S-01-8, "Portable Gasoline-Driven Pump Unit", all of it. `…/USNTMJ-200H-0023-0033%20Report%20S-01-8.pdf` | The petrol pump: output, numbers made, issue to ships, its faults |
| N13 | The same mission, S-01-3, "Surface Warship Hull Design", pages 17 to 19 and 36 to 38. `…/USNTMJ-200G-0085-0145%20Report%20S-01-3.pdf` | Stability figures and criteria, centreline bulkheads, fire mains, nozzles, foam in hangars |
| N61 | The same mission, S-06-1, "Reports of Damage to Japanese Warships, Article 1" (the ships sunk at Kure, July 1945): summary and conclusions. `…/USNTMJ-200H-0660-0744%20Report%20S-06-1.pdf` | The general verdicts, wood, empty side voids, Oyodo and Amagi, premature abandonment |
| J2, J3 | S-06-2 and S-06-3, as in the damage design's section 3.1 | Musashi, Yamato, Taiho, Shinano; the Japanese loss records |
| W50, W51, W54 | Bureau of Ships War Damage Reports 50, 51 and 54, as in the damage design. Naval History and Heritage Command | American destroyers' counts; the cruiser comparison (paragraph 103 of No. 54) |
| B42, B43, B44 | Bureau of Ships, "Summary of War Damage" for the years to 7 December 1942, 1943 and 1944 (the first is the damage design's S41). HyperWar, `https://www.ibiblio.org/hyperwar/USN/rep/WDR/`. Summary tables I to IV of the third, and the cruiser and carrier entries of all three | Every American battleship, carrier, cruiser and destroyer damaged or lost, by weapon and year |
| T | "Tabular Records of Movement" at `https://www.combinedfleet.com/` by B. Hackett, S. Kingsepp, A. Nevitt, A. Tully and others: 45 cruiser pages, 189 destroyer and torpedo boat pages, 30 carrier and seaplane carrier pages, 13 battleship pages. Every torpedo passage of the cruisers read; the carriers' and battleships' found by search and read; the destroyers' labelled damage entries extracted by script and the torpedo ones read | The Japanese ledger. A compilation from Japanese action reports and published histories, not a primary source |
| TS | A. Tully, J. Parshall and R. Wolff, "The Sinking of Shokaku: An Analysis", the same site | Shokaku's loss; the vapour of unrefined Tarakan oil |
| U | U.S. Strategic Bombing Survey, "Interrogations of Japanese Officials", all 118 searched by keyword; Nav. Nos. 1, 2, 4, 9, 10, 37 and 39 read in part. HyperWar | Little on damage control: armed and fuelled aircraft in the hangars at Midway; Oi's loss |
| JW | Japanese Wikipedia: 翔鶴 (空母), 瑞鶴 (空母), 翔鶴型航空母艦, 雲龍型航空母艦, 雲龍 (空母), 海軍工作学校, ダメージコントロール. `https://ja.wikipedia.org/` | Second hand, with the sources those pages cite: the memoir of Shokaku's damage control officer Fukuchi (福地周夫), Senshi Sosho volume 49, the Sasebo Naval District war diary, Unryu's action report, Maru Special |

Not opened, and so not used: Senshi Sosho itself, the action reports at the Japan Center for Asian Historical
Records, Parshall and Tully's "Shattered Sword", Lacroix and Wells, the mission's S-01-9 on underwater protection,
and anything British. No figure below rests on memory of them.

## 4. The record, like for like

### 4.1 Cruisers hit by torpedoes

An "event" is one attack, or one day's attacks, in which at least one torpedo exploded against the ship. Duds
are left out (Kuma in April 1942, Nagara in February 1942, Nachi in September 1943, Oi's second). Every event is
listed in section 9 with its source. Japan: 38 events [T]. United States, to 7 December 1944: 23 [B42, B43, B44],
which is the count in the Bureau's own tables (11 heavy cruisers and 12 light).

| What hit her | Japan: events, lost | United States: events, lost |
| --- | --- | --- |
| One torpedo and nothing else, ship of 6,500 tons standard or more | 6, 0 | 14, 0 |
| Two torpedoes, together or hours apart, and nothing else; the same ships | 4, 2 | 4, 2 |
| One torpedo and nothing else, cruiser of 2,900 to 5,200 tons | 8, 4 | none |
| Two, the same ships | 4, 3 | none |
| Three torpedoes or more | 11, 11 | 2, 2 |
| Torpedoes with heavy gunfire or bombs | 5, 5 | 3, 3 |
| All | 38, 25 (66%) | 23, 7 (30%) |

Read down the Japanese column: 16 of the 25 losses are in the two bottom rows, where American ships were lost
every time as well. Seven are in the small cruisers. Two are left (Agano in February 1944 and Noshiro), against
two American (Northampton and Juneau) on nearly twice the events. On samples of 10 and 18 a difference of 20%
against 11% cannot be told from none.

Things the table does not show:

- **The small cruisers.** Tatsuta, Yubari, Oi and Nagara were lost to one torpedo each; Naka, Natori, Isuzu and
  Abukuma each came through one. They were ships of 2,890 to 5,195 tons standard, commissioned 1919 to 1925, with
  no side protection (the game's class data). The smallest American cruisers torpedoed were of 6,718 and 7,050
  tons: Raleigh in harbour, Juneau and Reno, all three afloat after one torpedo, Reno only just ("stability
  seriously reduced… all power lost" [B44]). Three of the four Japanese losses were slow: 7, 24 and 5 hours.
- **Repeated attack.** Kumano took one torpedo on 25 October 1944, two on 6 November and five on 25 November;
  Agano one, one and two; Myoko one and one; Isuzu one and four; Chikuma one, two and three in a day. Chicago is
  the one American case (two, then four the next day under tow).
- **The year.** Of the 38 Japanese events 4 were in 1942, 4 in 1943, 25 in 1944 and 5 in 1945. American torpedoes
  changed by December 1943 to torpex, worth 1.4 to 1.9 times its weight of TNT (damage design 3.2). In 1942 and
  1943 Japanese cruisers hit by one or two torpedoes and nothing else were saved four times in five (Naka, Natori,
  Agano twice; Tenryu lost).
- **Help at hand.** Aoba, Kumano, Agano, Naka, Kitakami and Myoko were towed to a base, as Canberra, Houston and
  Reno were. Where the enemy's aircraft or submarines could come again the cripple was finished, in
  both navies: Chikuma, Kumano, Tama, Noshiro, Isuzu; Chicago.

The Bureau's "20 of 24" is therefore not usable. It said itself that these were the "best presently available
records".

### 4.2 Destroyers

Japan's figures are from A. Nevitt's records [T], which label each damage "Sunk", "Heavy damage", "Medium damage"
or "Minor damage": 357 labelled entries in 189 ships' pages, 135 of them "Sunk". A script sorted them by the
cause named in the entry; 24 sinkings and 9 others named none and are left out, so each share below is a little
low. An entry is an attack, not a hit: the number of hits is not known. The Bureau says the same of its own count:
"In many cases a single instance represents multiple hits or near misses" [W51].

| Cause | Japan: entries, sunk | United States: events, lost |
| --- | --- | --- |
| Submarine torpedo | 51, 36 (71%). Nevitt's own total of destroyers lost to American submarines is 39 | 13, 10 (77%) [B44] |
| Any torpedo | 66, 47 (71%) | 29, 20 (69%) [B44]; "31 of our destroyers have been torpedoed and seven of them were saved" (77%) [W50] |
| Submarine torpedo, 1941 to 1943 | 16, 8 (50%) | 12, 9 (75%), the first two years [B44] |
| Submarine torpedo, 1944 and 1945 | 35, 28 (80%) | 1, 1 |
| Air attack without torpedoes: bombs, near misses, strafing | 175, 44 (25%); of the 84 worse than "minor", 52% | Bombs: 33, 9 (27%) to December 1944 [B44]. The Bureau's entries include trifling near misses, as Nevitt's do, and leave out most strafing |
| Gunfire, bombs and suicide aircraft together | 203, 56 (28%) | 192, 30 (16%) to August 1945 [W51] |

Air attack by year, the share of entries that are sinkings: Japan 1942, 4 of 45 (9%); 1943, 12 of 46 (26%); 1944,
17 of 53 (32%); 1945, 9 of 23 (39%). United States, bombs only, by the Bureau's war years [B44]: first, 5 of 10
(50%); second, 3 of 12 (25%); third, 1 of 11 (9%), and 2 of 10 to suicide aircraft.

The Japanese destroyers that came home after a submarine's torpedo were nearly all hit at an end: Kasumi and
Shiranuhi (July 1942, both towed home), Amatsukaze (bow off, January 1944), Suzutsuki (bow and stern, January
1944), Namikaze (stern off), Harusame, Yugiri, Hokaze, Fuyuzuki, Maki, Akizuki. Those hit amidships broke or
went in minutes (Nenohi in two, Sazanami in three, Usugumo in six). That is the Bureau's rule for its own
destroyers [W50] and the damage design's section 4.6.

For torpedoes there is no gap to explain. For bombs and gunfire the record read cannot settle it: section 6.6.

### 4.3 Carriers

| What hit her | Japan: events, lost [T] | United States: events, lost [B42, B43, B44] |
| --- | --- | --- |
| One or two torpedoes and nothing else | 12, 5 | 7, 2 |
| Of those lost, through petrol or stowed explosives | 4: Taiho (vapour, 1 torpedo), Hiyo (petrol fire after 1), Taiyo (after tank, 2), Unryu (second torpedo set off what she carried forward) | 2: Wasp ("Gas system in use"), Liscome Bay (bomb magazine) |
| Of those lost, by flooding | 1: Unyo, 7 hours, shored bulkheads gave way in a rising sea | 0 |
| More torpedoes, or torpedoes with bombs | 8, 8 | 4, 4 (one, Block Island, by a count of torpedoes not read) |

Saved after one or two torpedoes: Taiyo (1942, 1943), Ryuho, Hiyo (1943, two hits), Junyo (1943; and December
1944, two hits, 5,000 tons of water, 18 degrees, "the avgas tanks were empty"), Unyo (January 1944, two hits in
empty petrol tanks). Saratoga twice, Independence, Lexington (CV-16) and one more fleet carrier.

By bombs, the Japanese record has the same shape as the American. Where armed and fuelled aircraft filled the
hangar the ship was lost (Akagi, Kaga, Soryu; Lexington's and Wasp's petrol; Princeton). Where the hangar
was empty or the aircraft drained she was saved: Shokaku at Coral Sea (her damage control officer told Yamamoto
on 26 May 1942 that having no aircraft in the hangar was the main reason the fire was put out, and the lesson
was not applied at Midway [JW, from his memoir]), Shokaku at Santa Cruz (four bombs with her aircraft away; in
the night, on a warning, those in the hangars had been "degassed and disarmed" [T]), Zuiho at Santa Cruz,
Zuikaku on 20 June 1944 (a bomb in the upper hangar among aircraft that "had been de-gassed"; the foam system
used; an order to abandon ship given by someone and "almost immediately rescinded by the bridge" [T]).

The difference between the navies is one of date. The United States lost Lexington and Wasp to petrol in 1942
and no fleet carrier to it afterwards. Japan was still losing carriers to it in 1944, four in two months (Taiho,
Shokaku, Hiyo, Taiyo), and protected the tanks only after that. Taiho is the one loss found here that the
Japanese Navy itself put down to the crew: her damage "was considered minor", and the committee's three counts
against them are in section 1 [J2].

### 4.4 Battleships

One submarine torpedo: Yamato in December 1943 (a magazine flooded through a failed joint) and Musashi in March
1944 (2,630 tons of water, 24 knots afterwards), both saved [T]; North Carolina the same (damage design, W61).
Kongo is the Japanese loss that damage control might have prevented: two or three torpedoes on 21 November 1944,
two boiler rooms flooded, kept at 16 knots for nearly two hours in a rising sea with a list that grew to 15
degrees, then slowed, stopped and blew up two hours and twenty minutes after the hits [T]. She was commissioned
in 1913 (the game's ship data). Musashi (ten torpedoes and more) and Yamato (nine and more) prove nothing either
way.

### 4.5 What the count of losses measures

Losses divided by attacks is the product of four things: how many weapons hit in each attack, how big they were,
what kind of ship was hit and where, and what the crew then did. In 1944 and 1945 the first two were against
Japan by a wide margin, and the ledger shows it: 11 of 38 cruiser events with three torpedoes or more, against 2
of 23. Only when the first three are held equal does the fourth show, and then it shows in three places: slow
flooding in small or old ships, petrol and explosives in carriers until late 1944, and nowhere else that the
numbers can find.

## 5. The causes, taken apart

| Kind | What the record says | Source | Where it lives in the game |
| --- | --- | --- | --- |
| Hull: centreline bulkheads | In the machinery spaces "of all vessels of CL types and larger"; the criterion for a cruiser was that two machinery spaces on one side could flood "without capsizing"; none in destroyers. "Centerline bulkheads undoubtedly were the cause of the capsizing of both OYODO (CL) and AMAGI (CV)… The Japanese designers admittedly placed their faith in skillful damage control efforts to overcome the adverse effects of off-center flooding." They also saved ships: Junyo's "holds", December 1944 | N13, N61, T | Class data, `layout.centrelineBulkhead`, rule M3. Already there |
| Hull: stability | Metacentric height on trials, wanted and actual, in metres: fleet carrier 2 and 2.06; light carrier 1.7 and 1.78; heavy cruiser 1.4 and 1.6; light cruiser 1.2 and 1.37; destroyer 1.0 and 1.07; battleship 2.7 wanted | N13 | Class data. The model's figures by type (2, 1.5, 1.4, 1.1, 0.75, 2.5) are already about these |
| Hull: side protection kept empty | "The Japanese normally did not carry fuel oil in outboard wing tanks in battleships, carriers, and large cruisers", for counter-flooding; flooded by sea valves worked by reach rods, hydraulic in the latest ships; at 16 degrees of list a void filled "only to about 55 per cent"; no pump could finish the job; "the only means of telling whether water was entering" a void was to listen at an air valve. "The faith which the Japanese had in counterflooding of outboard voids to control list was proven to have been misplaced" | N61, N84, J2 | The model's wing spaces are empty in every navy. Counter-flooding: rule W8 and section 6.4 |
| Hull: age | Haruna, Aoba, Ise and Hyuga "suffered from the usual defects in watertight integrity found in old ships of all navies" | N61 | Class data: size, reserve, no side protection. No navy's number |
| Hull: hangars and petrol | Hangars closed in, "a major obstacle to gas-freeing them"; Taiho's forward tanks lay under her lift well; tanks walled with concrete after her; escort carriers' tanks still went up (Taiyo, August 1944; Shinyo, November 1944, "poorly protected") | J2, T | Rules P1 to P6; `tanksProtected` |
| Fuel | Vapour of unrefined Tarakan oil is named in Shokaku's loss by one secondary analysis only | TS | Nothing. Not enough to model |
| Equipment: pumps | Hand pumps, four to six sets of 12 tons an hour in a battleship or large carrier. Electric portable pumps of 530 and 1,325 gallons an hour, numbers not given. A petrol pump of about 12 tons an hour made from the autumn of 1943, 729 in all; "eight units were supplied to each capital ship and one or two to smaller ships"; "exhaust gases in small compartments and lack of skill in starting the engine. Men could stay in the compartment only 20 – 30 minutes." In Shinano "no one knew how to operate them". No portable submersible pumps. S-84 also lists petrol pumps of 50, 150 and 250 tons an hour and does not say which ships had them. Drainage by the fire pumps and steam ejectors, to no stated capacity | N84, N18, J2, N13 | `crews.portablePumps` |
| Equipment: fire main | Single line in small ships, and fore and aft of the machinery in all; loops only in battleships and the last carriers; valves to cut a length out "by U.S. Navy standards… insufficient"; S-84 says the main could be split into three to five groups. Pumps outside the machinery spaces "either electric or diesel-driven", undated | N13, N84 | `crews.loopedFireMain`, `crews.dieselFirePumps` |
| Equipment: nozzles and foam | No "special types of nozzles such as the U.S. Navy all-purpose nozzle"; a plain jet. Carbon dioxide in hangars before 1941, then a foam system with two stations to each hangar bay; "portable foam equipment to be used from portable pumps or fire-main outlets" by 1945 | N13, N84 | `crews.fogAndFoam`, `crews.hangarSprinklers` |
| Equipment: what burns | In 1945 "all furniture, including office equipment, throughout all ships was constructed of wood" | N61 | `crews.stripped` |
| Organisation | A battleship or large carrier: twelve emergency groups of 16 to 24 men, a flooding and pumping section of about 20, electrical and machinery sections of about 15 each, under the executive officer. "The wreckage party was set up primarily to handle emergencies in compartments where no personnel had battle stations"; men at their stations dealt with what was near them. Lessons went through a Battle Report Investigating Committee at the Ministry | N84 | The model's parties, by size of crew. No ground for fewer in a Japanese ship |
| Training | Damage control in the Navigation School's course and at the Workshop and Repair School (opened at Kurihama on 1 April 1941, by an unsourced page [JW]); officers' courses a year, six months in wartime; ratings' nine and six months, five and four in wartime. Fire-fighting "taught at Yokosuka Naval Station on four old ships… a demonstration of extinguishing a gasoline fire by use of foam… Oral instruction was given on how to attack each particular kind of fire." The whole company drilled "once or twice a week". Against that, Killen in 1944: "99 per cent of the ship's company were graduates of Navy Firefighter Schools" | N84, W51 | `crews.fireSchooled`, and section 6.4 |
| Doctrine: petrol and aircraft | Armed and fuelled in the hangars in June 1942; drained and disarmed below on warning by October 1942; fuelled and armed on the flight deck in Zuikaku by 1944 | U, T, JW | `airPractice/`, another job's data: section 6.5 |
| Doctrine: abandoning | The "fundamental doctrine was to fight the ship". Shokaku's captain in 1942: no order to abandon would be given [JW]. Zuikaku 1944: given and withdrawn. Amagi 1945: "prematurely abandoned… extremely poor damage control performance, even by Japanese Standards" | N84, T, N61 | The officer's rules O1 and O2, the same for every navy |
| Help at hand | Tows and escorts saved cripples of both navies; enemy aircraft and submarines returning finished them | T, B44 | The war itself: `alongside`, towing, who holds the air. Never a `crews/` number |
| Date | See the list below | | Three entries of `crews/` |

The dated changes found:

- 26 May 1942: Yamamoto has Shokaku's damage control officer lecture on her fire at Coral Sea [JW].
- 25 July 1942: the Navy Minister's order to add fire-fighting gear to carriers. Shokaku that summer: funnel
  cooling pumps piped for fire-fighting, movable fire pumps built on motor-car parts, flammable fittings and
  paint dealt with [JW, from the Sasebo Naval District war diary and Senshi Sosho 49]. At Santa Cruz the funnel
  cooling pump "proved its worth" (my translation) and the fire had been drilled for [JW, from Fukuchi].
- After Midway: foam in place of carbon dioxide in hangars, as built into the Unryu class [JW]; N13 dates the
  foam system "about" 1941. By June 1944 "all Japanese carriers were provided with large capacity fog foam
  systems", which Taiho's crew were blamed for not using [J2].
- Autumn 1943: the petrol pump enters production [N18]; 729 by the end of the war is about 30 a month.
- 20 June 1944: Zuikaku's foam system used in action [T].
- After the Philippine Sea, "as the result of this catastrophe": petrol carried in the remaining carriers
  "drastically reduced"; "all gasoline tanks were to be surrounded by a three-foot layer of reinforced
  concrete"; big supply fans and canvas wind scoops to clear hangars of vapour; no water round the tanks,
  "because of the objections of aviators" [J2]. Wooden furniture out of Zuikaku [JW, from Maru Special]. Unryu
  commissioned 6 August 1944 [T] with non-flammable paint and no linoleum [JW].
- 19 December 1944: Unryu's "emergency diesel fire pump" started when her power failed, and passengers had left
  watertight doors open [JW, quoting her action report].

## 6. The model

### 6.1 Principles

1. A difference between navies is a field that names a thing or a practice, with a date and a source. This is the
   damage design's section 10 and nothing here departs from it.
2. What belongs to the hull goes in class data and is the same whoever mans her. What a navy issued and taught
   goes in `crews/` by date. How aircraft and petrol were handled goes in `airPractice/`. Who can come to help,
   and who can come back to finish her, is the state of the war.
3. Where the record gives a quantity it is used. Where it gives only a verdict ("inferior", "poor", "far below")
   the verdict goes into no number.
4. Where a field is one value a navy and the record differs by ship, the entry takes what was true of most of the
   fleet and says so.

### 6.2 What belongs to the ship

Nothing new is asked of class data.

- `layout.centrelineBulkhead` is already true for the Japanese battleships, carriers, heavy cruisers and the
  Agano, Oyodo and Katori classes, and false for the 5,500-ton cruisers, Tenryu class and Yubari. N13's "all
  vessels of CL types and larger" was said by designers of the 1930s and 1940s; no plan of the old cruisers was
  opened. Left as it is (J).
- `layout.gmM`: N13's figures by type are within 0.35 m of the model's and are not written into class files. A
  Japanese destroyer's 1.07 m against the model's 0.75 m would, if written in for Japan alone, favour her over an
  American destroyer for which no figure was read.
- The small cruisers are lost in the model as in the record only if size, reserve of buoyancy (M1) and the lack
  of side protection (T2) do it. That is tested in section 7, not given a number here.

### 6.3 The `crews/` entries for Japan

Three entries. The schema of the damage design's section 4.12 is kept as it is; one field is added by section
6.4 if call 4 is accepted. `portablePumps` and `dieselFirePumps` are given as destroyer, cruiser, capital ship.

| Field | `japan-1941`, from 7 December 1941 | `japan-1942`, from 1 September 1942 | `japan-1944`, from 1 August 1944 | Ground |
| --- | --- | --- | --- | --- |
| `dieselFirePumps` | 0, 0, 0 | 0, 0, 1 | 0, 0, 1 | S, second hand, for carriers: the order of 25 July 1942, Shokaku's added pumps, Unryu's diesel fire pump [JW]. S, undated: pumps outside the machinery spaces "either electric or diesel-driven" [N13]. J: that battleships had the same; the day in 1942; none in smaller ships |
| `fireSchooled` | 0 | 0 | 0 | S: fire-fighting was shown to those sent on courses and taught by word [N84]; no school for ships' companies is recorded. J: that this is 0, the American figure for 1941, and not a little more |
| `flightDeckHours` | null | null | null | As the damage design. Not looked into here |
| `fogAndFoam` | false | false | true | S: no fog nozzle at any date [N13]; portable foam gear in the outfit by 1945 [N84]. J: the date. The carriers' fixed foam is `hangarSprinklers`, not this. The flag is generous by the fog |
| `hangarSprinklers` | false | true | true | S: carbon dioxide before 1941, which needs a closed hangar and is not what rule B4 describes; then a foam system [N13]; in "all Japanese carriers" by June 1944, when Taiho's crew failed to use it [J2] and Zuikaku's did [T]. S, second hand: fitted as a lesson of Midway [JW]. J: that the fleet's carriers had it by September 1942; Shokaku and Zuikaku had foam from their building [JW] and are not given it earlier, the field being one value a navy |
| `loopedFireMain` | false | false | false | S: single line in small ships and at the ends of all; loops in battleships and the last carriers only; too few valves [N13]. The field promises that "a cut riser is shut off and the rest keeps its pressure", which that does not give |
| `portablePumps` | 0.45, 0.9, 1.0 | 0.45, 0.9, 1.0 | 0.55, 1.1, 1.8 | S: capital ship, four to six hand pumps of 12 tons an hour, 0.8 to 1.2 m³ a minute [N84]. From late 1943 eight petrol pumps of 12 tons an hour to a capital ship, one or two to a smaller [N18]. J: the destroyer's and cruiser's hand pumps (two and four, as the damage design had them); petrol pumps counted at half their output, for the men who could not start them and could not stay with them [N18, J2]; one to a destroyer and two to a cruiser; the date, by which about 300 had been made; that the electric pumps and S-84's larger petrol pumps, whose numbers aboard are not given, count for nothing |
| `stripped` | false | false | false | S: wooden furniture in every ship in 1945 [N61]; "wooden furniture, wood deck boards in crews spaces, wooden sheathing… and untreated beddings were common throughout the ship" [J2]. Carriers cleared some of it from 1942 [JW]; the fleet did not |
| `tanksProtected` | false | false | true | S: the concrete after Taiho [J2, JW]. J: the day. Taiyo (18 August 1944) and Shinyo (17 November 1944) were lost through their tanks after it; rule P1 halves the chance and does not remove it, so they stay likely |

Against the provisional values in the damage design, three things move: the capital ship's hand pumps from 1.4
to 1.0; hangar foam and independent fire pumps in big ships from September 1942, not from July 1944 or never; and
the petrol pumps of 1944. The rest is confirmed, now with a source where it was "UNSURE". One ground there was
a misreading: the "large capacity fog foam systems" of J2 were in the carriers before Taiho was lost, not fitted
because of her.

Beside the American entries, portable pumping is 0.45 to 1.8 m³ a minute against 2.2 to 12: a fifth of the
American figure for the same size of ship in 1941 and a seventh to a thirteenth in 1944. That is the largest
sourced difference between the two navies and it acts where the record shows the gap: on a ship that has lost
her power and is filling slowly. It never reaches the 3 m³ a minute at which rule F1 lets portable pumps fight
fire, so a Japanese ship without her fire main or a diesel pump is on buckets, as Shinano's "bucket brigades"
were [J2].

**Fitted, and held out.** No number above is fitted to any case. Three are judgement and may be moved by the
builder within a factor of two, under the damage design's rule: the half for petrol pumps, the small ships'
hand pumps, and the rate of section 6.4's second rule. They may be moved only against the Japanese cases marked
"Fit" in the damage design's section 3.3 (Abukuma, Nagara, Naka, Noshiro, Tama, Takao, Yubari and the rest),
never against its held-out cases (Agano, Furutaka, Hiryu, Kaga, Kirishima, Musashi, Natori, Oshio, Shokaku at
Coral Sea, Taiho, Tenryu), and never against the ledger of section 9, all of which is held out.

### 6.4 Two rules, if call 4 is accepted

**Counter-flooding by sea valve.** A new field, `seaValveCounterFlooding: boolean`, "wing spaces are flooded
from the sea by valves worked from a distance, and need no pump": true in all three Japanese entries, false
elsewhere. Rule W8 then reads: wing spaces are counter-flooded without power where the navy's entry has it (S:
N61, N84, J2); and in any ship, a wing space let in from the sea takes no more than 0.55 of its room while her
list is 16 degrees or more (S: J2, "only to about 55 per cent"). The effect is the recorded one in both
directions: a Japanese ship rights herself quickly after the first hit, with or without power (Noshiro brought
from 26 degrees to 8 [T]), and cannot right herself once the list is large ("an important factor in the
capsizing of both YAMATO and SHINANO" [J2]). It applies to the model's wing spaces as rule W8 does now.

**A lost party made good.** A repair party below full strength regains `0.5 × crews.fireSchooled` of a party an
hour while she has men to send (J for the 0.5). This is where "a few specialists or the whole crew" enters the
model: the United States Navy of 1944, 0.9 schooled, replaces a party killed by the first bomb in about two
hours; the navies of 1941, the American included, and Japan throughout do not. S for the kind: "many vessels
survived unprecedented damage largely due to the high degree of training… of the ship's damage control
organization" [W51]; Kaga "left with only surviving damage control officers, inexperienced personnel, and
aviators to fight the fires" and Taiyo, "the damage control parties were dead, and no hope of correcting the
list" [T]. It uses the field as it stands and makes no difference between Japan and the United States of 1941.

### 6.5 For `airPractice/`, which is another job's

The entries `japan-1941` and `japan-1943` have aircraft armed in the hangar and `fuelPurged` false throughout.
The record read here supports an entry from October 1942 in which aircraft struck below are drained and disarmed
when a raid is expected (Shokaku, 26 October 1942; Zuikaku, 20 June 1944 [T]), and arming and fuelling on the
flight deck by 1944 (Zuikaku [JW]). Nothing read says Japanese fuel lines were purged with gas at any date, so
`fuelPurged` stays false. This is passed to the carrier battles job and not changed here.

### 6.6 What is not modelled, and the gap that is left

- **Bombs and gunfire on destroyers.** By all recorded entries Japan lost 25% to bombs and the United States 27%;
  with gunfire and suicide aircraft, 28% against 16%. The entries are not hits, and American attacks of 1944 and
  1945 were heavier than Japanese ones of the same years by more than these sources measure. The gap that cannot
  be explained from what was opened is therefore between nothing and about 12 points of loss share on some 200
  events a side. No number is added for it.
- **The larger cruisers** with one or two torpedoes: 20% lost against 11%, on 10 and 18 events. If it is real it
  is one ship. No number is added.
- **The small cruisers:** 7 lost of 12, with no American ship to set beside them. The model has to produce that
  from their size and their pumps. If it gives fewer, the shortfall is unexplained, and it can be at most those
  seven ships in the whole war.
- **Fixed drainage.** The mission gives no capacity for a Japanese ship's fire or drainage pumps, says no rule
  fixed it [N13], and says the Yamato class had no "damage control pumping system of adequate capacity" to fill
  their voids [J2]. With no figure, rule M5 stays the same for every navy.
- **Time to cut out a broken main, to set a flooding boundary, to shore a bulkhead.** No figure for either navy
  beyond those in the damage design. The same for both.
- **Liquid in the side protection.** The mission's own advice was that outer layers "filled with liquid… would
  have been far preferable" [J2]. What American ships carried there was not read. The model's wing spaces are
  empty in every navy, so neither is favoured.
- **Green crews and Kure in 1945:** calls 2 and 3.
- **The mission's general verdict** ("inferior… good results never were obtained" [N84]) goes into nothing.

## 7. The test

The 98 cases of the damage design test single ships. This adds a second test of the same kind, for the gap
between navies: `scripts/damageLedger.ts`, run with the cases' machinery, on the events of section 9 encoded in
the `DamageCase` shape, every one `heldOut`. For destroyers no events are encoded: the test puts one torpedo at a
place drawn evenly along a Fubuki, a Kagero, a Benson and a Fletcher. It is a job for after the damage build
has landed, since it runs on that build's script, and it does not wait on any call of section 2.

| Bucket | Recorded | The model must give |
| --- | --- | --- |
| A1. Japanese cruisers of 6,500 tons and more, one or two torpedoes | 2 lost of 10 | 5% to 35% lost |
| A2. American cruisers, one or two torpedoes | 2 of 18 | 3% to 25% |
| A3. Japanese cruisers under 5,500 tons, one or two torpedoes | 7 of 12 | 35% to 80% |
| B. Cruisers, three torpedoes or more | 13 of 13, both navies | 85% or more, each navy |
| C. Destroyers, one torpedo | Japan 71%; United States 69% to 77% | 55% to 85% each, and with the same warhead the two navies within 10 points |
| D. Carriers, one or two torpedoes | Japan 5 of 12; United States 2 of 7 | Japan 25% to 60%, United States 10% to 50%; in each navy two losses in three or more end by rules P2 to P8 or T7 (petrol, ordnance, a magazine) and not by flooding |
| E. All cruiser events, with the hits as recorded | Japan 66%; United States 30% | 55% to 75%; 20% to 40% |

**For the right reason.** Three runs more, with nothing changed but the `crews/` entry:

1. Buckets A1, A2 and C with the two navies' entries of the same date exchanged. The share lost must move by no
   more than 10 points. The record shows no gap there, so a model in which Japanese ships of that kind are lost
   because their crews are Japanese has a penalty the record does not support, and the test finds it.
2. Bucket E exchanged the same way. The Japanese 66% and the American 30% must each move by no more than 10
   points. That shows the gap is carried by the hits and the ships.
3. Bucket A3 with `unitedStates-1944`. The share lost may fall, and by how much is the size of what the game
   attributes to pumps. It is printed and not bounded: there is no record to bound it with.

If a bound is missed, the damage design's rule applies: it is written down as it stands and the user is told,
and nothing is tuned to the ledger.

## 8. What is uncertain

- The Japanese ledger is from a compilation [T], not from action reports. Hit counts differ between it and the
  Japanese record the mission printed (Tenryu one or two; Nagara one or two). Where they differ the movement
  record is used, being the later work.
- The destroyer figures are sorted by script from labelled entries, with 33 of 357 unplaced and no hit counts.
- The American ledger stops at 7 December 1944. The Bureau's "31" cruisers runs later and was not found listed.
- Everything about Japanese equipment before 1945 is from interrogations made after the war, or second hand from
  Japanese pages. Dates of fitting are judgement throughout.
- The pumps. S-84 lists petrol pumps of 50, 150 and 250 tons an hour with no word of where they were. If a
  capital ship carried one of 250 tons an hour her figure would be 6 m³ a minute and not 1.8. Shinano's account
  [J2] speaks only of petrol "handy billies" and hand pumps, and S-01-8 describes only the small one as issued
  to ships.
- That the 5,500-ton cruisers had no centreline bulkhead is the class data's word, unchecked here.
- The test's bands are wide because the samples are small. They can catch a blanket penalty; they cannot confirm
  a number to better than a factor of two.

## 9. The ledger

Hits are torpedoes that exploded. "s" is a submarine's, "a" an aircraft's, "d" a destroyer's or torpedo boat's.

### 9.1 Japanese cruisers [T]

| Ship | Date | Hits and place | Outcome |
| --- | --- | --- | --- |
| Naka | 1 Apr 1942 | 1 s, by No. 1 boiler room | Saved; towed by Natori |
| Kako | 10 Aug 1942 | 3 s | Sunk in 5 minutes |
| Furutaka | 11 Oct 1942 | Gunfire and 1 torpedo, forward engine room | Sunk |
| Tenryu | 18 Dec 1942 | 2 s, stern (1 in J3) | Sunk |
| Natori | 9 Jan 1943 | 1 s; stern broke off | Saved; reached Ambon |
| Jintsu | 13 Jul 1943 | Gunfire and torpedoes | Sunk |
| Agano | 11 Nov 1943 | 1 a, stern | Saved |
| Agano | 12 Nov 1943 | 1 s | Saved; towed |
| Kuma | 11 Jan 1944 | 2 s, aft | Sunk |
| Kitakami | 27 Jan 1944 | 2 s, aft | Saved; towed by Kinu |
| Agano | 16 Feb 1944 | 2 s, amidships | Sunk after about 9 hours |
| Katori | 17 Feb 1944 | 1 a, then gunfire hours later | Sunk by the gunfire |
| Naka | 17-18 Feb 1944 | 1 a and a bomb | Broke in two |
| Tatsuta | 13 Mar 1944 | 1 s, aft engine room | Sunk after 7 hours of fighting the flooding |
| Yubari | 27 Apr 1944 | 1 s, No. 1 boiler room | Sunk after about 24 hours |
| Oi | 19 Jul 1944 | 1 s, after engine room | Sunk after about 5 hours, breaking in a high sea |
| Nagara | 7 Aug 1944 | 1 s, aft (2 in J3) | Sunk in 18 minutes |
| Natori | 18 Aug 1944 | 1 s, boiler room; then 1 more | Sunk |
| Aoba | 23 Oct 1944 | 1 s, No. 2 engine room; list 13 degrees | Saved; towed by Kitakami |
| Atago | 23 Oct 1944 | 4 s | Sunk in 18 minutes |
| Maya | 23 Oct 1944 | 4 s | Sunk |
| Takao | 23 Oct 1944 | 2 s, aft | Saved; 6 knots to Brunei |
| Myoko | 24 Oct 1944 | 1 a, aft | Saved; 15 knots |
| Chikuma | 25 Oct 1944 | 1 a; then 2 a amidships; then 3 a | Afloat after the first three; sunk by the last |
| Kumano | 25 Oct 1944 | 1 d; bow off | Saved; 15 knots |
| Abukuma | 25 Oct 1944 | 1 d | Under way again; sunk by bombs and her own torpedoes next day |
| Tama | 25 Oct 1944 | 1 a, No. 2 boiler room; then 2 s | Afloat at 14 knots after the first; broke in two |
| Noshiro | 26 Oct 1944 | 1 a, No. 3 boiler room, list righted from 26 degrees to 8; then 1 a | Sunk on the second |
| Nachi | 5 Nov 1944 | Many a, and bombs | Sunk |
| Kumano | 6 Nov 1944 | 2 s, bow and engine room; all four engine rooms flooded; 11 degrees | Saved; towed by Doryo Maru |
| Isuzu | 19 Nov 1944 | 1 s, stern | Saved |
| Kumano | 25 Nov 1944 | 5 a, and 4 bombs | Sunk |
| Myoko | 13 Dec 1944 | 1 s | Saved; towed to Singapore |
| Kashii | 12 Jan 1945 | 1 a, and bombs | Sunk |
| Isuzu | 7 Apr 1945 | 1 s; then 3 s | Afloat after the first; sunk |
| Yahagi | 7 Apr 1945 | 7 a, and 12 bombs | Sunk |
| Haguro | 16 May 1945 | 3 or 4 d | Sunk |
| Ashigara | 8 Jun 1945 | 5 s | Sunk |

### 9.2 American cruisers, to 7 December 1944 [B42, B43, B44]

| Ship | Date | Hits and place | Outcome |
| --- | --- | --- | --- |
| Helena | 7 Dec 1941 | 1 a; forward engine room and fireroom flooded | Saved, in harbour |
| Raleigh | 7 Dec 1941 | 1 a, and a bomb | Saved, in harbour |
| Chicago | 9 Aug 1942 | 1 d, bow | Saved |
| Quincy | 9 Aug 1942 | Gunfire and 2 | Sunk |
| Vincennes | 9 Aug 1942 | Gunfire and 1 or 2 | Sunk |
| Chester | 20 Oct 1942 | 1 s, frame 73; machinery damaged; "flooding controlled with difficulty" | Saved |
| Portland | 13 Nov 1942 | 1 d, stern | Saved |
| Atlanta | 13 Nov 1942 | 49 shells and 1 d, forward engine room | Scuttled |
| Juneau | 13 Nov 1942 | 1 d, forward fireroom; next forenoon 1 s | Afloat after the first; blew up on the second |
| New Orleans | 30 Nov 1942 | 1; bow off with a magazine | Saved |
| Minneapolis | 30 Nov 1942 | 2; bow off, three of four firerooms flooded | Saved |
| Pensacola | 30 Nov 1942 | 1, frame 102; oil fire | Saved |
| Northampton | 30 Nov 1942 | 2, frames 98 and 108; five main compartments flooded | Sunk |
| Chicago | 29-30 Jan 1943 | 2 a; next day, under tow, 4 a | Afloat after the first two; sunk |
| Helena | 6 Jul 1943 | 3 d | Sunk |
| Honolulu | 13 Jul 1943 | 1 d, bow | Saved |
| St. Louis | 13 Jul 1943 | 1 d, bow | Saved |
| Birmingham | 8 Nov 1943 | 1 a, forward, and 2 bombs | Saved |
| Denver | 13 Nov 1943 | 1 a, after engine room | Saved |
| Canberra | 13 Oct 1944 | 1 a; both engine rooms flooded, all power lost | Saved; towed |
| Houston | 14-16 Oct 1944 | 1 a, all machinery spaces flooded, 16 degrees; two days on, under tow, 1 a | Saved; towed |
| Honolulu | 20 Oct 1944 | 1 a, forward; 13 degrees | Saved |
| Reno | 3 Nov 1944 | 1 s, after engine room; all power lost | Saved; towed |

### 9.3 Carriers

Japanese [T]: Shoho, 7 May 1942, 7 a and bombs, sunk. Ryujo, 24 Aug 1942, bombs and 1 a, sunk. Taiyo, 28 Sep
1942, 1 s, saved. Ryuho, 12 Dec 1942, 1 s amidships, saved. Hiyo, 10 Jun 1943, 2 s (bow, boiler rooms), saved.
Taiyo, 24 Sep 1943, 1 s, saved under tow. Junyo, 5 Nov 1943, 1 s at the stern, saved under tow. Chuyo, 4 Dec
1943, three attacks in ten hours in a typhoon, sunk. Unyo, 19 Jan 1944, 2 s forward, saved. Taiho, 19 Jun 1944,
1 s, sunk. Shokaku, 19 Jun 1944, 3 or 4 s, sunk. Hiyo, 20 Jun 1944, 1 a in the starboard engine room, sunk.
Taiyo, 18 Aug 1944, 2 s aft, sunk. Unyo, 17 Sep 1944, 2 s aft, sunk after 7 hours. Zuikaku, 25 Oct 1944, 7 a and
bombs, sunk. Zuiho, 25 Oct 1944, bombs, a torpedo and near misses, sunk [J3]. Shinyo, 17 Nov 1944, 3 or 4 s,
sunk. Shinano, 29 Nov 1944, 4 s, sunk. Junyo, 9 Dec 1944, 2 s, saved. Unryu, 19 Dec 1944, 2 s, sunk.

American [B42, B43, B44]: Saratoga, 11 Jan 1942, 1 s, saved. Lexington, 8 May 1942, 2 or 3 a and 2 bombs, sunk.
Yorktown, 4-7 Jun 1942, 3 bombs, 2 a, then 2 s, sunk. Saratoga, 31 Aug 1942, 1 s, saved. Wasp, 15 Sep 1942, 2 or 3
s, sunk. Hornet, 26 Oct 1942, 5 bombs and 3 a, sunk. Independence, 20 Nov 1943, 1 a, saved. Liscome Bay, 24 Nov
1943, 1 s, sunk. Lexington (CV-16), 4 Dec 1943, 1 a, saved. A fleet carrier in the third year, 1 a, saved (the
table; her page was not read). Block Island, 29 May 1944, submarine torpedoes, sunk.

## 10. What the builder changes

In `src/data/crews/`, and in the table of the damage design's section 4.12 when that document is next edited:

1. `japan-1941`: `portablePumps.capital` 1.4 becomes **1.0**. Nothing else moves.
2. A new entry `japan-1942`, from **1 September 1942**: `japan-1941` with `hangarSprinklers` **true** and
   `dieselFirePumps.capital` **1**.
3. `japan-1944`: `from` becomes **1 August 1944**; `portablePumps` **0.55, 1.1, 1.8**; `dieselFirePumps.capital`
   **1**; `hangarSprinklers`, `fogAndFoam` and `tanksProtected` true, as now.
4. Each entry's `sources` are the keys of section 3 here with their addresses, and its `notes` say which figures
   are sourced, second hand or judged, as the Ground column of section 6.3 does. "UNSURE" comes off the fields
   that column sources. The note that the carriers' foam dates from after Taiho goes: J2 says they had it
   before (section 6.3).
5. Unchanged, and now with grounds: `fireSchooled` 0, `stripped` false, `loopedFireMain` false,
   `flightDeckHours` null. No change to class data. No multiplier for a side.
6. After the build has landed, as a job of its own: `scripts/damageLedger.ts` with the events of section 9 and
   the bounds of section 7.
7. Only if call 4 is accepted, and after the build's scores are in: the field `seaValveCounterFlooding` with
   rule W8 as section 6.4 words it, and the party rule of section 6.4.
8. Passed to the carrier battles job, not built here: section 6.5.

## 11. As built (23 December 2026)

Items 1 to 5 of section 10 were already in `src/data/crews/`. They were checked against sections 6.3 and 10 and nothing differed.
The ledger is `src/sim/combat/damageLedger.ts`, run by `scripts/damageLedger.ts [seeds] [--events] [--jobs N]`. Its results are in
`doc/verification.md` ("The ledger of both navies"). What follows is Claude's calls.

**Counter-flooding by sea valve: in.** It does what its source says (tested in `damage/rules.test.ts`) and does no harm, but it
changes almost nothing: over 30 seeds no Japanese event of the ledger, none of the 98 cases and none of the five carrier
benches came out differently. Two reasons. A ship that has lost her steam keeps a third of her power on her emergency diesels, so she rarely
needs the valves; and the officer takes the largest spaces first, which are machinery rooms where the class has a centreline bulkhead.

**The lost party made good: out.** As worded it replaces a rule by which every navy's parties regain 0.6 of their strength an hour, and
since nine of the eleven entries have `fireSchooled` 0 (Japan's three, and the United States' of 1941) their parties would never regain any. The ledger moves
by a point at most, and the two carrier battles it touches come a little nearer (Midway 3.2 to 3.47 Japanese carriers lost). Hiei goes from 68% lost
to 92% (60 seeds) and Hiryu from 78% to 90%, both nearer the record. But San Francisco, whom her crew saved in November 1942, goes from 41% lost to 55% (200 seeds each),
which the record contradicts. "Never regains any" is more than the sources say of an unschooled crew. A rule with a slow rate for the unschooled
would need a figure nobody has given.

**Petrol in the Taiyo class: mended.** The model put a converted carrier's petrol forward only, so Taiyo and Unyo could not be lost as they were. Their movement
records place it at both ends: Unyo hit in January 1944 "in the forward gasoline tanks (under the bridge)", and Taiyo's "aft av-gas tank…
erupted violently" on 18 August 1944. `layout.aviationFuel` says so for that class alone.
What the ledger then gives is in `doc/verification.md`. It is not all gain: Taiyo's hit of September 1942, which she
survived, now loses her more often than not.

**What is still out, and why nothing was moved.**

- *Japan's small cruisers* (A3). In the model they are lost by breaking in two at once or not at all. In the record most went slowly, by the stern,
  after hits aft: Tatsuta in 12 hours, a bulkhead between engine rooms going; Oi in six; Yubari by the bow in 24. The link that is out is water spreading
  past the struck rooms. In the model it stops with 1,000 to 2,600 tons aboard, short of a reserve of 2,700 to 3,900, and is pumped out by morning.
  Three causes were tried and none is it. Taking away their emergency diesels, which no source gives or denies, moves only Natori much (75% to 100%, 20 seeds).
  Letting seepage go on for ever moves only Yubari and Natori. Their true freeboard, about 3 metres where the model has 4.9 (hull 8.84 m deep in the yard's own table,
  as quoted by the Japanese articles on the Kuma, Nagara and Sendai classes; 5.8 m of draught at full load), moves nothing once
  the rule for breaking in two is left as it was fitted. What is left is bulkheads that give way hours later as she settles and works. No source opened gives a rate.
- *The freeboard is wrong for both navies.* In the five Japanese classes whose tables, as the Japanese articles quote them, give hull depth and full-load draught (Asashio, Fubuki, Kagero, Oyodo, Yubari), freeboard is 0.58 to 0.79 of the
  draught; the model's is 1 to 2 metres more. Bureau of Ships figures agree: La Vallette had "about 6 feet" left with three spaces flooded.
  With 0.62 put in for every cruiser and destroyer (12 seeds), and the girder rule following, most of the bounds are met (A3 40%, E 57%, all destroyers 58%) and the held-out cases improve (0.167 to
  0.114), but Hambleton, La Vallette and Akizuki, who were saved, break in two (93%, 47% and 60%). That is tuning by another name, because the girder's one constant was fitted
  with the old freeboard. It was not kept. Setting both together, from hull depths for American classes too, is a job of its own.
- *American destroyers* (C). The 69 to 77% counts attacks by several weapons, scuttling, ramming and one ship that broke up weeks later. By one torpedo alone it is 9 of 23.
  The model gives 28%. The shortfall is amidships: Buck, Bristol, Beatty and Lansdale were lost and the model loses 20 to 33% of them. The Bureau lays Hambleton's survival and
  Bristol's loss, the same hit on the same class, to whether a third machinery space filled.
- *Hiyo* (20 June 1944) is still never lost to one aircraft torpedo in an engine room. Japanese Wikipedia, citing her action report, has a second torpedo, from a submarine, near the after
  petrol tank, which was the fatal one. Run with it, she is lost in 45% of 20 seeds. The ledger keeps the one hit until the action report itself is read.
- *The larger American cruisers* (A2): the model loses 2% where the record is 2 of 18. Northampton and Juneau, the two, are never lost.
