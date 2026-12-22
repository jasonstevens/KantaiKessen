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
- **Construction.** Where a base has a site for a strip and none built, 500 men with supplies build one: 30 days
  for the Allies, 60 for Japan.
  The staff sends builders (7 December 2026): a base of its side with a site, on or after the day history has the
  strip fit to fly from (`landFrom`), and fewer than 500 men there, is sent a reinforcement of at least that many
  from the nearest base that can spare them, one such party a day (`dayOfTheatre` in `src/sim/ai/theatre.ts`).
  Before, bases held from the start with no garrison (Espiritu Santo, Adak) never got their strips. It sends
  whole formations as any reinforcement does, so a site may get far more men than it needs.
- **Not built:** coastal and anti-aircraft guns, air support in the fight ashore, shore bombardment of a
  garrison, and the enemy's own invasions, which wait for the theatre AI (step 9).

## With step 9: quality

A formation may carry a `quality` (`src/data/groundUnits/`): what a man of it is worth in the fight ashore beside
a trained and equipped regular, who is 1. The daily fight uses each side's men by their quality
(`strengthOf` in `src/sim/logistics/supply.ts`); losses are still counted in men. The formations that have one, and why, are in
`doc/data/sources.md`: all are judgements.
