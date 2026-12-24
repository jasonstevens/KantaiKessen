# Land, bases and invasions

- Each base has an owner, a garrison strength, stores, coastal guns and anti-aircraft guns.
- Ground units are named historical formations with a strength, available by date. An invasion is a transport task
  force landing them over hours under whatever fire the defenders can bring; the fight ashore is resolved daily
  from strengths, supply, and air and naval support. The game doesn't model ground manoeuvre, but for armies that march
  from one base to the next ("By road" below).
- A captured base changes owner. Airfield sites (data) can be built up over time by the holder, as Henderson Field
  was.

## As built (step 8)

Code in `src/sim/land/invasion.ts`; the order is `Land`. Every rate is a judgement (my call).

- **Garrisons** are the formations of `groundUnits/` at their stations on the day, each a count of men. They can be
  embarked whole in transports and landed anywhere. One made from others takes in the men of those
  still where the war had them (`formedFrom`; "Units made from others" in `air.md`).
- **A landing** is ordered from a task force with troops aboard lying within 10 nautical miles of an enemy base.
  Each hour 600 men and 150 tons of supplies go ashore, more with landing craft in company; against a garrison up
  to 15% of a wave is lost on the way in. A base with no garrison falls to the first wave. Reefs, and what the craft
  themselves lose, are under "Reefs and the beach" below.
- **The day ashore** is told to each side while a fight lasts (`fightAshore`, 24 December 2026): who attacked, its own
  men, losses and stores as they are, the enemy's men as its staff believes them, and what weighed on the fight. Each day
  that either side attacks, once a week while neither does, and never of a beaten garrison in the hills. The log keeps 60
  of them a side, apart from its other 400 messages, because the staffs read the log and these would push theirs out.
- **Taking men off** (24 December 2026; `land/takeOff.ts`, the command `TakeMenOff`): a force lying within 10 nautical miles of
  a base takes off its side's men who are fighting there, 600 an hour, until none are left or its ships are full, and its
  side is told `menTakenOff`. It waits while its ships are in action or are put off the beach. While it is at it the staff
  keeps off the same men: they hold unless the player has said to attack, no run is sent in or for them, and no more are
  sent there by sea or road. The staff's own runs for men it has given up (`doc/ai.md`, "Runs") use the same boats.
- **A force put off its beach** by a raid or a fight goes back to where it lay when that is over (`layAt`, `goBack` in
  `unit/taskForce.ts`), and its landing waits for it. A landing order is never dropped without a word: its side is told
  `landingOver`, that nothing is left aboard, that there is no room ashore for more stores, or that the force is no
  longer off the beach and how many men are still in it.
