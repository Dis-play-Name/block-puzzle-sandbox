# Architecture

The release build uses build.cjs and namespaced keys for each profile and mode on one origin. The static Original page loads the native game, offline region choice and two opt-in title choices. The shared language preference is intentional. See [integration](INTEGRATION_GUIDE.md). The following engineering notes also describe the older local server.

The historical patcher in the working repository reads only a fixed manifest from a separate source directory. It checks Git blob IDs before serving. These identify versions, not trustworthiness. Only use a trusted checkout. Three loopback ports separate storage and subdocuments. patch.cjs inserts mode-specific hooks at known source lines. A mismatch stops startup. Original bypasses injection. No service worker, account, network API, remote icon or tracking code was added.

## Mutation boundary

core.js validates seam direction, bounds, state, target, membership, uniqueness and exact set equality using partsFor. A finite campaign hint budget remains. The main game does not decrement it. Bin keeps its original rules. The original stroke, topology, split mesh, effects, sound and return flights still run. Hints return unknown after fragmentation to avoid claiming an invalid one-seam plan.

engine.js uses a queue of pieces updated with actual children from performCut. It chooses central seams along the longer axis. Only one parent can be active. The next parent waits for the tray to settle. Cancellation cannot interrupt a mesh swap. Animation speed uses small simulation steps. Lifecycle events pause rendering while hidden. The max character count is checked before scheduling and again before each cut.

model.js stores immutable root designs. Each active item records its own ID, root ID, ordered indices into that root, orientation and design. Each cut maps the child's normalized coordinates back through the seam offsets. The root indices travel in that order through rotations. Glue requires a connected subset of one root. Restore requires every original index still present. A deleted cell must be recovered with undo. The board validator checks duplicate root indices, geometry after rotation, collisions and bounds. Resizing retains all pieces in the tray. The standard square tray supports sides 2 through 12. Relaxed placement broadens snapping and keeps collision and board integrity.

History stores at most 32 logical snapshots. The editor has 40 independent edit snapshots. A move or cut cannot lower career totals. Ineligible attempts stay ineligible through undo. Redo does not generate unlock events. Reset discards board history. Saves omit queues, renderer internals and history. After reload a cut resolves to its last committed boundary. Saves use workshop.v1 and workshop.v1.previous with a consistency checksum, schema and size limits. This detects accidental changes and is not an anti-cheat mechanism. Unknown newer versions block writing. Campaign progression continues to use upstream records within each isolated origin.

## Attachments

actors.js borrows upstream face materials, pupil meshes and limb templates. It crops eye and mouth regions from the same animated expression atlas. The feature identity is the item ID and array index. A feature belongs to one integer body cell with a local offset. When cutting, the child containing that cell owns it, regardless of projected overhang. During native split animation custom pivots ride the corresponding half. The editor uses a private scene and camera with the same renderer, then restores the gameplay viewport. It does not add a playable item or count a spawn.

* Original uses upstream torn faces and limb allocation. The immediate seam is retained for rebuilding via binPieceFrom. The native algorithm assumes a conventional face.
* Inherit creates a full independent set on every connected child.
* Preserve keeps just the source features whose cell belongs to each child. Unedited bodies use the editor's default rig as their source.
* Regenerate starts from Preserve and fills missing feature kinds according to the two switches. Custom aftermath uses fresh native slab geometry to avoid recursive mesh growth. This loses some persistent torn edge detail. Effects use the closest palette entry for custom colors.

## Preset schema

UTF-8 JSON, version 1, maximum input 32 KiB. Up to 40 local presets. Name contains 1 to 36 characters. Body c contains 1 to 100 distinct, orthogonally connected [x,y] pairs on a 12×12 maximum canvas, measured from top left. Color is six-digit hex. Mood is auto or an upstream MOODS key. Up to 24 features use k values 0 to 6 for left eye, right eye, mouth, left arm, right arm, left leg and right leg. Coordinates x,y identify a body cell. Offsets u,v range from −0.4 to 0.4 cells, a is degrees from −360 to 360, s is scale 0.4 to 2 and g is face group 0 to 7. Unknown fields are discarded on preset import. Example of a valid faceless single cell follows.

~~~json
{"v":1,"name":"Pebble","body":{"c":[[0,0]],"color":"#1dbfae","mood":"auto","features":[]}}
~~~

## Rarity

The registry uses stable IDs. A future optional read-only provider could return aggregated unlocked and eligible counts keyed by these IDs with a measurement date. There is no provider, upload or global percentage in this release.

## Practice and impact playback

bin-patch.cjs modifies the separately loaded bin script in the two mod modes. The selector is guarded by canChooseRound. restartRescue fades out, nextRound rebuilds the mold and cast, and the native arrival restores input. The saved frontier is nextBinLevel(), derived from TILES.list.length. A practice win goes through the kiln with a transient tile. It cannot append to the list or set the film flag. The tile's private texture and top material are disposed on return. Shared geometry stays cached. The following round is checked against the frontier again. The native generator supplies transformed puzzles past 200.

patch.cjs checks and embeds nine short mono PCM files at 24 kHz. src/impacts.js decodes on demand per Web Audio context. Each bank avoids immediate sample repeats. Piece size affects pitch and level. At most four sampled impacts can overlap. This limit excludes native voices and synthesized mechanics. The game owns the audio graph. Bin puzzle play retains upstream sounds. Loading an older v1 record verifies its checksum before defaulting the missing natural setting to true.
