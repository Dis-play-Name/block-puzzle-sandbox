# Private preview verification

**검증 요약** · 원작과 첫 판의 모양과 가위 수가 일치했습니다. 무제한과 샌드박스에서 2, 3레벨의 모든 블록을 나누고 4레벨로 넘어갔습니다. 세 모드에서 휴지통 3단계까지 진입했습니다. 모바일은 브라우저 에뮬레이션입니다. 실기기와 외부 배포 환경은 추가 확인이 필요합니다.

## Preview 2 verification

The focused pass covered 13 distinct scripts. All passed on the final run. Previous performance and stress figures below are historical.

* bin-picker and rescue used desktop Unlimited and emulated touch Sandbox. Selected levels 20, 201, 1000, 2 and 5. Checked cancellation, invalid 1001, restart, resume, upstairs piece IDs, cells and positions, re-entry and the level-specific cut budget. Completed level 1 normally, replayed it through the full transition and compared the earned tile list. Reached level 3 through the level 2 guided cut in all modes. One Original run timed out waiting for the animated hint button to stop. The test now checks visibility, enabled state and hit target before using pointer input at its center.
* impacts recorded three board contacts and two bin impacts in each mod mode, plus one Unlimited plate. Verified mute, four-voice cap, cleanup, Classic reload and non-silent Web Audio renders. registry checked preference migration and invalid types. The full discard was auditioned using isolated effect renders at measured game event offsets. This excludes music and character vocals. No claim of device-independent loudness or complete mix clipping protection.
* profiles opened the four builds, site ran on both integrated and fan builds, and compare checked Original against the reference. regional, demo, bin-live, bin-unlock, levels and title covered regional rendering, puzzle play, bin access and navigation.

Run tests/bin-picker.cjs and tests/impacts.cjs with WORKSHOP_URL as described below.

## Preview 1 evidence

The release pass covered 26 distinct mod test scripts including a benchmark and a coarse stress run. All returned success in their final scoped runs. Separate upstream data checker passed 200 layouts and 1,572 valid hints. These are script counts, not a promise that every scenario is covered. Chrome 159.0.8154.113 on Windows, Node 24.14.1, Playwright Core 1.66.1. Desktop 1200×800, touch emulation 390×844 including DPR 2, regional landscape 844×390. The initial integrated candidate and the corrected regional build were both used. The demo video is a silent screen recording of the standard edition on the first candidate, accelerated with the native game clock. UI actions and actual board placements caused the unlocks.

| Feature | Status | Evidence |
|---|---|---|
| Native first board and budget | Passed | compare, progression. Original vs clean file geometry counts 1428, 1908, 1428, 948, 1428, same cells, colors, faces, visibility, 4×4 board and zero level-one cuts. All three reached level 2 and reloaded. |
| Main cutting and restrictions | Passed | cuts, faces, recursive-levels. 23 seams produced 28 singles with five faces. Indivisible target refused. Levels 2 and 3 took 24 and 26 cuts, then 13 and 15 discards in both expansions. Reached level 4. |
| Split queue, selection, undo and cancellation | Passed | state, gestures, keyboard. Placed concave split, freed cells, glued siblings, reloaded mid-queue, refused reset while busy, cancelled pending work, exercised keyboard and touch. |
| Persistence and cleanup | Passed | reset, state, face-save. Recovered previous save on corruption, migrated face rule, reset scene and stored stain counts to zero through reload. Mode isolation checked with a foreign bp.level sentinel of 37. |
| Levels, title, trash and progression | Passed | levels, title, bin, bin-live, bin-unlock, rescue. 19 locked, 20 open. Two bin rounds completed, undo, restart, up, down, reload, one native cut, skip and round 3 in Original, Unlimited and Sandbox. |
| Editor and restoration | Passed within tested flows | editor, state, engine, regional. Rotation, mirror, edit undo, import and export, custom shape, expressions, asymmetric limbs, five invalid designs, 1 and 100 cells, all inheritance options. Hand-drawn character with one arm, two legs and one moved face split to seven singles and restored. |
| Exhaustive animation and editor fidelity | Partial | Idle and Run exercised. Poses use the game rig. Extreme overlap, every mood, exact torn surfaces, every preset operation and prolonged drawing gestures remain unverified. |
| Awards | Passed within tested flows | registry, gestures, demo, bin-unlock. 24 IDs and thresholds, no circular Completionist, duplicate calls, hidden conditions, filters, sorting and recovery. Atomic before placing, One at a Time after 16 mouse placements. Resized 2×2 spawned boards did not earn win, minimal, perfect, Atomic or One at a Time. |
| All lifetime unlocks by real play | Partial | Long-term counters tested at thresholds. Industrial Scale reached through 1,012 cuts. No complete manual collection. |
| Integrity under load | Passed | model, thousand. 5,145 generated splits plus 1,012 native accelerated cuts with area, IDs and nonempty geometry checks. 220 restore, duplicate and delete cycles. Audio off and coarse simulation for that run. |
| Static delivery | Passed locally | site, profiles, compare. File launch and menu traversal in four profiles. Nested localhost pages, sandboxed iframe, Korean and English flows, no HTTP failures or unexpected outbound asset requests in those flows. No actual external host. |
| Browser coverage | Partial | Matching Playwright drivers started all three boards in Firefox 159 and WebKit 27.2. Chromium received full coverage. No physical devices or Safari certification. |
| Audio, visuals and resource lifetime | Partial | Meter on gesture runs observed 47 simultaneous source nodes on desktop and 46 on touch, across all sampled effects. These are nodes, not separate voices. No objective clipping or full session leak certification. Console monitored in site tests. |
| Original worlds and global availability | Partial | No full Utopia run, IP gate, two march recordings, physical mobile, save quota matrix or full campaign sweep. |
| Online deployment and official adoption | Deferred | Owner review required. No remote actions. |

