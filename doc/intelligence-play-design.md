# Intelligence as play: design

23 December 2026. A design. **The user approved stage 1, looks (steps 1a, 1b and 1c of section 11), on 23 December 2026, and it is
built** ("As built" below). Nothing of stages 2 to 5 is approved for building. It is written for a builder who knows only the repository and this document.

Why it was written. `doc/intelligence-design.md` (22 December) models how news of the enemy reached an admiral: late,
wrong, and far better for one side than the other. The user read a summary and said "I'm not convinced on intelligence
yet". The reading taken here is that the earlier design is nearly all delay and error, which a player suffers and does
not play. This document reworks intelligence round the decisions it gives the player, on both sides, and says what
of the earlier design those decisions need.

**As built: stage 1 (23 December 2026).** As sections 6.1, 8 and 12 have it, and call 8's one stop that belongs to it, but:

- A look ordered at night, or that would arrive in the dark, waits on the ground and leaves to be there by day.
- A look that cloud hid part of leaves its base a share of the ships nobody has seen: what was missed may be there.
- `rests` holds the enemy's ships and not his fields, since a look at a field settles nothing a raid has not. `goIfAbsent` is worked out only for a plan held
  for want of ships.
- What a look finds at a port stands in place of the earlier sightings there.
- `lookedAt` is set once the aircraft has passed over, not when it is first found on its way in.
- Ships moved from a harbour are not sent back for 14 days (`vacated`), or the staff that places carriers would return them the next day.
- `theatre-staff-design.md` 9.4 was built with it: without that a guess about a harbour no aircraft reaches still holds a plan for ever.
- Staying in a harbour looked at is weighed against the carriers seen, counted or given by signals near enough to come in two days, and not against "every
  enemy carrier the estimate does not hold in sight somewhere else" (6.1). As first built it was the latter, and 87 points of carriers guessed to
  be in ten ports from Balboa to Simonstown sent the ships out of Rabaul.
- Not modelled: the guns of a base do not fire on a lone aircraft, and fighters on the ground are not sent up for one. A patrol may meet it. So
  few looks are lost. No photographic types.
- The Field Manual says nothing of looks yet.

These are Claude's calls. The figures are in `verification.md`, "Harbour scouting".

How to read it:

- Section 1: the calls that need the user's answer. Section 2: what the code has and lacks.
- Section 3: the record, from sources that were opened. Section 4: the six ideas judged, the ideas added, and what is
  dropped. Section 5: the design in one page, with the decisions a week of play asks for.
- Section 6: the mechanisms, each with its data, rules and constants. Section 7: three worked scenes.
- Section 8: what the player sees. Section 9: what of the earlier design is foundation, what is simplified, what is
  left out. Section 10: seams. Section 11: build steps. Section 12: tests. Section 13: what to measure. Section 14:
  what stays unbuilt, and Claude's smaller calls. Section 15: sources.

Words used. A figure is **sourced** only where the page was opened for this document (or for the earlier design, and
then it is cited from there) and the figure seen in it; section 15 lists the sources by the short names in square
brackets. Everything else is **judgement** and is marked. **The estimate** is the staff's picture of the enemy:
`StaffEstimate`, one a side, `state.estimates[side]`, in `src/sim/ai/estimate.ts` on the branch `staff-build`.
**A look** is one deliberate inspection of an enemy base. **A warning** is a major enemy operation as a side's staff
understands it before it lands. **The earlier design** is `doc/intelligence-design.md`; its sections are cited as
"ID 4.3".

What was read, all read-only: `staff-build` at `dea11b77` (the estimate, claims, plans, the weighing, `drawOut`; the
branch moved on to `efb73dec` while this was written, so its code is cited by function and never by line);
`bases-build` at `ae3f6437` (base targets, the base's view, the base files); `carrier-results` at `7a87f68a` and
`damage-build` at `dbc527b8` (by their logs and the files named below); this worktree at `5df2087f` for the designs
of submarines, mines, kamikazes and the earlier intelligence design. Nothing was run but arithmetic.

## 1. Calls that need the user's answer

Each has Claude's recommendation, which the rest of the document assumes.

1. **What is intelligence for in this game?** Recommended: decisions. The player is asked to look, to stake, to hide,
   to lie and to judge, and each of those costs something. What only makes news late is left out. This reverses the
   first call of the earlier design: your own scouts' reports stay instant, as they are now. They stay wrong about
   types, as they are now (an aircraft puts a ship up a class about one time in four: a cruiser reported as a
   battleship), because that is where "do I believe it?" comes from.
2. **Which of the six ideas go in?** Recommended: three as shown, one folded into another, one reshaped, one not built.

   | Idea shown | Verdict | In a line |
   | --- | --- | --- |
   | 1. Midway moments | In, as **warnings** (stage 2) | The best of the six, and wider than Midway: it comes round again, small, on many nights in the Solomons |
   | 2. Test a hunch | Folded into 1 | One button on a warning. Alone it is a button nobody would leave unpressed |
   | 3. Protect the secret | Not built as a penalty | The record for it in the Pacific is thin, and in play it taxes the player for using the best thing they have |
   | 4. Fake fleets | In, with silence and lures (stage 3) | Both sides. It costs ships and can be found out |
   | 5. Coastwatchers you risk | Reshaped (stage 4) | The staff runs them. You are asked twice: where to land a new one, and what to do when one is hunted |
   | 6. Photo flights | In, and first, as **looks** (stage 1) | The most used verb of all, equal for both sides, and it fills a hole the game has today |

3. **What is built first?** Recommended: **looks** alone (stage 1): send an aircraft to see what lies at an enemy base.
   The answer is hours old and may be wrong about types; the enemy may see the aircraft and move his fleet; and the
   staff's plans say which look would change their mind. It needs none of the earlier design, works from the first day
   of the war for either side, and shows in an evening whether intelligence can be a game. Play it before deciding
   the rest.
4. **Should the staff's odds be true?** A warning says "the staff reads the objective as Midway, 6 in 10". Recommended:
   yes, by construction: over many wars a thing given as 6 in 10 is so six times in ten (section 6.2 shows the rule and
   the arithmetic). The other course is vague words ("probably"), which leave the player guessing what the game means.
5. **Japan reads no American fleet code on any date, and gets every other tool in full.** Recommended: yes, as it
   was, with no balancing (this confirms call 2 of the earlier design). Japan's game is to look (flying boats,
   submarines and their floatplanes), to count and place the enemy's radio traffic, to hide, to pretend, to post
   pickets, to hunt coastwatchers and to judge its own airmen's claims. Section 5 counts its decisions beside the
   Allies'.
6. **Protect the secret.** Recommended: no hidden meter, and no penalty for acting on what is read. Japan's codes
   change on their historical days, as the earlier design has them. One piece is kept for later, as stage 5, if the
   user wants it: a player commanding Japan may bring a new code book in before its historical day, at the price of
   having the fleet in port to receive it (the change before Midway was put off twice in the record).
7. **Coastwatchers.** Recommended: no switch for each station. The staff runs them. The player is asked only when a
   station is hunted (keep it on the air, silence it, or take it off) and when a new one could be landed ahead of an
   operation.
8. **What stops the clock.** Recommended, as first installed: the first word of a major enemy operation; a change in
   what it is read to be; the last day a carrier force can sail and still meet it; an enemy aircraft seen over a base
   where your heavy ships lie, when the staff thinks they should leave; a coastwatcher hunted. Everything else shows
   and does not stop. The measure is in section 13: under one stop a week in a quiet month, under four in the
   busiest.
9. **Radar and fighter direction leave this subject.** The earlier design's radar lobes, fighter directors, aircraft
   radar and radar receivers (its steps 4 to 7) are about how an air battle is fought, not about what the player
   decides to find out. Recommended: they go to the carrier-battles work and are judged there. Nothing here needs
   them.
10. **A major operation is ordered a fortnight before it sails.** Today the computer's staff sails an operation the
    day it decides on it, so no warning can be longer than the passage. Recommended: its largest operations (the one
    to draw the carriers out, and a landing with carriers in support) are ordered 14 days ahead, and weighed again on
    the day. Without it there is no Midway moment to have. It changes when the staff's war happens, so it is the
    theatre staff's call as much as this design's (section 10).

## 2. What the code has and lacks

On `staff-build`, files under `src/sim/`.

**Has, and this design builds on it:**

1. **The estimate.** Each side's staff keeps what it believes of the enemy (`ai/estimate.ts`): the enemy's ships as
   listed, its own claims of ships sunk, how many it therefore believes afloat (`afloat`), where it places the heavy
   ships (`groups`, made afresh each day by `placeGroups`), garrisons, and airfields believed in use (`fields`).
   Each placed group says on what ground it stands: `contact`, `lastSeen`, `list` or `signals`.
2. **The staff plans on the estimate and never on the truth.** `weigh()` (`ai/risk.ts`) sets what a force would meet,
   by `groups` and `fields`, against what it has, and gives a sentence for the player: "The enemy is believed to have
   two carriers at Truk, 30 hours away...". Every plan is kept with its reason (`ai/plans.ts`), and the player may
   hold it or order it against advice (`RulePlan`).
3. **Claims.** Ships claimed sunk are believed until a sighting or the count contradicts them, and the player may
   strike one out or restore it (`detect/claims.ts`, `JudgeClaim`).
4. **A way to ask the player a question with a time limit**: the captain's decisions and the two task force decisions
   (`Decide`, `DecideDisabledShip`, `DecideDryShip`), each answered by the staff if left.

**Lacks:**

1. **Nobody can look into a harbour.** "Ships in port are not sighted" (`doc/simulation/detection.md`). What lies
   at Truk or Pearl Harbor is placed by rule: where ships were last seen going, and otherwise shared among the fleet
   bases "by the list". A raid on ships in harbour is ordered blind. Long-range reconnaissance is listed as a mission
   and not built (`doc/simulation/air.md`).
2. **Signals intelligence is one roll.** When Japan's staff mounts its operation to draw the carriers out, the Allies
   are told the exact base at once seven times in ten (`drawOut` and `WARNING_CHANCE` in `ai/theatre.ts`; read by
   `contest` and `hourOfHunt` in `ai/carriers.ts` and by `signalled` in `ai/estimate.ts`). Nothing is partial, nothing
   is disputed, nothing can be tested, and Japan has nothing.
3. **Nothing can be hidden or pretended.** No force can be made to look like another, or be made loud to draw the
   enemy; nothing hears radio traffic at all.
4. **No coastwatchers**, and no way for a submarine to watch a base (the submarine design has scouts and picket lines,
   not yet built).
5. **The plans do not say what they do not know.** A plan held because "four carriers are believed at Truk" does not
   say that nobody has seen Truk for three weeks.

The earlier design would add reports in transit, signals intelligence as messages that arrive, coastwatchers as
automatic observers, and radar. None of it gives the player a new order to give, except a radar switch.

## 3. The record

Only what was read in the sources of section 15, set out by the decision it bears on. What the earlier design had
already read is cited from it and not repeated.

### 3.1 Looking at a base

- **Counting a harbour from the air.** Over Rabaul on 14 February 1943 "aerial photographs were taken that showed 79
  vessels in port, including 45 merchant ships and six transports"; on 22 February "reconnaissance aircraft reported 59
  merchant vessels in the harbour" [Wk-BS]. Twenty ships fewer in eight days: a count goes stale.
- **A look tells the enemy he has been looked at.** "The effective abandonment of Truk as a forward operating base
  accelerated during the first week of February 1944, following Japanese sightings of U.S. Marine Corps PB4Y-1 Liberator
  reconnaissance planes sent to reconnoiter the area." When the carriers struck on 17 February their crews "were
  disappointed that major Japanese surface warships were absent"; what was left to attack was "two light cruisers and
  four destroyers plus some auxiliaries" [Wk-Hail].
- **Japan's look at Pearl Harbor, and how it was spoiled.** On 4 March 1942 two H8K flying boats flew from the
  Marshalls and refuelled from a submarine at French Frigate Shoals. A second flight was set for 30 May "to gain
  intelligence on the whereabouts of U.S. aircraft carriers prior to the Battle of Midway". Nimitz, reading the
  preparations, had on 13 May ordered surface patrols of the Shoals; the submarine "found the area mined and spotted two
  American warships at anchor there, prompting a cancellation of the plan. This left the IJN unable to observe U.S.
  Navy activity or track the American carriers" [Wk-K], [P2]. (The two differ on which leg of the March flight was
  refuelled.)
- **Submarines' floatplanes.** The E14Y flew "numerous aerial reconnaissance flights over Allied-held territories,
  including in Australia, New Zealand, Africa, Madagascar, and the Aleutians"; its first was from I-7 over Pearl
  Harbor on 17 December 1941 [Wk-E14]. One boat's record, I-10's [CF-I10]: Suva, 30 November 1941, the pilot "reports
  that there are no warships at Suva, but fails to return"; Durban, 20 May 1942, challenged from the ground, answered
  with "a spurious identification signal" and got away; Diego Suarez, 29 May 1942, a battleship sighted at anchor;
  Nouméa, 24 January 1943, by night, "several battleships, cruisers, destroyers and transports"; Majuro, 12 June 1944,
  "The pilot reports that the anchorage is empty. The landing floatplane capsizes and is lost". The American fleet
  had left Majuro for the Marianas.
