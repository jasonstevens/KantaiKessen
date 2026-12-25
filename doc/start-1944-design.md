# A start in 1944: design and research

A design, not yet approved for building but for section 4.9, ports by date, which the user approved on 23 December 2026 and is built. Written on 23 December 2026 for the work order's last item ("more start
dates", `doc/build-order.md`). It argues for one date in 1944, says what a scenario for it must hold, sets out what
was found of the forces on that day, and lists what is missing. It is written for a builder who knows only the
repository and this page.

Read against: main at `5df2087f`; `staff-build` at `dea11b77` (its scenario fields checked again at `efb73dec`);
`bases-build` at `ae3f6437`; `damage-build` at `dbc527b8`; `carrier-results` at `7a87f68a`. (`bases-build` and
`carrier-results` had moved on, to `e324cca6` and `fd720e50`, before this was finished; they were not read again.)
Nothing here was run:
no wars, benches or tests. Counts "from the data" were made by reading `src/data/` with throwaway scripts.

How figures are marked:

- **[key]** a page opened for this job, with the figure seen on it (section 15 has the keys).
- **data** read or counted from `src/data/` at `5df2087f`.
- **judgement** mine, to be overruled freely.
- **memory** remembered, not seen on a page opened for this job. Never to be entered as sourced.
- **not found** looked for and not seen.

Contents: 1 the user's calls; 2 what the code has and lacks; 3 the record; 4 mechanisms; 5 data to add; 6 score and
history's ledger; 7 interface; 8 seams; 9 build steps; 10 tests; 11 what to measure; 12 what play from 1944 needs
that isn't built; 13 what stays unbuilt; 14 Claude's calls; 15 sources.

## 1. Calls that need the user

1. **The date.** Recommended: **00:00 GMT on 6 June 1944**, named "Before the Marianas". It is 09:00 on 6 June in
   Tokyo and about noon at Majuro. The American fast carriers are leaving Majuro that day [WS]; the landing force
   for Saipan is at sea between Hawaii and Eniwetok [C3]; Japan's Mobile Fleet lies at Tawi-Tawi with nine
   carriers [PS][T]; its first attempt to reinforce Biak has just failed and the second sails in two days [T].
   Nothing is yet committed on either side that the player cannot undo. The other courses: 17 October 1944 (before
   Leyte), which is a fine battle and a poor war and cannot be played without kamikazes on its ninth day; or the
   end of January 1944 (before Kwajalein), where Japan's only choice is to withdraw. Section 3.1 has the argument.
2. **Is it worth having before kamikazes, the submarine war, the fleet train and overland fighting?** Recommended:
   **build it in the stages of section 9 and offer it to players at the last.** Step 0 (ships the data lacks, which
   the wars from 1941 and 1942 lack too) and step 2 (the fleets and their air groups, run headless only) are worth
   having at once: they make June 1944 the first day of a headless war instead of its 900th, which is what the
   kamikaze, submarine and damage work need to be measured against. It should not be on the setup screen until the
   theatre staff and the bases work are merged and one thing is settled for the American anchorages (call 5).
   Kamikazes are not needed to offer it: by the kamikaze design's own rule they come when the war brings them, about
   140 days in if it goes as it did. Section 12 has the reasons.
3. **Score.** (No longer open: the user took the score out of the game on 23 December 2026 (`doc/simulation/war.md`),
   so no war reads as a victory. History's ledger is now in `war/comparison.ts`.) Recommended: **no change yet, and one war measured before the start is offered.** The ledger already
   counts from the war's opening (`historyAt` in `war/score.ts`). From 6 June 1944 history costs Japan 276 points of
   ships and 116 points of bases, and the Allies 51 points of ships (data, section 6). So history sets Japan a low
   mark, which is what makes Japan worth playing from this date. The risk is that a Japan which keeps its fleet in
   port and does nothing is 189 points ahead of history by the end of 1944, a decisive victory at the present
   threshold of 150, unless the Allies sink it in harbour or take bases far ahead of time. That war must be run
   (section 11). If it reads as a victory the remedy is a call for you then; none is designed here.
4. **Bases landed on but not yet taken.** Biak on the day is Allied in the data (from 27 May, the landing) while
   its airfields were Japanese until 7 to 22 June [WB]. Recommended: an owner entry may carry **the day of the
   landing beside the day the base was won** (`landed`), and a war that opens between the two opens the base
   contested: the old owner holds it and the lander's men are ashore. It puts right a present muddle (Saipan, Guam
   and Tinian are dated by the day they were secured, Biak, Hollandia and Leyte by the day of landing), and gives
   the staff the right day to want a base from. Section 4.4.
5. **The American forward anchorages.** In the data Majuro, Eniwetok, Kwajalein, Manus and Ulithi are anchorages for
   the whole war. An anchorage opens with 2,000 tons of oil and 1,500 tons of stores (`logistics/supply.ts`);
   Task Force 58 needs about 9,000 tons of stores to fill its magazines once (my arithmetic, section 12.3). In June
   1944 those lagoons held a service squadron that made them fleet bases. Recommended for the first offering: **a
   base's port may change by date in the data**, set from the record for those lagoons, and nothing more. The fleet
   train as ships (tenders, floating docks and ammunition ships whose presence makes the port) is its own design
   and is not written.
6. **Islands passed by.** Rabaul, Truk, Wewak, Kavieng and the eastern Marshalls were cut off by June 1944. The
   opening rule gives every base two thirds of what its port can hold. Recommended: **a scenario may give a base's
   opening oil and stores**, and the 1944 one does for the bases passed by and for the oil ports. Section 4.5.
7. **A second 1944 date.** Recommended: **not now.** A start before Leyte reuses nine tenths of this one's ship list
   (193 ships more, 73 fewer; data) and is cheap once this is built, but it is a start in the kamikaze war and
   should wait for it.

## 2. What the code has and lacks

### 2.1 What a scenario is today

- A folder `src/data/scenarios/<start date>/` (`doc/data/README.md`). `assemble.ts` picks up any folder; the
  folder's name must be its start date.
- `scenario.json`: `name`, and `start` with `date` and `hourGmt`. Both existing scenarios open at hour 0.
- One file a navy (`australia`, `britain`, `germany`, `japan`, `netherlands`, `newZealand`, `unitedStates`), each
  with `forces` (task forces at sea: ships, position, speed, where bound, `fix`, notes), `ports` (ships lying at a
  base), `laidUp` (in commission and unable to sail, with `until`, `why` and `rebuilding` where a rebuild is in
  hand), `elsewhere` (off the chart, with `arrives` where she comes later), `sources`, `notes`.
- `air.json`: `groups`, each a ship or a base with its squadrons (name, aircraft, count, experience of `green`,
  `trained` or `veteran`).
- Sizes: the 1942 folder is 165 KB. Its Japanese file has 51 forces, 36 ports, 21 laid up; its air file has 50
  groups and 2,323 aircraft. 662 ships are placed.
- `createWar` (`war/scenario.ts`) then: gives each base to `ownerAt(base, start)`; applies every rebuild and refit
  finished before the start (`openRebuilds`, `openRefits`); loads merchant ships and flotillas whose `scenario`
  names the folder, and garrisons from each ground unit's last station on or before the start (`openStocks`); turns
  boats at sea into staff patrols; adds floatplanes by class; opens each admiral in the command the admiral held
  on the day.

### 2.2 What already works for any date

| Thing | Where it comes from | State for 6 June 1944 |
| --- | --- | --- |
| Who holds each base | `bases/*.owners` | Japan 132 bases (518 points), Allies 104 (438). Dates are a mix of landing days and days secured (call 4). |
| Airfields and shore guns | `airfield.landFrom`, `fields[].from`, `guns[].from` | Dated already; `hasStrip` reads the start time. |
| Which ships exist, and their class | `commissioned`, `fate`, `rebuilds`, `refits` | About 1,400 in commission (United States 958, Japan 247, Britain 115, Australia 49, Germany 20, Netherlands 10, New Zealand 3). Chitose, Chiyoda, Ise, Hyuga, Mogami, Maya, Tennessee, California, Nevada and the rest open in their rebuilt classes with no work. |
| Ships still to come | `joins` | 821 named ships after the date. |
| Ships that have left | `leaves` | 17. |
| Rebuilds in hand on the day | `rebuilds[].from` and `days` | West Virginia (to 12 July 1944) and Isuzu (to 14 September): each must be `laidUp` with `rebuilding`. |
| Admirals and flagships | `admirals/*.commands` | Spruance in Indianapolis, Mitscher in Lexington, Clark, Montgomery, Lee, Oldendorf, Ainsworth, Ozawa in Taiho, Kurita in Atago, Ugaki in Yamato, Joshima, Hashimoto, Kimura, Shima, Toyoda ashore. Gaps in 5.4. |
| Crews by date | `crews/` on `damage-build` | Has `japan-1944` and `unitedStates-1944`. |
| History's ledger | `historyAt(data, startTime, time)` | Works for any start (section 6). |
| What each staff wants | `doc/ai.md`: a base from 12 days before it fell in `owners` | Works for any start; see call 4 for the day it counts from. |
| Troops and shipping in a force at sea, and its purpose | `scenarioForce` on `staff-build`: `merchants`, `troops`, `suppliesTons`, `mission`, `ashore` | Enough to say "Task Force 52, 2nd and 4th Marine Divisions aboard, bound to invade Saipan". |
| The setup screen | `ui/setup/WarChoice.tsx` | Lists scenarios from the data in date order; a third appears of itself. |

### 2.3 What is lacking

