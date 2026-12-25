# Historical data

Compiled from the public record (class specifications, tabular records of movement, orders of battle, base and
airfield lists), each file naming its sources, with `doc/data/sources.md` describing the method. Nothing is taken
from GNB II's files. Rough counts:

| Folder | One file per | About | Main fields |
| --- | --- | --- | --- |
| `admirals/` | flag officer | 23 | navy, grades by date, joining day, times away, commands and flagships, aviator, death, traits |
| `classes/` | ship class | 386 | type, navy, size, speed, endurance, fuel, armour, mounts and arcs, torpedoes, aircraft, sensors, crew, turning, layout (machinery arrangement, magazines, bulkheads, torpedo defence), refits by date |
| `ships/` | named ship | 2,430 | class, navy, commissioned, own refits, historical fate |
| `guns/` | gun | 110 | calibre, shell, muzzle velocity, rate of fire, generated range table |
| `torpedoes/` | torpedo | 15 | settings, warhead, wake, reliability by date |
| `sensors/` | radar or sonar | 30 | range by target size, reliability, limits |
| `aircraft/` | type | 80 | role, speeds, radius, loads, guns, durability, service dates |
| `airOperations/` | navy and date | 6 | what its air force could keep up: a bomber's sorties a month, aircraft lost on a sortie and in a month to something other than the enemy, crews that come back |
| `airUnits/` | air unit that arrives during the war | 134 | type, strength, crews, base, the day it arrives |
| `bases/` | base | 250 | position, owner by date, port, yard, airfield, stores, garrison, guns |
| `groundUnits/` | formation | 222 | navy, service, strength, where it was by date |
| `craft/` | class of small craft | 20 | kind, size, speed, guns, torpedoes, depth charges, what it carries |
| `flotillas/` | flotilla | 170 | craft, count, base, the start date it is there for or the day it arrives |
| `merchants/` | stock of merchant ships | 250 | class, count, base, the start date it is there for or the day it arrives |
| `crews/` | navy and date | 10 | damage control training and equipment; gunnery, radar and pilots are to come |
| `prisoners/` | surrender or battle | 31 | place, side, day, men taken prisoner in history |
| `specialAttack/` | navy and date | 2 | how kamikaze attacks are flown and the line whose breaking counts toward it |
| `specialDefence/` | navy and days since its ships met it | 4 | the patrols, pickets, gunnery and fighters over fields that answer it |
| `scenarios/` | start date | 2 | every ship's position, task force and condition; air groups; stocks; reinforcements and withdrawals |

As compiled so far: 386 classes, 2,430 ships, 239 bases, 222 ground units, 19 craft, 169 flotillas and 251 stocks of
merchant ships; `crews/` is begun, for damage control only (night fighting has its own `nightFighting/`). There is no `weather/`: the weather is each war's own, generated
(`doc/simulation/weather.md`).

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

## Compiling an entry

The shapes are in `src/sim/data/schema.ts`, with what each field means; `src/sim/data/check.ts` has the rules between
files. `npx vitest run src/sim/data` holds every file to both.

- **One entry per file**, named by its id: lower case, words joined by hyphens, `.json`, two-space indent.
  - Guns: navy prefix (`ijn`, `usn`, `rn` for Britain and the Dominions, `rnln` for the Netherlands), calibre as its
    navy gave it, length in calibres, then its mark or type: `ijn-36cm-45-41st-year-type`, `usn-5in-38-mark-12`,
    `rn-6in-50-mark-xxiii`, `ijn-25mm-60-type-96`.
  - Torpedoes the same way: `ijn-61cm-type-93`, `usn-21in-mark-15`.
  - Classes: the class's name, with the navy only where two share one: `kongo`, `new-orleans`, `leander`.
  - Ships: the ship's name without prefix, with the navy's prefix only where two in the data share a name:
    `enterprise`, `haruna`, `perth`.
  - Look in the folder first: a gun or torpedo another class already uses has its file, and is used as it is.
- **Sources.** Every file lists where its figures came from, each as a citation a reader could follow (author and
  title, or the site and page). Nothing from any game's data files.
- **Only what is on record.** A figure that can't be found is not guessed: an optional field is left out, and a
  required one that had to be estimated is said so in `notes`, with how.
- **Classes are as they went to war** (`asOf`): a ship rebuilt between the wars is given rebuilt. A class whose
  ships differed in ways that matter (main battery, speed, armour) is two classes.
- **A scenario places every ship in commission on its date exactly once:** in a force at sea (`forces`), lying at a
  base (`ports`), unable to sail (`laidUp`, with the day it was fit again), or outside the chart (`elsewhere`, with
  when and where it joined, if it did). The chart runs 15°E to 66°W and 70°N to 60°S.
  - A force's position is where it was at the scenario's instant, GMT. Where the record gives a fix that day,
    `fix` is "recorded"; where it gives only the port left and the port reached, the position is worked out along
    the track and `fix` is "estimated", with the working in `notes`.
  - A ship whose whereabouts aren't on record goes at its last known port, with a note saying so.
  - Submarines at sea that weren't on their way to a base name the base they go back to (`patrolFrom`), and the check
    refuses them without one. The war opens them as the staff's, on patrol where they were (or where `boundFor` has
    them bound), home when their time is up; `patrolUntil` is the day they left that station, where the record has it or
    it can be worked out, and `patrolThen` where they were sent on to and until when; boats bound for a base go into it. The player can order them as any boat
    the staff sailed.
  - **Berths** (13 December 2026). A base may name its berths (`berths`: quays, piers, submarine piers, nests,
    buoys, seaplane berths, dry and floating docks, boat landings, and where ships went aground), its `fairways`,
    a `mooringHeading`, and the `wrecks` lying there from the day each went down until she was raised. A port's
    `berths` and a laid-up ship's `berth` put a ship at one by name, her `slot` counted from 0 inboard. Each berth,
    and each ship's place at one, carries `fix` as a force does: "recorded" where a berthing list, an action
    report or a dated photograph puts her (or it) there, "estimated" where it was worked out, with the working in
    `notes` or the base's `sources`. Positions come from OpenStreetMap's docks, piers and wrecks of today, placed
    on the chart's own coast: a berth the coast has as land is no use (the ship goes to a mooring), so each is
    checked against it (`src/ui/chart/berths.test.ts`). A ship laid up while sunk or beached where she lies has
    `settled`, until the day she was refloated. A ship with no berth takes one by the general rule
    (`doc/interface.md`, "Ships from overhead").
  - A base's `marker` puts its flag and name ashore, where its position, on the water, would put them out in the
    harbour; within 3 nautical miles of the position.
  - A base a scenario needs that isn't in `bases/` gets a file. Its position must be water open to the sea in the
    land mask (the check says if not); a harbour the mask closes needs its entrance `channel`, then
    `npm run build:land`.
