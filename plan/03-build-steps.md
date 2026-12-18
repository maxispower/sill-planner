# 03 Build steps

Each step ends with a demo (screenshots or a short recording) and your OK.
"Done when" is the check that must pass before moving on.

## Step 0: Look and feel
- Mood board of 3 directions for the windowsill and cards (light and dark).
- Pick palette, two fonts, card style, five theme colour sets.
- Draw first art: window frame, shelf, 3 plants in 6 stages, the cat.
- **Done when:** you pick one direction and the art pieces render in a test page.

## Step 1: Foundation
- Create the Next.js app, Tailwind, theme variables, fonts.
- Dexie database with all tables from 02-tech.md.
- PWA manifest, icons, service worker, offline page.
- App shell: sidebar on laptop, bottom bar on phone, quick-add button placeholder.
- Today screen layout with placeholder cards and the live window (time of day changes the sky).
- Settings: name, theme switch, export data as JSON.
- **Done when:** installs to home screen, opens offline, theme switch works, window changes with clock.

## Step 2: Habits and the windowsill
- Create, edit, reorder, archive habits. Pick plant, area, schedule.
- Check in from Today and from the habits page (tap, or count like "8 glasses").
- Plant growth stages, droop on miss, perk up on check-in, bloom animation.
- Streaks, rest days, longest streak.
- Cat wakes when all of today's habits are done.
- **Done when:** a 30 day fake data set shows correct streaks, rest days and plant stages.

## Step 3: Quick-add
- One box on every screen (keyboard shortcut on laptop).
- Parser from 02-tech.md with preview chips and one-tap change.
- Several lines at once become several items.
- **Done when:** a test list of 40 sample phrases files correctly at least 36 times.

## Step 4: Calendar, to-dos, goals
- Day, week, month views. Create, drag, resize, repeat events.
- To-do lists: inbox, today, someday. Due dates, done list.
- Goals with next step and progress. Tasks linked to goals.
- Life areas tagging and balance ring on Today.
- **Done when:** a week can be planned fully on phone and laptop, and Today shows the right items.

## Step 5: Wellbeing
- Journal with daily prompt and three good things. Past entries by date.
- Mood faces plus energy slider, month mood grid.
- Sleep moon dial and week chart.
- Water glass with pour animation and goal.
- Breathe bubble, 1, 3 or 5 minutes.
- **Done when:** all five log, show on Today, and show history.

## Step 6: Money
- Quick log of spends and income, categories, monthly budgets.
- Big "left this month" number, category bars, month chart.
- **Done when:** a month of sample spending gives the right totals and budget bars.

## Step 7: Shelf, vision board, notes
- Book shelf with spines, page logging, moving ribbon, finished books face out.
- Vision board with photo upload (stored on device), caption and next step.
- Notes with tags and search.
- **Done when:** books, photos and notes survive a reload and work offline.

## Step 8: Sunday reset and rewards
- Guided weekly reset (about 10 minutes, 4 screens).
- XP, levels (new shelf per level), 30+ trophies with art.
- Year heatmap and "keep this up for a year" slider.
- **Done when:** sample year data unlocks the right trophies and levels.

## Step 9: Polish
- Onboarding: name, pick 3 starter habits, pick a theme, done in under a minute.
- Empty states with kind copy for every page.
- Own photo as window view, accent colour, soft sounds toggle.
- Reduced motion, keyboard nav, contrast check, phone layout pass.
- Performance pass, Lighthouse check.
- **Done when:** a new user can set up and use it for a day with no help, on phone and laptop.

## Step 10: Accounts and sync
- Pick backend (Supabase or Neon), set up auth with email magic link.
- Background sync with merge rules from 02-tech.md.
- Licence check after payment.
- **Done when:** edits on phone show on laptop within seconds, and offline edits merge cleanly later.

## Step 11: Landing page, checkout, launch
- See 04-launch.md.
- **Done when:** a test buyer can join the waitlist, pay in test mode, sign in and use the app.

## Rough effort
Steps 0 to 2 are the biggest (they set the style everything else reuses).
Steps 3 to 8 are one or two sessions each. Step 10 is the riskiest, so it comes after the app is loved locally.
