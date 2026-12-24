# Torpedoes

- Each torpedo is an object with a course, speed setting and run, launched in spreads, tested against hull outlines
  every engagement tick.
- Per type: speed and range settings, warhead, wake visibility (the oxygen-driven Type 93 leaves almost none) and
  reliability by date (the US Mark 14 and 15's depth and exploder faults until they were fixed in 1943).
- Japanese cruisers and destroyers carry reloads and take time to use them. Ships under AI or captain comb sighted
  tracks.

## A submarine's (24 December 2026)

A submarine's first group of tubes fires ahead and her second astern, and her spread covers 1.2 of her target's lengths (`submarineTubes.ts`; the rest is in
`submarines.md`, "The attack"). The Mark 14 now fails as the Mark 15 did, by what was wrong with it: it ran deep until 1 August 1942, its magnetic exploder fired
early until 24 June 1943, and its contact pistol failed on a square hit until the end of September 1943. One in 600 circles.

## As built (step 6)

`src/sim/combat/torpedo.ts`.

- A ship fires a spread from each mount that works, at the fastest setting that reaches 1.2 times the range, on
  the course that meets a target holding her course and speed, fanned 1.5° between torpedoes.
- Each torpedo runs its course at its setting's speed until its run is out, tested against every enemy hull's
  outline along its path, 6 metres at a time. It fails at the hull 5% of the time, and more often for each
  recorded fault still standing on the date (`faults` in its data): 30%, unless the data says what the fault did
  (`effect`, below).
- One in ten of a ship's torpedoes that hit nothing blows up as its run ends (judgement; those of the Java Sea did, how
  many is not on record). It harms nobody, and can be taken for a hit (`theatre-staff-design.md`, 3.1).
- A track is sighted at 1,500 yards by day (400 for a faint wake), 35% of that at night. A ship not conned by the
  player turns to comb a sighted track.
- Ships that carry reloads have them in the tubes 20 minutes after firing.
- **How far off a ship fires** depends on her navy, and she keeps them for a large ship near (`torpedoTarget`;
  `doc/ai.md`).
- **Aim** (22 December 2026). The target's speed and course are judged, not known: wrong by up to 20% and 15° by day,
  35% and 30° at night, half that where a radar plot gives them (the United States from 1943), and up to 2.5 times
  that in a snap shot at a ship the firer has no solution on. Each torpedo wanders up to 1° more. A torpedo that meets
  a hull in the first 450 yards of its run has not armed, and is a dud. Claude's calls.
- **What the American faults did** (22 December 2026; `goesOff`). Deep running: the Mark 15 ran 11 feet deeper than set, give or
  take, so it passes under a destroyer and often a cruiser. The contact pistol failed on 70% of square hits and half as
  many glancing ones. The magnetic exploder fired early in one of ten. The first two are from sources
  (`doc/data/sources.md`); the spread, the depth set and that the three are independent are Claude's calls.
- **Where one strikes** (24 December 2026). A ship's torpedo strikes where its track meets the hull. One dropped by an aircraft, fired by a submarine or a
  flotilla, or used to scuttle strikes anywhere along her, bow and stern as often as any other stretch (`torpedoAlong`). Before, none struck the first or last tenth. Of 81 recorded
  hits with a known place 15% did (`doc/torpedo-damage-design.md`, 2.4).
- **Tubes along the sides** fire to their own side only, once until reloaded.
- **A mount at a time.** A navy that fired so (`torpedoesByMount`, the United States until August 1943) does inside
  6,500 yards by night, two minutes apart; further off a ship fires all that bear. The range and the wait are Claude's.
- **Not built:** hits on a side's own ships, and depth settings.
