# Historical data

Compiled from the public record (class specifications, tabular records of movement, orders of battle, base and
airfield lists), each file naming its sources, with `doc/data/sources.md` describing the method. Nothing is taken
from GNB II's files. Rough counts:

| Folder | One file per | About | Main fields |
| --- | --- | --- | --- |
| `classes/` | ship class | 250 | type, navy, size, speed, endurance, fuel, armour, mounts and arcs, torpedoes, aircraft, sensors, crew, turning, layout (machinery arrangement, magazines, bulkheads, torpedo defence), refits by date |
| `ships/` | named ship | 1,900 | class, navy, commissioned, own refits, historical fate |
| `guns/` | gun | 60 | calibre, shell, muzzle velocity, rate of fire, generated range table |
| `torpedoes/` | torpedo | 15 | settings, warhead, wake, reliability by date |
| `sensors/` | radar or sonar | 30 | range by target size, reliability, limits |
| `aircraft/` | type | 80 | role, speeds, radius, loads, guns, durability, service dates |
| `bases/` | base | 250 | position, owner by date, port, yard, airfield, stores, garrison, guns |
| `groundUnits/` | formation | 150 | navy or army, strength, available from |
| `crews/` | navy and date | 20 | gunnery, night fighting, radar, pilots, damage control training and equipment |
| `weather/` | month, and recorded fix | 45 months | reanalysis grids, typhoon tracks, recorded conditions with sources |
| `scenarios/` | start date | 2 | every ship's position, task force and condition; air groups; stocks; reinforcements and withdrawals |

- **Navies:** Japan, the United States, Britain, Australia, New Zealand and the Netherlands. Named ships from
  destroyers and destroyer escorts up, plus submarines; merchant ships are unnamed ships of a class, and smaller
  craft are flotillas (a class and a count), placed by scenario at their bases.
- **Start dates.** After Pearl Harbor: 8 December 1941, 00:00 GMT (the afternoon of the 7th in Hawaii), with the
  battleships sunk or damaged at Pearl Harbor out of action until their historical return dates, the carrier
  striking force retiring north of Hawaii, and the invasion convoys at sea off Malaya and the Philippines. After
  Midway: 8 June 1942, 00:00 GMT.
- A ship whose position on a start date isn't on record goes at its last known port, flagged in its entry and
  listed in `doc/data/sources.md`.
- **Checks** (`npm test`) test the rule every entry must follow, never a list of entries: a ship's class exists, a
  mount's gun exists, a scenario places every ship in commission on its date exactly once and none on land, a
  base's owner is set for both start dates.
