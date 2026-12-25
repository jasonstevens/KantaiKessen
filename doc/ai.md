# The AI

Three layers, all acting through `command.ts` with only their own side's view. The enemy and the player's staff
are the same code.

- **Ship:** keeps station, picks targets, holds or opens fire by doctrine, combs torpedo tracks, zigzags against
  submarines, avoids collisions and grounding, falls out when crippled.
- **Task force:** carries out a mission (transit, patrol, intercept, bombard, escort, carrier operations, invasion
  cover, fast transport run, retire). Battle doctrine by navy and date: Japanese night torpedo attack before
  gunfire, US radar-laid gunnery in column, and so on. Decides when to break off.
- **Theatre:** keeps an estimate of enemy strength from contacts and losses, then scores operation templates
  (invade a base with covering and carrier forces, reinforce a garrison, raid a base, route convoys, deploy
  submarines, bring ships home for repair) against it by the target's value, distance, fuel and risk. Each side's
  priorities start from its historical aims on the start date (in December 1941: Japan's southern advance to
  Malaya, the Philippines, the Dutch East Indies, Wake, Guam and Rabaul, then a perimeter; the Allies hold, then
  counter-attack when strength allows) and move with events.

## The battle AI as built (step 6)

`src/sim/ai/battleAi.ts`. It reads the simulation's state directly for now, using only what the force's own ships
can see; it runs a task force that is the enemy's, or one of the player's set to "Fight on its own".

- **Ship:** keeps her station on the guide, chooses her target (`doc/simulation/gunnery.md`), fires when her
  force's guns are free, fires torpedoes when they bear inside half their range, and combs sighted tracks.
- **Task force:** closes the nearest enemy it sees, or its contact, until 1.2 times its preferred range, then turns
  broadside on and holds the range (opening again past 1.6 times). The preferred range is 60% of its guns' reach
  by day; at night 8,000 yards for the Allies and 5,000 for Japan.
- **Japanese night doctrine:** with torpedoes aboard, gunfire is held until the torpedoes have run 150 seconds,
  the force is fired on, or the range is under 5,000 yards.
- **Breaking off:** it retires, directly away at its best speed, when what it can still fight with (its ships'
  displacement, by the share of their turrets in action and with shells) is under half of what it sees against
  it, or nothing.
- **Land:** it turns away from land found up to three miles ahead; a ship closing her station looks only as far as
  it, and one combing tracks a minute ahead. A force on its route steers for its next waypoint while the way there
  is clear (`doc/simulation/engagements.md`, "Land").
- **Not built:** divisions, zigzagging and collision avoidance.

Added 5 December 2026, from the benches (`doc/verification.md`):

- A force weighs whether to stand by its own strength and that of the forces of its side within 40,000 yards that
  are standing too, so a destroyer squadron attacks battleships its own battle line is there to meet.
- A force breaking off fires its torpedoes as it turns away, where the enemy is inside half their run.

Added 12 December 2026, with the admirals (`doc/admirals.md`): the numbers above are the staff's standard doctrine.
A force under a flag officer takes his instead, made from his traits and the directive and standing orders the
player gave him: the share it retires below, by day and by night, the damage it retires after, and which enemy
ships its ships fire on first. The carriers' odds for seeking battle, the strike aircraft they go home under, and
the fuel margin a staff force turns for home with are his too. With no admiral, or one of the middle in every trait
under the default directive, nothing changes.

Added 22 December 2026, to bring the surface benches nearer their nights (`doc/verification.md`). The figures are
Claude's calls. Where they differ from the list above, these hold.

- **What a commander knows** is what his own ships can make out, a ship known only by her gun flashes counting for no
  more than 4,000 tons, and a contact out of sight by the types reported.
- **A night action goes to pieces.** A force's grip on it wears out in about 45 minutes with nothing going wrong,
  a third as fast until the enemy has once been within 9,000 yards,
  and sooner with ships out of touch of their guide, ships lost, the guide hit, or the enemy within 4,000 yards, and two
  and a half times as slowly with a radar plot. Then it breaks off. A bolder commander (one who retires at longer
  odds) bears up to 1.6 times as much, a cautious one 0.6. It doesn't know which of its ships are gone, so once the enemy
  has been within 9,000 yards it weighs the odds by those it went in with. It also lets the enemy go after eight minutes of seeing
  nothing of him. By day none of this applies.
- **Range.** By day it holds 75% of its guns' reach, from 10,000 to 26,000 yards. By night 8,000 yards for the Allies and
  5,000 for Japan, and with a radar plot aboard any of its ships 45% of its reach,
  between 10,000 and 12,000 yards. By night a force with ships larger than destroyers fights at 70% of its best speed.
- **Steady on.** It keeps its course while the enemy is within 45° of the beam and the range within 30% of what it wants,
  and otherwise alters only for 15° or more. Choosing a side, it prefers the smaller turn, then the enemy's way and its
  own route.
- **A destroyer attack.** Destroyers with torpedoes, with or without a light cruiser leading, go in to fire them (the
  Allies at 9,000 yards by day and 7,500 by night, Japan at 16,000 and 9,000), then turn away out of gun range, and
  come in again only when their tubes are reloaded. By night those with no reloads go home. Their torpedoes count for
  six times their guns by night, twice by day, in weighing whether to go in.
- **Torpedoes are kept for large ships** while one is in sight not much out of range. A destroyer in company with
  cruisers that has fired hers goes to their disengaged side.
- **Falling out.** A ship that can't make 60% of her force's speed, or has nothing left to fight with, leaves the line
  and steers clear by herself, the guide too: the next astern leads on. A ship ahead of her station eases to no less than
  60% of the guide's speed.
- **Drawing off by night** it holds its gunfire unless the enemy is within 5,000 yards, as the flashes give it away.

Added 21 December 2026 (`doc/admirals.md`): an aviator's carriers seek battle at shorter odds, stand off further and
keep fewer aircraft back; a carrier's strikes go for its admiral's objectives as his guns do; and a run to a base or a
covering force under an admiral who seeks night action is timed to arrive by night, under one who avoids it by day.

Added 22 December 2026 (`doc/admirals.md`, "Fleets"): a task force in a fleet takes its posture, risk and objectives from the
fleet's commander, its admiral's character still his own, and the other side's staff forms and commands fleets of its own.

## As built (step 7): the air staff

`src/sim/air/staff.ts` flies a side's air operations: standing and scrambled fighter patrols, morning searches,
a strike at the best contact report, and a base's daily raid on the nearest enemy airfield
(`doc/simulation/air.md` has the rules). It runs the other side always, the player's bases unless "Staff runs
air operations" is unticked, and the player's ships only when it is ticked. It plans nothing beyond the day: no
operations and no moving of squadrons.

Added 5 December 2026, from the benches and the headless wars:

- A scout holds a force she finds for up to four hours, or until her fuel sends her home, and does so on her
  homeward leg as on her way out.
- Added 22 December 2026 (`doc/simulation/air.md`, "Carrier battles"): a carrier's staff searches by its navy's
  practice, strikes only on a report with a course and speed, holds a deckload armed for ships while the enemy is near,
  sends it at a field its raid has left working when no ships are heard of, and passes over a force lying stopped for one
  under way.
