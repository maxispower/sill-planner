# Sill: master plan

A cozy all-in-one life planner. Your habits are potted plants on a windowsill.
Keep a habit and its plant grows. The window shows the real time of day.

Status: STEPS 0 to 9 built, step 9 waiting for review; step 10 partly built (2026-12-17). Next: step 10 accounts and sync. Look A chosen. Name "Sill" is a placeholder.

## Log
- 2026-12-17: plan written. Step 0 test page built (steps/00-look.md).
- 2026-12-17: look A (Linen & Clay) picked. Step 1 foundation built and tested offline (steps/01-foundation.md).
- 2026-12-17: steps 2 to 8 built in another session (notes 02 to 08). Added: goals, day and month calendar views, life wheel.
- 2026-12-17: step 10 partly built: encrypted pairing with a sync server on your own computer (scripts/sync-server.mjs). No accounts or cloud yet.
- 2026-12-17: clean-up pass (steps/10-own-identity.md): Today hero back to Sill's window, 4 dashes removed. Names kept simple and plain (user's rule). Build, lint, types and 5 test scripts pass.
- 2026-12-17: step 9 polish (steps/11-polish.md): welcome setup, soft sounds, theme colour bug fixed, contrast pass.
- 2026-12-17: step 10 on Neon: email-code sign-in, cloud sync function (cloud/), account panel in Settings. Two-device test still waiting on a real sign-in.
- 2026-12-17: landing page built in site/ (motionsites-web-builder skill, Solar Fog design): live window hero, quick-add demo, scroll-grown plants, real app screens (site/tools/capture.py), themes, pricing (draft $12/$24), FAQ, working waitlist (Neon table waitlist).
- 2026-12-17: smarter Quick add (no AI): mood, sleep, reading pages, loose habit names ("did my walk"), and "and"/";" splits a line into items. 71 parser tests; browser check in quick-qa.py (save and undo).
- 2026-12-17: default currency follows region (time zone first, then a region-named browser language, else USD) via lib/currency.ts; a choice in Money still wins. 16 region tests; checked in app for IN, US, DE, GB, AU.
- 2026-12-18: Landing page visual upgrade: floating product cards and light in the hero, glass nav, trimmed ribbon ($12 once, no subscription, works offline, one time payment), dark laptop section, bento tiles, colour-flood themes, receipt pricing with money-back seal, starry final. Checked at 12 screen sizes, no overflow, no errors.
- 2026-12-18: Landing page v3: email box in the hero, heavier soft headlines, Quick add you can type into, new Wellbeing, Reading shelf, Money and Sunday reset sections you can tap. Checked on desktop and phone, no errors, no overflow.

## The plan files
1. [01-product.md](plan/01-product.md): who it is for, the windowsill world, every feature, design rules
2. [02-tech.md](plan/02-tech.md): stack, folder layout, data model, offline, sync, payments
3. [03-build-steps.md](plan/03-build-steps.md): 12 build steps, each with a done check
4. [04-launch.md](plan/04-launch.md): waitlist, pricing, reels, launch week

## One-line summary of each build step
| # | Step | Result |
|---|------|--------|
| 0 | Look and feel (DONE) | Mood board, palette, fonts, 5 themes, windowsill art style signed off |
| 1 | Foundation (DONE) | Installable offline web app, sidebar, Today screen shell |
| 2 | Habits + windowsill (DONE) | Plants grow from habits, streaks, earned rest days |
| 3 | Quick-add (DONE) | Type "dentist fri 3pm" and it files itself |
| 4 | Calendar + to-dos (DONE) | Week and month views, tasks, goals |
| 5 | Wellbeing (DONE) | Journal, mood, sleep, water, breathing |
| 6 | Money (DONE) | Spending log, budgets, "left this month" number |
| 7 | Shelf, board, notes (DONE) | Reading shelf, vision board, notes |
| 8 | Sunday reset + rewards (DONE) | Weekly review, levels, 30+ trophies, year view |
| 9 | Polish pass (DONE) | Themes, own photo, sounds, onboarding, empty states |
| 10 | Accounts + sync (PARTLY, NEXT) | Sign in, phone and laptop in sync, licence check |
| 11 | Landing + launch (TODO) | Waitlist page, founder price, checkout, reels |

## Rules for the build
- One step at a time. Show it working, get an OK, then move on.
- Good enough beats perfect. Ship each step, polish in step 9.
- All art is our own (code-drawn SVG). Nothing copied from Softhour Planner.
- No em dashes anywhere in the app or its copy.
- Each step's notes go in `steps/NN-name.md` when the step starts.

## Open decisions (answer before the step that needs them)
- Final name and domain (before step 11, ideally before step 9)
- Sync backend: Supabase or Neon + own API (before step 10)
- Price: copy the $9.99 / $19.99 founder model or set our own (before step 11)
- Launch date (before step 11)
