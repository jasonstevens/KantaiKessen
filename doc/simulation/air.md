# Air

- **Units:** squadrons with a type, a count of aircraft and a pilot experience level, based on a carrier, a tender,
  a cruiser's catapults or an airfield.
- **Missions:** search (sectors, range, number of aircraft), combat air patrol, strike, anti-submarine patrol,
  airfield attack, long-range reconnaissance, transfer.
- **Flight deck cycle:** every aircraft on a carrier is in a state (hangar, on a lift, spotted, fuelling and arming,
  ready, launching, airborne, in the landing circle, recovered), with times set by the carrier's lifts, deck and
  crew. A strike takes as long to range and launch as it did, and what is on deck when bombs arrive decides how
  badly the ship burns. The flight deck panel shows this; the player orders missions, not individual deck moves.
- **Strikes** form up, fly to the reported position and search around it; a bad contact report can make them miss.
- **Air combat** is resolved per encounter from numbers, type ratings and pilot experience, with radar-directed
  interception for navies and dates that had it.
- **Attacks** are resolved per section of aircraft: anti-aircraft fire (each ship's heavy, medium and light
  batteries by range band, the formation's mutual support, proximity fuzes from 1943), then hit chances by attack
  type (dive, torpedo, level, and kamikaze from October 1944), pilot skill and the target's manoeuvring. Bombs and
  torpedoes go through the same damage model as shells.
- **Pilots and replacements:** each navy's training output and aircraft replacement rate follow history, so
  squandered air groups are slow to rebuild.
- **Airfields** have capacity, stores and damage, and can be suppressed by bombing or bombardment.

## As built (step 7)

Code in `src/sim/air/`; orders in `src/sim/command.ts` (`OrderLook`, `OrderSearch`, `OrderStrike`, `OrderBaseAttack`,
`CancelFlight`, `SetAirOrders`, `SetFlightOpsCourse`). Every rate below is a judgement fitted to the Midway bench
(`doc/verification.md`), not a figure from a source, unless it says so.

- **Squadrons** (`squadrons.ts`): a type, a strength, an experience (green, trained, veteran) and a home, which is
  a ship or a base. A scenario's `air.json` gives each carrier's and base's squadrons; every cruiser and
  battleship gets a squadron of her class's floatplanes.
- **Flights** (`flights.ts`): aircraft sent on a mission are one flight from the hangar to landing: arming,
  spotting, ready (warming up), launching, forming up, outbound or on station, returning, circling, landing.
  A look into an enemy harbour (`look`, 23 December 2026) is one of these: one to three aircraft, armed as quickly as a
  search's, that leave in time to be there by day (`detection.md`, "Looking into a harbour").
  Missions: search, combat air patrol, strike (on a contact) and raid (on a base's airfield or harbour).
- **The flight deck cycle.** Arming: 5 minutes for a patrol, 10 for a search, 15 for fighters, 25 for dive
  bombers, 35 for torpedo and level bombers. A carrier's lifts bring up one aircraft each every 45 seconds;
  engines warm for 10 minutes (3 for a patrol); one aircraft leaves every 20 seconds from a Japanese deck and 30
  from an Allied one, and lands every 40. One flight is spotted at a time; nothing lands while a flight is on
  deck, and nothing is spotted while aircraft circle. Fighters waiting to go up are sent first, and a patrol that
  would run dry while a strike is spotted is landed before it. No deck launches at night. Airfields launch one
  every 20 seconds and land one every 30; a ship's catapults launch one every 3 minutes each and hoist one in
  every 5. Landed aircraft are serviced for 30 minutes before they can go again. A carrier launches and lands
  only on the wind over her deck ("Into the wind" below): a task force turns into the wind for it unless ordered to
  hold its course.
- **Searches** (who flies them and where: "Carrier battles" below) fan out: out, across and back, between two bearings. An aircraft sights what
  the air lets it (`airSightNmi`: a third further than the visibility at the sea's face, so 27 miles on a fair day and 35 on the
  clearest; cloud hides ships from a strike above it, not from a scout below it), reports types wrongly and positions tens of miles out,
  and shadows what it finds for up to 4 hours (`SHADOW_SECONDS`), or until her fuel sends her home.
  - A base searches all round: its flying boats to 700 miles, and up to four of its bombers to 300. Where no flying boat of the side's is
    within 700 miles, its long-ranged bombers (a radius of 500 or more) do their work: a quarter of them, four to eight, to 700 miles
    (24 December 2026). Espiritu Santo's B-17s flew eight searches a day in October 1942, "each of eleven hours' duration", to 800 miles,
    until no more than a quarter of the effort was asked for (Craven and Cate, vol. IV, ch. 3), and the Navy's Liberators flew
    700 from Wakde in 1944 (Smith, "The Approach to the Philippines", ch. 15).
- **Strikes** fly to where the contact should be when they arrive, and hunt round it while fuel allows ("Finding the
  target" below); finding nothing they say so and bring their bombs home. Fighters sent go as escort.
- **Raid warning:** air search radar (`airRangeNmi` on the set), a base's `airWarning`, or lookouts at 12 miles
  (3 at night), checked every 5 minutes.
- **Interception** (`attack.ts`): the patrol within 25 miles meets the raid, by height since 22 December 2026
  ("Height" below). Escorts hold off their own number, weighted by type rating and experience, once in a meeting however many
  patrols there are; the fighters left over shoot at the bombers.
- **Anti-aircraft fire** comes from each class's own batteries: heavy (75 mm and over, and dual-purpose main
  guns) and light, from the ships of the force. Japanese fire is counted at 0.6 (heavy)
  and 0.8 (light) of American for its directors and mounts; American heavy fire is 1.6 times as deadly from
  5 January 1943, when the proximity fuze was first used in action.
- **Attacks** go in by sections of three. On ships under way, dive bombs and torpedoes have had no chance of their own
  since 22 December 2026 ("The air action" below); what follows holds in harbour, and for level bombing. Chance of a hit for each aircraft
  before fire, fighters, cloud, the target's speed and the pilots' experience: torpedo 0.11, dive bombing 0.25,
  level bombing 0.008 a bomb from 15,000 feet on a ship under way, falling with the square of the height since 23 December
  2026 (0.0045 from the American 20,000), and 0.02 on one lying still, whatever the height (0.05 until 5 December 2026: Allied
  bombers were sinking some twenty Japanese ships in port in the first 200 days). Bombs go through the damage model
  (`applyBombHit`, `applyNearMiss` in `src/sim/combat/damage.ts`): the deck armour is tested, a bomb that holes a
  flight deck closes it until it is plated over, and fuelled and armed aircraft aboard feed the fire (a Japanese
  hangar counted three times as loaded as an American one). A carrier whose hangars are all ablaze is abandoned.
- **Raids on bases** wreck aircraft on the ground (0.008 for each bomber that gets through, 0.6 of them at most,
  and 0.4 of that on a field already bombed) and crater the field: at half damage nothing takes off,
  though aircraft can still land. Half of a field's full damage is repaired in a day. A raid's fighters that nothing
  came up to fight go down and strafe (0.004 for each). They go in section by section ("Raids on bases as they went
  in" below).
- **A carrier's room.** A carrier takes aboard a quarter more than the aircraft she was built to carry, parked
  on deck. A flight whose own carrier can't take it lands on another only where she has room; what is past her
  room goes over the side, and a transfer to a carrier without room is refused ("She has no room for them.").
- **A patrol over a force away from home.** A combat air patrol given a force of its own side's flies out to
  it, stays over it as it moves and meets raids on it as a patrol over its own home does, and turns back when
  its fuel says so or the force is gone. Only the air staff orders one so far: there is no control for it in
  "Air operations".
- **Whose aircraft (24 December 2026).** A base's fly under the staff until the player takes them. A ship's are the
  player's as a war opens, and nobody flies them until a patrol or a flight is ordered or the staff is given them (the
  user's approval, 24 December 2026). They go to the staff with their force and come back with it (`../ai.md`).
- **The air staff** (`staff.ts`), every ten minutes by day: keeps the standing patrol up; keeps a third of a
  base's ready fighters over a landing of its side's (a force landing, or within 100 miles of the beach it is
  bound for) that lies within three quarters of their radius, sending the next patrol as one turns for home; sends fighters up when
  a raid is seen or the enemy is within 300 miles; flies morning searches when the enemy could be within
  1,200 miles, and from a force at sea a second search after noon (a force that came up during the forenoon
  has not yet looked round it); sends what is needed ("What a target is worth sending" below) at the best contact report under three hours old, with four hours of daylight
  left; and sends half of a base's bombers against the nearest enemy airfield once a day, keeping the rest armed for
  ships that are reported (with all of them on the dawn raid, the bombers at Saigon let Prince of Wales and
  Repulse pass). It runs the other side's air
  operations always, the player's bases unless told not to, and the player's ships only when told to
  ("Staff runs air operations").

Not built, or simpler than the plan:

- Anti-submarine patrols are not flights: what they find and attack is reckoned by the hour (`submarines.md`, "Aircraft").
- Long-range reconnaissance as its own mission, and transfers between homes.
- A raid on a base goes in section by section, but each section's run is one step at its moment ("Raids on bases as
  they went in" below).
- Fighter direction is one yes or no by navy and date (`patrol.directed`, `direction.ts`), with a raid's height on
  the plot from a date (`patrol.plotsHeight`): no director errs or runs short of plot.
- The screens for special attack ("Special attack" at the end): the rules are built, the interface is mocked up only.
- Most of the land-based units that moved about the theatre after the opening days: "Air units that arrive" below
  has 79 of those that came into it.

## Strikes as they went in (12 December 2026)

The user's call, 12 December 2026, of the concept "Strikes take off, form up, fly out and attack, with flak bursts and
fighters, as a scene you can watch or skip": "C3 is a big yes, it's high priority." and "C1? And C3. Are the most
simulation-y things that will change the game and make it really schmick." The model comes first: what the chart
draws (`doc/interface.md`, "Strikes drawn") is what this does, as each side sees it.

Until now a strike on ships at sea was one step: the patrol, the flak and every bomb at the moment it came within
three miles. Now (`src/sim/air/strike.ts`):

- **Out.** A flight keeps where and when it set out from over its home, once formed up (`Flight.departed`).
- **The patrol meets it on the way in.** Once the raid has been seen coming (`Flight.detected`, as "Raid warning"
  above) and is within the patrol's 25 miles of the force it has found, the patrol meets it there, all of it
  warned, as "Interception" above. A raid never seen is met as it begins its attack, by 0.4 of the patrol. The
  fight's arithmetic is unchanged; where, when, from where the patrol came out, how many met it and what each side
  lost are kept (`Flight.met`).
- **The attack.** At three miles the strike begins its attack and stays over the force. Each squadron goes in by
  sections of three, each section at its own moment and from its own bearing; the squadrons go in side by side, as
  at Midway, not one after another. A section's run (the force's fire, the drop, the hits) is worked out when its
  moment comes, at the ships there are then, with the arithmetic of "Attacks" above unchanged. Between runs the
  ships' fires and flooding go on and their damage control works. Once every section is through, or nothing is left
  to go for, the strike turns for home and both sides' reports go out (`Flight.attack`).
- **The moments** (`RELEASE`, judgement from the recorded attacks of 1942, from memory, UNSURE): dive bombers first
  at two minutes, a section every 30 seconds after; level bombers at two and a half, every 15; torpedo bombers at
  three, every 40. At Midway the three dive bomber squadrons came down on Kaga, Akagi and Soryu in about five
  minutes, a squadron of seventeen in three or four; Hiryu's torpedo bombers went in at Yorktown over about three.
- **The bearings** (judgement): torpedo bombers on either bow, 40 degrees off the force's heading, one section on
  each in turn, so she can't turn away from both; dive bombers from the way the strike came, spread 20 degrees either
  side; level bombers from the way it came.
- **Claims** (judgement): each section's crews claim its hits and 0.09 more for each aircraft that went in, of its
  own kind (bombs for bombers, torpedoes for torpedo bombers). Until now a strike claimed 0.06 false bomb hits and
  0.03 false torpedo hits for each aircraft whatever it carried; the sum is the same. Raids on ships in harbour keep
  that ("Raids on bases as they went in" below). The strike's report says what each hit was claimed on and how she was
  left ("3 bomb hits claimed on a carrier, left burning; no hits claimed on 2 destroyers"), by type, and by name only
  where she was identified (24 December 2026); a strike on a base is told as a strike on it, by the carrier or base that
  flew it.
- **What each side sees** (`src/sim/air/strikeView.ts`): the side that flew the strike sees its own aircraft, the
  fighters that met them, each section's run, the fire it flew through, what it lost and what its crews claim; the
  side it fell on sees the raid come in, its own fighters' fight with what they brought down, and each run at its
  own ships, with the hits they took. The side it fell on sees a raid over its ships, and for ten minutes after,
  whether or not it was reported. Neither sees the other's true losses or hits beyond that. A raid's alert carries
  the raid, so the chart can follow it.
- The state's shape changed (a flight's phase "attacking", and what it keeps), so `STATE_FORMAT` is 16 and saves
  from 15 are refused.

On the four air benches, 200 seeds each against 200 before (`doc/verification.md`, "Air benches as run"), the
results are within a seed's spread of what they were, except that at Midway a Japanese carrier is now more often
left burning than sunk (0.67 sunk and 1.49 abandoned a seed, from 0.81 and 1.40): her damage control now has the
minutes between hits. The first build, with each kind's sections one after another across the whole strike, brought
Japan's carrier losses there down from 2.2 to 1.9; with the squadrons going in side by side they are 2.16.

Height, the helm and the conn came on 22 December 2026 ("Carrier battles" below).

## Carrier battles (22 December 2026)

The two navies' carriers fight as they did in 1942: they look for each other by their own practice, send strikes that
have to find their target, are caught or not with armed aircraft aboard, and dodge what is dropped at them. What the
sources say is in `doc/simulation/carrier-battles-record.md`; figures before and after are in `doc/verification.md`,
"Carrier battles, step by step". Every rule holds for both sides alike. Where the navies differ it is in their
practice files, aircraft, ships and radar, each with its source. All the calls below are Claude's.

**Practice** (`src/data/airPractice/`, read only through `practiceFor` in `practice.ts`): one file a navy and date,
the latest on or before the day holding. It says who searches, how far and how thickly, whether its carriers strike as
one body, the height each kind of attack is flown at, where aircraft are armed, the patrol's height, whether a
director sends it, and whether fuel lines are purged. Britain's and Germany's are copies of the American one of 1941.

**Searches** (`search.ts`):

- Japan's carrier forces look with their cruisers' and battleships' floatplanes first and a few torpedo planes; the
  American ones with one duty carrier's dive bombers, 18 single aircraft all round in May 1942, pairs from August that
  attack what they find. Forces within 100 miles of each other plan one search.
- A search is laid toward the latest report of enemy ships within a day and 800 miles, or with none along the force's
  own course. Each aircraft comes home midway between its line and the next.
- A scout that finds a force closes once to tell its ships, course and speed, then stands off and holds it. A
  patrol in reach shoots one down at 0.08 a five-minute check (it was up to 0.5, which left none alive to report).
- A search of more than one squadron leaves the deck as one deckload (`goesWith` in `flights.ts`; 23 December 2026), as
  Enterprise's 20 did on 24 August and 16 on 26 October. The second half had waited for the first and for the fighters.
- **Two phases**, Japan from May 1943: floatplanes leave their catapults in the dark, to be at the end of their lines as
  the light comes, and the whole search goes again at first light. Half of a ship's floatplanes at most go early, and
  a deck's aircraft fly their lines once.

**Finding the target** (`navigation.ts`, `aim.ts`):

- The staff strikes only on a report with a course and speed. The aim is reckoned at the strike's own cruise after the
  time its deck takes, on the track the contact has made good over its reports (fixes at least 45 minutes apart).
- The leader is given the latest report as he leaves. On the way he hears each new one with a chance of 0.25, and only
  from an aircraft that holds the target: ships keep radio silence.
- Over an empty sea he flies on for 40 miles along the way he came, as leaders did at Santa Cruz (the distance is judgement),
  then hunts from there in a widening square, with legs of 30, 30, 60, 60, 90, 90, 120 and 120 miles.
- **Rain squalls** (`world/squall.ts`; 23 December 2026) lie over part of the sea under broken cloud, 9 miles across for half
  an hour, and a strike doesn't see a force under one until it is a mile off. One hid Task Force 17 on 7 May, a Japanese
  carrier made for one on the 8th, and "several small rain squalls passed over" at Santa Cruz. That they did is sourced;
  how many, how large and how long is judgement, UNSURE. They are not drawn on the chart, and scouts are not hindered.
  The benches fly under their day's recorded weather (`sky` in `airBench.ts`); a war has its seed's.
- A strike sent for carriers passes a force it can tell has none, and goes back for it if it finds nothing better
  within 40 miles of it. It never makes for a submarine under water.
- The day's last strike goes if it gets there before sunset. It may come home in the dark, and loses aircraft landing.

**Deckloads and waves** (`planStrike.ts`):

- A carrier spots one deckload at a time, what her deck has room for behind a 100-metre run (`deckload` in
  `wind.ts`). Japan's carriers send theirs as one wave, waiting up to 45 minutes over the force; an American carrier's
  deckloads go together until August 1942, each alone after.
- Squadrons are told off to the ships worth hitting, shared by worth. A section follows its squadron 85 times in 100.
- Crews pass a ship past being worth a bomb: one abandoned, or a carrier alight from end to end. Hornet's found Hiryu
  "burning so fiercely that it was no longer a useful target", and went for a battleship and a cruiser (Office of Naval
  Intelligence, Combat Narrative: Midway). She counts a tenth of what she did. The staff counts a force reported lying
  stopped as a quarter of one under way (judgement).

**Decks and hangars** (`readiness.ts`):

- "Hold armed" keeps a deckload armed for ships or for a base until it is ordered off. A threatened carrier's staff
  holds one for ships, and stands it down at dusk. A held strike with the wrong load has it changed, at one and a half
  times the time to arm, with the weapons taken off lying about for 30 minutes more.
- With nothing heard of ships for three hours, a carrier's staff sends its held strike at a field its force's raid has
  left working.
- **The fire load**, 0 to 1, is what she has aboard that would burn: aircraft armed, being armed, being changed (worth
  half as much again), just down and below. An aircraft armed on an open deck counts half one in a closed hangar.
  Purged fuel lines cut what those below add. It takes the place of the count of aircraft in the damage model.
- What a carrier has not sent off when she enters port is struck below.

**Height** (`height.ts`):

- Each kind of attack comes in at its navy's height, and a patrol stands at its own (10,000 feet American, 13,000
  Japanese, 1,000 to 25,000 by order). A patrol sees aircraft within 5,000 feet of its height. Aircraft at 6,000 feet
  or under are seen from the ships; higher ones that nobody saw are seen as they tip over, 40 seconds before the bombs.
