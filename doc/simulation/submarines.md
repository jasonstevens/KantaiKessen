# Submarines and anti-submarine warfare

- Submarines are real units: surfaced, at periscope depth or deep; a battery that limits submerged speed and time.
- The admiral gives them patrol areas and target priorities (warships or merchant ships: each navy's historical
  doctrine is its default). Their attacks are their own unless the player takes the conn.
- Escorts search by sonar and attack with depth charges (resolved per pass from sonar, weapon and crew by date);
  aircraft attack surfaced boats.

## As built (step 8)

Code in `src/sim/combat/submarine.ts`; orders `SetPatrol` and `SetStaff`. Every rate is a judgement (my call).

- **A submarine force** is a task force of nothing but submarines. It never joins a gun action. It dives by day
  within 300 nautical miles of an enemy base or on its station, at any hour within 20 of an enemy force, and for six
  hours after it attacks; down, it is not seen at all, and makes only its battery speed. A battery lasts what the
  class's data gives (`submerged` in `classes/`) and charges in six hours on the surface; a flat one brings her up.
  There is one depth, not periscope depth and deep.
- **Attacks** are worked out once an hour, not torpedo by torpedo, in the four links a real one had (23 December 2026;
  Claude's calls but where a record is named, and `doc/verification.md`, "Submarines against fast forces", sets each beside it).
  - **Finding.** The force's way for the next hour is run out in five-minute steps past the boat, who works her station
    to and fro as she looks. By day, on her station or within 300 miles of an enemy base, she is under water: she puts
    up a periscope every half hour, which shows her masts over the horizon in the weather of the day (13 miles or so in
    clear air), and hears screws at 6 miles. With a carrier's aircraft over the force she keeps deep and has only what she
    hears, as I-11 and I-19 (twice) first had the carriers they went for. On the surface her lookouts see as any ship's
    do. A merchant ship's smoke shows 5 miles beyond her masts.
  - **Getting to it.** She gets in if the force comes at any time within 3,000 yards of where she could be by then,
    closing under water at half her best speed there (I-26 made 4 knots after Saratoga, I-168 three after Yorktown). So a
    force of 16 or 25 knots must come nearly over her. A force with no carrier and fewer than four escorts she can close
    on the surface where she is up, or follow and get ahead of by night if she makes 1.6 times its speed.
  - **The screen.** Each destroyer or escort is one more to get past (her chance is divided by 1 plus a fifth for each).
    A force a boat has fired on is alert for six hours, and another boat's chance is a quarter of what it was. A force
    making 10 knots or more that she fails to get in on has gone by, and she has no second approach at it for six hours.
    One kept out by the screen is found by it three times in ten and hunted.
  - **Firing.** She picks the ship worth most to what she hunts (merchant ships or warships first), and fires six
    torpedoes at a heavy ship or three at a lesser one. Her solution is good less often the faster the target (55 times in
    100 at 15 knots, never under 40); then the torpedoes hit the more, and otherwise the whole spread goes wide. Over many
    attacks one in three hits a ship lying still and one in five a force at 16 knots, as before; but they hit and miss
    together. Each then works or fails by its type's recorded faults and their dates (`torpedoes/`), so the Mark 14 is
    poor until 1943. Hits go through the same damage model as any torpedo. Both sides are told.
  - A force lying in one of its own ports is not attacked.
  - **What it replaced.** From 5 December 2026 a boat on her station had a chance at anything within 40 miles, seen or not,
    whatever lay between: carriers lying in Pearl Harbor and Noumea were torpedoed from 30 miles off, and those
    leaving port had a dozen boats' chances to run.
- **Escorts.** Each destroyer and escort of the force attacked, and each flotilla with depth charges in company,
  has a chance of killing a boat it hunts: for Allied escorts 3% to October 1942, 6% to October 1943, 12% after; for
  Japanese 1.5% to June 1943, 2.5% to June 1944, 4% after. Her own side learns only that she is overdue.
- **Patrols.** `SetPatrol` gives a submarine force a station (a centre and a radius) and what to hunt. The staff
  sails up to four boats a day for each side from those lying fuelled in port, each to the station least watched
  within 35% of her endurance, keeps her there 30 days or until her torpedoes are spent or her fuel is down to
  the way home (a third more than the straight line, and a tenth of her endurance in hand), and brings her home at the
  speed she came out at, or the fastest her fuel will do. Until 23 December 2026 she turned back at 40% of her fuel
  whatever the way, and boats sent to far stations lay dry on the way home: 31 of them by the 60th day of a June war.
  Under water she burns the oil that charges her battery again, taken as what her speed there would cost on the surface;
  she had been charged for the surface speed she was ordered while she made two or three knots. The stations are 13 a side, points of my choosing in the waters each navy's boats worked
  (`PATROL_AREAS`). Japan's boats hunt warships first and the Allies' merchant ships. The player's staff does
  this unless "Submarine patrols" is unticked under "Left to the staff".
- **Boats at sea as the war opens** leave their stations on the day the record has (`patrolUntil`), for home or for where
  they were sent on to (`patrolThen`): of the 30 round Hawaii on 8 December 1941 nine were sent to the west coast by the
  14th, twelve had left for Kwajalein by the 17th, and seven stayed into January. They had all kept their stations 30
  days, as those with no day on record still do.
- **A home port lost** (22 December 2026; Claude's calls). A boat bound home makes for the nearest port of her side's
  that isn't under attack and can be reached by sea. With none, she lies where she is and looks again each hour. Boats
  that get away as their port falls are bound for the nearest other in the same way, where the staff runs them.
- **Watching it:** `scripts/submarineWatch.ts` follows a war link by link, and `scripts/submarineBench.ts` sends forces past
  one boat many times over.
- **Not built:** the conn of a submarine, radar in American boats (no class carries a set, so by night in 1942-43 they see less
  than they did), sonar searches by escorts for a boat that has not closed, aircraft anti-submarine
  patrols (a surfaced boat is sighted and struck like any ship), and submarines sighting for the fleet beyond the
  ordinary lookout.

Added 5 December 2026: submarines dive as an air raid comes in, and it attacks only the one time in ten it
catches a boat on the surface; the air staff flies no strike at them (`doc/ai.md`). Before, strikes with bombs
and torpedoes sank some 40 Allied boats in the first 200 days, against eight in history; after, six.
