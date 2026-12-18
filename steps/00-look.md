# Step 0: look and feel

Status: DONE. User picked A, Linen & Clay (2026-12-17)

## What was made
- `00-look/index.html`: test page with three directions, each in day and night as a Today screen.
- `00-look/art.js`: code-drawn art kit: window scene (morning, golden hour, night with fairy lights),
  curtains, sill, pots, 3 plants (tulip, fern, cactus) in 6 stages plus a drooped state, cat asleep and awake,
  water glass, mood faces.
- `00-look/palettes.js`: palettes for the 3 directions (day and night) and the 5 themes (Linen, Dusk, Sage, Clay, Ink).
- Preview: launch config `sill-look` (python http.server on port 8768).

## The three directions
- A. Linen & Clay: Fraunces + Inter, warm paper, terracotta pots, soft shadows.
- B. Greenhouse Glass: Newsreader + Instrument Sans, frosted glass cards, white ceramic pots, grey cat.
- C. Storybook Ink: DM Serif Display + Nunito, ink outlines, bold colours, hard offset shadows.

## Checked
- Renders with no console errors at 1440, 1280 and 375 wide. No sideways page scroll.

## Next
User picks A, B, C or a mix. Then Step 1 (foundation) uses the chosen palette and the art kit.