- Added 24 December 2026, approved by the user that day ("Yes, please do that"; `doc/simulation/air.md`, "Air operations: what is
  sent, lost and kept back"): both sides' staffs send at ships what the target needs and not all that reaches, send no second
  flight at what the first will deal with, and rest a field's bombers. Where fighters have lately cut up a strike or a raid, a field sends no more without a fighter to each bomber. The player's own orders are never cut. Their fields put fighters over
  convoys the enemy's aircraft can reach, and their convoys wait for an escort as long as each navy's did.
- No strike is flown at submarines, and submarines dive as a raid comes in: it attacks only the one time in four
  it catches a boat on the surface, less often one that is warned (`doc/simulation/submarines.md`). Before, air strikes with torpedoes sank some 40 Allied boats in 200 days.

## As built (step 9): the theatre staff

`src/sim/ai/theatre.ts` is each side's staff. It runs the other side always, and the player's side where "Fleet
operations" is ticked under "Left to the staff" (it is not, as a war opens). It gives orders through what the
player has: it forms task forces from the ships, merchant ships and troops lying at a base, and each carries a
mission (`Mission` in `src/sim/unit/taskForce.ts`) that the clock carries on hour by hour.

- **Aims.** A side wants the bases it took in the war, each from 12 days before the day it fell in history
  (`owners` in `src/data/bases/`), the longest due first; and at once, any base of its own the enemy has taken
  that never fell in history. A base history saw it lose and never retake was passed by, and is no aim. So the
  plan starts from history and moves with events: a base that falls late is still wanted, and one the enemy
  takes out of turn is wanted back.
- **The staff's picture** (`src/sim/ai/estimate.ts`, `src/sim/detect/claims.ts`; the reasons and the sources in
  `theatre-staff-design.md`, 2.2 and 3.1). Each side has one, in the save (`state.estimates`), and its staff plans on
  it, right or wrong; no code of the staff's reads the enemy's side of the war.
  - *How many he has.* The enemy's list as the war opens and each new ship from 60 days after she joined (`listed`,
    from the data alone), less the claims standing. A claim is made at the moment of the action from what the men
    there saw: a ship seen to sink; one hit by enough claimed bombs and torpedoes (`SINKS`), true or false; one last
    seen burning or stopped by the ship that hit her; or one that vanished in the dark under fire, with hits enough
    believed on her (`src/sim/detect/battleClaims.ts`: near misses, other ships' hits and explosions as torpedoes fall due
    are taken for hits, the more the worse the target is seen; `theatre-staff-design.md`, 3.1). She is claimed once in an action, however many attacked her, and
    for the type she is, or the class heavier an aircraft reported her; met again later and not known for the same
    ship, she can be claimed again (24 December 2026, `playability-fixes.md`, group 3). A claim goes when she is identified again, when more of her type are seen than
    it leaves, or on the player's word. Merchant ships and auxiliaries are not counted.
  - *Where they are* (the heavy types): where a contact of the last 12 hours has them; the port nearest where one was
    last seen before that, if it was within 150 miles, else the sea where it was seen passing, until it is forgotten after three days; where a look of the last seven days counted them (below); where signals intelligence puts
    them; and the rest shared among his fleet bases and the ports he has been seen to use, each navy's among those its ships
    use (`src/sim/data/ports.ts`); none at one a dozen of the side's own bombers that can sink ships reach, while he has another.
    A port has as many of them as were seen to go in to it, for less each day until 60 days have gone; ships seen going there again on another
    day are taken for the same ones. The others are shared evenly among his fleet bases. So a force seen going into Nouméa is so
    many ships at Nouméa, and draws no others there; and one seen passing far out at sea is put in no port (23 December 2026;
    `verification.md`, "Harbour scouting, put right").
  - *What holds a base*: the formations the data has there on the day the war opened, men of a formation made from
    another counted once; 600 men a transport seen going in, the mean of the landings of the war read for it (1,000 until
    23 December 2026); and once the side's men are fighting there, a quarter of the way to the truth each day. What comes
    unseen is not counted. Transports counted at one base that go on to another are taken off the first, unless a landing was
    made there. A garrison with a road to an enemy's base learns what holds it by patrols, at the same quarter a day. The
    enemy ashore on a base of the side's own is judged as the first three have it.
  - *His fields in use*: those the scenario has aircraft at, by no known number, then those his raids are put down
    to (the nearest he could have flown from of those believed in use, else of any), each forgotten after 14 days without one.
    With each goes how many ship-killers (dive bombers, and any that drop torpedoes) have come from it and how far they
    reach, once some have, for as long.
  - The player sees it all in "Intelligence" and on a base's panel (`interface.md`).
