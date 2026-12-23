# The war: score and ending

- The war runs to 15 August 1945 unless one side reaches a decisive result first (the enemy's carrier and
  battleship strength destroyed and its key bases taken or cut off).
- The score compares the player's war with the historical one at each date: bases held, ships and shipping lost
  and sunk. Japan does well by holding its perimeter longer than it did; the Allies by rolling it up sooner or more
  cheaply. The ending gives one of five results, from decisive victory to decisive defeat.

## As built

`src/sim/war/score.ts`. The figures are the builder's, not the user's, and are there to be tuned.

- **Bases.** A base counts by its port: a fleet base 15, a harbour 5, an anchorage 2. A side's score for bases
  is what it holds less what it held on the same date in history (each base's `owners`).
- **Ships.** A named ship counts by her type, as a submarine weighs her as a target (`WARSHIP_VALUE`: a fleet
  carrier 10, a battleship 6, a heavy cruiser 3, a destroyer 0.5). A side's score for ships is history's losses
  of its own less its losses, plus the enemy's losses less history's of his. History's losses are the ships
  whose `fate` is sunk, scuttled or a constructive loss, from the day the war opened to the date. A ship lost after
  she had left the theatre (`leaves`) is not one of them, as Laforey, sunk off Italy in 1944. A converted ship
  counts as what she was when she was lost, in history and in the war alike: Chitose sunk in October 1944 is a light
  carrier, not a seaplane carrier.
- **Merchant ships and transports** are unnamed, so history has no count of them here: "War" shows each side's
  losses with "Not on record" beside them, and they are not scored.
- **Prisoners** (23 December 2026) are shown beside the score, each side's, and don't count in it: it counts bases and ships,
  and no man lost otherwise counts either.
- **What a side knows.** While the war goes on, a side's score counts only the enemy ships it saw go down (it
  had her force in sight). Once the war is over it counts them all.
- **The result** is read from the score: 150 or more ahead of history is a decisive victory, 40 a victory,
  within 40 a draw, and the same behind a defeat and a decisive defeat. Both sides open level, at a draw.
- **The ending.** Checked once a day. The war ends at 00:00 GMT on 15 August 1945. It ends sooner when a side
  has no carrier, battleship or battlecruiser afloat or still to arrive, and has lost half its harbours and
  fleet bases (by the same points) of those it held when the war opened: that side has a decisive defeat and
  its enemy a decisive victory, whatever the score. Once ended the clock stays stopped; a save keeps the ending.
- **Headless wars** (`scripts/headless.ts`, `scripts/staffWatch.ts`) print Japan's standing each 30 days on all losses, and
  beside it on those it saw, and the ending if one comes. What a side saw leaves out the ships sunk out of its sight, while
  history's losses of the enemy's are counted whole: a standing made on it is too low for the side, and no measure of a war.
  What the player is shown is an open choice (`doc/theatre-staff-design.md`, 9.3).
