# Selective integration

**비공개 검토용 제안입니다.** 원작 파일은 reference 폴더에 그대로 두었습니다. 검토용 저장소의 upstream 브랜치와 main 브랜치를 비교하세요. 원작만 수정하는 패치는 없습니다. 최신 무제한만 시험하려면 main 브랜치에서 아래 빌드 명령의 마지막 인수를 unlimited로 지정하세요. 원작과 합칠지는 플레이 후 결정하실 수 있습니다. 기존 서비스에 적용하기 전에는 지역 정책과 저장 키를 별도로 검토해 주세요.

### Play and inspect

Extract the developer kit. The unpacked mod source is under source. The Git bundle carries its review history and the source reference. To rebuild from the kit root without Git, use `node source/build.cjs source/reference trial integrated`. Use a fresh output path. The standalone review checkout has the same layout as source.

```sh
git clone -b main source/Workshop.bundle review
cd review
git log --oneline origin/upstream..main
git diff --stat origin/upstream main
node build.cjs reference playable integrated
node preview.cjs playable
```

Node and Git are only needed for engineering work. Use http://127.0.0.1:41713/ after starting the optional server. Use a second terminal for tests. No external dependencies are needed to build.

### Boundaries

The latest verified [upstream](https://github.com/aaffffffffff123-lang/block-puzzle/commit/792289aa64dc8543869220da6c5542e1b80c9fd9) is 792289aa64dc8543869220da6c5542e1b80c9fd9. The earlier patcher targeted e8dde8d6eb41dafb380e5a205f8d39cdb8ef9e6c. The review base 1b5322a35f767df0bdea668713d785fcb72d511c contains ten verified blobs under reference. It is a source snapshot with a local commit ID. Neither optional recording nor the external Arcade service is in the reference. No upstream copyright or license has been reassigned.

The private review repository presents a curated sequence and omits the owner's old development history. main, develop and integration-preview start at the reviewed tip. upstream-fixes equals upstream. The local working repository retains its full history. Use `git diff origin/upstream..origin/upstream-fixes` to verify the empty fix delta.

| Order | Review commit | Depends on |
|---|---|---|
| 1 | 60a025f · Body model | No browser |
| 2 | aeba0f4 · Registry and saves | Model, game moods and storage |
| 3 | 23c2da0 · Gameplay lifecycle | Model, records and upstream closure |
| 4 | f5204e8 · Rendering and attachments | Game mesh factories and lifecycle |
| 5 | fc6ecc6 · UI and localization | Lifecycle and language attribute |
| 6 | cedef56 · Builder and insertion points | First five, pinned upstream |
| 7 | cd572ec · Creator | Adds the final file needed by Sandbox |
| 8 | e075a7b · Browser tests | Full profiles |
| 9 | Documentation and issue templates | Optional |
| 10 to 12 | eacc792, 1f52300, eea1ea8 · Impact audio and checks | Main builder, UI and records |
| 13 | adfcaa5 · Bin practice | Separate bin patch, UI and builder |
| 14 | Preview 2 verification and documentation | Updated rescue test and guides |

For the current Unlimited build use main with the unlimited profile. The historical unlimited-only branch and six-commit rehearsal below predate the new sounds and bin selector.

The first six together support Original and Unlimited. The achievement module runs without Sandbox. The creator calls the existing spawn path, which emits awards through records. Completely removing records would require splitting the persistence and award functions or supplying an adapter. Intermediate source commits are for review. Only the documented profiles are launch targets.

### Rehearsal

Run these alternatives from the review clone above. The patches live beside source in the developer kit. Each output directory must initially be absent or empty.

```sh
git switch -c try-unlimited origin/upstream
git cherry-pick 60a025f aeba0f4 23c2da0 f5204e8 fc6ecc6 cedef56
node build.cjs reference campaign original
node build.cjs reference extended unlimited
git switch -c try-full origin/upstream
git apply --check ../patches/full-integration/workshop.patch
git apply --index ../patches/full-integration/workshop.patch
git diff --cached --exit-code origin/main
node build.cjs reference combined integrated
node build.cjs reference standalone fan
```

Alternatively apply numbered individual patches in ascending order using `git am` on the clean review base. Use one route per worktree. On an actual game checkout, apply additions in a separate directory and pass the path of the game root in place of reference. The patch adds a builder and modules. The builder produces the modified HTML. Do not replace the live upstream tree. For an individual profile, the static assets include all of its mode pages and child worlds.

### Adoption and rollback

Keep the upstream Start action. Add the title choices only after sign-off. Confirm the region service, external Arcade navigation and audio permissions with the developer. A supplied valid local recording is checked against the manifest. Keep mode prefixes for the new games. An official site wishing to use existing progress must deliberately bind only Original to its existing save origin. No release script writes public saves.

The two supported source revisions have shifted injection locations. See patch.cjs for the anchor table. Future changes to the boot closure, material ownership, end-of-level transition, guide, or world URLs require a new pin and review. Do not disable the source checks. The build normalizes Windows text line endings before verification.

Rollback by stopping preview.cjs and reverting to the previous static directory. Discard only the disposable review worktree or use a fresh clone. To roll back published changes in a shared branch use new revert commits in reverse dependency order. Preserve saves and preset exports. No deployment, ownership transfer or collaborator changes were performed.
