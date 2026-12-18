# Step 1: foundation

Status: DONE, waiting for review (2026-12-17). Look A (Linen & Clay) chosen in step 0.

## What was built (app/)
- Next.js 16 + Tailwind 4, static export (`output: "export"`): the whole app is plain files.
- Look A design system: Fraunces + Inter, theme colours as CSS variables, 5 themes + Auto (Linen by day, Dusk 7pm to 6am).
  An inline script sets the theme before first paint (no flash).
- Art kit ported to `src/lib/art.ts` (typed). Window sky follows the real clock (morning, golden hour, night), ticks every 30s.
- Dexie database `sill` with all 20 tables from plan/02-tech.md. String ids, `updatedAt` on every row for future sync.
  Settings saves run in one transaction (fixed a race where a quick theme change wiped the name).
- App shell: sidebar on laptop, bottom bar + More menu on phone.
- Today: greeting with name, date, live window, working water glass, placeholder cards for later steps.
- Settings: name, theme picker with live previews, install button / tips, JSON backup download.
- Placeholder pages for calendar, habits, journal, money, shelf, board, notes, reset.
- PWA: manifest, icons (drawn by `scripts/make_icons.py`), service worker `public/sw.js`.
  `scripts/build-sw.mjs` runs after build: precaches every file (92) and writes flat copies of Next's
  nested prefetch files (`__next.x/__PAGE__.txt` -> `__next.x.__PAGE__.txt`), which static export misses.

## Commands (in app/)
- `npm run dev` for development, `npm run build` then `npm run serve` (port 3200) for the real offline build.
- Launch config `sill-app` serves `app/out` on port 3200.

## Checked
- Build, TypeScript and ESLint clean.
- Service worker active, 92 files cached. Stopped the server and reloaded: app opened fully offline with data intact.
- Theme switch, name, water persist across reloads. No sideways scroll at 375 px. Desktop 1366 px good.

## Not checked yet
- Real install on a phone (needs HTTPS hosting, comes with deploy). Lighthouse run (step 9).
