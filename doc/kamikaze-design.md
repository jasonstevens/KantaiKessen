# Kamikaze attacks: design and build brief

Japan's kamikaze attacks of 1944 and 1945: aircraft flown into ships, the Ohka and the aircraft that carried it, and the
explosive boats. A design, 22 December 2026; approved by the user on 23 December 2026 and built from 24 December ("As built"
at the end says what was). It was written for a builder who knows only the
repo and this document (`CLAUDE.md`, "Which model does the work": the build is for a sub-session on Opus).

It is built on the carrier battles (`doc/simulation/carrier-battles-design.md` on the branch `carrier-battles`, being
renamed there to `carrier-battles-record.md`; built to its step 8, commit `6bba7f51`): height, the air action's
places and runs, and the helm. **Build this after that branch is merged.** Where this document gives a file and line
it says which tree: "main" is `8b77fa63`, the tree this was written on; "carrier-battles" is `6bba7f51`.

The subject is treated as history. The game states what was done, what it cost and what it achieved, in plain words,
on both sides' screens. It gives no reward for it and no penalty for refusing it beyond what the war itself does.

Whose calls: the user approved it on 23 December 2026 ("yes, to kamikazes"), with section 1's recommendations put to
them. So these are the user's: it begins by the state of the war, with no date in the rule; a player who is Japan is asked and
decides, with no penalty for refusing, and may be asked again; aircraft, the Ohka and explosive boats, and no Kaiten or other
manned torpedoes; the Allies answer with patrols and picket ships further out; kamikazes called what they were (section 1, "The word"), stated plainly as history, with
nothing glorifying and no reward. Everything else below is Claude's
call; section 12 lists the ones most likely to be overruled.

Sources are given by key (`[P9]`, `[AAS]`, `[SBS]`, `[WK ...]`) and listed in section 13. A figure with a key was seen
in the opened source. A figure marked "judgement" is mine; one marked "from memory, not opened" is to be checked before
it is used as data.

## 1. Calls that needed the user

**Approved, 25 December 2026: "Yeah, approve the special attack mockups".** They were asked to approve the mockups of its screens
(`mockups/special-attack/`), and in the same question two changes to the rule in call 1 for when it begins, since by the rule as first approved it began in
none of the long wars played. Asked again whether they were happy for kamikazes to start under the changed rule, their answer, given with the wording below, began
"Yeah", and was taken as yes. So the changed rule is accepted, 25 December 2026:

- **The losses are those of strikes on forces with a carrier**, and are met when half or more were lost over any 180 days that ended within the past
  year. At first they were those of every strike on ships in the last 180 days.
- **New crews: 40% of its aircraft**, not 60%.
- **The enemy ashore inside the line** is as it was, and there is still no date.

So the rule below in call 1 is the first one put; 4.1 has the rule as it is. The screens are as drawn: the proposal as an alert card with "Refuse" and "Authorise"
of one size, which can't be dismissed unanswered; words beside the marks on the chart; and the counts in "War" from the first attack.

**The word: "kamikaze".** The user asked why the game said "special attack", was shown the wording below and agreed to it, and then said: "Yeah, I don't believe in
using euphemisms here. We know exactly what it means. Add a reference to the Japanese and update it to be kamikaze." (25 December 2026). So both sides read
"kamikaze" everywhere, and nothing the player reads, nor these documents, says "special attack" for it except to say what Japan called it:

| Where | Words |
| --- | --- |
| The proposal to Japan's player | "Kamikaze attacks proposed" |
| Air operations | "Kamikaze attacks" |
| Ordering a strike, the column | "Kamikaze" |
| The Allies' alert | "First kamikaze attack" |
| The War panel | "Kamikaze attacks" |

The proposal still says what it is: "aircraft flown into the enemy's ships, their crews not to return". Explosive boats are "explosive boats". Names in the code
(`special`, `specialAttack`) stay as they were, and so do the titles of sources and what is quoted from them. The names of units that had the words in them,
such as the midget submarines' of 1941, are names and stay.

The Japanese is given in two places, the note under the War panel's counts and a line on the proposal, as what Japan called it. The facts, all from
`[WK Kamikaze]`, `[WK ja Special attack unit]` and `[WK ja Shinpū unit]`:

- Kamikaze, 神風, is "divine wind". The navy's units were officially the Shinpū Tokubetsu Kōgekitai, 神風特別攻撃隊: the same characters read shinpū. The reading
  "kamikaze" was informal in Japan's press during the war, and was the one that lasted.
- The official term was tokubetsu kōgeki, 特別攻撃, "special attack", shortened to tokkō, 特攻.

**Approved, 23 December 2026: "yes, to kamikazes"**, with each recommendation below as put. Call 3 is moot: the user took the
score out of the game the same day (`doc/simulation/war.md`), and what is left of it is the plain figures beside history's in the war's
comparison (`src/sim/war/comparison.ts`).

1. **Does Japan come to kamikaze attacks by the state of the war alone?** Recommended: yes. Three things, all from
   Japan's own records, must hold on the same day: more than half the aircraft it has sent against ships in the last
   half year did not come back; most of its squadrons are of new crews; and the enemy is ashore inside the line Japan
   meant to hold at all costs (the Philippines, Formosa, the Ryukyus, the home islands). There is no date in the rule.
   If the war goes as it did, that day falls in late October 1944, as it did. If Japan has kept its airmen it may
   never come; if Japan has done worse it comes sooner, though not before late 1943, since the squadrons are not of
   new crews before then. The Allied answers follow in the same way: so many days after their ships first meet it, not
   on a date. The other course is the same rule with "and not before 15 June 1944" (the day the first formal study of
   it was set going) added, which guards against an early freak at the price of a scripted date.
2. **If you play Japan, is the decision wholly yours?** Recommended: yes. The staff puts the proposal to you with its
   reasons and figures, and the war pauses. Refuse, and nothing is imposed: the staff asks again when the enemy next
   lands inside the line, and no sooner than thirty days later. You may authorise it later of your own accord, and
   withdraw it. The other course is history's, where Imperial General Headquarters ordered every aircraft converted
   (1 April 1945) over any commander's head; not recommended, since the player keeps the powers he has.
3. **Score.** Recommended: leave the formula as it is (ships lost and bases held against history's ledger, which
   already holds the ships kamikaze attacks sank). Add to the summary of the war, for both sides to read at its end, the
   sorties flown, the aircraft and airmen expended and what they hit, beside history's figures. The other course,
   counting airmen in the score, is a change to the score for every aircraft of both sides and belongs with that
   decision, not here.
4. **Which forms are built.** Recommended: aircraft (single flights with escorts, and massed raids), the Ohka with its
   carrier aircraft, and the Shinyo explosive boats as small craft in flotillas. Kaiten are a submarine's weapon and
   are left to the submarine design; their recorded effect is small (two or three ships sunk for eight submarines
   lost).
   Nothing else (section 11).
5. **Words on the screen.** Each side was at first to have a word of its own, neither of them "kamikaze". That is overruled ("The word", above). No
   slogans, no poetry, no pilots' names; units keep the names of the squadrons their aircraft came from.

## 2. Causes found

What the code does now, and why kamikaze attacks can't be had from it by a new number.

| What | Where | Why it matters |
| --- | --- | --- |
| No such attack: the kinds are dive, level, strafe, torpedo. | main `src/sim/air/types.ts` 146-151; carrier-battles 207-212. `doc/simulation/air.md` 101 lists "Kamikazes" as not built; `doc/build-order.md` 66 puts them last. | The list gains a member. |
| A section's fate is one roll: `downed = count × min(0.5, 1 − exp(−fire × exposure / 400)) × fragility × (0.5 + roll)`, with `exposure` 1 or 1.5. | main `attack.ts` 258-260; carrier-battles `attack.ts` 409-411. | A shot-down aircraft vanishes. One flown at a ship does not: where it was stopped decides whether it still strikes her. The cap of a half and the lumped `exposure` can't say that. |
| Light guns are one weight: 0.5 a barrel of 27 mm and over, 0.25 from 19 mm, 0.1 under. | `flakOf`, main `attack.ts` 105-123; carrier-battles 235-253. | The record splits kills against such aircraft 50 to 27 between the 40 mm and the 20 mm, and says the 20 mm could not stop one in time `[P9 II, IV]`. The model needs the guns by class and by range. |
| Only heavy guns of neighbours count, at 0.3 falling to nothing between 2,500 and 5,000 yards. | carrier-battles `attack.ts` 406-409, 457-467. | Against an aircraft coming all the way in, a screening ship's light guns count too: each supporting ship was "about one-third as effective" as the target `[AAS VI]`. |
| A dive bomber's bomb falls where the pilot judged the ship would be eight seconds on, and her helm takes her out from under it. | carrier-battles `drop.ts` 17-31, 73-102; `helm.ts` 82-85. | An aircraft is steered until it strikes. The geometry is reused with the aircraft as the bomb, but the lag is seconds shorter and the helm's worth is in the aspect she shows and the guns she brings to bear, not in dodging. |
| A bomb hit knows a bomb's weight, where it struck, and what there was to burn. | `BombHit` and `applyBombHit`, main `combat/damage.ts` 412-478. | Nothing takes an aircraft's weight and speed or the petrol in its tanks. `burst` (262-273) is private to the file. |
| Fighters, and aircraft with nothing to drop, make no runs. | `planSections`, main `attack.ts` 214-235; carrier-battles 316-333. | The first units were Zero fighters with a 250 kg bomb hung on them `[WK Kamikaze]`. The A6M5's entry has no bombs (`src/data/aircraft/a6m5.json`). |
| The staff sends a strike only with six or more strike aircraft, within their radius, on a contact under three hours old, and plans nothing past the day. | main `air/staff.ts` 15-34, 200-204, 214-303. | Flights of two to five; aircraft that need not come back; raids gathered over days and flown together. |
| Replacements are one pool a side, new Japanese crews green from 1 July 1943, 180 days to trained from 1944. | main `air/replacements.ts` 20-60. | This is what makes Japan's squadrons green, and so is one of the three conditions. It also bounds how many can be sent: nothing more is needed. |
| Nothing records how many aircraft a side sent on strikes and how many came back. | `state.airDays` (main `state.ts` 420) is the staff's once-a-day marks only. | The first condition needs it. |
| Admirals' strain rises at sea, in a surface action and by losses; an air attack is not an action. | main `unit/admiral.ts` 196-201, 691, 706-716. There is no morale or fatigue of crews anywhere in `src/sim`. | Section 4.11. |
| The score counts ships lost by type against history's ledger, and bases. Aircraft, men and damaged ships are not in it. | main `war/score.ts` 25, 74, 80-126. | Section 4.12. The ships kamikaze attacks sank are in history's ledger by their `fate` (for instance `src/data/ships/st-lo.json`). |
| Torpedo boats go out by night after what comes within 25 miles of their base, as a count. | main `logistics/flotilla.ts` 19-24, 99-118. | The explosive boats fit this as it is. |
| Data: no Ohka, no G4M2e, no Ki-51 or trainer, no 721st Air Group, no explosive boat, no Kaiten; no aircraft's weight or fuel; the Essex and Fletcher classes stop at their 1943 fits; wars open only in 1941 and 1942. | `src/data/aircraft`, `airUnits`, `craft`, `classes`, `scenarios`. | Section 5. With no late start, the conditions of 1944 must arise from the war as played. |

## 3. The record

### 3.1 How it began

- Before October 1944 aircraft were flown into ships now and then, "usually not until after their aircraft had
  suffered critical damage" `[P9 I]`.
- By the summer of 1944 Japan's air attacks cost it catastrophic losses for negligible results; "the one and only
  asset which they still possessed was the willingness of their pilots to meet certain death" `[SBS]`. At the
  Philippine Sea in June it lost over 400 carrier aircraft and their crews; off Formosa from 12 October, roughly 600
  aircraft in three days `[WK Kamikaze, WK Leyte Gulf]`.
- Captain Okamura is credited with the first formal proposal; the first studies of it were set going on 15 June
  of 1944. The Ohka was ordered on 16 August 1944, and the Shinyo boats were begun in March of that year
  `[WK Kamikaze, WK Ohka, WK Shinyo]`.
- Japan's plans of that summer named what was to be held by a decisive battle: Sho 1 the Philippines, Sho 2 Formosa,
  Sho 3 the Ryukyus, Sho 4 the Kuriles `[WK Leyte Gulf]`. (From memory, not opened: other accounts give Sho 2 as
  Formosa and the Ryukyus, Sho 3 the home islands, Sho 4 Hokkaido.)
- The Americans landed on Suluan on 17 October 1944. The 1st Air Fleet at Manila had 41 aircraft, 34 of them Zeros. On
  19 October at Mabalacat Vice Admiral Onishi, who had earlier opposed the idea as "heresy", told the 201st Air
  Group: "there is only one way of assuring that our meager strength will be effective to a maximum degree", a
  250 kg bomb on a Zero flown into a carrier, to put her out of action for a week while the fleet came through. 23
  pilots were asked and all volunteered; Lieutenant Seki, asked to lead, said afterwards: "I am going because I was
  ordered to" `[WK Kamikaze, WK Onishi]`.
- First attacks: HMAS Australia on 21 October, by an aircraft of another unit; on 25 October five Zeros led by
  Lieutenant Seki, with an escort, sank the escort carrier St. Lo and damaged others `[WK Kamikaze]`.