### Performance

Each mode measured in a new page using the same 90 animation intervals after an accelerated intro. Warmup, GC and scene variation affect single samples. Startup ends at the upstream test API. Heap is sampled JS MB and excludes GPU and browser overhead. Earlier runs used the older upstream and patcher. Differences include upstream changes.

| Mode | Startup ms before → after | FPS | p95 ms | Peak heap MB |
|---|---|---|---|---|
| Original | 1953 → 2165 | 60 → 60 | 17.0 → 17.4 | 79.5 → 98.6 |
| Unlimited | 579 → 557 | 60 → 60 | 17.2 → 17.2 | 78.1 → 95.9 |
| Sandbox | 491 → 471 | 60 → 60 | 17.0 → 16.9 | 76.5 → 93.4 |

A separate cold Sandbox run took 1756 ms. Synthetic single-cell racks, 90 intervals each. Cleanup measured after reset and forced JS GC. Save and load here cover record serialization and reading, excluding scene construction.

| Cells | Earlier FPS → final | p50, p95, p99 ms | Calls | Peak → clean MB | Build ms | Save, load ms |
|---|---|---|---|---|---|---|
| 50 | 60.4 → 60.0 | 16.7, 17.4, 18.3 | 1011 | 93.5 → 44.7 | 150 | 0.3, 1.3 |
| 100 | 60.3 → 60.1 | 16.7, 17.4, 17.8 | 1994 | 133.7 → 45.0 | 280 | 0.5, 1.6 |
| 250 | 60.5 → 60.2 | 16.7, 18.3, 22.6 | 4966 | 269.2 → 45.4 | 673 | 0.7, 2.4 |
| 500 | 34.0 → 35.2 | 28.3, 29.9, 32.9 | 9873 | 437.4 → 46.2 | 1306 | 1.3, 4.2 |

At 500, the earlier run built in 665 ms and peaked at 307 MB. The first preview run took 1409 ms and peaked at 444 MB. The regression in transient cost merits profiling. Upstream retained texture pixels changed, but causality is unproven. All four resets returned to 43 geometries and 22 textures. The full stress run also ended at 43 geometries. No pooling or appearance reductions were forced.

### Reproduction

Install playwright-core@1.66.1 locally for tests with Chrome available. Run commands at the source root. Work artifacts go to the sibling work directory. Use the preview server on a disposable origin.

```sh
node tests/model.cjs
node tests/registry.cjs
node reference/tools/check-bin-rounds.cjs
node build.cjs reference site integrated
node tests/compare.cjs reference site
node tests/site.cjs site ../work/screens
node preview.cjs site
```

Set WORKSHOP_URL to http://127.0.0.1:41713/ in a second terminal. In PowerShell use `$env:WORKSHOP_URL='http://127.0.0.1:41713/'`. Run `node tests/demo.cjs`, `node tests/rescue.cjs`, `node tests/regional.cjs`, `node tests/bench.cjs` and `node tests/thousand.cjs --coarse`. Run the other named checks the same way. For profiles.cjs, build the four profiles in directories of the same names under one empty parent and pass that parent as its argument.

The first reset test used legacy keys. The revised test checks scoped saved marks. The first rescue test toggled Hint off while a guide could already be present. The rerun reuses an active guide. A mismatched Firefox driver timed out, then the locally matched driver passed. First Windows rehearsal rejected CRLF files, then normalized inputs produced equal bytes in all four profiles. See [integration](INTEGRATION_GUIDE.md) and [findings](BUG_FIXES.md).
