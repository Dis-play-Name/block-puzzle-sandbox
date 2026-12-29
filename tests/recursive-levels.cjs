const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41712, 41711]) {
      const p = await page(b, 'http://127.0.0.1:' + port + '/?qa');
      p.setDefaultTimeout(5000);
      await p.act('#startBtn');
      await p.advance(11);
      for (const level of [2, 3]) {
        console.log(port, level);
        console.log(
          await p.evaluate(
            async ({ level, port }) => {
              const { G, advance, putDown, enterCutMode, chooseCutTarget, startCutFx, startDrop } = __bp;
              __bp.manual(true);
              const step = (n) => {
                for (let i = 0; i < n; i++) {
                  lab.testTick(0.09);
                  lab.frame(0.03);
                }
              };
              if (level === 2) {
                if (port === 41712) lab.reset(2);
                else {
                  __bp.setupLevel(2);
                  __bp.startIntro();
                  advance(12);
                }
              }
              if (G.level !== level) throw Error('wrong level');
              const total = G.pieces.reduce((a, p) => a + p.cells.length, 0);
              let cuts = 0;
              while (G.pieces.some((q) => q.cells.length > 1)) {
                const q = G.pieces.find((q) => q.cells.length > 1);
                enterCutMode();
                chooseCutTarget(q);
                step(10);
                startCutFx(q, { axis: q.w > 1 ? 'v' : 'h', k: 1, dir: 1 });
                step(150);
                if (++cuts > total || G.cut) throw Error('cut stalled ' + cuts);
              }
              if (G.pieces.length !== total) throw Error('area');
              for (let i = 0; i < G.N * G.N; i++) {
                const q = G.pieces.find((q) => !q.pos);
                putDown(q, { x: i % G.N, y: Math.floor(i / G.N) }, null, true);
                step(6);
              }
              step(40);
              const extra = G.pieces.filter((q) => !q.pos);
              for (const q of extra) {
                startDrop(q);
                step(30);
                if (G.dropping) {
                  await new Promise((r) => setTimeout(r, 300));
                  step(40);
                }
                if (G.dropping) throw Error('drop stalled');
              }
              step(50);
              advance(0.2);
              return { cuts, total, extra: extra.length, mode: G.mode, level: G.level };
            },
            { level, port },
          ),
        );
        await p.act(port === 41712 ? '#nextPuzzle' : '#nextBtn');
        await p.advance(16);
        assert.equal(await p.evaluate(() => __bp.G.level), level + 1);
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
