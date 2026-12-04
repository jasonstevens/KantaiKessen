# Ship plans: the source drawings

A ship drawn from overhead (`doc/build-order.md`, "Ships drawn from their real overheads") is traced from a
public-domain plan of her kept here. `scripts/tracePlan.ts` outlines the plan's tones and fits the ship's own
coordinates to it; run `npm run build:plans` after changing a source or its settings (the script's `SOURCES`), which
rewrites `mockups/ship-study/traced/<name>.js`. `mockups/ship-study/trace.html`, opened as a file, shows a plan, its
side view, what was traced and the ship's record over one another.

| Ship | Files | Source |
| --- | --- | --- |
| Nagato | `nagato-oni-41-42.jpg` (plan), `nagato-oni-41-42-profile.jpg` (side view) | ONI 41-42, "Japanese Naval Vessels", Division of Naval Intelligence, October 1942: the Nagato class sheet, page 59 of the Internet Archive's 600 dpi scans (`https://archive.org/details/oni-4142`, "ONI4142 600dpi Scans.zip", Public Domain Mark). Cropped from the page, nothing else done to them. |

A sheet's side view is cut to the same width as its plan, with the ruled height lines and the frame's top edge in
it: the script finds the waterline and the scale from those lines.
