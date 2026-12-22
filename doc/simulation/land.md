# Land, bases and invasions

- Each base has an owner, a garrison strength, stores, coastal guns and anti-aircraft guns.
- Ground units are named historical formations with a strength, available by date. An invasion is a transport task
  force landing them over hours under whatever fire the defenders can bring; the fight ashore is resolved daily
  from strengths, supply, and air and naval support. The game doesn't model ground manoeuvre.
- A captured base changes owner. Airfield sites (data) can be built up over time by the holder, as Henderson Field
  was.

## As built (step 8)

Code in `src/sim/land/invasion.ts`; the order is `Land`. Every rate is a judgement (my call).

- **Garrisons** are the formations of `groundUnits/` at their stations on the day, each a count of men. They can be
  embarked whole in transports and landed anywhere. One made from others takes in the men of those
  still where the war had them (`formedFrom`; "Units made from others" in `air.md`).
- **A landing** is ordered from a task force with troops aboard lying within 10 nautical miles of an enemy base.
  Each hour 600 men and 150 tons of supplies go ashore, more with landing craft in company; against a garrison up
  to 15% of a wave is lost on the way in. A base with no garrison falls to the first wave.
- **The fight ashore** is settled once a day. Each side attacks or holds (22 December 2026, the user's yes to the
  staff design's call 1): the staff decides for each (`src/sim/ai/ashore.ts`), or the player for their own men
  (`SetLandOrders`). Each side's strength is its men; the one that holds while the other attacks counts half as much
  again for being dug in; a side out of supplies counts half; a side with battleships, cruisers or destroyers
  within 15 nautical miles counts a quarter more. Each loses 5% of the other's strength, give or take a quarter,
  where either attacks, and 0.2% where neither does. A force ashore against a garrison that holds is the fight as it
  always was; two that hold can face each other for months.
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
  far more men than it needs.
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
- **Damage** is shared by the runways in use: a base with five takes five times the bombs to shut.
- **Repair** is half a field a day by 500 men with supplies, less with fewer, and a quarter of it without supplies.
- The base's panel shows them under "Air operations": each in use, being built or not yet begun, the aircraft there
  against the room, and the damage.
