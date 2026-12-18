# 02 Tech

## Stack
| Part | Choice | Why |
|------|--------|-----|
| App | Next.js (App Router) + TypeScript | Same stack as the store site, easy deploy |
| Styling | Tailwind CSS + CSS variables for themes | Themes swap by changing variables |
| Motion | Framer Motion | Plant growth, pours, page moves |
| Local data | IndexedDB via Dexie | Works offline, instant, private by default |
| Offline + install | PWA (service worker + manifest) | "Add to home screen" on phone and laptop |
| Date parsing | chrono-node | Quick-add understands "next fri 3pm" |
| Charts | Small hand-made SVG charts | Matches the soft art, no heavy chart lib |
| Art | Hand-coded SVG components | Scales, animates, fully our own |
| Sync (step 10) | Supabase (Postgres + auth) or Neon + own API | Decide in step 10 |
| Payments (step 11) | Dodo Payments (already used) | One-time payment, licence key |
| Hosting | Vercel | Free tier is enough to launch |

Library versions and APIs get checked against current docs at the start of each step.

## Local-first rule
The device is the source of truth. Every write goes to IndexedDB first, the UI updates
at once, and sync (step 10) pushes changes in the background. The app must be fully
usable with no internet and no account.

## Folder layout
```
Planner App/
  PLAN.md
  plan/            the plan files
  steps/           one note per build step as it runs
  app/             the Next.js project
    src/app/       routes: today, calendar, habits, journal, money, shelf, board, notes, reset, settings
    src/components/ui, art/ (windowsill, plants, cat, window), widgets/
    src/db/        Dexie schema, queries, migrations
    src/lib/       quick-add parser, streak maths, xp, dates
    src/themes/    5 theme files
    public/        icons, manifest, sounds
  05_Media/        reel recordings, exports (heavy files)
```

## Data model (Dexie tables)
- `habits`: id, name, plantType, area, schedule (days or x per week), target, order, createdAt, archived
- `checkins`: id, habitId, date, value, note
- `restDays`: id, habitId, date (earned and spent)
- `events`: id, title, start, end, allDay, area, repeat, notes
- `tasks`: id, title, due, list (inbox, today, someday), goalId, area, done, doneAt
- `goals`: id, title, year, area, nextStep, progress
- `journal`: id, date, text, prompt, goodThings[]
- `moods`: id, date, face (1 to 5), energy (0 to 100)
- `sleep`: id, date, hours, quality
- `water`: id, date, glasses
- `breaths`: id, date, minutes
- `money`: id, date, amount, type (in, out), category, note
- `budgets`: id, month, category, limit
- `books`: id, title, author, pages, pagesRead, colour, status, startedAt, finishedAt
- `readingLogs`: id, bookId, date, pages
- `visions`: id, imageBlob, caption, nextStep, order
- `notes`: id, title, body, tags[], updatedAt
- `resets`: id, weekStart, wentWell, canWait, nextWeek
- `trophies`: id, key, unlockedAt
- `settings`: theme, accent, windowPhoto, sounds, waterGoal, weekStart, name

Every table also gets `updatedAt` and `deletedAt` so sync can merge later without a rewrite.

## Quick-add parser (no AI)
Rule-based, runs on the device, so the privacy promise stays simple.
1. Money: `$42`, `42 dollars`, `spent 12 on lunch` -> money entry
2. Water: `2 glasses`, `drank water` -> water
3. Habit match: text matches a habit name ("read 20 pages", "gym") -> check-in
4. Date or time found (chrono-node) -> calendar event
5. Feeling words or "journal:" -> journal line
6. Anything else -> to-do inbox
Shows a preview chip of where each line will go before saving. One tap to change it.

## Streak maths
- A streak counts scheduled days only (a 3x per week habit is not broken by rest days off-schedule).
- 7 shown-up days earn 1 rest day, max 3 banked.
- A missed day uses a banked rest day automatically. If none are banked, the plant droops but the
  "longest streak" and growth stage stay. Growth stage drops only after 7 missed days in a row.

## Sync and accounts (step 10)
- Sign in with email magic link.
- Each row synced with last-write-wins on `updatedAt`. Deletes are soft.
- Journal text can be encrypted on the device before upload (stretch goal).
- Licence: payment creates a licence key tied to the account. No licence = local-only free trial (decide in step 11).

## Quality bar
- Lighthouse PWA installable, performance 90+ on mobile.
- Works on iPhone Safari, Android Chrome, desktop Chrome, Edge, Safari.
- Export all data as JSON at any time (trust feature, also our backup).