- How the men were found: first volunteers; then "commanding officers 'volunteered' whole squadrons. Finally,
  squadrons have been drafted" `[P9 I]`. Aged 19 to 24 for the most part `[P9 I]`. Training in theory thirty days;
  the manual told a pilot who found no target to come back, and not to waste his life `[WK Kamikaze]`. On 1 April
  1945 Imperial General Headquarters ordered "the conversion to special attack aircraft of all Army and Navy
  warplanes" `[WK Kikusui]`.
- Why it was kept up: 300 aircraft sent conventionally lost 220 for 12 hits; 60 sent as kamikazes lost 60 for
  12 hits. "Only one-fifth as many sorties to score a specific number of hits", and "plane and pilot losses are only
  27 percent as high" `[P9 I, tables I and II; a worked example of the US staff's, not a count]`.
- Japan "ignored the advice of their technicians that a heavier explosive head was required to sink large ships", and
  was "misled by their own inflated claims" `[SBS]`: it announced 81 ships sunk and 195 damaged `[WK Kamikaze]`.

### 3.2 How they flew

- Small groups from several bearings and heights; behind returning American strikes; from over the nearest land. Off
  the Philippines the fast carriers met them about noon in two groups, three or four aircraft and then up to fifteen,
  5 to 30 minutes apart and at different heights `[P9 III]`. A captured order: "a flight consist of two
  fighter-bombers and two direct escort planes"; sent between American raids; in clear weather in at 20,000 to
  26,000 feet, gliding from ten miles to 5,000 to 6,500 feet `[P9 III]`. On 5 January 1945, 16 with 4 escorts from
  Mabalacat `[WK Lingayen]`.
- Height of approach by month: October and November 87 in 100 above the cloud, 13 very low; December 10 above, 30
  medium, 60 very low; January 32, 8 and 60 `[P9 III]`.
- The last run: dives mostly at 20 to 45 degrees (from none to 75), from 3,000 to 6,000 feet and 4,000 to 6,000
  yards; dives and glides to low torpedo-type runs about one to one. Single-engined to twin six to one. Bombs carried
  through to the crash by 60 in 100 in October and November, 84 in December, 88 in January. "A full load of gas"
  `[P9 III]`.
- They "make every effort to avoid contact with our fighters" `[P9 I]`.
- Targets: a carrier when there was one ("always the primary target"; of 33 attacks on the fast carriers 31 were
  aimed at carriers `[AAS VI]`); else the largest ships; in the captured order "next to carriers, transports"; in a
  convoy, the screen; a damaged aircraft took the nearest ship; "pickets or patrol vessels which lack fighter cover
  or assisting AA. fire, are likely to be attacked with determination"; "a ship, once hit, is likely to be singled
  out" `[P9 III]`. Where on her: a carrier's lifts and the aircraft on her deck; another ship's bridge; a small
  ship's hull `[P9 III]`. The pilots' manual: in a dive, "between the bridge tower and the smokestacks"; flying
  level, "the middle of the vessel, slightly higher than the waterline" `[WK Kamikaze]`.
- At Okinawa 86 in 100 were aimed at destroyers and smaller, against 61 off the Philippines: "partly due to
  opportunity" and because "the enemy concentrated much effort on radar picket ships" `[AAS V]`.
- Massed raids: ten "Kikusui" operations from Kyushu and Formosa between 6 April and 22 June 1945. Aircraft in each,
  with the kamikazes among them: I, 6 April, 524 (297); II, 12 April, 478 (175); III, 16 April, 507 (228);
  IV, 21 to 29 April, 856 (126); V, 3 May, 449 (160); VI, 11 May, 345 (86), and 237 (47) more to the 15th; VII, 23 to
  25 May, 561 (168); VIII, 28 and 29 May, 288 (108); IX, 3 to 7 June, 438 (54); X, 16 to 22 June, 271 (67) `[WK
  Kikusui]`. In all 1,465 kamikaze sorties in the massed raids, 185 singly from Kyushu and 250 singly from Formosa
  `[WK Okinawa]`.

### 3.3 What became of them

"If the plane is not shot down or so severely damaged that its control is impaired, it almost inevitably will hit its
target ... an unhindered and undamaged plane has virtually a 100 percent chance of crashing a ship of any size
regardless of her evasive action" `[P9 I]`.

Kamikazes that tried to crash ships, by month `[AAS II]` (the figures of `[P9 II]` for October to January
differ by one or two):

| | Attempts | Hit | Damaging near miss | Missed clear | Ships sunk |
| --- | --- | --- | --- | --- | --- |
| October 1944 | 42 | 17 (40%) | 6 (14%) | 19 | 3 |
| November | 76 | 28 (37%) | 12 (16%) | 36 | 2 |
| December | 111 | 34 (31%) | 17 (15%) | 60 | 11 |
| January 1945 | 97 | 41 (42%) | 22 (23%) | 34 | 3 |
| February | 17 | 8 (47%) | 2 (12%) | 7 | 1 |
| March | 35 | 11 (31%) | 7 (20%) | 17 | 1 |
| April | 354 | 87 (25%) | 62 (16%) | 215 | 13 |
| May | 214 | 72 (34%) | 31 (14%) | 111 | 8 |
| June | 40 | 12 (30%) | 7 (17%) | 21 | 3 |
| July and August | 13 | 4 | 4 | 5 | 1 |
| All | 999 | 314 (31%) | 160 (16%) | 525 (53%) | 46 |

- With those shot down before they showed what they meant to do, an estimated 1,192 kamikazes came within the
  guns' range from October 1944 to August 1945, 30 in 100 of all aircraft that did; 314 (26%) hit. Of 2,732 others,
  62 (2%) hit and 459 (17%) were shot down `[AAS II]`.
- Japan flew 2,550 such missions to the end of Okinawa, of which 475 (18.6%) hit or made damaging near misses; about
  45 ships sunk, "the bulk of which were destroyers", none larger than an escort carrier; damaged, 12 carriers, 15
  battleships, 16 light and escort carriers `[SBS]`. The two counts agree: 474 aircraft did damage in `[AAS]`. So of
  the missions flown rather under half reached the ships' guns. The US staff's working figure was 60 in 100 lost to
  fighters `[P9 I, AAS V]`.
- The Philippines, 17 October to 13 January: 364 taken under fire, 115 hit (32%), 56 damaging near misses (15%), 193
  clear `[AAS VI]`. From 13 December to 13 January 24 ships were sunk and 67 damaged `[WK Lingayen]`.
- By what was attacked, October to January (attempts, hits, damaging near misses) `[P9 II]`: battleships 12, 5, 0;
  cruisers 34, 13, 6; carriers 17, 9, 1; light carriers 5, 2, 1; escort carriers 30, 12, 8; destroyers 75, 22, 13;
  smaller warships 107, 37, 19; merchant ships 32, 21, 5. Sunk: two escort carriers, three destroyers and fourteen
  smaller ships and merchantmen.
- The fast carriers, 24 October to 21 March: 43 over the force, 13 hit, 4 damaging near misses; five carriers and two
  destroyers put out of action, none sunk. From February to April, with a plan to co-ordinate the groups' fire: 64
  attacked, 9 hit `[AAS VI]`.
- Okinawa: 793 over the ships, 181 hit (23%), 95 damaging near misses (12%), 517 clear (65%); and 1,234 others, of
  which 16 did damage. "A higher percentage of suicide planes were used", yet both kinds did worse than off the
  Philippines, "probably due in part to the decreasing level of training of the enemy pilots ... but a more
  important factor was undoubtedly the greater skill with which our antiaircraft was used" `[AAS V]`. 36 ships sunk
  and 368 damaged there by all causes; 4,907 of the US Navy killed `[WK Okinawa]`. Of 101 destroyers that served on
  the picket stations 10 were sunk and 32 damaged; of 88 support landing craft 2 and 11; of 11 rocket ships 3 and 2
  `[WK Radar picket]`.
- An action in detail, Ormoc Bay, 7 December 1944: 45 to 50 aircraft over nine hours against thirteen destroyers and
  the transports, landing ships and minesweepers they escorted; 14 shot down by the guns, 4 by guns and fighters, 12
  by fighters; eight crashed six ships, three of them Mahan, which had shot down four of the nine that came at her.
  The destroyers fired 2,081 rounds of 5-inch, 5,379 of 40 mm and 6,224 of 20 mm `[P9 V]`.
- Men: 2,525 naval and 1,387 army airmen died in these attacks `[WK Kamikaze]`. At the surrender Japan had over 9,000
  aircraft at home fit for it and over 5,000 fitted for it `[SBS]`.

### 3.4 The guns

- A "kill" in these counts is an aircraft destroyed or "so deflected from its course that it misses" `[P9 I]`.
- Kills in kamikaze actions by weapon, October to January: 5-inch with time fuzes 8 in 100, 5-inch with proximity
  fuzes 11, 3-inch 3, 40 mm 50, 20 mm 27, machine guns 1. Rounds fired for each aircraft shot down: 5-inch time-fuzed
  1,162; 5-inch proximity 310; 3-inch 710; 40 mm 2,272; 1.1-inch 2,231; 20 mm 8,972; .50 calibre 28,069 `[P9 II]`.
- "Of the suicide planes shot down all but a few crashed dangerously close to ships"; a 5-inch burst is what makes
  one "crash at a safe range". "The plane has to be disintegrated to prevent its causing damage ... only 20 percent
  of the planes deflected have actually been disintegrated". Of what the automatic weapons did, 63 in 100 was the
  40 mm's `[P9 II, IV]`. Portland: "automatic weapons fire is not able to stop these planes once the final approach
  is started" `[P9 VII]`.
- Against three twin 5-inch mounts with proximity fuzes an aircraft's chance of living was reckoned at 47 in 100 if
  fire opened at 10,000 yards and 70 if it was held to 4,000 `[P9 IV]`. Doctrine for the fast carriers was to open
  at 12,000 yards or more; "too frequently fire has been opened at ranges under 2,000 yards" `[AAS III, P9 VII]`.
  Lunga Point, 3 January 1945: her port 40 mm opened at 4,500 yards, her starboard at 4,000, her port 20 mm at 2,500
  `[P9 V]`.
- Proximity fuzes were 25 in 100 of the 5-inch rounds fired in 1943, 31 in 1944 and 41 in 1945 (from the rounds in
  `[AAS II]`); three times as good as time fuzes. A twin-engined bomber head-on shows a 40 mm shell 90 square feet to
  kill it in, and a proximity-fuzed 5-inch shell 3,900 `[AAS IV]`.
- Who shot them down: about 40 in 100 by the ship attacked and 60 by her screen; "since on the average, four ships
  in addition to the target ship fired at each attacking plane ... each supporting ship was about one-third as
  effective in defending the target ship as was the target ship itself" `[AAS VI]`. A destroyer more than 2,000
  yards from the heavy ships "loses much of the heavy ship gun power assistance and becomes a good target"
  `[P9 VII]`.
- Many examples of where they fell: "shot down 50 yards on the port beam after absorbing many 20mm. hits"; "blowing
  up about 50 yards from the ship as a result of 40mm. and 20mm."; "cleared the after end of the flight deck by 50
  feet, exploded and hit the water 50 yards astern"; "fell into the water 100 feet on the starboard beam"; "crashed
  20 feet off the port quarter" `[P9 I, V]`.
- Ships as they were armed at the end: battleship 20 × 5-inch, 80 × 40 mm, 65 × 20 mm; carrier 12, 68, 56; escort
  carrier 1, 16, 20; destroyer 6, 16, 20. "One torpedo tube was removed from 692 and 445 class DD's and replaced by a
  40-mm. quad" `[AAS IV]`.

### 3.5 The helm

- Task Group 38.4: "placing a single diver abeam ... presents a narrow target in range" and "the best bearing for
  volume of antiaircraft fire". Task Group 77.4: Japanese aircraft "become extremely stiff on the controls at high
  speeds. Any maneuver which will require the pilot to attempt to increase his angle of dive will improve the
  chances of a miss"; "many suicide planes missed down wind". High speed and turns throughout `[P9 VII]`.
- From memory, not opened (Morse and Kimball, "Methods of Operations Research", the Operations Evaluation Group's
  study of 477 attacks): large ships that manoeuvred hard were hit less (about 22 in 100 against 49), small ships
  that did so more (36 against 26); a ship should show her beam to a high diver and her bow or stern to a low one.
  The helm rule of 4.6 rests on `[P9 VII]` and the geometry, and agrees with this.

### 3.6 The Ohka

- Model 11: 6.07 m long, 5.12 m span, 440 kg empty and 2,140 kg loaded, a 1,200 kg warhead, three rockets burning
  eight to ten seconds each; 648 km/h level at 3,500 m, 930 km/h and more in its dive; a range of 37 km. 755 built.
  Carried under a G4M2e to within that distance `[WK Ohka]`. The US Navy's estimate: 55 miles and 618 miles an hour
  `[AAS III]`.
- First used 21 March 1945: eighteen carrier aircraft, all shot down with 26 of 30 escorts, short of their target.
  1 April, six; 12 April, nine (Mannert L. Abele sunk; Stanly struck by one whose warhead went through her bow
  without bursting; Jeffers' shot down 50 yards off); 4 May, seven (Shea hit, one came home); 11 May, four (Hugh W.
  Hadley); 25 May, eleven, most turned back by weather; 22 June, six, two came home `[WK Ohka, P9 I]`. Jeffers' was
  let go by its carrier "at a range of 14,000 yards and an altitude of 4,000 feet" `[P9 I]`.
