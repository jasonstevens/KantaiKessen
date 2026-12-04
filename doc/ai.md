# The AI

Three layers, all acting through `command.ts` with only their own side's view. The enemy and the player's staff
are the same code.

- **Ship:** keeps station, picks targets, holds or opens fire by doctrine, combs torpedo tracks, zigzags against
  submarines, avoids collisions and grounding, falls out when crippled.
- **Task force:** carries out a mission (transit, patrol, intercept, bombard, escort, carrier operations, invasion
  cover, fast transport run, retire). Battle doctrine by navy and date: Japanese night torpedo attack before
  gunfire, US radar-laid gunnery in column, and so on. Decides when to break off.
- **Theatre:** keeps an estimate of enemy strength from contacts and losses, then scores operation templates
  (invade a base with covering and carrier forces, reinforce a garrison, raid a base, route convoys, deploy
  submarines, bring ships home for repair) against it by the target's value, distance, fuel and risk. Each side's
  priorities start from its historical aims on the start date (in December 1941: Japan's southern advance to
  Malaya, the Philippines, the Dutch East Indies, Wake, Guam and Rabaul, then a perimeter; the Allies hold, then
  counter-attack when strength allows) and move with events.

## The battle AI as built (step 6)

`src/sim/ai/battleAi.ts`. It reads the simulation's state directly for now, using only what the force's own ships
can see; it runs a task force that is the enemy's, or one of the player's set to "Fight on its own".

- **Ship:** keeps her station on the guide, chooses her target (`doc/simulation/gunnery.md`), fires when her
  force's guns are free, fires torpedoes when they bear inside half their range, and combs sighted tracks.
- **Task force:** closes the nearest enemy it sees, or its contact, until 1.2 times its preferred range, then turns
  broadside on and holds the range (opening again past 1.6 times). The preferred range is 60% of its guns' reach
  by day; at night 8,000 yards for the Allies and 5,000 for Japan.
- **Japanese night doctrine:** with torpedoes aboard, gunfire is held until the torpedoes have run 150 seconds,
  the force is fired on, or the range is under 5,000 yards.
- **Breaking off:** it retires, directly away at its best speed, when what it can still fight with (its ships'
  displacement, by the share of their turrets in action and with shells) is under half of what it sees against
  it, or nothing.
- **Land:** it turns away from land found up to three miles ahead.
- **Not built:** missions, divisions, zigzagging, collision avoidance, falling out when crippled, US radar-laid
  gunnery in column as a doctrine of its own, and doctrine by date.

## As built (step 7): the air staff

`src/sim/air/staff.ts` flies a side's air operations: standing and scrambled fighter patrols, morning searches,
a strike at the best contact report, and a base's daily raid on the nearest enemy airfield
(`doc/simulation/air.md` has the rules). It runs the other side always, the player's bases unless "Staff runs
air operations" is unticked, and the player's ships only when it is ticked. It plans nothing beyond the day: no
operations, no moving of squadrons, no holding a strike back for a better target.