- **Submarines' own eyes.** Nautilus spent 16 September to 17 October 1943 on "photo-reconnaissance of the Gilbert
  Islands", bringing back "continuous panoramic pictures of the coastlines" [Wk-Naut]. Flying Fish saw Ozawa's
  carriers come out of San Bernardino Strait at 18:35 on 15 June 1944 [Wk-PS].
- **Picket lines, late and betrayed.** At Midway "a picket line of Japanese submarines was late getting into position
  (partially owing to Yamamoto's haste), which let the American carriers reach their assembly point northeast of
  Midway... without being detected" [Wk-MI]. In May 1944 a line of seven boats was laid "to intercept an anticipated
  movement of United States aircraft carriers" across a route "Admiral Halsey had used twice before"; a message of 20
  May was decoded "revealing Japanese plans for a submarine trap north of the Admiralty Islands", and USS England sank
  six submarines in twelve days [Wk-Eng].

### 3.2 Warnings, and betting on them

- **The objective was argued over.** The Pacific centres held "AF" to be Midway from March. In Washington, between 15
  and 21 May 1942, "some subscribed to Samoa, others to the U.S. West Coast, and some to the idea that AF, as a
  geographic designator, was actually Hawaii itself"; a message of 15 May tied the force to "an offensive against
  northeast Australia, New Caledonia, and Fiji, starting between 15 and 20 June"; the flying-boat operation "K" was
  reported on 15 May as "a large-scale attack on Hawaii" [P2].
- **So was the day.** King, 17 May, "based purely on inspired guesswork": "between 30 May and 10 June". Hawaii, 25 May:
  the Aleutians on 3 June and Midway on 4 June, which was right (ID 3.1).
- **The bet.** On 16 May Nimitz ordered Halsey's two carriers back from the South Pacific, writing that "unless the
  enemy is using radio deception on a grand scale, we have a fairly good idea of his intentions" [P2]. Nouméa to Midway
  is 3,175 miles by the game's base files: six and a half days at 20 knots (arithmetic).
- **A commander who would not believe it.** Theobald, sent north with the enemy's order of battle and timetable, "chose
  to treat both this information and a subsequent refinement... as Japanese deception, and he refused to include it in
  his plans" [P2].
- **The source went dark in the middle.** A new cipher "rendered unreadable the texts of almost all messages sent
  after the 27th"; pieces of older traffic still came in ("three messages sent in the previous cipher... were
  intercepted between 31 May and 2 June") [P2].
- **The same thing at the scale of one night.** "On 29 November [1942] Allied intelligence personnel intercepted and
  decoded a Japanese message transmitted to the 17th Army on Guadalcanal alerting them to Tanaka's supply run." Wright
  left Espiritu Santo "at 27 kn just before midnight on 29 November for the 580 mi run". The coastwatcher Mason
  "reported by radio the departure of Tanaka's ships from Shortland, and this message was passed to Wright". Tanaka
  "attempted to evade Allied aerial reconnaissance aircraft by first heading northeast through Bougainville Strait"
  [Wk-Tass]. At Vella Gulf six destroyers lay in wait "having been forewarned of the Japanese operation" [Wk-VG].
- **A convoy.** A decrypt of 16 February 1943 revealed "the Japanese intention to land convoys at Wewak, Madang, and
  Lae"; a later one that six transports "would reach Lae about 5 March. Another report indicated that they would reach
  Lae by 12 March". The convoy took the northern route "in the hope that the Allies would be deceived into thinking
  that the convoy's objective was Madang" [Wk-BS].
- **A warning thrown away.** Mikawa's cruisers were sighted at 10:20 and 11:10 on 8 August 1942; "these reports were
  not relayed to the Allied fleet off Guadalcanal until 18:45 and 21:30"; two cruisers had been reported as seaplane
  tenders, and the admirals "decided that it would not be a threat that night" [Wk-Savo].

### 3.3 The test

"Though no direct evidence exists that the following episode actually occurred": between 15 and 21 May "someone in
Hawaii decided upon a clever method to settle the identity of AF once and for all... With the permission of CINCPAC,
who had to approve all deception projects, a message reportedly was sent to Midway on 18 or 19 May via the cable from
Honolulu directing the station to send a radio message in the clear... complaining of a shortage of water." On 22 May
Melbourne published the translation of a Japanese report of the 20th: "at the present time we have only enough water
for two weeks" [P2]. Three or four days from the order to the answer. Nothing like it was found for any other
objective in the Pacific; in the Mediterranean a false message to a spy who did not exist was used to explain away a
convoy sunk "out of the blue" [Wk-Ultra].

### 3.4 Pretending, showing and luring

- **A fleet made of radio.** On 24 May 1942 MacArthur proposed that "two or three American naval vessels" give "the
  impression that a task force had remained in the New Hebrides/Coral Sea area". Nimitz approved; "the seaplane tender
  Tangier (AV-8) and the heavy cruiser Salt Lake City (CA-25) were quickly tasked to steam around the Coral Sea
  exchanging carrier and intelligence traffic". The result: "Japanese communications analysts detected the spurious
  radio transmissions and reported to Admiral Yamamoto that while he and the Main Body were en route to Midway an
  American carrier task force remained in the Coral Sea" [P2].
- **Showing yourself.** Japan's landing on Nauru and Ocean Island was "postponed on 15 May 1942" after "a Japanese
  reconnaissance aircraft from Tulagi sighted the United States Navy aircraft carriers Enterprise and Hornet heading
  towards Nauru. The two American carriers... had been sent to the area as a feint" [Wk-RY]; Nimitz had placed them
  "when it was certain that the carriers Hornet and Enterprise would be spotted by Japanese patrols" [P2].
- **Japan did it too, and was caught at it.** In the first days of May 1942 the Moresby forces used false call signs,
  and in home waters "new callsigns were introduced in a special communications drill intended to give the appearance
  of large forces where none actually existed" [P1]. On 8 June Tokyo was "attempting to give the impression that a
  large fleet is maneuvering"; the calls of "up to twelve tactical units were traced to Tokyo through the 'sloppy
  communications practices' of the Tokyo operator and DF" [P2].
- **How a fake is doubted.** "RI is subject to the errors induced by enemy deception at which they are quite adept...
  RI, unconfirmed by CI or DF bearings, may give an entirely misleading picture" [P1]. (RI: radio intelligence, by
  traffic. CI: the text read.)
- **Lures.** After the air battle off Formosa two crippled cruisers and their escorts, "unofficially dubbed 'Bait
  Division'... were used as a lure to draw out the Japanese fleet. Urgent radio transmissions were broadcast on open
  channels in the hopes of enemy interception"; "no surface engagement developed" [Wk-Form]. At Leyte Ozawa's carriers
  were "to lure the American Fast Carrier Task Force away", with 108 aircraft between them; they were "the only force
  the Americans had not been able to find" until 16:40 on 24 October [Wk-Ley]. A lure that is not seen does nothing.

### 3.5 Radio intelligence without reading a code

This is all Japan had, and all the Allies had after 27 May 1942.

- **Counting.** "Japanese traffic analysts reported that 72 of 180 messages from Pearl Harbor were 'Urgent.' To them
  this extraordinary increase in high-precedence messages... suggested that a U.S. task force was at sea." A unit in
  Yamato heard an American submarine "just ahead of the Transport Group" send "a long urgent message to Midway on the
  30th". None of it was passed to the carriers, "because he refused to break the radio silence he ordered" [P2].
- **Listening to aircraft.** Nimitz's order of 22 May for "strict radio silence at all times" was based on "frequent
  reports from HYPO that the Japanese RI effort easily learned of carrier movements in and out of Pearl Harbor simply
  by monitoring air-ground radio chatter". At Port Moresby the air-to-ground codes "were quickly and easily broken.
  MacArthur changed his codes immediately" [P2]. So Japan read low-grade Allied air traffic; nothing opened says it
  read a fleet cipher.
- **Placing by direction.** After the cipher changed the analysts "with the aid of radio direction finding, were able
  to maintain their usual perspective": seven weather ships located, Akagi "noted breaking radio silence", though "none
  of the carriers in the Midway Strike Force could be located". And they missed Yamamoto's battleships altogether:
  Melbourne had concluded he "will not move to any particular area" [P2].
- **Guessing where the blow will fall.** In 1944 "the Japanese had expected the next U.S. target to be further south,
  either at the Carolines or the Palaus" and "had protected the Marianas with only 50 land-based aircraft" [Wk-PS];
  "MacArthur's invasion of Biak had led them to believe that they could lure the American fleet there. After the
  preinvasion bombardment of Saipan, Toyoda guessed Saipan was the target"; and "Kakuta was incorrectly assumed to
  have 500 additional land-based planes available" [Wk-Sai].

### 3.6 Coastwatchers

- **They counted harbours.** Mason, 10 November 1942: "At least 61 ships this area viz 2 Nati, 1 Aoba, 1 Mogambi, 1
  Kis, 1 Tatsuta, 2 sloops, 33 destroyers, 17 cargo, 2 tankers, and 1 passenger liner of 8000 tons", the cruisers named
  from a page of Jane's Fighting Ships [NHSA-10]. The earlier design had this as judgement (ID 4.4); it is sourced.
  That month Read and Mason gave warning of ships and aircraft "citing the numbers, type, and speed of enemy units"
  [Wk-Coast].
- **They were hunted by their own transmissions.** On Bougainville the Japanese "used tracker dogs, which proved
  unsuccessful. Then, with radio detection equipment, they fixed both coast watcher observation posts"; "one hundred
  men were landed at Buin to take Paul Mason" [WHN]. Read "had to change locations often" [Wk-Read].
- **Some kept silent to stay alive.** "Coast watcher Donald Kennedy at Segi on New Georgia was keeping radio silence"
  [WHN]. Feldt's rule: "it was not their duty to fight and so draw attention to themselves" [Wk-Coast].
- **New ones were landed by submarine ahead of landings.** "The U.S. submarine Grampus landed coast watchers Josselyn
  and Frith on Vella Lavella"; before the landing at Empress Augusta Bay "two teams of coast watchers and their scouts
  were landed by the U.S. submarine Guardfish" [WHN]. Guardfish took Read off on 30 July 1943 [Wk-Read].

### 3.7 The secret

- **It was guarded.** Before Yamamoto was shot down, "when the issue was raised that the mission could reveal that the
  United States had broken Japanese naval codes, the commanders decided the knowledge could be protected as long as
  the true source of the intelligence was kept hidden"; the pilots' "cover story for the source" was "Australian
  coastwatchers". British intelligence officers "did not think that killing any one admiral was worth the risk". When
  the story reached the press, "the Japanese did not draw any conclusions from this" [Wk-Ven].
- **It leaked once.** Nimitz's estimate of the Midway force "fell into the hands of a reporter for the Chicago
  Tribune". "Whether the Japanese ever discovered that U.S. cryptologists had successfully penetrated their most secret
  operational code... remains a matter of conjecture"; at the time the codebreakers "were certain that subsequent
  almost draconian corrections in Japanese communications procedures and cryptography were traceable directly" to it
  [P2]. Of the changes of August 1942: they "indicated the Japanese believed the Allies had worked out the fleet
  details from traffic analysis or had obtained a codebook and additive tables, being reluctant to believe that
  anyone could have broken their codes" [Wk-JNC].
- **Japan changed its codes when it knew books were lost.** The submarine I-1 was wrecked on Guadalcanal in January
  1943. On 15 February "the Imperial Japanese Navy decided to consider all code materials aboard I-1 compromised and
  revised and upgraded its codes" [Wk-I1].
- **Its own delay cost it Midway.** The code book of 28 May 1942 had been "deferred from 1 April then 1 May"
  [Wk-JNC]; "Japan had a new codebook, but its introduction had been delayed, enabling HYPO to read messages for
  several crucial days" [Wk-MI]. Why it was deferred was not found.
- **Cover, in Europe.** Before attacking supply ships found by decrypts, "spotter" aircraft and submarines were sent
  so that the enemy "concluded their ships were being found by conventional reconnaissance"; a convoy sunk without
  one aroused suspicion [Wk-Ultra].
- **Not found:** any case in the Pacific where Japan changed a code because of how the Allies had acted on what they
  read.

### 3.8 Claims

The theatre-staff design's table of what each side believed (its 2.2) and ID 3.5 stand. One line more: off Formosa
"the false sense of victory led Toyoda to order an all-out pursuit of the Americans, which shortly ended in another
fiasco" [Wk-Form]. A claim believed is an order given.

## 4. The six ideas judged, the ideas added, and what is dropped

### 4.1 The six

**1. Midway moments: in, as warnings.**

- *Against the record.* The strongest of the six. The objective was argued over among four readings, the day among
  three, a commander disbelieved a true warning, the source went dark with the enemy at sea, and the carriers had to
  start six days' steaming before the last doubt was settled (3.2). And it is not one battle: the same bet was laid
  on single nights off Guadalcanal and on a convoy to Lae.
