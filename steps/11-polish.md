# Step 9: polish (note 11)

Status: DONE, waiting for review (17 Dec 2026).

## What was built
1. Welcome for new users (components/Welcome.tsx): 3 steps, name, pick up to 3 starter habits, pick a theme.
   Every step can be skipped. Shows only when there are no habits and settings.onboarded is not set.
2. Soft sounds (lib/sound.ts): made in code with Web Audio, no sound files. Off by default.
   Pop on a habit check-in, small bubbles when pouring water, a 3-note chime when the last habit of the day is done.
   Switch in Settings > Personal touches (plays a chime when turned on).
3. Settings wording: "Window photo" and "Use the window again".
4. Theme bug fixed: a Linen rule on :root also replaced the colours of Sage, Clay and Ink.
   Ink showed pale grey text on a light background. Now scoped to :root:not([data-theme]).
5. Contrast: two greys darkened (Linen, Clay) so grey text passes 4.5 to 1 in every theme.

## Already there before this step
Accent colour, own photo, 5 themes, reduced motion rule, empty-state copy on each page, keyboard focus styles.

## Checks
- Build, type-check, lint, 5 node test scripts: pass.
- Welcome flow at 390 px: name, 2 habits and Sage theme saved; no console errors.
- Sounds: 1 tone on check-in, 3 more on finishing the day (counted in the browser).
- All 14 pages at 390 px: no sideways scroll, every button and field has a label, one h1 each.
- Today on desktop: content painted in about 0.2 s on the local server.

## Not done / later
- Lighthouse was not run (needs an extra download). Run before launch.
- JS is about 1 MB uncompressed; a real host will gzip it. Worth trimming before launch.
- Real phone install still untested (needs HTTPS, comes with step 11 hosting).
