# Submarines and anti-submarine warfare

- Submarines are real units: surfaced, at periscope depth or deep; a battery that limits submerged speed and time.
- The admiral gives them patrol areas and target priorities (warships or merchant ships: each navy's historical
  doctrine is its default). Their attacks are their own.
- Escorts search by sonar and attack with depth charges (resolved per pass from sonar, weapon and crew by date);
  aircraft attack surfaced boats.

## As built (24 December 2026)

Approved by the user on 24 December 2026 ("start all four"), having been told what it brings: tactics that change over
time by navy, crews that gain experience, a proper approach and attack instead of a dice roll, and the torpedo's faults
corrected on their real dates. The rules are the same for both sides; what differs between them is data, by navy and
date. Every number here is Claude's judgement unless a source is named; the data files name theirs. How it measures
against the record is in `doc/verification.md`, "The submarine war".

Where the code is:

| Part | File |
| --- | --- |
| Depth, battery, the log for scripts | `src/sim/combat/submarine.ts` |
| Each navy's practice, gear and areas on a day; crews | `src/sim/combat/submarinePractice.ts` |
| Going for an enemy, and the way to him | `src/sim/combat/submarineAi.ts` |
| The attack | `src/sim/combat/submarineAction.ts`, `submarineTubes.ts` |
| The hunt | `src/sim/combat/submarineHunt.ts` |
| Aircraft against submarines | `src/sim/air/antiSubmarine.ts` |
| Patrols, packs, stores, lifeguards, hunting groups, harbour craft | `src/sim/logistics/patrols.ts` |

- **Data.** `submarinePractice/` (what a navy sends its boats to do, torpedoes to a spread, night attacks on the surface,
  running round a convoy, packs, lifeguards), `antiSubmarine/` (sonar, charges aboard, patience in a hunt, what aircraft
  do), `aswWeapons/` (each charge's settings and effect) and `patrolAreas/` (44 waters). One file for a navy and the day
  it changed.
- **A submarine force** is a task force of nothing but submarines. It never joins a gun action.
- **Depth and battery.** By day she is down within her practice's distance of an enemy airfield (300 miles for Japan; 500,
  and 150 from 1943, for the United States), within sight of an enemy, and for half an hour after an aircraft or a hunt. Under way below, the
  battery drains by the 2.5th power of her speed: an hour or two at her best, a day or more at her slowest. A flat one brings her up
  whatever is about. Deep she sees nothing and is harder to reach.
- **Finding.** She goes only for what her side holds a contact on (`detection.md`). On the surface her lookouts see 9
  miles by day; the periscope shows 6; below she hears one ship or a few at 3 miles and four or more at 6. American boats
  have the SJ radar from February 1943.
- **The approach.** She takes the enemy worth most to what she hunts within 40 miles, and steers by his last report, not by
  where he is. Under water she closes if he will pass within two and a half miles. If not, she runs round him on the surface out of
  his sight and dives ahead of him, by night, or by day too where her navy did that (the United States from 1943); or waits for
  dark. Else she gives him up, and leaves him alone for six hours. By night some attacks are made on the surface, by her
  navy's share.
- **The attack.** Within three miles she and his ships have places and move as ships do in a gun action. She plots one of
  them: a whole solution takes 15 minutes, 10 for a veteran crew and 20 for a green one, and each turn of his of more
  than 20 degrees halves it. His escorted ships zigzag by day, and for six hours after a boat has fired on them, in legs of eight minutes.
  She works to 1,500 yards off his track below or 3,000 on the surface, and fires there with a solution of 0.6; or at up to 4,000
  yards with 0.3, if the range is opening and she can't get ahead again.
- **The torpedoes are real ones** (`torpedoes.md`), aimed with the errors of her judgement, from the end that bears: within 60
  degrees with a tracking computer, 20 without. They run, miss, hit whatever ship is in the way, and work or fail as others do. One in
  600 of the Mark 14 and 18 circles, and one in eight of those comes back on her. On the surface by night with torpedoes left she
  goes after him again. She loads a tube at each end every ten minutes.
- **The screen.** Each minute an escort within its sonar's range and no faster than it hears at finds her 3 times in 100; so,
  by day, does one within 1,500 yards that may see her periscope. On the surface radar finds her where it reaches, and by night
  lookouts who could see her do 3 times in 10. Found, she fires at once if she can, and goes deep.
- **The hunt.** One escort in three leaves the force for her. Every ten minutes each has its chance of holding her, by its
  navy's gear that day, and drops a pattern. It sinks or hurts her as its weapon does at her depth: Japan's first charges went no
  deeper than 60 metres, and a fleet boat went to 91. A boat hurt goes home, to 60 days in the yard; hurt again, she is twice as
  easily sunk. The hunt ends when nobody has held her for three passes, or its navy's patience is out. A boat whose battery gives out
  among them comes up, and is sunk if she is seen.
- **Aircraft** (`air/antiSubmarine.ts`). Each hour of daylight the patrol aircraft of fields and the carriers' own look over so much sea
  about their fields and forces. A boat on the surface there is seen by chance and goes down for half an hour; one time in four she is
  caught up, half that with a radar that warns her, and then an attack does what it did in that year.
- **Hunting groups and harbours.** Two to four escorts lying ready within 200 miles of a boat reported in the last 12 hours go out
  after her, one group from a port at a time, and none from a port where a convoy waits for an escort. Craft with depth charges search the ten miles about their harbour.
- **Patrols.** `SetPatrol` gives a force a station and what to hunt. The staff sails up to four boats a day for each side. Each goes to
  the task (commerce or fleet) furthest below its navy's share, and to the area with most to be found for the days she could work there,
  divided among the boats already on it: what was found in an area lately, and sunk there, counts for it and is forgotten by half in 30
  days. She works a line across her area to and fro, and starts home while she has the oil for the way and a quarter more, or after 60 days, or
  with her torpedoes gone. She goes to a much nearer port with oil if there is one. A port that can't refit boats is
  used only 800 miles clear of the enemy's airfields, unless there is no other. Her line stops 15 miles short of any base of the enemy's, and one that fires on her
  sends her down. In port she refits (18 to 25 days, half as long again away from a fleet base or
  tender). If her port falls she breaks off her refit and gets away.
- **Crews** are green until they have finished a patrol and veteran after five. A boat six months in commission when the war came starts
  trained.
- **Packs** of three American boats from October 1943 work lines 20 miles apart, and each goes for what another has found within 150
  miles. Boats on the same fleet area of a picket line stand 30 miles apart.
- **Stores.** Boats take stores by night to garrisons cut off with less than ten days' left, without their spare torpedoes.
- **Lifeguards.** From 1944 an American boat within 300 miles of a base its carriers raid lies 30 miles off it, and picks up one in four
  of the crews lost by day within 60 miles of her. They go back to their squadrons with the next replacements.
- **Boats at sea as the war opens** leave their stations on the day the record has (`patrolUntil`), for home or for where they were sent on
  to (`patrolThen`).
- **A home port lost.** A boat bound home makes for the nearest port of her side's that isn't under attack and can be reached by sea. With none,
  she lies where she is and looks again each hour.
- **Watching it:** `scripts/submarineWar.ts` follows a war by half year beside the record, with why approaches failed and what started hunts;
  `scripts/submarineBench.ts` sends forces past one boat many times over.
- **Not built:** the conn of a submarine, a new patrol panel and boats posted overdue weeks later (step 8 of `doc/submarine-design.md`, which waits for the
  user's word); mines (`doc/mines-design.md`); boats posted ahead of an operation as scouts; tenders that move forward with the boats.