- *Against play.* It is a bet with something real on the table: where the carriers are when the enemy arrives. The
  earlier design already gives a decrypt that may be wrong. What it lacks is everything that makes a bet worth
  laying: the alternatives named, the odds given, a clock, and a way to buy better odds with time. With those it is
  the centre of the design. It comes second in the build only because it is rare: one or two a quarter.

**2. Test a hunch: folded into the warning.**

- *Against the record.* Once, and its own historian says "no direct evidence exists" for the order (3.3). The answer
  took three or four days and needed the code still to be read.
- *Against play.* As a thing of its own it is a button with no reason to leave it alone. It earns its place as one
  way to settle a warning, because of what it costs there: days. The carriers at Nouméa must sail before the answer
  is back.

**3. Protect the secret: not built as a penalty.**

- *Against the record.* The fear was real and it shaped orders: a cover story for Yamamoto, a prosecution dropped
  (3.7). But the feared thing did not happen. Japan changed its codes on its own timetable, when books were captured,
  and perhaps after a newspaper story; it is not found to have changed one because of what the Allies did with their
  reading. A rule that takes the code away from a player who uses it would be made up.
- *Against play.* It taxes the player for using the best thing they have, by a meter they cannot see. If the meter is
  shown it becomes bookkeeping; if a cover is needed first, the game's own rule already supplies it, because nothing
  can be struck from the air without a search aircraft finding it.
- *What is kept.* The feeling of it, for nothing: the code goes dark on its day with no notice, sometimes with an
  enemy operation at sea, and the panel never says when the next change will come. And one true decision from the
  other chair, for later (6.5): Japan's own choice of when to bring a new book in.

**4. Fake fleets: in, with silence and lures.**

- *Against the record.* Well found for both sides (3.4). A tender and a cruiser were taken for a carrier force and it
  mattered; Japan's home-waters fake was traced to Tokyo by direction finding; a lure nobody saw did nothing.
- *Against play.* A good decision if three things hold. It must cost something: two ships tied up at sea and loud. It
  must be able to fail: seen by a scout, it is known for what it is. And the staff of both sides must do it too, so
  that the player's own picture is sometimes false and a look is the only cure. The weakness is that the faker seldom
  learns whether it worked. The Allies sometimes can, by reading what Japan believes (6.3); Japan can only watch what
  the enemy does.

**5. Coastwatchers you choose when to risk: reshaped.**

- *Against the record.* The risk was real and it came from transmitting: stations were fixed by radio detection, one
  kept silence to survive, and new ones were landed by submarine before landings (3.6).
- *Against play.* A switch on each of twenty stations is busywork. The decisions worth having are two, and both are
  rare: where to spend a submarine landing a new station, and what to do with one that is being hunted while a convoy
  is expected. The staff runs the rest.

**6. Photo flights: in, and first, as looks.**

- *Against the record.* The commonest act of intelligence in the war, by both sides, by aircraft and by submarine
  (3.1). It carried its own price: Truk was emptied in the fortnight after it was photographed.
- *Against play.* It is the verb the game most lacks. The harbours are blind today, the staff's plans rest on guesses
  about them, and a raid on a harbour is ordered without knowing what is in it. A look is one order with a clear
  answer and a real cost, the same for both sides on every date.

### 4.2 Ideas added

1. **Plans say what they rest on.** A plan held because carriers are "believed at Truk" says that the belief is by the
   list and nobody has seen Truk, and offers the look that would settle it. This is what makes every other part
   matter: intelligence is asked for by an order waiting on it.
2. **A look that finds nothing is news.** The fleet is not there, so the staff moves it, on paper, to the bases not yet
   looked at. Two empty harbours and the third is where it is.
3. **Being looked at is news too.** "An enemy aircraft was over Pearl Harbor at 07:12 and dropped nothing." The player
   looked at decides whether to sail.
4. **Odds that are true** (call 4).
5. **Sailing days on the warning.** For each carrier force, the last day it can sail and still be there. It turns a
   paragraph of intelligence into a date on which something must be decided.
6. **One radio order for a force**, with three settings: silent, open (a lure), pretending to be carriers (a fake).
7. **Reading what he believes of you.** Now and then a decrypt gives the enemy's own picture of the reader's carriers.
   It is how the Allies learn that a fake has been swallowed, or that a sortie was heard.
8. **Carriers heard leaving port.** Each side hears the other's air groups on the radio when carriers put to sea or
   come in (3.5). It is Japan's nearest thing to a decrypt.
9. **Standing looks.** A submarine on watch off a base or in a strait; a submarine's floatplane over an anchorage by
   night; a flying boat that reaches further by refuelling from a submarine at an empty atoll, which the enemy can
   spoil by keeping a ship there.
10. **Looks check claims.** Nine carriers counted at an anchorage, where the staff believed five afloat, strike four
    claims. It is how Japan, reading nothing, can find out what its airmen did not sink.
11. **Hunting the watchers**: Japan's side of idea 5.
12. **Turning at sea can be read.** A force that sails for one place and turns for another is ahead of the
    codebreakers only until the new orders are read in their turn (6.2). The earlier design let a player fool them
    for nothing.

### 4.3 Dropped, and why

| Dropped | Why |
| --- | --- |
| Scouts' reports held up for minutes or hours (ID 4.2: the queue of reports, runs held up, radios failing) | It is the nuisance. It was real, and it decided battles, but the player can do nothing about it. What is late in this design is late because of the source the player chose: a film comes home with the aircraft, a submarine reports after dark |
| A scout's fixed navigation error, round figures for course and speed (ID 4.2) | Error with no decision in it. The wrong types are kept |
| The test as a feature of its own | Folded into the warning |
| A meter of how far the enemy suspects his code is read | Section 4.1, idea 3 |
| Shooting down an admiral on a decrypt | One event, and flag officers do not travel by air in the game |
| A grade on every report ("certain", "probable", "doubtful") | Replaced by the ground and the age, which say more: "by the list, never seen" or "seen from the air, 26 hours ago". The odds on a warning are numbers |
| Radar lobes, fighter directors, aircraft radar, radar receivers, radar silence (ID 4.6 to 4.8) | Not dropped from the game: moved to the carrier-battles work (call 9) |

## 5. The design in one page

Intelligence becomes five things a player does. Each has a price, and each changes the estimate, which the staff
plans on.

| The player | What it is | What it costs | Who has it | Stage |
| --- | --- | --- | --- | --- |
| **Looks** | An aircraft, and later a submarine, sent to count what lies at an enemy base | The aircraft may be lost. The enemy may see it, know he is watched, and move | Both sides, from the first day | 1 |
| **Stakes** | A warning of an enemy operation gives candidates, odds and dates. The player decides where the fleet will be | Everywhere else is left uncovered. Waiting for better odds can cost the sailing day | The Allies while the code is read; both sides on harder evidence | 2 |
| **Hides, shows and pretends** | A force keeps silence, or is loud so as to be found, or pretends by radio to be carriers | Ships tied up at sea. A fake can be seen through, and the faker seldom learns whether it worked | Both sides | 3 |
| **Risks the watchers** | A coastwatcher landed ahead of an operation; a hunted one kept on the air | A submarine's week; the station and its men | The Allies. Japan decides when to hunt them | 4 |
| **Judges** | Believe a claim or strike it; believe a warning or not; hold a plan or order it | Acting on something untrue | Both sides. Built already for claims and plans | Now |

**What holds them together is the staff's plans.** The staff holds a landing because four carriers are believed at
Truk. Under this design the plan says: "They are placed there by the list. Nobody has seen Truk. If they are not
there the staff would go." A look answers it, and the plan changes or stands. Intelligence is never a feed to be
read for its own sake: it is the answer to a question an order is waiting on.

