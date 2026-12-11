# Ship type silhouettes: the source drawings

Each ship type's symbol is the side profile of a real ship of that type, traced by `scripts/traceSilhouettes.ts`
from a public-domain drawing kept here. Run `npm run build:silhouettes` after changing a source or its settings;
it rewrites `src/ui/symbols/shipSilhouettes.ts`.

All are works of the United States Navy (its wartime recognition material), in the public domain, as held on
Wikimedia Commons. Nothing is taken from another game's art.

| Type | Ship | File | Source |
| --- | --- | --- | --- |
| Battlecruiser | Kongo class | `kongo.png` | As the battleship's, until a public-domain profile of a Renown-class ship is found. |
| Battleship | Kongo class | `kongo.png` | Commons, "Kongo class battleship drawing.png": a US Navy recognition drawing. |
| Destroyer | Fubuki class | `fubuki.jpg` | Commons, "Fubuki-class.jpg": Division of Naval Intelligence, December 1942. |
| Escort carrier | Sangamon class | `sangamon.png` | Commons, "Sangamon class CVE drawings.png": a US Navy recognition drawing. |
| Fleet carrier | Shokaku class | `shokaku.jpg` | Commons, "NH 111729 World War II Japanese aircraft carriers of SHOKAKU Class": Naval History and Heritage Command. |
| Heavy cruiser | Takao class | `takao.jpg` | Commons, "Takao class recognition drawings.jpg": ONI 41-42, October 1942. |
| Light carrier | Ryujo | `ryujo.jpg` | Commons, "Japanese aircraft carrier Ryujo, diagrams, 1935": US Navy recognition model drawings (Lot-2406-5). |
| Light cruiser | Sendai class | `sendai.jpg` | Commons, "Oni-Sendai.jpg": ONI 41-42, November 1942. |

The types added with the auxiliaries and submarines (armed merchant cruiser, cargo ship, escort, minelayer, oiler,
repair ship, seaplane carrier, seaplane tender, submarine, tender, transport) borrow the nearest of the profiles above
until a public-domain drawing of each is found: the script's `SOURCES` says which.

## The interface's icons

`scripts/traceSilhouettes.ts` traces three more the same way (`ICON_SOURCES`), for buttons and not for a ship type
(`ICON_SILHOUETTES`, drawn by `src/ui/symbols/FunctionIcon.tsx`). All are United States government works in the
public domain.

| Icon | Subject | File | Source |
| --- | --- | --- | --- |
| "Air operations" | Douglas SBD Dauntless, from above | `dauntless.jpg` | Commons, "Douglas SBD-5 BuAer 3 view drawing.jpg": Bureau of Aeronautics, US Navy. Her outline is traced by hand-run script and mirrored about her centre line, not by `traceSilhouettes.ts`; canopy, insignia and propeller are drawn in. |
| "Flight deck" | USS Enterprise (CV-6) | `enterprise.png` | FM 30-50, "Identification of United States Naval Vessels", War Department, October 1941, https://archive.org/details/Fm30-50-nsia. The aircraft on her deck are drawn in. |
| "Ships" | Nagato class | `../plans/nagato-oni-41-42-profile.jpg` | ONI 41-42, "Japanese Naval Vessels", October 1942, https://archive.org/details/oni-4142. |
| "Small craft" | Motor torpedo boat | none | Drawn for the game, not traced (11 December 2026). The Type A landing craft traced from `landing-craft.jpg` (ONI 41-42, its page of landing craft) was the icon before; her silhouette is still in `ICON_SILHOUETTES`, unused. |

A type added to the data needs a drawing here and a line in the script's `SOURCES`. Other profiles in the same
series on Commons ("Category:ONI identification images"): Nagato, Ise, Mogami, Nachi, Aoba, Kuma, Natori, Tenryu,
Yubari, Katori, Asashio, Mutsuki, Minekaze, and the US battleship classes.