| Lack | Why it matters | Where |
| --- | --- | --- |
| Every ship's place on the day | The data check wants each ship in commission placed exactly once. About 1,400 ships, against 662. | 3, 4.2 |
| `air.json` for the day | Nothing of it can be derived. `airUnits/` say where a unit first arrived, not where it was in June 1944, and 107 of them are dated before the start, so none would arrive (`air/arrivals.ts`). | 3.6, 4.3 |
| The check on air units' names | `check.ts` forbids an air unit sharing a name with a squadron in any scenario. A 1944 `air.json` must name units that are arrivals in the earlier wars (the 261st Air Group, Marine Aircraft Group 22). | 4.3 |
| Ground units' stations after 1942 | Most units have only their first station: the 1st Marine Division is at Wellington, the 2nd at San Diego with 7,540 men. | 3.5, 5.3 |
| Merchant shipping and small craft for the day | `merchants/` and `flotillas/` name a scenario or a day of arrival. None names this one. | 4.6 |
| Ships the data has not got | The warships are in since 23 December 2026. Oilers, stores ships and converted old destroyers are still to do. | 5.1 |
| Aircraft the data has not got | FM-2, the night fighters, the patrol bombers, and Japan's 1944 types beyond those entered. | 5.2 |
| Bases the data has not got | Lingga, Guimaras, Batjan, Rota, Pagan. | 5.5 |
| Opening stocks by base | Every base opens two thirds full. | 4.5 |
| A port that grows | `port` is one value for the war. | call 5, 12.3 |
| A base landed on and not yet won | `ownerAt` has one holder. | 4.4 |
| A ship at sea with damage | `laidUp` is the only way to open a ship hurt. Yukikaze lay at Tawi-Tawi good for 25 knots [T]. | 13 |
| What the look-back rules look back on | The kamikaze design's test counts the last half year's strikes; a war that opens in 1944 has none. | 8 |

## 3. The record

Dates in the sources are local: east-longitude dates in the western Pacific, and Tokyo time in every Japanese
record of movement. 00:00 GMT on 6 June is 09:00 on 6 June by those records.

### 3.1 Why 6 June 1944

What each date offers:

| | End of January 1944 | 6 June 1944 | 17 October 1944 |
| --- | --- | --- | --- |
| Days to 15 August 1945 | 563 | 435 | 302 |
| Japan's carriers | Afloat, their air groups spent at Rabaul and not rebuilt (memory) | Nine, with about 430 to 450 aircraft [PS] | Afloat, almost without aircraft (memory) |
| American fast carriers | 12 (memory) | 15, with about 900 aircraft [PS] | 17 (memory) |
| Japan decides | When to leave Truk | Whether to split the fleet for Biak; where the blow will fall; when to sail; how to use 250 to 540 shore aircraft [WP] | How to spend the surface fleet |
| The Allies decide | Little: the Marshalls fall as planned | Marianas, Palau or the Philippines; whether to cover the beach or go after the fleet; what to give MacArthur at Biak | Little: the landing is under way |
| Needs unbuilt work on day one | No | No | Kamikazes (25 October) |
| Ships in commission (data) | about 1,210 | about 1,400 | about 1,520 |

The case for 6 June:

- **It is the last day the game's name means anything.** Both carrier fleets are whole and neither is committed.
  Japan's plan (A-Go) was adopted in early June [WP]; the Mobile Fleet did not sail until 13 June [T].
- **Japan has real choices.** On the morning of 6 June the fleet is in three places (3.3): the main body at
  Tawi-Tawi, a battleship and two heavy cruisers at Davao back from the first Biak run, a cruiser force off Waigeo.
  In history it then sent Yamato and Musashi south for Biak on 10 June and recalled them on the 12th [T]. Its
  carrier air groups could not train at Tawi-Tawi for want of an airfield and for submarines [T]. Its shore-based
  air fleet was meant to make up the difference in carriers [WP]. A player may hold the fleet back, strike from the
  Philippines' cover, or fight for Biak instead.
- **The Allies have real choices too.** The landing force is two days short of Eniwetok and can be sent anywhere.
  Guam was to follow Saipan by three days and was put off a month [GO]. Spruance's choice on 18 June is the
  best-known "what would you have done" of the Pacific War, and the game puts it to the player without a script.
- **It needs nothing unbuilt on its first day**, and 140 days pass before the first thing that does (12.1).
- **It is the cheapest useful test bed.** A headless war of 600 days takes 5 to 12 minutes (`doc/verification.md`).
  From 8 December 1941 June 1944 is 911 days away, from June 1942 it is 729.

Against it:

- It is a war Japan loses. That is true of every start, and the score is against history, not against the enemy.
- The Allied side is 958 American ships, most of them escorts. The player meets a fleet already formed; the staff
  must run nearly all of it (section 11 measures whether it can).
- Hour 0 GMT is mid-morning in the west. Both existing scenarios open at hour 0 as well.

Why not a few days either way: on 1 June the Kon force is at Davao and Task Force 58 idle, with a week of nothing
for the Allied player; by 11 June the carriers are striking the Marianas and Yamato is at sea for Biak, so both
sides are committed. 6 June has the forces of both sides at sea or about to sail, as the 1941 scenario has.

### 3.2 Other start dates this makes cheap

