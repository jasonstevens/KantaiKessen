# What-ifs (12 December 2026)

Asked for by the user, 12 December 2026: "I probably want the option for hypothetical: what if Ark Royal, for
instance, was able to join the war in the Pacific? ... That should be a start option on the game that's configured
at that point, where other ships from other theaters would join on their side. For instance maybe the Germans could
get the Bismarck over if it somehow survived, or Tirpitz". The ships that left the theatre are the other half of the
same ask, and are kept or let go in the war itself (`logistics.md`, "Recalls").

- A what-if is a file in `src/data/whatIfs/`: its name, its side, a sentence or two on what went otherwise, and its
  sources, the plans and orders of the time that make the arrival a fair guess.
- Its ships are records in `src/data/ships/` with `whatIf` naming it, held to the same schema as every other ship:
  class, radar by date and her real `fate`. Her `joins` is the day and base the what-if has her arrive, `estimated`.
  The rule that "a ship that never came is not in the data" holds for the war as it was: a what-if's ships are in a
  war only where it is chosen at the start, and are left out of the score against history.
- A what-if can also bring ships that did come into the theatre sooner than they came (`sooner` in its file: the ship
  and her new day and base), as Nelson and Rodney's brings Nelson, who came only in July 1945. Chosen, she arrives on
  the what-if's day in place of her own; not chosen, on her own.
- The choice is made on the setup screen and in "New war", beside the start date and the side: a "What if" line whose
  button says what is chosen ("None", the one's name, or how many) and opens a dialog over the setup. The dialog lists
  the Allies' what-ifs and then Japan's, one line each (a box to tick, its ships' ensign, its name and the day its first
  ship arrives), with a toggle that opens what went otherwise beneath it; "Clear" unticks them all, and "Done" or
  Escape closes it. Any number may be chosen, for either side, whichever side the player takes. (The user, 12 December
  2026: "we're going to need a pop-up for this now instead of a giant box.")
- A carrier's ship record may name the squadrons she brought (`airGroup`); she flies those on arrival, in place of a
  group made up from her navy's newest carrier types. Every what-if carrier has her own. An empty list is a carrier
  that brought none: the British ferry carriers (Activity, Patroller, Striker and others) have one.
- A chosen what-if's ship due after the war opens arrives as a reinforcement does ("Reinforcement and withdrawal" in
  `logistics.md`): on her day at her base, or a rear base of her navy's if the enemy holds it, a carrier with an air
  group made up for her. One due on or before the opening is in port at that base when it opens.
- The war remembers what-ifs it was started with (`whatIfs` on the state), so a saved war keeps them.

## Germany

The German ships are a navy of their own, `germany`, on Japan's side. They come out to Penang, then Singapore, then
Kure, as the U-boats of the Monsun group did, and use their ally's bases, yards and oil as Japan's own ships do. Their
ships carry no prefix (the Kriegsmarine used none; "KMS" is a later invention).

Their flag is the Balkenkreuz, the straight-armed cross of the German armed forces, black edged in white. The
Kriegsmarine's war ensign of 1938-45 bore the swastika, which is not drawn: the builder's call, for the user to
reverse if they want the ensign as flown.