- A patrol with a director goes by the plot and is shared among the raids on it. One nobody directs goes for what it
  is shown, the low raid first, with all it has. Fighters reach a height by their climb
  (`climbFtPerMin`) in the time there is, and are away until the raid's last drop, five minutes to form up, and the
  climb back. High bombers no one met are met on the way out. Those still low after one low raid go on to the next low
  one as soon as the first has dropped and they have formed up, without the climb: at Midway the same patrol met
  Torpedo Eight, Six and Three.
- An American plot gives a raid's height from August 1942 (`plotsHeight`; 23 December 2026): "not determined" on 8 May,
  "estimated at 12,000 feet" on 24 August. Fighters are then sent to a level they can't see, and three in ten find it
  before the bombs, as 11 of 38 did that day.
- American carriers keep eight dive bombers low at 2,000 feet against torpedo planes, where a squadron can be spared, and
  leave them out of the strike they hold. Any carrier that expects ships keeps her patrols up before the first is sighted.
- **Torpedo planes held back** (`torpedoesHeldBack`): from the day after Midway to the end of September 1942 Japan's carriers
  send none at ships until their dive bombers have attacked that force, as on 24 August. The first day and the last are judgement.

**After noon** (23 December 2026): an American carrier's search from August 1942 goes to 250 miles, and to 200 in the morning, as
on 24 August. It is the one afternoon search whose distance was found (`afternoonRangeNmi`). Fighters over a full deckload
stay behind.

