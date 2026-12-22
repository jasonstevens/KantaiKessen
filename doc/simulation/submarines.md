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
- **Attacks** are worked out once an hour, not torpedo by torpedo. A boat gets in on a force within 15 nautical
  miles (40 on her station) more often the nearer and slower it is (by what it is making, so one lying dead is at no speed): submerged by day she has no chance on one
  making 24 knots, and on the surface by night none on one making 34; each destroyer or escort screening it is
  one more to get past (her chance is divided by 1 plus a fifth for each); and a force making 10 knots or more
  that she fails to get in on has gone by, with no second approach at it for six hours. A force a boat has fired on is alert for six hours, and
  another boat's chance of getting in on it is a quarter of what it was. Before 5 December 2026
  every boat near a force tried again each hour whatever its speed and screen, and the boats off a port sank
  two carriers in an afternoon. She picks the ship worth most to what she hunts
  (merchant ships or warships first); and fires six torpedoes at a heavy ship or three at a lesser one. Each hits
  about one time in three against a slow target, less against a fast one or at night, and then works or fails by
  its type's recorded faults and their dates (`torpedoes/`), so the Mark 14 is poor until 1943. Hits go through
  the same damage model as any torpedo. Both sides are told.
- **Escorts.** Each destroyer and escort of the force attacked, and each flotilla with depth charges in company,
  has a chance of killing the boat: for Allied escorts 3% to October 1942, 6% to October 1943, 12% after; for
  Japanese 1.5% to June 1943, 2.5% to June 1944, 4% after. Her own side learns only that she is overdue.
- **Patrols.** `SetPatrol` gives a submarine force a station (a centre and a radius) and what to hunt. The staff
  sails up to four boats a day for each side from those lying fuelled in port, each to the station least watched
  within 35% of her endurance, keeps her there 30 days or until her torpedoes or fuel are spent, and brings her
  home. The stations are 13 a side, points of my choosing in the waters each navy's boats worked
  (`PATROL_AREAS`). Japan's boats hunt warships first and the Allies' merchant ships. The player's staff does
  this unless "Submarine patrols" is unticked under "Left to the staff".
- **A home port lost** (22 December 2026; Claude's calls). A boat bound home makes for the nearest port of her side's
  that isn't under attack and can be reached by sea. With none, she lies where she is and looks again each hour. Boats
  that get away as their port falls are bound for the nearest other in the same way, where the staff runs them.
- **Not built:** the conn of a submarine, sonar searches by escorts before an attack, aircraft anti-submarine
  patrols (a surfaced boat is sighted and struck like any ship), and submarines sighting for the fleet beyond the
  ordinary lookout.

Added 5 December 2026: submarines dive as an air raid comes in, and it attacks only the one time in ten it
catches a boat on the surface; the air staff flies no strike at them (`doc/ai.md`). Before, strikes with bombs
and torpedoes sank some 40 Allied boats in the first 200 days, against eight in history; after, six.
