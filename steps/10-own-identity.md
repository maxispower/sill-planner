# Clean-up: keep Sill its own (17 Dec 2026)

Status: DONE. Not a numbered build step; a fix pass after steps 2 to 8 drifted toward Softhour's look and wording.

## What changed
1. Today hero: the lake banner with the greeting on top (Softhour's layout) is gone.
   Now a greeting card sits beside Sill's own window scene (lib/art.ts `scene`).
   Each habit is a pot on the sill, the cat wakes when all are watered, the window follows the clock.
   "Time of day" button previews morning, golden and night. Own photo still replaces the window.
2. Names: briefly renamed, then put back on the user's request (17 Dec). Rule: use simple, plain names,
   not clever ones. Kept: How do you feel? (Rough to Great), Drink water, Pour a glass, Forest, Library,
   Vision board, Life balance, Sunday reset, Consistency, Drag the moon. Hero text uses plain words too
   ("habits done today", "Finish your habits to wake the cat").
3. Removed the 4 en/em dashes: calendar and week ranges now read "Dec 14 to 20", empty sleep shows "Not set".

## Checks
Build, type-check, lint and all 5 node test scripts pass. Today checked at 1440 px and 390 px:
no console errors, no sideways scroll, check-in wakes the cat. Test data deleted afterwards.

## Still close to Softhour (judgment call, left for step 9)
Pastel habit tiles grid, a water glass card, and a levels/trophies page are common planner features with Sill's own art.
