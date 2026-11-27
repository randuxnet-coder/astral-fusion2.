# ACTOR04e – device test 2026-11-27
Commit 4a68048e410c5f2152fa75773bcc32f48054f2e6.
User confirms +1 and +10 work; +25 freezes. Screenshot: 21/100, +10, 7126 ms; dry terrain and panel visible; only one rabbit discernible. Panel overlaps native controls. Device model not independently confirmed. No verified FPS or collision result.
Next: yield between insertions, avoid repeated save/redraw, measure geometry and rendering separately, verify distinct visible actors, integrate controls into existing menu. Keep preview isolation and production unchanged.

ACTOR05 acceptance ladder: 25 responsive, 50 optimization milestone, 100 load test, 500 exploratory, 1000 research only. No capacity claim without measured visible distinct actors and device responsiveness.

## ACTOR05a device test (65913c02)
User reports +1 and +10 initially occupy distinct locations, some partially below terrain, apparent size differences, then all except first disappear. Screenshot shows 55/100, +25, 47788 ms, one visible rabbit and overlapping shark controls. Count is not proof of rendered actors. Device model and FPS unverified. Next priority: trace bridge restore/animate and stable actor IDs, terrain height and scale; validate persistence before performance or higher limits.

## ACTOR05b source audit
02cz-3d.js animate rejects entries.length >24 and slices valid entries to 12; start rejects >360 indices or >12000 points; resolve rejects >200 indices per actor or >12000 points; insertCharacter rejects >2048 strokes and calls restore/remember/changed/n3Update for each insertion. These are confirmed source limits, not yet proof of the disappearance root cause. Next: isolate preview capacity policy across bridge, unique actor IDs, bounded geometry and terrain-aware placement; preserve production limits until regression and device tests pass.

## ACTOR05b continuation from 92b5c958
The branch already contains the initial animation-entry limit adjustment. Its native-file digest and byte count are synchronized at this checkpoint. Rollback reference: bee028fc. The next unit covers stable IDs and geometry, terrain-relative placement, batched updates and the load-test menu. Acceptance order: 25, then 50 and 100; 1000 is a research target. Device acceptance is pending.