**Three sources, three characters.** The radio picture (where the enemy's traffic comes from) is cheap and always
there, and it can be made to lie. A look is the truth for one moment, at a price, and the enemy may learn he was
looked at. A decrypt is the best of all and belongs to one side for some months of the war, without notice of when
it ends.

**The two games.**

| | The Allies | Japan |
| --- | --- | --- |
| Reads the enemy's orders | Yes, in part, by date: most between mid-April and 27 May 1942, nothing for months after | Never |
| Its warnings | Candidates with true odds, a window of days, the forces; a test to settle them | "A movement is preparing at Pearl Harbor"; "forty transports counted at Efate"; "the anchorage at Majuro is empty". Facts and distances, no odds |
| Its looks | Bombers and flying boats, then carrier aircraft; submarines on watch | The same, and more: floatplanes carried by submarines; flying boats refuelled from a submarine at an empty atoll |
| Its radio game | Fakes and lures; now and then reads whether Japan believed them | Fakes and lures; must judge by what the enemy then does |
| Its watchers | Coastwatchers: land them, silence them, take them off | Hunts them, at the cost of men |
| What it must judge | Whether a decrypt is to be trusted with the fleet | What its own airmen claim to have sunk, with only a look to check it |

Japan's game is the harder one, as it was. It is a full game all the same: Japan decides where to look, where to
lay the picket line and whether to wait for it, whether its heavy ships stay in a harbour the enemy has photographed,
when to commit the fleet on evidence that is never better than a count of transports and a base under bombardment,
and whether the fleet it hears in the south is really there.

**Decisions a week.** Counted from the rules of section 6, for one player:

| | A quiet week | A campaign under way | The weeks of a major warning |
| --- | --- | --- | --- |
| Looks ordered (none if the staff is given them) | 0 to 1 | 2 to 3 | 1 to 2 |
| A warning: test, hedge, commit | 0 | 0 | 1 to 3 |
| Tonight's runs: order or hold the barrier | 0 | 1 to 2 | 0 to 1 |
| Radio: a fake or a lure | 0 | 0 to 1 | 0 to 1 |
| Watchers: land, silence, take off (Japan: hunt) | 0 | 0 to 1 | 0 |
| Looked at: sail or stay | 0 | 0 to 1 | 0 to 1 |
| Claims judged | 0 | 1 | 0 to 1 |
| **In all** (the rows do not all fall in one week) | **0 to 1** | **4 to 8** | **3 to 7** |
| **Of which stop the clock** | **0** | **1 to 3** | **2 to 4** |

At the busiest that is about one decision of intelligence for each day of the war. The scenes of section 7 ask for
fewer: six in 19 days, five in 14, and four in the two days of a night action. Every one of them has a default: left
alone, the staff flies its own looks (when given them), goes for a warning when the odds meet its orders for risk,
keeps silence at sea, and answers a hunted station by silencing it. A player who ignores intelligence altogether
plays the game as it is today, with a better-informed staff.

## 6. The mechanisms

Five, in the order they would be built. Constants are marked sourced, fitted or judgement; nearly all are judgement,
and section 13 says what to measure before trusting them. New files are under `src/sim/intel/`.

### 6.1 Looks (stage 1)

**The order.** `{ type: 'OrderLook'; squadronId: number; aircraft: number; baseId: string }`, in its place by name in
the `Command` union. `aircraft` is 1 to 3 (`LOOK_AIRCRAFT`). It is refused, with the reason, where the base is the
side's own, where the squadron could not fly a search (the same test as `OrderSearch`), or where the base lies
beyond the type's `radiusNmi`. No special aircraft is needed in the first version: photographic types are data for
later (section 14).

**The flight.** A sixth air mission, `'look'`, in `AIR_MISSIONS` (`air/types.ts`), planned by `planFlight` as a
search of one line is: out to the base, one pass, home. It carries no bombs. It is found by the enemy's radar and
lookouts, met by his fighters and fired on as a raid of that size is, by the rules that are there
(`flight.detected`, `intercept`). Nothing new is modelled for the aircraft.

**What it brings back**, in two parts (`intel/looks.ts`):

1. **The eye's count**, at the moment the flight comes within `LOOK_NMI` 10 of the base, by day. The side is told at
   once, as it is told of a sighting now: "Over Truk at 07:12: about 40 ships, carriers and battleships among them."
   The count of ships is off by up to a third (the rule for a contact made out only as `detected`,
   `detect/contacts.ts`); the types named are those of the heavy ships present, each put up a class one time in four
   (the rule for an aircraft's report, `garbled`).
2. **The film**, `FILM_SECONDS` (2 hours) after the flight lands. It is every ship lying at the base
   (`ship.base === baseId`), counted by type, with the same one-in-four error (keyed by the look, so the eye and the
   film agree on which type was mistaken); and the aircraft on the field, counted to within a tenth. A flight that
   does not come home brings no film: the eye's count is all there is.

Ships under way near the base are sighted by the flight as any search aircraft sights them, and become contacts.

Cloud over the base (`weather.cloud`) spoils it: at 0.7 or more nothing is seen and the side is told "Truk was under
cloud"; between 0.4 and 0.7 the film is `partial`, each ship missed with a chance equal to the cloud, and its
figures are shown as "at least". At night an aircraft sees nothing (the submarine's floatplane of stage 4 is the
exception).

**Into the estimate.** `StaffEstimate` gains `looks`, and `PlacedGroup.from` gains `'look'`:

```ts
/** What one inspection of an enemy base found. */
export interface Look {
  id: number
  baseId: string
  /** When the aircraft, boat or watcher saw it, not when the side learned of it. */
  time: SimTime
  by: 'aircraft' | 'coastwatcher' | 'floatplane' | 'submarine'
  /** Ships lying there by type as counted; the eye's count alone gives `count` and the heavy types. */
  count: number
  types: Partial<Record<ShipType, number>>
  /** Aircraft on its fields, where a film gave them. */
  aircraft?: number
  /** Cloud hid part of it: the figures are the least there can be. */
  partial?: true
  /** The film has been read; until then this is the eye's count. */
  film?: true
}
// in StaffEstimate:
/** The last two looks at each enemy base, the newer first. */
looks: Record<string, Look[]>
/** Its own bases the enemy has been seen to look at, and when. */
lookedAt: Record<string, SimTime>
```

`placeGroups` changes in three places, and stays one pass:

1. Contacts and looks are taken together, the newest first. A look younger than `LOOK_HOLDS_SECONDS` (7 days) places
   the heavy ships it counted at its base, `from: 'look'`, `asOf` its time, less any the pass has already placed
   (`put` does that now). A contact older than the latest look at the port it would be put to is not put there: the
   look counted what was in the harbour, those ships among them.
2. The rest are shared among the fleet bases by the list, as now, but a base looked at within `LOOK_HOLDS_SECONDS`
   takes no share: what was there was counted. So a look that finds a harbour empty moves the fleet, on paper, to the
   harbours not yet looked at. If every one has been looked at, the rest are shared as now and the view marks them
   "not found" (section 8).
3. `seenLately` counts the ships of the looks made in the last day beside the day's contacts. So a look can strike
   claims by the count (`strikeByCount`), with no new rule: nine carriers counted at an anchorage where the staff
   held five afloat strikes four claims. A contact last seen before the look and within 60 miles of the base is
   left out of that count: it may be the same ships gone in.

A film's count of aircraft sets `fields[baseId]` (`aircraft`, `asOf`, and a new `counted: true`): while it is
remembered (`FIELD_MEMORY_SECONDS`) it stands in place of "the most seen in the air", unless more are seen in the air
than were counted.

**Plans say what they rest on.** `Weighing` (`ai/risk.ts`) gains two things, worked out when the weighing is made
and kept with the plan:

```ts
/** The placed groups and fields that counted against it, the heaviest first. */
rests: { baseId?: string; at: Position; from: PlacedGroup['from']; asOf: SimTime; worth: number }[]
/** Whether the staff would go were the groups placed by the list, and those older than `STALE_SECONDS`, not there. */
goIfAbsent?: boolean
```

`goIfAbsent` is `weigh` run a second time without those groups, and only where the first said no. The reason given
to the player gains one or two sentences from them, made by rule: "They are placed there by the list: nobody has
seen Truk." or "That is from a look nine days old." and, where `goIfAbsent`, "If they are not there the staff would
go." `plansView` gives each plan the bases a look could settle and, for each, the nearest squadron of the side that
can reach it, or none.

**The staff's own looks.** `SetStaff`'s `staff` gains `looks` (in name order, after `convoys`). Where it is on, and
always for a side the computer plays, the staff orders a look each day (`intel/staffLooks.ts`):

- at each base a plan of its own held on the odds rests on, where `goIfAbsent` and a squadron can reach it, not more
  often than every `STAFF_LOOK_EVERY_SECONDS` (3 days) for one base;
- at a base it means to raid for its ships (`OrderBaseAttack` with `what: 'ships'`), on the morning of the raid, from
  the raiding force itself where that is a carrier force. A raid on ships whose look finds fewer than
  `WORTH_A_RAID` (a quarter) of the worth expected is turned on the airfield or the stores instead, or called off,
  as the staff weighs it.

It never looks more than that. A side that looks at everything every day tells its enemy everything it is thinking
of.

**Being looked at.** Where the enemy's `look` flight was detected within 30 miles of a base (by the rules that find
a raid), that base's side is told: "An enemy aircraft was over Truk at 07:12 and dropped nothing", and
`lookedAt[baseId]` is set. Nothing is told where it was not detected. Then, each day for `LOOKED_AT_SECONDS` (14 days),
for a looked-at base where heavy ships of the side lie, its staff weighs staying: the ships and aircraft there
against every enemy carrier the estimate does not hold in sight somewhere else, as if they stood 200 miles off at
dawn, with the enemy bombers in reach. Where that says no, the staff plans to move them to the port `refuge` gives
(`ai/carriers.ts`: the nearest that is not an anchorage, not under attack, and out of reach of the enemy's fields):
a plan of a new kind, `withdraw`. The computer's side orders it the next day. The player's staff proposes it, and
that is one of the stops (call 8): "Enemy aircraft photographed Truk this morning. The staff expects a carrier raid
and proposes to move the fleet to Palau. Hold, or Go."

In 1942 a look at Truk frightens nobody: the fleet there can fight what might come, and the weighing says stay. In
1944 it empties the harbour, as it did. The looker's answers are the historical ones: look with a submarine, which is
not seen (stage 4); look and strike the same morning from the carriers; or do not look, and raid on what the radio
says.

| Constant | Value | Standing |
| --- | --- | --- |
| `LOOK_AIRCRAFT` | 1 to 3 | Judgement |
| `LOOK_NMI` | 10 | Judgement |
| Cloud that hides part, all | 0.4, 0.7 | Judgement |
| `FILM_SECONDS` | 2 hours after landing | Judgement |
| A type put up a class | 1 in 4 | The code's rule for an aircraft's report |
| The eye's count | within a third | The code's rule for a contact barely made out |
| Aircraft on a field | within a tenth | Judgement |
| `LOOK_HOLDS_SECONDS` | 7 days | Judgement. Rabaul's count fell by a quarter in eight days [Wk-BS] |
| `STALE_SECONDS` | 3 days | Judgement |
| `STAFF_LOOK_EVERY_SECONDS` | 3 days | Judgement |
| `WORTH_A_RAID` | 0.25 | Judgement |
| `LOOKED_AT_SECONDS` | 14 days | Judgement. Truk was seen to be photographed in "the first week of February" and struck on the 17th [Wk-Hail] |

Files: `intel/looks.ts`, `intel/staffLooks.ts` (new); `air/types.ts`, `air/flights.ts` (the mission); `command.ts`;
`ai/estimate.ts` (`looks`, `lookedAt`, the three changes); `ai/risk.ts` (`rests`, `goIfAbsent`); `ai/plans.ts` (the
kind `withdraw`); `staffView.ts` and `view.ts`; `state.ts` (`STATE_FORMAT`).

### 6.2 Warnings (stage 2)

A warning is a major enemy operation as a side's staff understands it before it lands. It replaces the single roll
of `drawOut.known` and the earlier design's decrypt of an operation (ID 4.3 A), which gave one answer, right or
wrong, with nothing to do about it.

```ts
/** An enemy operation as a side's staff understands it before it lands (`estimate.warnings`). */
export interface Warning {
  id: number
  /** What it is of, which its holder is never shown: the enemy staff's plan, or a force a player sent. */
  of: { planId: number } | { taskForceId: number }
  /** A landing or a fleet operation ordered days ahead; or one night's run. */
  scale: 'operation' | 'run'
  grounds: 'decrypt' | 'gathering' | 'traffic'
  first: SimTime
  /** The bases it may be meant for, the likeliest first, each with its chance. The rest of 1 is "somewhere else". */
  objective: { baseId: string; chance: number }[]
  settled?: SimTime
  /** The days between which it is to arrive. */
  window?: { from: SimTime; to: SimTime }
  /** The fewest and the most carriers with it, and whether it brings transports. */
  carriers?: [number, number]
  transports?: boolean
  /** The base it is gathering at or sailed from, where that is known. */
  from?: string
  /** Messages read so far. */
  pieces: number
  test?: { baseId: string; sent: SimTime; due: SimTime; result?: 'echo' | 'none' }
  tests: number
  ended?: { time: SimTime; how: 'arrived' | 'calledOff' | 'lapsed' }
}
```

**Orders go out before ships sail.** Today the staff forms and sails an operation on the day it decides on it, so
the longest warning there could be is the passage. The record is otherwise: the first firm readings of Midway were
of mid-May, for a landing on 4 June (3.2). So an operation that is to draw the carriers out (`drawOut`) or to land on
a base with carriers in support is **ordered** `ORDERS_AHEAD_SECONDS` (14 days) before it sails: the staff keeps the
plan with the standing `intended` (which the plan store has and nothing yet uses) and the day it sails, gathers for
it, and on that day weighs it again and sails it or calls it off. A run, a bombardment or a convoy is ordered the
day it sails, as now. This is a change to the theatre staff's code and is the largest seam in the design (section
10).

**Messages.** An operation sends `OPERATION_MESSAGES` for each of its forces, `min(8, 2 + ceil(ships / 4))` as in
ID 4.3 A, spread evenly from the day it is ordered to the day it is due. Each is read with the chance `copied ×
read` of the reader's entry in `src/data/signals/` on the day it is sent (ID 5.1). Each message read gives one, two
or all three of the objective, the day and the forces (one of the seven sets, drawn evenly), `hours` later.

**The objective, and odds that are true.**

1. *The candidates.* The first message read that bears on the objective makes the list: the true objective and two
   others. For a `drawOut` the others are the next bases on the enemy staff's own list of those it weighed
   (`wanted`, `ai/theatre.ts`); for any other operation, the bases with a garrison nearest the true one, of either
   side (a run goes to the enemy's own men), each at least 100 miles from the others so that the choice matters. So
   for Midway they are Johnston Island and the like, which is right.
2. *The figures.* A chance `c` for the favourite is drawn evenly from 0.5, 0.6 and 0.7. The figures shown are `c`,
   then 0.30 and 0.15 (for `c` 0.5), 0.25 and 0.10 (0.6), or 0.20 and 0.05 (0.7), and 0.05 for "somewhere else".
3. *Where the truth goes.* The true objective is given its place on the list by those same figures: first with
   chance `c`, second with the second figure, third with the third, and left off the list with chance 0.05 (the list
   is then three wrong bases). So the figures are true by construction: of all the warnings that say "Midway, 6 in
   10", six in ten are for Midway.
4. *Settling.* Each later message that bears on the objective settles it with chance `SETTLES` 0.4: it names the
   place in clear. A settled warning names the true objective, whichever was the favourite. Because the chance of
   settling does not depend on whether the favourite was right, a warning that has not settled is still worth exactly
   the figures it shows.
5. *The reader may disbelieve it.* Nothing forces the fleet to go. Theobald's choice (3.2) is open to the player.

**The day and the forces.** The first message on the day gives a window of 12 days holding the day the operation is
due as its orders stand; the second, 6; the third, 2. The first on the forces gives the carriers as a range two wide
that holds the truth, and whether transports are with it; the second gives the number. Both are true of the orders
at the time: an operation that is put back, or a force turned at sea, makes them out of date.

**Sailing days.** For each of the reader's forces with a carrier, and each base where carriers lie, the view works
out the last day it can sail and be at each candidate on the first day of the window, at its cruising speed. It is
shown on the warning: "Enterprise and Hornet, Nouméa: sail by 21 May for Midway, 22 May for Johnston Island." This
is derived, never stored.

**The test.** While the grounds are `decrypt`, the objective is not settled, and no test is out, the reader may
order one on any candidate: `{ type: 'TestWarning'; warningId: number; baseId: string }`. The base sends a false
report of a shortage in plain language. The answer is due after `TEST_SECONDS`, drawn evenly between 2 and 4 days
(3 or 4 days in the one case, 3.3). When it is due, an echo is read with chance `1 − (1 − q)³`, `q` being
`copied × read` on that day (the enemy's report of it is taken as three messages): 0.56 at the best of spring 1942,
0.32 at half that, nothing once the code has changed.

- An echo on the true objective settles the warning.
- An echo on any other base strikes that base from the list, and the rest are raised in proportion.
- No echo leaves the figures as they were, and they are still true: silence is as likely either way.

A warning may be tested twice (`TESTS`). The price is time. The answer may come after the sailing day.

**What the staff does with it.** The reader's staff acts on a warning by the orders for risk it has been given
(`risk` in the fleet's orders): at `high` when the favourite stands at 0.5 or more, at `medium` at 0.6 or more, at
`low` only when it is settled. Acting is what it does now on `drawOut.known`: the carriers stand off the base
(`contest` in `ai/carriers.ts`) and the estimate places the enemy's carriers there, `from: 'signals'`
(`signalled`). Below its mark the staff does nothing and says why on the plan: "The objective is read as Midway, 5
in 10. The staff will not uncover the South Pacific on that." The player may order it against advice, as with any
plan. The computer's side, when it reads, follows the same rule: so a player commanding Japan meets an enemy who
sometimes knows, sometimes half knows and stays put, and now and then is waiting in the wrong place.

**By arithmetic** (200,000 trials of the rule in a scratch script, not in the game):

| `copied × read`, and the messages sent | Any word | Objective named | Settled, untested | Settled, favourite tested twice | Staff at `medium` goes, and rightly: untested, tested | Goes to the wrong place: untested, tested |
| --- | --- | --- | --- | --- | --- | --- |
| 0.24 (15 April to 27 May 1942), 12 | 0.96 | 0.83 | 0.27 | 0.58 | 0.51, 0.68 | 0.13, 0.05 |
| 0.24, 5 | 0.75 | 0.52 | 0.06 | 0.32 | 0.26, 0.40 | 0.11, 0.04 |
| 0.12 (March to mid-April 1942), 12 | 0.78 | 0.57 | 0.09 | 0.26 | 0.30, 0.38 | 0.11, 0.07 |
| 0.06 (to February 1942), 12 | 0.52 | 0.34 | 0.03 | 0.09 | 0.16, 0.19 | 0.08, 0.06 |

The constant this replaces gives the right base, at once and for certain, 0.7 of the time from April 1942 and 0.2
before. In the same trials the figures shown came true as stated: favourites given as 0.5, 0.6 and 0.7 were right
0.50, 0.60 and 0.70 of the time, before and after a test without an echo.

**A run tonight.** A force that sails without orders ahead (a run, a bombardment, a reinforcement) makes a warning of
scale `run` by the same rule, with `c` drawn from 0.7, 0.8 and 0.9 (and beside them 0.20 and 0.05; 0.10 and 0.05;
or 0.05 and no third): a run is announced to the garrison it is for, and the place is seldom in doubt (judgement;
the one case read is 3.2). It does not stop the clock. It shows on the staff's plan to bar the run (`barrier`),
which gains the sentence "Signals: a destroyer run to Guadalcanal tonight, 8 in 10", and the player orders or holds
that plan as now. Eight destroyers send 4 messages; at 0.24 one at least is read 0.67 of the time, at 0.12 0.40.

**Turning at sea.** A force whose orders are changed at sea, so that its route ends at another base more than 100
miles from the first, sends 2 messages. Read, they change the warning (a new list is drawn by the rule above, and
the reader is told the objective has changed). Unread, the warning stands and is wrong. The earlier design had such
a turn send nothing, which let a player fool the computer's codebreakers every time for nothing.

**Warnings without a code.** Two other grounds make a warning with no odds on it. Japan has only these; the Allies
have them too, and nothing else while the code is not read.

- `traffic`: an operation is noticed by the volume of its messages (ID 4.3 B): "Heavy traffic from Pearl Harbor. A
  major movement is preparing." The warning has `from` and nothing else.
- `gathering`: a look counts `GATHERING_TRANSPORTS` (12) or more transports and landing ships at a base. The warning
  has `from` and the count.

Neither names an objective. The card lists what lies within reach instead: the reader's bases within `REACH_NMI`
(2,500 miles) of `from`, the six where the reader has most men and aircraft, nearest first, each with its distance
and the days the reader's own fleet would take to get there. There are no chances on it, because nobody has read
anything.

Either becomes `settled` in the staff's eyes by what the theatre staff's code already watches for: ships seen going
in to a base with men aboard (`goingIn`), or a base shelled by heavy ships.

**What stops the clock:** the first word of a warning of scale `operation`; a change in its objective (settled,
struck, changed); and the day before the last sailing day of the nearest carrier force not already ordered. Nothing
else about a warning stops it.

| Constant | Value | Standing |
| --- | --- | --- |
| `ORDERS_AHEAD_SECONDS` | 14 days | Judgement. With the passage it gives about 19 days from first word to landing, which is the record for Midway [P2] |
| `OPERATION_MESSAGES` | `min(8, 2 + ceil(ships / 4))` | Judgement (ID 4.3) |
| Stated chances | 0.5, 0.6, 0.7; a run 0.7, 0.8, 0.9 | Judgement |
| "Somewhere else" | 0.05 | Judgement |
| `SETTLES` | 0.4 | Judgement |
| Window of days | 12, 6, 2 | Judgement. "Between 30 May and 10 June" on 17 May; right to the day on 25 May [P2] |
| `TEST_SECONDS` | 2 to 4 days | The one case took 3 or 4 [P2] |
| An echo read | `1 − (1 − q)³` | Judgement |
| `TESTS` | 2 | Judgement |
| The staff acts at | 0.5 `high`, 0.6 `medium`, settled `low` | Judgement |
| `GATHERING_TRANSPORTS` | 12 | Judgement |
| `REACH_NMI` | 2,500 | Judgement: the reach the staff's own code gives an operation (`DRAW_OUT_REACH_NMI`) |

Files: `intel/warnings.ts` (new); `ai/theatre.ts` (`drawOut`: orders ahead; the roll and `WARNING_CHANCE` go);
`ai/carriers.ts` and `ai/estimate.ts` (read `warnedBases(estimate, time)` in place of `drawOut.known`);
`ai/plans.ts`; `command.ts` (`TestWarning`); `data/schema.ts` and `src/data/signals/` (ID 5.1); `staffView.ts`.

### 6.3 Radio: silent, open, pretending (stage 3)

This needs the earlier design's radio picture first: placements by traffic analysis and fixes by direction finding
(ID 4.3 B and C), for both sides, with its data. Those stand as written, with one addition: a force's own orders.

**The order.** `BattleOrders` (`unit/taskForce.ts`) gains `radio?: 'open' | 'pretend'`, set by `SetBattleOrders`.
Unset, a force keeps silence at sea and speaks only when it must (ID 4.3 C: in action, under attack).

- **Open.** The force transmits every hour. The enemy's direction finders fix it by ID 4.3 C's rule, and his analysts
  class it by what it is: carrier traffic where it has a carrier with aircraft, heavy ships otherwise. It is placed
  in his estimate where it is fixed, `from: 'signals'`, as two ships of the kind, or fewer if he believes fewer
  unplaced. His staff adds a search over a placement at sea, and weighs it as it would a contact; a strike still
  needs a sighting. This is the lure: Bait Division, and Ozawa off Cape Engaño (3.4).
- **Pretend.** As open, but the traffic is a carrier force's whatever the ships are. It needs two ships, one of them
  a heavy cruiser, a seaplane tender or larger (the one case: a tender and a heavy cruiser, 3.4). A force lying in
  port may pretend too: that is how a fleet that has sailed in silence is made to seem still at its moorings.

**How a fake fails.**

1. *It is seen.* A contact made out to its types on a pretending force shows no carrier. The placement is struck,
   and the enemy is told: "The carrier traffic near the New Hebrides is false: a tender and a cruiser were sighted
   there." Nothing more from that force is believed.
2. *The count will not bear it.* Carriers sighted or looked at elsewhere are placed first; a radio placement gets
   only what is left unplaced (`put`, as now). A fake cannot add carriers to the enemy's list, only misplace them.
3. *It is seen through.* Each day the enemy's analysts judge it false with chance `SEEN_THROUGH` 0.1, as Tokyo's
   operator was known by his hand (3.4). He is told, and nothing more from that force is believed.

**What a fake does.** It moves `groups` in the enemy's estimate, so his staff's weighings move: an operation goes
ahead because two carriers are heard a thousand miles away, or a run is held because they are heard close. Against a
player it puts a false mark on the chart, labelled as what it is: heard, not seen.

**Reading what he believes** (the Allies, while `read` is above 0). Each day, with chance `copied × read`, the
reader learns one thing the enemy's staff holds about the reader's own carriers, drawn from the enemy's `groups`:
"Decrypt: Japan places two of our carriers in the Coral Sea, by radio." or "...at Pearl Harbor, unseen for three
weeks." or "...200 miles north-east of Midway, sighted this morning." It is how the Allies learn that a fake has been
swallowed, or that a silent sortie was found. Japan never has it and must judge by what the enemy does.

**Carriers heard leaving port.** When a force with a carrier whose aircraft are aboard leaves a base or comes in to
one, the enemy hears its aircraft with chance `copied × CHATTER` (0.5) and is told: "Carrier aircraft heard working
near Pearl Harbor on the 30th: carriers are sailing or arriving." He cannot tell which (3.5). A base heard at for
days and then silent is its own news: where the enemy's traffic analysis has placed heavy ships at a base and
hears nothing of them for `GONE_QUIET_SECONDS` (2 days), he is told "The carriers heard at Truk until the 25th have
gone silent", and the placement is marked so. It is not removed: he does not know where they went.

**The computer's side does it too.** When its staff orders an operation of scale `operation` and has a seaplane
tender or a heavy cruiser and one more ship more than 1,000 miles from the objective and not needed, it sets them
to pretend from the day the operation sails until it lands: one fake an operation at most. So the player's radio
picture is sometimes false, and the cure is a look. Its staff does not use lures; that is left until fakes have been
measured (section 14).

| Constant | Value | Standing |
| --- | --- | --- |
| Ships needed to pretend | 2, one a heavy cruiser, a tender or larger | The one case [P2] |
| `SEEN_THROUGH` | 0.1 a day | Judgement. It happened once in the sources [P2]; no rate is given anywhere |
| `CHATTER` | 0.5 | Judgement. The fact is sourced for American carriers before 22 May 1942 [P2] |
| `GONE_QUIET_SECONDS` | 2 days | Judgement |
| A radio placement | 2 ships of the kind | Judgement |

Files: `intel/signals.ts` (ID 4.3 B and C, and the above); `unit/taskForce.ts`; `ai/estimate.ts`; `ai/theatre.ts`
(the staff's fake); `detect/contacts.ts` (a fake seen).

### 6.4 Watchers (stage 4)

Four kinds of standing look. All put a `Look` or a contact into the estimate by the rules of 6.1; none needs a new
structure there.

**Coastwatchers.** The stations, their sight and their loss are the earlier design's (ID 4.4 and 5.2), with two
changes. A station that overlooks a harbour counts it at dawn and dusk as a `Look` with `by: 'coastwatcher'` and
the film's accuracy, in place of that design's count of the heavy ships at noon (sourced now: Mason's count of 61
ships by class, 3.6). And the player is asked about a station twice, never otherwise:

1. *Hunted.* On each day a station reports, the occupier's direction finders fix it with chance `STATION_FIXED`
   (1 in 200). When one is fixed, the occupier's side is asked whether to hunt it (below); if he does, the station is
   `hunted` for 14 days and its side is told: "Japanese patrols are searching the hills above Buin." The owner
   chooses. Keep it on the air: while hunted it is lost with chance `HUNTED_ON_AIR`, 1 in 30 a day, which is nearly 4
   in 10 over the fortnight. Silence it for the fortnight: it runs only the earlier design's standing risk (1 in 450
   a day for a station with country to hide in) and reports nothing. Or have it taken off by the nearest submarine
   or flying boat: it is out of the war until landed again. Left unanswered for a day, the staff silences it.
2. *Landed.* Where the staff intends a landing and a site for a station lies within 60 miles of the objective with
   no station on it, and a submarine of the side is within 3 days, the staff proposes to land one: "Land watchers on
   Vella Lavella before the landing? Grampus is two days away." The boat is off her patrol for the passage and a
   night inshore. `src/data/coastwatchers/` gains `site` entries for the places parties were landed [WHN].

**Hunting them** is the occupier's decision, and the only one Japan has about coastwatchers: "Direction finders have
fixed an enemy transmitter in the hills above Buin. Send a patrol?" A patrol is `HUNT_MEN` (100, the number landed
to take Mason, 3.6) of the garrison of the nearest base, who for 14 days are not counted in its defence or its
labour. The computer's side hunts where the base has the men to spare by the bases design's count.

**A submarine on watch.** The submarine design's scouting patrol (its `task: 'scout'`), set off a base: she reports
heavy ships leaving or entering as contacts, after dark, and holds her fire until she has reported. She sees what
passes the entrance and nothing inside. Her report can be fixed by direction finding. This design adds only the
words on the chart and the plan: "watched by a submarine since the 12th: nothing has left."

**A submarine's floatplane.** A submarine whose class carries an aircraft may be given `OrderLook` on a base within
the aircraft's radius. It flies at dawn, or by night under a moon more than half full; it gives the eye's count
only; it is detected as any aircraft is; and it is lost on its return with chance `FLOATPLANE_LOST` 0.3 (of five
flights by one boat, two were lost: 3.1). A boat that loses hers has none until she is next in port.

**A flying boat refuelled on the way.** A look by flying boats may name a base to refuel at, `via`: an anchorage
with no garrison and no enemy ship lying there, where a submarine of the side is lying when the flight arrives. Each
leg may be as long as the type's range, since it is flown one way. If an enemy ship is there the submarine reports
it and the flight is called off. The enemy's answer is to keep a ship there, and his staff proposes it once such a
flight has been detected over one of his bases, or a decrypt has shown the preparations: "A Japanese flying boat
over Pearl Harbor can only have refuelled at French Frigate Shoals. Station a ship there?" (3.1). This is last in
the stage and can be left out without loss to the rest.

| Constant | Value | Standing |
| --- | --- | --- |
| `STATION_FIXED` | 1 in 200 a day it reports | Judgement. Sourced only that both stations on Bougainville were fixed by radio detection [WHN]; how long it took was not found. With fifteen stations reporting on half their days it gives about one hunt a month |
| `HUNTED_ON_AIR` | 1 in 30 a day | Judgement: the earlier design's rate for a station with nowhere to hide (ID 4.4) |
| Hunted for | 14 days | Judgement |
| `HUNT_MEN` | 100 | The one case [WHN] |
| A site within | 60 miles | Judgement |
| `FLOATPLANE_LOST` | 0.3 | Fitted to two of five [CF-I10]: a small sample |

Orders, each in its place by name in the `Command` union: `{ type: 'LandWatchers'; taskForceId: number; siteId:
string }`; `{ type: 'OrderStation'; stationId: string; order: 'onAir' | 'silent' | 'takeOff' }`, which may be
changed at any time while the station lives; and the occupier's answer about a patrol, which is a decision of the
kind the game has already (`Decide`), since he is never given the station's id. `state.coastwatchers` gains
`hunted?: SimTime` and `silent?: true` for each station.

Files: `intel/coastwatchers.ts` (ID 4.4, and the above); `intel/looks.ts`; `command.ts`; `data/schema.ts` (`site`);
the submarine design's files for a boat on watch, her floatplane and her passengers.

### 6.5 The new code book (stage 5, if the user wants it)

The Allies' reading follows the dates in `src/data/signals/`, which are history: it stops on 28 May 1942 and
returns months later. A player commanding Japan may bring the next book in early: `{ type: 'ChangeCode' }`. It
cannot be earlier than the day the book was first meant for (1 April 1942 for the book of 28 May: 3.7), and it
takes effect only after every battleship and carrier of the fleet has lain in a port for `ISSUE_SECONDS` (7 days)
together, since the books go out by hand. From that day the reader's `read` is 0 until the date the data next
gives a figure for.

The Japanese player is never told that the code is read; the decision is whether a week of the whole fleet in
harbour, in the spring of 1942, is worth a precaution. The computer's Japan never does it. This is the weakest-found
piece of the design: the dates are sourced, and why the change was put off twice was not found, so the week in port
is judgement. It is separable, and the recommendation is to decide on it after stages 1 to 3 have been played.

## 7. Three worked scenes

Each is one way a stretch of the war could go under the rules of section 6. The game's war is not scripted: the
operations are the staff's own, the dates are for illustration, and where a roll decides, the odds are given. Each
entry says which stage it needs. Distances are from the game's base files; steaming times are arithmetic.

### 7.1 The Allies, 16 May to 4 June 1942: the stake

The player commands the Pacific Fleet. Enterprise and Hornet are at Nouméa; Yorktown is in dock at Pearl Harbor
until the 27th. On 14 May Japan's staff ordered its operation to draw the carriers out, against Midway, to sail on
the 28th (orders ahead, 6.2). Its two forces will send twelve messages between the 14th and the landing; eight of
them before the code changes on the 28th, each read 0.24 of the time. The chance that at least one is read is 0.89.

**16 May, 14:05. The clock stops** (stage 2). A card opens, and the three bases are ringed on the chart:

```
WARNING · signals intelligence · first word 16 May 14:05 · 1 message read
Japan is preparing an operation with its carriers.

Objective    Midway             6 in 10
             Johnston Island    1 in 4
             Palmyra            1 in 10
             somewhere else     1 in 20
Due          between 29 May and 9 June
Forces       not read

Last day to sail      Midway    Johnston I.   Palmyra
Enterprise, Hornet    22 May    23 May        23 May     (Nouméa, 20 knots)
Yorktown              26 May    27 May        27 May     (Pearl Harbor, in dock to 27 May)

The staff   Would send the carriers to Midway on 6 in 10 (its orders are for medium risk).
            That uncovers the South Pacific: the convoy to Efate would sail without cover.

[ Test Midway ]  [ Test Johnston Island ]  [ Test Palmyra ]              [ Hold ]  [ Go ]
```

The player has three courses. *Go now*: four times in ten the carriers end 813 miles from Johnston Island or 1,599
from Palmyra, two to three days late, with the landing ashore. *Test and wait*: an answer comes in two to four
days, by the 20th at the latest, and the carriers at Nouméa must sail by the 22nd; there is time for one test, and
for a second only with luck. *Hedge*: bring the carriers to Pearl Harbor now, 3,350 miles and seven days. From
there Midway is 2.4 days, Johnston Island 1.5, Palmyra 2.0, and the last day to sail becomes the 26th. That decides
nothing about the objective and gives up the South Pacific today.

The player presses Test Midway, holds the staff's plan, and orders the two carriers to Pearl Harbor. Two decisions.

**16 May, 14:20** (stage 3). The carriers are leaving the South Pacific, and Japan's staff will weigh its next
move there on where it believes them. The player forms the seaplane tender and a heavy cruiser at Nouméa into a
task force, sets Radio to Pretend, and sends them into the Coral Sea. The carriers sail silent, which is the
default. One decision.

**19 May, 08:40. The clock stops** (stage 2). The test's answer is due. 56 times in 100:

> Echo read: a Japanese report of the 18th says the objective is short of fresh water. **The objective is Midway.**

The card's four lines of odds become one: "Midway, settled." The staff's plan changes from held to ordered: the
carriers are to stand north-east of Midway from 29 May. The other 44 times the card says "No echo. The figures
stand", and the hedge has earned its cost: with the carriers due at Pearl Harbor on the 23rd and the last sailing
day now the 26th, there is time to test again.

**21 May, 03:10** (stage 2). A second message is read. Nothing stops; the card changes: "Due between 1 and 6 June.
Forces: 4 or 5 carriers, with transports." The sailing days move with the window.

**22 May, 17:00** (stage 3). On the Signals tab: "Decrypt: Japan places two of our carriers in the Coral Sea, by
radio." The fake has been swallowed. On most days nothing of the kind is read and the player does not know.

**26 May, 20:15** (stage 4). The staff asks: "Decrypt: Japanese flying boats are to refuel from a submarine at
French Frigate Shoals and look at Pearl Harbor about the 30th. Station a ship there?" The player says yes; a
destroyer sails that night. One decision. On the 30th nothing comes.

**28 May, 00:00.** A message, and no stop: "The Japanese fleet code changed today. Nothing sent since midnight is
read." The card says "Last read 26 May." Whatever Japan changes now will not be known. The same morning: "The
carriers heard in home waters until the 26th have gone silent."

**28 May, 10:00.** Enterprise and Hornet sail from Pearl Harbor, silent. Yorktown follows on the 30th. Each sailing
is heard in Japan one time in four (stage 3), as "carrier aircraft working near Pearl Harbor: sailing or arriving".

**3 June, 09:25.** A flying boat from Midway sights transports 700 miles to the west. From here it is the game as
it is now.

In 19 days: six decisions (test, hedge, fake, the plan, the guard ship, the sailing), and two stops.

**Across the table.** A player commanding Japan in the same weeks has these, and reads nothing:

- *14 May.* The staff proposes the operation. Its reason: "The enemy is believed to have four carriers: two at Pearl
  Harbor, by the list, unseen since December; two sighted off the Solomons on the 15th. If those at Pearl Harbor
  are not there the odds are better." There is a Look at Pearl Harbor button, and it is greyed: nothing is within
  reach. Beside it: "Flying boats from Wotje can reach it by refuelling from a submarine at French Frigate Shoals
  (1,601 and 483 miles)." The player orders it for the 30th. On the 30th the submarine reports: "An enemy ship is
  anchored in the lagoon. The flight is called off." Sail blind, or put the operation back a week and send a
  submarine with a floatplane?
- *20 to 27 May.* The chart shows a carrier mark in the Coral Sea, labelled "by radio". The staff counts two
  carriers there, so two at most near Hawaii, and advises going on. The player may doubt it, and can check: a search
  from Tulagi over the fix. If the search finds them: "The carrier traffic in the Coral Sea is false: a tender and a
  cruiser were sighted there." Then where are the carriers?
- *25 May.* "Pearl Harbor's traffic has doubled, and two messages in five are urgent. A movement is preparing."
- *27 May.* The submarine line between Hawaii and Midway will be on station on 3 June; the operation is due on the
  4th. Wait two days for it, or go?

### 7.2 Japan, 1 to 14 June 1944: where will it fall?

The player commands the Combined Fleet. The carriers are at Tawi-Tawi. The enemy's fleet was last counted at Majuro
24 days ago. Japan reads no code: everything below comes from looks, the radio picture and what is sighted.

**1 June, 08:00** (stage 1). The staff's plans, with no stop. At the top: "The fleet to give battle when the enemy
lands: held. The enemy is believed to have 15 carriers, placed at Majuro by a look 24 days old. Nobody has looked
since." The Look at Majuro button is greyed, with its reason: "Out of reach. The flying boats at Truk are 1,156 miles
away and can go 1,050. From Nauru it is 527." A second line: "I-10, 400 miles north-east of Majuro, carries a
floatplane" (stage 4).

Two ways to find out. Move flying boats to Nauru: two days, and Nauru is bombed most weeks. Or send I-10 into the
approaches of the enemy's main anchorage, where his escorts hunt, and risk her aircraft (lost three times in ten).
The player sends I-10. One decision.

**3 June** (the submarine design's picket lines). Seven boats are free. The staff proposes a line north of the
Admiralties, on the track the enemy's carriers took to Hollandia; the alternative is east of the Marianas. The
player's guess about the objective is being asked for early, and paid for in boats: if the line's orders are read
(Japan cannot know), the boats will be hunted along it one by one. One decision.

**5 June, 19:00. The clock stops** (stage 2, without a code).

```
WARNING · traffic · first word 5 June 19:00
Heavy traffic from Majuro and Pearl Harbor. A major movement is preparing.

Objective    not known
Due          not known
Forces       not known

Within reach of Majuro           The fleet from Tawi-Tawi, 18 knots
Wake        778 miles            6.6 days
Truk      1,156                  4.4
Rabaul    1,328                  4.7
Saipan    1,577                  3.8
Biak      2,162                  2.4
Palau     2,189                  2.0

[ Test ]  [ Test ]  [ Test ]                                             [ Hold ]  [ Go ]
```

No odds: nobody has read anything. The Test buttons are greyed, with the reason. The staff does nothing on it.

**9 June, 21:10. The clock stops** (stages 1 and 4).

> I-10's aircraft was over Majuro at 20:40 by moonlight. **The anchorage is empty.** The aircraft capsized
> alighting and is lost; the crew is aboard.

The 15 carriers leave Majuro on the chart and become "not found". The warning gains a line: "If the fleet sailed
on the 6th it can be off Saipan on the 10th, Palau or Biak on the 12th." The staff proposes moving the fleet to
Davao (370 miles; from there Saipan is 3.0 days, Palau 1.2, Biak 1.8). It costs oil, and Davao is nearer the
enemy's submarines. The player moves. One decision.

**11 June, 13:20** (as built now). "Saipan, Tinian and Guam are under attack by about 200 carrier aircraft." By
evening the base air force claims two carriers sunk. The staff's count of carriers afloat falls from 15 to 13 and
its odds improve. It still holds: "Carriers have raided and gone before. No transports have been seen." The card
names what would settle it: transports going in, or heavy ships shelling.

The player has two decisions. Go now, and be off Saipan on the 14th if it is a landing, or 1,277 miles from Davao
with the oil spent if it was a raid. And the claims: believe them, or strike them? The player does neither, and
orders a look instead: a search from Guam at dawn over the last fix.

**12 June, 06:50** (stage 1's rule on claims). "15 carriers in four groups, 190 miles east of Guam." Both claims
are struck by the count. The odds go back to what they were. The player's airmen sank nothing.

**13 June, 09:00.** "Battleships are shelling Saipan." **14 June, 07:30. The clock stops**: a flying boat from Truk
sights "about 40 transports 300 miles east of Saipan, heading west". The warning is settled by the staff's own rule,
the plan changes to ordered, and the fleet sails from Davao that morning, three days out.

In 14 days: five decisions (the look, the line, the move, wait or go, the claims), and three stops.

**Across the table.** The Allied player in the weeks either side reads about a quarter of what is sent. The picket
line's orders are read on 20 May, and the decision is whether to spend a group of destroyer escorts rolling it up.
Three submarines can watch three of the exits from the Philippines, and the player chooses which. On the 15th one of
them reports the fleet coming out, after dark. On the 18th a direction-finding fix, good to 40 miles, puts the
enemy 355 miles to the west-south-west: go for him and uncover the landing, or stay?

### 7.3 The Solomons, 29 and 30 November 1942: tonight's run

The player commands the South Pacific. Japan holds the north of the Solomons and feeds its men on Guadalcanal by
destroyer at night. The fleet code is being read again in small part: 0.12, the earlier design's figure for
November 1942, which is from memory, though that a message about a run was read on 29 November is sourced (3.2). A
coastwatcher station stands in the hills above Buin, 15 miles from the anchorage at Shortland where the runs start.

**29 November, 13:10** (stage 2). No stop. A new line at the top of the staff's plans:

> **Bar tonight's run.** Signals: a destroyer run to Guadalcanal for the night of the 30th, 8 in 10 (Munda, 1 in
> 10). Forces not read. Five cruisers and six destroyers from Espiritu Santo, 558 miles: sail by 23:30 at 27 knots
> to be off Lunga by 20:15 tomorrow. The staff advises Go. Japan's carriers are placed at Truk, by radio, two days
> old. **[ Hold ] [ Go ]**

Eight destroyers send four messages; at 0.12 one at least is read 0.40 of the time. This is one of those nights.
The player presses Go. One decision.

**29 November, 15:40. The clock stops** (stage 4).

> Malabita Hill, above Buin: Japanese patrols are in the hills. The station's transmissions have been fixed.
> Tonight's run sails under this station's eyes.
> **[ Keep it on the air ]** lost 1 day in 30 while hunted · **[ Silence it ]** for 14 days · **[ Take it off ]**
> the nearest submarine is 3 days away

The player keeps it on the air for tonight. One decision.

**29 November, 23:05** (stage 4). "Malabita Hill: 8 destroyers left Shortland at 22:40, heading north-east." The
plan's reason now reads "8 destroyers, seen leaving Shortland". The decrypt and the watcher agree. The cruisers
sail at 23:30.

**30 November, 06:00.** The player silences the station. It is one click on the alert, which stays pinned while the
hunt lasts.

**30 November, 08:30** (as built now). "Morning search: nothing in the Slot to 250 miles." The run left heading
north-east, away from the Slot. Has it been called off, or gone round? A recall would have sent two messages, each
read 0.12 of the time; none was read, which proves little. The cruisers are burning oil at 27 knots. The player
orders a second search, to the north of the islands. One decision.

**30 November, 10:50.** "8 destroyers 190 miles north of Guadalcanal, heading south-east." The run is on.

**30 November, 20:15.** The cruisers are off Lunga. Late that night the first radar contact is made, and from there
it is the night battle the game has now. Intelligence put eleven ships across the track of eight at the right hour.
What happens next is not its business.

In two days: four decisions and one stop. On the six nights in ten when nothing is read, the same evening is the
watcher's report at 23:05 and a force that sails too late to be there, which is the argument for keeping the
station on the air.

**Across the table.** The Japanese player's night has three decisions. The route: straight down the Slot, 284 miles
and under ten hours at 30 knots, but in the enemy's morning search; or round to the north-east, unseen until
mid-morning and later to arrive, with less of the dark left to unload in. The watcher: a week ago the direction
finders at Buin fixed a transmitter in the hills, and the staff asked for a hundred men to hunt it. Sent then, they
would have blinded tonight. And at 15:20, when a search aircraft reports cruisers and destroyers south-east of
Guadalcanal heading for it: go on, or turn back and try tomorrow?

## 8. What the player sees

Within the repository's rules: the globe is checked first, zoomed in and out, and the flat chart second; a control
is the same size on as off, and what is not available is greyed in its place with the reason, never taken away; the
interface is given a side's view and nothing else.

### 8.1 On the chart

Drawn on the globe first. Lines to a place are great circles on both charts, as routes are.

| Mark | Where | When | Stage |
| --- | --- | --- | --- |
| **The ground of a placement.** A small ring at an enemy base where the staff places heavy ships: solid for seen (a contact or a look), dashed for heard (radio), dotted for by the list. Its age in days beside it once it is over a day old | Every enemy base with a placement. Zoomed out, only those with carriers or battleships | Always on with the layer for the enemy's fleet | 1 |
| **A look in the air.** The flight, as any flight is drawn; the base flashes once when the eye's count comes | | While it flies | 1 |
| **Looked at.** A small eye beside the side's own base | The base | For 14 days after the enemy was seen over it | 1 |
| **A warning's candidates.** A ring round each, with its chance; the window's dates beside the favourite. A thin line from each of the side's carrier forces to each candidate, labelled with the last day to sail | The candidates and the forces | While the warning is open and its card is selected; the rings alone when it is not | 2 |
| **Heard at sea.** A dashed circle of the fix's radius with a carrier or heavy-ship symbol and "by radio" | Where it was fixed | Fading over 3 days | 3 |
| **A force's radio.** A small wave beside the side's own task force when its radio is open or pretending | The force | While set | 3 |
| **A coastwatcher.** The earlier design's mark, with a second form while hunted and a third while silent | The station | While it lives | 4 |

A circle drawn by its radius in miles is never drawn smaller than 6 pixels across, so that it does not vanish on
the globe zoomed out. The enemy never sees any of these for the other side: the view does not carry them.

### 8.2 In the panels

- **The staff's plans** (`StaffPlans.tsx`). Each plan's reason gains the sentences of 6.1 ("placed there by the
  list: nobody has seen Truk"). Each plan row has one **Find out** button in the same place, greyed where there is
  nothing to find or nothing can reach, with the reason as its tip ("Out of reach: the flying boats at Truk can go
  1,050 miles and it is 1,156"). Pressing it opens the order for a look with the nearest able squadron chosen.
- **Intelligence** (`IntelligencePanel.tsx`). The section for the enemy's fleet as believed gains a table, **Where
  they are**: a row for each placement (the base or "at sea", the ships, the ground in words, the age), and a row
  "Not found" where the staff has run out of harbours. Each row for a base has a Look button, greyed as above. Below
  it, **Signals**: whether the enemy's code is being read today ("Fleet code: read in part" or "not read since 28
  May"), never when that will change; and the last ten things heard or read.
- **The warning card.** It opens from an alert (`Alerts.tsx`, which already carries a proposal with its buttons) and
  stays in the Intelligence panel while the warning is open. It has two forms, each of a fixed shape: with odds, as
  drawn in 7.1 (four lines for the objective whether or not four are filled, the day, the forces, the table of
  sailing days, the staff's line, the buttons); and without, as drawn in 7.2 (the three lines, then six for what
  lies within reach, the buttons). Three Test buttons and Hold and Go are always there, greyed when they do not
  apply: no test for a warning without a decrypt, or with one out; the tip says which.
- **A task force's orders.** Beside Lights and Smoke, **Radio**: three positions of one control, Silent, Open and
  Pretend, the same size in each. Pretend is greyed where the force has not the ships, with the reason.
- **An enemy base.** "Seen from the air 26 hours ago: 2 battleships, 2 carriers, 6 cruisers, 31 merchant ships; 180
  aircraft on its fields." or "Never looked at. 4 carriers placed here by the list." And the Look button.
- **The side's own base.** "An enemy aircraft was overhead on 4 February at 07:12."
- **A hunted station.** An alert with three buttons, as in 7.3, which stays pinned while the hunt lasts so that the
  answer can be changed.
- **What the staff is trusted with** (`SetStaff`). One more switch, Looks, in its place by name.
- **Messages.** Three new kinds, each in its place by name in `MESSAGE_KINDS`: `look` (the eye's count, the film,
  "under cloud", "did not return"), `lookedAt`, and `warning`. `signalsIntelligence` stays for what is heard or
  read.

### 8.3 What the view carries

`view.ts` and `staffView.ts`, for the side only: `enemyFleet.groups` (each placement with its ground and age, and
"not found"); `looks` by base; `lookedAt` for its own bases; `warnings`, with the sailing days worked out and
without `of`; each plan's `rests`, `goIfAbsent` and the looks that could settle it; for its own forces, `radio`.
It never carries the enemy's `lookedAt`, his forces' `radio`, or which of his placements a fake made.

## 9. What of the earlier design is needed, simplified or left out

| Earlier design | Verdict | Why |
| --- | --- | --- |
| 4.1 Additions to the estimate: an id, a source and a radius on each placed group; `placed`; `items` | **Simplified.** `PlacedGroup` gains `'look'` among its grounds, and a radius where it is a fix at sea. `looks`, `lookedAt` and `warnings` are added. `items` is kept only for a convoy read from the merchant code, when the submarine work wants it | The grounds the code has already (`contact`, `lastSeen`, `list`, `signals`) say most of it. Warnings take the place of the item for an operation |
| 4.2 Reports in transit: delays, runs held up, radios failing, a scout's error of navigation, rounded courses | **Left out.** The wrong types, which the code has, stay | It is the nuisance (4.3 here). Call 1 |
| 4.3 A Decrypts of an operation | **Reworked** into warnings (6.2) | It gave one answer and nothing to do. The messages an operation sends and the data by date are kept |
| 4.3 B Traffic analysis; C Direction finding | **Foundation**, for stage 3, as written, with a force's radio order added | The radio picture is the cheap, deceivable source the rest plays against |
| 4.3 D Listening afloat ("we have been sighted") | **Kept, small**, with stage 3 | One message; it tells a silent force that silence is over |
| 4.3 E The merchant code | **With the submarine work**, not here | It is a feed for the submarines' staff, and gives the player no order to give |
| 4.4 Coastwatchers | **Foundation**, for stage 4, with the harbour count as a look and the two questions of 6.4 | |
| 4.5 A claim struck by signals | **Left out** | A look strikes claims by the count with no new rule (6.1). A sunk ship heard on the air is rare and gives no decision |
| 4.6 Radar lobes and fades; 4.7 Fighter direction; 4.8 Sets in ships and aircraft, receivers, radar silence | **Moved** to the carrier-battles work | They decide how a raid is met, not what the player finds out. Nothing here needs them. Call 9 |
| 4.9 Grades on every report; the tabs | **Replaced** by the ground and the age, and odds on a warning | |
| 5.1 `src/data/signals/` | **Foundation**, from stage 2 | The dates are the history of the thing |
| 5.2 `src/data/coastwatchers/` | **Foundation**, from stage 4, with `site` entries added | |
| 5.3 to 5.5 Sets, bases' direction finders, air practice | With the radar work, except a base's `directionFinder` | |
| Its seven build steps | Steps 1 to 3 (reports, signals, coastwatchers) are replaced by the five stages here; steps 4 to 7 (radar) go with the carrier work | |

The earlier design's record (its section 3) stands in full and is not repeated. Where the two documents differ,
this one is the later and is meant to win, if the user agrees to calls 1, 6 and 9.

## 10. Seams with the other designs

| With | The seam | Which rule wins |
| --- | --- | --- |
| **Theatre staff** (`staff-build`; `doc/theatre-staff-design.md`) | Four. (1) `placeGroups` gains looks and the rule for a looked-at base (6.1). (2) `Weighing` gains `rests` and `goIfAbsent`. (3) A major operation is ordered 14 days before it sails, with the standing `intended` (6.2): this changes when the staff's own operations happen, and so its balance. (4) New plan kind `withdraw`; the staff's looks and fakes | The staff design wins on how a plan is weighed and when it is called off. This design wins on what the grounds of a placement are and on what a warning says. (3) needs that design's owner to agree: it is the one place this design reaches into the staff's timing |
| **Carrier battles and results** (`carrier-results`) | A raid on ships in harbour can be preceded by a look from the raiding force. Radar, fighter direction and receivers pass to that work (call 9) | Theirs on everything about the raid; this design only supplies what was counted |
| **Bases** (`bases-build`; `doc/bases-design.md`) | That design leaves "what a side believes of an enemy base" to intelligence and the staff. A look counts ships and aircraft. It does not count the garrison, the guns or the stores: the bases design may add those to `Look` when it wants them. A hunting patrol takes 100 men out of a garrison's count for 14 days | Theirs on the garrison and its labour |
| **Submarines** (`doc/submarine-design.md`) | Its scouting patrol and picket lines are this design's standing looks; it asked the staff for `watchFor(operation)`, which a warning now answers (a line is laid across the track from `from` to the favourite). Added here: a boat's floatplane, landing a coastwatcher party, taking one off, refuelling a flying boat. Its unbuilt delay before a boat's report arrives stays unbuilt; direction finding on a boat that reports is ID 4.3 C | Theirs on everything a boat does and risks. This design wins on what her report puts in the estimate |
| **Mines** (`doc/mines-design.md`) | It offers an item of kind `minefield` for a field learned from signals. Nothing here changes it | Theirs |
| **Kamikazes** | None | |
| **Damage** (`damage-build`) | A look counts a ship in dock as a ship; it does not say she is damaged | Theirs |
| **The earlier intelligence design** | Section 9 | This one, if calls 1, 6 and 9 are agreed |
| **Field Manual** | Not touched. It will need a page on intelligence when stage 1 is built | |

## 11. Build steps

Stage 1 is approved and built (23 December 2026); nothing else here is approved. Each stage raises `STATE_FORMAT`. By the repository's rule the build goes to Opus on a
written brief, and the split is the user's to approve; this document is the design half.

**Stage 1: looks.** Needs nothing else. Three steps, the first worth having alone.

- 1a. *The look.* `OrderLook`, the mission, the eye's count and the film, cloud; `looks` in the estimate and the three
  changes to `placeGroups`; the fields; the view; Where they are, the base panel and the ring on the chart. After
  it, the player can find out what is in a harbour and watch the staff's picture change.
- 1b. *Plans say what they rest on.* `rests`, `goIfAbsent`, the sentences, Find out.
- 1c. *Being looked at, and the staff's own looks.* `lookedAt`, the message, the weighing of staying, `withdraw`;
  the Looks switch; the computer's side looks. After it, looking has its price.

**Stage 2: warnings.** Needs `src/data/signals/` (ID 5.1) and the theatre staff's agreement to orders ahead.

- 2a. *The stake.* `Warning`, for the operation to draw the carriers out only: orders ahead, messages, candidates
  and true odds, the window, the forces, sailing days, the card, the staff's marks for risk. `drawOut.known` and its
  constants go.
- 2b. *The test.*
- 2c. *Every operation, and tonight's runs*: the trigger of ID 4.3 A for forces that sail; turning at sea.
- 2d. *Warnings without a code*: `gathering`, which needs only stage 1; `traffic` comes with 3a.

**Stage 3: radio.** Needs ID 4.3 B and C built first (3a), which is the largest piece of the earlier design still
wanted.

- 3a. The radio picture: placements by traffic, fixes by direction finding, gone quiet, carriers heard leaving port.
- 3b. The order: Open and Pretend; the three ways a fake fails.
- 3c. Reading what he believes; the computer's fakes.

**Stage 4: watchers.** Needs `src/data/coastwatchers/` (ID 5.2) and, for three of its five steps, the submarines.

- 4a. Stations, and their count of a harbour as a look.
- 4b. Hunted: the two questions, for the owner and the occupier.
- 4c. Landing a party; taking one off.
- 4d. A submarine on watch; a submarine's floatplane.
- 4e. A flying boat refuelled on the way; the guard ship.

**Stage 5: the new code book**, only if call 6 is answered yes.

**The smallest version that shows why it is fun is 1a and 1b**: one order, one flight, one answer, and the staff's
plans visibly changing their minds. Stage 2a is the second thing to build, because it is the best of the six and
the hook for it is in the code already.

## 12. Tests

Each checks a rule, never a list. Unit tests unless marked.

**Looks.**

- A film counts exactly the ships lying at the base that are afloat, by type, but for types put up a class; no type
  is ever put down a class or left out; the eye's count and the film mistake the same types.
- Cloud of 0.7 or more makes no look. A flight that does not land leaves the eye's count and no film.
- A look is refused on the side's own base, beyond the type's radius, and for a squadron that cannot search.
- Over any state: the heavy ships `placeGroups` places never exceed `afloat` by type, with any looks.
- A fleet base looked at within 7 days takes no share by the list; one looked at 8 days ago does.
- A look that counts more of a type than the list less the standing claims strikes claims, the claimed before the
  seen.
- `goIfAbsent` is set exactly where weighing again without the groups by the list and the stale ones says go.
- A look that was not detected sets no `lookedAt` and sends the looked-at side nothing.
- The staff proposes `withdraw` only where its weighing of staying says no.
- The staff orders no more than one look at a base in 3 days.

**Warnings.**

- Over 20,000 warnings made from a fixed seed, favourites stated at 0.5, 0.6 and 0.7 are right within 0.02 of that,
  before a test and after a test without an echo.
- The day the operation is due as its orders stand is always inside the window; the true count of carriers is
  always inside the range.
- A message sent on a day when `read` is 0 is never read. A test ordered that day never brings an echo.
- An echo either settles the warning or strikes the base tested, never both, never neither.
- The figures shown and "somewhere else" sum to 1 after every change.
- The staff acts exactly at its mark for risk: 0.5, 0.6, settled.
- A side's view of a warning never holds `of`, and the enemy's plan cannot be found from anything in the view.
- The operation sails 14 days after it is ordered, or is called off; never earlier.

**Radio.**

- A force with no order and not in action is never fixed. A force set to Pretend without the ships is refused.
- With any fakes, the carriers placed in the deceived side's estimate never exceed those it believes afloat.
- A contact made out to types on a pretending force strikes its placement, and none is made from it again.
- The view of one side never holds the other's `radio`.

**Watchers.**

- A silent station files nothing. A lost station files nothing ever again. A party is landed only on a `site`.
- A hunting patrol's men are out of the garrison's count for 14 days and back after.
- Data: every `site` and station is on land by the land mask (ID 5.2's rule).

**Interface** (browser test).

- The warning card is the same height with one candidate as with three, and with a test out as without.
- Find out, Look, Test and the Radio control keep their boxes when greyed.
- The rings and the lines to the candidates are drawn on the globe and on the flat chart.

## 13. What to measure

None of this was run: the overnight rules forbade wars and benches. When there is power, over twenty headless wars
with the computer on both sides, stage by stage:

| Measure | Expect | If not |
| --- | --- | --- |
| Looks flown a week, by side; the share detected; the share that do not come home | A few a week for each side in a campaign; lost under 1 in 10 | Change `STAFF_LOOK_EVERY_SECONDS`, or what the staff looks for |
| Raids on ships in harbour that find under a quarter of the worth expected, with stage 1 and without | Falls by half or more | The staff is not using its looks |
| The error of the estimate: carriers placed at each base against those truly there, by month | Lower with looks; higher for a side being faked | Looks are too stale, or fakes too easily exposed |
| Withdrawals after a look, and whether a raid came within 14 days | Rare before 1944, common after; a raid follows more often than not | The weighing of staying is too timid or too bold |
| Warnings a quarter; the shares named, settled, acted on rightly and wrongly | Within a few points of the table in 6.2 | The rule is not built as written |
| Of the operations to draw the carriers out between 15 April and 27 May 1942, the share the Allied carriers are within 300 miles for | Between 0.4 and 0.7. Today's rule gives about 0.7 | Tune `SETTLES` and the staff's marks, not the shares in the data |
| Stops for intelligence a week | Under 1 in a quiet month; under 4 in the busiest | Demote the least useful stop of call 8 to a message |
| Fakes: the share believed for 3 days or more; the share seen, or seen through | About half believed | `SEEN_THROUGH` |
| Hunts a month; stations lost a year | About one hunt a month. In the record Read lasted on Bougainville until he was taken off on 30 July 1943 [Wk-Read] | `STATION_FIXED` |
| How the Japanese operation fares with orders ahead against without | No worse on the days the code is not read | The fortnight's wait is costing the staff more than the warning should |
| The time a war takes | For interest only | |

And one thing no bench can measure: whether it is fun. That is what building 1a and 1b first is for.

## 14. What stays unbuilt, and Claude's smaller calls

**Unbuilt:**

- A penalty for acting on decrypts, a meter of the enemy's suspicion, and cover sightings (4.1, idea 3).
- Late reports from a side's own scouts, and all of ID 4.2 but the wrong types.
- Photographic aircraft as types of their own, photographs by night with flares, and what a photograph shows of a
  garrison, guns and stores. Any aircraft that can search can look.
- Captured papers and prisoners: the code books of I-1 [Wk-I1], and the plan for the fleet's battle captured before
  the Philippine Sea (cited in the earlier design from [Wk-PS]). They are events, not decisions.
- A code changed because its books were lost.
- The computer's side using lures.
- A test that the enemy sees through.
- A side misled about its own forces (the 500 aircraft Kakuta was thought to have). The game shows a side its own
  forces as they are.
- Deception on the scale of a whole notional army or fleet kept up for months. Nothing was opened for it.
- The merchant code (ID 4.3 E): with the submarine work.
- Radar, fighter direction and receivers: with the carrier work (call 9).

**Claude's smaller calls, which the user may overrule:**

1. The Japanese scene is June 1944. Japan's side of May 1942 is in "across the table" of the first scene.
2. A look comes in two parts, the eye's count at once and the film when the aircraft is home. One part would be
   simpler; two gives the half-hour of doubt and makes losing the aircraft matter.
3. Odds are shown as "6 in 10", not as a percentage or a word.
4. Japan's warnings carry no odds. The sim could make them up as it does for a decrypt, but there was nothing behind
   them.
5. The computer's side looks, withdraws and fakes by the same rules as the player's staff. Without that the
   player's own picture is never false and nobody ever looks at the player.
6. The staff's marks for risk (0.5, 0.6, settled).
7. A looked-at base with a fleet too weak to stay is emptied by the computer's side every time, not by a roll.

## 15. Sources

Each was opened for this document on 22 or 23 December 2026, and what is quoted was seen in it. Wikipedia pages are
the English ones. Where a figure in the text has no source named, it is judgement.

| Short name | What | Where |
| --- | --- | --- |
| [P1] | F. D. Parker, "A Priceless Advantage: U.S. Navy Communications Intelligence and the Battles of Coral Sea, Midway, and the Aleutians", part one | https://ibiblio.org/hyperwar/PTO/Magic/COMINT-CoralSea/PartOne.html |
| [P2] | The same, part two | https://ibiblio.org/hyperwar/PTO/Magic/COMINT-CoralSea/PartTwo.html |
| [CF-I10] | Combined Fleet, tabular record of movement of the submarine I-10 | http://www.combinedfleet.com/I-10.htm |
| [NHSA-10] | Naval Historical Society of Australia, "Australian Naval History on 10 November 1942" | https://navyhistory.au/?p=2188 |
| [WHN] | Warfare History Network, "Coast Watchers in the Solomons" | https://warfarehistorynetwork.com/article/coast-watchers-in-the-solomons/ |
| [Wk-BS] | "Battle of the Bismarck Sea" | https://en.wikipedia.org/wiki/Battle_of_the_Bismarck_Sea |
| [Wk-Coast] | "Coastwatchers" | https://en.wikipedia.org/wiki/Coastwatchers |
| [Wk-E14] | "Yokosuka E14Y" | https://en.wikipedia.org/wiki/Yokosuka_E14Y |
| [Wk-Eng] | "USS England (DE-635)" | https://en.wikipedia.org/wiki/USS_England_(DE-635) |
| [Wk-Form] | "Formosa Air Battle" | https://en.wikipedia.org/wiki/Formosa_Air_Battle |
| [Wk-Hail] | "Operation Hailstone" | https://en.wikipedia.org/wiki/Operation_Hailstone |
| [Wk-I1] | "Japanese submarine I-1" | https://en.wikipedia.org/wiki/Japanese_submarine_I-1 |
| [Wk-JNC] | "Japanese naval codes" | https://en.wikipedia.org/wiki/Japanese_naval_codes |
| [Wk-K] | "Operation K" | https://en.wikipedia.org/wiki/Operation_K |
| [Wk-Ley] | "Battle of Leyte Gulf" and "Battle off Cape Engaño" | https://en.wikipedia.org/wiki/Battle_of_Leyte_Gulf and https://en.wikipedia.org/wiki/Battle_off_Cape_Enga%C3%B1o |
| [Wk-MI] | "Battle of Midway" | https://en.wikipedia.org/wiki/Battle_of_Midway |
| [Wk-Naut] | "USS Nautilus (SS-168)" | https://en.wikipedia.org/wiki/USS_Nautilus_(SS-168) |
| [Wk-PS] | "Battle of the Philippine Sea" | https://en.wikipedia.org/wiki/Battle_of_the_Philippine_Sea |
| [Wk-Read] | "Jack Read (coastwatcher)" | https://en.wikipedia.org/wiki/Jack_Read_(coastwatcher) |
| [Wk-RY] | "Operation RY" | https://en.wikipedia.org/wiki/Operation_RY |
| [Wk-Sai] | "Battle of Saipan" | https://en.wikipedia.org/wiki/Battle_of_Saipan |
| [Wk-Savo] | "Battle of Savo Island" | https://en.wikipedia.org/wiki/Battle_of_Savo_Island |
| [Wk-Tass] | "Battle of Tassafaronga" | https://en.wikipedia.org/wiki/Battle_of_Tassafaronga |
| [Wk-Ultra] | "Ultra (cryptography)", on safeguarding the source; European and Mediterranean cases only | https://en.wikipedia.org/wiki/Ultra_(cryptography) |
| [Wk-Ven] | "Operation Vengeance" | https://en.wikipedia.org/wiki/Operation_Vengeance |
| [Wk-VG] | "Battle of Vella Gulf" | https://en.wikipedia.org/wiki/Battle_of_Vella_Gulf |

**From the repository:** distances are great circles between the positions in `src/data/bases/` (on `bases-build`);
aircraft radii are from `src/data/aircraft/` (the H8K 1,050 miles, the E14Y 150); the shares read by date are the
earlier design's table (ID 5.1), which says which of them are sourced. The entry for November 1942 there is from
memory; this document adds only that one message about a run was read on 29 November 1942 [Wk-Tass].

**Tried and not reached, or not found:**

- A deception by radio on the scale of a whole fleet in the North Pacific in 1944: the page opened under the name
  remembered for it was about something else. Nothing of it is used.
- The reinforcement of Biak in June 1944, and Japan's long-range reconnaissance aircraft over the anchorages in 1944:
  the pages did not load or did not have it.
- The Naval History and Heritage Command's page on Midway's intelligence timed out.
- Feldt's "The Coast Watchers" was not opened. When the stations on Bougainville were fixed, and how often a station
  was fixed at all, were not found.
- Why Japan put off its new code book from 1 April to 1 May to 28 May 1942.
- Any case in the Pacific of Japan changing a code because of how the Allies had acted on reading it; and any Pacific
  practice of sending a scout to cover a decrypt.
- How often a fake by radio was believed, on either side: two cases, no rate.
- The number of aircraft that photographed Truk, and the day the Combined Fleet left it.
- Anything saying Japan read an American naval cipher (as in the earlier design: from memory, it did not).
