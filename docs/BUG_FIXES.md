# Findings

원작의 블록 텍스처가 사라지는 현상은 재현하지 못했습니다. 실제로 확인한 문제는 로컬 배포 파일 누락, 모드의 잠긴 업적 표시, 한국판 캐릭터 편집이었습니다. 원작에 적용할 별도 수정은 없습니다.

## W01 · Locked targets · Confirmed mod regression · Low

In RC9 open the trophy before unlocking any goals. Nine locked entries expose target counts. Names should remain visible and requirements hidden. The renderer assigned the true goal to the progress element. src/ui.js now uses a normalized meter only after progress starts. tests/gestures.cjs and tests/site.cjs verify locked labels. src/records.js also requires at least one accepted single placement per board square before One at a Time can qualify, in addition to the full collision-free board and single-only history. This last check is defensive.

## H01 · Local resources · Hosting or environment issue · Medium

Launch the older source-only server and inspect the network log. Both icon paths and the sibling Arcade region script returned 404. A clean local copy of the latest game also lacks the sibling service. Expected a self-contained preview. This was an incomplete local asset set and a site-root path assumption. build.cjs and upstream.json verify and copy the PNGs with their original names. src/edition.js handles local selection. tests/site.cjs exercises both languages and the nested iframe. No failed HTTP responses in the covered session. This does not establish that the original public site has a broken body texture.

## W02 · Regional character edits · Confirmed mod regression · High

In the first private candidate under Asia/Seoul create a character, change the face cell and remove an arm. The regional renderer still assigned the stock model. src/actors.js returned before applying the design. Its cut path also skipped the regular split animation hook. patch.cjs now connects the native regional limb factory and full drawing to the chosen cell, including the direct cut path. src/editor.js and src/ko.js expose whole-picture controls in this edition. tests/regional.cjs moves a face, changes scale, removes an arm, splits seven cells, counts one face and three limbs and compares the restored character. See the regional capture in the kit.

## V01 · Missing body texture · Unconfirmed observation

Open the same level in the clean snapshot and in the expansion, wait for the introduction, inspect the piece tops and check the projected mesh. Compared five starting meshes on desktop and touch. Visible roots, 512-pixel cap maps, nonempty data and finite UVs in the tested builds. The newer upstream already changes canvas pixel retention. No controlled reproduction of disappearing body textures, bad UVs, shadows or device-specific z-fighting. No replacement artwork or upstream rendering patch. A useful report would identify the device, edition, level and last action.

## Scope

Regional artwork and finite bin budgets are intended behavior. Missing optional Utopia recordings and inconclusive recursive hints are existing limitations for this package. The empty upstream-fixes branch delta is deliberate. No verified defect in the original source was found or patched.
