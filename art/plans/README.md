# Ship plans: the source drawings

A ship drawn from overhead (`doc/build-order.md`, "Ships drawn from their real overheads") is traced from a
public-domain plan of her kept here. `scripts/tracePlan.ts` outlines the plan's tones and fits the ship's own
coordinates to it; run `npm run build:plans` after changing a source or its settings (the script's `SOURCES`), which
rewrites `traced/<name>.js`. `trace.html`, opened from the dev server (`npm run dev`, then `/art/plans/trace.html`),
shows a plan, its side view, what was traced and the ship's record over one another. A ship's record is the chart's
own (`src/ui/chart/ships/records/`, one file a class). `sheets/` holds the whole recognition sheets the plans were
cut from.

| Ship | Files | Source |
| --- | --- | --- |
| Asashio class | `asashio-oni-41-42.jpg` (plan), `asashio-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Asashio class sheet, page 194 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. The sheet says the Kagero class is "believed similar" and the manual has no plan of them, so the record serves both. |
| Colorado class | `colorado-fm-30-50.jpg` (plan), `colorado-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Colorado class, page 6, from the same scan as Lexington's (leaf 9). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Kongo class | `kongo-oni-41-42.jpg` (plan), `kongo-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", November 1942: the Kongo class sheet, page 35 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Lexington | `lexington-fm-30-50.jpg` (plan), `lexington-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the Lexington-Saratoga class, page 52, from the Internet Archive's scan (`https://archive.org/details/Fm30-50-nsia`, leaf 55, Public Domain Mark). A black and white scan, about 3.7 pixels to a foot. Cut from the page and turned bow to the right; the side view is also mirrored, the page printing it the other way up. |
| Mogami class | `mogami-oni-41-42.jpg` (plan), `mogami-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", October 1942: the Mogami class sheet, page 127 of the same 600 dpi scans as Nagato's. It shows the class as heavy cruisers with ten 8-inch guns, before Mogami's rebuilding as an aircraft cruiser in 1943. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Nagara class | `nagara-oni-41-42.jpg` (plan), `nagara-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", November 1942: the "Natori class" sheet, page 151 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. It takes the Nagara class and Abukuma as one class of six, so the record serves both. |
| Nagato | `nagato-oni-41-42.jpg` (plan), `nagato-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", Division of Naval Intelligence, October 1942: the Nagato class sheet, page 59 of the Internet Archive's 600 dpi scans (`https://archive.org/details/oni-4142`, "ONI4142 600dpi Scans.zip", Public Domain Mark). Cropped from the page, nothing else done to them. |
| Nevada class | `nevada-fm-30-50.jpg` (plan), `nevada-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "Oklahoma class", page 14, from the same scan as Lexington's (leaf 17). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| New Mexico class | `new-mexico-fm-30-50.jpg` (plan), `new-mexico-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "Idaho class", page 18, from the same scan as Lexington's (leaf 21). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Pennsylvania class | `pennsylvania-fm-30-50.jpg` (plan), `pennsylvania-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "Arizona class", page 22, from the same scan as Lexington's (leaf 25). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Shokaku class | `shokaku-oni-41-42.jpg` (plan), `shokaku-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", October 1942: the Shokaku class sheet, page 78 of the same 600 dpi scans as Nagato's. The sheet is marked "based on incomplete information": no lifts, one funnel, 826 feet long. Cut from the page; the plan turned half round and the side view mirrored, to put her bow to the right, and the page's text beside the plan painted out. |
| Tennessee class | `tennessee-fm-30-50.jpg` (plan), `tennessee-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): the "California class", page 34, from the same scan as Lexington's (leaf 37). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |
| Tone class | `tone-oni-41-42.jpg` (plan), `tone-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", April 1943: the Tone class sheet, page 133 of the same 600 dpi scans as Nagato's. Cut from the page, bow already to the right; the page's text beside the plan painted out. |
| Warspite | `warspite-fm-30-50.jpg` (plan), `warspite-fm-30-50-profile.jpg` (side view) | ONI 201, "Warships of the British Commonwealth", Division of Naval Intelligence, as condensed and printed for FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War and Navy Departments, 1943): the Warspite sheet, from East Carolina University's scan of the manual (`https://digital.lib.ecu.edu/11462`, image 281, about 500 dpi). A publication of the United States government; the library's own page gives its scan a rights statement for educational use, which the user has been told of. Cropped from the page, nothing else done to them. A line drawing, not a shaded plan. |
| Wasp | `wasp-fm-30-50.jpg` (plan), `wasp-fm-30-50-profile.jpg` (side view) | FM 30-50, "Identification of United States Naval Vessels" (War Department, 11 October 1941): Wasp, page 44, from the same scan as Lexington's (leaf 47). A line diagram with a side silhouette, about 5 pixels to a foot. Cut from the page and turned bow to the right. |

## No plan

Akagi, Kaga, Soryu and Hiryu have no file here. ONI 41-42 as scanned was printed after Midway and has no sheet
for them; FM 30-58, "Identification of Japanese Naval Vessels" (War Department, December 1941,
`https://archive.org/details/Fm30-58-nsia`), has only solid black silhouettes: Kaga's overhead outline with
three gun positions a side, the same drawing again for Akagi with her island on the wrong side, and a side view
alone for the Soryu class. Their records are put together from the written record instead
(`src/ui/chart/ships/records/carrierFromRecord.ts`), each part marked `fromPlan: false`, and are to be replaced
by tracings when a plan turns up. Yamato has no plan either and is still a likeness of her type.

A sheet's side view is cut to the same width as its plan, with the ruled height lines and the frame's top edge in
it: the script finds the waterline and the scale from those lines.

A sheet with no ruled height lines (Warspite's) is cut with the heavy rule under the ship left in: the script
takes the waterline as the lower edge of her side and the scale from her stated length along it.

A side view that shows the ship below the waterline as well, with no rule under her (Lexington's), is not given to
the script: heights are read from it by hand at the plan's scale, above the line of the sea drawn at her ends (row
617 of Lexington's, at 3.736 pixels to a foot). It draws her at her deepest draught, 32 feet, so her flight deck
stands 37 feet above the water.
