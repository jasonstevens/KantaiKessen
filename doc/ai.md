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