- Of 300 on hand for Okinawa 74 were flown, and 56 were lost with their carriers or in attacks `[WK Ohka]`. "Used
  against ships in 13 instances, it scored 4 hits, 1 damaging near miss, and 8 misses": the carriers "were slow and
  extremely vulnerable to the CAP", and "although the very high speed of the Baka made it a difficult AA. target, it
  was apparently very difficult to maneuver, so that even when not deflected by AA., it often failed to hit"
  `[AAS III, V]`.

### 3.7 Boats and Kaiten

- Shinyo: a one-man motor boat, about 30 knots, up to 300 kg of explosive in the bow. 6,197 built for the navy, and
  3,000 of the army's like boat, which dropped two depth charges alongside and was meant to get away. Sunk by them:
  two landing craft at Lingayen on 10 January 1945, a submarine chaser off Nasugbu on 31 January, three support
  landing craft off Mariveles on 16 February, two landing craft off Okinawa on 4 April; four ships damaged. About 400
  went to Okinawa and Formosa; at Okinawa most of the boat battalions were broken up before the battle `[WK Shinyo,
  WK Okinawa]`.
- Kaiten: a Type 93 torpedo with a pilot and a 1,550 kg warhead; 78 km at 12 knots, less at up to 30; about 330
  built, over 100 sent out. Carried on fleet submarines. Sunk: the oiler Mississinewa at Ulithi on 20 November
  1944, a landing craft, and the destroyer escort Underhill on 24 July 1945, for eight submarines lost carrying them
  `[WK Kaiten]`.

### 3.8 The Allied answers

- At once, from October 1944: more fighters over the ships "without dependence on detailed aid from" the fighter
  directors; escort carriers' patrols to be raised from 8 to 12 and the carriers kept "at least 75 miles from large
  land masses" (the fast carriers "operated normally 60 miles or more from land"); the fire support ships and escort
  carriers withdrawn early; ships on detached duty sent "in pairs"; destroyers asked for as pickets "on Circle 17 or
  18"; the carriers' fighter complements raised `[P9 I, V, VII; AAS III]`.
- The "big blue blanket", Commander Thach's plan for the fast carriers, first flown over Luzon's airfields to cover
  the Mindoro landing of 15 December 1944: fighters over the fleet at all hours; larger patrols further out; a line
  of picket destroyers 50 miles and more from the main body; fighters over the enemy's airfields from dawn to dusk;
  delayed-action bombs on his runways `[WK Big blue blanket, WK Kamikaze]`.
- Early 1945: the task groups' fire co-ordinated by sectors; picket stations of a division or a squadron of
  destroyers that "took enemy planes under fire, directed fighters assigned to it" `[AAS III]`. Off Honshu on the
  last day four destroyers were on such a station 100 miles from the coast `[AAS I]`.
- Okinawa, from 26 March 1945: a ring of fifteen radar picket stations round the island, each at first one or two
  destroyers with two support landing craft, later doubled at the most threatened, with fighters of their own
  `[WK Radar picket]`. Task Force 58 kept a picket group of six to eight destroyers `[WK Okinawa]`.
- Guns: 40 mm in place of 20 mm and of torpedo tubes; twin 20 mm; the Mark 57 and Mark 63 directors for the 40 mm
  early in 1945; proximity fuzes for the 3-inch `[AAS IV, P9 VI]`. The rapid-fire 3-inch/50 twin, with a proximity
  fuze "more effective than a quad Bofors", was adopted because 20 mm and 40 mm hits "were often unable to shoot
  down" such aircraft before they struck `[WK 3-inch/50]`; it came after the war (from memory, not opened: 1948).
- 2,000 B-29 sorties were turned from Japan's cities to the airfields of Kyushu `[SBS]`.
- The armoured flight decks of the British carriers: eight hits on five of them killed 20 men; Formidable, hit on
  4 May 1945 (a dent three metres long, eight killed, eleven aircraft lost), was landing aircraft again by 1700
  `[WK Kamikaze]`. Bunker Hill, struck by two aircraft within thirty seconds, lost 389 men `[WK Kamikaze, WK
  Okinawa]`.

### 3.9 Not opened

COMINCH P-0011, "Anti-Suicide Action Summary" (August 1945), and "Battle Experience: Radar Pickets and Methods of
Combating Suicide Attacks off Okinawa" (20 July 1945) are on the Naval History and Heritage Command's site, which
could not be reached (its certificate would not verify). The chapters on the Philippines and Okinawa of the Strategic
Bombing Survey's "Campaigns of the Pacific War" are blank on Hyperwar. Morison's volumes XII to XIV, Inoguchi and
Nakajima's "The Divine Wind" and Morse and Kimball were not opened. Nothing here rests on them.

## 4. Mechanisms

New files: `src/sim/air/special.ts` (standing, who flies, the staff's use, the ledger), `src/sim/air/crash.ts` (the
run: aim, guns, wrecks), `src/sim/ai/pickets.ts` (4.10). Every constant below is named, with its source or the word
"judgement". None is to be turned to make a bench come right (section 10).

### 4.1 Standing: whether Japan has come to it

**The rule is the user's of 25 December 2026** (section 1): what this section said of the losses and of the share of new crews is changed to it. State as
first designed (`src/sim/air/special.ts` has it as built):

```ts
/** Kamikaze attacks: whether the side whose practice has it has come to it, and what it has cost and done. */
export interface SpecialAttack {
  /** When the staff first put it to its commander, for which landing (a base's id), and when it may ask again. */
  proposed?: SimTime
  proposedFor?: string
  askAgain?: SimTime
  /** Since when units may be formed. Unset: never authorised, or withdrawn. */
  authorised?: SimTime
  /** The first base inside the line the enemy landed on or took, and when. */
  lineBroken?: { baseId: string; time: SimTime }
  /** When the other side's ships were first struck or closely missed by an aircraft flown at them on purpose. */
  met?: SimTime
  /** A massed raid being gathered against the landing at a base, and when the last one went (4.3). */
  massed?: { baseId: string; last?: SimTime }
  /** What both sides' summaries count (4.12). */
  ledger: { sorties: number; expended: number; returned: number; crashed: number; nearMisses: number; claimed: number; sunk: number }
}
```

`SimState` gains `special?: SpecialAttack` and `strikeDays`, an array of `{ day, side, sent, lost }` (three numbers
and a `Side`): one entry a side a day on which a strike on a force with a carrier ended, kept for `REMEMBERED_DAYS` and
`LOOK_BACK_DAYS` together. It goes by the force the strike attacked, or if it attacked none the last it made for, which is most often the one it was sent at, as that
force truly was; ships in harbour are not counted. `sent` is its aircraft when it left, `lost` those that did not land.

Which side can come to it is data, not code: the side whose navy has entries in `src/data/specialAttack/` (section 5).
Only Japan has.

`dayOfSpecialAttack(state, world)` runs once a day from `step.ts` with the other daily calls. It works out three
conditions from that side's own records:

1. **Its strikes on carriers are failing.** Over some `LOOK_BACK_DAYS` on end that ended within the last `REMEMBERED_DAYS`,
   `sent ≥ LEAST_SENT` and `lost / sent ≥ LOSS_SHARE`. The staff's words give the latest such days.
2. **Its squadrons are of new crews.** Of the aircraft on the strength of its squadrons of fighters, dive bombers,
   torpedo bombers and level bombers, the share in squadrons whose `experience` is `green` is at least `GREEN_SHARE`.
3. **The enemy is inside the line.** `lineBroken` is set: on the first day a base inside the line's boxes (the
   practice entry's `line`) that this side holds has `ashore` set, or one it has held is the enemy's (`taken`).

On the first day all three hold and it is neither authorised nor waiting on `askAgain`: `proposed` and `proposedFor`
are set. Then:

- **The staff's side** (`state.human` is the other side): `authorised` is set that day, and its log gets a
  `staffOrder` message: "Kamikaze units are to be formed. Of 412 aircraft sent against carrier forces in the last 180
  days, 268 did not return; 71 in 100 of our aircraft are in squadrons of new crews; the enemy is ashore at Leyte."
- **The player's side:** a `specialAttackProposed` message with the same three reasons and figures, which pauses the
  war as "Captain's decision needed" does (4.13). Nothing more happens until he answers. The staff forms no units
  without him, whether or not he has left operations to it.

`{ type: 'SetSpecialAttack'; authorised: boolean }` (`src/sim/command.ts`, in name order between `SetRoute` and
`SetSpeed`) is refused until `proposed` is set. `true` sets `authorised`. `false` clears it and sets `askAgain` to
`ASK_AGAIN_DAYS` on; flights already in the air go on. After a refusal the staff proposes again on the first day
after `askAgain` on which the enemy lands on another base inside the line (`proposedFor` differs), if the conditions
still hold. He may send `true` at any time once it has been proposed.

