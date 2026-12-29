# Scope

The title opens Original in the integrated preview. The fan edition opens Sandbox. Private playtesting precedes any release. See [scope and permissions](LICENSE_REVIEW.md).

Original preserves upstream gameplay with isolated storage and local routing. Unlimited applies recursive cutting only in the main campaign. Sandbox uses the game’s current level generator to supply a starting cast and optionally the next puzzle. It has a separate, persistent board. A full board unlocks the trash can for spare pieces. Sandbox records each discard as an undoable edit and keeps it out of the campaign trash history. There is no new physics system. See CONTROLS.md for play instructions, ARCHITECTURE.md for inheritance, persistence and limits.

## Local achievements

Both expansion modes keep their own registry progress. Use Sandbox to pursue the complete collection. Completed entries include the time of the first unlock. Names stay visible. Descriptions stay hidden until earned. The trophy list filters by status, sorts by date, name or progress, and shows normalized progress and total completion. Icons are drawn locally using a small collection of original tile, face and star designs. The optional notification sound uses the existing game UI effect.

A puzzle counts once per attempt, after a successful placement on a completely occupied, collision-free board. Replaying a puzzle is another attempt. Spawning, deleting and changing dimensions invalidate that attempt for puzzle awards. Undo does not erase attempted placements, cuts or mistakes from the record. A placement includes a move accepted on the board. Rejected actions cannot count as accepted placements. Lifetime counters stay independent of undo snapshots.

| ID | Name | Condition |
|---|---|---|
| atom | Atomic | After a cut, all starting material including spares is present as single cells. No placement required. |
| one | One at a Time | Every accepted placement since puzzle start was a single cell and the full board consists only of single cells. Spares may remain intact. |
| five | Overqualified | Five qualifying single-cell finishes. |
| cuts | Industrial Scale | 1,000 executed seams, including automatic cuts. |
| auto | Assembly Line | 100 selected inputs fully split by the queue. |
| peak | Population Crisis | 100 active pieces after spawn or cut. |
| creator | The Creator | Spawn a validated custom character. |
| identity | Identity Crisis | Spawn two complete eye-pair and mouth groups on one body. |
| arms | All Thumbs | Spawn at least four arms on one body. |
| bare | Faceless | Spawn without eyes or mouth. |
| legs | Long Legs | Spawn with at least one leg at scale 2. |
| undo | Reconsideration | Undo 100 distinct cuts. Redo followed by undo of the same cut counts once. |
| circle | Full Circle | Reconstruct all divisible starting roots in the same attempt, with all whole simultaneously. |
| matter | Conservation of Matter | Rebuild one full root from multiple pieces without missing indices. |
| heart | Change of Heart | Rebuild a complete root entirely from single cells. |
| hundred | Overengineering | Finish with at least 100 executed seams in this attempt. |
| minimal | Minimalist | Finish with zero executed seams. |
| perfect | Perfect Fit | Finish without a rejected board drop or failed tap fit. |
| pixels | Pixel Artist | Spawn a custom 100-cell body. |
| family | Family Reunion | Glue a whole family together. |
| quiet | An Ordinary Day | Accumulate 600 active foreground simulation seconds with pieces and no executed cut. Pauses do not count. |
| why | Why? | Reconstruct and recut the same root 50 times. |
| wins | Veteran | Finish 25 puzzles. |
| all | Completionist | Earn the other 23 entries. |

For overlapping Phase 2 suggestions the earlier explicit table determines the names and criteria. Reconsideration means undo. Restorations have a separate statistic. No global rarity estimates are displayed.

## Bin practice and sound

Unlimited and Sandbox offer separate main and bin selectors. Entry still requires main level 20 or higher. Bin uses the native puzzle data, cut budget, distinct body counter, hints, transitions and progression. A jump replaces the unfinished bin round. Only solving the next unearned round advances the save. The main board remains parked. The sound preference is local to each mod mode, with the existing pickup retained. Original has neither modification.