**Toward a report** (23 December 2026): until August 1942 an American carrier's search toward ships last reported goes to 250
miles (`reportRangeNmi`), as Yorktown's scouts were told to on 7 May; all round it goes to 200, as on the 8th.

**The strike kept for carriers** (`staff.ts`, `planStrike.ts`; 23 December 2026):

- A carrier with enemy ships reported within 300 miles since the day before holds a strike armed from first light, not only
  once they are in sight (`expectsShips`).
- With no carrier made out in what is reported, she waits while any of her force's scouts are on their way out or closing
  something they haven't made out (`waitsOnScouts`). Carriers then take the strike from any force with none, if worth as much.
- The staff sends a held deckload as it stands. Aircraft that would have to be armed first stay behind when most are ready;
  a player's order is not cut.
- Japan's strikes have contact aircraft with them (`contactAircraft`): two at Santa Cruz, not counted among the strike's. One flies out on either side, so
  the strike finds what lies within twice its own sight. No source read gives other navies any.

**A strike not yet gone** (`staff.ts`, `takeBetterTarget`; 22 December 2026): one of the staff's still arming, spotting,
warming up or launching is sent at another contact worth half as much again (`BETTER_TARGET`, judgement), if it reaches it
before sunset. A contact is worth the ships a strike would be told off for (those worth six tenths of the best there), so a
screen adds nothing to two battleships. At Santa Cruz the strikes went once the carriers were reported.

**No deck left** (24 December 2026). A flight still aboard a ship that is abandoned is struck: what is arming, spotted or
waiting goes below, and of one taking off, what is off goes on by itself. Aircraft in the air whose home is gone or
abandoned, or whose deck won't be mended before their fuel is out, and with no other deck or field in reach, are told of
once (`noDeckLeft`), with the fuel they have, so that a carrier can be brought nearer to them.

**The air action** (`action.ts`, `drop.ts`, `helm.ts`, `state.airActions`):

- A force under air attack has its ships in places of their own, as in a surface action, stepped by the second while
  an attack is going in. The player can take the conn. There are no battle orders for it: there is no ship to fight.
  One that lay stopped goes back to its place when the raid is over (`land.md`, "A force put off its beach").
- A dive bomber's bomb falls where its pilot judged she would be eight seconds on, and hits if her hull is there. A
  torpedo goes into the water at its drop, 300 to 2,000 yards off, further the heavier the fire, and runs as any other
  does. Four recorded attacks set the pilot's errors in speed (0.4) and heading (30 degrees): `action.test.ts`.
- Thirteen recorded attacks set how far a dive bomber's bomb falls from its mark (a spread of 40 metres across the dive
  and 95 along it, 22 December 2026): about 15 in 100 of those that went in hit. It was 25 and 60, set to match the
  chance the attack had before the helm was in it, and hit with 25 in 100.
  Merchantmen are bombed by the same rule. From 22 to 25 December 2026 no bomb fell on one at all (`doc/verification.md`, "Bombs that never fell").
- **The helm**, every five seconds where the player hasn't the conn: she steers clear of torpedoes sighted within
  2,500 yards, else end-on to torpedo planes coming in, else full helm under the dives.
  The helm saves a carrier about a fifth of the dive bombers' bombs, for she moves some ten metres off her course in the
  eight seconds a pilot can't correct. The record gives no share, and the one trial found says it is small.