**What refusing costs and gains.** There is no rule for it. The cost is what 4.14 and the record give: of his aircraft
that reach the enemy's ships, new crews attacking in the ordinary way hit with about 2 in 100 `[AAS II]` against 25
to 40. The gain is that crews and aircraft come back (80 of 300 in `[P9 I]`'s example), that squadrons kept together
become trained (`replacements.ts`, 180 days), and that nothing is expended by design. The game adds neither a penalty
nor a reward.

| Constant | Value | From |
| --- | --- | --- |
| `LOOK_BACK_DAYS` | 180 | Judgement: long enough to hold a lost battle and what followed it (the Philippine Sea, 19 June, was 123 days before Onishi's decision). |
| `REMEMBERED_DAYS` | 365 | The user's, 25 December 2026. |
| `LEAST_SENT` | 150 | Judgement: enough sorties to be evidence, so that a handful can't decide it. |
| `LOSS_SHARE` | 0.5 | Judgement, guided by `[P9 I]`: 220 of 300 lost on conventional sorties. Past a half, a crew's second sortie is likelier than not its last. |
| `GREEN_SHARE` | 0.4 | The user's, 25 December 2026 (0.6 at first, judgement): "many of their best pilots had been killed, and skilled replacements could not be trained fast enough" `[WK Kamikaze]`. |
| `ASK_AGAIN_DAYS` | 30 | Judgement. |

### 4.2 Who flies, and in what

A kamikaze is a part of a flight, not a kind of squadron: `FlightPart` (`air/types.ts`) gains
`special?: true`. The same squadron can send some aircraft so and others as escort or in the ordinary way. A part can
be flown so if kamikaze attacks are authorised and its aircraft has bombs, or a `specialBombKg` (a fighter's, section 5),
or carries an Ohka (4.3). `OrderStrike` and `OrderBaseAttack` on `ships` take such parts as they are, since their
`squadrons` are `FlightPart`s; the command is refused with a reason if one can't be. Both commands, and
`Flight`, gain `approach?: 'high' | 'low'` for a flight with kamikaze parts (4.4).

- **Arming.** A kamikaze part carries its type's bomb (`bombs.kg`, one) or its `specialBombKg`. It arms as any strike
  does (carrier-battles' arming and loads are untouched).
- **Reach.** A kamikaze part needs fuel one way: it can be sent to `ONE_WAY_SHARE × rangeNmi`. A flight with escorts
  is held to its escorts' radius, as now. Kamikazes that find nothing turn back, as the manual told them
  `[WK Kamikaze]`; those then beyond their own `radiusNmi` are lost on the way, and counted as lost, not expended.
- **Expended.** Every aircraft of a kamikaze part that goes in on a ship is lost with its crew, whatever it does.
  `lose` (`squadrons.ts`) takes it from its squadron as it takes any loss, and the squadron is made up again from the
  side's pool at the pool's rate (`replacements.ts`: 22 aircraft a day in 1944, 16 in 1945, of green crews). That
  pool is what bounds the effort. Nothing new is needed to bound it.
- **How the staff draws them** (the player draws his own):
  - attackers from squadrons at that home whose crews are `green` and whose aircraft can be flown so, the oldest type
    first (the earliest `from`);
  - escorts from the fighters there with the best crews, then the newest type: `escortsPerAttacker` of the practice
    entry in force, as many as there are, none if there are none;
  - squadrons of trained or veteran crews with strike aircraft go on striking in the ordinary way, as now, beside
    them ("coordinated with attacks by conventional planes", `[P9 I]`).
  As Japan's squadrons go green, more of what it sends is special, with no date or share written down: 26 in 100 of
  the aircraft over the ships off the Philippines, 39 at Okinawa `[AAS V]`, is something to measure (section 9), not
  a setting.

`ONE_WAY_SHARE` 0.8: judgement (a fifth of its fuel for finding the target). The record has one flight far longer:
on 11 March 1945 an aircraft that "had flown almost 4000 km from Japan" struck a carrier at Ulithi `[WK Kamikaze]`.

### 4.3 The forms

**Single flights with escorts** (the Philippines). Where a home has kamikaze attacks authorised and `runHome`
(`air/staff.ts`) would look for a strike, the staff also forms kamikaze flights against the best contact in reach:
each of `flight.attackers` kamikazes at most and `SPECIAL_LEAST` at least, with its escorts; one flight after
another, `FLIGHTS_APART_SECONDS` apart, each given `high` or `low` by lot (4.4); against a force with no carrier and
no transport known in it, `SMALL_PREY_FLIGHTS` flights and no more. The rule of six strikers (main `staff.ts` 204)
does not apply to them. They go by day, on contacts as fresh as any strike needs.

**Massed raids** (Okinawa). The staff masses where it can: when the enemy is ashore at a base inside the line
(`massed.baseId`) and the establishments of the squadrons that could fly so at its homes within one-way reach of
that base come to `MASS_LEAST` aircraft or more. While it is massing, those homes send no single flights except
against a carrier force within `CARRIERS_NEAR_NMI`. A massed raid goes on the first day on which the special
attackers ready at those homes number `MASS_LEAST`, or `MASS_WAIT_DAYS` after the last if any are ready: every home
in reach sends all it has ready that day, in flights as above over `MASS_HOURS` hours from two hours after sunrise,
and with them its ordinary strikes and every fighter not needed as escort, as cover. Their target is the ships off
the landing: the newest contact within `OFF_LANDING_NMI` of the base, else the base's own `ships`.
Nothing gives a massed raid an edge of its own. What it gains it gains in 4.4 and 4.7: a patrol and a ship's guns are
shared among all that come at once.

What moves squadrons to the fields within reach, and what Japan holds back for the home islands, is the theatre
staff's design (section 6). Until that is built a massed raid uses what is based in reach and what the pool sends
those squadrons.

**The Ohka.** Data: the aircraft `g4m2e` has `carries: 'mxy7-ohka-11'`, and `mxy7-ohka-11` is an aircraft entry of
the new role `pilotedBomb` (section 5). A kamikaze part of such aircraft is an Ohka attack. Each carrier flies in with
one Ohka at its entry's `cruiseKnots` (slower than a G4M2's for the load), at the practice's `highFt`, and is met by the
patrol on the way like any bomber. Each that reaches `OHKA_RELEASE_NMI` from the ship it chose lets go: that is a
crash section of one (4.6) with the Ohka's speed, weight and warhead and a dive of `OHKA_DIVE_DEGREES`, committed at
the moment of release. The carrier turns for home as a strike that has dropped, and can be caught retiring
(`meetRetiring`). A carrier shot down takes its Ohka and its pilot with it. One that turns back unreleased lands with
it. The unit (`721st Air Group`, section 5) has `special: true` in its `airUnits` entry: it arrives on its date if
kamikaze attacks are authorised by then, else on the day it is.

**Explosive boats.** A craft of the new kind `explosiveMotorBoat` with a `chargeKg`. `hourOfFlotillas`
(`logistics/flotilla.ts` 99-118) sends them out as it sends torpedo boats, by night against what comes within
`BOATS_REACH_NMI` of their base, if kamikaze attacks are authorised. Each boat that gets in is expended. Each hits with
`BOAT_HITS`' chance (0.05, as a torpedo boat's tube does), and a hit is `applyTorpedoHit` with a warhead of
`chargeKg × CONTACT_CHARGE_SHARE` on a ship picked by lot. Boats are lost to the ships' fire as torpedo boats are,
before they get in. The reports say "explosive boats". The army's depth-charge boats are the same craft entry for the
game (its crews seldom got away).

**Kaiten** are a submarine's weapon: section 6 says what the submarine design is asked for.

| Constant | Value | From |
| --- | --- | --- |
| `SPECIAL_LEAST` | 2 | The captured order's two attackers and two escorts `[P9 III]`. |
| `FLIGHTS_APART_SECONDS` | 900 | Two groups 5 to 30 minutes apart `[P9 III]`. |
| `SMALL_PREY_FLIGHTS` | 2 | Judgement. |
| `MASS_LEAST` | 60 | The smallest Kikusui had 54 and 67 kamikazes `[WK Kikusui]`. |
| `MASS_WAIT_DAYS` | 10 | The ten went 4 to 13 days apart `[WK Kikusui]`. |
| `MASS_HOURS` | 6 | Judgement. |
| `CARRIERS_NEAR_NMI` | 150 | Judgement. |
| `OFF_LANDING_NMI` | 60 | Judgement: the anchorage and its pickets. |
| `OHKA_RELEASE_NMI` | 8 | 14,000 yards once `[P9 I]`; its range was 20 miles `[WK Ohka]`. |
| `OHKA_DIVE_DEGREES` | 30 | Judgement: a glide steepening into a dive. |
| `CONTACT_CHARGE_SHARE` | 0.5 | Judgement: a charge bursting at the waterline, not under it, does half a torpedo's work. |

### 4.4 The approach

- **Height.** A flight with kamikaze parts goes in `high` or `low` (`Flight.approach`), set when it is formed: by the
  player's order, else by lot with the practice entry's `highShare`. `levelsOf` (carrier-battles `air/height.ts` 49)
  puts its kamikaze parts at `highFt` or `lowFt` as one level of the kind `crash`, and counts fighters flown as special
  among that level's bombers, not its escorts. Everything carrier-battles' height rules say then follows untouched: a
  patrol sees what is within 5,000 feet of its own height; a low raid is seen from the ships and met over them; a high
  one a patrol doesn't see goes by. A crash section never retires, so one that went by unseen is never met at all.
- **Fighters.** `intercept` and `fight` (carrier-battles `attack.ts` 99-194) are unchanged. Kamikazes fly no
  differently in a fight, and their escorts hold off what they can.
- **Warning and direction** are the intelligence design's (section 6). This design asks only that a crash level is
  a level like any other to `direction.ts`.
- **The first ships met.** A flight with kamikaze parts that passes within `SIGHT_SHIPS_NMI` of an enemy task force
  that is not its target may turn on it: once for each such force, with the chance `DIVERT` by the best crews in the
  flight, escorts counted, doubled if the patrol has already been among its bombers. A flight that turns on it
  attacks it as its target. This is what makes a picket line draw them, with 4.5.

| Constant | Value | From |
| --- | --- | --- |
| `SIGHT_SHIPS_NMI` | 12 | The distance at which ships see aircraft by day (main `staff.ts` 16), taken both ways. |
| `DIVERT` | green 0.5, trained 0.25, veteran 0.1 | Judgement. The record: 86 in 100 at Okinawa went for destroyers and smaller, "partly due to opportunity" `[AAS V]`; damaged aircraft took the nearest ship `[P9 III]`. |

### 4.5 The ship chosen

`tellOff` and `chooseShip` (carrier-battles `attack.ts` 357-389) stand: squadrons are told off for the ships worth
most, carriers first, and a pilot follows that 85 times in 100. Carriers first and transports next is what
`TARGET_VALUE` already says (12, 8 and 6 for carriers, 2 for a transport, 0.4 for a destroyer). Two things are added
for crash sections, both recorded:

- a section whose part was harried by fighters (`MetLevel.harried`) goes for the nearest ship afloat;
- in the lot of `chooseShip`, a ship on fire (any compartment's `fire` over 0.3) counts `BURNING_DRAWS` times her
  worth.

`BURNING_DRAWS` 1.5: judgement, for "a ship, once hit, is likely to be singled out" `[P9 III]`.

### 4.6 The run, and the helm

`ATTACK_KINDS` gains `'crash'`, first in name order. `weaponOf` (carrier-battles `height.ts` 43) takes whether the
part is special, and gives `crash` for one whatever its aircraft's role. `planSections` (`attack.ts` 316) makes one
section for each aircraft of a kamikaze part (`count: 1`), fighters included. `RELEASE.crash` is `{ first: 90, apart:
15 }` (judgement: "planes commenced individual attacks", `[P9 V]`). Each section's `from` is the flight's bearing of
approach turned by up to `CRASH_SPREAD_DEGREES` either way, by lot.

A section is committed (`section.commit`, as dive and torpedo sections are in `strike.ts`, 188) `CRASH_RUN_SECONDS`
before its `at`: 40 for a high one, which is carrier-battles' `PUSH_OVER_SECONDS`, and 60 for a low one, which is its
`TORPEDO_RUN_IN_SECONDS`. From then the ship's side sees it coming and the helm answers. Its dive is `diveDegrees`:
for a high section a roll between 20 and 45, for a low one between 5 and 10 `[P9 III]`; for an Ohka 4.3's.

At `at`, `runCrash(state, world, raid, section, targets, harried, weather)` in `crash.ts`, called from `runSection`
for the kind `crash`, does three things in order: the guns (4.7); if it was not stopped, the pilot's aim; then what
it struck (4.8).

**The aim.** An aircraft is steered until it strikes, so there is no chance to hit: there is where it comes down,
and whether her hull is there, exactly as carrier-battles' bombs fall (`drop.ts` 77-102).

- Its mark is where she will be at `at` if she holds on as she was `CRASH_LAG_SECONDS` before:
  `sightOn(state, battle, CRASH_LAG_SECONDS)`. `sightOn` gains the lag as a parameter (it is `BOMB_LAG_SECONDS`, 8,
  for a bomb) and keeps its `LEAD_ERROR`. A ship lying still gives no error; one at 30 knots, some 9 metres along
  her track.
- It comes down about that mark with a spread, in metres, across its line of `across = σ` and along it of
  `along = σ × (diveDegrees < 15 ? LEVEL_STEADY : 1) / sin(diveDegrees)`, each times `bellRoll`, where
  `σ = CRASH_SIGMA_M × max(1, knots / CRASH_STIFF_KNOTS) / sqrt(max(0.05, steady))`. `knots` is the aircraft's
  `maxKnots` (an Ohka's is its dive speed). `steady` is `EXPERIENCE_FACTOR` of its crew, times 0.85 if harried,
  times the dive bomber's term for cloud (`1 − 0.4 × cloud × 0.6`), as `runSection` works out `spoiled` now, less
  its term for fire, which 4.7 replaces.
- That gives a point P on the water. Below her upper works it has been flying over the last `C = H / tan(diveDegrees)`
  metres of its path, `H = clamp(beamM × UPPERWORKS_SHARE, 6, 18)`. He aims at her upper works, not her waterline:
  the middle of his spread lies `C / 2` beyond the mark along his line. If the stretch of its path of length `C`
  ending at P crosses her hull (her `lengthM` by `beamM`, in the frame of `onHull`), it strikes her where it first
  meets it: on her `deck` if P itself is on her hull, else her `side`. `along` for the damage is that place as a
  share of her length. Else, if P is within `CRASH_NEAR_M` of her hull, or the start of that stretch is (it passed
  that low over her), it is a near miss. Else it missed.

So the helm's worth comes out of the geometry and the guns, not out of dodging. A ship beam-on to a diver shows him
her beam's width in the line of his dive, where his error is largest, and her whole length across it; she also
brings most guns to bear (4.7). A ship end-on to a low flyer shows him her beam's width across his line.

**The captain's helm** (`helm.ts`, `helmUnderAttack`), for a ship the player does not conn: after torpedoes in the
water and torpedo planes coming in, and before dive bombers, for the earliest crash section committed on her:

- a high one (`diveDegrees ≥ 15`): the heading that puts its `from` on her beam, by the smaller turn `[P9 VII]`;
- a low one: the heading that puts its `from` right ahead or right astern, by the smaller turn (the geometry; and
  3.5's study, from memory);
- full speed either way.

The player at the conn steers as he likes with `SetHelm`, and the same geometry answers him.

| Constant | Value | From |
| --- | --- | --- |
| `CRASH_SPREAD_DEGREES` | 60 | Judgement: from several bearings `[P9 III]`. |
| `CRASH_LAG_SECONDS` | 3 | Judgement: what a pilot and stiff controls take to answer. |
| `CRASH_SIGMA_M` | 8 | Judgement, set once by 4.14's arithmetic: with no guns a trained crew strikes a fleet carrier 86 times in 100 (`[P9 I]`'s "virtually 100 percent" was said of any ship) and a destroyer about half the time. |
| `CRASH_STIFF_KNOTS` | 250 | Judgement: Japanese aircraft "extremely stiff on the controls at high speeds" `[P9 VII]`; an Ohka "very difficult to maneuver" `[AAS V]`. |
| `LEVEL_STEADY` | 0.5 | Judgement: height is held more nearly flying level over the sea than a dive's angle is. |
| `UPPERWORKS_SHARE` | 0.6 | Judgement: 7 metres for a destroyer, 12 for an escort carrier, 17 for a fleet carrier. The data has no heights. |
| `CRASH_NEAR_M` | 10 | Judgement; a bomb's is 15 (`drop.ts`). |

### 4.7 The guns

The lumped fire of `runSection` can't serve here (section 2). For a crash section the guns are counted by the rounds
they fire at it while it is in their reach, and by the rounds the record says it took to stop one. This is used for
crash sections only. For three dive bombers on a carrier it gives about what the lumped fire gives (4.14), so the two
do not quarrel. Ordinary attacks keep carrier-battles' fire untouched.

**Classes**, by calibre, of a ship's batteries with `antiAircraft` and of her main guns as `flakOf` counts them:

| Class | Calibre | Opens at (yards) | Stops firing at | Rounds to stop one |
| --- | --- | --- | --- | --- |
| `heavy` | 100 mm and over | 10,000 | 1,000 | 1,162 time-fuzed, 310 proximity-fuzed |
| `threeInch` | 75 to under 100 mm | 6,000 | 800 | 710 |
| `medium` | 27 to under 75 mm | 4,000 | 0 | 2,272 |
| `close` | 19 to under 27 mm | 2,500 | 0 | 8,972 |
| `machineGun` | under 19 mm | 1,000 | 0 | 28,069 |

The rounds are `[P9 II]`'s for kamikaze actions from October 1944 to January 1945. The opening ranges: 10,000 yards
`[P9 IV]`; 4,000 and 2,500, Lunga Point's `[P9 V]`; 6,000, 1,000 and the inner limits, judgement (a proximity fuze
armed at 500 yards, `[AAS IV]`). Heavy guns fire `VT_SHARE` of their rounds proximity-fuzed where and when `flakOf`
gives them the fuze (ships of the US Navy from `PROXIMITY_FUZE_FROM`, 5 January 1943; the test is lifted out of
`flakOf` to be shared), and none otherwise. `flakOf`'s factors for Japanese guns are not carried over: no crash
section is flown at a Japanese ship, and the rounds recorded are American.

**Rounds.** A gun can't fire the same round at two aircraft, so rounds are counted second by second. For each ship
that fires at it, each class, and each second of its `window`:

`rounds = Σ over the window's seconds of (barrels bearing × roundsPerMinute / 60 × support / sharing)`

- The `window` of a class is the seconds the aircraft is between the range at which the class opens and the range
  at which it stops firing, at `v` yards a second (`knots × 0.5626`), counted back from its `at`. Ranges are from
  the ship it is flown at. `opens` is the class's range, or less if she saw it late: a raid not `detected` before it
  reached the force is first seen at its commit, and fire opens `REACT_SECONDS` after, at the range it has then.
- `barrels bearing`: a battery placed on the `centreline` bears whole if the aircraft's `from` is more than
  `END_ON_DEGREES` off her bow and her stern at `at`, else half; one on the `sides` bears half. Her main guns
  have no `placing` and count as on the centreline.
- `support`: 1 for the ship attacked; for another ship of the force `neighbourShare(yards between them)`
  (carrier-battles `attack.ts` 465: 0.3 within 2,500 yards, nothing at 5,000) for all her classes, which is
  `[AAS VI]`'s third.
- `sharing`, for that ship's class in that second: the number of aircraft she is then firing at with it. She fires
  at those coming at herself that are in the class's window that second; only if there are none, at those coming at
  ships she supports. An aircraft of a section of another kind (a dive bomber, a torpedo plane) counts as in every
  class's window from its section's commit to its `at`. Sections yet to come are counted from their planned `at`:
  everything needed is in the attacks' sections.

For one aircraft alone this is `barrels bearing × roundsPerMinute / 60 × seconds`, with
`seconds = (opens − stops) / v`.

**Stopped or not.** `E = Σ rounds / rounds to stop one` over ships and classes. It is stopped with the chance
`1 − exp(−E)`. No cap, no swing by a roll, no term for the type's armour: the record's rounds are for the aircraft
Japan sent.

**Where.** The class that stopped it is picked by lot, by its share of `E`. If `heavy` or `threeInch`: at a range
between where it opened and where it stops firing, by lot; it is destroyed there, clear of her. If `medium`, `close`
or `machineGun`: at a range `r` by lot weighted as `1 / max(r, SURE_YARDS)²` between nothing and where it opened
(the chance of a hit rises as the square of the nearness, until every round hits). With `a = SURE_YARDS`, `R` the
opening range, `W = 2/a − 1/R` and `u` a roll: if `u × W < 1/a` then `r = u × W × a²`, else
`r = 1 / (2/a − u × W)`.

**The wreck.** Shot out of control at `r` it flies or falls on. It comes down about the pilot's mark with a spread
both ways of `WRECK_SPREAD × r` (in metres), and what it meets is tested as in 4.6. One stopped a mile off falls
clear; one stopped at 100 yards mostly strikes her or falls close aboard. This is where the record's damaging near
misses come from, and why "the plane has to be disintegrated".

| Constant | Value | From |
| --- | --- | --- |
| `VT_SHARE` | 0.3 | 25 in 100 of 5-inch rounds in 1943, 31 in 1944, 41 in 1945 `[AAS II]`. |
| `REACT_SECONDS` | 5 | Judgement. |
| `END_ON_DEGREES` | 30 | Judgement. |
| `SURE_YARDS` | 300 | Judgement, from the many kills recorded at 20 to 100 yards (3.4). |
| `WRECK_SPREAD` | 0.3 | Judgement, checked once against the record: of those that did not strike, 28 in 100 still did damage close aboard (53 of 191, `[P9 II]`); 4.14 gives 25 for a destroyer in company (18 of 73). |

### 4.8 What a crash does

`applyCrash(context, ship, hit)` is new in `src/sim/combat/damage.ts`, beside `applyBombHit`, and is made of what is
there.

```ts
export interface CrashHit {
  /** The aircraft as it strikes: its weight in kilograms without its bomb, and its speed. */
  weightKg: number
  knots: number
  /** Petrol still in its tanks, in kilograms. */
  fuelKg: number
  /** Its bomb or warhead, if it brought one. */
  bombKg?: number
  /** A warhead whose fuze needs armour to fire it (the Ohka's). */
  delayed?: boolean
  /** The angle it came down at, from level. */
  diveDegrees: number
  /** Where along her length, 0 at the bow and 1 at the stern; whether it came down on her deck or flew into her side; and which side. */
  along: number
  onto: 'deck' | 'side'
  from: 'port' | 'starboard'
  /** As `BombHit.aircraft`: what there was to burn where it struck. */
  aircraft: number
}
```

1. **The airframe.** `weightKg` is the type's `loadedKg` less the petrol burnt on the way. Its energy is
   `½ × weightKg × (knots × 0.5144)²` joules. `burst` in the deck compartment where it struck, with a charge of
   `min(25, energy / 4.184e6 × CRASH_WORK_SHARE)` kilograms. A fighter of 2,700 kg at 305 knots is 33 megajoules, a
   charge of 4; a twin-engined bomber of 10,000 kg at 240 knots, 76 and 9; an Ohka less its warhead at 500 knots, 31
   and 3.7. (A 250 kg bomb's is 11.) On a carrier whose `armour.flightDeck` is
   under `AIRFRAME_HOLES_MM` it holes the flight deck as a bomb does (`deckOutUntil`); on a thicker one it does not.
2. **The petrol.** Fire in that compartment rises by `min(PETROL_MOST, fuelKg / PETROL_FIRE_KG) × (1 − burnt)`; where
   the flight deck was holed, in the hangar compartment of that section too. `fuelKg` is the type's `fuelKg` times
   `max(0.2, 1 − miles flown / rangeNmi)`.
3. **The bomb**, if it brought one.
   - `onto: 'deck'`: `applyBombHit` with `level: false`, its penetration times `min(1, sin(diveDegrees) / sin(60°))`:
     a bomb let go in a dive falls steeply, one carried in strikes at the aircraft's angle. (`bombPenetrationMm`
     gains the factor as a parameter.) An armoured flight deck stops it as it stops a bomb.
   - `onto: 'side'`: it bursts where it struck, `burst` in the deck compartment with the bomb's charge as
     `applyBombHit` reckons it; and, for a low one (`diveDegrees < 15`), her side is opened as a near miss of that
     bomb opens it (`applyNearMiss`).
   - `delayed`, and her deck armour where it struck is nothing: with the chance `THROUGH` it goes through her without
     bursting (a breach of `THROUGH_BREACH_M2` in the wing compartment on the far side; `[WK Ohka]`, Stanly); else
     it bursts inside her hull, which is `applyTorpedoHit` at that place with a warhead of `bombKg × 0.3`, the
     filling `applyBombHit` takes a bomb to have.
4. **What burns aboard.** As `runSection`'s `hit` does for a bomb on a carrier: `fireLoad` gives `aircraft`, and
   `wreckAboard(state, shipId, 0.25)`.

A **near miss** by a crashing aircraft: `applyNearMiss` with its bomb if it had one, and fire in the deck compartment
abreast of it up by `SPLASH_FIRE`.

| Constant | Value | From |
| --- | --- | --- |
| `CRASH_WORK_SHARE` | 0.5 | Judgement: half its energy does what a burster does; the rest tears the aircraft apart. |
| `AIRFRAME_HOLES_MM` | 25 | Judgement. Formidable's 76 mm deck was dented, not holed `[WK Kamikaze]`. |
| `PETROL_FIRE_KG`, `PETROL_MOST` | 1,000, 0.6 | Judgement: 400 kg of petrol feeds a fire about as a 250 kg bomb's burst does (`burst` adds 0.46 times the compartment's flammability for it). |
| `THROUGH`, `THROUGH_BREACH_M2` | 0.4, 0.3 | Of four Ohka hits one or two went through without bursting `[WK Ohka]`; the breach is judgement. |
| `SPLASH_FIRE` | 0.05 | What a bomb bursting on an armoured deck adds (`damage.ts` 451). |

Whether ships sink as they did is the damage model's to say. The record to hold it to is in section 9. Nothing here
makes a ship sink or float.

### 4.9 Reports, claims, and what each side knows

- `SectionRun` gains `crashed` (aircraft that struck her). `downed` counts those stopped that fell clear,
  `nearMisses` those that fell close aboard, stopped or not. `AttackResult.hit` gains `crashes`, and `suffered()`
  says "St. Lo struck by 1 aircraft".
- **The side attacked** gets its `airAttack` message as now. The first time a crash section strikes or closely
  misses one of its ships, `special.met` is set and the message ends: "At least one aircraft was flown at a ship deliberately, the first kamikaze attack." From
  then its reports call them "kamikazes". Its view (`view.ts`) shows crash sections coming, as it shows
  other sections, and nothing of Japan's standing: not whether it is proposed, authorised or refused.
- **Japan's side** gets `strikeAttacked` when the escorts or the carrier aircraft turn for home: "Kamikaze attack:
  5 aircraft went in; the escort claims 3 ships struck." What is claimed is every aircraft that struck or fell
  close aboard, and `CLAIMED_STOPPED` of those shot down inside 1,000 yards, which looked like hits from above. A
  flight with no escort and no carrier aircraft left reports nothing: "None returned to report." The staff, and the
  player, know only the claims: the ledger's `claimed`.
- The ledger (4.12) counts for each side only what that side knows.

`CLAIMED_STOPPED` 0.5: judgement. The record: 81 ships claimed sunk and 195 damaged, against 46 and about 300
`[WK Kamikaze, AAS II]`.

### 4.10 The Allied answers

They come by having met it, not by the calendar: `src/data/specialDefence/` has entries for a navy by `afterDays`,
the days since `special.met`. The entry in force is the one with the most `afterDays` not over the days gone. Before
`met` there is none. With history's first attacks (21 to 25 October 1944) the entries fall on history's dates
(section 5). What an entry sets is used by the Allied staff only. An Allied player has every one of these powers
already, or is given it here, and uses them or not as he sees fit.

- **Fighters over the ships.** Where `keepPatrols` (`air/staff.ts`) sets a home's patrol, with an entry in force and
  an enemy airfield within `CAP_THREAT_NMI`: at least `patrol.share` of the fighters ready there, at `patrol.capFt`,
  with `patrol.lowShare` of them low (carrier-battles' `AirOrder.capFt` and `lowCap`).
- **Fighters over his airfields** (`blanket: true`). `OrderBaseAttack` gains the target `what: 'patrol'`, in name
  order between `locks` and `ships`: fighters fly to an enemy airfield and stand over it while their fuel lasts.
  A flight that takes off from that field while they are there is met by them as it forms up (`intercept`, with the
  standing fighters as the patrol, the flight warned and all of it at their height or under); so is one landing
  there. With an entry whose `blanket` is true, a staff-run carrier force within its fighters' radius of an enemy
  airfield that is within `BLANKET_NMI` of ships of its own side keeps `blanket.share` of its fighters not on patrol
  over that airfield by day, in reliefs, and goes on bombing the field daily as `runHome` does now.
- **Pickets.** `src/sim/ai/pickets.ts`, once a day for a staff-run side with an entry that has `pickets`:
  - `pickets.force`: a task force with a carrier and at least `ships + 4` destroyers, within `PICKET_THREAT_NMI` of
    an enemy airfield, detaches `ships` destroyers as a task force of their own that keeps station `nmi` from it on
    the bearing of the nearest such airfield. It rejoins when no airfield is that near, or when it is short of fuel.
  - `pickets.landing`: where the side's troops are ashore at a base and ships of its side lie off it, for each
    enemy airfield within `PICKET_THREAT_NMI`, nearest first and `stations` at most: `ships` destroyers from the
    forces lying there, as a task force on a station `nmi` from the base on that airfield's bearing.
  A picket is an ordinary task force. It is where a raid from that airfield first meets ships (4.4), it fights with
  its own guns and few neighbours (4.7), and a patrol can be kept over it. What its radar and its fighter director
  add is the intelligence design's.
- **Guns.** More 40 mm, twin 20 mm and the 1945 destroyer fit are refits in the ships' data, taken in hand as
  refits are now (`logistics/refit.ts`). Section 5 lists the classes to add. No code.

`BLANKET_NMI` 350, `PICKET_THREAT_NMI` 400: judgement (Kyushu's fields are 357 miles from Okinawa on this chart).

### 4.11 Strain and morale

The game has one such number, an admiral's strain (`unit/admiral.ts`), and no morale or fatigue of crews. This design
adds no new number.

- An air attack counts for an admiral as a surface action does: on a day when a ship of the force he is with is
  struck or closely missed from the air, by any kind of attack, `STRAIN_OF_ACTION` (0.03) once, by his nerve, as
  `actionGoesOn` adds it (706-716). His flagship struck: the same again. This is for every air attack, not for this
  kind alone, and it changes the carrier battles' admirals too. Mitscher's flagship was struck off Okinawa, and
  his next three days later `[WK Kamikaze]`.
- Ships lost add strain as they do now (`STRAIN_OF_LOSS`).
- Nothing is added for the Japanese admirals who order it, and nothing for the crews on either side: the game has no
  model to put it in, and a number invented for this alone would be a fudge.

### 4.12 Score, and the ledger

The score's formula is not changed (the user's call 3). `special.ledger` is kept as flights end:

- `sorties`: kamikazes that left; `returned`: those that landed again; `expended`: those that went in on
  ships; `crashed`, `nearMisses`, `sunk`: what they did, known to the side attacked; `claimed`: what Japan believes.
- `view.ts` gives Japan `sorties`, `returned`, `expended` and `claimed`; the Allies `crashed`, `nearMisses`, `sunk`
  and their own count of kamikazes shot down. The War panel (`src/ui/war/WarPanel.tsx`) shows a side its own
  once there is anything to show; the dialog at the war's end (`WarEndDialog.tsx`) shows both, and history's beside
  them: 2,550 missions and 475 that did damage `[SBS]`; 314 hits, 160 damaging near misses and 46 ships sunk
  `[AAS II]`; 2,525 naval and 1,387 army airmen `[WK Kamikaze]`.

### 4.13 Interface

New controls follow `doc/interface.md`. The mockups were approved on 25 December 2026 (section 1) and it is built.

- **The proposal** is an alert card of a new kind, "Kamikaze attacks proposed" (`specialAttackProposed`, in
  `MESSAGE_KINDS` between `signalsIntelligence` and `squadronReequipped`), which pauses as first installed. It gives
  the three reasons with their figures in one sentence each, and two buttons of one size: "Authorise" and "Refuse".
  No picture, no flourish. It can't be dismissed unanswered: "Dismiss" is disabled on it, in its place.
- **Air operations**, for a home of the side that can come to it: one line under "Fighters aloft", its room kept
  from the war's first day: "Kamikaze attacks", then "Not proposed" (dimmed), or "Refused" with "Authorise", or
  "Authorised 20 October 1944" with "Withdraw". The buttons are one width.
- **Strike**: beside each squadron's count in the "Strike" box, a second count, "Kamikaze", disabled and dimmed until
  it is authorised and for types that can't be; and one switch for the flight, "High" or "Low", the same size either
  way. Where a kamikaze count is given the range shown is one way, and the box says so: "Kamikazes do not
  return."
- **The strike watch** (carrier-battles' `StrikeWatch`): a crash section is drawn as its own mark, and its result
  reads "struck her", "fell close aboard", "shot down".
- **Alert settings** gain the new kind. The log's sentences are those of 4.1 and 4.9.
- The Field Manual's pages are not touched by this build. What they should say is for the user and a later job.

### 4.14 What the arithmetic gives

Rough, to show the mechanisms land near the record before anything is built. The guns' figures are by hand; the rest
is the rules above with lots drawn 200,000 times in a throwaway script, not kept. A Zero at 305 knots is 172 yards a
second, warned of at 10,000 yards, in a 30-degree dive, one aircraft at a time, the ship beam-on.

**A Fletcher as the data has her** (five 5-inch on the centreline at 15 rounds a minute; ten 40 mm and seven 20 mm on
the sides, half bearing):

| Class | Barrels bearing | Seconds | Rounds | Stops |
| --- | --- | --- | --- | --- |
| heavy | 5 | 52 | 66 | 66 × (0.3 / 310 + 0.7 / 1,162) = 0.10 |
| medium | 5 | 23 | 233 | 0.10 |
| close | 3.5 | 15 | 213 | 0.02 |

`E` = 0.23: alone she stops 20 in 100. With four ships in support at 0.3 each, `E` = 0.50 and 40 in 100. An Essex as
the data has her (ten 5-inch bearing, sixteen 40 mm, twenty-three 20 mm) has `E` = 0.69, and with four
destroyers of her screen 0.97: 62 in 100. A destroyer of the 1945 fit (six 5-inch, sixteen 40 mm, twenty 20 mm) has
`E` = 0.36.

**The pilot, with no guns.** A green crew at 305 knots: `σ` = 8 × 1.22 × 1.2 = 11.7 metres, and 23 along the line of
a 30-degree dive.

| | Struck | Close aboard | Clear |
| --- | --- | --- | --- |
| Destroyer, green crew | 40 | 26 | 34 |
| Destroyer, trained crew | 47 | 28 | 26 |
| Escort carrier, green crew | 61 | 19 | 20 |
| Fleet carrier, green crew | 78 | 12 | 10 |
| Fleet carrier, trained crew | 86 | 10 | 5 |
| Destroyer, a low run at 7 degrees, beam-on | 54 | 12 | 35 |
| Destroyer, a low run at 7 degrees, end-on | 39 | 17 | 45 |
| Destroyer, an Ohka at 500 knots, green pilot | 25 | 19 | 57 |

So the helm's rule against a low run is worth about a quarter of his hits. Against a diver, beam-on and end-on come
out alike for his aim (40 and 39), and beam-on brings her centreline guns to bear whole.

**Wrecks.** Of those the automatic weapons stop, half are stopped inside 300 yards. Of all they stop on a destroyer,
18 in 100 still strike her and 9 fall close aboard.

**Shared guns.** Five aircraft 15 seconds apart on that Fletcher alone: the middle one's `E` is 0.12, not 0.23 (the
5-inch are shared among three or four at a time, the 40 mm between two for part of its run, the 20 mm not at all).

**Together**, of 100 that reach the guns:

| Case | Stopped | Struck | Close aboard | Clear | The record (struck, close, clear) |
| --- | --- | --- | --- | --- | --- |
| Destroyer with four in support, 1944 fit, green crews | 40 | 28 | 18 | 55 | destroyers, October to January: 30, 17, 53 `[P9 II]` |
| Destroyer alone | 20 | 34 | 22 | 45 | |
| Destroyer alone, three coming at the same moment | 7 | 37 | 24 | 38 | |
| Escort carrier with four destroyers in support, green crews | 41 | 46 | 14 | 40 | escort carriers: 40, 27, 33 `[P9 II]` |
| Fleet carrier with four destroyers in support, trained crews | 62 | 48 | 7 | 45 | Task Force 38 to January: 48, 7, 44 `[P9 V]`; February to April: 14 struck `[AAS VI]` |
| Merchant ship, one 3-inch and eight 20 mm | 5 | 53 | 21 | 27 | merchant ships: 66, 16, 19 `[P9 II]` |
| Destroyer of the 1945 fit with one other, green crews | 37 | 29 | 18 | 52 | Okinawa, all ships: 23, 12, 65 `[AAS V]` |
| The same alone against a 115-knot trainer | 61 | 25 | 14 | 60 | |

The Philippines come out near the record. Okinawa comes out high: 29 struck against 23. What the record names for
the difference (crews of less training than `green` can say, and the fire of a group co-ordinated) is not in the
model. That is to be measured and reported, not turned (sections 9 and 10).

**The two ways of counting guns.** Three dive bombers at 250 knots in a 40-second dive on that Essex alone, letting
go at 700 yards: by the rounds, 82 of 5-inch, 751 of 40 mm and 1,226 of 20 mm give 0.60 between the three, 18 in 100
each. Carrier-battles' lumped fire (51.5 for her) gives `1 − exp(−51.5 / 400)` times an unarmoured type's fragility
of 1.27: 15 in 100.

**Of the sorties flown.** If rather under half reach the guns, as in the record, 100 sorties give about 14 that
strike and 8 that fall close aboard: 22 that do damage. The record is 18.6 `[SBS]`.

## 5. Data to add

Every entry names its sources, as the rule is; what is marked UNSURE here is entered so and listed in its notes.

**Schema** (`src/sim/data/schema.ts`; the kinds also in `GameData`, `assemble.ts`, `readData.ts`, `vite.config.ts`'s
`virtual:game-data`, and `doc/data/sources.md`):

- `aircraftSchema`: optional `specialBombKg` (the bomb hung on a fighter for kamikaze attacks), `loadedKg` (its weight
  fuelled and manned, without bombs or torpedo), `fuelKg` (the petrol it holds), and `carries` (the id of a
  `pilotedBomb` it carries).
  `AIRCRAFT_ROLES` gains `pilotedBomb`, between `levelBomber` and `torpedoBomber`.
- `airUnitSchema`: optional `special: true` (4.3).
- `CRAFT_KINDS` gains `explosiveMotorBoat`, after `barge`; `craftSchema` gains optional `chargeKg`.
- New kind `specialAttack`, a navy's practice by date, read as `practiceOf` reads `airPractice` (the latest entry on
  or before the day, else the earliest):

  ```ts
  export const specialAttackSchema = z.strictObject({
    navy,
    from: date,
    /** What was to be held at all costs: boxes on the chart, by name. A base inside any of them is inside the line. */
    line: z.array(z.strictObject({ name: z.string().min(1), south: z.number(), north: z.number(), west: z.number(), east: z.number() })).min(1),
    /** A flight: the most kamikazes in it, and the escorts sent with each. */
    flight: z.strictObject({ attackers: z.number().int().min(1), escortsPerAttacker: z.number().min(0) }),
    /** The heights flights go in at, in feet, and the share that go in high. */
    approach: z.strictObject({ highFt: z.number().positive(), lowFt: z.number().positive(), highShare: z.number().min(0).max(1) }),
    ...sourced,
  })
  ```

- New kind `specialDefence`, a navy's answers by the days since it first met kamikaze attacks. A navy with none goes
  by its side's largest navy's, as `practiceOf` does:

  ```ts
  export const specialDefenceSchema = z.strictObject({
    navy,
    /** Days since its ships were first struck that this comes into force. */
    afterDays: z.number().int().min(0),
    /** Fighters over the ships: the least share of those ready, their height in feet, and the share of them kept low. */
    patrol: z.strictObject({ share: z.number().min(0).max(1), capFt: z.number().positive(), lowShare: z.number().min(0).max(1) }),
    /** Destroyers on picket: with a carrier force, and round a landing. */
    pickets: z.strictObject({
      force: z.strictObject({ ships: z.number().int().min(1), nmi: z.number().positive() }).optional(),
      landing: z.strictObject({ stations: z.number().int().min(1), ships: z.number().int().min(1), nmi: z.number().positive() }).optional(),
    }).optional(),
    /** Fighters kept over the enemy's airfields by day: the share of those not on patrol. */
    blanket: z.strictObject({ share: z.number().min(0).max(1) }).optional(),
    ...sourced,
  })
  ```

**Entries.**

| File | What | Sources and doubts |
| --- | --- | --- |
| `specialAttack/japan-1944-10.json` | `from` 1944-10-19; `flight` 5 and 1; `approach` 23,000 feet, 200 feet, `highShare` 0.87; the line below. | Five led by Seki `[WK Kamikaze]`; two attackers and two escorts `[P9 III]`; 20,000 to 26,000 feet, and 87 in 100 high in October and November `[P9 III]`. "Very low" as 200 feet is judgement. |
| `specialAttack/japan-1944-12.json` | `from` 1944-12-01; `flight` 5 and 0.25; `highShare` 0.4; the same line. | December 10 high and 30 medium of 100, January 32 and 8 `[P9 III]`; 16 with 4 escorts on 5 January `[WK Lingayen]`. Nothing opened gives Okinawa's heights: it stands. |
| The line, in both | Philippines: 5.5 to 21 N, 119 to 127 E, and Palawan 8 to 12.5 N, 117 to 119.5 E. Formosa: 21.5 to 25.5 N, 119.5 to 122.5 E. Ryukyus: 24 to 30.5 N, 122.5 to 131.5 E. Home islands: 30.5 to 46 N, 128 to 146 E. Bonins: 23 to 28 N, 140 to 143 E. Kuriles: 43 to 51 N, 145.5 to 157 E. | The Sho plans `[WK Leyte Gulf]`. The home islands and the Bonins are judgement (3.1, from memory); Iwo Jima's attackers of 21 February 1945 are in `[P9 II]`. The builder lists in the notes every base that falls inside, and checks none of Borneo, Palau, the Marianas or Hong Kong does. |
| `specialDefence/unitedStates-000.json` | `afterDays` 0; `patrol` 0.33, 20,000 feet, 0.25 low. | Patrols raised and "maximum fighter cover" at once `[P9 I, VII]`; the height is judgement from the heights they came at. |
| `specialDefence/unitedStates-050.json` | `afterDays` 50; `patrol` 0.5, 20,000, 0.25; `pickets.force` 4 ships at 50 miles; `blanket` 0.5. | Mindoro, 15 December 1944, 51 days after 25 October; 50 miles `[WK Big blue blanket]`; a division of destroyers `[AAS III]`. The shares are judgement (8 raised to 12, `[P9 VII]`). |
| `specialDefence/unitedStates-150.json` | `afterDays` 150; as at 50, and `pickets.landing` 15 stations of 2 ships at 50 miles. | Okinawa, 26 March 1945, 152 days after; fifteen stations of one or two destroyers `[WK Radar picket]`. Their distance is judgement: nothing opened gives it. |
| `aircraft/mxy7-ohka-11.json` | Role `pilotedBomb`; crew 1; `maxKnots` 502, `cruiseKnots` 350; `rangeNmi` and `radiusNmi` 20; `bombs` 1,200 kg, one; `loadedKg` 940; `fuelKg` 0; `from` 1945-03-21. | `[WK Ohka]`: 930 km/h in its dive, 648 level, 37 km, 2,140 kg with its warhead. |
| `aircraft/g4m2e.json` | As `g4m2` with no bombs or torpedo, `carries: 'mxy7-ohka-11'`, `cruiseKnots` 150, `from` 1945-03-21. | `[WK Ohka]` for the type and date. The speed with its load is from memory, not opened: UNSURE. |
| `aircraft/a6m2.json`, `a6m5.json` | `specialBombKg` 250. | "A 250 kg bomb on a Zero" `[WK Kamikaze]`. |
| `aircraft/ki-43-ii.json`, `ki-84-ia.json` | `specialBombKg` 250. | "One bomb of 250 kg." for the fighter-bombers `[P9 III]`; which types, UNSURE. |
| Every Japanese type with bombs, and those four | `loadedKg`, `fuelKg`. | From the sources each entry already names. Where an entry has none, the code falls back on `DEFAULT_LOADED_KG` (2,700 with one engine, 10,000 with two) and `FUEL_SHARE` 0.15 of it: judgement. |
| `airUnits/721st-air-group.json` | `g4m2e`, 36, `kagoshima`, `from` 1945-03-21, `special: true`. | Eighteen flew on 21 March 1945 `[WK Ohka]`; its strength is UNSURE. Kanoya is not a base in the data: Kagoshima stands for it. |
| `craft/ijn-shinyo.json` | `explosiveMotorBoat`; 30 knots; `chargeKg` 300; crew 1; no guns. | `[WK Shinyo]`. Tons and endurance from memory: UNSURE. |
| `flotillas/japan-shinyo-…` | At `lingayen` and `manila` from 1944-12-01; at `nakagusuku-bay` and `takao` from 1945-02-01. | Where they attacked, and "around 400 ... to Okinawa and Formosa" `[WK Shinyo]`. Every count and date UNSURE. |

**Asked of the ships' and units' data** (not this build's to enter, but its benches and the Allied answers want them):

- classes for the fits of 1945, and the ships' `refits` lines that lead to them: an Essex with seventeen quadruple
  40 mm, and a destroyer with three quadruple and two twin 40 mm and ten twin 20 mm, a bank of tubes landed
  `[AAS IV]`;
- the air units of 1944 and 1945 at the fields that matter here: Luzon and the Visayas in October 1944, Formosa,
  and Kyushu in March 1945 (the 5th Air Fleet and the army's 6th Air Army, `[WK Kikusui]`). The data has 25 units
  dated 1944 or 1945;
- the Yokosuka K5Y trainer, which sank Callaghan on a picket station `[WK Kamikaze]`, and the Ki-51.

## 6. Seams, files and owners

| File | What this build does to it | Whose it is; what collides |
| --- | --- | --- |
| `src/sim/air/special.ts`, `crash.ts`, `src/sim/ai/pickets.ts` | New. | This build's. |
| `src/sim/air/types.ts` | `ATTACK_KINDS` gains `crash`; `FlightPart.special`; `SectionRun.crashed`. | Carrier-battles has rewritten this file: build after its merge. |
| `src/sim/air/attack.ts` | `RELEASE.crash`; `planSections` makes sections of one for kamikaze parts; `runSection` hands a crash section to `runCrash`; `chooseShip`'s two additions; `AttackResult.hit.crashes`, `suffered`. `flakOf` and the lumped fire are not touched. | Carrier-battles'. |
| `src/sim/air/height.ts` | `weaponOf` and `levelsOf` know kamikaze parts. | Carrier-battles'. |
| `src/sim/air/drop.ts` | `sightOn` takes its lag; `bellRoll` and `onHull` are used as they are. | Carrier-battles'. |
| `src/sim/air/helm.ts` | The rule for a crash section. | Carrier-battles'. |
| `src/sim/air/strike.ts`, `action.ts` | Commit of crash sections (`strike.ts` 188); the Ohka's release. | Carrier-battles'. |
| `src/sim/air/direction.ts` | Nothing. | The intelligence design's: see below. |
| `src/sim/air/flights.ts` | `strikeDays`; one-way reach; turning on the first ships met; a flight met over its own field by a patrol standing there. | Carrier-battles has changed it. |
| `src/sim/air/staff.ts` | Kamikaze flights and massed raids in `runHome`; `keepPatrols` by the answers; fighters over airfields. | Carrier-battles has changed it; the theatre staff design may. |
| `src/sim/combat/damage.ts` | `applyCrash`; `bombPenetrationMm`'s obliquity. | The damage design's, if it restructures the file: `applyCrash` is written only in terms of `burst`, `applyBombHit`, `applyNearMiss` and `applyTorpedoHit`, so it moves with them. |
| `src/sim/unit/admiral.ts` | Strain from air attack. | The fleet-level work has this file open. |
| `src/sim/ai/theatre.ts` | One call to `pickets.ts` from `dayOfTheatre`. | The theatre staff design's. |
| `src/sim/logistics/flotilla.ts` | Explosive boats. | Nobody else's that is known. |
| `src/sim/state.ts`, `command.ts`, `view.ts`, `step.ts`, `detect/messages.ts`, `data/schema.ts` | As 4.1, 4.9, 4.12 and section 5. `STATE_FORMAT` raised. | Lists in name order; every design adds to these. |
| `src/ui/panels/AirOperations.tsx`, `src/ui/shell/Alerts.tsx`, `AlertSettingsDialog.tsx`, `StrikeWatch.tsx`, `src/ui/war/WarPanel.tsx`, `WarEndDialog.tsx` | 4.12 and 4.13. | Carrier-battles has `AirOperations` and `StrikeWatch` open (uncommitted there on 22 December). |
| `doc/simulation/air.md`, `damage.md`, `doc/ai.md`, `doc/admirals.md`, `doc/interface.md`, `doc/data/sources.md`, `doc/build-order.md`, `doc/verification.md` | As built, at the end. | |

What is needed of the other designs, and what is left to them:

- **Carrier battles** (being built): everything in the table. Nothing is asked to change in it. Its section 5 names
  this seam, and this design takes it as offered.
- **Intelligence** (fighter direction, radar, picket stations' radar): that a patrol can be sent to a raid whose
  height the plot knows (`heightKnown`, `directed`); that a picket task force is a watcher that shares what it sees
  and can direct the fighters over it; what low flight, land behind the raid and a raid hidden among returning
  strikes do to warning `[P9 IV]`. This design gives it pickets as task forces in the right places, and reads only
  `flight.detected`. Until it is built, pickets warn as any ships with radar do now.
- **Theatre staff**: moving Japan's squadrons to the fields within reach of a landing, and what is held back for the
  home islands (over 5,000 aircraft were, `[SBS]`); that Allied landings keep ships lying off the beachhead for
  pickets to be drawn from; the call to `pickets.ts`; the one-way sortie of 7 April 1945 (Yamato's),
  if it is wanted.
- **Damage**: where `applyCrash` lives; that ships hit so are as long in dock as they were (`repairDays`,
  `logistics/supply.ts` 319-333, counts a crash as one bomb hit and whatever it wrecked); whether a ship past
  repair is a loss (`constructiveLoss` is in the data's fates and nowhere in the sim).
- **Submarines**: Kaiten, if wanted. This design offers the gate (`special.authorised`) and the record (3.7): a
  submarine carrying four to six, let go within 78 km of ships at anchor or under way, each a torpedo with a
  1,550 kg warhead that seldom found its mark.
- **Bases**: airfields' own guns and repair; the fields that are not in the data (Kanoya, Chiran, Mabalacat).
- **Fleet level**: nothing beyond the strain of 4.11.

## 7. Build steps

Each leaves the game playable and has its tests (section 8). After the merge of carrier-battles.

1. **Data and state.** Section 5's schema and entries (not those asked of other jobs); `SimState.special` and
   `strikeDays`; `STATE_FORMAT`; `strikeDays` written as flights end. Nothing behaves differently yet.
2. **Standing.** `dayOfSpecialAttack`, the three conditions, the proposal, `SetSpecialAttack`, the message; the view
   gives Japan its standing and the Allies nothing. The staff's side authorises; nothing flies yet.
3. **The run.** `crash` as a kind; kamikaze parts by command; sections of one; commit; the aim; the guns; wrecks;
   `applyCrash`; reports and `special.met`; the ledger. The benches `taffy-3` and `ormoc-bay` (section 9). A player
   can now order it through the command; the staff does not yet.
4. **Helm, the ship chosen, the first ships met.** 4.4 to 4.6's rules.
5. **The staff's single flights**, one-way reach, turning back.
6. **Massed raids.** The bench `kikusui-1`.
7. **Interface.** After a mockup round with the user: the proposal card, the line and counts in Air operations, the
   strike watch's marks, the alert kind, the summary's lines.
8. **The Ohka.** The role, the two aircraft, the unit, release. The bench `ohka-12-april`.
9. **The Allied answers.** `specialDefence`; patrols by it; `OrderBaseAttack`'s `patrol` and the staff's use of it;
   `pickets.ts`.
10. **Strain** from air attack.
11. **Explosive boats.**
12. **Documents as built**, and the measurements of section 9 when there is power for them.

Steps 8, 10 and 11 hang on nothing after 3 and can go in any order. Step 9's pickets wait on the theatre staff's
landings if those are being rebuilt.

## 8. Tests

Unit tests beside each file (`special.test.ts`, `crash.test.ts`, and additions to the tests that are there). Data
tests check a rule every entry must follow, never a list.

- **Data.** Every `specialAttack` entry's boxes are well formed and its line contains at least one base; `leyte`,
  `lingayen`, `mindoro`, `naha`, `takao`, `kagoshima` and `iwo-jima` are inside Japan's line and `palau`, `saipan`,
  `ulithi`, `truk`, `rabaul` and `singapore` outside. `specialDefence` entries of a navy have distinct `afterDays`.
  An aircraft that `carries` names a `pilotedBomb`. A craft has `chargeKg` if and only if it is an
  `explosiveMotorBoat`.
- **Standing.** With synthetic states: no proposal while any one condition fails (each in turn); proposal on the day
  the third comes true; never for a side whose navy has no `specialAttack` entry; the staff's side authorises the
  same day; the player's side is asked and nothing is formed until `SetSpecialAttack`; `false` sets `askAgain`, and
  the staff asks again only for another base and after it; the command is refused before a proposal. Nothing in the
  rule reads `state.time` except through `LOOK_BACK_DAYS` and `askAgain` (a test runs the same state in 1943 and
  1945 and gets the same answer).
- **Orders.** `OrderStrike` with a kamikaze part is refused unless authorised, and for a type that can't be flown so;
  a kamikaze part can be sent past its radius and not past `ONE_WAY_SHARE` of its range.
- **The run.** A crash section's aircraft is always lost, whatever it does. With every gun taken off the target: a
  trained crew strikes a 266-metre carrier in 80 to 92 of 100 and a 115-metre destroyer in 40 to 55; a ship lying
  still is struck more often than the same ship at 30 knots end-on; an aircraft at 500 knots strikes less often
  than one at 300.
- **The guns.** By hand for one ship: the rounds of each class for 4.14's Fletcher are 66, 233 and 213 within one,
  and `E` 0.23 within 0.01; before `PROXIMITY_FUZE_FROM` her heavy guns' stops are 0.06; a raid first seen at its
  commit gets fewer heavy rounds; three aircraft with the same `at` get a third each; of two 15 seconds apart each
  gets less than one alone and more than half (0.18 against 0.23 for the first); a neighbour at 2,000 yards adds
  0.3 of her own and one at 5,000 nothing; a neighbour with an aircraft in her own window adds nothing that second.
  No side, date or bench appears in `crash.ts` except `PROXIMITY_FUZE_FROM` through `flakOf`'s rule.
- **Wrecks.** One stopped by heavy guns never strikes; of those stopped by automatic weapons on a destroyer, 12 to
  24 in 100 strike her and 5 to 14 fall close aboard, over 2,000 draws.
- **Damage.** `applyCrash` on an armoured flight deck (76 mm) does not put the deck out; on an unarmoured one it
  does; a Zero with 400 kg of petrol raises the fire in its compartment by 0.4; a low crash into the side opens the
  wing compartment; a `delayed` warhead into an unarmoured hull either goes through or does what a torpedo of 360 kg
  does there; `bombPenetrationMm` at 30 degrees is 0.58 of its value in a dive.
- **Helm.** A ship not conned turns a high crash section onto her beam and a low one onto her bow or stern, and a
  conned ship is left alone.
- **The staff.** With kamikaze attacks authorised and green squadrons at a home, a contact in reach draws flights of
  no more than `flight.attackers` with escorts; trained squadrons still strike in the ordinary way; no kamikaze
  flies before authorisation; a massed raid goes on the day `MASS_LEAST` are ready and not before, and after
  `MASS_WAIT_DAYS` with fewer.
- **The answers.** No `specialDefence` entry is in force before `special.met`; the entry at 50 days brings pickets
  and fighters over airfields; a flight taking off under standing fighters is met.
- **Reports.** The side attacked is never told Japan's standing; Japan's `claimed` is at least what struck; a flight
  with nothing left to come home reports nothing.
- **Strain.** An admiral whose force is struck from the air gains `STRAIN_OF_ACTION` once that day.
- **End to end, short** (one process, under a minute each): the benches of section 9 at 5 seeds stay inside their
  brackets.

## 9. What to measure, and the ranges to expect

Benches are added to `src/sim/air/airBench.ts` (`doc/verification.md`, "Air benches as run"), each the recorded
forces of a day with the staff left to fly it. Tests hold each to the broad bracket. A result outside one is
reported with its cause looked for in the mechanism. No constant is turned to bring it in.

| Bench | The day | Recorded | Bracket for the test |
| --- | --- | --- | --- |
| `taffy-3` | 25 October 1944: five kamikaze Zeros and their escort from the Philippines against six escort carriers and their screen, with few fighters up. | Of the five, one burst on Kitkun Bay's catwalk, two were shot down, one sank St. Lo `[WK Kamikaze]`. That day 14 attacked, 12 of them at escort carriers `[P9 V]`. | Of those that reach the guns, 25 to 60 in 100 strike; an escort carrier is lost in 10 to 50 of 100 seeds. |
| `ormoc-bay` | 7 December 1944: 45 to 50 aircraft over nine hours against thirteen destroyers and their convoy, under army fighters. | 12 to 16 lost to fighters, 14 to 18 to the guns; eight struck six ships; two sunk `[P9 V]`. | 5 to 14 strike; 1 to 5 ships sunk or abandoned. |
| `kikusui-1` | 6 April 1945: 297 kamikazes and 227 other aircraft from Kyushu against the pickets and the ships off Okinawa, with Task Force 58's fighters. | April in all: 354 tried, 87 struck (25%), 62 fell close aboard; on the day two picket destroyers and four other ships sunk `[AAS II, WK Kikusui]`. | 35 to 60 in 100 of the kamikazes reach the guns; of those 18 to 35 strike and 10 to 25 fall close aboard; destroyers and smaller are 65 to 95 in 100 of the ships gone for. |
| `ohka-12-april` | 12 April 1945: nine carriers with Ohkas, among other raids. | Of 74 flown in the campaign 13 attacked, 4 struck, 1 fell close aboard `[WK Ohka, AAS III]`. | 5 to 35 in 100 of the Ohkas are released at ships; of those 15 to 45 strike. |

To measure when there is power, each on the built tree, and the results written into `doc/verification.md`:

- `node scripts/airBench.ts taffy-3 200`, `node scripts/airBench.ts ormoc-bay 200`,
  `node scripts/airBench.ts kikusui-1 200`, `node scripts/airBench.ts ohka-12-april 200`: the brackets above, and
  beside them the split of stops by class (the record: 5-inch 19 in 100, 3-inch 3, 40 mm 50, 20 mm 27, `[P9 II]`;
  expect the 5-inch nearer 30 where raids are warned of), and of those stopped the share that still did damage (the
  record 28).
- The four carrier benches that exist (`node scripts/airBench.ts coral-sea 200` and the others): unchanged to the
  aircraft, since nothing of theirs is touched. This is a check that it wasn't.
- `npm run headless`, with its printout given the day kamikaze attacks were proposed, the three figures that day, and
  the ledger at the war's end, over ten seeds with both sides the staff's. Expect the proposal between mid 1944 and
  early 1945 where the war has run near history's course, and none where Japan still holds the Philippines
  unlanded-on at the end. Of the sorties, 12 to 25 in 100 doing damage (the record 18.6); ships sunk by them 20 to
  90 (the record about 46), the bulk destroyers and smaller, nothing larger than an escort carrier in most seeds;
  kamikazes 20 to 45 in 100 of those reaching the guns once it has begun. A proposal before 1944, or a fleet
  carrier sunk by them in more than a seed or two in ten, is a finding to report with its cause.
- Whether Okinawa's lower rate (23 struck in 100 against 32) appears at all once the ships' 1945 fits are in the
  data. 4.14 says it will appear only in part.

## 10. What not to do

- No chance to hit for a crash, by ship type or by date. The aim, the guns and the hull decide.
- No multiplier for a side, a date or a bench, anywhere. The dates in this design are the practice entries' `from`
  (how flights went in), an air unit's and a flotilla's arrival, and `PROXIMITY_FUZE_FROM`, which is there already.
- No date in the rule for whether Japan comes to it, unless the user's answer to call 1 says so; and then one date,
  in the `specialAttack` data, not in code.
- No judgement constant turned until a bench comes right. Each is set here with its reason. If one is wrong, say
  why and what the record says, and put the change to the user.
- Do not touch carrier-battles' fire for ordinary attacks (`flakOf`, `fire / 400`), nor its benches' brackets.
- Do not make the player's decision for him, time it out, or bring it back sooner than 4.1 says. Do not reward or
  punish it.
- Do not show the Allied side Japan's standing, or Japan's side what its aircraft truly struck.
- No invented names of pilots or units, no slogans, poems or portraits, no sound or picture that makes a show of
  it. Reports are counts and ships' names.
- No new number for morale, fear or fatigue.
- No change to the score's formula.
- Do not enter a figure as sourced that this document marks UNSURE or from memory; enter it UNSURE.
- Do not touch the Field Manual's pages.

## 11. What stays unbuilt

- Kaiten (the submarine design), the Kairyu and Koryu midget submarines, the Fukuryu divers, the Ki-115 and the
  later Ohkas, none of which saw action or more than a little.
- Ramming of B-29s; the one-way surface sortie of April 1945 (the theatre staff's, if wanted); the attacks on the
  Red Army in August 1945.
- Kamikaze attacks by night and at dusk as a thing of their own: flights go by day. The record has many at dusk.
- What a raid gains by low flight under radar, land behind it, or hiding among returning strikes: the intelligence
  design's.
- The support landing craft and rocket ships that stood with the picket destroyers: a picket station here is its
  destroyers.
- The fire of a task group co-ordinated by sectors (early 1945), the Mark 57 and 63 directors, proximity fuzes for
  the 3-inch, and the rising share of proximity-fuzed rounds by year: the guns' worth is one figure for the war.
- The rapid-fire 3-inch/50, which came after the war.
- Crews of less training than `green`: the record's falling skill through 1945 has nowhere to go in three grades.
- The B-29s turned on Kyushu's airfields: there is no strategic bombing in the game.
- Radioed last messages by which Japan counted results; claims come home with the escorts.
- A late start date. With wars opening only in 1941 and 1942, all of this is reached by playing to it. A start in
  1944 would need this design's standing set in the scenario.

## 12. Other calls the user may overrule

All Claude's, made to get on; each is small to change.

1. **The guns are counted by rounds for crash runs only**, with the record's rounds for each aircraft shot down as
   their worth. It uses figures drawn from the very attacks the model is then compared with. What the model adds is
   who fires how many rounds at what. The other course is to stretch carrier-battles' lumped fire, which can't say
   where an aircraft was stopped.
2. **The Allied answers come by days since first met** (0, 50, 150), not by date.
3. **Every green crew at a home flies kamikaze attacks once they are authorised**, and trained and veteran crews never do unless
   the player sends them. History drew on some of its best at first and drafted whole squadrons later.
4. **Refusal is honoured without limit**, and withdrawal is allowed. A stricter reading of history would not let a
   fleet commander undo it.
5. **The staff masses when it can gather sixty**, else sends single flights. Nothing else makes it choose.
6. **An air attack is an action for an admiral's strain**, for every kind of air attack. It changes the carrier
   battles' admirals too.
7. **The line is boxes on the chart**, with the home islands and the Bonins added to the four Sho areas by judgement.
8. **The explosive boats are built, and need the same authority as the aircraft.** They did little; they could be
   left out.
9. **The Ohka's unit comes on its date if kamikaze attacks are authorised by then**, else on the day it is. Its
   development is not modelled.
10. **Words**: the user's since 25 December 2026 (section 1, "The word").
11. **The proposal can't be dismissed unanswered.** Every other alert can.
12. **Aircraft and men stay out of the score** (the user's call 3 put the other way would move this).

## 13. Sources

Opened and read, 22 December 2026:

- `[P9]` Headquarters of the Commander in Chief, United States Fleet, "Antiaircraft Action Summary: Suicide Attacks",
  COMINCH P-009, 30 April 1945, chapters I to VIII:
  https://www.ibiblio.org/hyperwar/USN/rep/Kamikaze/AAA-Summary/index.html
- `[AAS]` The same, Information Bulletin No. 29, "Antiaircraft Action Summary, World War II", 8 October 1945,
  chapters I to VII: https://www.ibiblio.org/hyperwar/USN/rep/Kamikaze/AAA-Summary-1045/index.html
- `[SBS]` United States Strategic Bombing Survey, "Summary Report (Pacific War)", 1 July 1946:
  https://www.ibiblio.org/hyperwar/AAF/USSBS/PTO-Summary.html
- `[WK ...]` Wikipedia, each article as it stood that day, and the works it cites: "Kamikaze"; "Operation Kikusui";
  "Yokosuka MXY-7 Ohka"; "Kaiten"; "Shinyo (suicide motorboat)"; "Radar picket"; "Big blue blanket"; "Takijirō
  Ōnishi"; "Invasion of Lingayen Gulf"; "Battle of Okinawa"; "Battle of Leyte Gulf"; "3-inch/50-caliber gun".
  https://en.wikipedia.org/wiki/Kamikaze and the like.

Opened and read, 25 December 2026, for the words:

- `[WK Kamikaze]` again, revision 1390988903.
- `[WK ja Special attack unit]` Japanese Wikipedia, 特別攻撃隊, revision 111688149: the attack itself is 特別攻撃 (tokubetsu kōgeki), shortened to 特攻 (tokkō).
  https://ja.wikipedia.org/wiki/特別攻撃隊
- `[WK ja Shinpū unit]` Japanese Wikipedia, 神風特別攻撃隊, revision 111751103: read shinpū by the officer who named it, and kamikaze from a newsreel of the time.
  https://ja.wikipedia.org/wiki/神風特別攻撃隊

Roman numerals after `[P9]` and `[AAS]` are chapters. Not opened, and so not sources here: 3.9's list.

## As built (24 and 25 December 2026)

Every step is built; step 7, the interface, from the mockups (`mockups/special-attack/`; `doc/interface.md`, "Kamikaze attacks"). How it works now is
in `doc/simulation/air.md`, `doc/ai.md` ("Kamikaze attacks" in both), `doc/simulation/damage.md` ("Aircraft that crash into ships"), `doc/admirals.md`
("Strain and the record") and `doc/simulation/logistics.md`; what the benches gave is in `doc/verification.md`, "Kamikaze attacks". The files are
`src/sim/air/special.ts`, `specialStaff.ts`, `specialDefence.ts` and `crash.ts`, `src/sim/combat/damage/crash.ts` and `src/sim/ai/pickets.ts`.
`STATE_FORMAT` is 71.

Where it differs from the sections above, all Claude's calls:

- **Each attacker is told off to a ship singly**, not the flight as one.
- **A massed raid's flights** each have one of the forces lately reported off the landing, by lot, weighted by how many ships it has, and go where it
  was reported: ships off a landing stay there, and aiming where their course would have taken them put whole raids in empty sea. The flights are spread
  over the raid's six hours.
- **A kamikaze flight isn't turned to a better target on its way.** The staff's rule that sends strikes at carriers reported later took the
  massed raids off the ships they were for.
- **New crews are left out of patrols** where the field has other fighters; otherwise the patrols used them up.
- **Fighters over his fields, and pickets toward them, leave out a field the side's own men are ashore at**: no aircraft come from it.
- **Fighters standing over a field** meet what forms up, lands or arrives there for either side, by the rules any interception goes by.
- **The score** (4.12) is not in the game; the ledger is in "War" and in the dialog at the war's end.
- **A field's other bombers don't wait** for the few sent from it to be flown into ships: those neither count as the strike that is out, nor as one already on its way
  to a landing.
- **Crews turn aside** to the nearest ship within a force as they do to another force (`TURNS_ASIDE`), so more go for small ships.
- **The guns are better served in time** (`gunnery` in `src/data/specialDefence/`): the Philippines' rounds for one aircraft at first, the fleet's of 1945 from the 99th day.
- **The Ohka's bracket** in section 9 compared one day with a whole campaign (`doc/verification.md`).
- **A proposal not yet answered** stays in the message log however full it is.
- **A flight with no survivors reports nothing**, as built: escorts were sent to report on the results, and they are what comes back. That Japan also judged by
  radio or watchers was not found in a source.

**In whole wars it came once the rule was changed** (section 1): by the rule as first approved, never. By the changed rule it began on 14 November, 29 November and
15 December 1944 in the three long wars finished so far, each on the day the enemy was ashore inside the line (`doc/verification.md`, "By the changed rule").

**Carriers struck and lost** (26 December 2026). As first built, 17 were lost in 90 days of each of four wars, 12 of them fleet and light carriers; in the record none of those was. The causes were not in the
crash: weapons on the flight deck burned as if in the hangar, and cripples were left with two destroyers or sailed alone. What was changed, and before and after, is in `doc/verification.md`, "Why the
carriers sank". Nothing makes a ship unsinkable and nothing is set to a number.
