# Controls

Open playable/index.html from the extracted private kit. Korean regional faces use a single movable drawing. See [Korean controls](FEATURES_KO.md).

Click or tap a piece, then a board cell. You can also drag. The face cell is the tap anchor. Dragging back off the board returns a placed piece to the tray. Select scissors, pick a piece and drag a straight stroke across a shared grid edge. Select scissors again to leave aiming. A placed piece returns to the tray as fragments after a cut.

Sandbox starts with a generated puzzle. The board stays open when full by default. Tools collapses the lower strip. Swipe the strip horizontally on small screens. Settings contains board size, progression, fragment behavior, speed, placement, effects, statistics and local unlock preferences. The trophy opens the achievement list.

* **Select** toggles multiple selection. Tap pieces to add or remove the gold highlight. Split selected queues just those pieces. With no selection Split all processes the eligible pieces. Stop cutting cancels pending work. An active seam finishes first.
* **Restore** selects the complete family of one fragment and reconstructs the root. **Glue** joins a selection that shares an edge in the original body. More includes family selection, duplication, return to tray, deletion and clearing the board. Rotation returns the result to the tray. Undo is the header arrow. Redo is at the end of the strip. The circular arrow asks before resetting the puzzle.
* **Character** opens the creator. Press a blank cell and drag to draw or start on a filled cell to erase. Use Face or Limbs, choose an attachment, tap the new anchor and adjust the offsets. Move face here brings its group to the chosen cell. Use the preset menu to load a saved design. Save preset replaces the selected entry. Duplicate saves another entry. Export and Import use local JSON.
* **+ Block** creates a seeded shape or spawns a saved character. Using the same seed and size repeats the shape.
* Keyboard shortcuts in Sandbox include P to cycle pieces, arrows to place at the origin and nudge, S for scissors, R to rotate, C for creator, Delete to remove, Ctrl+Z and Ctrl+Y for history, Escape to cancel. Use Tab and Enter on controls. Stroke direction and some editor operations still work best with a pointer.

## Reproducible gameplay capture

Use a fresh browser profile, Sandbox, Start. Keep the first 4×4 puzzle, default inheritance and progression off. Do not spawn, delete, resize or place a larger piece. Press Split all. Watch the scissors and tearing sequences reuse the newly created pieces. The starting five pieces cover 28 cells. The queue finishes with 28 separate 1×1 pieces. Atomic can unlock here. Inspect the trophy list to confirm One at a Time is still locked.

Tap a single piece and tap the top left board square. Repeat across each row until all 16 squares are filled. There are 12 spare pieces. One at a Time now unlocks. Perfect Fit is also possible. Open the trophy to see both dates. The board remains playable. This scenario uses no debug command, synthetic score, save edit or forced unlock. The automated reproduction in tests/demo.cjs accelerates simulation time and performs the placements with browser mouse events.

## Face placement update

Keep face is the new default. A complete face stays with its original anchor cell, shrinking only when it no longer fits. Custom face groups follow their first feature. Earlier saves using Inherit switch once to Keep face, with standard fragments reassigned from root cells. Other explicit rules remain available under Settings, After cutting. Unlimited always keeps faces together on the main board. Original Mode is unchanged.

## Finishing a Sandbox puzzle

After filling the board, drag each leftover piece onto the bin or tap the piece and then the bin. Once the tray is empty, choose Next puzzle. Settings also offers Advance after the last discard. The full board remains editable while you decide. A discarded piece can be recovered with Undo before advancing.

## Cutting again

Choose scissors, tap a piece with at least two cells and drag along an internal seam. When the animation finishes, choose scissors again to cut either child that still has multiple cells. This also works for tray leftovers after the board fills. Wait for the brief board reaction in Unlimited. In Sandbox, enable cutting placed pieces to work directly on the board.

## Choosing a level

Use Choose level on the title screen or in Settings, or press the level number above the board. Browse in groups of 20 or type a number from 1 to 1000. The outlined number marks the current puzzle. Select a different number and press Play level to replace this board and its undo history. Cancel keeps the board. Finish any current cut or discard before switching.

Sandbox saves the board itself. Unlimited restarts the chosen puzzle on reload. Clearing a later puzzle in Unlimited advances the campaign beyond it. Replaying an earlier puzzle returns to your furthest level on completion. The picker limit bounds the upstream generation work and replay grid. Normal progression can continue past it.

Escape cancels the active selection, aiming or queued cuts first. A seam already in motion finishes. With nothing to cancel, Escape toggles Pause. Dismissing Settings opened from Pause leaves the game paused.

## Inside the bin

Choose main level 20 or higher. With no piece selected and no cut running, tap the metal lid or the first-visit Into the bin prompt. The bin starts at its own Level 1. Place as many distinct characters as the counter requires while filling the unbroken squares. Use Hint for the original route. Bin Level 1 has no scissors. Level 2 grants one cut. Sandbox tools and unlimited cuts apply to the main board.

In Unlimited and Sandbox, tap the level number inside the bin or open Pause → Choose bin level. Choose a tile or type a number from 1 to 1000. Press Play level to replace the unfinished round. Cancel keeps it. Other levels are practice. Resume level takes you to your saved round. Finishing that round earns the next tile.

Pause and choose Back to the original world to return to the main puzzle. After the first visit, Pause also offers Go down into the bin on eligible main levels. Finished bin rounds are saved separately per mode. To discard a leftover on a full Sandbox board, select it before tapping the lid or drag it onto the bin.

## Return to the title screen

In Sandbox or Unlimited, open Pause and choose Title screen. Confirm to reload the title menu or cancel to stay paused. Sandbox keeps the last saved board and clears undo history and queued cuts. Unlimited restarts the saved level. Leaving the bin this way keeps completed rounds and returns to the main title. Reenter the bin to restart the unfinished round.

## Impact sounds

Open Pause → Settings → Sound on the main board. Natural uses a wooden tap for board placement, a hollow metal impact for discards and a heavier contact for the plate during the Unlimited transition. Pick up the same piece to compare pickup and placement. Choose Classic for the original mix. Each mode remembers your choice.
