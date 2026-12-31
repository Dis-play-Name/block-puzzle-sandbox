# Block Puzzle Workshop

An unofficial mod of [Block Puzzle](https://aaffffffffff123-lang.github.io/block-puzzle/) by 혐규 (Hyeomgyu). Cut pieces down to a single square, build your own characters, or play the original puzzles.

**[Download the Play ZIP](https://github.com/Dis-play-Name/block-puzzle-sandbox/releases/download/v0.4.0-preview.2/Workshop-0.4.0-preview.2-Play.zip)** · [Controls](docs/CONTROLS.md) · [한국어 조작법](docs/FEATURES_KO.md) · [All releases](https://github.com/Dis-play-Name/block-puzzle-sandbox/releases)

Extract the ZIP and open `index.html` in Chrome. Each mode has its own save.

| Mode | How it plays |
| --- | --- |
| Original | Start the campaign with its usual scissors limit. |
| Unlimited | Replay the campaign with unlimited cuts, including pieces you’ve already cut. |
| Sandbox | Draw characters, split or glue pieces, and change the board size. The board stays open when full. |

The bin opens at level 20. Enter with empty hands, then tap the level number inside to practice a bin puzzle.

## 한국어

혐규님의 블록 퍼즐을 바탕으로 만든 비공식 팬 모드입니다. 위의 **Play ZIP**을 받아 압축을 풀고 Chrome에서 `index.html`을 여세요. **무제한**에서는 한 칸이 될 때까지 블록을 자를 수 있고, **샌드박스**에서는 캐릭터를 직접 만들 수 있습니다.

## Build from source

With Node.js 24, run these commands from the repository root. The output folder must be empty or new.

```sh
node build.cjs reference playable integrated
node preview.cjs playable
```

Open [localhost](http://127.0.0.1:41713/). Use the same browser and address to keep your saves.

[Architecture](docs/ARCHITECTURE.md) · [Test results](docs/TEST_RESULTS.md) · [Known issues](docs/KNOWN_LIMITATIONS.md) · [Credits and permissions](docs/LICENSE_REVIEW.md)
