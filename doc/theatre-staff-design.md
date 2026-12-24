# The theatre staff: design and build brief

22 December 2026. A design, not a build: nothing in `src/` is changed by the branch that carries this file
(`theatre-staff`, from main at `8b77fa63`). It is written for a builder who knows only the repository and this
document.

**Built on 22 and 23 December 2026**, in the order of section 7. The sections below are the design as it was written; where
the build differs it says so under **As built** or **Mended**. What the wars show is in `doc/verification.md`, "The
theatre staff, step by step".

The aim (the work order of 22 December 2026): the theatre staff, each side's AI, which also runs what the player
leaves to it, fights the war closer to history. Six things had to be covered, all listed as not built in `doc/ai.md`
or shown wanting by the headless wars of `doc/verification.md`: an estimate of the enemy's fleet, wrong as history's
were, and operations weighed by it; bombardment of bases; fast transport runs, and why the cruiser nights of the
Solomons are mostly not fought; squadrons moved forward and troops moved between bases; convoys routed by threat; and
the opening, whose invasion convoys carry no troops. And one question: why the wars swing so widely by the seed, as
far as the staff causes it. The causes had to be found in the code first. That came first and it changed the list:
three of the largest causes are none of the six (sections 1.3 to 1.5).

How to read it:

- Section 1: what was found, from the code and from one observed war.
- Section 2: the record, from sources that were opened, with what each says.
- Section 3: the mechanisms, each with its data structures, rules, constants (each marked sourced or judgement),
  files and tests.
- Section 4: data to add. Section 5: the seams, and whose files are whose. Section 6: files changed. Section 7: the
  build order. Section 8: what to measure in headless wars, the ranges to expect, and what not to do.
- Section 9: the calls made. **The four that need the user's answer are first, in 9.1.**
- Section 10: what is left out. Section 11: the sources.

Words used. A figure is **sourced** only where the source was opened for this document and the figure seen in it;
section 11 lists them. The pages were read through a fetching tool that returns extracts, so anyone writing a figure
from here into `src/data/` opens the page again and checks it there. Everything else is marked **judgement**. A few
things are remembered and were not opened: they are marked "from memory, not opened" and must not be written into data
or docs as fact until someone opens a source. "The staff" is `src/sim/ai/theatre.ts` and the files beside it. "The
observed war" is the one run made for this document (1.1). Distances between bases are as the game's data has them.

## 1. What was found

### 1.1 What was read and run

The code as on main at `8b77fa63`: `ai/theatre.ts`, `ai/carriers.ts`, `ai/weatherAvoid.ts`, `air/staff.ts`,
`logistics/convoy.ts`, `logistics/supply.ts`, `land/invasion.ts`, `detect/contacts.ts`, `detect/sighting.ts`,
`combat/engagement.ts`, `combat/submarine.ts`, `war/scenario.ts`, `step.ts`, `unit/admiral.ts`, and the scenario and
ground unit data. The two branches being built, `fleet-level` and `carrier-battles`, by `git show`.

Three sets of wars:

- The four wars of 600 days in `doc/verification.md`, "As run on 5 December 2026".
- A war of 200 days from 8 December 1941, seed 1, run by the fleet-level job on main before its changes; its output
  was read, not rerun.
- **The observed war**: one war of 150 days from 8 June 1942, seed 1, on main at `8b77fa63`, run once for this
  document with an observer that printed every force the staff formed, every ship sunk with how and where, every
  landing with the men on each side, and every engagement. It is one war on one seed: its figures show what the rules
  do, not how often. Section 7, step 0, has the builder write the observer into `scripts/` so the figures can be made
  again.

### 1.2 The observed war in figures

| What | Figure |
| --- | --- |
| Ships sunk in 150 days | 195: Allied 126, Japanese 69 |
| Engagements formed | 246; 224 ended without a shot (159 opened by day, 54 by night, 11 in twilight) |
| Engagements with fire | 22: 12 opened by day, 8 by night, 2 in twilight |
| Of those, warships against warships, no transport, convoy or oiler on either side | 1: two destroyers against three, by day |
| Of those, cruisers on both sides | 0 |
| Forces the staffs sent after a contact (`intercept`) | 77: Allied 41, Japanese 36 |
| Of those, two battleships and nothing else | 27 |
| Of those, one ship alone | 16 (11 a light cruiser, 4 a destroyer, 1 a battleship) |
| Of those, more than four ships | 6, all destroyers |
| Covering forces (`cover`) | 10: Japanese 7, Allied 3; four were one light cruiser |
| Oilers and tankers sent to a force out of fuel (`fuel`) | 175: Allied 123, Japanese 52 |
| Oilers and tankers sunk on those errands | 59: Allied 40 (14 of them fleet oilers by name), Japanese 19 (8 by name) |
| Allied warships sunk | 3 battleships, 2 heavy cruisers, 2 light cruisers, 6 destroyers, 1 sloop |
| How the Allied battleships and heavy cruisers went | all five to torpedoes and nothing else: two on an `intercept` sortie without destroyers (Idaho, Chicago); two disabled and scuttled, 143 miles from Oahu and 66 from French Frigate Shoals, in the days two battleships at a time were sailing from Pearl Harbor on such sorties (Maryland, Mississippi; the observer did not print which force they had sailed in); one in a covering force going home (Salt Lake City) |
| Japanese warships sunk | 1 battleship, 1 fleet carrier, 1 light carrier, 1 light cruiser, 9 destroyers, 4 submarines |
| Allied ships sunk by torpedoes alone | 90 of 126 |

Where the warships lay on 6 October 1942, day 120, with the fight for Guadalcanal ten weeks old:

- Allied: Pearl Harbor 8 battleships, 5 heavy cruisers, 4 light cruisers, 56 destroyers; Kodiak 2 heavy and 3 light
  cruisers, 6 destroyers; San Diego 1 heavy cruiser, 12 destroyers; Tulagi 9 destroyers. Within 1,000 miles of
  Guadalcanal nothing heavier than a destroyer was fit for sea but one light cruiser (a carrier and a battleship lay
  under repair at Nouméa).
- Japanese: Kure 6 battleships, 4 heavy cruisers, 18 destroyers; Kiska 1 battleship, 5 heavy cruisers, 3 light
  cruisers, 11 destroyers (the forces the scenario has at sea after Midway, which went in to the nearest port in June
  and never left); Truk 4 heavy cruisers, 2 light cruisers, 6 destroyers; Guadalcanal 15 destroyers (escorts that
  entered port with relief forces and stayed).

The fight for Guadalcanal and Tulagi in that war, from the landings the observer printed:

| Day | Who lands where | Men landing, against | How it ended |
| --- | --- | --- | --- |
| 9 August | Allies, Guadalcanal | 813, against few or none (no fight lasted a day) | taken; next day the staff shipped the 813 on to Espiritu Santo as strip builders, and Japan, landing from Tulagi, had the island back within the week |
| 16 August | Allies, Guadalcanal | 3,541 (of 11,200 that sailed; three transports torpedoed on the way), against 807 | thrown back after 9 days: by transport Japan's garrison went from 807 to 8,758 in a fortnight |
| 18 August to 12 September | Japan, Tulagi, five times | 281, 167, 631, 535, 312, against 2,971 rising to 15,220 | each destroyed in one to three days |
| 29 August | Allies, Guadalcanal | 2,761 (of 8,000), against 8,758 | thrown back after 8 days |
| 10 September | Allies, Guadalcanal | 9,433 at most, against 11,812 | thrown back after 12 days |
| 5 October | Allies, Guadalcanal | 430, against 17,382 | destroyed in a day |
| 11 October | Allies, Guadalcanal | 8,890 at most, against 16,856 | thrown back after 9 days |
| 15 October | Japan, Tulagi | 7,980, against 14,943 | thrown back after 8 days |

So a fight for the island does begin, and both sides feed it. But it is fed in slow transports that sail from
wherever a formation and a ship happen to lie (Manila, Palau, Ambon, Koepang, Guam, Wallis Island), it is settled in
days each time, and the cruisers stay 1,000 to 3,000 miles away.

### 1.3 Why the cruiser nights are not fought

History's nights off Guadalcanal (2.1) were each one of three things: a force come to bombard the airfield, a fast
run of men or stores by warships, or a force come to sink transports, met by a force stationed near to stop it. The
staff has none of the four parts. In the order they matter:

1. **The gunships are never stationed forward.** Only carriers are moved to a front (`ai/carriers.ts`, `station`).
   A cruiser lies where the scenario put her, or at the base she last came home to, or at the nearest port to where
   her opening force stopped (`dayOfTheatre`, "Forces lying stopped at sea with nothing to do come in"). A covering
   force is drawn from the one port within 1,000 miles of the landing's staging base that has most to send
   (`support`, `COVER_FROM_NMI`), so whether a landing is covered turns on where its troops happened to lie; and an
   intercepting force comes from within 600 miles of the contact (`INTERCEPT_FROM_NMI`). Brisbane is 1,144 miles from
   Guadalcanal, Truk 1,122, Pearl Harbor and Kure far more. So the ships that fought the nights are out of reach of
   the rule that would send them, and nothing brings them nearer.
2. **There is no fast run.** `expedition()` counts lift only from the merchants in `base.shipping`, so men go in
   14-knot transports. `FAST_TROOPS` (`logistics/supply.ts`) already lets a destroyer carry 150 men and a light
   cruiser 300, and `runUnderFlag` (`unit/admiral.ts`) already times such a run for the night, but nothing ever forms
   one: the fleet-level job's war of 200 days reported "operations timed by night: 0 runs" for both sides.
3. **A relief force enters port and is gone.** `hourOfMissions`, for `reinforce`, steams to the base and calls
   `enterPort`: the force dissolves into a base with the enemy ashore. Ships in port are never contacts and never in
   an engagement (`detect/contacts.ts`, `combat/engagement.ts`), so nothing can meet it at the beach, and its escorts
   stay there: 15 Japanese destroyers lay in Guadalcanal's anchorage in October.
4. **There is no bombardment.** `Mission` has no such kind; `schema.ts` says of coast guns "no ship bombards a base
   yet". Three of the five nights were a bombardment force met.
5. **The sortie against a sighted force is decided once a day, on a six-hour-old sighting, and chases.** The rule
   runs at 00:00 GMT, about 11:00 by the sun in the Solomons, on contacts seen in the last six hours
   (`INTERCEPT_FRESH_SECONDS`). A force that will arrive after dark has not been sighted yet at 11:00, and one sighted
   that afternoon is stale by the next 00:00. The force it sends steers for where the contact will be in an hour, not
   for the place the contact is going to.
6. **The covering force lies stopped 25 miles off for 16 days.** `cover` steams to `standOff(target, home, 25)` and
   stops there until `COVER_SECONDS` have run from the day it sailed. A night lookout sees a cruiser at 6.7 miles
   (`NIGHT_CRUISER_NMI`), and an Allied one at under half that (`NIGHT_LOOKOUT`), so a force coming to the beach
   itself passes it unseen; and it lies there by day, within reach of every airfield, which is where Japan's heavy
   cruisers are bombed (`doc/verification.md`: 7 to 10 lost against 3 or 4, "most of them blown up by bombs").
7. **The fight ashore is over in days, to the last man.** `dayOfLand` has each side lose 5 per cent of the other's
   strength a day (`DAILY_LOSS`), the defender counted half as strong again (`DUG_IN`). A landing at two and a half to
   one wins in about nine days; one that is losing dies where it stands, every man, in one to twelve days (1.2). There
   is no beaten force dug in on the island for months, to be fed, shelled for and fought over. Guadalcanal was that
   for 186 days (2.1).
8. **The landing's size is not judged from anything the staff could know.** `garrisonEstimate` adds up the
   formations the data stations at the base: it reads history's garrison, not this war's. No formation has
   Guadalcanal as a station before 1944, so each side believes the island empty and sends the least it sends anywhere
   (`FEWEST_MEN`, 800), or whatever whole formation lies at the staging base. Japan landed on Tulagi five times with
   167 to 631 men against 3,000 rising to 15,000, and learned nothing from any of them.

### 1.4 Why heavy ships are lost one at a time

This was not on the list. It is the largest single thing the staff does wrong in the observed war.

- **The sortie rule sends the most valuable ships in port, fewest first, against anything.** In `dayOfTheatre` the
  gunships at the nearest base are sorted by `WARSHIP_VALUE`, highest first, and taken until they are worth one and
  a half times the contact and number at least two. A contact is anything classified: a submarine (worth 0.2), a
  convoy of two cargo ships (1.2), an oiler. So the answer to a submarine sighted off Oahu is the two best
  battleships in Pearl Harbor, with no destroyer, at up to 24 knots, 600 miles out. It happened 17 times in 150 days
  from Pearl Harbor alone, and 10 times from Yokosuka and Kiska. Idaho, Chicago and Achilles were torpedoed and sunk
  on such sorties; Maryland and Mississippi were torpedoed, disabled and scuttled west of Oahu in days when such
  sorties were out, and very likely on them. Where one gunship lies alone she goes alone.
- **Carriers are sent in whatever number lies in the port.** The observed war has Japanese carrier forces to
  Guadalcanal of one fleet carrier with six destroyers (Zuikaku, sunk three days later), of four carriers with no
  escort at all, and eight times of one light carrier with a cruiser screen, while two American fleet carriers were
  known to be working the same waters. A carrier force with nothing to strike closes the base and ends in gun range
  of transports: four of the 22 engagements with fire had a Japanese carrier force in them.
- **Nothing sails screened by rule.** No rule says a heavy ship needs destroyers.

### 1.5 Why merchant ships are lost

- **Oilers are sent alone to submarines on their stations.** `rescue()` sends an oiler or a tanker from the nearest
  base to any force that is out of fuel, whatever and wherever it is. A boat is stationed up to 35 per cent of her
  endurance away by straight line (`STATION_WITHIN`, `combat/submarine.ts`) and comes home below 40 per cent of her
  fuel; by sea the way is longer, and she runs dry. So Allied tankers steam alone to the Luzon Strait and the East
  China Sea and Japanese ones to San Francisco: 13 were sunk going to I-166 off San Francisco and 9 going to
  Skipjack. These errands were 59 of the 195 ships sunk, and more than a third of all Allied merchant and auxiliary
  losses. The boats' fuel is the submarine job's; sending the oiler is the staff's.