- A neighbour's heavy guns cover a ship by 0.3 to 2,500 yards, falling to nothing at 5,000. Level bombing keeps its
  chance.

**Not built, or departing from history:**

- One height a navy for each kind of attack; a leader chose his by the cloud. At Eastern Solomons and Midway, Japan's
  dive bombers came in lower than here, and were met.
- Reports arrive at once and are never garbled. A leader's fighters never part from his bombers.
- A strike held on an American deck doesn't foul it, and no reserve is kept once a carrier is reported.
- Fighters' ammunition is not counted, and a patrol climbs at once to a new height it is ordered to.
- Torpedoes don't suffer from the height and speed of each drop, only `reliability`: the share that ran true, 0.5 of Type 91s
  and 0.31 of Mark 13s until August 1944 (`faults` in `torpedoes/`). The British Mark XII still runs true 95 times in 100,
  for want of a figure.
- The P-39 and P-40 still rate too well high up. Their sourced rates of climb don't show the fault, so height puts
  nothing right there.

## Torpedoes ashore (23 December 2026)

Until now a level bomber that can carry a torpedo (G3M, G4M, B-26) took one at any ship under way, a lone destroyer too, from any field on any day.
A land aircraft that can carry one now takes it where its field has one, the target is worth it and there is time to put it on;
otherwise it takes bombs, a Vildebeest or an Avenger as much as a G4M (`src/sim/air/torpedoStock.ts`). One rule for both sides, for the staff and the player.
Carriers, floatplanes and flying boats are as they were.

**What the record shows**

| Attack | Aircraft and field | Weapon | From |
| --- | --- | --- | --- |
| Force Z, 10 December 1941 | 88 from Saigon's three fields | 61 with torpedoes (49 dropped, 8 hits), 27 with bombs | [N77], [Wk-PW] |
| Tenedos, the same day | 9 G3Ms of those | a bomb each, at what was taken for a battleship; none hit | [Wk-PW] |
| A cruiser off Kota Bharu, 8 December 1941 | 7 Vildebeests, Kota Bharu | torpedoes; avoided | [Malt] |
| Enterprise and Chester, 1 February 1942 | 7 and 8 from the Marshalls | bombs, no hits | [CN] |
| Makassar Strait, 4 February 1942 | 60, Kendari | bombs | Wikipedia, "Battle of Makassar Strait" |
| Exeter's force, 15 February 1942 | 23 and 27 G3Ms, 17 G4Ms | bombs from height; the G4Ms' weapon is not said; no hits | Wikipedia, "HMS Exeter (68)" |
| Lexington, 20 February 1942 | 17 G4Ms, Rabaul | bombs, "since Type 91 aerial torpedoes had not yet arrived"; no hits | [Wk-4] |
| Langley, 27 February 1942 | 16 G4Ms | bombs, 5 hits | Wikipedia, "Takao Air Group" |
| Crace's cruisers, 7 May 1942 | 12 G4Ms, Rabaul | torpedoes, no hits | [Wk-4] |
| The same | about 20 G3Ms, Rabaul | bombs, no hits | pacificeagles.net, "Coral Sea" |
| Midway, 4 June 1942 | 6 Avengers and 4 B-26s, Midway | torpedoes, no hits | Wikipedia, "Martin B-26 Marauder" |
| The transports off Guadalcanal, 7 August 1942 | 27 G4Ms, Rabaul | bombs, with "no time to exchange" them; no hits | [Wk-4] |
| The same, 8 August | 26 G4Ms, Rabaul | torpedoes, one destroyer hit | [Wk-4] |
| Off the Shortlands, 6 October 1942 | 6 Beauforts, Milne Bay | torpedoes, no hits | Wikipedia, "No. 100 Squadron RAAF" |
| Rennell Island, 29 and 30 January 1943 | 32 from Rabaul, 11 from Kavieng | torpedoes; Chicago sunk | Wikipedia, "Battle of Rennell Island" |

[N77] USSBS Interrogation Nav No. 77, Captain Sonokawa. [Malt] Air Vice-Marshal Maltby's despatch. [Wk-PW], [Wk-4] Wikipedia, "Sinking of Prince of Wales and Repulse"
and "4th Air Group". [CN] *Early Raids in the Pacific Ocean* (Combat Narratives). Maltby has no torpedo facilities in Java in February 1942; the Dutch naval air
arm had no torpedo aircraft (*Proceedings*, 1950). The 22nd Bombardment Group's B-26s went for ships at Rabaul with bombs.

**The rule**

- **The stock** (`airfield.torpedoes` in `bases/`): how many torpedoes a field is kept supplied with, from a day. `recorded` is the most a recorded attack
  took out from there. Recorded: Saigon 61, Rabaul 12 from 7 May 1942, 26 from 8 August and 32 from 29 January 1943, Kota Bharu 7, Midway 10 from June 1942, Milne Bay 6 and then 8 until it gave them up in
  March 1943. Judgement, and marked `estimated`: Takao, Yokosuka and Kagoshima as many as Saigon, Singapore one to each Vildebeest (27), Pearl Harbor 24,
  Trincomalee 12, Guadalcanal 9 from 13 November 1942, Dutch Harbor 8. Kavieng's 11 are not entered: the general rule gives it more by then.
- **Any other field of a navy that sent torpedoes forward** (`ashore` in `airPractice/`, Japan alone) has 26 once held 70 days, counted from its capture or the war's
  opening. Rabaul had none after 28 days and some after 104; Kendari's bombers went out with bombs after 34. Seventy is judgement. Of
  the other navies nothing was found, so they have torpedoes ashore only where a field is entered.
- **A field taken from the enemy** has none for those 70 days, whatever it has on record.
- **Used and made up.** Torpedoes flown off are gone, those brought back are not, and the full stock is made up in 30 days (judgement).
- **The target** (`worthTorpedoes`): a force reported with a cruiser or better, or three merchantmen; or three ships or more of unknown type. Never destroyers and smaller alone.
  Every recorded attack fits; the threes are judgement.
- **The time**: two hours for a level bomber to have a torpedo on in place of the bombs it ordinarily carries. On 9 December 1941 the 22nd Air Flotilla had the report about 16:00
  while loading bombs, and was not ready till 18:00 [N77]. Where
  they would then arrive after dark, they go with bombs. The rest of the strike doesn't wait for them, but goes first, as the bombers did against Repulse. A torpedo plane (Vildebeest, Avenger, B5N)
  needs no longer than for any strike (judgement). Aircraft held ready at a field have
  torpedoes on where ships worth them have been reported in reach since the day before.
- **Who gets them**: the largest squadrons first, by sections of three; the rest of the strike goes with bombs, as at Force Z.

A strike of 85 from Saigon on Force Z, thirty times over: 8.6 torpedo hits (12.1 when all took torpedoes; 8 on the day). Repulse was sunk in 70% (80% before) and
Prince of Wales in 13% (27% before). Measured again on 24 December 2026, with another bench: 8.6 hits, Repulse sunk in 50% and Prince of Wales in 17%, the same before and after hits could fall
on the ends of a ship and throw a shaft (`doc/torpedo-damage-design.md`). Prince of Wales is left afloat after four hits as a rule: that is the damage model's, not the strike's.

**Bombs from height** needed no change: the attacks on ships at sea in `carrier-battles-record.md` make 4 hits by 225 aircraft where the model expects 4.6.

`STATE_FORMAT` is 50 (`FlightPart.arms`, `BaseState.torpedoesDrawn`).

## Into the wind (15 December 2026)

The user's call, 15 December 2026, of the options put ("option C"): a carrier launches and lands into the wind, a task
force has a standing order for it, and a force that can't or won't turn works its decks more slowly or not at all.
Code in `src/sim/air/wind.ts`; the order is `SetFlightOpsCourse` in `src/sim/command.ts`.

