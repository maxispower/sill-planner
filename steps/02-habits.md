Implement scheduled habits and the interactive windowsill. Compare desktop and mobile layouts against both supplied clips.

## Reference review
The light and dark clips show the same hierarchy. Artwork rewards progress, the colored habit cards are immediately actionable, and the water and mood controls sit alongside them. The public site also leads with natural-language capture. Keep the windowsill and cat as Sill's own identity.

## Implemented
Today and Habits share local check-ins. Choose a plant, area, weekdays and target. Reorder, archive and restore in Habits. The first five active plants fit the window. All scheduled habits count toward waking the cat.
Growth milestones are 1, 3, 7, 14 and 30 scheduled completions. Rest credits are derived from history. Changing a target or schedule applies it to earlier check-ins too.
Run node scripts/growth.test.mjs from app for the synthetic 30-day checks. Run python ../qa.py with the static app on port 3200 for browser checks in a disposable profile.

## Next priorities
1. Quick capture with an editable destination and undo, starting with tasks and appointments.
2. Week calendar with drag to reschedule and a keyboard alternative. Show the next event on Today.
3. Add working mood and sleep controls alongside water. Carry the same palette into the journal and history.
4. Build the reading shelf and vision board with original artwork. Keep unfinished navigation out of the launch build.
