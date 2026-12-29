# Block Puzzle Workshop

**비공식 팬 모드 · 비공개 테스트**

압축을 풀고 **playable → index.html**을 Chrome에서 여세요. 시작하면 원작 퍼즐을 그대로 즐길 수 있어요. 자유롭게 잘라 보고 싶다면 **무제한**이나 **샌드박스**를 선택하세요. 설치나 로그인이 필요 없어요. [시작 안내](docs/START_HERE_KO.md) · [기능과 조작법](docs/FEATURES_KO.md)

**Unofficial fan mod · Private preview 0.4.0-preview.2**

Extract the developer kit and open **playable → index.html** in Chrome. Start plays the original campaign. Choose Unlimited or Sandbox to experiment. [Quick start](docs/START_HERE_EN.md) · [Features](docs/FEATURES_EN.md) · [Controls](docs/CONTROLS.md)

Source checkout only? Run `node build.cjs reference playable integrated` then open `playable/index.html`. For reliable saves run `node preview.cjs playable` and use [the local preview](http://127.0.0.1:41713/). Use an empty output directory.

Choose main level 20 in Sandbox or Unlimited. Enter the bin with empty hands, then tap its level number or use **Pause → Choose bin level**. On the main board, **Settings → Sound → Impact sounds** switches between Natural and Classic.

### Review

| 관심 분야 · Topic | 코드 · Source |
|---|---|
| 원작과 변경 지점 · Source and hooks | [Pinned files](upstream.json) · [Hooks](patch.cjs) · [Build](build.cjs) |
| 자르기 · Cutting | [Validation](src/core.js) · [Fragment model](src/model.js) |
| 샌드박스 · Board and history | [Engine](src/engine.js) |
| 캐릭터 · Character design | [Editor](src/editor.js) · [Animation](src/actors.js) |
| 업적 · Achievements | [Rules and records](src/records.js) · [UI](src/ui.js) |
| 한국어 · Localization | [Korean](src/ko.js) · [Title](src/entry.js) |

[Tests](docs/TEST_RESULTS.md) · [Fixes](docs/BUG_FIXES.md) · [Integration](docs/INTEGRATION_GUIDE.md) · [Limits](docs/KNOWN_LIMITATIONS.md) · [Rights](docs/LICENSE_REVIEW.md)

[Block Puzzle](https://aaffffffffff123-lang.github.io/block-puzzle/) by 혐규 (Hyeomgyu). [Original project](https://github.com/aaffffffffff123-lang/block-puzzle). 공식 통합 여부는 정해지지 않았습니다. Feedback is welcome through the private issue templates. Please keep the preview private.