| Date | Ships in commission (data) | Against the June 1942 list | What it needs beyond a new placing of the main fleets |
| --- | --- | --- | --- |
| 1 May 1942, before the Coral Sea | 665 | 17 ships more (those lost in May and at Midway), 20 fewer | Port Moresby and Tulagi convoys with troops (the staff branch's `troops` and `mission`); the carrier groups of April 1942. |
| 7 August 1942, the Guadalcanal landings | 700 | 38 more, 6 fewer | The landing force at sea with the 1st Marine Division; Japan's unfinished field at Lunga (the bases work opens a field part built). |
| 17 October 1944, before Leyte | about 1,520 | Against this design's list: 193 more, 73 fewer | Kamikazes; Peleliu contested (call 4); the air groups after the Formosa air battle. |

They are cheap for three reasons. The two 1942 dates are within 40 ships of a list already placed, and most ships
in port lie where the June file has them. What this design adds for 1944 is general: the list of ships to place
from careers (4.2), the check on air units by scenario (4.3), troops at sea and bases contested (4.4), stocks by
base (4.5). And both need only data: no aircraft, class or rule is missing for 1942. Judgement: each is about a
fifth of the work of the 1944 scenario.

### 3.3 Japan's fleet on the morning of 6 June 1944

Every line is from the ship's own tabular record of movement at combinedfleet.com [T], fetched for this job: all
nine battleships, the thirteen carriers, the fourteen heavy cruisers, fourteen light cruisers and training
cruisers, and about 60 destroyers. Where a record gives no entry for the day, the place is the last one before it and
the next after, which agree unless said. "At" is in port.

**The Mobile Fleet (Vice Admiral Ozawa, in Taiho), at Tawi-Tawi** (5.1 N 119.9 E; in the data as an anchorage):

| Unit | Ships | Notes |
| --- | --- | --- |
| Carrier Division 1 (Ozawa) | Taiho, Shokaku, Zuikaku | At Tawi-Tawi from 15 May. Shokaku back from exercises on 2 June. Sailed 13 June 09:30. |
| Carrier Division 2 (Rear Admiral Joshima, in Junyo) | Junyo, **Hiyo**, Ryuho | From 16 May. Hiyo is in the data since 23 December 2026. |
| Carrier Division 3 (Rear Admiral Obayashi) | Chitose, Chiyoda, Zuiho | Chitose attacked by Puffer on 22 May while flying off outside. |
| Battleship Division 1 (Vice Admiral Ugaki, in Yamato) | Yamato, Musashi | Musashi held damage control drills on the afternoon of 6 June. Both sailed for Batjan and Biak on 10 June at 16:00. |
| Battleship Division 3 (Vice Admiral Suzuki) | Kongo, Haruna | 14 May to 13 June. |
| With Carrier Division 2 | Nagato | 14 May to 11 June. |
| Cruiser Division 4 (Vice Admiral Kurita, Second Fleet, in Atago) | Atago, Takao, Maya, Chokai | Chokai's captain was relieved, ill, on 6 June at Tawi-Tawi. |
| Cruiser Division 7 (Rear Admiral Shiraishi) | Kumano, Suzuya, Tone, Chikuma | Tone and Chikuma fuelled from the battleships on 8 June. |
| With Carrier Division 2 | Mogami | From 17 May. |
| Destroyer Squadron 10 (Rear Admiral Kimura, in Yahagi) | Yahagi; Akizuki, Hatsuzuki, Isokaze, Urakaze, Tanikaze, Yukikaze | Yukikaze good for 25 knots after grounding on 22 May. Tanikaze sunk by Harder on 9 June. |
| Destroyer Squadron 2 (Rear Admiral Hayakawa, in Noshiro) | Noshiro; Shimakaze, Okinami, Kishinami, Asashimo, Tamanami, Fujinami, Hamanami, Hayanami | Hayanami sunk by Harder on 7 June off Tawi-Tawi. Kishinami's, Asashimo's and Tamanami's records have no entry for the week: placed here by their squadron [PS]. |
| Destroyer Division 4 and others | Michishio, Yamagumo, Nowaki, Hamakaze, Hayashimo | Hayashimo on anti-submarine sweeps from the anchorage on 9 June. Hamakaze's record has no entry: by [PS]. |

**Away from the anchorage that morning:**

| Force | Ships | Where | Then |
| --- | --- | --- | --- |
| Kon, distant cover | Fuso; Myoko, Haguro (Rear Admiral Hashimoto); Asagumo, Kazagumo | At Davao: left Tawi-Tawi 30 May, sailed for Biak on 2 June, turned back on the 3rd, reached Davao 5 June | Myoko, Haguro, Asagumo and Kazagumo sailed for Batjan on 7 June; Kazagumo was sunk by Hake at the mouth of Davao Gulf on 8 June. Fuso was at Davao on 13 June. Her record also has her taking stores at Tawi-Tawi on 7 June, which does not fit; take Davao. |
| Kon, transport and screen (Rear Admiral Sakonju, flag in Shikinami) | Aoba, Kinu | Anchored in Kabui Bay, Waigeo (about 0.4 S 130.6 E, judgement from the name): bombed there by B-24s at 17:05 on 6 June | To Ambon on 8 June, Batjan on the 11th. |
| Kon, destroyers | Shikinami, Uranami, Shigure, Harusame, Shiratsuyu, Samidare | At or near Sorong (in the data), where the force put its troops ashore on 4 June; Shigure was north of Misool on the morning of the 7th | The second run sailed from Sorong at 03:00 on 8 June: Harusame sunk by B-25s, the rest driven off by cruisers that night. |
| Davao patrol | Akishimo | Davao, 25 May to 14 June | |
| Tanker escort | Wakatsuki | At sea between Tawi-Tawi and Balikpapan | Picked up Minazuki's survivors on 6 June. |
| Tanker escort | Minazuki | Sunk by Harder off Tawi-Tawi on 6 June, escorting Okikawa Maru from Davao to Balikpapan | By the check's rule a ship lost on the opening day is not placed (4.2). |
| 1st Supply Force | Hayasui, Nichiei Maru, Kokuyo Maru, Seiyo Maru; Hibiki, Hatsushimo, Yunagi, Tsuga [PS] | Davao on 13 June [T, Fuso]; on 6 June not found | Nichiei Maru fuelled Myoko on 8 June. Only Hayasui and Kokuyo Maru are in the data. |
| 2nd Supply Force | Genyo Maru, Azusa Maru; Yukikaze, Uzuki [PS] | Not found for 6 June; at Guimaras 14 June | Neither tanker is in the data. |

**Home waters and the north:**

| Ships | Where on 6 June | Notes |
| --- | --- | --- |
| Yamashiro | Yokosuka | Training and target ship. |
| Ise, Hyuga | Kure, in dock: Ise until 7 June, Hyuga docked that day | Carrier Division 4; no aircraft yet. Place both in port. |
| Hosho | Western Inland Sea (Kure) | Training. At Beppu Bay on 9 June. |
| Shinyo | Kure | Training in home waters from February. |
| Unyo | In dock under repair until 28 June | Yard not given in the lines read; her earlier entries will say. `laidUp`. |
| Taiyo | At sea with convoy HI-62: Manila 1 June, Moji 8 June | Estimated: East China Sea, two days short of Moji. |
| Kaiyo, Kashii | At sea with convoy HI-65: left Takao after 4 June, Singapore 12 June | A fix is recorded for 8 June 09:06: 11-59 N 112-29 E, course 205, 11.5 knots. Work back two days along the track. |
| Oyodo (Combined Fleet flagship) | Hashirajima (Kure), 25 May to 25 June | Toyoda's flag is ashore in the data. |
| Nagara | Western Inland Sea (Kure), Destroyer Squadron 11 | With Matsu and Kiyoshimo working up. Fuyutsuki went to Moji on 1 June. |
| Natori | At sea, one day out of Kure for Davao (sailed 5 June, arrived 11 June) | Estimated. |
| Kashima | Shimonoseki to Okinawa transport runs, 26 May to 11 July | Place at Sasebo or Moji; the day is not given. |
| Isuzu | Yokohama, rebuilding to 14 September | `laidUp`, `rebuilding: isuzu-anti-aircraft`. |
| Kitakami | Under repair after her torpedoing of 27 January | Place not seen in the lines read; her record will say. `laidUp`. |
| Oi | Surabaya, guard ship from 1 June | |
| Naganami | Kure: repairs and refit, then working up, 25 January to 20 June | In port. |
| Shimotsuki | Kure to Sasebo on 6 June | She joined the fleet at Guimaras; [PS] lists her with Force A. Not in the data. |
| Nachi, Ashigara (Vice Admiral Shima, Fifth Fleet) | Ominato and Kawauchi Bay (near it, by memory), to 19 June | They sailed on 19 June with Akebono, Kasumi, Ushio and Shiranui. |
| Tama, Kiso | Ominato | Kiso fuelled at Kawauchi Bay on 28 May. Tama's record has nothing between March and 22 June: by Kiso's. |
| Abukuma | Sailed from Ominato for Otaru on 6 June | Either port. |
| Akebono, Kamikaze | Otaru | Akebono in maintenance to 7 June. |
| Hatsuharu, Wakaba, Hatsushimo, Kasumi, Shiranui, Ushio, Usugumo, Nokaze, Namikaze | Northern force: Ominato, Otaru, Paramushiro | Their records have no entry for the week: by formation. Hatsushimo is also in [PS]'s list for the 1st Supply Force, which is of mid-June. |
| Hatakaze | At sea with convoy 4530, Saipan (31 May) to Yokosuka (8 June) | Estimated: two thirds of the way. |
| Matsukaze | Leaving Tateyama (Tokyo Bay) with convoy 3606 for Saipan | Sunk by Swordfish on 9 June south-east of Chichi Jima. |
| Asakaze, Harukaze, Shiokaze, Yunagi, Akikaze, Uzuki, Yuzuki, Satsuki | Convoy escorts between Japan, Formosa and the Philippines | No entry for the day in the lines read: last port by each record. |

Not done: the 62 submarines, the 49 escorts, minelayers, seaplane carriers and tenders. The Sixth Fleet (Vice
Admiral Takagi) had its headquarters on Saipan [PS]; the boats [PS] names for the battle are I-5, I-10, I-38,
I-41, I-53, I-184, I-185 and Ro-36, 41, 42, 43, 44, 47 and 68, with five of the Ro-100 class already sunk by
22 to 31 May (data: Ro-104, 105, 106, 108, 116). Each boat's record is at combinedfleet.com in the form the data
already cites (`I-41.htm`, `RO-44.htm`).

Totals to test a scenario against: [PS] gives the Mobile Fleet in the battle as 5 fleet and 4 light carriers, 5
battleships, 11 heavy and 2 light cruisers, and about 30 destroyers.

### 3.4 The Allied fleets on 6 June 1944

**Fifth Fleet (Admiral Spruance, in Indianapolis). Task Force 58 (Vice Admiral Mitscher, in Lexington), at Majuro**
(in the data as an anchorage), leaving that day for the Marianas [WS]. The hour was not found: open it lying at
Majuro as formed task groups. The make-up below is of the battle of 19 to 20 June [PS, from Morison volume VIII];
the battle line (58.7) was formed out of the carrier groups on 18 June, so on 6 June its ships sail with the
groups, and which with which was not found.

| Group | Carriers | Other ships | Destroyers |
| --- | --- | --- | --- |
| 58.1 (Rear Admiral Clark, in Hornet) | Hornet, Yorktown; Belleau Wood, Bataan | Baltimore, Boston, Canberra (Rear Admiral Thebaud); San Juan, Oakland | Bell, Boyd, Bradford, Brown, Burns, Charrette, Conner, Cowell, Izard, Craven, Gridley, Maury, McCall, Helm |
| 58.2 (Rear Admiral Montgomery, in Bunker Hill) | Bunker Hill, **Wasp**; Cabot, Monterey | Minneapolis; Santa Fe, Mobile, Biloxi (Rear Admiral DuBose) | Hickox, Hunt, Lewis Hancock, Marshall, Miller, Owen, Stephen Potter, The Sullivans, Tingey, Dewey, Hull, MacDonough |
| 58.3 (Rear Admiral Reeves) | Enterprise, Lexington; San Jacinto, Princeton | Indianapolis; Montpelier, Cleveland, Birmingham (Rear Admiral Hayler); Reno | Anthony, Braine, Caperton, Clarence K. Bronson, Cogswell, Cotten, Dortch, Gatling, Healy, Ingersoll, Knapp, Terry, Wadsworth |
| 58.4 (Rear Admiral Harrill) | Essex; **Langley**, **Cowpens** | Vincennes, Houston, Miami (Rear Admiral Baker); San Diego | Charles Ausburne, Stanly, Dyson, Converse, Spence, Thatcher, Case, Lansdowne, Lardner, McCalla, Lang, Sterett, Wilson, Ellet |
| 58.7 (Vice Admiral Lee, in Washington) | | Washington, North Carolina; Iowa, **New Jersey**; Indiana; South Dakota, Alabama; **Wichita**, New Orleans, San Francisco | Selfridge, Halford, **Guest**, Bennett, Fullam, Hudson, Yarnall, Twining, Stockham, Monssen, Bagley, Mugford, Patterson, Conyngham |

Bold ships are not in the data (5.1). Montpelier, Cleveland, Birmingham, Indianapolis, Minneapolis, New Orleans
and San Francisco are also in the bombardment groups' lists in [CM]: they moved between the two, and the scenario
must put each in one.

**Task Force 51 (Vice Admiral Turner, in Rocky Mount): the Northern Attack Force for Saipan (Task Force 52)**:

| Part | What | Where on 6 June | Source |
| --- | --- | --- | --- |
| Tractor groups (Task Group 52.5) | 47 LSTs [C3] with the assault battalions of the 2nd and 4th Marine Divisions | Left Pearl Harbor 25 May; reaching Eniwetok (they met the transports there on 7 to 8 June). Estimated: within a day of Eniwetok. | [C3][WS] |
| Transport Groups Able and Baker | 37 troop transports, 11 cargo ships, 5 dock landing ships, 10 fast transports for the whole northern force; the 2nd Marine Division (21,746 men) and 4th (21,618) | Left Pearl Harbor 29 and 30 May; at Eniwetok 7 to 8 June; left it by 11 June. Estimated for the instant: 500 to 650 nautical miles east of Eniwetok on the track from Hawaii, about 14.5 N 171.5 E, 13 knots. | [C3][WS][SO] |
| Floating reserve | 27th Infantry Division (16,404 men), partly in Liberty ships | Left Pearl Harbor 25 May to 1 June; Kwajalein 9 June. Estimated: about 15 N 177 W, 950 miles short of Kwajalein. | [C3][WS][SO] |
| Carrier support groups | Fanshaw Bay, Midway, White Plains, Kalinin Bay (Rear Admiral Bogan); Kitkun Bay, Gambier Bay, Nehenta Bay (Rear Admiral Sallada); destroyers | Not found. Judgement: with the transports. | [CM] |
| Fire support, 52.17 (Rear Admiral Oldendorf, in Louisville) | Tennessee, California, Maryland, Colorado; Indianapolis, Louisville; Birmingham, Montpelier, Cleveland; destroyers | Not found. A caption in [SO] has warships leaving Roi (Kwajalein) for Saipan. | [CM] |
| Fire support, 52.10 (Rear Admiral Ainsworth, in Honolulu) | Pennsylvania, Idaho, New Mexico; Minneapolis, San Francisco, New Orleans, Wichita; Honolulu, St. Louis; destroyers | Not found, as above. | [CM] |
| Cargo | 74,987 measurement tons loaded; 32 days of rations, 20 of other stores, 7 units of fire | Aboard | [C3] |

[CM] totals the northern and southern forces together as 7 escort carriers, 7 old battleships, 6 heavy and 5
light cruisers, 69 destroyers, 28 destroyer escorts, over 150 amphibious ships and over 85 auxiliaries. The whole
operation carried 127,571 troops in about 535 ships [WS].

**Southern Attack Force for Guam (Task Force 53, Rear Admiral Conolly, in Appalachian)**: 3rd Marine Division
(20,338 men), 1st Provisional Marine Brigade (9,886), and the 77th Infantry Division (17,958) [GO], which by memory
was the reserve and still in Hawaii. Guam was set for 18 June and put off to 21 July [GO]. Where the force was on 6
June was not found. Memory: it loaded in the Solomons and staged through Kwajalein, arriving about 8 June. Its ships
are in [GO] (61 of its names are in the data, 107 are not, nearly all of them amphibious ships and auxiliaries).

**Submarines** as [PS] has them for the battle, a week later: off Tawi-Tawi Harder, Haddo, Redfin; south-east of
Mindanao Hake, Bashaw, Paddle; off Luzon Bluefish, Jack, Flier; at the Bonins Archerfish, Plaice, Gar,
Swordfish, Plunger; south-east of Formosa Pintado, Pilotfish, Tunny; east and south-east of the Marianas
Albacore, Finback, Bang, Stingray, Seawolf; off Ulithi and the Philippines Flying Fish, Muskallunge, Cavalla,
Seahorse, Pipefish; off Surigao Strait Growler. The Japanese records [T] fix some nearer the day: Harder off
Tawi-Tawi 6 to 9 June; Hake off Davao Gulf 8 June; Rasher between Davao and Talaud 3 to 5 June; Swordfish
south-east of Chichi Jima 9 June; Gunnel off Indochina 8 June; Picuda and Guitarro off Formosa 2 June. The data
has 146 American boats in commission on the day; the other hundred-odd were not looked for.

**Not researched** (the builder's, with the sources 15.3 suggests): the Seventh Fleet (the cruisers that met the
second Biak run on the night of 8 June [T]; Crutchley's flag is in Australia in the data until 13 June); the
Third Fleet's South Pacific remnant; the North Pacific force; the British Eastern Fleet (the data's careers put
Illustrious, Renown, Queen Elizabeth and Valiant at Ceylon; they also show Formidable and Victorious in the
theatre, which memory says is wrong for June 1944); ships under repair on the American west coast.

### 3.5 Garrisons and landing forces

| Place | Who | Men | Source | In the data |
| --- | --- | --- | --- | --- |
| Saipan | 31st Army headquarters (1,100 men; Lieutenant General Obata was away at Palau); 43rd Division (118th, 135th, 136th Regiments; Lieutenant General Saito), 12,939 men; 47th Independent Mixed Brigade, 2,600 on Saipan; 9th Tank Regiment (36 medium and 12 light tanks); 3rd Independent Mountain Artillery Regiment; others stranded there | Army 25,469 | [C4] | 43rd Division at Saipan from 19 May with 13,039 men; 5th Base Force. The rest missing. |
| Saipan | Central Pacific Area Fleet headquarters (Vice Admiral Nagumo); 5th Base Force; 55th Naval Guard Force (about 2,000); Yokosuka 1st Special Naval Landing Force | Navy 6,160 | [C4][SO] | Part. |
| Guam | 29th Division (18th and 38th Regiments; Lieutenant General Takashina); 48th Independent Brigade, as the page has it; tanks; 54th Naval Guard Force [C4] | about 19,000 | [GO] | 29th Division at Guam with 20,060, which is the whole division: its 50th Regiment was on Tinian (that it was the 29th's is from memory). |
| Tinian | 50th Infantry Regiment (Colonel Ogata); 56th Naval Guard Force (Captain Oie); 1st Air Fleet headquarters (Vice Admiral Kakuta) | Not seen. Memory: about 8,000. | [TO] | Missing. |
| Pagan | 315th Independent Infantry Battalion of the 47th Brigade | Not seen | [C4] | No such base. |
| Biak | Colonel Kuzume's force: 222nd Infantry Regiment of the 36th Division and others | 11,400 | [WB] | Missing. |
| Biak, ashore | 41st Infantry Division (162nd, 163rd, 186th Regiments), landed 27 May; 34th Regiment of the 24th Division came later | 12,000 infantry | [WB] | Station not updated. |
| At sea for Saipan | 2nd Marine Division 21,746; 4th Marine Division 21,618; 27th Infantry Division 16,404; XXIV Corps Artillery | 71,034 in the assault | [SO][WS] | Units exist with first stations only. |
| At sea or staging for Guam | 3rd Marine Division 20,338; 1st Provisional Marine Brigade 9,886 | | [GO] | Exist; stations old. |
| Hawaii | 77th Infantry Division 17,958 | | [GO] | To check. |

In the whole 31st Army area by May 1944: five divisions, six independent brigades and five independent regiments,
a third of the men in the Marianas [C4]. The data has, by its stations: Palau the 14th and 35th Divisions (and
the 20th, which is stale); Truk the 52nd; Halmahera the 32nd and 36th; Chichi Jima the 109th; the Philippines
the 16th and 30th. Everything else of both sides on the day is to research (5.3).

### 3.6 Air groups

**American carriers** [PS, from Morison]. Aircraft types as the page gives them; the data's ids are in 5.2.

| Ship | Air group | Fighters | Dive bombers | Torpedo bombers | Night fighters |
| --- | --- | --- | --- | --- | --- |
| Hornet | 2 | 36 F6F | 33 SB2C | 18 TBF | 4 F6F |
| Yorktown | 1 | 41 F6F | 40 SB2C, 4 SBD | 17 TBF | 4 F6F |
| Belleau Wood | 24 | 26 F6F | | 9 TBF | |
| Bataan | 50 | 24 F6F | | 9 TBF | |
| Bunker Hill | 8 | 37 F6F | 33 SB2C | 18 TBF | 4 F6F |
| Wasp | 14 | 34 F6F | 32 SB2C | 18 TBF | 4 F6F |
| Cabot | 31 | 24 F6F | | 9 TBF | |
| Monterey | 28 | 21 F6F | | 8 TBF | |
| Enterprise | 10 | 31 F6F | 21 SBD | 14 TBF | 3 F4U |
| Lexington | 16 | 37 F6F | 34 SBD | 18 TBF | 4 F6F |
| San Jacinto | 51 | 24 F6F | | 8 TBF | |
| Princeton | 27 | 24 F6F | | 9 TBF | |
| Essex | 15 | 38 F6F | 36 SB2C | 20 TBF | 4 F6F |
| Langley | 32 | 23 F6F | | 9 TBF | |
| Cowpens | 25 | 23 F6F | | 9 TBF | |

The page's total for the task force is about 900 (455 fighters, 242 dive bombers, 203 torpedo bombers); the rows
sum to 443 day fighters, 27 night fighters, 233 dive bombers and 193 torpedo bombers. These are strengths at the
battle; none for 6 June was found, and five days of strikes came between.

**American escort carriers** [CM]: Fanshaw Bay 16 FM-2 and 12 TBM; Midway 12 and 9; White Plains 16 and 12; Kalinin
Bay 14 and 9; Kitkun Bay 12 and 8; Gambier Bay 16 and 12; Nehenta Bay 12 and 9. The Sangamon class, which
covered Guam, are oilers in the data (5.1).

**Japanese carriers** [PS], by division, which is as far as the page goes:

| Division | Air group | A6M | D4Y | D3A | B6N | B5N | Total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1: Taiho, Shokaku, Zuikaku | 601st [WP] | 79 | 70 | 7 | 51 | | 207 |
| 2: Junyo, Hiyo, Ryuho | 652nd (memory) | 81 | 27 | 9 | 18 | | 135 |
| 3: Chitose, Chiyoda, Zuiho | 653rd [T, Chiyoda] | 62 | | | 9 | 17 | 88 |

- Total 430; the page's own summary says 450 (230 fighters, 119 dive bombers, 101 torpedo bombers).
- The A6M counts include fighter-bombers (memory: A6M2s with a 250 kg bomb, most of Division 3's). The split by
  ship, and of fighters from fighter-bombers, is to research (Tully's pages [T] for each carrier give some).
- Crews: the groups could fly only a few times at Tawi-Tawi [T, Junyo, Hiyo]. Judgement for `experience`: the
  601st `trained`, the 652nd and 653rd `green`. American groups `veteran` where the group had been aboard since
  before February 1944, otherwise `trained` (judgement; the dates each group embarked are to research).

**Japan ashore.** The First Air Fleet (Vice Admiral Kakuta, headquarters Tinian [TO][WS]) with the 22nd, 26th and
61st Air Flotillas under it from 5 May 1944 [W1]: by that page the 61st had the 121st, 261st, 263rd, 321st,
341st, 343rd, 521st, 523rd, 763rd and 1021st Air Groups; the 22nd the 151st, 202nd, 251st, 253rd, 301st, 503rd,
551st and 755th; the 26th the 201st, 501st and 751st. Its strength: 250 to 540 aircraft by [WP], about 300 in
that page's summary; meant for nearly 1,600 [W1]. Its fields were built for 600 aircraft across Saipan, Tinian,
Guam, Rota and Pagan, and not finished: on the day Saipan had Aslito and an emergency strip, Guam two fields
working, Tinian three [C4]. At Biak the 23rd Air Flotilla rose from 18 aircraft to 166 [WB]. Which group stood on
which field on 6 June, and with how many aircraft, was not found. The data's units there (261st, 263rd, 265th,
503rd, 523rd, 761st, with 272 aircraft between them at Saipan and Tinian) are the right order.

**Everything else ashore** (the Fifth, Seventh, Thirteenth and Fourteenth Air Forces, the marines' wings, the
Australian, New Zealand and British air forces, XX Bomber Command's first B-29s in India, Japan's army air in
New Guinea, the Philippines, Burma and at home) was not researched. The data's air units dated before the day
have 2,673 Allied and 999 Japanese aircraft at their bases of first arrival, some of the Japanese ones at places
lost or passed by since (Kwajalein, Rabaul, Truk).

### 3.7 Merchant shipping

- Japan's merchant fleet was 6,384,000 tons on 7 December 1941 and lost 51,600 tons in December 1941, 1,095,800
  in 1942, 2,065,700 in 1943 and 4,115,100 in 1944 (Parillo, as `doc/submarine-design.md` section 3.1 has him
  from a page that design opened). What was afloat on 1 June 1944, and how much of it was tankers, was not found:
  it needs the building by year and the losses by month.
- The data's opening stock for June 1942 is 1,498 Japanese merchant ships and 282 American, in 251 files, with
  arrivals dated to 1945. Many of those files say they were entered from memory.

## 4. Mechanisms: what a scenario for the day holds

### 4.1 The folder

`src/data/scenarios/1944-06-06/`. Files, and what each must contain:

| File | Contents for this date | Derived or researched |
| --- | --- | --- |
| `scenario.json` | `name` "Before the Marianas"; `start` `{ "date": "1944-06-06", "hourGmt": 0 }`; `proving: true` until step 4 (4.8). | Given here. |
| `japan.json` | `forces`: what is at sea (3.3: Wakatsuki's convoy, Taiyo's, Kaiyo's and Kashii's, Natori, Hatakaze's, the supply forces if at sea, boats on patrol). `ports`: Tawi-Tawi with the Mobile Fleet, Davao, Sorong, Kure, Yokosuka, Ominato, Otaru, Surabaya, Singapore and the rest. `laidUp`: Isuzu (rebuilding), Unyo, Naganami, Kitakami, and whatever else the records show in dock. `elsewhere`: none expected. | The list of ships is derived (4.2). Places: 3.3 for about 110 ships; the other 135 or so to research. |
| `unitedStates.json` | `forces`: Task Force 58's groups at Majuro; Task Force 52's tractor, transport and reserve groups with `troops`, `merchants`, `suppliesTons` and `mission`; Task Force 53; the fire support and escort carrier groups; convoys and boats on patrol. `ports`, `laidUp` (West Virginia rebuilding at Puget Sound), `elsewhere` (the Atlantic and Mediterranean: Nevada was off Normandy that day, memory). | Derived list; 3.4 and the orders of battle it cites name about 300; the other 650 to research, most of them by formation (4.2). |
| `britain.json`, `australia.json`, `netherlands.json`, `newZealand.json`, `germany.json` | As now. Most British ships are `elsewhere`. | Derived list; places to research. |
| `air.json` | Every squadron on the day: 15 fast carriers and 7 or more escort carriers (3.6), Japan's nine carriers, and every shore group of both sides. `gone` (4.3) for air units of the earlier wars that no longer exist. | Researched whole. 3.6 gives the carriers. |
| `stocks.json` (new, 4.5) | Opening oil and stores for the bases where two thirds of the port's room is wrong. | Researched; a rule where nothing is found. |

Beside the folder, dated data that every scenario reads and that must reach June 1944: ground units' stations
(5.3), owners' `landed` days (4.4), ports by date (4.9), merchant ships and small craft for the opening (4.6),
admirals' commands (5.4), practice entries (5.6).

### 4.2 Placing 1,400 ships

**The list comes from the careers.** A script, `scripts/scenarioShips.ts <date>`, prints (it writes no data) for
each navy every ship the check will want placed, with: her class on the day after rebuilds and refits; whether a
rebuild or refit is in hand; what the careers say (in the theatre, to come with `joins`, gone with `leaves`); and
where the nearest earlier scenario put her. The throwaway version made for this job gave, for 6 June 1944: 973
ships in the theatre, 323 lost before, 821 to come, 17 that had left.

The careers are not enough to place a ship:

- `joins` and `leaves` are one stretch each. A ship away for a time is shown present (Nevada; Formidable and
  Victorious, by memory). The scenario's `elsewhere` overrides, as it does now.
- They say when a ship came, not where she was on a day.

**How sure each placing must be** (the files' `fix` and notes, as the 1942 files use them):

| Ships | Rule | `fix` |
| --- | --- | --- |
| Battleships, carriers of every kind, cruisers | Each from her own record for the day: Japan's from combinedfleet.com (done, 3.3); American from the Dictionary of American Naval Fighting Ships or her war diary; British from naval-history.net, as the 1942 files did. | `recorded`, or `estimated` with the working in the notes for a ship at sea |
| Destroyers and escorts named in an order of battle | With the group that order of battle puts them in (3.3, 3.4). | `estimated`; notes name the order of battle and its date |
| Japan's destroyers | Each from her own record (done for 62, 3.3). | `recorded` where the record has the day |
| Submarines | At sea on patrol where a patrol is on record for the day (`patrolFrom` set, so the staff keeps her on station); otherwise at her squadron's base. | `estimated` |
| Everything else (destroyer escorts, minesweepers, oilers, tenders) | At the base of her squadron or her last known port, as the 1942 destroyers are ("from the orders of battle as remembered"), and said so. | notes say "unsure" |

**Lost on the day.** The check counts a ship lost on the opening date as lost before it (`check.ts`, `fate.date <=
start`), so Minazuki and the escort CD-15, both sunk on 6 June, are not placed. History's ledger counts a loss
dated on the opening day (`when >= startTime`), so the Allies would be scored against two sinkings that cannot
happen in the war. One of the two must change. Recommended (judgement): the ledger counts losses after the
opening day, not on it. It moves no figure in the wars of 1941 and 1942 unless a ship was lost on 8 December 1941
or 8 June 1942 (to check).

### 4.3 Air groups, and the check on names

Today (`check.ts`): no entry of `airUnits/` may share its name with a squadron in any scenario's `air.json`,
because "a scenario opens with it, so it does not arrive". And `air/arrivals.ts` never lands a unit whose `from`
is on or before the war's start. Together they mean a 1944 scenario must hold every unit alive on the day in its
`air.json`, and cannot call the 261st Air Group by its name.

Changed rule:

- For each scenario: an air unit whose `from` is **after** that scenario's start may not share a name with a
  squadron of that scenario (it would come twice). One whose `from` is on or before the start may, and should
  where it is the same unit.
- `air.json` gains an optional `gone`: a list of `{ unit, why }` for air units dated on or before the start that
  are not in the war on the day (destroyed, disbanded, withdrawn from the chart). The check: every air unit dated
  on or before a scenario's start is either a squadron of it by name or in its `gone`. The 1941 scenario has no
  such units and the 1942 one has 15 (data), which need their line each when the rule comes in.
- No change to `arrivals.ts`.

For 6 June 1944 that is 107 air units to account for, 2,673 Allied aircraft and 999 Japanese by their counts on
arrival.

### 4.4 A base landed on and not yet won

Data: an entry of a base's `owners` gains an optional `landed`, a date on or before its `from`.

- `from` is the day the base was won: the day the taker held its main field or port by the source's own words
  ("secured", "captured"). Where the two days are within a week, `landed` is left out.
- `ownerAt` is unchanged, so a war that opens between the two has the base with its old owner.
- A scenario that opens between the two must have the lander's men ashore there: the staff branch's `ashore` on a
  force of that side (`staff-build`, `scenarioForce.ashore`: "the men it had put ashore on a base of the enemy's
  before the war opens, still fighting for it then"). The check enforces it.
- The staff wants a base from 12 days before the day it fell (`doc/ai.md`). With `landed` present it counts from
  `landed`. Today it would want Saipan from 27 June, twelve days after the marines landed.
- History's ledger keeps reading `from`.

For this scenario: Biak `from` 22 June 1944, the day the three airfields were in American hands [WB], `landed`
27 May; the 41st Infantry Division `ashore` on a Seventh Fleet force. Saipan, Guam and Tinian gain `landed` of 15
June, 21 July and 24 July (the first two [SO][GO]; Tinian's from memory). Judgement: 22 June rather than 7 June,
when Mokmer field was taken but could not be used [WB].

Other places in the fight on the day, not looked into: the New Guinea coast (Wakde and Sarmi, Aitape), Bougainville,
and on the mainland Imphal, Kohima and China, which belong to the overland design.

### 4.5 Opening stocks by base

`stocks.json` in the scenario's folder: `{ bases: [{ base, oilTons?, suppliesTons?, fix, notes }], sources, notes }`.
`openStocks` sets them after `newBase`, held to the base's room (`roomOf`). A base not named keeps the rule (two
thirds of its port's room, or its recorded depot).

What to enter for 6 June 1944, none of it researched here:

| Bases | Why | What to look for |
| --- | --- | --- |
| Japan's home ports | The depots hold 5.1 million tons at the 1941 opening (`doc/submarine-design.md` 3.1). By mid-1944 far less. | The oil report of the United States Strategic Bombing Survey: stocks by quarter. |
| Tarakan, Balikpapan, Palembang, Singapore | Full, and the reason the fleet lay at Tawi-Tawi. | The same. |
| Tawi-Tawi, Davao, Guimaras | What tankers had brought. | The tankers' records [T]. |
| Rabaul, Kavieng, Wewak, Truk, Ponape, Kusaie, Mili, Jaluit, Maloelap, Wotje, Nauru, Wake | Cut off. | Where nothing is found: no oil, and stores for the garrison at the rule's 4 kg a man a day for a number of days that is judgement. See 11: the rule that a garrison with nothing loses 1.5% of its men a day would empty Rabaul, which held out to the end (memory). |
| Majuro, Eniwetok, Kwajalein, Manus | Fleet anchorages (4.9). | Carter, *Beans, Bullets, and Black Oil* (15.3). |

### 4.6 Merchant ships and small craft

New files in `merchants/` and `flotillas/` with `scenario: "1944-06-06"`, as each start has its own now.

- By class and navy: the June 1942 opening count, plus the arrivals dated on or before the start, less history's
  losses of that class to the day. The first two are in the data (Japan 1,498 at the 1942 opening and 51 + 175 +
  part of 348 arrivals; United States 282 and 142 + 606 + part of 783). The losses are not: unnamed ships have no
  fates. They need a source by type and month (15.3), and the total must agree with the tonnage afloat (3.7).
- By base: where the trade ran on the day (judgement, with the staff's convoy routes as the guide), less those
  aboard the forces at sea, which carry their own (`merchants` on a force).
- Landing ships and craft are unnamed: `attack-transport` and the `amphibious` craft of the bases branch. The 47
  LSTs, 37 transports, 11 cargo ships and 5 dock landing ships of the northern force [C3] are counts on its
  forces, not ships.

### 4.7 What the forces at sea are for

On the staff branch a force may carry `mission` (`cover`, `invade` or `reinforce`, and a base). Entered from the
record: Task Force 52's groups `invade` Saipan; Task Force 53's `invade` Guam; Task Force 58 `cover` Saipan; the
Kon destroyers at Sorong `reinforce` Biak. What a mission binds a player to is the staff design's (its 3.12).

### 4.8 A scenario not yet offered

`scenario.json` gains an optional `proving: true`. The setup screen leaves such a scenario out. Everything else
treats it as any other: the data check, `createWar`, and the headless runner, which already takes a scenario
(`node scripts/headless.ts 435 1944-06-06`). It lets steps 2 and 3 land on main without a half-made war on the
setup screen.

### 4.9 A port that changes by date (call 5)

**Approved by the user on 23 December 2026** ("we absolutely have to let forward bases grow") and built the same day:
each lagoon gets its real capacity from the date it really had it, but only while the right side holds it, and the
player doesn't have to build anything. The rest of this document is still a design. What was built, with its rule for a
base taken late, is in `simulation/logistics.md`, "Bases that grow"; the days are in `data/sources.md`. It differs from
what follows in three ways: an entry may also give the base's docks, tanks, rate of unloading and a lesser grade for
repairs; the list covers sixteen bases, three of them Japan's; and the staff judges an enemy's base by what it has seen.

A base gains an optional `ports`: a list of `{ from, port, navy, why }` in date order. While the base is held by
that navy's side on or after `from`, its port is that entry's, for room, repair and what the staff treats as a
base for the fleet. The score keeps the base's own `port`, so history's ledger does not move.

To enter, each from the record (15.3): Majuro, Eniwetok, Kwajalein, Manus, later Ulithi, Guam and Leyte-Samar.
By memory Majuro served from February 1944, Eniwetok from the spring, Manus from mid-1944 and Ulithi from October;
the days and the grades are to research. The
bases design owns ports and how they unload; where this differs from it, it wins.

**The staff needs this too** (23 December 2026). It now masses its carriers by the record (`doc/ai.md`, "Massing
carriers"), but keeps them at harbours and fleet bases: Newcastle, Brisbane, Nouméa, Pearl Harbor. An anchorage has room for
3,000 tons of oil and is sent none, and the tanks of one group (two Essexes, two Independences, three
cruisers and thirteen destroyers) hold 32,000.
Since this section was built Majuro, Eniwetok, Manus and Ulithi can be stations for them.

### 4.10 Constants

None new. The design adds data shapes and three rules (4.2 lost on the day, 4.3 names, 4.4 landed).

## 5. Data to add

### 5.1 Ships (found by matching the orders of battle to `src/data/ships/`)

**Done on 23 December 2026** (`doc/data/sources.md`, "Warships that were missing"): every row below down to the Matsu
class, and the British ships, but for Richelieu. The four Sangamons are entered as carriers from the day each was
commissioned again, with no rebuild, as none came to the Pacific as an oiler. **Still to do:** the tankers, the stores
ships, the converted old destroyers and the American oilers.

| Ship | Why wanted | Note |
| --- | --- | --- |
| Hiyo | Carrier Division 2; sunk 20 June 1944 | Her class is in the data with Junyo alone. She commissioned 31 July 1942, so the wars of 1941 and 1942 lack her too, and history's ledger lacks her loss. |
| Wasp (CV-18), Intrepid (CV-11), Franklin (CV-13) | Task Force 58 (Wasp); in dockyard hands (Intrepid, memory); arriving (Franklin) | The data's `wasp` and `langley` are the ships lost in 1942. Bennington and Bon Homme Richard are missing for 1945. |
| Cowpens, Langley (CVL-27) | Task Group 58.4 | |
| New Jersey | Battleship Division 7 | Texas, New York and Arkansas are missing for 1945. |
| Wichita | Cruiser Division 6 | Tuscaloosa for 1945. |
| Sangamon, Suwannee, Santee, Chenango | Carrier Division 22, covering Guam | In the data as oilers of the Cimarron class with no rebuild. The `sangamon` class exists and nothing uses it. A rebuild dated 1942 puts it right for every war. |
| Guest (DD-472); Plunger | A destroyer of 58.7; a boat at the Bonins | |
| Shimotsuki; the later Matsu class (Sugi, Momi, Kaya, Kaede) | Force A; 1944 to 1945 | |
| Nichiei Maru, Seiyo Maru, Genyo Maru, Azusa Maru, Okikawa Maru, Itsukushima Maru, Tatekawa Maru | The supply forces and the tanker runs | Only Hayasui and Kokuyo Maru of the supply forces are in the data. |
| Mamiya, Irako, Kitakami Maru | Stores ships; Kitakami Maru victualled the fleet at Tawi-Tawi and Davao through the week [T] | |
| Richelieu; London, Kenya, Frobisher, Caradoc, Swiftsure, Duke of York; Emperor, Empress, Stalker, Hunter, Pursuer | Eastern Fleet and British Pacific Fleet | There is no French navy in the data. Judgement: leave Richelieu out. |
| Old destroyers converted to fast transports, minesweepers and seaplane tenders (Dickerson, Hogan, Williamson, Stansbury, Stringham, Manley, Hopkins, Perry, Long and others) | In the attack forces [CM] | To check which are in the data under their destroyer classes with no rebuild. |
| Fleet oilers not in the data (Monongahela, Neosho (AO-48), Cahaba, Tappahannock, Kennebago, Mascoma and others) | The fuelling groups | The data has 46 American oilers in commission on the day. |

Named amphibious ships (transports, cargo ships, dock landing ships, command ships such as Rocky Mount and
Appalachian) are not in the data by design: they are unnamed merchants. Of the names in [CM], 133 are in the data
and 101 are not; in [GO], 61 and 107; in [PS], 208 and 17.

### 5.2 Aircraft

In the data and in service on the day: F6F-3, SB2C-1C, SBD-5, TBF-1, TBM-1C, F4U-1 (not from carriers), P-38J,
P-40N, P-47D, B-24J, B-25J, B-29, PBY-5; A6M2, A6M5, D4Y1, D3A2, B6N2, B5N2, G4M2, J2M3, H8K2, Ki-43-II, Ki-61-I,
Ki-84; Hellcat I, Barracuda II, Seafire III, Spitfire VIII.

Missing or misdated for June 1944:

| Aircraft | Why |
| --- | --- |
| FM-2 | Every escort carrier's fighter [CM]. |
| F6F-3N and F4U-2 night fighters | Four on each fleet carrier, three F4U on Enterprise [PS]. Otherwise count them as F6F-3. |
| PB4Y-1, PBM-3, PV-1, PB2Y | The patrol squadrons. |
| A-20G, Beaufighter, the British Corsair | Fifth Air Force, the Australians, the Eastern Fleet's carriers (memory). |
| Avenger I | In the data from October 1944; earlier in fact (memory). |
| P1Y1 | In the data from October 1944; with the First Air Fleet in June (memory). |
| B6N1, C6N1, E16A, J1N1, N1K1-J, Ki-44, Ki-45, Ki-46, Ki-49 | Japan's 1944 types (memory for which units had them). |

### 5.3 Ground units

- `groundUnits/` has 222 files, most with one station. Every formation needs its stations to June 1944, which
  serves every war, not only this one. 3.5 gives the Marianas and Biak.
- Missing units found so far: 47th Independent Mixed Brigade; 50th Infantry Regiment as a unit apart from the 29th
  Division; 48th Independent Mixed Brigade; 9th Tank Regiment; 54th, 55th and 56th Naval Guard Forces; Yokosuka
  1st Special Naval Landing Force; Biak Detachment (222nd Infantry Regiment); XXIV Corps Artillery.
- Units dated after the day in the data, which will arrive as now: 20, among them the 9th, 24th and 62nd Divisions
  at Naha, the 81st and 96th American divisions and the 6th Marine Division.
- Units at sea on the day are named in their force's `troops` and are not also put at a station (the staff
  branch's `troopsOf`).

### 5.4 Admirals

In the data without a command or a flagship on the day: Kinkaid, Turner (commands with no flagship; Turner's was
Rocky Mount [SO], an unnamed ship), Takagi (ashore at Truk in the data, at Saipan in fact [PS]). Missing: Reeves,
Harrill, Conolly, Hill, Barbey, Somerville, Kakuta, Obayashi, Suzuki, Shiraishi, Sakonju, and Nagumo's command at
Saipan. Leaving the theatre in the data within days: Merrill (15 June), Crutchley (13 June).

### 5.5 Bases

Not in the data: Lingga Roads (the fleet's anchorage before Tawi-Tawi and again before Leyte), Guimaras (where it
fuelled on 14 June), Batjan (where the Biak force gathered), Rota and Pagan (airfields of the Marianas). Roi is
taken as part of Kwajalein, Peleliu of Palau. Saipan, Tinian, Majuro, Eniwetok, Kwajalein, Manus, Biak, Sorong,
Davao and Tawi-Tawi are there, with their fields and guns dated.

### 5.6 Practice by date

- `airPractice/`: the latest entries are Japan's of 1943 and the United States' of August 1942. June 1944 wants
  an American entry (fighter direction and the combat air patrol as they stood, the strike range used) and a
  Japanese one (the long search and the strike beyond the enemy's reach that Ozawa planned). On `carrier-results`
  the kind also carries `afternoonRangeNmi` and `reportRangeNmi`.
- `nightFighting/`: latest is the United States' of August 1943.
- `shippingPractice/` on the staff branch has Japan to November 1943.
- `crews/` on the damage branch has both navies for 1944.

## 6. Score and history's ledger at the date

All from the data at `5df2087f`, by `score.ts`'s own rules and values.

**Bases** (2 points an anchorage, 5 a harbour, 15 a fleet base):

| Day | Allies | Japan |
| --- | --- | --- |
| 6 June 1944 | 104 bases, 438 points (8 fleet bases, 42 harbours, 54 anchorages) | 132 bases, 518 points (8, 50, 74) |
| 17 October 1944 | 111 bases, 455 points | 125 bases, 501 points |
| 15 August 1945 | 139 bases, 554 points (9, 53, 77) | 97 bases, 402 points (7, 39, 51) |

**Ships lost in history, counted from the opening:**

| Between | Allies | Japan |
| --- | --- | --- |
| 6 June and 17 October 1944 | 8 ships, 3.5 points | 70 ships, 63.7 points (2 fleet carriers, 2 escort carriers, 3 light cruisers, 16 destroyers, 26 submarines) |
| 6 June and 31 December 1944 | 32 ships, 29.3 points | 144 ships, 188.8 points (4 battleships, 5 fleet carriers, 8 heavy cruisers) |
| 6 June 1944 and 15 August 1945 | 60 ships, 51.4 points: 1 light carrier, 4 escort carriers, 1 heavy and 1 light cruiser, 23 destroyers, 6 escorts, 1 oiler, 23 submarines | 261 ships, 276.0 points: 8 battleships, 6 fleet carriers, 1 light and 2 escort carriers, 12 heavy and 12 light cruisers, 60 destroyers, 77 escorts, 64 submarines, 6 oilers and others |

For comparison, before the day (and so outside this war's ledger): Allies 115 ships and 147.3 points, Japan 208
ships and 204.4 points.

What follows:

- **The war is worth about 440 points of history** (276 + 51 + 116), against thresholds of 40 for a victory and 150
  for a decisive one. Two fleet carriers saved or sunk is a result; that is as fine a grain as the wars from 1941
  have.
- **Japan is paid for not losing ships it lost.** See call 3. The Philippine Sea and Leyte are 189 points of
  Japanese losses in seven months.
- **The Allies are scored against a history that lost almost nothing in the first four months** (3.5 points). An
  Allied player who loses one fleet carrier in June is 10 points down at once.
- **Eighteen of the sixty Allied ships, 22.3 of the 51.4 points, went to kamikaze attacks** by the fates' own words
  in the data. Without kamikazes built the Allies can be expected to finish that much ahead for nothing (12.1).
- **Three faults in the ledger this start exposes.** Hiyo is not in it (10 points Japan lost in history and
  cannot be scored for). Chitose and Chiyoda are scored as seaplane carriers, 2.5 points each and not 7, because
  the ledger reads the class a ship was built as (`classOf` on her record) and not what she was rebuilt to; the
  war's own count does the same, so the two agree, but a light carrier sunk is undervalued on both sides of the
  sum. Ships lost on the opening day are counted (4.2).
- **The early ending.** A side is beaten with no battleship, battlecruiser or carrier afloat or to come and half
  the harbour and fleet-base points it held at the opening gone. Japan opens with 370 such points (8 fleet bases,
  50 harbours) and in history had lost 70 of them by the end, with capital ships still afloat. From this start the
  rule ends a war only when the Allies do far better than history.

## 7. Interface

Within CLAUDE.md's rules: the globe first, the flat chart second; a switch never moves what is round it.

- **Setup.** `WarChoice` draws one key a scenario, in date order, in a row of equal columns (`.war-keys-row`).
  The third key appears from the data once `proving` is gone: "Before the Marianas", "6 June 1944". To check, not
  to redesign: that three keys fit the row at the narrowest setup width without wrapping a name, and that the row
  is the same height with three as with two, so the choice of side and the rest below it do not move. The name is
  two letters longer than "After Pearl Harbor".
- **The opening view.** `initialCamera` is the same for both start dates and both sides. Keep it so. To check on
  the globe, zoomed out and in: that Tawi-Tawi (120 E) and Majuro (171 E) are both on the face shown at the
  opening, and that the Marianas are clear of the panels. Then the flat chart, where both are well inside the
  opening width.
- **The lists.** The Allied side opens with far more task forces, ships in port and squadrons than in 1942 (about
  1,400 ships in all against 662). Nothing new is drawn, but the force list, a base's ship list and the air lists
  must be looked at with this war loaded: that they scroll, and that nothing is sized to its count.
- **The first day.** No new screen. What each side is told at the opening is what the view gives at any opening.
  Japan's troops ashore at Biak and the Americans fighting them show as any contested base does on the staff
  branch.
- **Words.** "Before the Marianas" names the day, not a plan: the Allied player may go elsewhere.

No mockup is needed: there is no new control.

## 8. Seams with the other designs

Where a rule here and a rule there differ, theirs wins in their own subject; this design only adds data shapes.

| Design | Seam | Who wins |
| --- | --- | --- |
| Theatre staff (`staff-build`) | Forces' `troops`, `merchants`, `suppliesTons`, `mission`, `ashore` are its shapes, used as they are. `landed` (4.4) changes the day its staff counts from. With 958 American ships it will run far more forces than it has been measured with. | The staff design, except that `landed` is asked of it here. |
| Bases (`bases-build`) | Ports by date (4.9) and opening stocks (4.5) touch what it owns. It already opens a field part built. Its `amphibious` craft carry the landing. Fields and guns are dated in its data and need nothing. | The bases design. |
| Kamikazes (`doc/kamikaze-design.md`) | Its test for kamikaze attacks looks back 180 days at aircraft sent against ships and lost (`strikeDays`), and at how many squadrons are of new crews. A war opening in 1944 has no half year behind it, and the design says so (its section 11). The scenario must seed it: `scenario.json` may carry history's `strikeDays` for the half year before, in the shape that design gives the state. The figures are to research. Its third test (the enemy ashore inside Japan's last line) cannot be met at the Marianas, so no seed can bring it early. | The kamikaze design. |
| Submarines (`doc/submarine-design.md`) | Boats the scenario opens at sea need `patrolFrom`, and by that design a home and a task. Its score of Japan's tonnage against history by year needs the tonnage afloat at the opening (3.7). Tenders' places on the day are asked of the scenario. | The submarine design. |
| Intelligence (`doc/intelligence-design.md`) | What each side reads is by date in its data, so June 1944 is served if its entries reach it. Nothing is asked of the scenario. | The intelligence design. |
| Mines (`doc/mines-design.md`) | Fields laid before a scenario opens are made at the opening. Nothing is asked. It notes a late start would let its second stage be played. | The mines design. |
| Damage (`damage-build`), carrier battles (`carrier-results`) | Crews and practice by date (5.6). | Theirs. |
| Overland (`overland-design` worktree, uncommitted when read) | Its `marches` and the fronts in being on the day (Imphal, China, New Guinea) are opening data it would ask of this scenario. Only its headings were read. | The overland design. |

## 9. Build steps

Every step is a build with a written brief; the split between models is the user's to approve (CLAUDE.md). The
research in steps 2 and 3 is most of the work, and its rule is the repository's: a figure is entered as sourced
only from a page opened, and what is remembered is marked so.

| Step | What | Worth having alone because | Size (judgement) |
| --- | --- | --- | --- |
| 0 | The ships of 5.1 that the present wars lack, each with her career, class and sources: Hiyo; Wasp, Intrepid, Franklin; Cowpens, Langley; New Jersey; Wichita; the Sangamon class's rebuild; Guest, Plunger, Shimotsuki. And `scripts/scenarioShips.ts` (4.2). | The wars from 1941 and 1942 gain three fleet carriers, two light carriers, four escort carriers and a battleship that never arrive today, and Japan a fleet carrier. No rule changes; no scenario. | Small: about 15 data files and a script. |
| 1 | The rules: `landed` and the check that goes with it; the air unit check by scenario, `gone`, and the 1942 scenario's 15 lines; `stocks.json`; `proving`; the ledger's opening day; ports by date. Biak's, Saipan's, Guam's and Tinian's owners. | Puts right the dates the staff works from in every war. | Small to medium. Raises `STATE_FORMAT` only if ports by date need state. |
| 2 | The folder, `proving`: every ship placed (4.2), the admirals and bases of 5.4 and 5.5, FM-2 and the night fighters, `air.json` for the carriers and the Marianas. | A headless war from June 1944: the test bed, and the Philippine Sea as a bench against the record. | Large: about 1,400 placings, of which this page and the orders of battle it cites give some 400. |
| 3 | The rest of the opening: stations to June 1944, troops and shipping at sea, Biak, stocks, merchants and small craft, shore air everywhere, boats on patrol, the 1944 practice entries, the kamikaze seed. | The war is whole. | Large, nearly all research. |
| 4 | Offer it: measure (section 11), look at the setup row and the opening view on the globe and the flat chart, remove `proving`, and bring `doc/data/README.md`, `doc/simulation/war.md`, `doc/data/sources.md` and `doc/verification.md` up to date. | It is on the setup screen. | Small. |
| Later | Leyte, after kamikazes. The Coral Sea and Guadalcanal starts (3.2). | | A fifth of step 2 and 3 each. |

## 10. Tests

Rules every entry must follow, never lists.

- Data: an owner's `landed` is on or before its `from` and after the entry before it.
- Data: a base that opens for a scenario between an owner's `landed` and `from` is named in the `ashore` of a
  force of the lander's side in that scenario.
- Data: for every scenario, no air unit dated after its start shares a name with one of its squadrons; every air
  unit dated on or before its start is one of its squadrons or in its `gone`.
- Data: `stocks.json` names bases that exist, once each, with tons no greater than the base's room.
- Data: a base's `ports` are in date order, and each names a navy.
- Data: every unit in a force's `troops` or `ashore` exists and has a station on or before the start.
- Data (as now, and it will bite): every ship in commission on the day is placed once; a ship rebuilding on the day
  is `laidUp` with `rebuilding`; every air group's aircraft are in service.
- Sim: `createWar` for every scenario in the data makes a state that steps a day and saves and loads to the same
  state. Written over the scenarios found, so a fourth needs no new test.
- Sim: a unit aboard a force is not also in a garrison.
- Sim: `historyAt` for a start counts no loss dated on the opening day.
- Sim: a base whose port has grown has the larger room only while that navy's side holds it.
- Interface: a `proving` scenario is not among the setup's choices; the keys row is the same height with two and
  with three.

## 11. What to measure

Nothing was run for this design. When step 2 is in, and again at 3 and 4, with `node scripts/headless.ts 435
1944-06-06 --seed=N` over the seeds `doc/verification.md` uses:

| Measure | History | Why |
| --- | --- | --- |
| Time for the 435 days, and for one day of both staffs | 600 days take 5 to 12 minutes today | Three times the ships of 1942. |
| Does Japan's staff sail the fleet, and when | 13 June [T] | Whether the staff makes the decision at all. |
| Carriers lost by 21 June, and to what | Japan three, two of them to submarines; the United States none [WP] | The carrier-battle work's own measure, reached in two weeks of war instead of 900 days. |
| Aircraft lost by 21 June | Japan 550 to 645; the United States 123 [WP] | Crews and practice for 1944. |
| The day Saipan, Tinian and Guam fall | 9 July, 1 August, 10 August (data) | The landing and the fight ashore against 31,629 men [C4]. |
| Biak | Fields taken 7 to 22 June [WB] | `ashore` at an opening. |
| Oil and stores at Majuro and Eniwetok, and the days Task Force 58 spends away from the front | It did not go back to Pearl Harbor (memory) | Call 5. |
| The war with Japan's fleet kept in port | | Call 3. |
| Men left at Rabaul and Truk at the end | Both held out to the surrender (memory) | 4.5. |
| The day kamikaze attacks come, once built | 19 to 25 October 1944 (`doc/kamikaze-design.md`) | The seed (8). |
| Japan's merchant tonnage sunk in 1944 from June | 4.1 million tons in the whole year (3.7) | The submarine war from a late start. |
| The result over the seeds, each side played by its staff | A draw is the aim | Thresholds (call 3). |

## 12. What play from 1944 needs that isn't built

### 12.1 Kamikazes

Designed (`doc/kamikaze-design.md`), not built. By its rule they come when Japan's strikes stop coming back, its
squadrons are new crews and the enemy is ashore inside the last line: about 140 days into this war if it goes as it
did. Until then nothing is missing. After it, a war without them leaves Japan no air weapon: 22.3 of the 51.4
points the Allies lost in history from this date went to them (section 6). **The start is worth having before
them**, as a test bed at once and for players with that said plainly in the notes of the release, because the
first 140 days are the best of it. It is also the cheapest way to build and measure them: a war that reaches
October 1944 in two or three minutes.

### 12.2 The submarine war

Designed (`doc/submarine-design.md`), part built. In 1944 American boats sank 603 ships of 2.7 million tons, their
best year (that design's 3.1), and it is why the Mobile Fleet lay at Tawi-Tawi beside the oil and could not train
[T]. Three ships of the fleet were sunk at the anchorage's mouth in the opening week, and two carriers in the
battle. On main a boat at sea is a staff patrol and merchant ships are counted, not scored. **Worth having before
it**: the opening stocks (4.5, 4.6) put Japan's oil and shipping where history had them on the day, and the boats
are on their stations. What will be wrong without it is the second half of 1944, when Japan's shipping should
collapse and will not.

### 12.3 The Allied fleet train

Not designed. The arithmetic (round figures, class displacements from memory; the builder can sum the data's): Task
Force 58 is about 885,000 tons standard (7 fleet carriers, 8 light, 7 battleships, 21 cruisers, 67 destroyers).
Filling magazines costs 1% of that in stores (`REARM_SHARE`): about 8,900 tons. An anchorage has room for 2,250 tons
of stores and 3,000 of oil (`DUMP_TONS` and `DEPOT_TONS` times `ROOM`). So from Majuro or Eniwetok as the data has
them the fleet can neither arm nor fuel. The nearest fleet base is Pearl Harbor, some 2,000 miles back; the harbours
nearer (Espiritu Santo, Hollandia) have room for 15,000 tons of stores. Fuelling at sea from oilers is built and
helps with oil only. **The start is not worth offering to players before this is met in some form**; call 5's port
by date is the least that does it. The full thing (service squadrons as ships, floating docks, ammunition ships, a
lagoon that is a base because they are in it and stops being one when they sail) is a design of its own.

### 12.4 Overland fighting

Designed in the `overland-design` worktree, not committed when read. On 6 June 1944 the land war on the chart's
edges was at its height: Imphal and Kohima, the Ichi-Go offensive in China, the New Guinea coast. None of it is
needed for the Marianas, the Philippines, Iwo Jima or Okinawa, which are landings on bases and are built.
**Worth having before it.** Its absence matters most for Burma and for New Guinea's by-passed armies.

### 12.5 Smaller things

- **The B-29s.** The first raid from China on Japan was on 15 June 1944 (memory); the Marianas were wanted for
  them. The game has no strategic bombing, so the Marianas are worth their base points and no more.
- **Close support of troops by escort carriers**, and bombardment before a landing: the bases design lists what
  the staff does not yet use.
- **Pilot replacement.** Japan's carrier groups lost in June 1944 were never rebuilt. How new squadrons are raised
  and graded is the air arrivals' data, which stops at what history sent.
- **Japan's oil.** The fleet burned unrefined Borneo crude (memory). Not modelled.

### 12.6 The answer

Worth having in stages: steps 0 to 2 now, for what they give the other work; step 3 with the theatre staff and
bases merged; offered (step 4) when call 5 is settled and the fleet-in-port war has been run. Kamikazes, the trade
war and overland fighting each make it better and none is needed first.

## 13. What stays unbuilt

- The fleet train as ships (12.3).
- A ship that opens at sea damaged. Yukikaze opens whole.
- Named transports, cargo ships and command ships. Turner's flag has no ship.
- The French navy.
- A camera that opens on a different place for each start.
- A briefing on the opening day.
- A remedy for the score if a fleet kept in port wins (call 3).
- The Leyte, Coral Sea and Guadalcanal folders.
- Research not done here: 135 Japanese and about 1,050 Allied ships' places; every shore air group of both sides
  but the First Air Fleet's names; garrisons outside the Marianas and Biak; merchant losses by type; oil stocks;
  the kamikaze seed.

## 14. Claude's calls, to overrule freely

- The name "Before the Marianas", and hour 0 GMT rather than a dawn.
- Task Force 58 opens lying at Majuro, formed, not at sea.
- Where a tabular record has no entry for the week, the ship is with her squadron by the order of battle.
- Crew grades in 3.6.
- Biak won on 22 June, not 7 June.
- Night fighters counted as their day type until the types are entered.
- Richelieu left out.
- `proving` as the way to keep an unfinished scenario off the setup screen.
- The ledger, not the check, changes for a ship lost on the opening day.
- Ports by date as data on the base, scored at the base's own port.
- The order of the steps, and step 0 first.

## 15. Sources

All read on 23 December 2026. Wikipedia pages were read as their wikitext.

### 15.1 Pages opened, by key

- **[PS]** Wikipedia, "Philippine Sea order of battle", https://en.wikipedia.org/wiki/Philippine_Sea_order_of_battle
  (its source: Morison, *History of United States Naval Operations in World War II*, volume VIII, pages 412 to 417).
- **[CM]** Wikipedia, "Central Marianas naval order of battle",
  https://en.wikipedia.org/wiki/Central_Marianas_naval_order_of_battle (its source: Rottman).
- **[SO]** Wikipedia, "Battle of Saipan order of battle",
  https://en.wikipedia.org/wiki/Battle_of_Saipan_order_of_battle
- **[GO]** Wikipedia, "Guam (1944) order of battle", https://en.wikipedia.org/wiki/Guam_(1944)_order_of_battle
- **[TO]** Wikipedia, "Battle of Tinian order of battle",
  https://en.wikipedia.org/wiki/Battle_of_Tinian_order_of_battle (its sources: Hoffman 1951, Crowl 1960).
- **[WS]** Wikipedia, "Battle of Saipan", https://en.wikipedia.org/wiki/Battle_of_Saipan
- **[WP]** Wikipedia, "Battle of the Philippine Sea", https://en.wikipedia.org/wiki/Battle_of_the_Philippine_Sea
- **[WB]** Wikipedia, "Battle of Biak", https://en.wikipedia.org/wiki/Battle_of_Biak
- **[W1]** Wikipedia, "1st Air Fleet", https://en.wikipedia.org/wiki/1st_Air_Fleet
- **[C3]** Philip A. Crowl, *Campaign in the Marianas* (United States Army in World War II, 1960), chapter III,
  "Planning the Invasion", https://www.ibiblio.org/hyperwar/USA/USA-P-Marianas/USA-P-Marianas-3.html
- **[C4]** The same, chapter IV, "The Enemy", https://www.ibiblio.org/hyperwar/USA/USA-P-Marianas/USA-P-Marianas-4.html
- **[T]** combinedfleet.com, tabular records of movement (Hackett, Kingsepp, Tully, Nevitt and others), one page a
  ship at `https://www.combinedfleet.com/<page>`: battleships `yamato.htm`, `musashi.htm`, `nagatrom.htm`,
  `Fuso.htm`, `Yamashiro.htm`, `Ise.htm`, `Hyuga.htm`, `kongo.htm`, `haruna.htm`; carriers `Taiho.htm`,
  `shokaku.htm`, `Zuikak.htm`, `junyo.htm`, `hiyo.htm`, `Ryuho.htm`, `Zuiho.htm`, `ChitoseCV_t.htm`, `Chiyoda.htm`,
  `Hosho.htm`, `taiyo.htm`, `unyo.htm`, `Kaiyo.htm`, `ShinyoCVE.htm`; cruisers `<name>_t.htm` for Atago, Takao,
  Maya, Chokai, Myoko, Haguro, Nachi, Ashigara, Mogami, Kumano, Suzuya, Tone, Chikuma, Aoba, Kinu, Noshiro, Yahagi,
  Oyodo, Nagara, Natori, Isuzu, Abukuma, Tama, Kiso, Kitakami, Oi, Kashima and Kashii; destroyers `<first six
  letters>_t.htm` from the index `lancers.htm`, about 60 of them. The pages are long; the lines for late May to mid
  June 1944 were read, not each page whole.
- The repository: `src/data/` at `5df2087f`, and `doc/submarine-design.md` section 3.1 for Japan's merchant tonnage
  and the American boats' sinkings by year, which that design sourced.

### 15.2 Looked for and not found

- The United States Strategic Bombing Survey's *Campaigns of the Pacific War*, chapter 10, at
  ibiblio.org/hyperwar: the page says "under construction" and has no text.
- Wikipedia, "Operation Kon": no such page under that title.
- The hour Task Force 58 left Majuro; where Task Force 53, the fire support groups and the escort carrier groups
  were on 6 June; the First Air Fleet's strength by field; Tinian's garrison in men; Japan's tonnage afloat in June
  1944.

### 15.3 Where to look next (not opened)

- Morison, volume VIII, *New Guinea and the Marianas*: the appendices [PS] is drawn from; Task Force 53's passage;
  the Seventh Fleet at Biak. In copyright; a library copy.
- *Dictionary of American Naval Fighting Ships* (Naval History and Heritage Command), a page a ship: public domain
  as a work of the United States government.
- Carter, *Beans, Bullets, and Black Oil* (1953, a United States Navy publication), at ibiblio.org/hyperwar: the
  service squadrons at Majuro and Eniwetok.
- Lodge, *The Recapture of Guam*, and Hoffman, *Saipan: The Beginning of the End* and *The Seizure of Tinian*
  (United States Marine Corps monographs), at ibiblio.org/hyperwar.
- Smith, *The Approach to the Philippines* (United States Army in World War II), for Biak and the New Guinea coast.
- The Strategic Bombing Survey's reports on oil and on the war against Japanese transportation, for stocks and
  merchant tonnage by month.
- Hata, Izawa and Shores for Japan's naval air groups; Craven and Cate, *The Army Air Forces in World War II*,
  volume IV, for the American air forces. Both in copyright in part.
- naval-history.net for the British and Dominion ships, as the 1942 files used.
