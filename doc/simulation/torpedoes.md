# Torpedoes

- Each torpedo is an object with a course, speed setting and run, launched in spreads, tested against hull outlines
  every engagement tick.
- Per type: speed and range settings, warhead, wake visibility (the oxygen-driven Type 93 leaves almost none) and
  reliability by date (the US Mark 14 and 15's depth and exploder faults until they were fixed in 1943).
- Japanese cruisers and destroyers carry reloads and take time to use them. Ships under AI or captain comb sighted
  tracks.

## As built (step 6)

`src/sim/combat/torpedo.ts`.

- A ship fires a spread from each mount that works, at the fastest setting that reaches 1.2 times the range, on
  the course that meets a target holding her course and speed, fanned 1.5° between torpedoes.
- Each torpedo runs its course at its setting's speed until its run is out, tested against every enemy hull's
  outline along its path, 6 metres at a time. It fails at the hull 5% of the time, and 30% more often for each
  recorded fault still standing on the date (`faults` in its data).
- A track is sighted at 1,500 yards by day (400 for a faint wake), 35% of that at night. A ship not conned by the
  player turns to comb a sighted track.
- Ships that carry reloads have them in the tubes 20 minutes after firing.
- The battle AI fires at up to half the torpedo's range and no more than 12,000 yards (`doc/ai.md`).
- **Not built:** hits on a side's own ships, and depth settings.