- **Looking into harbours** (23 December 2026; `src/sim/intel/looks.ts` and `staffLooks.ts`; stage 1 of
  `intelligence-play-design.md`, which the user approved that day; how a look is flown and what it brings back is in
  `simulation/detection.md`). The same for both sides.
  - *What it does to the picture.* The base takes no share of the ships nobody has seen for seven days, but where cloud
    hid part of it. A contact older than the look is not put there. A film that shows more of a type than the claims
    leave strikes claims. The aircraft it counts stand for those on the fields. When every harbour has been
    looked into and ships are still missing, they are shared as before and marked "not found".
  - *What a plan rests on.* A plan held back says which placed ships count against it, on what ground and how old, and
    whether the staff would go if those only supposed to be there, or not seen for three days, were not.
  - *Whom the staff sends.* One aircraft to each base such a plan rests on, where the plan would then go and
    a squadron ashore reaches it, no more than once in three days for a base; and to each enemy field whose aircraft are
    believed to keep the carriers out of a stocked fleet base of the side's own, as the most it ever showed is believed until it is counted. The computer's staffs always; the player's where
    "Looks into harbours" is ticked, which it is not as a war opens. A carrier force come to raid a base where ships
    worth a battleship or more are thought to lie sends one of its own aircraft first: it strikes the ships if a quarter
    or more of what was expected is there and it is worth more than the aircraft ashore, else the field, and goes home if there is neither.
  - *Being looked at.* A side that finds the aircraft over its base is told, and for 14 days its staff weighs each day
    what staying would risk: the ships and aircraft there against the enemy's carriers it has seen, counted from the air or been given by signals
    where they could come within two days (1,000 miles, and 500 more for each day since), as if they stood 200 miles off at dawn. Carriers only
    supposed to be in some port count for nothing, so in 1942 a look at Truk frightens nobody. Where that says no, the heavy ships and what
    can go with them are to leave for the nearest port out of his reach, and none are sent back for 14 days. The computer's go the next
    day. The player's staff proposes it and stops the clock; they sail on Go, or the next day where fleet operations
    are left to the staff, unless held.
  - *Ships nobody has seen* count in full in a weighing for 14 days after any were last seen at that base (or from the war's start),
    then for less, down to a third at six weeks: they make a staff careful and cannot stop it for good
    (`theatre-staff-design.md`, 9.4).
  - The figures here are Claude's calls but for those the design gives.
- **Weighing** (`src/sim/ai/risk.ts`; the constants and where they come from in `theatre-staff-design.md`, 3.2). A
  landing, a carrier raid, a carrier attack, a force sent after a contact, ships or troops moved from port to port and
  empty troopships are weighed before anything sails, and the figures kept with the plan.
  What the force would meet is every group of the enemy's the staff places near enough to reach it, at 22 knots and
  with six hours to sail if in port, between its first being seen (a daylight hour within 350 miles of a field he uses,
  but no sooner than a day before it arrives: until then he can't tell where it is bound) and its leaving; his carriers
  count by the daylight there is, and so do the side's own aircraft ashore that can sink ships and reach the place. It goes if it is worth one and a half times that on a
  low risk order, as much on medium, two thirds on high; the order is its fleet's, and a step bolder where the side's
  men on the base starve or are losing. Warships spend two, five or eight hours of daylight in reach of a field in
  use: within 170 miles of any, and as far as its ship-killers go where some have been seen, where an hour counts for less the further
  off (0.54 at 400 miles). Hours under a dozen of the side's own fighters ashore don't count for a landing or a relief, wherever their
  radius reaches; warships by themselves have that cover only within 25 miles of the fighters' own field, for the air staff flies none over them at sea.
  For carriers, half their fighters stay and each stops one of the aircraft believed able to sink ships; an hour with fewer than a dozen left is covered,
  and those left count as his carriers' aircraft would (`theatre-staff-design.md`, 3.2, "Carriers off a base"). Transports spend no bare hour within 170 miles
  and beyond it no more than warships, but where a dozen of the side's own fighters reach the place, or carriers go with fighters
  enough; fewer than a dozen of his stop nobody. A landing held for want of cover from
  the air takes the carriers along, if that is enough, and fighters are moved up for it. One held for want of ships takes
  up to three covering forces, from as far as 2,000 miles if they can be there within 12 hours of it; if that is not
  enough, battleships and heavy cruisers are brought to the port nearest it.
- **The staff's plans** (`src/sim/ai/plans.ts`, `state.plans`). Each operation the staff holds or orders is a plan, with
  its reasons. The player reads them in "The staff's plans" and can rule on each (`RulePlan`): Hold stops it and turns
  what has sailed for home, unless its men are landing; Go has it done whatever the weighing says.
- **A contested base** (`src/sim/ai/contest.ts`, `stations.ts`; `state.contests`; the constants in
  `theatre-staff-design.md`, 3.4 to 3.6). A base is one for a side while men of both are on it, or it has a landing
  ordered for it, or enemy transports are seen making for it, or enemy ships have come to it on two of the last seven
  nights, or its men were thrown back from it in the last 60 days and it is still an aim; and for a fortnight after.
  - *Who holds the day there*: the enemy, where he is believed to use a field within 170 miles or to have carriers
    within 300; the side, where a dozen of its fighters reach it or its carriers are there.
  - *The station*: for one fought over ashore, or that is the side's own, the nearest harbour with 10,000 tons of oil
    out of his aircraft's reach is given two cruisers and four destroyers or more, enough to match the heaviest force
    of gunships he is thought to have within 700 miles, a group a day from the nearest ports; never more than six in
    ten of a navy's ships of a type away from its fleet bases, nor more than the port's oil would fill twice. They are
    kept for that base: no other call on the port takes them.
  - *The night* (`hourOfContest`, every hour). An enemy force reported within three hours, making for a base (within
    40 degrees of its course and 400 miles), is met there by the lightest ships that are its match, from a port they
    can come from in time (`barrier`); where his ships have come by night on two of the last seven, a force goes out
    at noon for four days, or for the one night where by day it would lie bare within reach of his ship-killers. Its way
    out and its run home are weighed by sea, the hours by day as far as his bombers are believed to reach; if staying till dawn leaves too many of
    them for the run home it leaves sooner, and if nothing helps it stays in port. Once done it runs for home at the speed it came at till clear of them. It steams a line across the way in, five miles off.
  - *By day where he holds the day*, a barrier or covering force is out of his aircraft's reach, 180 miles off. It goes
    in and comes out so as to spend no more daylight under them than its risk order allows, and one too slow for that
    (a battleship of 21 knots) stays out.
  - *A covering force* does the same by night, and by day lies 25 miles off where the day isn't his. It goes home two
    days after the last men are ashore, not after 16.
  - *Pulling out* (`pullsOut`; Claude's calls). A covering or barrier force goes home before its work is done when it
    has lost a third of the fighting worth it sailed with (a fifth on a low risk order, half on a high one), counting
    ships that can't make half their speed; or when, weighed again every six hours with all the side has there, it is
    worth less than two thirds of what it would want to be sent. One rule for both sides, on what the staff believes.
    The player is told why.
- **Runs** (`src/sim/ai/runs.ts`, mission `run`; design 3.7). Where the enemy holds the day at a base being fought for
  (his field within 170 miles, and none of the side's with a dozen fighters that near, nor its carriers), men and stores
  go in by night in destroyers and light cruisers, and transports don't go.
  - They sail from the *staging base*: the side's nearest within 600 miles with 2,000 tons of oil, out of his aircraft's
    reach (the Shortlands for Japan at Guadalcanal); else the station. Eight destroyers are sent and kept there.
  - Eight ships at most, the fastest; one in four carries nothing and screens. A destroyer takes 150 men and 30 tons,
    a light cruiser 300 and 60. One that takes stores leaves her torpedo reloads ashore. Both hold for the player's own
    forces of warships.
  - The run sails at the hour that has it there three hours after dusk, at 28 knots or two under its slowest ship's
    best (from Rabaul that is the night before, and the light at the hour it gets there is what counts), lies off up to three hours, never enters port, and goes back. One run a night to a base, weighed as any
    operation, and pulled out as a covering force is.
  - Met by the enemy within 30 miles two runs in turn, the next brings drums: stores thrown over the side at 12 knots, a
    fifth of which are found.
  - Men given up ashore are brought away the same way, unless the player has a force of their own taking them off. A first landing of 1,800 men or fewer that can't go by
    day goes in by runs, 800 at the least in the first.
- **Bombardments** (`src/sim/ai/bombardment.ts`, mission `bombard`; design 3.8; the firing is in
  `simulation/gunnery.md`). At local noon, for a base being fought for with an enemy field of 20 aircraft or more at it or
  within 170 miles that is not believed out, the staff sends heavy ships of 26 knots or more from within 1,300 miles, if
  men wait to go in, or ships of its own have been sunk by bombs near that field in the last week.
  - The fewest ships, heaviest first, whose rounds would keep the field out through the next day; or all there, if they
    would do it real harm. Never past another base's coast guns as heavy as their own that lie across the way in
    (`passesGuns`), which holds for a force sent to meet the enemy by night too. Screened, or not sent. Weighed as any operation, and pulled out as a covering force is.
  - It waits 200 miles off, goes in to be there three hours after dusk, and is out of his aircraft's reach at the speed it
    came in.
  - Up to two fast battleships are moved to the nearest harbour within 1,300 miles with 30,000 tons of oil for it.
  - Where the shelling is to put the field out for the day, a transport convoy sails from the staging base to be there at
    first light after. Three hours before, if the staff does not believe the field out until dusk, it turns back.
- **Troop moves** (`src/sim/ai/redeploy.ts`; design 3.9). Men are brought to the staging base from the nearest base that
  can spare them, a convoy a day, until there are as many as are wanted ashore. Then formations the side's own plan has
  at another of its bases twelve days from now (`stations` in the data) are taken there, as much of each as there are troopships for and the rest after, but in no ships a
  relief lacks. A move to a port nobody fights for is weighed on its way as it was when it sailed, to be safe once it is in, and
  needs the oil to get there and on to the nearest oil, not to come back; escorts are chosen with the oil for the way by
  sea (23 December 2026: until then the 33rd Division turned back off Shanghai for Bangkok day after day). One that
  took a base the plan never had it at stays to hold that base for 120 days from its being taken, or from the enemy's last
  landing on it (23 December 2026): the men who took Guadalcanal were being sent home a fortnight later. Two moves a day a
  side. The formations planned for an enemy base go first in the landing on it, from wherever they lie. None leaves a
  base with nobody in it, or one being fought for, and none goes to a base with the enemy ashore by its plan.
- **Squadrons forward** (`src/sim/ai/squadrons.ts`; design 3.10). Each day at 18:00 Greenwich time, before dawn from
  Rangoon to the Solomons, the staff wants 80 aircraft at an airfield of
  the side's own at or within 170 miles of a base being fought for, and 40 at one within 600 miles of an enemy harbour or
  of an airfield of his it believes in use, or as many as its fields have room for now, half of them fighters. The nearest squadrons at fields that matter less go,
  whole, or as many as there is room for, with the player's own transfer order: 1.8 times their radius in a day, by way of the side's other fields where
  it is further. Three start a day a side.
  - None goes to a strip out of use, with no supplies or men, or where the enemy ashore is believed the stronger:
    squadrons there fly out to the nearest field.
  - The nearest open field within 500 miles of a landing held for want of cover from the air is sent fighters that reach
    the place from there, up to 40.
  - A harbour behind the front keeps 12 fighters. Squadrons with aircraft out, floatplanes, those aboard ships and those at
    a base whose aircraft the player has taken stay where they are.
  - Flying boats follow the war forward (24 December 2026). A seaplane base within 600 miles of the enemy, with none of the side's boats
    within 350, is sent up to twelve, in one flight, from the nearest base with six or more to spare: a station at the front keeps
    twelve, and a harbour behind it six. One party starts a day a side. Until then the Catalinas of June 1942 were still at Midway, Pearl
    Harbor and Dutch Harbor in 1944.
  - An American naval fighter can't ferry the 557 miles from Espiritu Santo to Guadalcanal by this rule, though 24
    of Saratoga's did on 4 September 1942. No aircraft are brought to a field by ship, so a lagoon far out, like Majuro, gets only
    fighters that can fly there.
- **The fight ashore** (`src/sim/ai/ashore.ts`, and `simulation/land.md`). Before each day's fighting the staff has its
  men on a base attack or hold. They attack with half as many men again as they believe they face, and on the day they
  land whatever they believe; they break off when 12% of those the attack began with are lost (a quarter until 22 December 2026). Those who have
  held for three weeks with no supplies, at under a third of what they face, are given up (`takeOff`). A landing goes in
  again to a base where the side's men are ashore and too few. Wherever this page says a base with the enemy ashore, or
  being fought for, a beaten garrison that only holds out inland isn't meant (`simulation/land.md`, "Fire on a base"): the
  staff keeps men there to hunt it and sends the rest on.
- **Each day** (`dayOfTheatre`), in this order:
  - A force lying stopped at sea with nothing to do is brought in (for the player's side, only one they have handed
    over): to the nearest port with 10,000 tons of oil that is 800 miles from the enemy's airfields and 1,000 from his
    fleet bases, or that the side's own aircraft hold (as below, "Forward to the front"), else
    the nearest with the oil. Kiska, five miles off, is no place for a fleet; Saigon is.
  - Troopships are sent to the bases a landing would be staged from (those within 3,000 nautical miles of an
    aim that have men to spare), and to those a relief, builders or a planned move would come from, where there are too
    few to carry the men, from the nearest base with more than its own men want; two forces a day, for 15,000 men at a base at the
    most, counting the room of those on their way there already. A base with too few for its own men gives them up to one that comes before it. Three escorts or destroyers of the
    port they leave go with them, where they can be had, and stay where the men wait (24 December 2026: until then every empty troopship sailed
    alone, and only one force was ever on its way to a base). A cargo ship that takes men in her 'tween decks (the Liberty ship, the KPM steamer) carries them
    between the side's own ports and to no enemy beach, and isn't sent for a landing. Reliefs come first, then a
    formation planned for a landing, however far it lies; one due to move only when no relief lacks ships. They go only where
    nothing is thought able to meet them before they are in.
  - A base with the enemy ashore is sent men from the nearest base that can spare them ("relief force"), and one with a
    field to begin within three weeks and fewer than 500 men a party of builders, out of a division if there is nothing smaller. Both are
    weighed before they sail, and again every six hours until they are near; they turn back if it is no longer a go,
    for the hour they are now due and for the hour they sailed for: the hour alone, with nothing new believed of the enemy,
    turns none back (23 December 2026; a relief sailed for Guadalcanal every other day and turned back within 18 hours
    each time).
  - Landings are launched on what is due: no more than eight on at once (one going in by night counts from its first
    run) and three begun in a day. The staging
    base is the nearest with the troops and the lift; it sends two and a half times the estimate (at those
    odds a landing wins with few lost; at less it loses a third or more of its men), or, from its day in history on, as many as
    can be had between that and one and a half times, or one and a half times
    once the base is 30 days overdue, never fewer than 800 men, and before its day enough to hold the place too
    (`menToHold`: two men for three the enemy could bring back in a week, 3,334 at most, or more where he has brought more, below); the fewest formations that will do, and
    no division (10,000 men or more) the plan has for somewhere else within 120 days, unless the base is 30 days overdue or
    a road leads on from it to where the division is wanted (23 December 2026: until then the 55th and 33rd Divisions, due
    at Rangoon, went to Kota Bharu and Amoy); one that came to where it is before its day is wanted at the place after that (24 December 2026:
    the 33rd, at Bangkok on 7 January 1942 and due there on the 10th, was taken for Manila on the 8th); and
    keeps a quarter of its garrison or 800 men (a formation that can't go whole leaves them as a rear party; with
    too few ships for it, as many of it go as they carry, if that is enough).
    Where no one base has the men, several within 3,000 nautical miles of the target send what they can spare, if together that is enough,
    none of them more than 1,500 farther from it than the nearest of them (24 December 2026; it was those within 1,500); the forces sail the same
    day and arrive as their distances have it, each weighed by its own way there. Where that is not enough the plan says how many are
    wanted and how many there are; and while there are enough for the lesser odds, those men are kept from landings due later. One that would only be
    too long under his aircraft by day waits in port up to 18 hours, for the dark. Supplies for 45 days go with them. Up to six destroyers, four
    escorts and a light cruiser go as escort. Where the staging base has no warship, up to four destroyers and
    two escorts sail from the nearest port within 1,200 nautical miles that has them, as an "escort group",
    and join the landing force at sea when they come within 20 miles of it; they go home if it is gone or has
    turned back first. A landing force goes home once its men and stores are ashore,
    with the fight still on: transports don't lie off a beach under the enemy's aircraft. A covering force of battleships and cruisers comes from within
    1,000 nautical miles of the staging base (above, "A contested base"); a relief to a base with the enemy ashore has
    one too, and is weighed as a landing is. Where the landing wants 3,000 men or more,
    and the side's own fighters ashore don't hold the day, carriers from within 2,500 nautical miles raid the base from the day before
    it and cover it, for three days at most, and leave once the men are ashore; until then they wait 450 miles off. A smaller one takes no fleet
    carrier with it.
  - A fresh contact (seen within six hours, classified), not making for a base of the side's, within 600 nautical miles of a base is gone after by
    gunships there, if they are worth half as much again as it is reported to be; two such in a day. The lightest that
    are enough go: destroyers, then light cruisers, then heavy; battleships only after a contact thought to hold one or
    a carrier. Three ships at least go, two of them destroyers, or none. Escorts go after a submarine by a rule of their own (`doc/simulation/submarines.md`, "Hunting groups").
  - Builders are sent, one party a day. They go after the landings and sorties, with what ships are left (22 December 2026).
  - Every 14 days, carriers in port raid the enemy airfield nearest them where something is believed to be, standing
    170 nautical miles off for two days, if what is there is worth the risk. No force on station lies stopped: it steams up and down a 24-mile line. The Panama Canal's locks are weighed among them as an airfield four times
    nearer than they are, and raided from as far as 7,500 nautical miles rather than 2,500; the raid bombs the locks
    (`doc/simulation/canal.md`).
  - A raid is weighed by what the last one taught (`raidLearnt` in `src/sim/ai/estimate.ts`, 24 December 2026; both sides). The staff keeps, for each base
    its carriers have raided, what was believed there as they sailed, what the airmen claim to have destroyed, and the cost: aircraft lost, ships sunk, and half
    of what a ship brought home damaged is worth. It expects the same share of what is believed there now, and the dearest of the raids within 300 miles
    to cost as much again, both in full for 60 days and then for less day by day until they are forgotten after 120. The raid goes only if what it can expect is worth more than that and the aircraft ashore, and,
    at a base raided before, no less than a transport or seven aircraft. Where the last found nothing and a look since has counted heavy ships there, it goes by the look. None sails while the last is still out. The figures are judgement.
  - Merchantmen in harbour count too, for both sides (24 December 2026): what airmen raiding a base see in its harbour by day, unless cloud hides it, or a look's
    film shows, is kept by base (`merchants` in `src/sim/ai/estimate.ts`), for less day by day until it is forgotten after 20. It is worth to a raid what the
    ships are, and once a force has had a day at the field, or the ships are worth more than what is on it, its strikes go for the ships.
  - The enemy's fleet in harbour comes before any airfield (`raidHarbour` in `src/sim/ai/theatre.ts`, 23 December 2026), by the same rule for both sides: a port within
    2,500 miles where heavy ships worth a battleship or more are believed to lie, the most worth for how far off they are first. All the fleet and light
    carriers go of the port in reach that can send the most of them, with a whole group by their navy's practice at least; escort carriers are too slow for it. An aircraft looks first where one can reach, and the raid waits for it, the plan saying so; where none
    can, or the last sent came to nothing, it goes on what the staff believes, as the raid on Truk in February 1944 went on one flight's
    photographs. It is weighed as any raid is, with the ships there among those that may meet it, and looks again before it strikes.
  - After his harbours come his fields that keep carriers out of a stocked fleet base of the side's (`denying` in `src/sim/ai/carriers.ts`), and then the nearest.
  - The first raid comes 14 days after the war opens. Until 23 December 2026 none of these raids had ever been sent: the clock of the last one started at 0, which
    is 1970, and the war's time runs below it. Nor would they have struck. A carrier within reach of an enemy field holds every bomber armed for
    ships at sea, and the raid counted only those standing by. It now sends the held ones too (`strike`), and one of them to look (`raidTarget`).
- **Each hour** (`hourOfMissions`): a force makes for its place, does its work (lands, lies off, launches a strike
  once a day by daylight, chases), and comes home when it is done, when the base it was bound for has changed
  hands, or when a ship of it has only the fuel to get back. A force in action is fought by the battle AI and
  given no orders, but a landing force that has reached its beach lands under fire.
- **The screen.** No force sails with a carrier, battleship or heavy cruiser and no destroyer: two destroyers go for
  each heavy ship where the port has them, up to twelve, and with none the heavy ships stay in, and are sent some (below). Landings and
  covering forces leave the carriers in a port the destroyers they will want. Only carriers getting away from a base that is
  being landed on may go alone.
- **A screen for every heavy ship** (`dayOfScreens` in `src/sim/ai/stations.ts`, 23 December 2026). Heavy ships lying fit in a
  port with less than half the destroyers they want (two each, or for carriers as their navy has them) are sent some:
  up to eight in a force, two forces a day for a side, those with none first, from the nearest port with some over.
  A port keeps what its own heavy ships want and two more, gives no more than half of what is left, and none kept
  for a base being fought for; a navy's fleet bases keep two in five of its destroyers. Before, a battleship or a carrier alone in a port lay there for the rest of the war.
- **The fleet's oilers** (`dayOfOilers` in `src/sim/ai/stations.ts`, 23 December 2026). A port with fast carriers lying fit wants an oiler or a
  tanker for each group it can send. Where it lacks one the staff sends an oiler a day from the nearest port with some over, with two escorts
  if there are any. Before, no oiler ever followed the fleet: in the June wars ten carriers lay at Nouméa from April to September 1944
  while a dozen oilers lay at Pearl Harbor, for their destroyers could go to Truk but not back.
- **The first day.** The staff's day runs once as the war opens, so what is due on the opening day is ordered on it.
  Forces at sea then with orders on record carry them out (`mission` in the scenario's files): the landings at Aparri,
  Vigan, Guam, Legaspi and Makin. On the player's side they do so until the player takes command.
- **Fuel.** A ship goes on an operation only if she can steam out and back; where some of a force can't and the
  base has an oiler or a tanker and the oil, one goes with them loaded, and the force keeps to 14 knots. A force
  picks the fastest economical speed its fuel allows for the whole trip. One that still runs dry has an oiler
  sent out to it, by whichever staff runs the side's convoys: not to a submarine, not within 300 miles of an enemy
  port or of an airfield it believes he uses, not by a way his airfields make too dangerous for a merchant ship
  (`simulation/logistics.md`, "Routed by danger"), not within a week of the last one sent to it being sunk, and with an
  escort if the force lies more than 300 miles from any base of the side's or the danger on the way is 0.3 or more.
- **Fuel at sea (13 December 2026, `hourOfStaffFuel` in `src/sim/ai/theatre.ts`).** Each hour, for every force the
  side's AI or the player's staff runs (the enemy's all; the player's staff forces, and the opening's forces at sea
  while "Fleet operations" is left to the staff), a force that can't make its way with 15% in hand meets the
  nearest oiler force at sea through the "Rendezvous" order, going as fast as it can be sure of reaching the
  meeting; without one it slows to the fastest speed that makes its way (10 knots or more), else has an oiler
  sent from a base, else makes for the nearest base with oil it can reach. A ship running dry is decided at once,
  by the same rule for both sides (`staffChoice` in `src/sim/logistics/dryShip.ts`): fuel her, else tow her
  where the tower can reach oil, else leave her with an escort.
- **The player's side.** "Air units' moves" and "Troop moves" under "Left to the staff" hand over those two alone, and are
  off as a war opens. With "Fleet operations" ticked the staff uses any fit ship in port, any troops and any
  merchant ships, and tells the player each order ("Order from the staff"). In a task force's panel, "Mission"
  hands that one force to the staff ("Return to base", or "Intercept" a contact) whether or not the box is
  ticked, and "Take command" takes any staff force back. Giving a staff force a route or a patrol takes it back
  too.
- **The player's fleet and its aircraft go together (24 December 2026; `staffTakes` and `flownByStaff` in
  `src/sim/air/squadrons.ts`).** Whenever the staff takes a force of the player's, by "Fleet operations", by a mission or
  for want of fuel, it flies the force's aircraft, as it always did in forces it formed itself; an order that takes the force back gives
  its aircraft back, the patrol that is up left up. Aircraft the player leaves to the staff in a force of the player's own stay so.
- **Ships the game parts from a force (24 December 2026)** are marked as the opening's forces are (`TaskForce.opening`):
  those that get away from a port as it falls, those left by a disabled ship, those left waiting for oil. Where
  "Fleet operations" is the staff's, it takes them on the hour (`hourOfStaffFuel`); a question that stands about a disabled
  ship is the player's until its deadline. Where it isn't they are the player's, and the interface shows them awaiting
  orders. Before, they were the player's with no orders even when the staff had the fleet.
- **Turning for home (24 December 2026; `sailHome` in `src/sim/ai/theatre.ts`).** A force whose mission is over, and one the
  player tells to return to base, is under way for port as it is told. Before, it stopped where it was until the
  next hour's look at missions, a median of 60 minutes, off enemy bases among other places. One in an engagement in which
  no shot has been fired goes on home; before, it lay where it was. Both sides alike.
  Forces lying at sea, more than three miles from port and turned for home with no course, over 120 days with nobody
  playing (seed 1, before and after): 369 and 89 from December 1941, 166 and 38 from June 1942. Those left are sent home by
  another road (a run or a plan given up, a force lying idle, the day's moves between ports, a ship picked up disabled) and
  still get their course at the next hour.

Added 5 December 2026: a base the enemy has landed on keeps all its men for 120 days after, and no landing is
mounted from it. Before, the staff lifted the garrison of Guadalcanal back off it days after the landing, with
Japan's first counter-landing already made, to take Tulagi, and Japan walked back in (`doc/verification.md`,
"Headless wars as run"). Holding every newly taken base, in whole or by half, was tried first and stalled Japan's
opening, which goes down the Indies with the same detachments.

23 December 2026: it keeps as many as it would take to hold it against what the enemy is believed able to bring back from his bases
in reach, and may land the rest elsewhere. Small runs of men into Lingayen had held 20,000 there for months.

22 December 2026: a base newly taken holds its men for the 120 days too, as `doc/theatre-staff-design.md` (R5) has it.
What that did to the opening is in `doc/verification.md` ("The theatre staff, step by step").

24 December 2026: garrisons, and what a landing costs (`doc/verification.md`, "Islands that change hands"). The same rules for both sides:

- **A place won is held for as long as it could be lost** (`guardOf`). One the enemy held keeps the men `menToHold` reckons, with no
  end to it, once he has shown that he comes by sea: he has landed on or taken one of the side's bases within 1,440 miles
  (`comesBySea`). Japan had 43 men in the Gilberts until the raid on Makin in August 1942, and 1,500 within the month.
  So Japan's opening is not held back by it, and her islands are garrisoned from the autumn of 1942.
  - The men reckoned are 3,334 at most, or more where he has lately put more ashore on one of the side's bases near (`hasBrought`).
  - A relief or a run for a base being fought for may take half of them, but not from a place itself won in the last 120 days, nor from
    one within 100 miles of the fight, where he could land next. A landing may take none.
  - A formation the plan has for elsewhere leaves them behind, and goes on with the rest.
- **It is sent them** (`thinnest`). Each day one garrison sails, for the barest of the places that lack 500 or more, as builders do,
  and cargo ships with room for men are brought to where they wait (`ferryLift`). Before, nobody was ever sent as a garrison.
  It is supplied as any base with men is: sixty days of what they use, by convoys loaded for the room there will be. Those convoys leave
  the ships with room for men to the garrisons unless no other lies there (`shipsFor`).
- **A place lost longer ago than 120 days is taken back in strength to keep it, or not at all** (`landOn`). For Vella Lavella
  Japan's staff wanted two brigades or nothing.
- **What was lost there counts** (`troopshipsLostNear`). No landing or relief sails to a place where, within 300 miles and 120 days, as many of the
  side's troopships were sunk as it would sail in, three at the least; each counts for less the older it is.
- **Under his aircraft, troopships have an escort or stay in port.** Aircraft hold the day from twelve up, as in "Weighing".
- **Cover is one fighter for each two of his aircraft in reach**, those far off counting for what they can send so far; it was one for
  each four, however far (`COVER_FOR_EACH` in `risk.ts`).

25 December 2026: what the landings of 1944 waited for (`doc/verification.md`, "Landings that came late"). The same rules for both sides, and
Claude's calls but where a source is named:

- **Guns over a beach** (`src/sim/ai/gunfire.ts`). Where the enemy's coast guns cover every beach of a place, as far as they are known, no landing sails without a covering force
  (or carriers' escorts already there) that could silence them: ships whose main guns are heavier than his, with fire to spare for as much on each mounting as a bomber that bombs well brings (`couldSilence`).
  - The covering force goes in to three miles by day, or by night where he holds the day from the air, and fires at the guns before anything else (`mission.shelled`). It does so
    again after 20 hours if they have fired since.
  - The transports keep on until they are 20 miles outside the guns' reach and beat there until it has. After three days, or with no ship left that could do it, they go home.
  - In history: at Tarawa the battleships and cruisers fired before the landing, and "the coast defense guns on Betio were silent, the guns destroyed or their crews killed"
    (Stockman, *The Battle for Tarawa*); seven fast battleships shelled Saipan and Tinian two days before the landing there (Crowl, *Campaign in the Marianas*, ch. V).
- **Reserves** (`src/sim/ai/reserves.ts`). Each day, for the landings of the next 60 days in the order they are due, the men within 1,440 miles of each are counted, those for the
  earlier ones first. For the first that is short, men come from the nearest base beyond that has 800 or more to spare: one convoy a day, to the nearest port out of
  his aircraft's reach (an anchorage if there is no port). They go only in ships that carry men between ports and can't land them, the Liberty ship and the KPM steamer, so the
  troopships are left for the beach; such ships are sent for where the men have none. Japan's cargo ships carry none in the data, so for her this does nothing.
  - In history a division of Liberty ships was made up to bring the 106th Infantry to Saipan, for want of Navy transports; the 77th Division waited in Hawaii for Guam (Crowl, ch. III, XV).
- **Every way goes round his coast guns** (`clearOfGuns`; `doc/simulation/logistics.md`, "Routed by danger").
- **Empty troopships leave a port his aircraft reach by day**, though the way out is as long under them (`ferryGoes`): staying is no safer. Heavy ships believed near still hold them.
- **Heavy ships for a landing held for want of them** (`gatherHeavies`). Where no port near has 30,000 tons of oil, one with 10,000 gets the ships its oil would fill twice. A port in
  reach of his aircraft will do where the side's own hold the air there (`heldFromTheAir`), as it does for carriers. The oil they need is reckoned for the way there, not there and back.
- **Escort carriers** are brought up from the rear, up to four, to a port 300 to 1,500 miles from a landing held for want of cover (`gatherEscortCarriers`). Eight of them were lent for
  Hollandia (Smith, *The Approach to the Philippines*, ch. II), and three went to Kwajalein (Crowl and Love, ch. XI).
- **Ships and cover are brought up while the men are.** A landing that waits for men is weighed as if it had them, and what it would lack is sent for.
- **Stations are at sea** (`standOff`). A force stands so far off a base towards its own port; where that point is land it takes the nearest sea to either side at the same
  distance. Biak from Port Moresby had been a point in the hills of New Guinea, and carriers sent to it stayed in harbour.
- **What was weighed is what sails** (`launch`). The carriers a landing or relief is weighed with are reckoned from the destroyers its own escort leaves in port, and are formed before
  the covering force.

### Overland

Built 23 December 2026 (`src/sim/ai/overland.ts`; `overland-design.md`, 4.11; Claude's calls but where it says the user's).
Each day before its ships are given anything to do, where a side's "Troop moves" are the staff's:

- **It falls back on prepared works** (Bataan) with a whole garrison worth less than one and a half times the strongest enemy it
  believes at hand: ashore there or next door, or holding a place next door he has taken.
- **It marches** on an aim a road leads to with one and a half times what it believes is there, no sooner than twelve days
  before history's day less the march. With an army there already half is enough, and a beaten enemy is followed at once
  whatever the odds. It leaves what the base behind needs, never under 500 men, and
  sends a party out of a formation worth more than twice what is wanted, unless the plan has that formation there or beyond.
- **It brings men up:** formations the plan has for the place or beyond it first, by road from the bases behind, or by sea to
  the port behind the army up to 45 days ahead of their day. One already at a base behind marches up to the army within those
  45 days whether or not more men are wanted there yet, and goes on with it, and leaves 500 if nobody else would hold the place. One wanted elsewhere within 120 days isn't taken.
- **It sends men by road to a fight** at the next base, before ships are asked for, from what isn't needed against the enemy
  at other roads.
- **It strips no base for a lesser one** (23 December 2026). Asked for men for a place that counts for less in the score, by its
  port, a base keeps enough against every enemy with a road to it, those at that place among them, and against what he
  could land on it. Until then Singapore gave its divisions to Port Swettenham and Kuantan and fell to a landing.
- **It lands nowhere an army of its own is marching.**
- **It retreats by no date** (the user's yes, 23 December 2026). No plan takes a formation off a base the enemy is marching
  on, or that has a road to one he has taken or is fighting for. It goes when it is beaten, or on its works. Other moves go by road where that takes
  under 20 days.
- Each is a plan in "The staff's plans". "Hold" halts an army already on the road, and letting go sends it on.

### Typhoons

Added 13 December 2026 (`src/sim/ai/weatherAvoid.ts`). Each hour the staff looks a day ahead, every two hours along
the way, at each force it runs and each tropical storm, both held at their present course and speed. Where a force
would come within 120 nmi of a storm's gales (and never nearer than 270 nmi of its eye), the staff turns it away: it
tries courses away from the storm, 40° and 80° either side, to a point about 200 nmi beyond that, by sea, scores
each by how close it would still pass and favours the storm's navigable semicircle (its left in the north, right in
the south), and sends the force there and then on to where it was going. On the player's side, a force the staff
runs that is turned away is told ("turned away from a typhoon in its path."), but not for a ship of the home islands' trade. A force already turned away is steered afresh
every third hour (hourly until 23 December 2026, when it was half the time a war with a storm took).

Convoys, both sides' and the trade's, put into port instead (23 December 2026; Claude's rule). One that would be
turned away makes for the nearest harbour or fleet base of its side's that is within a day's sail, that it can reach
without meeting the storm's gales. It lies there, sheltered as ships in port are, and looks every third hour whether
it could sail for two days without coming near a storm; then it goes on by the safest way. With no such port it is
turned away as a warship is. Before, ships in the East China Sea were steered round and round the storms of September:
some bound from Shanghai to Moji were found off the Philippines, others out of fuel in the Sea of Japan, and 230 were
at sea at once.

Forces the player commands are the player's to keep clear: the messages warn of each storm.

### Damaged ships sent on

`src/sim/ai/sendOn.ts`, every three hours, for each side whose operations the staff runs (24 December 2026). The same rule for both; the figures are Claude's calls.

- **How it sees a port of its own.** *Likely to fall*: the enemy it believes ashore there, or next to it by road, is worth its garrison or more. *Under his aircraft*: a
  dozen or more are believed in reach (`underHisAir`) with too few fighters of its own over it. Otherwise under no threat.
- **Who is patched** (`doc/simulation/logistics.md`, "Patched for passage"). From a port under no threat, a ship that would be fit at least 14 days sooner, and a third sooner, by
  going on, passage and all. From one under his aircraft, any whose patch would spare her five days there. From one likely to fall, all that can be moved, those in refit among them.
- **Where to.** The port that would have her fit soonest, of those within her oil that are no anchorage and under neither threat; from a port likely to fall, failing those, one under his aircraft. The way there is weighed as any passage is
  (`weighPassage`), at the fleet's risk order. From under his aircraft it is a step bolder, and hours in their reach on the way count against going only where they are more than she would
  lie in it, mending: weighed as any passage is, nothing ever left such a port. From a port likely to fall she goes whatever it says, if there is a way.
- **With whom.** A destroyer or escort, two for a heavy ship, of those the port has over two (a carrier or battleship has the last two as well, and waits in port where there is none; 26 December 2026); from a port likely to fall, whatever there is. One that can't steam goes only
  with a ship to tow her, and no further than 1,800 miles. From a threatened port they sail as it gets dark.
- **Sound ships leave** a port likely to fall, all but submarines, for the nearest that isn't.
- One that has waited five days with no way it would risk goes back to the yard.
- **A carrier force on its way home** strikes only at carriers, and at ships within 150 miles, which could come up with it (`boundHome` in `src/sim/air/staff.ts`). Nagumo had
  done what he came for off Pearl Harbor, and turned away for fear of what might be left to strike him.

### Carriers keep clear

Added 23 December 2026 (`src/sim/ai/keepClear.ts`). Until then a carrier force was steered only by the carriers it
hunted, held its course at any other enemy, and once within 50 nautical miles closed and fought with its cruisers' guns
wherever the odds in tons allowed. Carrier commanders did the opposite. Spruance stood east on the night of 4 June
1942: "I did not feel justified in risking a night encounter with possibly superior enemy forces" (Combat Narrative of
Midway). Fletcher put aside a surface attack on the night of 7 May and again on the afternoon of the 8th (Combat
Narrative of the Coral Sea). Nagumo turned north at Santa Cruz "to open range" (combinedfleet.com, Shokaku's record).
The Americans drew off south on the evening of 24 August while two Japanese surface forces came after them (Wikipedia,
"Battle of the Eastern Solomons"). The rule is both sides', in any battle:

- **Before they meet.** A force with a carrier that fights on its own (the staff's, and the player's where the staff
  runs it) looks an hour ahead each five minutes. If an enemy it knows of would then be within 100 nautical miles, it
  takes the smallest turn from its way that keeps that distance, or the one that keeps most of it; within 75 it goes at
  its best speed. Its route waits, as it does for the wind, and the force's card says why. The distance is judgement: a
  gun action opens at 50, and the other 50 are an hour and three quarters at 30 knots.
- **What it keeps from.** A contact seen in the last six hours with battleships, cruisers or destroyers in it, or whose
  ships were not made out. Merchant ships alone are no danger.
- **In a gun action** a force with a carrier not abandoned draws off, whatever the odds.
- **Not** where it is bound to others or to a place: a landing, a convoy, an escort, troops or oil being carried.

### Carrier battles

Both navies sought the other's carriers: Japan to destroy them, the Americans to meet each advance with theirs.
The staff does so each day, after its landings and intercepts (`src/sim/ai/carriers.ts`). Only fleet and light
carriers with aircraft aboard count; escort carriers ferry and escort.

- **Massing carriers** (`src/sim/ai/massing.ts`, 23 December 2026). How many go is the navy's practice on the day
  (`src/data/carrierPractice/`, from the record): so many to a group, so many together, and the destroyers a group has.
  Japan's: six in one force, then from July 1942 four in groups of three, and from March 1944 nine in three; the American:
  three in groups of two, from November 1943 eleven in groups of three, from June 1944 fifteen in groups of four. First, before nearer ones, come the fields whose aircraft keep the carriers out of a
    stocked fleet base of the side's own (23 December 2026): Maloelap and Mili, with the fleet's oil at Majuro.
  - A group has the largest carriers dealt out evenly, two heavy cruisers, a light cruiser and its destroyers. Where the
    port has too few for all, each has its share; with none, none goes. Each group is a task force with its own orders.
  - A raid or a landing's cover is weighed with one group. That goes alone where it is worth twice what it is believed it
    may meet; otherwise all go that may, and it is weighed again with them.
  - All the groups in the nearest port with carriers go; for a landing, those of further ports too, if they can be off it as soon as it is.
  - Groups within 60 miles of each other are weighed together when they are asked to seek battle, and so are those raiding one base.
  - Their fighters cover what goes with them on the way there as well as off the beach, where they would leave fewer
    than a dozen of his ship-killers unstopped. Until then a landing with carriers was held for want of fighters on the way.
- **Not alone far forward, nor where a submarine has just struck** (`fitForward` and `standClear` in `src/sim/ai/massing.ts`, 23 December 2026; both sides).
  - A force has no fewer than six destroyers however few its carriers, where the port has them, and raids, covers a landing or goes after a contact with no fewer (24 December 2026; it was four). With too few for all, the first groups
    have whole screens and the rest stay. The record: a force round one carrier had seven, seven, six and ten destroyers in the raids of February 1942, and Yorktown four with her in the Gilberts (`src/data/carrierPractice/unitedStates-1941.json`). A passage is still made with four.
  - Carriers sail against the enemy with the screen a passage wants: half of it for a whole group, all of it for fewer. Fewer than a group go no more
    than 1,000 miles from their port on a raid, to cover a landing or after a contact. To a landing on one of the side's own bases they still go from any distance.
  - For 15 days a staff remembers where a submarine torpedoed one of its heavy ships. Carriers don't stand within 100 miles of there: they stand off the
    base 45 or 90 degrees round to either side, and where all of that is as bad they don't go, or go home. Those already on station move at once.
- **After carriers that are sighted** ("hunt"). A contact classified or better, reported in the last 12 hours,
  with carriers in it, has carriers sent after it: first a carrier force already at sea on a raid or standing
  off a base, then the carriers of the nearest base within 1,200 nautical miles (two and a half days'
  steaming: from further they arrived to find nothing and lay for days in the enemy's waters), in groups (below).
  - It goes only with at least half the carriers reported, a fleet carrier counting 1, a light carrier a half
    and an escort carrier 0.3. Nimitz sent three against four at Midway. A report can be wrong: an oiler taken
    for a carrier is hunted as one.
  - A carrier force at sea that will not fight carriers reported within 400 miles of it turns for home.
  - The force closes to four fifths of its shortest-legged strike aircraft's radius (no nearer than 120 miles,
    no further than 220) on its own side of the quarry, and keeps there; the air staff searches and strikes.
  - It goes home when the contact has not been seen for 48 hours, after eight days, when its fuel says so, or
    when it has fewer than 12 strike aircraft left.
- **Against a landing.** A base of the side's with the enemy ashore, or with three or more transports sighted
  within 400 miles of it, has the carriers of the nearest base within 1,500 miles sent to stand 150 miles off
  it on the side towards their home, for six days from when they get there. They don't go against carriers they would not seek battle
  with (those reported within 600 miles of the base in the last 72 hours), nor where that station is
  within 300 miles of an enemy airfield the staff believes in use (its picture, above; an empty strip is no danger). Carriers sighted meanwhile are hunted as above, and the force goes home
  once the base is lost.
  - Carriers lying in the base itself put to sea: they stand off it towards the nearest port they can fall back
    on (not an anchorage, not under attack, 800 miles clear of his airfields, 300 or more from the base), and
    where they would not fight they go straight there. Before, a carrier in a port that fell was scuttled in it.
  - Once the base has been bombed from the air in the last 36 hours, his carriers are within their aircraft's
    reach of it, and the force closes to 40 miles off it to find them.
  - **With warning** (below) the landing is met before it is sighted: every port's carriers within 4,500 miles
    go, as Nimitz brought his back across the ocean for Midway; they fall back on the fleet base nearest the
    place, and wait there as long as the warning holds (20 days).
- **Forward to the front.** Carriers lying in the rear are moved to a port by a front. A front is what has
  happened within 1,600 miles in the last 60 days: a base changing hands, an aim of the side's falling due
  (within 30 days), the enemy ashore on one of its bases (counting three), each for less the further off (a
  quarter at the edge). A port is by a front with a score of 1 or more (capped at 3, so one busy front is not
  worth leaving another for), oil for the ships, no enemy airfield with aircraft within 800 miles and none of his
  fleet bases within 1,000, and no base lately lost within 900. A base that has grown (Majuro, Manus) lies near the enemy by its nature, and is safe too where
  the side's own aircraft hold the air: more of them within 200 miles than his ship-killers believed within reach; a base lost that the side means to take back now
  then doesn't count, and only those of his fleet bases that the staff places heavy ships at do. Each group goes to the port it can reach that is worth most to it, the score divided by 1,000 miles plus
  the distance, and stays while its own port is worth seven tenths of that.
  Where landings are held for want of ships or aircraft, a port with none of them within 2,500 miles counts three tenths, and a group does not stay at one while
  another has them; and a port is taken for choice where its oil would fill half the tanks of the carriers there and coming. A port more than 4,500 miles off is
  reached by way of the nearest fleet base. They go together, a group or more with at least half its screen; fewer than a group
  only with all of theirs. Those short of one wait for the destroyers they are sent. A passage of more than 800 miles is by a point off the usual way, up to 15% of its length to
  either side by lot, where that is no more dangerous. A base that has grown and is near what the side means to take next comes before any other:
  each landing held for want of ships or aircraft, or with none held each aim due within 30 days, counts one, less for the further off and nothing at 1,200 miles, and carriers go up to the base with the most, a fleet base before a harbour, when that is 0.15 or more (one aim 1,000 miles off)
  and twice what their own port has, if it is as safe and has the oil (23 December 2026). Carriers are kept at no anchorage: none has the oil. One that has become
  a base for the fleet (`simulation/logistics.md`, "Bases that grow") is a port like any other once its convoys have been in: Majuro, Eniwetok, Manus, Ulithi, Tawi-Tawi, Lingga. Each navy keeps to its own command's ports: the American carriers
  to American, Australian and New Zealand ones, the British to British, Dutch, Australian and New Zealand ones.
- The staff's own large landings still take carriers with them (above), and so does each raid.
- **Drawing out the carriers** (`drawOut` in `src/sim/ai/theatre.ts`; the user, of what was wanted: "the
  Japanese staff choosing an objective the Americans must defend, sending its carriers and a landing against
  it, and the Allied staff deciding whether to meet it"). Japan's staff mounts a landing with its carriers to
  bring the American carriers to battle, as Midway was meant to.
  - Not before 15 April 1942 (the first advance was done; the Port Moresby and Midway operations were of May
    and June), not within 75 days of the last one, only with three fleet carriers fit in port with aircraft,
    and only while an Allied fleet carrier is afloat.
  - The objective is an Allied base with an airfield, not itself a fleet base, within 1,300 miles of an
    American fleet base and 2,500 of a port the carriers lie in; of those, the one nearest the fleet base
    (counting half its distance from the carriers) that a landing can be mounted against. From Kwajalein or
    Truk that is Midway or Johnston Island.
  - The landing goes as any other, at two and a half men to one. The carriers in reach, as many as the navy sends together, go as a raid on the base,
    170 miles off it, for 12 days from when they arrive or until it falls, and turn on any carriers sighted.
  - **Warning.** The Allies' codebreakers have it seven times in ten from 1 April 1942 (the Japanese naval
    code was being read in part from that spring), two in ten before. With it the Allies are told ("Signals
    intelligence", a message of its own kind) and their carriers go to meet it (above); without, they learn of
    it when the transports are sighted.
  - The numbers here are the builder's: the dates, the chances, the distances and the count of carriers.

Every rate above is this project's call, not a recorded figure.

What the two staffs do with a war against each other is in `doc/verification.md`.

## Kamikaze attacks (24 December 2026)

The rules of the flights are in `doc/simulation/air.md`, "Kamikaze attacks". The numbers here are judgement unless a source is given beside
them in the code or in `doc/kamikaze-design.md`.

- **Whether Japan has come to it** (`air/special.ts`, once a day). Three things on the same day: of at least 150 aircraft sent against forces with a
  carrier in some 180 days that ended within the last year, half did not come back; four in ten of its fighters and bombers are in
  squadrons of new crews (both the user's, 25 December 2026); and the enemy is ashore at, or has taken, a base inside the line (`specialAttack/`: the Philippines, Formosa, the
  Ryukyus, the home islands, the Bonins, the Kuriles). No date is read.
- **Who decides.** The staff's Japan authorises it the same day. A player who is Japan is told of the proposal with its three figures and nothing
  is formed until they answer (`SetSpecialAttack`); refusing costs nothing, and the staff may ask again after 30 days and only for another
  landing. It can be authorised or withdrawn later. `scripts/specialWatch.ts` measures how near a war comes to it, by this rule and by other ways of
  counting; it changes nothing.
- **Single flights** (`air/specialStaff.ts`). Its squadrons of new crews are kept for it. A field sends up to five, the oldest type that
  reaches first, with the best fighters it has as escort, a quarter of an hour apart, by day; and no more than two flights a day at a force with no
  carrier or transport known in it. None goes at a force that already has as many bombers on the way to it as it needs
  (`doc/simulation/air.md`, "What a target is worth sending"), the ordinary strikes and these counted together. Trained crews go on striking in the ordinary way.
- **Massed raids.** Where 60 or more are based in reach of a landing inside the line they are kept for the ships off it, and go together
  when 60 are ready, or after ten days with fewer; meanwhile single flights go only at carriers within 150 miles. A raid lasts six hours. Each flight
  has one of the forces lately reported off the landing by lot, by how many ships it has.
- **The other side's answers** (`air/specialDefence.ts`, `ai/pickets.ts`; `src/data/specialDefence/`) count from the day its own ships were
  first struck or closely missed. At once: a larger share of its fighters on patrol, at 20,000 feet, a quarter of them kept low. After 50 days: half on
  patrol, half of a carrier's fighters over the enemy's fields that threaten its ships, and four destroyers 50 miles out from each
  carrier force that has eight. After 99 days: guns served as well as in 1945. After 150 days: pairs of destroyers on up to fifteen stations round a landing, where there are the ships.
- **Pickets** steam up and down on their stations, go home when the threat is gone, and rejoin a carrier force that goes out of its reach.
- **Explosive boats** go only where kamikaze attacks are authorised (`doc/simulation/logistics.md`).