- **Wind over the deck** is the ship's speed and the wind's component along her heading: a headwind adds, a tailwind
  takes away, never below nothing. In action it is reckoned from her own course and speed; otherwise from her
  force's.
- **What a deck wants** (`DECK_WIND_KNOTS`, judgement, UNSURE): 25 knots to launch, 20 to land. They are asked for by
  class (`deckWindKnots`), so a class or navy can be given its own later.
- **The order**, per task force: "Turn into the wind for flight operations", Automatic or Hold course
  (`TaskForce.holdCourse`, unset for Automatic). Automatic is the default, for the player's forces and the staff's.
- **Automatic.** Each theatre tick, before task forces move (`turnIntoWind`, first in `theatre()` in
  `src/sim/step.ts`), a force whose carriers have a flight within two minutes of being warmed up (`TURN_BEFORE_SECONDS`,
  judgement; the whole ten minutes until 23 December 2026) or launching, or aircraft in the
  landing circle or landing, and haven't the wind they want on its ordered course and speed, turns onto the course
  into the wind (`windFrom`). It steams at the least speed that gives the wind wanted, never slower than it was
  going (and at least 5 knots, steerage way, judgement), and no faster than its slowest ship, or a tow, allows. The
  whole force turns together, its screen on station; at the theatre's scale a course change is made within the
  minute's tick, as every course change is. It holds that course until its decks have been clear for 2 minutes
  (`WIND_HOLD_SECONDS`, for the next flight of the cycle), then takes up its route and speed. The route is never
  changed while it runs (`TaskForce.intoWind` holds the course and speed in its place); coming back, it is routed
  round any land between it and its next waypoint (`rejoinRoute`), as after a fight. The fuel model burns for the
  speed it makes (`knotsMade` in `src/sim/logistics/fuel.ts`), as do a strike's chance of hitting it and the enemy's
  report of its speed.