- **The fight ashore** is settled once a day. Each side attacks or holds (22 December 2026, the user's yes to the
  staff design's call 1): the staff decides for each (`src/sim/ai/ashore.ts`), or the player for their own men
  (`SetLandOrders`). Each side's strength is its men; the one that holds while the other attacks counts half as much
  again for being dug in; a side out of supplies counts half; fire from ships and
  aircraft on the men it faces makes a side count up to a quarter more ("Fire on a base" below). Each loses 5% of the other's strength on an islet and less on other
  ground ("The ground" below), give or take a quarter, where either attacks, and 0.2% where neither does. A force ashore against a garrison that holds is the fight as it
  always was; two that hold can face each other for months.
- **At a base of its own** a force lands its men and stores over the beach only where the enemy is ashore there, or the
  base is an anchorage with no port; elsewhere it enters port. The staff's reliefs lie off a base being fought for, land,
  and come away with their escort. A force can land stores alone where its side has men.
- **Out of supplies**, a garrison and men ashore alike lose 0.3% of their men a day, in proportion to what is missing
  (`bases-design.md`, 4.0 and 4.12, which has the two garrisons the figure is from). It was 1.5% for a garrison and
  nothing for men ashore.
  When the garrison is gone the base is taken; when the landing is, it has failed.
- **A base taken** changes hands with half its oil and supplies. Ships in port that can sail get away as a task
  force bound for the nearest of their side's ports; those laid up are scuttled. Merchant ships, flotillas and
  aircraft there are lost.
- **Construction** is by date ("Airfields" below). The staff sends builders (7 December 2026; 21 days ahead of the
  first day of work since 22 December): a base of its side with a field to build and fewer than 500 men there is sent
  a reinforcement of at least that many from the nearest base that can spare them, one such party a day
  (`dayOfTheatre` in `src/sim/ai/theatre.ts`). It sends whole formations as any reinforcement does, so a site may get
  far more men than it needs. Since the same day it never takes the last 500 away from a field being built or due to
  begin within 21 days: it had been moving builders off anchorages within days of landing them (`spareMen`).
- **Not built:** what `bases-design.md` lists in its section 11.

## With step 9: quality

A formation may carry a `quality` (`src/data/groundUnits/`): what a man of it is worth in the fight ashore beside
a trained and equipped regular, who is 1. The daily fight uses each side's men by their quality
(`strengthOf` in `src/sim/logistics/supply.ts`); losses are still counted in men. The formations that have one, and why, are in
`doc/data/sources.md`: all are judgements.

## A base's guns

Built 22 December 2026 from `bases-design.md`, 4.1 and 4.2 (`src/sim/land/guns.ts`; the figures are Claude's calls).

- Each entry of a base's `guns` is there for the side that manned it, from its day (`from`) to its last (`until`),
  while that side holds the base. Guns are lost with the place (`base.lostAt`), and a side that takes it has at once
  those the record gives it there by that day.
- **Anti-aircraft fire** is worked out as a ship's is (`src/sim/air/flak.ts`), from the mounts that work. Where the
  record has no such gun for the holder, his garrison is given four heavy and twelve light barrels a thousand men, for
  10,000 men at most; a base with nobody in it has no fire. Coast guns are never made up.
- The guns are spread over what they defend: the fields in use, and the harbour unless it is an open anchorage. A raid
  on one place meets that place's share and three tenths of the heavy fire of the rest. Level bombers meet half the
  heavy guns and none of the light; strafing fighters the light ones alone; everything else both.
- The base's panel lists them under "Garrison", for the side that holds it.

## The ground

Built 22 December 2026 (`src/sim/land/ground.ts`; `bases-design.md`, 4.11, has the fitting). The user's call was to fix
the fighting ashore, and "it probably needs to be per base"; how it is described, and every figure, is Claude's.

- **Every base's file says what its ground is** (`ground`), never how a fight there went: *islet*, too small to have
  anywhere to fall back to; *open*, easily crossed, with country behind; *broken*, hills, jungle, swamp or caves. Beside
  it, whose men had prepared fortified works there and from when.
- **The pace.** A day's losses, both sides', are at the full 5% on an islet, half of that on open ground and a quarter
  on broken.
- **Works.** Men who hold works of their own side's, while the other side attacks, count three times instead of half as
  much again. Where there is country round them they lose half as many as well. A landing has no works.
- **The base falls** when, on a day the men ashore attack, its garrison is worth less than half of them by men, quality
  and supply. The garrison isn't lost with it: what is left falls back inland with up to 14 days' supplies, keeps its
  works, and is from then on a force ashore on an enemy base like any other, to be fed, taken off, or hunted down. On an
  islet there is nowhere to go, and the fight is to the last man.
- The same rule serves both sides. The base's panel says what the ground is, under "Garrison".
- **First it tries the road, and it may give up.** Since 23 December 2026 a garrison beaten so falls back along a road if one
  is open, or gives up if it is cut off and its army does; only then does it hold out inland ("By road" below).

## By road

Built 23 December 2026: stage 1 of `doc/overland-design.md`, which has the record and the reasons (`src/sim/land/roads.ts`,
`march.ts`, `cutOff.ts`, `surrender.ts`). The same rules serve both sides, and none draws a random number.

- **Roads** join bases (`src/data/landRoutes/`), each with its miles, any part of it that is only a foot track, its big
  rivers, whether it has a railway, and whether it ends at water to cross. A road is open to a side that holds its other end
  while no enemy army is on it.
- **An army marches** 15 nautical miles a day on road, 7 on track and 120 by rail between two bases of its own, with up to ten
  days' supplies. Past those it goes at half the pace and wastes as any men unfed do. It never passes an enemy
  ahead of it; of two that meet head on, the weaker turns back.
- **It arrives** at a base of its own as part of the garrison; at an enemy's that nobody holds, it takes it; at one that is
  held, it is the enemy ashore, with none lost on a beach. From then it draws on the base behind it by the road.
- **At water** it stops for five days to gather boats (one day if its side is over already) and goes across against the
  beach's fire, as many a day as the boats carry. The boats serve the next army. The staff's army, too weak alone, waits there for
  men coming up. A causeway is walked over by men falling back.
- **A beaten garrison falls back** by an open road to a base of its side's, prepared works first, leaving 15% of its men and more by its
  losses. It blows the bridges behind it: the first army to follow waits three quarters of a day at each river and makes 12 miles a day.
  The bridges of the road its enemy came by are not blown, since he holds them.
- **The ground is turned**, not stormed: men who came by road face a garrison that is not dug in, unless it has prepared works.
- **Cut off** (`src/sim/land/cutOff.ts`; the user's call, 23 December 2026) is no road open to any port that a ship of the side's has called at in the last
  seven days, for one of two causes. A quiet base that no ship was sent to, with stores in hand, is not cut off.
  - **Ships can't get through** to any port its roads lead to: in that week one bound there was sunk or turned back, or stores were held
    because the enemy's airfields shut every way; or the staff holds a relief or a run there; or, with nothing on its way, it would hold a cargo ship and two
    destroyers lying there for a day, by its own weighing of the enemy's heavy ships and aircraft in reach.
  - **Its supplies are running out:** under seven days are left at what the base uses, or its water is cut.

  A ship calls when it comes in, leaves, lands or embarks; one lying there doesn't, nor does a submarine alone.
- **Giving up.** The commander on the spot decides; the player neither orders nor forbids it (the user's call, 23 December
  2026). It takes an army that does surrender (`src/data/surrenderPractice/`, by navy and day), a garrison that is cut off, an
  enemy at hand, and one of three causes: it is beaten; its water comes from outside (`water` in the base's file:
  Singapore and Hong Kong) and was cut two days ago, by an enemy a quarter as strong ashore for five days; or it has had
  no supplies for thirty. The base changes hands with all in it. A beaten army on the road gives up when it is cut off, the
  enemy holds the base it left and no garrison is there to fall back on. A Japanese garrison never does.
- **Prisoners** are counted by side (`state.prisoners`) and shown apart in "War". They don't count in the scripts' score, which counts bases and
  ships only.
- **Not modelled yet** (the design's stages 2 to 4): supply over tracks, rain, New Guinea, armies on the road as targets for ships
  and aircraft.

## Reefs and the beach

Built 22 December 2026 from `bases-design.md`, 4.8 (`hourOfLandings` in `src/sim/land/invasion.ts`; Claude's calls).

- At a defended base with a `reef`, only men in tracked vehicles (`amphibious` craft) ride in. The rest wade from its
  edge at four times the losses, up to half a wave; and a quarter of a boat's cargo gets over it.
- Barges and landing craft are lost on the run in to a defended beach, and tracked vehicles over a reef much faster:
  of 125 at Betio 35 still ran by the first night, which the rate is fitted to. Landing ships stay out.
- Forces landing at one base share what its beach takes from ships' boats, 150 tons an hour.
- The staff takes tractors along to a base with a reef and leaves them behind otherwise.

## Fire on a base

Built 22 December 2026 from `bases-design.md`, 4.2, 4.4 and 4.10 (`src/sim/land/targets.ts`, `guns.ts`,
`src/sim/combat/bombard.ts`; the figures are Claude's calls). A bombardment or a raid is sent at one part of a base:
its airfield, its guns, its stores or its troops, and a raid at its ships or the canal's locks besides. Ships hit
a field or a dump, which are large, from any range they reach. Guns and men are small: what falls among them goes
down with the square of the range beyond 6,000 yards, and at night to a quarter. Half of what aircraft drop on guns
falls where it was meant.

- **Guns.** The effect is shared among the mounts that work. A mount in a turret stands six times what one in a field
  pit does, one in a casemate three. A quarter of those put out are gone for good; the rest are back in three days, if
  the base has supplies. Ships fire first at guns that have fired.
- **Stores.** A unit of effect burns 20 tons of supplies and 20 of oil, never more than half of either at a time.
- **Troops.** A unit costs a man, never more than a tenth of them in a day, and the day's fire tilts the day's fight
  by up to a quarter: the most from 0.3 of a unit for each hundred men. It also keeps heads down on a beach as a wave
  comes in. At a base of one's own only this can be ordered, on the enemy ashore. A quarter of what falls on a field
  falls among the garrison.
- **Unasked.** Warships lying within 15 miles of a base where their side's men are fighting give 5% of the main rounds
  they have left in a day, by daylight. This took the place of a quarter more for being there, whatever they had to
  fire: empty magazines, or guns that don't reach, are now worth nothing.
- **The enemy ashore** stops a base's own work (its flying, yard, building, drafts and embarking) only while he is as
  strong there as its garrison. It was any man of his at all, which with men who fall back inland would have shut a base
  for months.
- **A beaten garrison inland** that holds is no fight for the base (`foughtFor` in `src/sim/land/targets.ts`, 23 December
  2026, Claude's call), however many they are: the port and field work, convoys come and go, and the staff sends on from it
  every man but those it keeps to hunt them, half as many again as it believes they are worth. The day they attack, it is a
  fight for the base again. Men taken away from an attack don't count as lost to it.

## Airfields

Built 22 December 2026 from `bases-design.md`, 4.5 and 4.7 (`src/sim/land/fields.ts`). A base has the fields its file
names (`airfield.fields`), or one of its own name where it names none; the war keeps each one's days of work and
whether it is open.

- **Built by date.** The player builds nothing; engineers build what history's did, by its days. Work can begin on the
  day it began (`begun`), or 30 days before the field was in use where that isn't on record. Each day after that with
  500 men and supplies there is a day of work, a field for each 500 men, the earliest first. A field opens when it has
  had the days history's took and its own day has come: never sooner, and later by as long as the men came late.
- **The work stays with the place.** Whoever takes a base has its fields as they are and goes on from there. A war
  that opens part way through has the work done so far, where one side held the place all along.
- **Room.** A field holds the aircraft its stands were counted for, or 60 a runway. A transfer to a full base is
  refused; a crowded one loses more on the ground when raided, in proportion. Units the record brings to a base come
  in whether or not there is room, since it had them there (Claude's call: the design had them wait, and the B-29s
  would never have come to Saipan). A base with no field by name stands for all those round it, and has room for at
  least what the record had there as a war opened (Saigon, 523).
- **A field that falls in a fight falls wrecked** (23 December 2026, Claude's call): the garrison blows it up as it fires half its
  stores, and what is wrecked holds no aircraft (`roomNow`). So a captured field fills over the days its new men mend it: none on the
  day, half its room after one day with 500 men and supplies, all after two. Vunakanau's "base infrastructure, including
  runways" was demolished before Rabaul fell and the Japanese "quickly repaired the airfield" (Wikipedia, "Battle of Rabaul
  (1942)"); at Kuching the navy's aircraft could not use the field (the same, "Battle of Borneo (1941–1942)"). A field nobody
  held falls whole. Before, the bombers flew from Miri the day it was taken.
- **Damage** is shared by the runways in use: a base with five takes five times the bombs to shut.
- **Repair** is half a field a day by 500 men with supplies, less with fewer, and a quarter of it without supplies.
- The base's panel shows them under "Air operations": each in use, being built or not yet begun, the aircraft there
  against the room, and the damage.
