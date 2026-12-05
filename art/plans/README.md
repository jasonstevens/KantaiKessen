# Ship plans: the source drawings

A ship drawn from overhead (`doc/build-order.md`, "Ships drawn from their real overheads") is traced from a
public-domain plan of her kept here. `scripts/tracePlan.ts` outlines the plan's tones and fits the ship's own
coordinates to it; run `npm run build:plans` after changing a source or its settings (the script's `SOURCES`), which
rewrites `mockups/ship-study/traced/<name>.js`. `mockups/ship-study/trace.html`, opened as a file, shows a plan, its
side view, what was traced and the ship's record over one another.

| Ship | Files | Source |
| --- | --- | --- |
| Nagato | `nagato-oni-41-42.jpg` (plan), `nagato-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", Division of Naval Intelligence, October 1942: the Nagato class sheet, page 59 of the Internet Archive's 600 dpi scans (`https://archive.org/details/oni-4142`, "ONI4142 600dpi Scans.zip", Public Domain Mark). Cropped from the page, nothing else done to them. |
| Warspite | `warspite-fm-30-50.jpg` (plan), `warspite-fm-30-50-profile.jpg` (side view) | ONI 201, "Warships of the British Commonwealth", Division of Naval Intelligence, as condensed and printed for FM 30-50, "Recognition Pictorial Manual of Naval Vessels" (War and Navy Departments, 1943): the Warspite sheet, from East Carolina University's scan of the manual (`https://digital.lib.ecu.edu/11462`, image 281, about 500 dpi). A publication of the United States government; the library's own page gives its scan a rights statement for educational use, which the user has been told of. Cropped from the page, nothing else done to them. A line drawing, not a shaded plan. |

A sheet's side view is cut to the same width as its plan, with the ruled height lines and the frame's top edge in
it: the script finds the waterline and the scale from those lines.

A sheet with no ruled height lines (Warspite's) is cut with the heavy rule under the ship left in: the script
takes the waterline as the lower edge of her side and the scale from her stated length along it.