- **Making good its advance** (23 December 2026, `advance.ts`; Claude's call). With aircraft of its own up, a force steams its
  route between turns faster than ordered, to be where it was ordered to be in the end. It keeps no reckoning of the ground
  lost (a field for it was tried on 23 December and made good no more: what is still lost goes in air actions, in keeping clear
  of the enemy and at the 25 knots): it goes by the share of its time its flights now up will hold it to the
  wind (70 seconds an aircraft and six minutes a flight, over four hours away), up to 60%, at no more than 25 knots or its slowest
  ship. The fuel, the enemy's report and a submarine's chance go by the speed it makes. One that holds its course, tows or is
  ordered 25 knots or more does not. So a force ordered 15 knots may be seen making 20. The five battles' forces lost from
  a tenth to more than all of their advance; now most make good nine tenths of it. The busiest, Task Force 17 on 7 May and 16 at Midway, still lose half
  or more. Some loss is right: on 24 August turns into the wind "considerably delayed our efforts to close the enemy".
- **Land to windward** (15 December 2026, after the merge with raids on bases showed a carrier off a coast that could
  never launch): a force wants clear water for ten minutes' steaming on the course it takes. Where land lies straight
  to windward it tries headings off the wind, 10 degrees at a time either side by turns, out to 70 degrees
  (`OFF_WIND_STEP_DEGREES`, `OFF_WIND_MAX_DEGREES`, judgement), each at the least whole-knot speed that makes the wind
  wanted on it (the wind's component along it being less), never slower than it was going, and as far as its slowest
  ship can. It takes the clear one that gives the most wind over the deck up to what is wanted, the nearest the wind
  among equals. Hemmed in with no ten minutes clear, it takes the best with clear water for the next minute's run.
  This is looked at again each tick, so a force already turned takes the next best course as it nears land, rather
  than ending its run; nothing ever steams onto land.
- **No turn** where the force already makes the wind on its course; where even on the best clear course it would not
  reach six tenths of what is wanted (it would turn for nothing); where no heading within 70 degrees of the wind has
  clear water; and where it holds its course. The "Why?" line says which: too little wind even into it at its best
  speed, or land to windward with no clear water near the wind, or the best clear course and the wind it gives.
- **Hold course**, and the same for a force in a surface engagement, being fuelled at sea (lying with an oiler force,
  slowed for its small ships to fuel, or oil passed in the last hour), out of fuel or waiting for oil, or lying in
  one of its side's ports, and for an Automatic force that can't reach the minimum: a deck works on the wind it
  has. At or above the minimum, the normal cycle; from 60% of it (`DECK_WIND_SLOW_SHARE`, judgement, UNSURE), each
  aircraft takes twice as long to launch and to land; below 60%, nothing launches and nothing lands. Aircraft in the
  landing circle wait, divert when their fuel runs low as for a deck that can't take them, and ditch when it is
  gone. Lifts, arming and warming up are not slowed: the wind bears only on the take-off and the landing.
- Only carriers' flight decks: catapults, airfields and seaplanes are as they were.
- **What the side sees.** "Turn into the wind" in "Air operations" for a task force with a carrier, with the wind over
  the deck under it and, where a deck is held up, a "Why?" line ("It has orders to hold its course for flight
  operations.", "It is in action...", "It is fuelling at sea...", "Land lies to windward, and there is no clear
  water within 70° of the wind.", "Land lies to windward: the best clear course, 310°, gives only 18 knots over the
  deck.", or the best speed into the wind and the little it gives); "Into the wind for flight operations" on the force's card while it runs, its speed tile showing the course
  and speed; and a line in the message log when it turns and when it takes up its route again (kind
  `flightOperations`, logged, not shown). A carrier force turns many times a day, so only a force's last turn and
  return are kept in the log, not to push out what matters more (the builder's call).
- `STATE_FORMAT` is 26.

## Raids on bases as they went in (15 December 2026)

Taken up on the user's order of 15 December 2026 from "Strikes drawn, the rest" (`doc/build-order.md`). Until now a
raid on a base was one step: the patrol, the base's fire and every bomb at the moment it arrived over it. Now a raid on
a base's airfield, its canal's locks or the ships in its harbour goes in as a strike on ships at sea does
(`src/sim/air/strike.ts`, `beginBaseAttack`; the arithmetic in `src/sim/air/attack.ts`, `runOnField`,
`runOnHarbour`):

- **The base's fighters meet it on the way in.** Once seen coming (`Flight.detected`, as "Raid warning" above) and
  within 25 miles of the base, the fighters over the base meet it there, all of them warned; a raid never seen is met
  as it begins its attack by 0.4 of them. The fight's arithmetic is unchanged; where, when and what each side lost are
  kept (`Flight.met`), the patrol coming out from over the base.
- **The attack.** Within three miles of the base the raid begins its attack and stays over it. Each squadron goes in
  by sections of three, each at its own moment (`RELEASE`, as at sea) and from its own bearing, the squadrons side by
  side. Over a field or a harbour every section comes from the way the raid came: dive bombers spread 20 degrees either
  side of it, level bombers along it. A torpedo bomber carries bombs and bombs from height: ships lying in harbour
  are bombed, not torpedoed, as they were when a raid was one step. A section's run is worked out when its moment
  comes, at what is there then, with the arithmetic of "Attacks" and "Raids on bases" above unchanged, split by
  section:
  - *On the field:* each section flies through the base's fire ("A base's guns" in `land.md`), then wrecks aircraft on the ground, from those
    still on it, and craters the field by the bombers left to it. The cap of 0.6 of a squadron is on each section.
    Whether the field's aircraft are dispersed (0.4) is settled as the raid's first bombs fall: by bombs before them,
    not by its own.
  - *Strafing:* the raid's fighters go down on the field in sections of three when none of the base's came up to meet
    them, from 200 seconds after the raid arrives, 20 seconds apart (judgement, UNSURE), and meet the base's light
    guns.
  - *The locks:* each section of bombers through the base's fire has its chance of hits on a gate or a lock wall; the
    hits shut the canal as the raid leaves.
  - *Guns, stores and troops* (22 December 2026): each section's bombs fall on what the raid was sent at (`land.md`, "Fire on
    a base"). A raid on the guns meets the whole base's fire; one on the enemy ashore at a base of its own meets none.
  - *Ships in harbour:* each section goes for a ship lying there by her worth, through her guns, a share of her
    neighbours' and a share of the base's, through the damage model; between runs their fires burn and their damage
    control works, as at sea.
  - *Merchantmen in harbour* (24 December 2026). Those lying in a port are only counts, of each class, and until this day no raid
    could touch them. As a raid on an enemy's ships begins its attack, one is named by lot for each two of its sections (a division of six
    to a ship, judgement), and gone for like any other; one not hurt is a count again when the raid has gone, one hurt when a yard has mended
    her. A merchantman whose crew has left her to her fires is lost where she lies once they are out: a yard used to take her in hand as good as whole
    after six hours, so that one hit by five bombs in port was saved and one hit by two at sea was not.
- **Claims** (judgement): a section on ships in harbour claims its hits, and 0.06 false bomb hits and 0.03 false
  torpedo hits for each of its aircraft that went in, whatever it carried, each rounded by chance for that section;
  what a raid claims is what its sections claim, so its total is the same as when the raid claimed 0.06 and 0.03 for
  each aircraft at once. A section on a field claims the aircraft it wrecked and four in ten more, as the raid did.
  Hits on the locks are claimed as they are.
- Once every section is through, or no ship is left afloat in the harbour, the raid turns for home and both sides'
  reports go out, worded as before.
- **What each side sees** (`src/sim/air/strikeView.ts`): the side that flew it sees each section's run, the fire it
  flew through, what it lost and what its crews claim (on a field, the aircraft they claim to have wrecked); the side
  raided sees the raid come in, its own fighters' fight with what they brought down, and each run at its base and
  ships with what they truly took. A raid over its base is in sight whether or not it was reported.
- The state's shape changed (a raid's attack kept with its base and what it went for, and its runs on a field), so
  `STATE_FORMAT` is 27 (26 was carriers turning into the wind) and older saves are refused.

On the four air benches, 200 seeds each against 200 before (`doc/verification.md`, "Raids on bases as they went
in"), every figure is within a seed's spread of what it was. On raids on Midway alone, a raid wrecks about an eighth
fewer aircraft on the ground than it did: the island's aircraft go on taking off in the minutes the raid takes, and
those in the air are not on the field.

Not built in it:

- The field is where the base is: a base has no position for its airfield apart from its harbour's, so the bombs
  fall about it (at Midway the strip on Eastern Island was a mile and a half east).

## Air operations: what is sent, lost and kept back (24 December 2026)

The user approved this section's four parts on 24 December 2026 ("Yes, please do that"): send what the target needs; lose
aircraft and crews in operations; put fighters over convoys; and find why bypassed fields still flew in force. The figures
and the ways of doing it are Claude's calls. Special attack is apart from it.

### What a target is worth sending

Until then a staff sent everything that reached at the one best report, again and again: some 25 to 35 aircraft at a lone
freighter or a small warship, from each field that heard of her. Now (`src/sim/air/effort.ts`, `staff.ts`):

- **Bombers for each ship** a strike would go for: 9 for a merchantman, a destroyer or anything smaller, 12 for a light cruiser, 18 for a heavy
  one, 36 for a battleship, all there are for a carrier. Ships in company that it isn't sent for count for half as much. Fewer than
  6 are never sent.
- **A carrier sends twice that**, and all she can at ships not made out, which may be carriers.
- **Fighters to go with them**: one to each bomber, two where the enemy has a carrier there or a field within 200 miles; never
  more than the share of the home's fighters that went before.
- **No second flight at what the first will deal with**: the bombers any home of the side has on their way are taken off the number,
  until they have been in. If the ship is still there she is struck again.
- **Not without fighters where fighters have been met.** Where a strike or a raid lost a third of its aircraft to fighters in the last 14 days,
  a field sends no more within 100 miles without a fighter to each bomber, and no more bombers than it has fighters for. It takes another
  target, or none. A force with a carrier in it is worth going for all the same, and a carrier's own strikes aren't held to it. The
  table has Japan's raids of 1943 on defended shipping going with 1.6 and 3.3 fighters to a bomber; the third, the 14 days and
  the 100 miles are judgement. Without the rule sixes of bombers went day after day to be shot down off Port Moresby.
- **A field's bombers tire.** Each has 4 sorties in hand and gets back so many a month (`src/data/airOperations/`): 2.1 for each on hand
  in 1942, 2.4 and 4.3 in the halves of 1943, 4.0 in 1944 and 5.5 in 1945. With none in hand a squadron flies no strike or raid of the
  staff's. Searches don't count: the figures are of sorties against the enemy.
- **But not with troopships coming ashore** (24 December 2026). Where a report has transports within 200 miles of one of the side's bases, and no
  base of their own nearer, every bomber that reaches them goes, rested or not, one strike after another, whatever else the field has out. They are owed the rest
  afterwards. On 14 November 1942 a convoy was found "about 150 miles from Guadalcanal", and the aircraft there "struck the
  transports continuously throughout the day": seven of eleven were sunk (Miller, *Guadalcanal: The First Offensive*, ch. 7). Until then 24 dive
  bombers and 29 B-17s, worn out on raids, stood on Guadalcanal while 14,200 men landed there from six transports, lying 50 miles off all
  the day before.
- The player's own orders are never cut. Their sorties count.

What was sent, from the sources opened:

| Target | Sent |
|---|---|
| Langley, seaplane tender, and two destroyers, 27 February 1942 | 16 bombers, 15 fighters |
| Pecos, oiler, 1 March 1942 | 18 dive bombers, then 18 (from carriers) |
| Koolama, coaster, 20 February 1942 | 1 flying boat |
| De Haven, destroyer, 1 February 1943 | 6 dive bombers |
| Armidale, corvette, 1 December 1942 | 14 bombers, then 13 aircraft |
| Mutsuki, destroyer, stopped by a transport, 25 August 1942 | 8 B-17 |
| Two destroyers, 28 July 1943 | 15 B-25 |
| Five destroyers, November 1942 | 7 B-17 |
| Myoko and Kumano, heavy cruisers, 14 September 1942 | 10 B-17 |
| Chicago and her force, 29 and 30 January 1943 | 32 torpedo bombers, then 11 |
| Convoy to Buna, July 1942 | 5 B-26, 7 A-24, 8 B-17 |
| Marblehead and Houston's force, 4 February 1942 | 60 bombers |
| Hermes and a destroyer, 9 April 1942 | 85 dive bombers, 9 fighters (from carriers) |
| Prince of Wales and Repulse, 10 December 1941 | 85 bombers |
| Shipping off Guadalcanal, 7 April 1943 | 67 dive bombers, 110 fighters |
| Shipping in Oro Bay, 11 April 1943 | 22 dive bombers, 72 fighters |

The American bombers' own staff would not have them sent at "small detachments of cruisers and destroyers at long range because
of the improbability of obtaining hits... except by employment of more planes than the target was worth", and put 18 to 20 at a
carrier; "only six formations went over their targets with more than six aircraft" from 31 July to 15 November 1942 (*The Army Air
Forces in World War II*, volume IV, chapter 3). The numbers by type are judgement from the table. So are the half for ships in company, the
carrier's double and the 4 sorties in hand, which is what Japan's bombers flew in the eight days of I-Go, April 1943. The monthly
figures are counted from the *Army Air Forces Statistical Digest*; Japan's 4.0 is judgement, for no count of its sorties was found.

### Losses in operations

Until then no aircraft was lost but to the enemy, for want of fuel, or landing on a carrier's deck in the dark. In the war more
went in crashes, in weather, lost and with failed engines: the Japanese Navy counted 10,370 lost in combat and 16,750 in operations. Now (`src/sim/air/wear.ts`; rates in
`src/data/airOperations/`):

| | Lost on a sortie, not to the enemy | Lost in a month, apart from sorties |
|---|---|---|
| Allied bombers | 0.25% to the end of 1943, then 0.32% | 4% of those on hand |
| Allied fighters | 0.07%, 0.25% in 1944, 0.32% in 1945 | 4% |
| Japanese | 0.25% | 4% |

- **Sourced:** the Allied rates, from the Far East Air Forces' sorties, losses by cause and aircraft on hand (*Army Air Forces Statistical
  Digest*). They cover the Navy's aircraft too, whose own statistics could not be opened. The 4% has some aircraft wrecked on the ground by
  the enemy in it, which the sources don't part.
- **Judgement:** Japan's rates are the American ones, for no count of its sorties was found. They come to about its Navy's recorded 6% a month in the first
  sixteen months.
- **Crews.** Green crews lose 2.5 times as many: the Japanese Navy's own losses in operations rose by 2.4 and 3.2 times in the
  two years after its new crews began to come half trained (its training units' losses are in that). Veterans 0.7 times (judgement).
- **Carrier, night, weather, distance** are not told apart in any source opened. Judgement: twice as many from a carrier; twice on a field in
  the dark; twice in rain, fog or under 3 miles' sight; and half of the risk grows with the hours out, against four. A search extract of the Navy's own statistics, which could not be opened, gives
  0.64% of its carriers' action sorties, about twice the Army's.
- **Crews that come back.** Of Allied aircraft shot down, 68% of fighters' crews and 55% of bombers' (the Digest), and 80% of a carrier's
  (Santa Cruz: 26 men lost with 81 aircraft). Of Japan's 26% (Santa Cruz: 148 men with 99 aircraft). Of aircraft lost to other causes 60% and 50%
  (judgement). Crews are not in aircraft wrecked on the ground or put over the side. Those who come back wait for new aircraft, and are not new crews when they get them.
- An aircraft lost on a search or a patrol is not reported. A strike's report says how many "were lost in accidents".

### Fighters over convoys

Until then a field's fighters went over a landing and over no other ships. Now, where the enemy's fields can reach a convoy (within some 420
miles of one the side believes in use) and it lies within three quarters of a field's fighters' radius, one field keeps a
patrol over it by day, a third of its ready fighters and no more than its air force sent (`fightersOver`, `src/data/airOperations/`; `coverWanted`, `staff.ts`):

| | Over troops, or stores for a base being fought for | Over any other convoy |
|---|---|---|
| Japan | 18 | 2 |
| Allies, 1942 | 8 | none |
| Allies, from January 1943 | 16 | 8 |

- **Sourced:** "some forty naval and sixty army planes operating on a definite schedule" for Japan's convoy to Lae, March 1943; "sometimes there were two planes,
  almost always one" over its ordinary convoys (Interrogation Nav 45). For the Allies one P-40 for the Houston's convoy off Darwin,
  February 1942; no cover for the boats off Buna, November 1942; sixteen fighters over Empress Augusta Bay, November 1943; and the order to the Allied air forces to
  "provide fighter cover for convoys and naval task forces".
- **Judgement:** 18 at a time out of those hundred, the Allies' 8s, and January 1943 as the date.
- A landing comes first and is covered as before, then troops, then other convoys, the nearest first.
- **Escort carriers.** Japan's went with its large convoys from 1944 (`logistics.md`). The Allies' were used off landings, and the staff
  sends them there already; none is recorded with a merchant convoy in the Pacific in the sources opened.

### Fields cut off

Traced in two June 1942 wars at April and October 1944, where Maloelap, Wotje, Rabaul and Truk, long passed by, had every squadron at full strength. What was found:

- **New aircraft came by magic.** Any base with stores was made up to strength each day, wherever it lay. Mended (`src/sim/air/ferry.ts`): new aircraft
  and crews start from a country's own ports and fly from field to field, 800 miles at most (Truk to Rabaul, which Japan flew, is 700), or go by sea where the
  danger from the enemy's fields is under 0.3 (some 420 miles from one). None is flown into a field where the enemy's aircraft within 300 miles are three times
  its own squadrons at full strength. A carrier is made up only in a port they reach. It holds for both sides. The numbers are judgement.
- **Squadrons broke into ones and twos.** Each scout or bomber that came down on another field became a squadron of its own, and each got an aircraft a day: 581 of the
  1,102 squadrons in one war had an establishment of two or fewer. Mended: aircraft join their own squadron's detachment where there is one, a small detachment is made
  up as slowly as its share of a squadron would be, and one with nothing left is dropped.
- **Nobody raided them.** A field's daily raid went for the nearest enemy airfield, out of action or not, so none went to those beyond: Maloelap was never bombed.
  Mended: it goes for the nearest its side believes in use, if enough of its bombers reach one.
- **Fuel is no fault here.** Truk still had 43,000 tons of stores and Rabaul 14,000 in October 1944, and a sortie takes half a ton to seven. A small atoll does run out
  (Wotje and Jaluit had none left).

Not mended, for each is larger than a fault:

- Every aircraft on hand is fit to fly, at a depot or on an atoll: there are no spares and no repair, only the wear above.
- No staff takes its airmen out of a field that is cut off, as Japan took its naval aircraft out of Rabaul in February 1944, nor moves squadrons up behind an advance: in October 1944
  the Allies still had 256 aircraft at Guadalcanal and 157 at Espiritu Santo.
- Japan stopped sending aircraft to Rabaul after the carrier raid on Truk of 16 and 17 February 1944 (Interrogation Nav 40), with the way still open. Here it goes on
  until the way is lost.

## Seaplanes, tenders and transfers (with step 3b)

- A seaplane carrier is a ship with her own floatplane squadron, flown off her catapults or hoisted out. A seaplane
  tender has none: lying in port (not in a task force at sea) she makes that base a seaplane base while she is
  there, so flying boats and floatplanes can be moved to an anchorage that has no seaplane station of its own (my
  call).
- A float fighter (the A6M2-N; `floats` in its data) works from the water like a floatplane and flies combat air
  patrol like a fighter (my call).
- "Transfer" in "Air operations" moves aircraft to another of the side's bases or to another ship of the task
  force: they arm for ten minutes, take off, and land at their new home as a squadron there. They go no further
  than 1.8 times their radius, and nowhere their type can't work from. A ship with catapults takes only her own.
  Sending aircraft from a base out to a carrier is in the simulation (`OrderTransfer`) but the panel doesn't offer
  it yet.
- A base's strip built during the war (`airfield.landFrom`) isn't there in a war that opens before that date: land
  aircraft can't use the base until it is built (step 8).

## Pilots and replacements (with step 9)

`src/sim/air/replacements.ts`. Every squadron has an establishment, the strength it began with, and losses are
made up from its side's output:

- Each side makes so many aircraft with crews a day for the theatre, by date: the Allies 6 a day in December 1941
  rising to 110 in 1945; Japan 6 rising to 22 in 1944 and falling to 16 in 1945. What is not wanted waits, up to
  30 days of it.
- Each day the emptiest squadrons are filled first, each by no more than a tenth of its establishment, and only
  where they can be reached ("Fields cut off" above): on a base of their own side that has supplies and no enemy ashore, or in a carrier
  lying in port. A carrier at sea is not made up.
- What a squadron is made up to goes with aircraft that are ordered to another base. A carrier's that only came down elsewhere, short of fuel with her
  deck shut or out of reach, leave it with her while she is afloat (24 December 2026): where they are they are made up to nothing, and in a port that replacements reach
  she has them back before any new ones. Until then it went with them for good, both sides alike: by July 1944 America's
  carriers had 27 and 38 dive bombers between them in two wars and over 700 Avengers, and 218 dive bombers stood at Espiritu Santo.
- New crews come at their side's standard for the date (Japan's falls to green from July 1943; the Allies' are
  trained throughout). A squadron that is more than half new crews drops to their experience, so a group that is
  thrown away comes back weaker.
- "Air operations" shows a squadron under strength as "9 of 18".

- Crews get better (the user's call, 6 December 2026: "let's do pilots and aircraft now"; the figures are the
  builder's). Green crews become trained after so many days together: 60 for the Allies, 90 for Japan and 180
  from 1944, when it had little fuel to train with. A day on which the squadron met the enemy (fought in the air,
  or attacked ships or a base) counts as five. Trained crews become veterans only by fighting: after eight such
  days. Replacements spread what a squadron has learnt over more crews, so one kept full of new crews gets there
  slowly, and one brought down to its new crews' standard starts again.
- "Air operations" shows a squadron under strength as "9 of 18", and its crews as "Green", "Trained" or "Veteran".

## Newer aircraft (6 December 2026)

The user's call ("we need new aircraft to become available over time"). A type's record names the types it took
over from (`replaces` in `src/data/aircraft/`), and a squadron flying one of those is given the newer type once it
is in service (`reequip` in `src/sim/air/replacements.ts`):

- It takes the newest type in service that follows its own, straight or through types between, in the same work.
  A carrier's squadron takes only what flies from a deck, so the Wildcats ashore go to the F4U-1 in February 1943
  and those afloat wait for the F6F-3 in August.
- Only where replacements can reach it, and with none of its aircraft out or being serviced.
- The aircraft come from the same output as replacements, after losses are made up, and only from what the side
  has beyond ten days of output, which is kept for losses. So a new type spreads through a side over months,
  the squadrons with the oldest aircraft first, and Japan's more slowly than the Allies'.
- The squadron is then out of the line for 14 days while it learns the type: "Ready" shows "Working up". Its side
  is told ("Squadron re-equipped", logged only as first installed).
- A carrier that comes out during the war brings the newest carrier types in service that day, as before.

Not in: escort carriers' own fighter, the FM-2. The B-29, the Ki-61 and the J2M follow no earlier type, and come
only with the units below that fly them.

## Air units that arrive (6 December 2026)

The user's call ("deal with the extra aircraft arriving issue"). `src/data/airUnits/` has a file for each air unit
that came into the theatre during the war: its name, type, strength, crews, base and day. `src/sim/air/arrivals.ts`
brings each in as a squadron at its base on its day, and its side is told ("Air unit arrived", logged only as
first installed).

- A unit waits where its side does not hold its base that day, the enemy is ashore there, or there is nowhere yet
  for its aircraft to work from, and comes in the first day it can. So the marines meant for Guadalcanal come
  when it is taken and its strip built, and the B-29s when the Marianas are, whenever that is in this war; a
  side that never takes the base never gets the unit (the builder's call).
- A unit whose day is on or before a war's opening is not brought in: it is among that scenario's opening groups.
  No unit in the data is a scenario's own squadron under the same name (a check): those moved, and did not arrive.
- From then on it is a squadron like any other: replacements keep it up to the strength it came with, it takes
  newer types, and "Transfer" moves it.
- 79 units: 46 of the Allies' (the marines and army air forces on Guadalcanal and up the Solomons, the Fifth Air
  Force's groups in New Guinea, the Aleutians, the central Pacific, the B-29 wings in India and the Marianas, the
  fighters on Iwo Jima and Okinawa, the RAF in Bengal) and 33 of Japan's (the navy's air groups sent to Rabaul and
  the Marshalls, the army's regiments in New Guinea, the First Air Fleet in the Marianas, the Philippines in 1944,
  and the home islands' interceptors).
- Not in: the 314th and 315th Bombardment Wings, since Guam has no land airfield in `bases/`; units flying types
  with no file (the Beaufighter, the A-20, the PB4Y, the Ki-45); and many more of both sides, the Japanese army's
  most of all. Every unit is from memory: UNSURE.

### Units made from others (22 December 2026)

Some units were made from others already in the war, or are the same unit under a later name: the 253rd Air Group from
the Kanoya group's fighters, the 851st from the Toko group. The optional field `formedFrom` names them, and no
aircraft are counted twice. The builder's calls:

- An earlier unit still at the base it opened or arrived at gives its aircraft up to the new one, up to the new
  one's strength. It keeps any left over, and any out on a flight.
- One the player or the staff has moved, one aboard ship, or one with the enemy ashore stays as it is, under its own
  name. The new unit comes with that many fewer, and not at all if none are left to bring.
- The message for the arrival says which units it took in, or why it does not come.
- Aircraft are counted by establishment, so the new unit comes at full strength whatever the earlier one had lost.

Formations of troops do the same with their men (`gather` in `src/sim/logistics/supply.ts`), counted by the men they
have left. One whose men are all in the war already, shipped elsewhere, does not come, and there is no message.

The rates, the days and every later type's figures are from memory: UNSURE, and listed in
`doc/data/sources.md`.

## Special attack (24 December 2026)

Aircraft flown into ships on purpose, by the design in `doc/kamikaze-design.md`, whose "As built" says where this differs and
what the user decided. Who may do it is data (`src/data/specialAttack/`, Japan's navy only); when is the state of the war
(`doc/ai.md`, "Special attack").

- **Ordering.** A part of a strike or of a raid on ships in harbour can be `special`, and the flight's `approach` high or low
  (`OrderStrike`, `OrderBaseAttack`). It is refused unless special attack is authorised, and for a type with neither a bomb, a
  recorded special load nor a piloted bomb.
- **Reach** (`specialReach`): four fifths of the type's range, since it needs petrol one way. Its escorts go only as far as their radius.
  A flight that finds nothing turns for home, and one past its petrol is lost in the sea.
- **Ships met on the way.** A special flight strikes the first ships it sees within reach of its course if they are worth it, which
  is what puts pickets in the way of raids.
- **The ship chosen.** Each is told off for one of those worth most. A crew that turns aside (`TURNS_ASIDE`: half of new ones, a quarter of trained, a tenth of veterans)
  takes the nearest instead, as every one does that fighters have been at.
- **The run** (`crash.ts`). Each aircraft is a section of its own, on its own bearing, coming down at 20 to 45 degrees from high or 5
  to 10 from low. There is no chance to hit. Its ship's guns, and her near neighbours', fire at it second by second for as long as it is in
  each class's reach, and the record's rounds for one aircraft stopped give what they are likely to do: the Philippines' rounds at first, and
  the better ones of 1945 from the 99th day after the side first met it (`gunnery` in `src/data/specialDefence/`). Ships share their fire among those
  coming at once. One stopped far out falls clear; one stopped close in may still come down on her. One not stopped comes down about its
  mark, spread by its speed (stiff controls), its crew, cloud and fighters on it, and by her turning. What it meets there, her deck, her side
  or the water, is geometry.
- **The helm.** A ship not conned turns her beam to one coming from high, and her bow or stern to one coming low.
- **The Ohka** (`pilotedBomb`). A G4M2e lets it go 8 miles off and turns for home; it is flown on at 502 knots by the same rules. The guns
  have it in reach for a few seconds. Its warhead's fuze needs armour, so it can go through a thin ship without bursting.
- **What it does to a ship** is in `doc/simulation/damage.md`, "Aircraft that crash into ships".
- **What each side is told.** The attacker counts what its escorts claim, which is more than struck; with no one left to come home it hears nothing
  (the escorts were there to "report on the results", Wikipedia, "Kamikaze"; off Okinawa 2 flights in 100 have none left).
  The attacked side is told its attackers were suicide aircraft, and the first time that they meant it, and never how
  Japan stands to it. Both sides' reports count them apart (`detect/afterAction.ts`): those who went in are not among the aircraft lost,
  and an aircraft flown into a ship is not a bomb hit, though it is reckoned as one towards holding her sunk.
- **The account** (`state.special.ledger`): sorties, expended, returned, struck, close aboard, shot down, claimed, and ships sunk within three
  days of being struck. The war's comparison carries it beside history's (2,550 sorties, 314 struck, 160 close aboard, 46 ships sunk, 3,912
  airmen); no screen shows it yet.
- **Fighters over his fields.** A cap flight can be ordered over an enemy base (`OrderBaseAttack`, `patrol`), for either side. It
  meets what forms up, lands or arrives there.