- **A convoy takes the shortest way by sea from the nearest base with stock to spare, whatever lies between.**
  `dayOfConvoys` picks the source by straight-line distance up to 6,500 miles (`CONVOY_REACH_NMI`) and `sailTo` asks
  `findRoute` for the shortest path. Puget Sound is 6,224 miles from Chittagong in a straight line, so when India's
  ports are short a convoy for Chittagong can sail from Puget Sound, and the shortest way by sea passes Japan. On 24
  June 1942 a ship of an Allied "Convoy for Chittagong" was sunk 30 miles off Yokosuka, 16 days into the war, and an
  hour later two Japanese battleships sailed from Yokosuka after a contact there. (That it came from Puget Sound is
  worked out from the day and the distance at 11 knots; the observer did not print a convoy's source.)
- **Escort is two ships of type `escort` if they lie at the source**, and none otherwise. Destroyers never escort a
  supply convoy. Transports for a landing sail with whatever destroyers lie at the staging base, which is often none
  (`doc/verification.md`: of Japan's first 103 landing forces, 33 never had a warship).
- **Nothing is learned from a loss.** Nine oilers in turn went the same way to the same boat.

### 1.6 The opening

- The scenario's forces (`scenarioForce` in `data/schema.ts`) have ships, a place, a speed and where they are bound.
  They have no transports, no troops and no mission. The five Japanese forces at sea on 8 December 1941 that were
  invasion convoys (Kota Bharu, the Kra Isthmus, Aparri, Vigan, and the Guam support group) are their escorts alone.
- The staff's daily routine first runs at the first 00:00 GMT after the opening (`step.ts` runs it when the clock
  reaches a whole day, and the war opens on one). So for the first 24 hours no landing is ordered.
- When it does run, the escorts lying stopped off Kota Bharu are "forces lying stopped at sea with nothing to do" and
  are sent in to port, and the landings are formed afresh at bases with men and lift, to arrive days later.
- The formations that landed in the first days are in the data at the ports they sailed from, with the beach as
  their second station (the Takumi Detachment at Samah, then Kota Bharu from 9 December). Only a formation's first
  station is ever applied (`logistics/supply.ts`, `arrivals`), so the second is a record and nothing more.

### 1.7 Why the wars swing by the seed

As far as the staff causes it:

1. **Single ships and single carriers are staked on single reports** (1.4). Whether a battleship meets a submarine
   on a sortie, or a lone carrier is found first, is one roll. Of the Allies' seven losses of cruiser size or more
   in the observed war three were such rolls for certain, and two more very likely.
2. **Which formation lies at the staging base decides a landing's size.** The same landing went with 813 men, 3,541,
   and 14,200 on different days (1.2). The size the staff asks for is a floor from a figure it cannot know (1.3,
   item 8); what goes is whatever whole formation is there.
3. **A landing's cover is whatever lies within 1,000 miles that morning**: one light cruiser four times in ten, four
   heavy cruisers three times.
4. **Transports sail unescorted and by the shortest way** (1.5), so what reaches the beach is a draw: 3,541 of
   11,200 men, 2,761 of 8,000.
5. **A losing fight ashore is fought to the last man on two rolls a day**, so a near thing is all or nothing.
6. **Japan's advance stalls when its lift and escorts are spent this way.** The fleet-level job's war lost Japan 81
   merchant ships in 200 days; `doc/verification.md` has 117 to 162 in 600.
7. **One roll decides whether the carrier battle is an ambush**: the warning of Japan's operation to draw the
   carriers out (`drawOut`: 0.7 from 1 April 1942). This one is history's own, and stays.

The air staff's part in it (which strike finds its target) is the carrier-battles job's.

### 1.8 What the staff reads that it could not know

Found while reading, and to be put right by section 3.1: `garrisonEstimate` reads the data's stations for dates
after the war opened; `airfields()` in `ai/carriers.ts` reads the enemy's squadrons from the state ("the staff knows
where his air groups are based"); `carrierAircraft()` in fleet-level's `unit/fleetStaff.ts` counts the enemy's
carrier aircraft from the state. Nothing in the new work may read the enemy's side of the state (8.3).

## 2. The record

What the opened sources say, in the order section 3 uses it. Page names are Wikipedia's unless marked; section 11
has the addresses.

### 2.1 The nights off Guadalcanal

- The campaign ran from 7 August 1942 to 9 February 1943. The Allies lost 29 ships in it, among them 2 fleet
  carriers, 6 heavy cruisers, 2 light cruisers and 17 destroyers; Japan 38, among them 1 light carrier, 2
  battleships, 3 heavy cruisers, 1 light cruiser and 11 destroyers. Japan took 10,652 men off at the end
  ("Guadalcanal campaign").
- **Savo Island, 8 to 9 August.** Mikawa sailed from Rabaul and Kavieng with seven cruisers and one destroyer the
  day the landing was reported, to attack the transports and their screen by night, when aircraft could not work. He
  was sighted twice by aircraft on the morning of the 8th; the reports reached the ships off Guadalcanal at 18:45
  and 21:30. Four Allied heavy cruisers were sunk. He did not go on to the transports: he "had no air cover and
  believed that U.S. aircraft carriers were in the area", and did not know they had been withdrawn that evening. He
  had also sent 519 men in two transports on the 7th; they were recalled and one was sunk by a submarine ("Battle of
  Savo Island").
- **Cape Esperance, 11 to 12 October.** Jōjima's reinforcement group (two seaplane tenders and six destroyers, with
  728 soldiers and seven guns) left the Shortlands at 08:00 for the 250-mile run; Gotō's three heavy cruisers and two
  destroyers followed to bombard the airfield. Ships within about 200 miles of the airfield were in danger from its
  aircraft by day. Scott's four cruisers and five destroyers had waited near Rennell Island since the 9th "to
  intercept and combat any Japanese ships approaching Guadalcanal", covering a convoy with 2,837 men. Aircraft
  sighted Jōjima at 14:45, 210 miles out; Scott turned in at 16:07; radar contact at 23:32. Scott claimed three
  cruisers and four destroyers sunk; one cruiser and one destroyer were, and two more destroyers by aircraft next day
  ("Battle of Cape Esperance", "Battle for Henderson Field").
- **The bombardment of 13 to 14 October.** Kongō and Haruna, with a light cruiser and nine destroyers, came from
  Truk, opened fire at 01:33 and in 83 minutes fired 973 shells of 14-inch. They destroyed 48 of the 90 aircraft on
  the field, burned almost all the aviation fuel and killed 41 men; one runway was in use again within a few hours.
  It was done so that a convoy could unload: between 1 and 17 October Japan landed 15,000 men ("Battle for Henderson
  Field").
- **13 to 15 November.** Eleven transports carried 7,000 men. Abe's two battleships, a light cruiser and eleven
  destroyers were to bombard the airfield on the night of the 12th so that the transports could unload next day.
  Reconnaissance and intelligence gave warning; Turner detached Callaghan with two heavy and three light cruisers and
  eight destroyers from his transports' escort to meet them. Next night two heavy cruisers bombarded for 35 minutes
  and did not put the field out of use; seven transports were sunk by its aircraft on the 14th and four more
  destroyed on the 15th. On the night of the 14th a second bombardment force, built round Kirishima, was met by two
  battleships. Japan lost both battleships, a heavy cruiser and three destroyers; the Allies two light cruisers and
  seven destroyers ("Naval Battle of Guadalcanal").
- **Tassafaronga, 30 November.** Eight destroyers under Tanaka, six of them carrying 200 to 240 drums of supplies
  each, with their torpedo reloads left behind to carry them. The Allies had a decoded message and a coastwatcher's
  report of the sailing; five cruisers and four destroyers sailed from Espiritu Santo just before midnight on the
  29th at 27 knots for the 580-mile run, and made radar contact at 23:06 on the 30th. One heavy cruiser was sunk and
  three badly damaged for one destroyer. Wright claimed four destroyers sunk and two damaged; Tanaka claimed a
  battleship and two cruisers ("Battle of Tassafaronga").
- **The runs themselves.** Destroyers ran down from the Shortlands and back in one night so as to be out of reach
  of aircraft by day; heavy equipment and most supplies could not go that way. The first, on 19 August, landed about
  917 men of Ichiki's regiment; the rest of it, in three slow transports, was turned back by aircraft on the 25th and
  sent to the Shortlands to go on by destroyer. Drums were pushed overboard for the shore to haul in, "without the
  ships stopping": on 3 December 310 of 1,500 were recovered, on 11 December 220 of 1,200, and "a typical night in
  December 1942 resulted in 1500 drums being rolled into the sea, with only 300 recovered". A run of 12 destroyers on
  7 December was turned back by torpedo boats. Submarines carried 20 to 30 tons each ("Tokyo Express", "Guadalcanal
  campaign", "Battle of Tassafaronga").

### 2.2 What each side believed, against what was so

| When | Who believed what | What was so | Page |
| --- | --- | --- | --- |
| 8 May 1942 | Japan: two carriers sunk in the Coral Sea, "Yorktown and a Saratoga-class" | one sunk; Yorktown fought at Midway four weeks later | "Battle of the Coral Sea" |
| June 1942 | Japan: Enterprise and Hornet the only carriers the Pacific Fleet had; no fleet on its way to Midway | three carriers were waiting | "Battle of Midway" |
| 4 June 1942 | The Army's bombers reported hits on four ships | none was hit | "Battle of Midway" |
| 8 August 1942 | Mikawa: American carriers near | they had gone | "Battle of Savo Island" |
| 11 October 1942 | Scott: three cruisers and four destroyers sunk | one and one | "Battle of Cape Esperance" |
| October 1942 | Japan: 10,000 Americans on Guadalcanal | about 23,000 | "Battle for Henderson Field" |
| 26 October 1942 | Japan: three carriers, a battleship, a cruiser or two and a destroyer sunk at Santa Cruz | one carrier and one destroyer | "Battle of the Santa Cruz Islands" |
| 26 October 1942 | The Americans: two carriers of the Shōkaku class hit and "eliminated", and a battleship and three heavy cruisers hit | two carriers and a cruiser hit, none sunk | "Battle of the Santa Cruz Islands" |
| 30 November 1942 | Wright: four destroyers sunk. Tanaka: a battleship and two cruisers | one destroyer; one cruiser | "Battle of Tassafaronga" |
| 22 December 1941 | Pye: two carriers and two fast battleships off Wake ("which were actually heavy cruisers"); he recalled the relief force | two carriers and heavy cruisers | "Battle of Wake Island" |
| 10 December 1941 | Kelly's B-17: a battleship hit off Aparri | no battleship was there | "Japanese invasion of Aparri" |
| October 1944 | Japan: "practically the whole U.S. Third Fleet" sunk off Formosa; an all-out pursuit was ordered on it | two cruisers damaged | "Formosa Air Battle" |

In the five actions where both the claim and the truth were opened as counts of ships sunk (Coral Sea, Cape
Esperance, Santa Cruz for Japan, Tassafaronga for each side), the claims were 2, 3.5, 3 or more, 4 and 3 times the
truth. Types were raised as often as numbers: cruisers reported as battleships twice in the table.

### 2.3 Squadrons and men forward

- Henderson Field was ready on 18 August 1942. On the 20th 18 fighters and 12 dive bombers flew in from an escort
  carrier; five Army fighters came on the 22nd; 11 dive bombers from a damaged carrier landed there on the 24th and
  stayed; 24 of Saratoga's fighters flew up from Espiritu Santo on 4 September, and 18 fighters from two carriers on
  the 13th. The field had 64 aircraft fit to fly on 3 September, 71 on the 20th (against 117 counted at Rabaul), 12
  after the bombardment of 13 October, 82 at its most on 12 November and 161 on 26 December ("Cactus Air Force").
- Japan brought bombers forward to Kavieng on 20 August and 2 September, and from 28 August worked seaplanes from
  Buin, the Shortlands and Rekata Bay ("Cactus Air Force").
- In the Indies "the Japanese spread their tentacles cautiously, never extending beyond the range of land-based
  aircraft unless they had carrier support. The distance of each advance was determined by the radius of fighter
  planes under their control." Tarakan's field was a forward base six days after it fell ("Dutch East Indies
  campaign").

### 2.4 Shipping

- Japan began the war with 6,384,000 tons of merchant shipping and ended it with under a quarter. Its navy "gave
  anti-submarine work low priority" and "few warships were allocated to protecting merchant shipping". American
  submarines sank about 1,300 merchant ships, 56 per cent of the loss; until late 1943 their torpedoes failed and
  their boats were spread on watch off bases ("Allied submarines in the Pacific War").
- Japan's escort command, the Combined Escort Fleet, was formed on 15 November 1943 "because of the very heavy
  losses"; before it, shipping was controlled by the Army, the Navy and two ministries apart. There was "insufficient
  force of escort throughout the war". The route judged safest ran along coasts its aircraft could cover; taking
  convoys far out to sea exposed them to submarines (USSBS, Interrogation Nav No. 11, Captain Oi).
- Japan's submarines were kept for warships: they sank about 184 merchant ships in the Pacific in the whole war
  ("Japanese submarines in the Pacific War").

### 2.5 The opening

- **Kota Bharu.** Three transports with about 5,200 men of the Takumi Detachment sailed from Samah on 4 December,
  escorted by Sendai, four destroyers, two minesweepers and a submarine chaser. They anchored about 3 km offshore
  shortly after midnight on 7 to 8 December local time; the bombardment began about 00:30 and the first wave was
  heading in by 00:45 ("Battle of Kota Bharu").
- **Southern Thailand.** The 5th Division landed at Singora from ten transports, with four destroyers; the 42nd
  Infantry Regiment at Patani from five, with eight destroyers; Kashii escorted seven transports from Saigon with the
  143rd Regiment for the landings on the Kra Isthmus. Eighteen transports in all, counting Kota Bharu's three
  ("Japanese invasion of Thailand").
- **Guam.** The South Seas Detachment (4,886 men in one place on the page, about 5,500 in another) and 370 men of a
  naval landing force, in nine transports with a minelayer and four destroyers, the four heavy cruisers of the 6th
  Cruiser Division in support; landed early on 10 December ("Battle of Guam (1941)").
- **Aparri.** About 2,000 men of the 48th Division in six transports from Mako, with Natori, six destroyers, three
  minesweepers and six submarine chasers; arrived before dawn on 10 December ("Japanese invasion of Aparri").
- **Wake.** The first attempt, on 11 December: three light cruisers, six destroyers, two transports and two old
  destroyers rebuilt as patrol boats carrying 450 men. The second, on the 23rd, added two carriers and the 6th
  Cruiser Division and landed 1,500 men at 02:35 ("Battle of Wake Island").

Not opened, and so not in this document as fact: the Vigan and Legaspi landings, Makin, and the port and day the
Wake force sailed.

## 3. The mechanisms

Rules for all of it:

- New staff code lives in `src/sim/ai/` and changes the war as `ai/theatre.ts` does now: through `command.ts`, and
  through the staff's own forming and ordering functions (`formTaskForce`, `order`, `sail`). Every new power the
  player gets is a command.
- It sees the enemy only through its side's contacts, messages and the estimate of 3.1. It never reads an enemy
  ship, squadron, garrison or stock from the state. The enemy's bases, their ports and who holds them are known to
  both sides, as now.
- It draws no random numbers. What is uncertain comes from what it was told, not from dice of its own.
- Its daily routine (`dayOfTheatre`) also runs in the first step of a war (3.3, R6). A new hourly routine,
  `hourOfContest`, is called from `step.ts` beside `hourOfMissions`.
- Local time at a base is the clock by its chart longitude: `hour = floor((time / 3600 + lon / 15) mod 24)`. Dusk
  and dawn at a place are the hours `lightAt` (`combat/light.ts`) turns to and from `night` there, found by stepping
  an hour at a time.
- Every constant below is in the table of its section with where it comes from. "Fitted" means worked back from one
  sourced event, named; it is still one event.

### 3.1 The staff's picture of the enemy

Files: `src/sim/ai/estimate.ts`, `src/sim/detect/claims.ts`, with tests; `state.ts`; `view.ts`.

One per side, in the save:

```ts
/** What a side's staff believes of the enemy (`doc/ai.md`, "The staff's picture"). */
export interface Estimate {
  /** Its claims of enemy ships sunk, in the order made. */
  claims: Claim[]
  /** Where it places the enemy's heavy ships; made afresh each day. */
  groups: PlacedGroup[]
  /** What it believes holds each enemy base it has a figure for, by base. */
  garrisons: Record<string, BelievedGarrison>
  /** What it believes the enemy has ashore on each of its own bases he has landed on; kept as `garrisons` is. */
  ashore: Record<string, BelievedGarrison>
  /** The enemy's airfields it believes in use, by base. */
  fields: Record<string, BelievedField>
  /**
   * The nights (the time of each dusk) on which enemy ships were seen within 30 miles of a base between dusk and
   * dawn, by base; the last 14 kept.
   */
  nights: Record<string, SimTime[]>
  /** What it has cause to fear at sea, for routing (3.11); made afresh each day. */
  dangers: Danger[]
}

export interface Claim {
  id: number
  time: SimTime
  position: Position
  by: 'aircraft' | 'ships' | 'submarine'
  /** The type she was taken for. */
  type: ShipType
  /** Her id, where the claimant's contact had her identified. */
  shipId?: string
  /** `seen`: she went down in sight. `claimed`: the hits claimed on her should have sunk her. */
  grounds: 'claimed' | 'seen'
  /** No longer believed: she has been sighted since, the count of her type won't bear it, or the player has said so. */
  struck?: 'count' | 'player' | 'sighted'
  /** The player has confirmed it, and the count does not strike it. */
  held?: true
}

export interface PlacedGroup {
  at: Position
  /** The base it is thought to lie at, where it is not at sea. */
  baseId?: string
  /** How many of each type; a share of a ship where the staff can't say which base holds her. */
  types: Partial<Record<ShipType, number>>
  asOf: SimTime
  from: 'contact' | 'lastSeen' | 'list' | 'signals'
}

export interface BelievedGarrison {
  men: number
  asOf: SimTime
  from: 'fought' | 'landingSeen' | 'record'
}

export interface BelievedField {
  /** The most aircraft it has been seen to send or put up in the last `FIELD_MEMORY_DAYS`. */
  aircraft: number
  asOf: SimTime
  /** The staff believes it out of use until then: its own ships shelled it enough (3.8). */
  outUntil?: SimTime
}
```

`state.estimates: Record<Side, Estimate>`.

#### The enemy's list

`listed(world, startTime, side, time)` gives the enemy's ships by type that the staff knows to be in the theatre. It
is read from the data alone: the ships of the enemy's navies in the scenario's files as the war opened, those of them
`elsewhere` counted from the day they arrive, and every ship whose `joins` day is `LISTED_AFTER_DAYS` or more past;
less those whose `leaves` day has come. It never looks at `state.ships`. (Judgement: navy lists were public before
the war and a new ship was known to the other side within months. Call 3 of 9.1.)

#### Claims

`detect/claims.ts` has one function, `claim(state, side, what)`, which adds a `Claim` and tells the side (message
kind `enemyShipSunk`, as now, with "claimed" in its text where the grounds are `claimed`). It is called from four
places, each one line where the action already knows what it needs:

1. **A ship seen to sink** (`combat/damage.ts`, `sinkShip`, where it sets `ship.sunk.seen`): grounds `seen`. Her
   type and id are hers where the contact has her identified. Otherwise her type is the contact's: of the types the
   contact is thought to hold, the one it holds most of that has not already been claimed from that contact; ties go
   to the heavier. So a contact garbled to "two battleships" yields a battleship claimed when a cruiser of it sinks,
   as Pye's cruisers were battleships (2.2).
2. **An air strike on ships** (`air/attack.ts`, `reportAttack`; the carrier-battles job's file, so this line goes in
   after that branch is merged). For each ship attacked that was not seen to sink: the hits claimed on her are her
   true hits and the false ones her sections claimed (`run.claimed`, as now). She is claimed sunk when
   `torpedoes claimed + BOMB_AS_TORPEDO × bombs claimed >= SINKS[type she was taken for]`.
3. **A submarine's attack** (`combat/submarine.ts`, `attack`; the submarine job's file, same rule): the same sum on
   the torpedo hits the boat claims.
4. **A surface action** (where an engagement ends, `combat/finished.ts` or `engagement.ts`): each of the side's
   ships whose last target she hit was burning or stopped when the side lost sight of her, and was not seen again
   before the action ended, claims her sunk, as the type the contact took her for. Claims by several ships on one
   identified ship are one claim. Claims on a contact not identified are counted ship by ship, up to the number of
   ships the contact was thought to hold. By day and at short range ships are identified and the claims are right;
   in a night action they are not, and three ships that each saw their target burn and vanish claim three. That is
   where Cape Esperance's seven and Tassafaronga's four came from (2.2).

#### How many are afloat

For each type: `afloat = max(seen, listed − claims standing)`, where `seen` is the number of that type in the
side's contacts last seen within 24 hours at `classified` or better, each contact once.

- **Struck by sighting.** A contact that identifies a ship with a standing claim on her strikes the claim (`sighted`)
  and tells the side: "Yorktown, claimed sunk on 8 May, has been sighted."
- **Struck by the count.** While `listed − claims standing < seen` for a type, the oldest standing claim of that
  type with grounds `claimed` and not `held` is struck (`count`); then the oldest `seen`.
- **Struck by the player** (3.13).

Nothing else corrects it. A staff that has claimed three carriers believes the enemy three short until it sees
otherwise, and plans on it.

#### Where they are

Each day `groups` is made afresh, for the heavy types only (battleship, battlecruiser, fleet, light and escort
carrier, heavy cruiser):

1. A contact holding heavy types, `classified` or better, last seen within `AT_SEA_HOURS`: a group `contact` at its
   last position.
2. One seen longer ago than that and within `FORGOTTEN_AFTER_SECONDS` (72 hours, as contacts are kept now): a group
   `lastSeen` at the enemy's harbour or fleet base nearest its last position. It has gone in.
3. A warning from signals intelligence: a group `signals` where the warning puts it. Today the one such warning is
   the Allied side's of Japan's operation to draw the carriers out (`drawOut`, when `known`): it places the carriers
   Japan is believed to have afloat at that base from the day of the warning. `placeBySignals(state, side, group)` is
   the seam the intelligence job feeds (5).
4. What is left of `afloat` after those: groups `list`, one at each of the enemy's fleet bases (`port: 'fleetBase'`),
   shared between them in proportion to the heavy ships put there by rule 2 in the last `HABIT_DAYS`, and equally
   where none has been. Shares of a ship are allowed.

#### Garrisons

`garrisons[base]` replaces `garrisonEstimate`, which is deleted.

- **As the war opens**: for each base the enemy holds, the men the data stations there on the opening day (`record`).
  This is `garrisonEstimate` at `startTime` and never later.
- **A landing seen**: when a base changes hands to the enemy, or the enemy lands on it, the figure is the men the
  staff saw go in: `MEN_PER_TRANSPORT_SEEN` for each transport, and `FAST_TROOPS` for each destroyer and light
  cruiser of a force with no transport, in the contacts it held within 30 miles of the base in the three days
  before; `UNSEEN_LANDING_MEN` if it saw none (`landingSeen`).
- **Ships seen going in afterwards**: each enemy contact holding transports that comes within 30 miles of the base
  adds `MEN_PER_TRANSPORT_SEEN` a transport, once a contact. What comes unseen, by night, is not added.
- **Fighting**: each day the side has men ashore against it, or it has men ashore against the side, the figure moves
  `ASHORE_LEARN` of the way to the truth (`fought`). This is the one place the true figure is read, and it is read as
  the troops in contact would learn it.
- A landing thrown back with no day's fighting completed sets the figure to at least `MEN_FOR_EACH` times the men it
  lost: the staff at least learns it was not enough.

#### Airfields

`fields[base]`, for each enemy base with a strip or a seaplane anchorage:

- As the war opens, each enemy base the scenario's `air.json` has aircraft at: `UNKNOWN_FIELD_AIRCRAFT` (the staff
  knows the field is used, not by how many).
- A raid on the side's ships or bases by land aircraft or seaplanes is put down to the nearest enemy field or
  anchorage within that aircraft type's radius of the place raided; the field's figure becomes the raid's size if
  that is more. Aircraft met over an enemy field by the side's own raid count the same way.
- A figure not renewed for `FIELD_MEMORY_DAYS` falls to nothing: the field is believed empty.
- A strip the enemy has built since the war opened is unknown until it is raided from or flown over.

`ai/carriers.ts`'s `airfields()` is changed to read `fields` in place of the enemy's squadrons.

#### Constants

| Constant | Value | From |
| --- | --- | --- |
| `LISTED_AFTER_DAYS` | 60 | judgement |
| `BOMB_AS_TORPEDO` | 0.35 | judgement |
| `SINKS` (torpedoes, or their worth in bombs, the staff holds enough to sink one) | destroyer 1, light cruiser 2, light and escort carrier 2, heavy cruiser 3, fleet carrier 3, battlecruiser 4, battleship 5, others 1 | judgement |
| `AT_SEA_HOURS` | 12 | judgement |
| `HABIT_DAYS` | 60 | judgement |
| `MEN_PER_TRANSPORT_SEEN` | 600 since 23 December 2026, 1,000 before | the mean of seven landings (`data/sources.md`); the game's transports can carry 1,070 to 3,000 |
| `UNSEEN_LANDING_MEN` | 1,000 | judgement |
| `ASHORE_LEARN` | 0.25 a day | judgement |
| `UNKNOWN_FIELD_AIRCRAFT` | 24 | judgement |
| `FIELD_MEMORY_DAYS` | 14 | judgement |

The check on the judgements is a measure, not a constant: over a headless war, ships claimed sunk against ships sunk
should run between 1.5 and 4 to 1 where the actions were at night or from the air, as the five sourced actions did
(2.2), and near 1 to 1 by day with guns. If it does not, `SINKS` and rule 4 are what to look at, and a multiplier on
claims is not the answer (8.3).

#### Tests

- `listed` gives the same answer whatever is done to `state.ships`; counts a ship 60 days after she joins and not
  before; drops one on her `leaves` day.
- A carrier hit by two bombs and claimed hit by three torpedoes and two bombs is claimed sunk; `afloat` falls by one;
  an identified contact on her strikes the claim and tells the side.
- Three ships firing on one unidentified destroyer that burns and is lost to sight claim three where the contact was
  thought to hold three or more, and one where she was identified.
- Two carriers seen at once with one believed afloat strikes the oldest `claimed` claim.
- A garrison estimate is unchanged by men landed unseen, rises by 1,000 a transport seen, and moves a quarter of the
  way to the truth for each day of fighting.
- A raid of 27 bombers sets the nearest field within their radius to 27; 14 days later it is gone.
- Change every enemy ship's place in the state without a contact changing: `groups` is unchanged.

**As built (22 December 2026).** As above, with these differences. The type is `StaffEstimate`, since `Estimate` is a
contact's. A garrison keeps its `quality` beside its men, so the odds are worked in men of the first quality as
`garrisonEstimate` had them. A base with no figure of its own is read from the lists when asked, not copied into the
save. Raids on ships in harbour claim as those at sea do. A contact whose types were never made out gives the ship's own
type, the men in action being near enough to tell. Merchant ships and auxiliaries, which no list counts, make no claim.
A raid on an enemy field counts the fighters that met it. `dangers` waits for 3.11.

**Changed 24 December 2026** (approved by the user with `playability-fixes.md`, group 3). A claim is one for each enemy
ship in an action, not one for each ship that hit her, and its type is that of the ship attacked (or the class heavier,
where an aircraft's report has put her up to it), not the one her force has most of: Kirishima alone had been claimed as
five battleships, and four carriers sunk as destroyers. A claim keeps the ship it was truly made on (`of`), which the
view leaves out. Claims still run ahead of sinkings, from hits believed and ships lost to sight burning or stopped, and a
ship met again in a later action can be claimed again.

| 8 seeds, claimed or seen to sink for truly sunk | Before | After |
|---|---|---|
| Cape Esperance, Allies and Japan | 33 for 15, 6 for 1 | 24 for 15, 4 for 1 |
| Guadalcanal, first night | 37 for 26, 55 for 40 | 27 for 26, 48 for 40 |
| Guadalcanal, second night | 36 for 10, 21 for 6 | 15 for 10, 10 for 6 |
| Java Sea | 10 for 4, 21 for 9 | 9 for 4, 13 for 9 |
| Savo Island | 12 for 4, 34 for 25 | 9 for 4, 28 for 25 |
| Surigao Strait | 59 for 55, 9 for 10 | 55 for 55, 9 for 10 |
| Tassafaronga | 13 for 6, 4 for 2 | 8 for 6, 4 for 2 |

That left the claims short of the record at night: the repeats had been making up for crews who believed only the hits
they truly made. What was missing was false hits.

**What ships in action believe (24 December 2026, `src/sim/detect/battleClaims.ts`).** Each ship keeps what she believes
of every enemy she has fired on, by the one rule for both sides. It comes from the Office of Naval Intelligence's Combat
Narratives (section 11):

| What they tell of | The rule |
|---|---|
| "Blinding flashes, smoke, and splashes" (Tassafaronga); Washington's spotters blinded by her own 5-inch guns | A shell that falls where the target lies and doesn't hit her can be taken for a hit. The chance is none close to, and rises to one half (judgement) at the furthest she can be made out as she is lit; it is one half where only her gun flashes or a radar echo show her |
| Radar plots that followed the fall of shot | With a plot worked as a drill the chance is never over one quarter (judgement) |
| Helena, Boise and Salt Lake City on one target at Cape Esperance; "many duplications resulted" | All who have fired on her in the last 30 seconds (judgement) see the same hits, and each takes them for her own |
| Buchanan "3 minutes later saw two explosions"; Fletcher's "six minutes later"; the Java Sea's ten minutes | An explosion at a target within 15 seconds (judgement) of when a ship's torpedoes should reach her is taken for theirs, whoever made it |
| The Java Sea's torpedoes that "exploded … as they finished their runs" | One in ten (judgement) of a ship's torpedoes that miss blows up at the end of its run |
| "The ship disappeared, but no one saw it sink" (Tassafaronga); "disappeared after one salvo" (Cape Esperance) | In the dark, one lost to sight within a minute (judgement) of hits believed on her is held sunk if those of that minute are enough for her type (`SINKS`), as one last seen burning or stopped is |
| Ships that "turned away and disappeared in the smoke" by day (Java Sea), and were not claimed | By day, or on a radar plot, she is seen to go; only one last seen burning or stopped is held sunk. One that shows up again is known for the same ship, where in the dark she is taken for another |

The figures marked judgement were set before anything was measured and have not been moved since. An action goes as it
did: its ships' fortunes are the same in all 56 runs, and only what is believed of them changes.

| 8 seeds, claimed or seen to sink for truly sunk | One claim a ship | With what they believe | The record |
|---|---|---|---|
| Cape Esperance, Allies and Japan | 24 for 15, 4 for 1 | 26 for 15 (1.7), 4 for 1 (4) | Allies 9 for 2 (4.5) |
| Guadalcanal, first night | 27 for 26, 48 for 40 | 26 for 26 (1.0), 58 for 40 (1.4) | Allies 7 for 3 (2.3) |
| Guadalcanal, second night | 15 for 10, 10 for 6 | 40 for 10 (4.0), 13 for 6 (2.2) | Allies 5 for 2 (2.5) |
| Java Sea | 9 for 4, 13 for 9 | 12 for 4 (3.0), 19 for 9 (2.1) | Allies one or two for none |
| Savo Island | 9 for 4, 28 for 25 | 10 for 4 (2.5), 49 for 25 (2.0) | Japan "grossly exaggerated" |
| Surigao Strait | 55 for 55, 9 for 10 | 57 for 55 (1.0), 9 for 10 (0.9) | not opened |
| Tassafaronga | 8 for 6, 4 for 2 | 20 for 6 (3.3), 6 for 2 (3.0) | 4 for 1 (4), 3 for 1 (3) |

Two fall short of the record: Cape Esperance and the first night off Guadalcanal, for the Allies. Most
of the ships sunk there (14 of 15 and 19 of 26) are seen to sink, which leaves little to be believed of them; whether
too many are seen to was not looked into. The two American figures for ships lost at Guadalcanal are Nimitz's, made up from the ships' reports and lower
than their sum, as is his for Cape Esperance: the ships' own there added up to about 15.

### 3.2 Weighing an operation

File: `src/sim/ai/risk.ts`, with tests.

Every operation the staff starts (a landing and its cover, a carrier force's mission, a bombardment, a run, a barrier
force, a raid, a convoy to a front base) is weighed first, from the estimate and the staff's own forces, and the
weighing is kept with the plan so the player can read it (3.13).

```ts
export interface Proposal {
  side: Side
  at: Position
  /** When it gets there and when it leaves. */
  arrive: SimTime
  leave: SimTime
  /** The ships that go, by type, with any force already ordered to the same place for the same hours. */
  ships: Partial<Record<ShipType, number>>
  /** Its track in, for the hours of daylight it spends in reach of the enemy's fields. */
  track: Position[]
  speedKnots: number
  risk: 'high' | 'low' | 'medium'
}

export interface Weighing {
  ours: number
  theirs: number
  /** Enemy aircraft believed within reach, and the daylight hours spent in their reach. */
  aircraft: number
  daylightHours: number
  odds: number
  go: boolean
  /** One sentence for the player: what it fears, what it has, what it needs. */
  why: string
}

export function weigh(state: SimState, world: World, proposal: Proposal): Weighing
```

- `ours` is the sum of `WARSHIP_VALUE` (`combat/submarine.ts`) over `ships`.
- `theirs` is the sum, over the estimate's `groups`, of each group's value where it can meet the force: where
  `sea miles from the group to the place / MEET_KNOTS + alarm <= hours from first seen to leaving`. `alarm` is
  nothing for a group at sea (`contact`) and `ALARM_HOURS` for one in port. "First seen" is the earlier of the
  force's arrival and the first daylight hour its track lies within `SEARCH_NMI` of a field the estimate has in use.
  A group's carriers count only for the share of those hours that are daylight, up to the whole at six hours of it.
- `aircraft` is the sum of the estimate's figures for fields within `DAY_DANGER_NMI` of the track or the place;
  `daylightHours` is the daylight the force spends inside that distance of any of them.
- `odds = ours / theirs`, and is as good as could be where `theirs` is nothing.
- `go` when `odds >= NEED[risk]`, and the air allows it: warships spend no more than `HOURS_UNDER_AIR[risk]` daylight
  hours within `DAY_DANGER_NMI` of a field in use; transports, cargo ships and tankers spend none, unless a field of
  the side's own with `OWN_COVER_FIGHTERS` fighters or more is within `DAY_DANGER_NMI` of the place, or carriers of
  the side's are ordered there.
- `risk` is the risk order of the fleet the force will sail in, once the fleet-level branch is merged
  (`riskOrderFor`, section 5); `medium` before that and for a force in no fleet. It is raised one step for an
  operation at a base where the side's men ashore are out of supplies or losing (3.4): a staff with an army starving
  on an island takes chances it would not take otherwise, as Japan's did in November 1942 (2.1).

`why` is built from the figures, in plain words. For a go: "Bombarding Guadalcanal tonight: nothing is believed
within reach but the destroyers seen there on two of the last five nights (worth 2); the force is worth 15. Five
hours of daylight within reach of the field, believed to hold 60 aircraft." For a hold: "Holding the landing on
Port Moresby: two carriers and four cruisers are believed at Brisbane, 30 hours away (worth 32); the landing has a
light carrier and four cruisers to cover it (worth 19), and needs as much as it meets."

| Constant | Value | From |
| --- | --- | --- |
| `MEET_KNOTS` | 22 | judgement |
| `ALARM_HOURS` | 6 | judgement; the cruisers that fought Tassafaronga sailed "just before midnight" on a warning of that day (sourced), the hour of the warning not seen |
| `SEARCH_NMI` | 350 | judgement; Jōjima's group was sighted 210 miles out (sourced), and the carrier-battles job's practice files search to 300 miles and more |
| `DAY_DANGER_NMI` | 170 | sourced: ships within about 200 miles (170 nautical) of Henderson Field were in danger by day ("Battle of Cape Esperance") |
| `NEED` | low 1.5, medium 1.0, high 0.67 | judgement |
| `HOURS_UNDER_AIR` | low 2, medium 5, high 8 | judgement; a force that arrives three hours after dark and leaves three hours later spends four to five hours that are not night inside 170 miles at 28 knots, which is what the runs of 1942 accepted |
| `OWN_COVER_FIGHTERS` | 12 | judgement |

Tests: the same proposal weighed twice with the enemy's true ships moved, and no contact changed, gives the same
answer; a group in port 500 miles off counts against a landing that stays two days and not against a force that is
seen for eight hours; carriers count for nothing against a force seen only in the dark; a transport is refused a
daylight hour under a believed field and allowed it with 12 fighters of its own at the place; the three risk orders
give three answers on the same figures; `why` names the base, the ships believed and both worths.

**As built (step 3, 22 December 2026; the changes are Claude's calls).** `risk.ts` and `plans.ts` weigh landings with
their cover, carrier raids and the carriers' attacks. What differs from the above: own fighters cover a place their
radius reaches, not only one within 170 miles, or Formosa's Zeros would not cover Luzon; a force whose carriers have as
many aircraft as the enemy is believed to have near is not bound by the hours of daylight; plans have a ninth kind,
`carriers`; "Hold" also turns home what has sailed; and the enemy's ships that nobody has seen are shared among fleet
bases navy by navy, so the American battleships are not looked for at Singapore. R5 (3.3) is narrowed: over 70 days of
one war (seed 1) Japan held 16 bases it had taken with R5 as built and 24 without the part about bases taken without a
fight, because every landing party sat still for 120 days where it landed. Such a base now keeps its men from being
moved to the rear, which was the fault R5 was for, and may still send them to land further on.

**Mended (23 December 2026; the rules and their constants are Claude's calls).** In three wars from 8 December 1941
Japan's advance stood still: landing after landing was held for battleships believed at Singapore or days away. In
history Japan went ahead against the same fear, with its bombers over those waters and heavy ships of its own at hand.
What was wrong, and what is so now, the same for both sides:

- *An enemy too far off to come counted in full*, because a slow landing force is in sight of his fields for days. He
  cannot tell where it is bound sooner than a day before it is there (`BOUND_KNOWN_HOURS`, 24), so only what can sail
  and arrive after that counts.
- *The side's own aircraft ashore counted for nothing.* Each torpedo bomber, dive bomber or level bomber that carries
  torpedoes within its radius of the place now adds 10/45 to what the force is worth, by the daylight there is, as an
  enemy carrier's day counts against it (`STRIKE_WORTH`). The 85 that sank Prince of Wales and Repulse come to 19
  against the two ships' 12.
- *The staff only waited.* A landing held for want of ships now takes up to three covering forces, from as far as
  2,000 miles, if they can be there within 12 hours of it (`COVERS_MOST`, `COVER_GATHER_NMI`, `COVER_LATE_HOURS`); if
  that is not enough, up to two battleships and four heavy cruisers are brought to the port nearest it (`gatherHeavies`).
- *Heavy ships nobody had seen were put at a fleet base under the side's own bombers*: Singapore, with a dozen torpedo
  bombers in reach of it. They are now shared among his other fleet bases (3.1), as the side's own staff would not lie there.
- *One aircraft believed at a field stopped every transport.* Fewer than a dozen between his fields near the place do
  not hold the day (`HOLDS_THE_DAY`, the same dozen that counts as cover for the side's own). And a raid was put down to
  the nearest strip it could have come from, in use or not, so that the staff believed in fields with nothing on them: it
  is now put down first to one already believed in use.
- *Carriers were sent past his airfields by the shortest way*: from Kure to Kuching 90 miles off Manila, where bombers
  took three of four in a day of one war. Carriers on a raid and covering forces now go the safest way (3.11), and so does every
  force under way whose route is made again at sea; until now only the first order did.
- *Fighters stayed where they were not wanted.* The nearest open field to a landing held for want of cover, within 500
  miles, is now sent fighters whose radius reaches it (3.10).
- *Small landings waited up to a fortnight for a night run* and filled the eight places there are for landings at once.
  They now go by day if the weighing lets them, and count from their first run where they go by night.
- *Four fleet carriers went with 800 men.* A landing sized under 3,000 men takes light carriers or none.
- *A division stood still for want of ships for the whole of it*, with ships for 5,000 beside it and 800 men wanted. As
  many now go as there are ships for, if they are enough. A move by a formation's own plan (3.9) is still whole or not at all.

Claims of ships sunk do come off what is believed (3.1), and did before.

**Mended again (23 December 2026; Claude's calls).** In three wars of 600 days the Allies lost 93, 70 and 63 destroyers and
Japan 75, 67 and 34, most by day to land-based bombers with torpedoes. Of those counted only 23% were sunk within 170 miles of the
bombers' field. The staff feared every field to 170 miles, whatever flew from it. The record of such bombers at ships:

| Attack | Flown from | Sea miles |
| --- | --- | --- |
| Lexington, 20 February 1942 | Rabaul | 390, as the article gives it |
| Prince of Wales and Repulse, 10 December 1941 | Saigon and Thu Dau Mot | 433 |
| Marblehead and Houston, 4 February 1942 | Kendari | 475 |
| Chicago and her force, 29 January 1943 | Rabaul | 676 |

(Wikipedia, "Action off Bougainville", "Sinking of Prince of Wales and Repulse", "Battle of Makassar Strait" and "Battle of
Rennell Island", read 23 December 2026; the last three measured from the data's base to the article's position.)

- *A field is feared as far as the ship-killers seen from it reach.* A raid tells those raided what kinds came. The staff
  keeps with the field how many of them can sink ships under way, and their radius, for 14 days (`BelievedField.strikers`).
  Until any have come from it the field is feared to 170 miles, by what is thought to be there, as before. Phillips "thought that
  Japanese planes could not operate so far from land"; both staffs begin a war as wrong as that and learn by being hit.
- *Less the further off.* The record shows strikes pressed home at any distance the aircraft could go; no source was
  found for how many were sent by range. What falls off is how often a field can send them. A sortie of so many miles
  out and back, with 80 minutes on the field, taken as 100 miles' flying, comes round (170 + 100) / (miles + 100) as often
  as one at 170 miles (`strikesAt`): 0.54 at 400 miles, 0.41 at 561. An hour of daylight counts as that much of an hour. The
  air staff weighs its targets by the same 100 miles (`strikeScore`).
- *Hours under his aircraft with cover of the side's own don't count*, looked at hour by hour along the way for those further off
  than 170 miles. Transports still spend no bare hour within 170 miles, and beyond it no more than warships.
  *Narrowed on 23 December 2026 (Claude's call):* the fighters ashore whose radius reaches a place count for a landing or a relief, which
  the air staff does cover (`air/staff.ts`), and for warships by themselves only within 25 miles of the fighters' own field, the reach of
  the patrol flown over it (`CAP_COVER_NMI`). Night forces had lain off by day, and gone, on the strength of patrols nobody flew
  (`verification.md`, "Small warships lost early").
- *Every move is weighed.* Ships sent to a station, heavy ships brought up, forces sent after a contact, troops moved and
  empty troopships are weighed for the way there. Going into a port of their own, they are weighed only until they are in it
  (`weighPassage`): a ferry was held for a fleet 65 hours off.
- *A barrier that would lie off by day within reach, with no cover, is out for one night, not four.*
- *No night force or bombardment passes under coast guns as heavy as its own on its way in* (`passesGuns`): guns of another base within
  30 miles of where it is bound. Corregidor's lie across the way in to Manila, and in the wars before this Japan lost from 6 to
  16 destroyers a war to them, most sent to Manila as if they weren't there.
- *What a landing must hold.* The Allies landed 900 men on Guadalcanal and lost it in six days to 3,500. A landing now has
  men enough to hold against what he could bring back in a week: three quarters of what is believed at the strongest of his bases
  within 1,440 miles, or within 600 where the side's own bombers would sink a convoy, and never more than 5,000, the most that got ashore on
  Guadalcanal in a week ("almost 5,000", 29 August to 4 September 1942, "Guadalcanal campaign"); at the odds of 1.5 his staff
  would want. It is looked for in the 12 days before the landing's day; from that day the men to take it will do.

**Carriers off a base (23 December 2026; Claude's calls).** More carriers were lost on raids after the mends above. Traced hit by hit, in
the first 80 and 95 days of two June wars every American carrier hit was hit by a submarine, and none by aircraft: a force on station lay stopped, off
Guadalcanal for two days on a Japanese submarine station, and a boat that is not passed by has another try each hour. The Japanese
carriers lost off Midway and Singapore were lost to aircraft. So there were two causes, and a third in how long carriers stayed.

- *A force on station keeps under way* (`keepWay`): carriers on a raid or off a landing, and covering forces and barriers waiting out of
  reach, steam up and down a line of 24 miles at 15 knots or what their oil allows. The submarines' rules are as they were.
- *What defends against what strikes.* A carrier force was covered if it had as many aircraft of any kind as were believed ashore. Now the
  half of its fighters that don't go with its strikes stop one aircraft each of those believed able to sink ships, each field's
  counted by how much of a day's strikes comes so far (`strikesAt`); of a field none of whose kinds has been seen, any may be one.
  An hour is covered where fewer than a dozen are left. What is left counts against the force as the enemy's carrier aircraft do
  (10 for 45), so the odds of its risk order hold for them too. One fighter for one bomber is a judgement. The guns are not counted by
  themselves, only as the worth of the ships that carry them.
- *What a raid is for.* A raid goes only where something is believed to be, and not where what is left of his aircraft is worth more than
  the aircraft and heavy ships believed there. The canal is worth any raid.
- *Fleet carriers with a landing, and for how long.* The record:

  | Landing | Fleet carriers | Stay |
  | --- | --- | --- |
  | Wake, 23 December 1941 | Soryu and Hiryu | strikes from the 21st or 22nd to the 23rd |
  | Rabaul, 23 January 1942 | Akagi, Kaga, Shokaku, Zuikaku | strikes on the 20th and 22nd |
  | Guadalcanal, 7 August 1942 | Saratoga, Enterprise, Wasp | left on the evening of the 8th, with 78 fighters of 99, for fear of "enemy torpedo and bombing planes" and for want of fuel |
  | Leyte, 20 October 1944 | Task Force 38 | by noon on the 23rd three groups were 260 miles north-east of Samar, and the fourth on its way to Ulithi |

  (Wikipedia, "Battle of Rabaul (1942)", "Hiryū", "USS Wasp (CV-7)", "USS Saratoga (CV-3)"; "The Landing in the Solomons" and "Beans,
  Bullets, and Black Oil", chapter 21, both on HyperWar; read 23 December 2026. For Port Moresby, where the carriers were sent to meet the
  enemy's and the landing was called off, no source was read.)

  So they do go, for days and not weeks. They go with a large landing where the side's own fighters ashore don't hold the day; they wait 450 miles
  off until the day before it, stay at most two days after, and leave sooner once the men are ashore or have turned back. Before,
  they sailed at their own speed, and could be there and gone before the landing came.
- *A raid pulls out like any other force*: for its losses, or where what is now believed there is too strong (`pullsOut`).

**Weighed by the way they go (23 December 2026; the rules and their constants are Claude's calls).** In two of three December wars Manila was
never attacked, in 180 days. Traced day by day, no plan for it was ever refused: there were too few men, from the first day it could
be begun, and nothing said so. Japan opens with 206,000 men, and by the thirteenth day had lost 74,000 of them, most of them at sea. One
landing after another for Victoria Point, Penang and later Mergui sailed from Bangkok, Saigon and Moji past Singapore, because each was
weighed along a straight line, which crosses the neck of Malaya. Four faults, mended for both sides alike:

- *The way.* Landings, reliefs under way, carrier raids, the carriers' attacks and bombardments are weighed along the way by sea they would
  sail, there and back: the safest (`wayOf`), or for a bombardment and the carriers' attacks the shortest (`shortestWay`). Each part of a
  landing from several bases is weighed by its own way, and left out if it should not go; the rest go if they are enough. Carriers at Sydney no longer go to
  Midway through the Marshalls. Runs, barriers and forces sent after a contact are still weighed straight.
- *What lies by the way.* His ships were counted by how soon they could reach the place. They are now also counted at each hour of the way
  there, and the worst of these stands: his ships at Singapore are 14 hours from Penang, and the convoy goes by the harbour mouth.
- *Cover on the way.* The air staff keeps fighters over a landing from 100 miles off its beach (`COVER_BEACH_NMI`), and over nothing on its
  way there. The weighing took any fighters with the radius for cover all the way. For transports the hours beyond that
  now count towards `HOURS_UNDER_AIR`, each by the aircraft believed there, in full at 45 (a carrier's; judgement). Without any fighters in
  reach transports still go nowhere near a field by day.
- *The hour of sailing.* The staff rules once a day at the same hour, so a landing held for an hour of daylight too many was held every day.
  One held by daylight alone is weighed, all its parts together, for sailing 6, 12 and 18 hours later, and waits in port for the first that will do (`sails`).

And for the men:

- *A landing short of men says so*, as a held plan, and is asked after again every day.
- *Its men are kept for it.* While those within reach are enough for the lesser odds (1.5), nothing due after it draws on them, but for any over that.
- *From its own day it goes at the lesser odds* if no more can be had, with all there are up to the better odds (2.5). Before, that
  was from 30 days after its day, when the men had gone elsewhere.
- *A base the enemy landed on lately keeps the men to hold it, not all it has*: two for each three the strongest of his bases near enough
  is believed able to spare. The runs of the Allies' destroyers into Lingayen, a few hundred men at a time, had held 20,000 men
  there for 120 days from the last of them, long after Manila had fallen. No relief elsewhere is drawn from such a base, as before.

Not mended: the parts of a landing from several bases sail the same day and arrive as their distances have it, so that at Singapore 500 men went in
against 44,000 while the rest were days away.

### 3.3 First repairs

Small changes to `ai/theatre.ts` and `ai/carriers.ts` that need no new state. They come first in the build (step 1)
because they stop the largest losses of 1.4 and 1.5 at once, and every later measure is clearer without them.

- **R1. No gunship is sent after a submarine.** The daily sortie rule skips a contact whose types are all
  `submarine`. Hunting her with destroyers is the submarine job's.
- **R2. The sortie rule takes the lightest ships that are enough, and never a ship alone.** Ships are taken
  lightest first (destroyers, light cruisers, heavy cruisers), until they are worth `INTERCEPT_ODDS` times the
  contact. A battleship or battlecruiser goes only against a contact thought to hold one or a carrier. The force has
  at least three ships and at least two destroyers; a base that cannot make that up sends nothing. (Section 3.6
  later replaces the rule for forces making for a base; this one stays for raids on shipping at sea.)
- **R3. The screen.** No force the staff forms has a carrier, battleship, battlecruiser or heavy cruiser without
  destroyers: `SCREEN_WANTED` a heavy ship where the port has them, and `SCREEN_LEAST` in the force whatever its
  size. A port with a heavy ship and no destroyer sends for destroyers first (3.5) and sails nothing heavy until
  they come. This goes in `outfit` or beside it, so every caller gets it: `support`, `carrierForce`, the sortie rule,
  and `form` in `ai/carriers.ts`.
- **R4. No oiler is sent alone into the enemy's waters, and none to a submarine.** `rescue()` skips a stranded
  force that is a submarine on patrol. For any other it sends the oiler with at least one destroyer or escort where
  the force lies more than `OWN_WATERS_NMI` from a base of the side's, and not at all where it lies within
  `ENEMY_WATERS_NMI` of an enemy harbour, fleet base or field believed in use; and it sends no second oiler to a
  force within `AFTER_A_LOSS_DAYS` of losing the first. The boats' own fuel is section 5's seam with the submarine
  job. Until that job is built a boat that runs dry stays dry, which is better than what happens now.
- **R5. A base just taken keeps its men.** `expedition()` holds a garrison for `HOLD_LANDED_ON_SECONDS` after
  `base.landedOn`; it now also holds it after `base.taken`, which is set when a base falls without a fight.
- **R6. The staff's day begins as the war does.** In the first step of a war `step.ts` runs the daily routines
  (`dayOfLand` excepted) once, so what is due on the opening day is ordered on it.
- **R7. A force that comes in with nothing to do goes to a proper port.** "Forces lying stopped at sea with nothing
  to do come in" sends them to the nearest harbour or fleet base of the side's with `STATION_OIL_TONS` of oil that
  `safe()` in `ai/carriers.ts` passes (no enemy airfield in use within `SAFE_NMI`, no enemy fleet base within
  `FLEET_BASE_NMI`), and to the nearest with the oil where none passes; not to the nearest port of any kind. Kiska
  is a harbour 215 miles from Adak and 586 from Dutch Harbor; Ōminato has 200,000 tons of oil.

| Constant | Value | From |
| --- | --- | --- |
| `SCREEN_WANTED` | 2 destroyers a heavy ship, 12 at most | judgement; the forces of 2.1 had from one destroyer for seven cruisers (Mikawa) to eleven for two battleships and a cruiser (Abe) |
| `SCREEN_LEAST` | 1 | sourced as the least seen: Mikawa's one |
| `OWN_WATERS_NMI` | 300 | judgement |
| `ENEMY_WATERS_NMI` | 300 | judgement |
| `AFTER_A_LOSS_DAYS` | 7 | judgement |

R3's "sends for destroyers first" was built on 23 December 2026 (`dayOfScreens`, `ai/stations.ts`; `doc/ai.md`), after the
long wars showed what its absence did: in one, every fit Japanese capital ship lay in port with no destroyer in April 1944.

Tests: a submarine contact off a port holding two battleships sends nothing; a convoy contact sends three or more
ships with two destroyers or nothing; a port with two cruisers and no destroyer forms no covering force; no oiler is
formed for a stranded submarine, and one for a stranded cruiser 500 miles out sails with an escort; a base taken
yesterday without a fight gives up no formation; a war's first step orders the landings that are due.

### 3.4 The contested base, and the fight ashore

Files: `src/sim/ai/contest.ts` with tests; `src/sim/land/invasion.ts`; `state.ts`; `command.ts`.

This is the centre of the design. Everything in 3.5 to 3.10 is done for a contested base.

#### What a contest is

```ts
/**
 * A base one side is fighting the other for, as that side's staff sees it. In `state.contests`, by side and then in
 * name order of base.
 */
export interface Contest {
  side: Side
  base: string
  since: SimTime
  /** `defend`: the base is the side's. `attack`: it is the enemy's. */
  role: 'attack' | 'defend'
  /** The base its men and stores are gathered at to go in by night, and the harbour its gunships lie at (3.5). */
  staging?: string
  station?: string
  /** The last time it had cause to be one. */
  live: SimTime
}
```

A base is a contest for a side on any day that:

- the side holds it and the enemy is ashore on it; or enemy transports have been sighted within `LANDING_NEAR_NMI`
  of it in the last two days (the test `contest()` in `ai/carriers.ts` makes now); or enemy ships have come to it by
  night (`estimate.nights`) on `HABIT_NIGHTS` of the last seven (`defend`);
- the side has men ashore on it; or has a landing ordered for it; or had a landing on it thrown back within
  `KEEP_TRYING_DAYS` and still has it as an aim (`attack`).

It stops being one `CONTEST_ENDS_DAYS` after the last such day. `contests.renew` runs first in the staff's day.

#### Who holds the day there

`dayAir(state, world, side, base)` answers `ours`, `theirs`, `both` or `neither`:

- theirs, where the estimate has an enemy field in use within `DAY_DANGER_NMI` of the base (the base's own field is
  its holder's), or enemy carriers placed within `CARRIER_REACH_NMI` in the last two days;
- ours, where a field of the side's within `DAY_DANGER_NMI` has `OWN_COVER_FIGHTERS` fighters or more, or carriers of
  the side's are ordered there.

What the staff sends, and when, follows from it:

| The day is | Men and stores go in | Gunships lie there |
| --- | --- | --- |
| ours, or nobody's | by transport, escorted and covered, as now | by day and by night |
| both | by transport, timed to arrive at dawn and leave by dusk, covered | by day and by night |
| theirs | by warships at night (3.7); a transport convoy only on the morning after a bombardment the staff believes has put the field out (3.8) | by night only; by day they are `DAY_DANGER_NMI` away or more |

This is what both navies did off Guadalcanal, and neither was following a script: the Americans held the day and
unloaded in it; the Japanese did not, and came at night (2.1).

#### Attack or hold ashore

Today the men ashore attack every day until one side has nobody left. Each side now attacks or holds, and a force
that holds is dug in.

In `state.ts`: `base.ashore.attacks: boolean` (the force ashore), `base.sallies: boolean` (the garrison), and on each,
when attacking, the men it began the attack with (`attackBegan?: number`). In `land/invasion.ts`, `dayOfLand`:

- **Neither attacks**: each side loses `QUIET_LOSS` of the other's strength, with no multiplier for being dug in.
- **One attacks**: as now, with `DUG_IN` to the side that holds. (The force ashore attacking a garrison that holds
  is exactly today's fight.)
- **Both attack**: as now, and neither is dug in.
- A side with no supplies also loses `STARVE_LOSS` of its own men a day, as well as fighting at half strength
  (`UNSUPPLIED`, as now).
- A force ashore that is beaten is still thrown into the sea when it has nobody left; a garrison with nobody left
  still loses the base.

Who attacks is the staff's to decide, each day before `dayOfLand`, for both sides' men (the player may give the order
himself, 3.13):

- A side attacks while its strength is at least `ATTACK_FOR_EACH` times what it believes the enemy has there
  (`estimate.garrisons` for a garrison, `estimate.ashore` for the enemy's men landed on a base of its own), and it
  has not lost `BREAK_OFF` of the men it began this attack with. Otherwise it holds.
- A force that has just landed attacks on its first day whatever it believes: it has come to take the place.
- A side that broke off attacks again only when it has been reinforced to `ATTACK_FOR_EACH` times its belief, which
  the fighting has by then corrected (`ASHORE_LEARN`).

What this gives, worked through with the figures of October 1942 and the game's own constants. Say 20,000
Japanese are ashore (15,000 were landed in the first half of October, sourced; the rest is supposed), and believe
10,000 Americans hold the field (sourced). 20,000 is more than 1.5 times 10,000, so they attack. There are 23,000
(sourced), dug in: worth 34,500. Japan loses 1,725 on the first day and nearly as many on each of the next two,
passes a quarter of the force on the third or fourth day and breaks off, with 15,000 left dug in on the island and
a truer idea of what it faces. That is the battle of 23 to 26 October in outline, and the island is still contested
the day after, which today it never is.

The staff takes off a force it cannot save: when the men ashore have held for `GIVE_UP_DAYS`, are out of supplies,
and are fewer than `GIVE_UP_ODDS` times what they believe they face, the runs of 3.7 lift them off instead of putting
more in (as 10,652 were lifted off in February 1943).

A landing is sized from the same belief: `launch` asks for `MEN_FOR_EACH` times `estimate.garrisons[base].men`
(2.5, and 1.5 for one overdue, as now), less the side's men already ashore there, and `FEWEST_MEN` at least. A base
the staff has no figure for is believed to hold `UNSEEN_LANDING_MEN`.

| Constant | Value | From |
| --- | --- | --- |
| `HABIT_NIGHTS` | 2 of the last 7 | judgement |
| `KEEP_TRYING_DAYS` | 60 | judgement |
| `CONTEST_ENDS_DAYS` | 14 | judgement |
| `CARRIER_REACH_NMI` | 300 | judgement; the carrier-battles job's practice files have searches of 300 miles |
| `QUIET_LOSS` | 0.002 a day | judgement |
| `STARVE_LOSS` | 0.01 a day | judgement |
| `ATTACK_FOR_EACH` | 1.5 | the staff's figure for an overdue landing now (`MEN_FOR_EACH_OVERDUE`) |
| `BREAK_OFF` | 0.25 | judgement |
| `GIVE_UP_DAYS` | 21 | judgement |
| `GIVE_UP_ODDS` | 0.33 | judgement |

`DAILY_LOSS`, `DUG_IN` and `UNSUPPLIED` are not changed. This is call 1 of 9.1: it changes how every fight ashore
runs, not only the staff.

Tests: a landing at 2.5 to 1 takes the base in the same number of days as today, to the day, on the same seed (the
force attacks, the garrison holds: nothing has changed); 6,000 landing on 12,000 break off in two or three days with
more than 4,000 left, and are still there a month later, fewer by the quiet losses; the garrison sallies when it
believes it has 1.5 to 1 and the force ashore is then the one dug in; a force ashore with no supplies shrinks by a
hundredth a day; a force holding 21 days, starving, at under a third, is marked to be taken off; the landing asked
for a base believed to hold 4,000 is 10,000 men, and after a landing of 800 is thrown back the next asked for is
larger.

### 3.5 Where the gunships lie

File: `src/sim/ai/stations.ts`, with tests. Once a day, after `contests.renew`.

For each contest the staff names two bases and keeps ships at them.

- **The station**: where the cruisers and destroyers of its striking force lie. The side's nearest harbour or fleet
  base to the contested base (in a straight line, as `basesNear` measures) within `STATION_FROM_NMI`, with
  `STATION_OIL_TONS` of oil, with no enemy ashore, and not within `DAY_DANGER_NMI` of an enemy field believed in
  use. Where none is that near, the nearest that passes within `FAR_STATION_NMI`.
- **The staging base**: where destroyers for runs lie, and the men and stores they carry (3.7, 3.9). The side's
  nearest base of any kind to the contested base within `RUN_REACH_NMI`, with `RUN_OIL_TONS` of oil, no enemy
  ashore, and outside `DAY_DANGER_NMI` of an enemy field believed in use. The station serves where there is none.

For Guadalcanal as the data stands, and where each side holds them with the oil, these come out as Rabaul and the
Shortlands for Japan (562 and 284 miles) and Espiritu Santo for the Allies (558), which is where the forces of 2.1
sailed from; nothing in the rule names them.

What is wanted at each:

- At the station, gunships worth `STATION_ODDS` times the heaviest enemy force of cruisers or more that the estimate
  places within `STATION_FROM_NMI` of the contested base, and at least `STATION_LEAST`: cruisers first, with
  destroyers by the screen rule (R3).
- At the staging base, `RUN_SHIPS` destroyers where men or stores wait there to go in, and the day there is the
  enemy's.
- Battleships and battlecruisers that can make `NIGHT_WORK_KNOTS` go to the side's nearest fleet base or harbour
  within `BOMBARD_FROM_NMI` of the contested base with `HEAVY_OIL_TONS` of oil, where the staff has a field to
  bombard (3.8) or the estimate places enemy battleships within reach of the contest. Slower ones stay where they
  are: they cannot be in and out in a night.

Where they come from: gunships lying fit in a port, in no task force, which is not itself a station or staging base
short of what it wants; the nearest first; never more than `STATION_SHARE` of a navy's ships of a type away from its
fleet bases at once, so the fleet is not all put in one place. Ships go to ports their navy uses (`PORTS_OF`,
`ai/carriers.ts`, which this file takes over as a shared table). One group sails a day for each station, on a
`retire` mission as the carriers do when `station` moves them, named for where it is going ("Espiritu Santo striking
force"), screened, by a route that avoids danger (3.11).

Ships at a station or a staging base are kept for their contest. `fitShips` (`ai/theatre.ts`) gets a purpose: every
other caller (a landing's escort and cover, a convoy's escort, a raid) takes from such a port only what it has over
what the contest wants. When the contest ends the ships stay where they lie, free again.

A port that cannot fuel what is wanted gets fewer: no more ships than its oil would fill `TANKS_TWICE` over.

| Constant | Value | From |
| --- | --- | --- |
| `STATION_FROM_NMI` | 700 | judgement, set to take in the sourced cases: the cruisers that fought Tassafaronga ran 580 miles from Espiritu Santo, and Rabaul is 562 from Guadalcanal in the data |
| `FAR_STATION_NMI` | 1,300 | judgement; Truk, where the bombarding battleships came from (sourced), is 1,122 from Guadalcanal in the data |
| `RUN_REACH_NMI` | 600 | judgement; the round trip from Rabaul was "about 1,120 miles" (sourced), and the Shortlands, where the runs sailed from, are 284 from Guadalcanal in the data |
| `RUN_OIL_TONS` | 2,000 | judgement: an anchorage's stock as the war opens (`DEPOT_TONS`) |
| `STATION_OIL_TONS` | 10,000 | as `ai/carriers.ts` |
| `HEAVY_OIL_TONS` | 30,000 | judgement |
| `STATION_ODDS` | 1.0 | judgement |
| `STATION_LEAST` | 2 cruisers and 4 destroyers | judgement; the smallest force of 2.1 that fought was Gotō's three cruisers and two destroyers |
| `RUN_SHIPS` | 8 | sourced as a usual size: Tanaka's eight at Tassafaronga, Jōjima's two tenders and six destroyers; twelve once |
| `NIGHT_WORK_KNOTS` | 26 | judgement |
| `BOMBARD_FROM_NMI` | 1,300 | as `FAR_STATION_NMI` |
| `STATION_SHARE` | 0.6 | judgement |
| `TANKS_TWICE` | 2 | judgement |

Tests: with Guadalcanal contested and the data's bases, Japan's station is Rabaul and its staging base the
Shortlands, the Allies' station Espiritu Santo; cruisers at Truk and Brisbane sail for them within two days, with
destroyers; a station within 170 miles of a field believed in use is not chosen; a landing's escort does not take the
station's ships; a station with 6,000 tons of oil gets what 3,000 tons fills; no more than six in ten of a navy's
heavy cruisers leave its fleet bases.

### 3.6 The night at a contested base

File: `src/sim/ai/contest.ts` (`hourOfContest`), with tests; `unit/taskForce.ts`; `unit/admiral.ts`.

A new mission, in the `Mission` union in name order:

```ts
| { kind: 'barrier'; base: string; home: string; until: SimTime; wait?: Position }
```

A barrier force lies off a base by night to meet what comes. It sails so as to be there by its arrival hour, lies
within `BARRIER_NMI` of the base's position on the bearing the enemy comes from (the bearing of the contact it was
sent for; with none, the last leg of the shortest way by sea from the enemy's nearest harbour), steaming a line of
ten miles across that bearing at `BARRIER_KNOTS`. Every ship that comes to a base comes to the same few miles of
water (`OFF_BASE_NMI`, `ALONGSIDE_NMI`), so a force that lies there is met. At first light:

- where the day is the enemy's, it is under way so as to be `DAY_DANGER_NMI` off by `HOURS_UNDER_AIR` after dawn, and
  goes to its `wait` point, `WAIT_NMI` from the base toward its station, or home if any ship is below
  `BARRIER_HOME_BELOW_FUEL` of her fuel;
- where it is not, it stays within `SUPPORT_NMI` (`land/invasion.ts`), where its guns count ashore.

It goes home at `until`. `barrier` joins `FLAG_MISSIONS` (`unit/admiral.ts`), so the staff gives it an admiral and
his doctrine governs the fight; the forces of 2.1 all had one.

When a barrier force goes out, each hour, for each side whose staff runs its operations:

1. **On warning.** For each enemy contact holding surface warships or transports, `classified` or better, seen
   within `WARNING_FRESH_HOURS`: the base it is making for is the contest of the side's (or, failing a contest, the
   base of the side's with men, a field or a port) nearest its course, within `WARNING_COURSE_DEGREES` of it and
   `WARNING_OFF_NMI` off; it is expected there at its speed. If no barrier force is out for that base tonight, the
   contest's station (or any port of the side's with gunships over what its own contest wants) forms one of the
   ships that can be there an hour before the enemy, heaviest contact first, and it sails if the weighing (3.2)
   says go. Where the carrier-battles branch has given a contact its `madeGood` course and speed, that is the course
   used. A warning from signals intelligence (`estimate.groups` from `signals`, 3.1) counts as a contact would, from
   the hour it is had: this is how a force 580 miles off was in time for Tassafaronga.
2. **On habit.** At local noon at each contest where enemy ships have come by night on `HABIT_NIGHTS` of the last
   seven (`estimate.nights`): a barrier force for tonight, worth `BARRIER_ODDS` times the heaviest force seen there
   on those nights, if the weighing says go. It stays out, waiting by day, for up to `BARRIER_OUT_DAYS`, as Scott
   waited off Rennell Island from 9 October for the night of the 11th.
3. **Cover.** A covering force (`cover`, as now, for a landing) no longer lies stopped 25 miles off for 16 days.
   From dusk to dawn it lies as a barrier force does, on the side the enemy's nearest harbour lies; by day it does
   as a barrier force does at first light; and it goes home `COVER_AFTER_DAYS` after the landing force has nothing
   left to land, or when fuel sends it. A force ordered to reinforce by transport (`reinforce`) gets a covering
   force by the same rule as a landing; today only a landing does.

The daily sortie rule of `dayOfTheatre` (R2) no longer answers a contact that rule 1 has a base for.

What a barrier force is made of: the lightest ships worth `BARRIER_ODDS` times the force expected, from destroyers
up; battleships only against battleships; screened (R3); and no force at all rather than one worth less than
`BARRIER_LEAST` of what it expects, unless the risk order is high.

| Constant | Value | From |
| --- | --- | --- |
| `BARRIER_NMI` | 5 | judgement; a lookout sees a cruiser at 6.7 miles at night (`NIGHT_CRUISER_NMI`), an Allied one at 3 |
| `BARRIER_KNOTS` | 15 | judgement |
| `WAIT_NMI` | 180 | judgement: just outside `DAY_DANGER_NMI`; Rennell Island, where Scott waited (sourced), is about that far from Henderson Field (from memory, not opened) |
| `BARRIER_HOME_BELOW_FUEL` | 0.5 | judgement |
| `WARNING_FRESH_HOURS` | 3 | judgement; the air staff strikes on a report under three hours old |
| `WARNING_COURSE_DEGREES` | 40 | judgement |
| `WARNING_OFF_NMI` | 400 | judgement; Jōjima was sighted at 210 miles (sourced) |
| `BARRIER_ODDS` | 1.0 | judgement |
| `BARRIER_LEAST` | 0.67 | judgement |
| `BARRIER_OUT_DAYS` | 4 | judgement; Scott was out from the 9th to the 12th (sourced) |
| `COVER_AFTER_DAYS` | 2 | judgement; the transports of August 1942 were to leave the day after the carriers did (sourced) |

Tests: a force sighted at 15:00, 250 miles out and steering for a contested base, draws a barrier force from a
station 150 miles from the base that is there before it, and none from a station 600 miles off; the same sighting of
a submarine draws nothing; a barrier force lying off a base holds a contact on a force that arrives within
`OFF_BASE_NMI` on a dark night in at least nine seeds of ten (a bench of two forces and a base, in
`ai/contest.test.ts`); where the day is the enemy's the force is 170 miles off five hours after dawn; a covering
force is at the beach at midnight, gone two days after the last man lands, and never stopped for 16 days.

**As built (steps 4 and 5, 22 December 2026; the changes are Claude's calls).** `contest.ts`, `stations.ts` and
`ashore.ts`. What differs from 3.4 to 3.6:

- *The way out and the run home* (23 December 2026). A barrier force and a run are weighed along their way by sea, there and back, each hour of
  daylight counting by how much of what his bombers can do is believed to reach it (`strikesAt`), not a straight line. Where staying till dawn leaves
  too many such hours, the latest hour of leaving that passes is taken, three hours off the base at the least; if none does, it stays in port. A force that is done,
  short of oil or pulling out runs for home at its night speed until clear of his bombers' believed reach, where it used to drop to 16 knots.
  Both navies did so: Tanaka's ships lay at the Shortlands "just beyond the range" of Henderson Field's dive bombers and went
  "in and out again within the hours of darkness", and Mutsuki, which "dallied too long", was lost by daylight (navyhistory.au, "Rear Admiral Raizo Tanaka and his famous Tokyo Express");
  Scott waited near Rennell Island and turned in at 16:07 (Wikipedia, "Battle of Cape Esperance"); Thanet and Vampire left Singapore at 16:30, broke off
  Endau at 03:31 at their best speed, and Vampire was in by 10:00 (Wikipedia, "Battle off Endau"). The three hours, and running at the night speed, are Claude's calls.
- *Pulling out*, which the user was promised and the design had only as the end of cover (call 16): a covering or
  barrier force goes home for its losses, or when what is believed near it is too strong (`pullsOut`; the shares are in
  `doc/ai.md`).
- A force in the enemy's day splits the daylight its risk order allows between going in and coming out, so the sum is
  what the weighing counted; one that cannot then have an hour of the night does not go in.
- An attack ashore, once begun, goes on until it has lost its quarter. With the odds asked again each day it would end
  the day the staff learnt the truth, which is not the battle of October 1942 worked through in 3.4. Broken off, it is
  taken up again after a day if the odds are there: a landing at one and a half to one loses more than a quarter in
  winning.
- Men out of supplies lose 0.003 of their number a day, garrison and landing alike, as `bases-design.md` 4.0 has it.
- A contest has a station only once it is fought ashore, or is the side's own: a landing yet to be made has its cover.
- A relief (`reinforce`) into a base with the enemy ashore is weighed, and has a covering force.
- The staging base and fast battleships' station are built with the runs and the bombardment (steps 6 and 8).

### 3.7 Fast runs

Files: `src/sim/ai/contest.ts`; `ai/theatre.ts` (`hourOfMissions`); `land/invasion.ts`; `unit/taskForce.ts`;
`unit/admiral.ts`.

A new mission:

```ts
| { kind: 'run'; base: string; home: string; drums?: true; off?: true }
```

A run is warships alone, carrying men and stores to a base by night and gone before day. `FAST_TROOPS`
(`logistics/supply.ts`) already says what they carry: 150 men a destroyer, 300 a light cruiser.

**When.** At local dawn at each contest where the day is the enemy's (3.4) and the staging base holds men or stores
gathered for it (3.9), or the staff has marked the men ashore to be taken off (3.4): the staff then knows what the
night brought. Also for a first landing: a landing the staff sizes at `FIRST_RUN_MEN` or fewer, on a base where the
day is the enemy's, goes by run from the start, as Ichiki's 917 did.

**Ships.** The destroyers and light cruisers at the staging base, `RUN_SHIPS` at most. One in `RUN_SCREEN_ONE_IN`
carries nothing and screens. The rest load men first where the staff wants more men there (3.4), and stores where
the men there have less than `STORES_DAYS` of supplies (`TONS_PER_MAN`, `land/invasion.ts`), `FAST_STORES_TONS` a
ship. A ship carrying stores lands her torpedo reloads first: `ship.reloads` is set to nothing for each of her
mounts, and the port gives them back when she next lies in one, as it rearms any ship (`logistics/supply.ts`).

**Timing.** It is to arrive `ARRIVE_AFTER_DUSK_HOURS` after dusk at the base, steaming at `RUN_KNOTS` or two knots
under its slowest ship's best. `hourOfContest` forms it and sails it at the hour that brings it there then. Where
that hour had passed when the run was decided, it sails at once if the weighing (3.2) still passes with the later
hours, and for the next night if not. From the Shortlands, 284 miles, it sails about seven hours before dusk; from
Rabaul, 562, in the small hours of the night before. On the way it slows as it must so as not to arrive early. Its
hours are the staff's, not its admiral's: the rule that times a relief or a covering force by its admiral's liking
for night action (`wantedLight`, `ai/theatre.ts`) is not applied to a run, a bombardment or a barrier force.

**At the base.** It never enters port. It lies within `OFF_BASE_NMI` and lands by the landing's own machinery
(`hourOfLandings`: 600 men and 150 tons an hour, more with landing craft). `orderLanding` today refuses a base of the
side's own ("enter port to put troops ashore there"); it accepts one for a force on a run, and `hourOfLandings`
already puts such men into the garrison. It leaves when it is empty or after `ON_THE_SPOT_HOURS`, whichever is
first, goes back to the staging base and enters port there. With `off`, it takes men aboard from those ashore at the
same rate, to its lift, instead of landing them.

**Drums.** When the last `MET_RUNS` runs to that base were each met by enemy ships or torpedo boats within 30 miles
of it, the next carry stores only, as drums: the force does not stop, passes within `ALONGSIDE_NMI` at `DRUM_KNOTS`,
and `DRUM_RECOVERED` of what it carried reaches the men ashore.

**Weighed** as 3.2, with any barrier or covering force of the side's out for the same base that night counted in
`ours`. `run` joins `FLAG_MISSIONS`, so the staff gives it an admiral. `runUnderFlag` (`unit/admiral.ts`), which
gives one to warships sent on a `reinforce` mission to a base with the enemy ashore, stays as it is for forces the
player sends so.

Because the force is at sea from the staging base to the beach and back, it can be sighted on the way in, bombed at
dusk and dawn, and met at the beach by a barrier force. Those are the nights of 2.1.

| Constant | Value | From |
| --- | --- | --- |
| `FIRST_RUN_MEN` | 1,800 | judgement: two nights of eight destroyers, six of them loaded |
| `RUN_SCREEN_ONE_IN` | 4 | sourced: six of Tanaka's eight carried drums at Tassafaronga |
| `FAST_STORES_TONS` | destroyer 30, light cruiser 60 | judgement; a destroyer carried 200 to 240 drums (sourced), a drum's load not opened |
| `STORES_DAYS` | 7 | judgement |
| `RUN_KNOTS` | 28 | judgement; the cruisers that fought Tassafaronga made 27 knots for 580 miles (sourced) |
| `ARRIVE_AFTER_DUSK_HOURS` | 3 | judgement, about 22:00; Tanaka reached Savo Island at 21:40 and Gotō was met at 23:32 (sourced) |
| `ON_THE_SPOT_HOURS` | 3 | judgement |
| `MET_RUNS` | 2 | judgement |
| `DRUM_KNOTS` | 12 | sourced: Tanaka slowed to 12 knots off the beach |
| `DRUM_RECOVERED` | 0.2 | sourced: 300 of 1,500, 310 of 1,500 and 220 of 1,200 |

Tests: with men at the Shortlands and the day at Guadalcanal the enemy's, eight destroyers sail the same day, six
loaded with 900 men, arrive between two and four hours after dusk, land them and are back in port by the next
noon, having never been in port at Guadalcanal; where the day is the side's own, no run is formed and transports go;
a run met twice goes with drums the third time and a fifth of its stores are landed; a loaded destroyer has no
torpedo reloads until she is back in port; `off` brings men away.

**Mended (23 December 2026; Claude's calls).** Most runs in December 1941 were turned back, many in the hour they sailed. Two faults:

- *Turned back for the light at the hour they would get there, as the crow flies.* From Singapore or Port Swettenham round to Kota Bharu the
  way is much longer, so a run that would come in by night seemed to come in before dark. It is now reckoned by the way it goes.
- *Weighed again as if it were to stay a day.* A run lies off for three hours, and was weighed for that when it was sent; weighed again
  at sea it was turned back for ships that could be there only long after it had gone. A run or a bombardment is now weighed
  again for three hours, from when it will be there.

**As built (step 6, 22 December 2026; the changes are Claude's calls).** `runs.ts` and `redeploy.ts`, for 3.7 and 3.9.

- The day is `ours` only by a field of the side's within `DAY_DANGER_NMI`, as 3.4 says; the weighing (3.2) counts fighters
  that reach a base from further off as cover. By their radius Rabaul's fighters would have held the day at
  Guadalcanal, and no run would have been made.
- Where runs go in, no transports do, until a bombardment (3.8). A relief is otherwise weighed as a landing is.
- Ships at a port that serves more than one contest are kept for all of them together, not for one against another.
- A staging base may hold the ships its oil fills once, not half that: 2,000 tons would have let two destroyers lie there.
- The first run of a landing carries `FEWEST_MEN` or waits. As sized by the ships that lay there, two destroyers put 300
  men on Guadalcanal.
- Warships carry stores for the player too, and leave their reloads ashore for it: `liftOf` in `data/lift.ts`.
- Men are gathered by what the nearest base can spare a day, not by one base with all that is wanted.
- `ferryLift` brings troopships also to where men wait to be gathered or a formation is due to leave.
- The later stations in the data are nearly all before June 1942, so a war from 8 June 1942 has few planned moves.

**Mended (23 December 2026; Claude's calls).** Reliefs and parties of builders stopped for want of ships. Troopships lay
where the last convoy had left them; the daily ferry (`ferryLift`) sent them only to bases a landing would be staged
from, asked for no more than the first of several wants of a base, and took none from another such base however many lay
idle there. Now it also serves the base a relief or builders would come from, asks for the largest want of each, and takes
what a base has over from its own men's need. A base that may not send its men is not sent ships for them. And builders
go as a party out of a division (`expedition`, `detach`), where the whole formation, or none, went before.

The ships themselves were lost in the first weeks: in one war 97 of the Allies' 134 by day 60, 39 of them in one relief of
Kota Bharu ordered on the opening day and 18 sent empty to Subic Bay under Japan's torpedo bombers. So, for both sides
(Claude's calls):

- Empty troopships are weighed as a troop movement without escort is, and stay where they are if it is not a go.
- Builders for a base nobody fights for, and men gathered at the staging base of a run, are weighed too, as a troop
  movement with their escort alone; they went unweighed before.
- Men on their way to a base of the side's are weighed again every six hours until they are six hours from it, by what is
  then believed and with the force as it is, and turn back if it is no longer a go (`reliefStopped`). One the player has
  ordered goes on. Landings are not weighed again: they sail with their covering forces for a place the enemy holds.
- Merchantmen count as one in a force's worth, however many go: 39 steamers had stood for 23.
- A dozen fighters were cover against any number of aircraft. Now there must also be one for each four the enemy is
  believed to have in reach (`COVER_FOR_EACH`; judgement). 24 December 2026: one for each two, since the convoy to Lae of March
  1943 had at least that much cover and was sunk.

### 3.8 Bombardment

Files: `src/sim/combat/bombard.ts` with tests; `ai/contest.ts`; `command.ts`; `unit/taskForce.ts`;
`unit/admiral.ts`; `detect/messages.ts`; `air/attack.ts` (one function drawn out, after carrier-battles is merged).

#### The firing

A command, for the player and the staff alike:

```ts
| { type: 'Bombard'; taskForceId: number; base: string }
```

It is refused where the force is not within `OFF_BASE_NMI` of an enemy base, is in an engagement, or has no gun of
`BOMBARD_CALIBRE_MM` or more with rounds left. It sets `taskForce.bombarding = { base, began, minutes, rounds }`.
Each hour while that is set (`combat/bombard.ts`, called beside `hourOfLandings`):

- Each working main gun of each ship fires `roundsPerMinute × BOMBARD_RATE` rounds a minute, out of her own
  magazines (`ship.rounds`), until she has fired `BOMBARD_SHARE` of the rounds she had when she began. The rest is
  kept for a fight on the way home.
- `effect = rounds × (shell weight in kg / 500) × SHELL_AS_BOMBS`, summed over the guns, for the high-explosive
  shell where the gun's data has one and its first shell where not.
- The field takes `effect` exactly as it takes the same figure from bombers (`runOnField`, `air/attack.ts`): the
  aircraft on the ground wrecked, fewer where the field has been bombed before and they are dispersed; the field
  cratered (`airfieldDamage`), out of use past a half, and mended at half a day as now; `base.bombed` set. That part
  of `runOnField` is drawn out as `damageField(state, world, baseId, effect, dispersed)` and both call it.
- The base's supplies burn: `min(half its stock, effect × SUPPLIES_BURNED_TONS)`.
- It ends when every ship has fired her share, after `BOMBARD_MINUTES`, when an engagement takes the force, or when
  the player stops it.

Both sides are told (message kind `bombardment`): the firer how many rounds in how many minutes and that fires were
seen; the base's side how long it was shelled, how many aircraft were wrecked and whether the field is out. The
firer's estimate (3.1) takes the field as out where the effect it reckons from its own rounds passes
`FIELD_OUT_EFFECT`, and until it would have mended: `fields[base].outUntil` is `(effect × 0.008 − 0.5) / 0.5` days
from the firing. It reckons from the rounds, which it knows, and never from the damage, which it does not.

The three fitted constants come from the one bombardment whose rounds, minutes and result were opened, 13 to 14
October 1942 (2.1), and the game's own figures: 973 rounds in 83 minutes from sixteen 14-inch guns rated at two
rounds a minute is 0.37 of the rated rate; 973 of the 1,600 rounds the game gives two such ships
(`defaultRounds`, `combat/shipModel.ts`) is 0.6; and 973 shells of 625 kg wrecked 48 of 90 dispersed aircraft, which
the field's formula gives, at the middle of its roll, for an effect of 167: 0.14 of the shells' weight counted as
bombs. Held against the other bombardment opened: two heavy cruisers' share of 8-inch comes to an effect of about 50,
field damage 0.4, which leaves the field in use, as Suzuya and Maya left it on 13 November.

One thing it gets wrong: the field was partly in use again "within a few hours", and the game's field mends from
out of use in a day or two.

#### The staff's use of it

A new mission:

```ts
| { kind: 'bombard'; base: string; home: string }
```

At local noon at each contest of the side's, where:

- an enemy field believed to hold `WORTH_SHELLING` aircraft or more, and not believed out, is the contested base or
  lies within `DAY_DANGER_NMI` of it; and
- a transport convoy for the contest is gathered and waiting (3.9), or that field's aircraft have sunk a ship of the
  side's within `STUNG_DAYS`; and
- battleships, battlecruisers or heavy cruisers that make `NIGHT_WORK_KNOTS` lie fit at a base within
  `BOMBARD_FROM_NMI`: the fewest of them, heaviest guns first, whose shares come to `DAY_OUT_EFFECT`, which keeps
  the field out through the day that follows; or all that are there if their shares come to `WORTH_FIRING` at
  least; screened (R3), with a light cruiser where one lies there; and
- the weighing says go (3.2),

the force sails to arrive `ARRIVE_AFTER_DUSK_HOURS` after dusk on the first night it can make, bombards, and is
`DAY_DANGER_NMI` off by `HOURS_UNDER_AIR` after dawn. `bombard` joins `FLAG_MISSIONS`.

By the game's figures one ship of the Kongō class has a share worth 84 and two 168, so two go: nothing in the rule
says two.

A convoy waiting on it sails timed to arrive at first light after the bombardment. If, three hours before that dawn,
the staff does not believe the field out until the dusk after, the convoy turns back to its staging base. If it does,
the convoy goes in and unloads by day. (On 14 November 1942 the field was not out, and the convoy went on; seven of
eleven transports were sunk. The player may make the same choice, 3.13.)

The same rule serves either side. Nothing in it names Henderson Field.

| Constant | Value | From |
| --- | --- | --- |
| `BOMBARD_CALIBRE_MM` | 120 | judgement |
| `BOMBARD_RATE` | 0.37 of the rated rounds a minute | fitted: 13 to 14 October 1942 |
| `BOMBARD_SHARE` | 0.6 of her rounds | fitted: the same |
| `SHELL_AS_BOMBS` | 0.14 | fitted: the same |
| `BOMBARD_MINUTES` | 90 | sourced: 83 minutes on 13 to 14 October; 35 on 13 November |
| `SUPPLIES_BURNED_TONS` | 20 a unit of effect | judgement; "almost all" the aviation fuel burned (sourced), the tons not given |
| `FIELD_OUT_EFFECT` | 62.5 | the field's formula: 0.5 of damage at 0.008 a unit |
| `DAY_OUT_EFFECT` | 125 | the field's formula: 0.5 of damage and a day's mending at 0.5 a day |
| `WORTH_FIRING` | 25 | judgement |
| `WORTH_SHELLING` | 20 aircraft | judgement |
| `STUNG_DAYS` | 7 | judgement |

Tests: two ships of the Kongō class, ordered to bombard a dispersed field holding 90 aircraft, fire 950 to 1,000
rounds in 80 to 90 minutes, wreck 20 to 62 of them on each of ten seeds and 38 to 50 on their mean, and put the
field out for more than a day; two heavy cruisers leave it in use; a ship that has bombarded has 0.4 of her rounds;
an engagement stops the firing; the order is refused 11 miles off; the firer's `outUntil` is the same whatever
aircraft the field truly held; the staff sends two such battleships where one's share will not keep the field out
through the day, never unscreened, never where the weighing says hold; a convoy turns back where the field is not
believed out.

**As built (step 8, 22 December 2026; the changes are Claude's calls).** `combat/bombard.ts` and `ai/bombardment.ts`.

- The command is `OrderBombardment { taskForceId, baseId, stop? }`, as `bases-design.md` 4.0 has it, with only the airfield
  as its target.
- A ship of the Kongō class has 80 rounds a gun in the data, not the 100 this section reckoned with, so 0.6 of them would
  be 768 rounds and not the 973 fired. The guns fire 61 rounds each instead, which is what those ships fired, and never
  more than 77% of what a ship has.
- The fast battleships go to their harbour on the staff's day (`dayOfHeavies`), and no slower ones.
- "A convoy gathered and waiting" is men wanted ashore, `FEWEST_MEN` of them at the staging base.
- The convoy timed on a bombardment is not held by its weighing, which counts his aircraft as they are when it sails;
  the check before dawn is what stops it.

### 3.9 Troops: each formation's plan, and moves between bases

File: `src/sim/ai/redeploy.ts`, with tests; `ai/theatre.ts` (`launch`, `expedition`, `hourOfMissions`).

Today a formation moves only when it is picked as a landing force or a relief, from whichever base within 3,000 miles
has enough men. The data already has where each formation went and when (`stations`), and applies only the first
(1.6). The later stations become the side's own plan, which its staff may know.

- `plannedFor(unit, time)`: the base of the formation's station on the day `PLAN_LEAD_DAYS` from now, where that is
  not where it is.
- **Planned for an enemy base that is an aim of the side's.** These formations are the landing force for that base.
  `launch` takes them first, from wherever they lie, staged from the base they are at. If they are not
  `MEN_FOR_EACH` times what the staff believes holds the base (3.4), it adds formations from near, as now, to make
  it up; if it cannot make it up, it holds the landing and says why (3.13). If none is planned for the base (the war
  has left history's plan behind), it chooses as now.
- **Planned for a base of the side's own.** A troop move: transports with an escort, by a route that avoids danger
  (3.11), on a `reinforce` mission, weighed (3.2). At most `TROOP_MOVES_A_DAY` a side.
- **Wanted by a contest.** Each contest wants men at its staging base: for `attack`, what a landing wants (3.4) less
  those ashore and those gathered; for `defend`, enough with the garrison to have `ATTACK_FOR_EACH` times the enemy
  believed ashore. Formations planned for the contested base come first, then the nearest with men to spare, as
  `expedition` reckons spare now. A contest's want comes before a plan.
- A formation whose planned base the enemy holds, and which is no aim, stays where it is.
- Only a formation in the garrison of a base with no enemy ashore is moved, and none leaves a base that is a
  contest.

`hourOfMissions`, for `reinforce`: at a base that is no contest, the force enters port as now. At a contest it lies
off and lands by the landing's machinery, stays a task force, and goes home when empty. So transports at a contested
beach can be attacked there, and their escorts come away with them.

Transports are brought to where they are wanted by `ferryLift`, as now.

| Constant | Value | From |
| --- | --- | --- |
| `PLAN_LEAD_DAYS` | 12 | the staff's lead for a landing now (`LEAD_SECONDS`) |
| `TROOP_MOVES_A_DAY` | 2 | judgement |

Tests: in the scenario of 8 December 1941, every formation whose station 12 days on is an enemy base that is an aim
of its side's is the landing force for that base, from the base the data has it at (the South Seas Detachment at
Chichi-jima for Guam is one); a formation whose next station is a base the side holds sails for
it within its lead, escorted; one whose next station the enemy holds, and is no aim, does not sail; with a contest
live, the nearest spare formation goes to its staging base before any planned move; a relief force at a contested
base never enters port.

### 3.10 Squadrons forward

File: `src/sim/ai/redeploy.ts`. It gives only `OrderTransfer` commands and edits no file under `src/sim/air/`.

Today an air unit arrives where history based it and never moves; a field the war has made important has what
history gave it. Once a day, for each side whose staff moves its air units (a new switch, 3.13):

- **A field's weight**: 2 if its base is a contest or within `DAY_DANGER_NMI` of one; 1 if it is within
  `AIR_FRONT_NMI` of an enemy base with a harbour, a fleet base or a field believed in use; 0 otherwise.
- **What it wants**: `FIELD_WANTS` aircraft for its weight, at least `FIGHTER_SHARE` of them fighters. Nothing,
  whatever its weight, while its strip is out of use, the enemy is ashore and winning, or it has no supplies.
- **Who goes**: squadrons at fields of less weight, with no flight out, whose aircraft can work from the new field
  (`cannotOperate`), fighters first where the field is short of its share of them. A fleet base or harbour of weight
  0 keeps `REAR_KEEPS` fighters. Carrier squadrons are not touched.
- **How**: `OrderTransfer` lets a squadron fly `FERRY_RADII` (1.8) times its radius. Where the field is further, it
  goes by the side's own fields, a hop a day. `AIR_MOVES_A_DAY` squadrons at most.
- **Back**: squadrons at a field whose garrison is fewer than the enemy it believes ashore fly back to the nearest
  field of the side's of any weight.
- A strip finished yesterday is a field today: the aircraft come when it is ready, as 30 did two days after
  Henderson Field was (2.3).

| Constant | Value | From |
| --- | --- | --- |
| `AIR_FRONT_NMI` | 600 | judgement |
| `FIELD_WANTS` | weight 2: 80; weight 1: 40 | 80 from Henderson Field at its most on 12 November 1942, 82 (sourced); 40 judgement |
| `FIGHTER_SHARE` | 0.5 | sourced as near it: 47 of those 82 were fighters |
| `REAR_KEEPS` | 12 fighters | judgement |
| `AIR_MOVES_A_DAY` | 3 | judgement |

Tests: a strip finished at a contested base has fighters ordered to it next day from the nearest field of less
weight within reach; a squadron 2,000 miles back comes up in hops; no squadron is moved to a field out of use or
with the enemy winning ashore; the rear fleet base keeps 12 fighters; with the switch off on the player's side
nothing of his moves.

**As built (step 10, 22 December 2026; the changes are Claude's calls).** `ai/squadrons.ts`, a file of its own beside
`redeploy.ts`.

- A plan of the kind `airMove` names the squadrons on their way (`squadrons`), so that one stopping at a harbour on the
  way is not kept there or sent elsewhere.
- No squadron goes to a base with nobody to hold it.
- Squadrons flown out of a field being lost are not counted in the three moves a day.
- By the ferry range of `planFlight` no single-engined American fighter of 1942 can fly from Espiritu Santo to
  Guadalcanal, as 24 of Saratoga's did on 4 September 1942 (2.3). The range is the air job's and is left alone.
- Since 23 December 2026 the nearest open field to a landing held for want of cover from the air is wanted 40 fighters,
  if it is within 500 miles, and only those with the radius to reach the place are sent (`Field.covers`; Claude's call).
- Since the same day the moves are ordered at 18:00 Greenwich time, not at midnight (`hourOfSquadrons`). Midnight is nine
  in the morning in Tokyo, when most squadrons have aircraft up, and only a whole squadron moves: at the hour looked at in
  one war neither side could start one, and at 18:00 both started the most a day allows.

### 3.11 Convoys routed by danger

Files: `src/sim/logistics/routing.ts` with tests; `logistics/convoy.ts`; `ai/theatre.ts` (`rescue`, `sail`); a new
kind of data, `shippingPractice` (4.2).

#### Danger

`dangerAt(state, world, side, at)` is a number, nothing where the side has no cause to fear, made only of what the
side knows:

| Term | Size | Falls to nothing at |
| --- | --- | --- |
| each enemy field believed in use (3.1) | 1.0 | `FIELD_DANGER_NMI` from it |
| each enemy harbour or fleet base | 0.5 | `PORT_DANGER_NMI` |
| each ship of the side's sunk at sea in the last `LOSS_MEMORY_DAYS`, other than in a surface engagement | 0.3, the term 1.5 at most | `LOSS_DANGER_NMI` |
| each enemy submarine contact of the last 14 days | 0.2 | 100 miles |

Each falls off in a straight line with distance. The last two terms are halved within `OWN_AIR_NMI` of a field of
the side's own with `OWN_COVER_FIGHTERS` aircraft or more of any kind: Captain Oi held the coast route safest
"because aircraft could cover it" (2.4). The term for ships lost is counted only where the navy's practice of the
day routes by its losses (4.2). The side's own losses are its own to read (`ship.sunk`, with its place and time).

The terms are gathered once in the staff's day into the estimate, and `dangerAt` reads only that list, so the
routing staff works from the day's picture and a war saved and loaded plays on the same:

```ts
/** One cause the side has to fear a stretch of sea; `Estimate.dangers`, made afresh each day. */
export interface Danger {
  at: Position
  size: number
  /** The distance at which it falls to nothing. */
  reachNmi: number
  /** Halved under the side's own air. */
  submarine?: true
}
```

#### The way

`safestWay(state, world, side, from, to)` gives a route, its length, and the mean and the peak danger along it.

- The places a route may turn at are the two ends and every base of the side's with no enemy ashore. A leg joins two
  of them no more than `LEG_NMI` apart.
- A leg costs `miles × LEG_BY_SEA × (1 + DANGER_WEIGHT × its mean danger)`, the danger sampled every 100 miles along
  it. The cheapest chain of legs is found, and `findRoute` then gives the real way by sea for each leg, passing
  each turning base `PASS_NMI` off without calling.
- If the chain is more than `STRETCH` times the shortest way by sea, the cheapest chain within that is taken.
- For merchant ships a way is **refused** where the field term alone reaches `NO_GO` anywhere more than
  `OWN_END_NMI` from the destination. No convoy passes Yokosuka on the way to Chittagong.

No route is drawn by hand. With the bases the Allies hold in 1942 the way from San Francisco to Brisbane comes out
by Hawaii, Samoa, Fiji and New Caledonia because those are the bases there are and the Gilberts are Japan's.

#### What uses it

- **`dayOfConvoys`.** The source of a convoy is the base with stock to spare whose way to the base in want is
  cheapest, no longer the nearest in a straight line; `CONVOY_REACH_NMI` is measured along the way. A way refused is
  no source.
- **Escorts.** A convoy wants `ceil(merchant ships / 3)` escorts, and two more where the peak danger on its way is
  `ESCORT_MORE_AT` or more, up to its navy's `escortsMost` of the day (4.2). They are ships of type `escort` at the
  source first, then destroyers there over what a contest's station wants (3.5). With none to be had and a mean
  danger of `WAIT_AT` or more, the convoy waits a day, up to three, unless the base in want is below `URGENT_SHARE`
  of what it should hold.
- **The staff's own forces** (`sail` in `ai/theatre.ts`): transports, troop moves and groups going to a station take
  the safest way. Runs, bombardments and barrier forces take the shortest: they are weighed instead.
- **`rescue`** (R4): once this is built, its two fixed distances are replaced by the way's danger: no oiler where the
  way is refused, and an escort where its peak is `ESCORT_MORE_AT` or more.

| Constant | Value | From |
| --- | --- | --- |
| `FIELD_DANGER_NMI` | 600 | judgement |
| `PORT_DANGER_NMI` | 300 | judgement |
| `LOSS_DANGER_NMI` | 150 | judgement |
| `LOSS_MEMORY_DAYS` | 60 | judgement |
| `OWN_AIR_NMI` | 300 | judgement |
| `LEG_NMI` | 2,500 | judgement |
| `DANGER_WEIGHT` | 2 | judgement |
| `PASS_NMI` | 30 | judgement |
| `STRETCH` | 1.6 | judgement |
| `NO_GO` | 0.6 (within 240 miles of a field believed in use) | judgement |
| `OWN_END_NMI` | 300 | judgement |
| `ESCORT_MORE_AT` | 0.3 | judgement |
| `WAIT_AT` | 0.2 | judgement |
| `URGENT_SHARE` | 0.2 | judgement |

Tests: a convoy for Chittagong is not sourced from Puget Sound while Japan holds its home islands, and is sourced
from India or Ceylon when they have stock; the way from San Francisco to Brisbane in the 8 December 1941 scenario
passes no nearer than 600 miles to a Japanese field; three ships lost in one place within 60 days move the next
convoy's way off it for a navy that routes by its losses and not for one that does not; a convoy of six with a peak
danger of 0.4 sails with four escorts where there are four; `dangerAt` is unchanged by moving enemy ships the side
has no contact on.

**As built (step 9, 22 December 2026; the changes are Claude's calls).** `logistics/routing.ts`.

- A leg's length and danger are those of its real way by sea, not of the straight line: the straight line is only the
  first guess, and a leg the cheapest chain wants is found by sea before the chain is taken, four chains at the most.
- No leg is shorter than 200 miles (`LEG_LEAST_NMI`): Kobe by way of Kure is the same way as Kobe direct.
- The practice files are named as the air practice ones are, for the navy and the year or month (`japan-1941`,
  `japan-1943-11`).
- Runs, bombardments, barriers, carriers after a contact and forces sent to meet an enemy take the shortest way;
  convoys, landings, reinforcements, oilers, forces going from port to port and, since 23 December 2026, carriers on a
  raid and covering forces the safest.
- An oiler still keeps 300 miles from an enemy port or airfield and still has an escort 300 miles from her side's bases;
  the danger on the way is added to those two rules of step 1 and does not replace them.
- The list of dangers and of the side's own covering fields is in the estimate (`dangers`, `covers`).

### 3.12 The opening

Files: `src/sim/data/schema.ts`, `src/sim/war/scenario.ts`, `src/sim/logistics/supply.ts` (`openStocks`),
`src/data/scenarios/1941-12-08/japan.json`; tests in `war/scenario.test.ts`.

A scenario's force (`scenarioForce`) gains, all optional:

```ts
/** The transports and cargo ships in company, by class. */
merchants: z.record(id, z.number().int().positive()).optional(),
/** The formations aboard: a whole formation, or so many of its men where the rest sailed elsewhere. */
troops: z.array(z.strictObject({ unit: id, men: z.number().int().positive().optional() })).min(1).optional(),
suppliesTons: z.number().positive().optional(),
/** What it had been ordered to do, where that is on record. */
mission: z.strictObject({ kind: z.enum(['cover', 'invade', 'reinforce']), base: id }).optional(),
/** It lies off the beach with its men going ashore as the war opens. */
landing: z.literal(true).optional(),
```

`war/scenario.ts` forms the force with its merchants and cargo as `formTaskForce` loads one in port, gives it its
mission (with the mission's other fields as the staff would set them), and orders the landing where `landing` is
set. On the staff's side the force is the staff's (`staff: true`). On the player's it keeps `opening: true` and its
mission, and the Mission section says what it had been ordered to do before the war; he may take command as of any
force. `openStocks` leaves out of every garrison the men a force has aboard. A data check: a force with `troops` has
lift for them in its `merchants` and ships, and its `mission.base` is a base.

With R6 (the staff's day runs as the war opens) and 3.9 (each formation is the landing force for its next station),
the landings not yet at sea on the day sail on it.

What goes into `japan.json` for 8 December 1941, each with its source in the file's `sources` and `notes` (2.5):

| Force in the file now | To add | Standing |
| --- | --- | --- |
| Malaya Invasion Force, Kota Bharu landing (Sendai, four destroyers, lying off the beach) | three transports; the Takumi Detachment; `mission` invade Kota Bharu; `landing` | sourced: three transports, about 5,200 men, anchored off the beach before midnight GMT. The data's formation has 5,500; the data job settles which. The first waves had been ashore seven hours when the war's clock opens; here they go ashore in its first hours (judgement) |
| First Surprise Attack Force (Aparri) | six transports; 2,000 men of the 48th Division; `mission` invade Aparri | sourced: six transports, about 2,000 men, from Mako, arrived before dawn on the 10th. The day it sailed was not on the page; its place stays the file's estimate |
| Guam Invasion Force Support Group (the 6th Cruiser Division) | `mission` cover Guam | sourced: in support of the landing |
| (none) | a new force, the Guam invasion convoy: nine transports, the South Seas Detachment, its minelayer and four destroyers where they are in `ships/`; `mission` invade Guam; place by estimate, with its working | sourced: nine transports, a minelayer and four destroyers, landed early on the 10th. Its place on the 8th was not opened |
| Second Surprise Attack Force (Vigan) | its transports and men | not opened: the data job opens a source before adding anything |
| Kra Isthmus landings (Kashii, seven destroyers) | nothing | sourced that Kashii escorted seven transports from Saigon with the 143rd Regiment, but the beaches are no bases in the data; it goes in to port as now |

Singora is Japan's as the war opens in the data, with the 5th Division ashore, and needs nothing. The scenario of
8 June 1942 needs nothing: R7 sends its forces at sea to proper ports.

What it will still not do. The data has the whole 9th Indian Division, 10,000 men, as Kota Bharu's garrison, and the
Takumi Detachment is 5,500. It lands on the day, attacks on its first day, then holds, and the staff reinforces it
(3.4, 3.9); it does not take the field in a day, as history's did against defenders who were ordered away. Two
things would be needed and neither is here: the unit data job to say what part of the division was at Kota Bharu
(not opened), and a rule by which a garrison gives a base up (section 10).

Tests: in a war from 8 December 1941, men are going ashore at Kota Bharu in the first hour and the base has the
enemy ashore that day; Aparri and Guam are landed on by the 10th in at least two seeds of three; the Takumi
Detachment is in no garrison while it is aboard; the data check refuses a force with more men than lift.

**As built (22 December 2026).** The record settles Kota Bharu another way: the ships had left at 06:00 local time, an
hour and a half before the war's instant, with the men ashore (`doc/data/sources.md`). So in place of `landing` a force
has `ashore`: the men it had landed on an enemy base, fighting there as the war opens. Vigan, Legaspi and Makin are in
too, their sources opened since. The garrison is now the 8th Indian Brigade, 6,000 men, not the whole division.

### 3.13 What the player sees, and can overrule

Files: `src/sim/view.ts`, `command.ts`, `state.ts`, `detect/messages.ts`; `src/ui/panels/IntelligencePanel.tsx`,
`src/ui/panels/TaskForceMission.tsx`, `src/ui/panels/TaskForceLogistics.tsx`, `src/ui/panels/BasePanel.tsx`,
`src/ui/shell/StaffSettings.tsx`, a new `src/ui/panels/StaffPlans.tsx`; `doc/interface.md`.

The player keeps every power he has now: a force is the staff's only while he leaves it so, "Take command" takes
any of them, and the three switches of "Left to the staff" work as they do. What is added, in the style of what is
there (plain sentences, "Why?" lines as `doc/help.md` has them, no control that moves when another changes):

**The staff's plans.** Every operation the staff intends, holds or has ordered is a plan, kept in the state:

```ts
export interface StaffPlan {
  id: number
  side: Side
  kind: 'airMove' | 'barrier' | 'bombard' | 'convoy' | 'landing' | 'run' | 'station' | 'troopMove'
  /** The base it concerns. */
  base: string
  standing: 'done' | 'held' | 'intended' | 'ordered'
  /** What and why, in a sentence or two, with the weighing's figures. */
  why: string
  weighing?: Weighing
  taskForceIds: number[]
  /** The player's word: `hold` stops it, `go` has it done against the staff's judgement. */
  ruling?: 'go' | 'hold'
  since: SimTime
}
```

`state.plans: StaffPlan[]`; a plan `done` for three days is dropped. The side's view carries its own plans and
never the enemy's. A new panel, "The staff's plans" (`StaffPlans.tsx`), opened from where "Left to the staff" is,
lists them by base: "Guadalcanal. Running men in by destroyer from the Shortlands: tonight eight destroyers with
900 men. Why: the enemy's aircraft at Guadalcanal hold the day; 2,700 men wait at the Shortlands." Each has two
buttons, always there and the same size: **Hold** and **Go**. Hold stops the staff doing it until released. Go has
it done though the weighing says hold, and the line then reads "ordered against the staff's advice". A plan the
staff holds is shown with its reason, so the player sees what his staff will not do as well as what it will. Command:

```ts
| { type: 'RulePlan'; planId: number; ruling: 'go' | 'hold' | null }
```

A plan the staff holds also sends one message when it is first held, kind `staffOrder` ("Order from the staff"), as
its orders do now.

**The enemy as the staff believes him.** The Intelligence panel gains a section, "The enemy's fleet, as believed":
a line a type with the ships listed, those claimed sunk, those believed afloat and where they are placed ("Carriers:
6 listed, 2 claimed sunk, 4 believed afloat: 2 at sea north of Guadalcanal, seen 3 hours ago; 2 at Truk, by their
last sighting"). Under it the claims, newest first: the day, who claimed, what she was taken for, and "seen to
sink" or "claimed". Each has **Strike out** and, once struck, **Restore**; a claim the player has restored is
`held`, and the count no longer strikes it. Command:

```ts
| { type: 'JudgeClaim'; claimId: number; believed: boolean }
```

The base panel of an enemy base shows what the staff believes of it: "Garrison believed 10,000 (from the fighting,
three days ago). Airfield believed in use: 60 aircraft (a raid of 14 November)."

**The fight ashore.** The base panel of a base with men of both sides on it shows who is attacking, and three
buttons for the player's own men there: **Attack**, **Hold**, **Leave to the staff** (the last is how it starts).
Command:

```ts
| { type: 'SetLandOrders'; base: string; attack: boolean | null }
```

**Missions.** `describeMission` in `TaskForceMission.tsx` gets a case each: "Lying off Guadalcanal tonight to meet
what comes; back toward Espiritu Santo by day." "To bombard the airfield at Guadalcanal tonight, then home to
Truk." "Carrying 900 men to Guadalcanal tonight; back to the Shortlands by dawn." The task force panel of a force
the player commands gains **Bombard the airfield at …** beside "Land troops at …" (`TaskForceLogistics.tsx`), there
always and enabled within ten miles of an enemy base with a gun to fire (`Bombard`); and "Land troops" works at a
base of his own with the enemy ashore, without entering port.

**Left to the staff.** Two more switches under the three there: "Air units' moves" and "Troop moves". `SetStaff`'s
`what` gains `'airMoves'` and `'troopMoves'`, and `state.staff` the two fields; both start as "Fleet operations"
does. (Call 4 of 9.1.)

**Messages.** One new kind, `bombardment`. Claims use `enemyShipSunk`; a claim struck by a sighting uses
`enemyShipSunk` too, with its sentence.

**Headless.** `scripts/headless.ts --log` prints each plan as it is made, held or ruled, with its `why`.

Tests: the view of one side never holds the other's plans or estimate; `RulePlan` with `hold` stops a run that was
to sail and `null` lets it go; `go` sails a bombardment the weighing held; `JudgeClaim` changes `afloat` at once; a
browser test opens the plans panel in a war with a contest and reads a plan and its reason, presses Hold, and sees
neither button move.

## 4. Data to add

### 4.1 The opening's forces

The five optional fields of 3.12 on `scenarioForce`, and the entries of its table in
`src/data/scenarios/1941-12-08/japan.json`, each with its page in `sources` and what is recorded and what estimated
in `notes`. `doc/data/sources.md` gets a paragraph, "Forces at sea with troops aboard": where the transports, men
and beaches come from, and that a force's men are aboard at the opening even where the first waves had landed.

### 4.2 A new kind: `shippingPractice`

One file for each navy and the day a practice began, in `src/data/shippingPractice/`, as the carrier-battles job's
`airPractice` is laid out. `schema.ts`:

```ts
/** How a navy protected its merchant shipping from a day on (`doc/simulation/logistics.md`, "Routed by danger"). */
export const shippingPracticeSchema = z.strictObject({
  navy,
  from: date,
  /** The most escorts it gave one convoy. */
  escortsMost: z.number().int().min(0),
  /** Whether its routing staff moved convoys off waters where ships had been lost. */
  routesByLosses: z.boolean(),
  ...sourced,
})
```

`shippingPracticeFor(world, navy, time)` gives the latest file on or before the day. A data check: every navy has
one on or before the first scenario's opening day.

| File | `escortsMost` | `routesByLosses` | Standing |
| --- | --- | --- | --- |
| `japan-1941-12-07` | 1 | false | sourced that it "gave anti-submarine work low priority" and that "few warships were allocated to protecting merchant shipping", and that no one command ran escort and routing before November 1943; the figure 1 is judgement |
| `japan-1943-11-15` | 4 | true | the day is sourced (the Combined Escort Fleet formed, USSBS Nav No. 11); the figure 4 is judgement ("insufficient force of escort throughout the war") |
| `unitedStates-1941-12-07` | 6 | true | judgement; no source opened |
| `britain-1941-12-07`, `australia-`, `netherlands-`, `newZealand-`, `germany-` the same day | 6 | true | judgement; no source opened |

This is the one place the design has a navy behave by date. It is a practice with a date on record, in data, with
its source, as the air practice files are. It is call 2 of 9.1, because it makes Japan's staff worse at guarding
shipping than it could be until the day history changed it.

### 4.3 Nothing else

No ship, class, gun, base, aircraft or ground unit file changes. The ground units' `stations` are used as they
stand, now as each side's plan (3.9), so a wrong station becomes a wrong move: the data job should know. Guadalcanal
has no formation stationed on it before 1944; with the estimate of 3.1 that no longer makes each side think it
empty.

## 5. Seams, and whose files are whose

**The fleet-level branch** owns `src/sim/unit/fleet.ts`, `fleetCommand.ts`, `fleetStaff.ts`, `src/sim/fleetView.ts`
and `src/ui/panels/FleetsPanel.tsx`. This design edits none of them.

- `unit/admiral.ts` is shared. This job adds three members to `FLAG_MISSIONS` (`barrier`, `bombard`, `run`, in name
  order) and nothing else in it. Fleet-level's `kindOf` then puts those forces, where they have a flag officer, in
  the staff's "landing" fleet with the covering forces, which is where they belong.
- `ai/risk.ts` needs one thing from it: `riskOrderFor(state, world, side, taskForce)`, the risk order of the fleet
  a force is in or will join, `medium` where there is none. On main before fleet-level is merged, `risk.ts` has that
  function itself, returning `medium`; at the merge it is replaced by one in `unit/fleet.ts`.
- Fleet-level's `mainForce` leaves out `intercept` sorties; it should leave out `run` and `barrier` forces too.
- `carrierAircraft()` in `fleetStaff.ts` counts the enemy's carrier aircraft from the state (1.8). When both
  branches are in, `ordersFor` should be given the carriers each side believes the other has afloat
  (`estimate`), not his aircraft. That edit is fleet-level's or the coordinator's.
- The fleet-level job found Japan's score lower with fleets in all four of its pairs of wars and did not look for
  the cause. Nothing here depends on fleets, and nothing here was found to explain it.
- `logistics/convoy.ts`, `state.ts`, `step.ts`, `command.ts`, `detect/messages.ts`, `unit/taskForce.ts` and
  `scripts/headless.ts` are edited by both; each list in them is one member a line in name order, so the edits sit
  side by side.

**The carrier-battles branch** owns everything in `src/sim/air/`, `src/data/airPractice/` and its two scripts.

- Two edits to `air/attack.ts`, made after that branch is merged: the call to `claim()` in `reportAttack` (3.1),
  and `damageField` drawn out of `runOnField` (3.8). Until then step 2 leaves air claims out and step 8 waits.
- `ai/redeploy.ts` moves squadrons only by `OrderTransfer`.
- Where a contact has the `madeGood` course and speed that branch adds, 3.6 uses it.
- A shelled field has `airfieldDamage` and `bombed` set as a bombed one has, so the air staff's rules see no
  difference.
- That branch's design leaves "how carrier forces manoeuvre (`ai/carriers.ts`)" not built. It stays not built here.
  This job's edits to `ai/carriers.ts` are three: `airfields()` reads the estimate (3.1), `form` keeps the screen
  (R3), and a carrier force is weighed before it sails (3.2), which stops one carrier being sent where two are
  believed.

**Jobs whose branches had nothing committed when this was written** (`bases-design`, `base-data`,
`damage-design`, `intelligence-design`, `submarine-design`, `unit-data`), so these are offers, not agreements:

- *Submarines.* `combat/submarine.ts` is theirs. From here: the call to `claim()` in `attack`; and R4 stops the
  oilers, which leaves a boat that runs dry on her station dry. Their job should bring her home on the fuel the way
  home by sea takes, not the straight line. Destroyers hunting a submarine contact, patrol stations and what boats
  attack are all theirs. `dangerAt` (3.11) is there for them to use.
- *Intelligence.* `placeBySignals` (3.1) is the door for anything that places enemy ships without a sighting;
  `estimate.fields` and `estimate.garrisons` may be set the same way. A coastwatcher's report is a contact or a
  `signals` group, and 3.6 answers either.
- *Bases.* Coast guns that answer a bombardment: `taskForce.bombarding` says who is shelling what. How many aircraft
  a field holds: `FIELD_WANTS` is the staff's own ceiling until a field has one. The fight ashore: 3.4 changes
  `land/invasion.ts`; if the bases job changes it too, the coordinator says who goes first.
- *Unit data.* See 4.3.

**`STATE_FORMAT`** is raised by one in each step that changes the state's shape (steps 2 to 6 and 8 to 10 below). The
coordinator settles the number at each merge.

## 6. Files changed

New:

| File | What |
| --- | --- |
| `scripts/staffWatch.ts` | the observer (step 0) |
| `src/sim/ai/contest.ts`, `contest.test.ts` | contests; who holds the day; attack or hold; `hourOfContest`: barrier forces, runs, bombardments, cover |
| `src/sim/ai/estimate.ts`, `estimate.test.ts` | the staff's picture |
| `src/sim/ai/redeploy.ts`, `redeploy.test.ts` | formations' plans, troop moves, squadrons forward |
| `src/sim/ai/risk.ts`, `risk.test.ts` | weighing |
| `src/sim/ai/stations.ts`, `stations.test.ts` | where the gunships lie |
| `src/sim/combat/bombard.ts`, `bombard.test.ts` | ships' guns on a base |
| `src/sim/detect/claims.ts`, `claims.test.ts` | claims |
| `src/sim/logistics/routing.ts`, `routing.test.ts` | danger and the safest way |
| `src/data/shippingPractice/*.json` | 4.2 |
| `src/ui/panels/StaffPlans.tsx` | the staff's plans |

Changed:

| File | What |
| --- | --- |
| `src/sim/ai/theatre.ts` | R1 to R7; `garrisonEstimate` gone; `launch`, `expedition`, `support`, `hourOfMissions`, `rescue`, `sail`, `fitShips` as sections 3.4 to 3.11 say; the day's order: estimate, contests, stations, troops, landings, squadrons, carriers |
| `src/sim/ai/carriers.ts` | `airfields()`; the screen; weighing; `PORTS_OF` and `STATION_OIL_TONS` exported |
| `src/sim/land/invasion.ts` | attack or hold (3.4); landing at a base of one's own from a run; taking men off |
| `src/sim/logistics/convoy.ts` | source by the way's cost; escorts; `sailTo` unchanged, a new `sailBy` for a given way |
| `src/sim/logistics/supply.ts` | `openStocks` leaves out men aboard |
| `src/sim/unit/taskForce.ts` | `Mission` gains `barrier`, `bombard`, `run`; `TaskForce.bombarding` |
| `src/sim/unit/admiral.ts` | `FLAG_MISSIONS` gains three |
| `src/sim/command.ts` | `Bombard`, `JudgeClaim`, `RulePlan`, `SetLandOrders`; `SetStaff` gains two |
| `src/sim/state.ts` | `estimates`, `contests`, `plans`; `staff.airMoves`, `staff.troopMoves`; `ashore.attacks`, `base.sallies`; `STATE_FORMAT` |
| `src/sim/step.ts` | `hourOfContest`; the hourly bombardment; the day's routines in the first step |
| `src/sim/view.ts` | the side's plans and estimate; beliefs on an enemy base |
| `src/sim/detect/messages.ts` | `bombardment` |
| `src/sim/combat/damage.ts`, `combat/submarine.ts`, `combat/finished.ts` or `engagement.ts`, `air/attack.ts` | one call to `claim()` each; `air/attack.ts` also `damageField` |
| `src/sim/data/schema.ts`, `data/check.ts`, `data/assemble.ts` | scenario force fields; `shippingPractice` |
| `src/sim/war/scenario.ts` | forces with men, merchants and missions |
| `src/data/scenarios/1941-12-08/japan.json` | 3.12 |
| `src/ui/panels/BasePanel.tsx`, `IntelligencePanel.tsx`, `TaskForceLogistics.tsx`, `TaskForceMission.tsx`, `src/ui/shell/StaffSettings.tsx` | 3.13 |
| `scripts/headless.ts` | plans in `--log`; the measures of 8.1 at the end |
| `doc/ai.md`, `doc/simulation/land.md`, `doc/simulation/logistics.md`, `doc/interface.md`, `doc/admirals.md`, `doc/data/sources.md`, `doc/verification.md`, `doc/build-order.md` | each step writes up what it built, in the same change; `doc/ai.md`'s "Not built" loses each item as it is built |

Not touched: `src/sim/air/` but for the two edits named, `src/sim/unit/fleet*.ts`, the Field Manual's pages.

## 7. Build order

Each step ends with `npm run typecheck`, `npm run lint` and `npm test` passing, the game playable, and one observed
war (step 0) whose figures go into `doc/verification.md` beside the step's name. A step that makes a measure of 8.1
worse is not finished until the cause is known.

| Step | What | Sections | State shape | The measure that should move (8.1) |
| --- | --- | --- | --- | --- |
| 0 | The observer, `scripts/staffWatch.ts`. `node scripts/staffWatch.ts [days] [scenario] [seed]` prints: every 60 days, where each side's battleships, carriers, cruisers and destroyers lie (by port, laid up, or at sea by mission); each force the staff forms (mission, ships by type, men, from, to); each ship sunk (side, type, how, her shell, bomb and torpedo hits, the force and mission she was in, the nearest base and how far, and whether in an engagement or the light); each landing as it begins and ends (men on each side, days, who held); at the end each engagement with fire (when, the light, how long, where, the forces with their missions and ships), those without fire by light, forces formed by mission, and the measures of 8.1. Run on main at `8b77fa63` for 150 days from 8 June 1942, seed 1, it gives the figures of 1.2 | 1.1 | no | none: it is the instrument |
| 1 | First repairs, R1 to R7 | 3.3 | no | oiler errands; lone sorties; heavy ships torpedoed on sorties |
| 2 | The estimate: `claims.ts`, `estimate.ts`, landings sized by belief, `airfields()`; the Intelligence panel's section and `JudgeClaim`. Air claims wait for carrier-battles | 3.1, part of 3.13 | yes | hopeless landings; claims against sinkings |
| 3 | Weighing and the plans: `risk.ts`, `StaffPlan`, the plans panel, `RulePlan`; landings, covering forces and carrier forces weighed | 3.2, 3.13 | yes | single carriers sent where more are believed |
| 4 | Contests, who holds the day, stations, barrier forces, cover by night | 3.4 (first two parts), 3.5, 3.6 | yes | cruisers near the contested base; warship engagements by night |
| 5 | The fight ashore: attack or hold, taking off, `SetLandOrders` | 3.4 (the rest) | yes | longest spell with both sides ashore |
| 6 | Formations' plans, troop moves, runs | 3.9, 3.7 | yes | runs made; warship engagements by night |
| 7 | The opening's data and loader | 3.12, 4.1 | no | the day the first man is ashore at Kota Bharu |
| 8 | Bombardment: the firing, the command, the staff's use, convoys that wait on it. After carrier-battles is merged | 3.8 | yes | bombardments; transports sunk by day at a contested base |
| 9 | Danger, the safest way, sources, escorts, `shippingPractice`, `rescue` by the way | 3.11, 4.2 | yes | merchant ships sunk near the enemy's bases |
| 10 | Squadrons forward, and the two new switches | 3.10, 3.13 | yes | aircraft at a contested field |
| 11 | Four wars of 600 days, as `doc/verification.md` has them; the docs brought up to date; what still departs written down | 8.2 | no | all of 8.2 |

Steps 1, 2 and 7 stand alone. Step 4 needs 2 and 3; 5 needs 4; 6 needs 4 and 5; 8 needs 4 and 6; 9 and 10 need 2.
Steps 7, 9 and 10 can be built in any order after 6.

## 8. What to measure, and what not to do

### 8.1 The observed war after each step

150 days from 8 June 1942, seed 1. "Now" is 1.2. The ranges are judgement: they say what the rules should do if
they work as designed, and a figure outside one is a thing to explain, not a thing to tune to.

| Measure | Now | Expect | From step |
| --- | --- | --- | --- |
| Oilers and tankers sunk on the way to a force out of fuel | 59 | under 5, none going to a submarine | 1 |
| Sorties after a contact by one ship, and by two battleships with nothing else | 16 and 27 | 0 and 0 | 1 |
| Battleships and heavy cruisers sunk by torpedoes alone while on such a sortie | 2 for certain, 2 more very likely | 0 | 1 |
| Landings of under 1,000 men on a base holding over 2,500 | 6 | 0 or 1 | 2 |
| Ships claimed sunk for each ship sunk, warships, each side | not kept | 1.5 to 4 by night and from the air, 1 to 1.3 by day with guns | 2 |
| Carrier forces sent out with one carrier | 9 | none where the side believes two or more enemy carriers within reach | 3 |
| Cruisers of each side lying fit within 700 miles of a base contested for 30 days or more | Allied 1, Japanese 0 (Guadalcanal, day 120) | 4 or more each | 4 |
| Engagements with fire, warships on both sides, by night, within 50 miles of a contested base | 0 | 1 to 4 after step 4; 3 to 10 after step 6 | 4, 6 |
| Longest unbroken spell with men of both sides on one base | 12 days | 30 days or more | 5 |
| Forces sailed on a run | 0 | 20 to 60 | 6 |
| Share of runs that land what they carry | none | half or more | 6 |
| Bombardments | 0 | 2 to 8 | 8 |
| Allied merchant ships sunk within 600 miles of Japan's home islands | 1 or more | 0 | 9 |
| Aircraft at a contested field 30 days after its strip is ready | history's units only | 40 to 80 | 10 |
| In a war from 8 December 1941: the day the first man is ashore at Kota Bharu | the 9th at the soonest (from the code, 1.6; not run) | the 8th | 7 |

For comparison, not as a target: in the 115 days from 7 August to 30 November 1942 history had five night actions
off Guadalcanal with cruisers or battleships in them (2.1).

### 8.2 The wars of 600 days

Four wars as `doc/verification.md` has them (8 December 1941, seeds 1 to 3; 8 June 1942, seed 1), after step 11.
History's figures are that table's. The ranges are judgement.

| Lost in 600 days | Now (four wars) | History | Expect |
| --- | --- | --- | --- |
| Allied heavy cruisers | 3, 2, 3, 1 | 10, 10, 10, 6 | 5 to 12; 3 to 8 from June 1942 |
| Allied destroyers | 20, 23, 37, 15 | 43, 43, 43, 27 | 25 to 50; 15 to 35 |
| Japanese heavy cruisers | 9, 7, 10, 9 | 4, 4, 4, 3 | 3 to 8, fewer than half of them to bombs |
| Japanese destroyers | 46, 42, 23, 13 | 43, 43, 43, 52 | 30 to 55 |
| Japanese battleships | 1, 0, 2, 2 | 3 | 1 to 4, at least one in a night action in two wars of four |
| Fleet carriers, each side | Japan 5, 0, 1, 1; Allies 2, 4, 1, 3 | from December 1941, 4 each; from June 1942, Japan 0 and the Allies 2 | no war with none lost by a side that history saw lose four; the spread between seeds smaller than now |
| Merchant ships, Allied and Japanese | 31 and 162, 49 and 117, 46 and 143, 60 and 58 | not opened as ships | Allied fewer than now in every war; none lost in Japan's home waters; no figure is promised for Japan's, which the submarine job governs |
| Japan against history at the end | −130, −23, 3, −11 | 0 | no war worse than −60; the worst cause of any that is, found and written down |

The seed question is answered by the spread: if carriers and heavy cruisers still swing as widely after step 11 as
in the first row above, the cause is not in the staff's stakes (1.7, items 1 to 5) and the next place to look is the
air staff's strikes.

### 8.3 What not to do

- **No multiplier by side or by date on any result**: hits, losses, claims, sightings, supply. The only thing that
  differs by navy and date is a practice on record, in data, with its source (4.2).
- **No script.** No rule of the staff's names a base, a ship, an admiral or a day. Names are for data and tests.
  If the nights off a contested island are not fought after step 6, find why with the observer; do not send a force
  there by rule.
- **Never read the enemy's side of the state in staff code.** The two places the truth enters are the action's own
  code at the moment of action (a claim is made from the hits claimed, 3.1) and the troops in contact ashore
  (`ASHORE_LEARN`). Each new file's tests change the enemy's ships, squadrons and garrisons, leave every contact,
  message and estimate as it was, and expect the same decisions.
- **Never loosen, skip or delete a test to pass.** A test the new rules make wrong is changed in the same commit,
  with the reason in its message.
- **Do not tune other jobs' models to make this one's figures**: `DAILY_LOSS`, `DUG_IN`, gunnery, torpedoes,
  sighting ranges, anything in `src/sim/air/`.
- **Do not make a meeting certain.** A barrier force meets what comes because it lies where ships come to; no
  engagement is formed without a contact.
- **Do not change a constant marked judgement to bring a result nearer history's.** Change it for a reason about
  the mechanism, and write the reason beside it.
- **Do not give the staff a power the player lacks**, or hide what it declines to do.
- **Do not simplify a model for speed** (the user's rule). Anything remembered to save work is in the state or is
  made again from it, so a war saved and loaded plays on the same.
- Lists stay one member a line in name order. `STATE_FORMAT` rises with each change of shape. The Field Manual's
  pages are parked and stay untouched.

## 9. The calls

All of these were Claude's calls, made while designing. The four of 9.1 are the user's now; the rest are Claude's still.

### 9.1 The four that need the user's answer

**Answered by the user, 22 December 2026: yes to all four, as the design took them.** (1) The men ashore attack or
hold. (2) Japan's convoys are guarded as poorly as they were until 15 November 1943. (3) Each staff knows the enemy's
fleet list as the war opens, not where the ships are. (4) The two switches, for air units' and troops' moves, are
there and start as "Fleet operations" starts.

Each has the answer this document took, so the build can start; a different answer changes the step named.

1. **May the fight ashore change?** Today the men who land fight every day until one side has nobody left,
   usually within nine days. The design has each side either attack or hold: a landing that is losing stops, digs
   in and stays on the island until it is reinforced, starved out or taken off. Without that there is never a long
   fight for an island, and so nothing for the destroyer runs, the bombardments and the cruiser nights to be about.
   It changes every landing in the game, the player's too; he gets Attack and Hold buttons for his men ashore.
   *Taken: yes (step 5). If no, steps 6 and 8 still build but will show far fewer nights than history.*
2. **Should Japan's staff guard its merchant ships as poorly as Japan did?** Japan had no escort command until 15
   November 1943. The design gives Japan's convoys one escort at most, and no change of route after losses, until
   that day, and proper escort and routing after it. It is the only place in the design where a navy is made to act
   by the calendar, and it is in data with its source. The other choice is that Japan's staff protects its shipping
   as well as it can from the first day. *Taken: as Japan did. Where the player is Japan and leaves "Convoys" to the
   staff, his staff follows the same practice; he can take the convoys himself.* (Step 9.)
3. **How much does each staff know of the enemy's navy as the war opens?** *Taken: all of it by type, as the
   published navy lists had it, and each new ship two months after she joins.* What it does not know is what it has
   really sunk and where the rest are. The other choice is that it knows only what it has seen, which leaves it
   almost nothing to plan on in the first months. (Step 2.)
4. **On the player's side, may the staff move his air units and his troops between bases?** The design adds two
   switches under "Left to the staff", "Air units' moves" and "Troop moves". *Taken: both there, and each starts as
   "Fleet operations" starts.* With them off, his air units stay where history based them unless he moves them
   himself. (Step 10.)

### 9.2 The rest, which the user may overrule

5. The staff's day runs once as the war opens, so what is due that day is ordered on it (R6).
6. On the player's side, a force the scenario has at sea with a mission (the Kota Bharu landing) carries it out
   unless he takes command of it; its men start ashore in the first hours (3.12).
7. No gunship is sent after a submarine contact, and the destroyers' hunt is left to the submarine job (R1).
8. No oiler is sent to a submarine that has run dry. Until the submarine job brings boats home in time, such a boat
   stays dry on her station (R4). This will be seen in play.
9. A heavy ship never sails for the staff without a destroyer (R3). A port with cruisers and no destroyers sends
   nothing until destroyers come.
10. Each staff knows its own side's historical plan for each formation (the data's later stations) and follows it
    where the war allows; a contest comes before the plan (3.9).
11. As the war opens each staff knows the garrisons the enemy then has; after that, only what it sees go in and
    what the fighting teaches it (3.1).
12. A claim is believed in full until a sighting or the count contradicts it. The player may strike one out or
    hold it (3.1, 3.13).
13. Every airfield believed in use is dangerous by day to 170 miles, whatever flies from it: one sourced statement,
    about Henderson Field, stands for all (3.2). Since 23 December 2026 one that ship-killers have been seen to come from is
    dangerous as far as those reach, and less the further off (3.2, "Mended again").
14. The staff holds an operation whose odds, by its own estimate, are under 1.0 at medium risk, 0.67 at high and
    1.5 at low (3.2).
15. Gunships are stationed within 700 miles of a contested base, and no more than six in ten of a navy's ships of
    a type leave its fleet bases (3.5).
16. A covering force stays two days after the last man lands, not sixteen from the day it sailed (3.6).
17. Runs are destroyers and light cruisers only, at 28 knots, arriving three hours after dusk. Seaplane tenders and
    submarines, which Japan also used, are left out (3.7).
18. Bombardment is fitted to one night, 13 to 14 October 1942. Coast guns do not answer yet (3.8).
19. Battleships slower than 26 knots take no part in night work under the enemy's aircraft (3.5).
20. A convoy passes no nearer than 240 miles to a field believed in use, except at its own end, and takes a way up
    to 1.6 times the shortest to be safer (3.11).
21. A contested field wants 80 aircraft and a front field 40, half of them fighters (3.10).
22. The player sees every plan of his own staff, held ones too, each with Hold and Go; a plan sent against the
    staff's advice says so (3.13).
23. The names: missions `barrier`, `bombard`, `run`; the panel "The staff's plans"; the Intelligence section "The
    enemy's fleet, as believed".
24. The build begins with an observer script in `scripts/` (step 0), and each step's figures go into
    `doc/verification.md`.
25. The ranges of section 8 are what to expect, not targets to tune to.

### 9.3 Settled: the score the player saw

**Settled 23 December 2026:** the user took the score out of the game (`doc/simulation/war.md`). "War" still counts only the enemy ships seen
to sink, and says so beside history's figure. What follows is the question as it was put.

While a war goes on "War" counts the enemy ships the player's side saw sink, and sets them against all that history sank. So
each side is shown too low, by 56 to 88 points for Japan after 600 days in the three wars measured, and jumps up on the last day. Nothing was
changed. The choices:

- **a. Leave it**, and say beside it that ships sunk unseen are not in it.
- **b. Count what the staff believes sunk**, its claims, right or wrong, and the truth at the end. (Recommended: it gives nothing away,
  it is the picture the player already has in Intelligence, and it can be wrong as the real ones were.)
- **c. Count every loss as it happens.** True, but it tells the player what they haven't seen.

### 9.4 The ships nobody has seen (built 23 December 2026)

`placeGroups` (3.1) puts the enemy's unseen heavy ships at his fleet bases by how often ships have been seen to go to each. If ships have
been seen going to one only, all are there: "seven carriers, four light carriers, 11 battleships" at Truk, where two fleet and
three light carriers lay. Plans near it are then held for months. Scouting of harbours (`intelligence-play-design.md`, 6.1) is the full
answer, and is the user's to decide. A small mend that is fair without it:

- **Share them over every port of his that can take them.** Each such port starts with an equal part, and each sighting adds to
  one port's part. One sighting then leans the guess; it doesn't settle it.
- **Let certainty fade.** A sighting counts in full on the day and for less each day after, until the ships are spread evenly again.
- **Hold a plan for what is known, not for the guess, once the guess is old.** Ships nobody has seen for some weeks count for less in
  the weighing the longer it is, so that they make a staff careful but can't stop it for good.

It would use only what the staff has already seen, the same for both sides. The player would read "thought to be" with the age
of the last sighting.

**As built**, with harbour scouting, which needs it: in June 1942 no Allied aircraft reaches Truk and no Japanese one Pearl Harbor, so no look can
free a plan held for the ships guessed to be there. A port has the heavy ships seen to go in to it, shrinking evenly to none over 60 days, and those nobody has seen lie
evenly at his fleet bases. What the list places counts in full for
14 days since any were seen there, then less, to a third at 42 days, and no lower (Claude's figures).

## 10. Not done, and where it will still depart from history

- **Coast guns** do not answer a bombardment, ships in a harbour are not shelled, and a bombardment does nothing to
  troops beyond what warships offshore already do (`SHIPS_OFFSHORE`).
- **The strategy is still history's list.** `aims` has each side take what it took, in the order it took it. The
  staff now judges whether and how, not what: it does not choose to pass a base by, or to stop expanding and hold a
  line. That is a design of its own.
- **Intelligence** is a seam (3.1) and one existing warning. Codebreaking by date, coastwatchers and radio traffic
  are the intelligence job's.
- **How carrier forces manoeuvre**, and carriers working with a bombardment or a convoy as distant cover, are not
  designed here.
- **The fight ashore's rate** (`DAILY_LOSS`) is not changed, and by it an attack costs a dug-in defender far more
  than the attacks of 2.1 cost the Americans. With 3.4 that matters more than it did.
- **A field mends too slowly** after a bombardment (3.8).
- **Runs by seaplane tender, submarine and barge**, torpedo boats as a barrier of their own, minelaying, and night
  air attack are left out.
- **Taking men off by transport**, and giving up a base that cannot be held, are left out; only a force ashore on
  the enemy's base is taken off, by run. A garrison never withdraws: it holds or dies, so a base that history's
  defenders left in a day (Kota Bharu, 3.12) holds longer here.
- **One staff runs all the Allied navies.** Ships go to ports their navy uses and nothing more.
- **The merchant war's totals** are the submarine job's. This design stops the staff throwing ships away and
  routes them; it does not make submarines sink the right number.
- **The luck of the carrier battle** (which strike finds its target) is the air staff's, and may be most of what is
  left of the swing by seed (8.2).
- **Why Japan scored lower with the fleet-level branch's fleets** was not looked into.
- **Not run for this document**: any war from 8 December 1941. What 1.6 says of the opening is from the code and
  the data, and the fleet-level job's run was read for its totals only.

## 11. Sources

All opened on 22 December 2026 and read through a fetching tool that returns extracts. Pages longer than 100,000
characters were read in part: the first 100,000 of "Battle of Midway", "Battle of the Santa Cruz Islands", "Battle
of Savo Island", "Battle of Wake Island", "Cactus Air Force" and "Japanese invasion of Thailand", and the second
100,000 of "Battle of the Coral Sea". What each gave is in section 2.

Wikipedia:

- "Allied submarines in the Pacific War": https://en.wikipedia.org/wiki/Allied_submarines_in_the_Pacific_War
- "Battle for Henderson Field": https://en.wikipedia.org/wiki/Battle_for_Henderson_Field
- "Battle of Cape Esperance": https://en.wikipedia.org/wiki/Battle_of_Cape_Esperance
- "Battle of Guam (1941)": https://en.wikipedia.org/wiki/Battle_of_Guam_(1941)
- "Battle of Kota Bharu": https://en.wikipedia.org/wiki/Battle_of_Kota_Bharu
- "Battle of Midway": https://en.wikipedia.org/wiki/Battle_of_Midway
- "Battle of Savo Island": https://en.wikipedia.org/wiki/Battle_of_Savo_Island
- "Battle of Tassafaronga": https://en.wikipedia.org/wiki/Battle_of_Tassafaronga
- "Battle of the Coral Sea": https://en.wikipedia.org/wiki/Battle_of_the_Coral_Sea
- "Battle of the Santa Cruz Islands": https://en.wikipedia.org/wiki/Battle_of_the_Santa_Cruz_Islands
- "Battle of Wake Island": https://en.wikipedia.org/wiki/Battle_of_Wake_Island
- "Cactus Air Force": https://en.wikipedia.org/wiki/Cactus_Air_Force
- "Dutch East Indies campaign": https://en.wikipedia.org/wiki/Dutch_East_Indies_campaign
- "Formosa Air Battle": https://en.wikipedia.org/wiki/Formosa_Air_Battle
- "Guadalcanal campaign": https://en.wikipedia.org/wiki/Guadalcanal_campaign
- "Japanese invasion of Aparri": https://en.wikipedia.org/wiki/Japanese_invasion_of_Aparri
- "Japanese invasion of Thailand": https://en.wikipedia.org/wiki/Japanese_invasion_of_Thailand
- "Japanese submarines in the Pacific War": https://en.wikipedia.org/wiki/Japanese_submarines_in_the_Pacific_War
- "Naval Battle of Guadalcanal": https://en.wikipedia.org/wiki/Naval_Battle_of_Guadalcanal
- "Tokyo Express": https://en.wikipedia.org/wiki/Tokyo_Express

United States Strategic Bombing Survey, *Interrogations of Japanese Officials*, Nav No. 11, Captain Atsushi Oi, on
the escort of shipping: https://www.ibiblio.org/hyperwar/AAF/USSBS/IJO/IJO-11.html

For what ships in action believe (3.1), opened on 24 December 2026: the Office of Naval Intelligence's Combat Narratives
*The Java Sea Campaign*, *The Battle of Savo Island*, *The Battle of Cape Esperance*, *The Battle of Guadalcanal* and *The
Battle of Tassafaronga*, under https://www.ibiblio.org/hyperwar/USN/, and the Naval War College's analysis of Savo Island:
https://www.ibiblio.org/hyperwar/USN/rep/Savo/NWC/NWC-Savo-Fwd.html

Opened and nothing taken: "Japanese invasion of Malaya" (the part read had nothing on the convoys).

From memory, not opened, and marked so where used: that Rennell Island is about 180 miles from Henderson Field; the
weight of a supply drum's load. Not used as fact anywhere: the Vigan, Legaspi and Makin landings; the day the Wake
force sailed; the cruiser bombardments of 14 to 16 October 1942; the losses ashore in the battle for Henderson
Field.
