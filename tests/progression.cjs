const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41710, 41711, 41712]) {
      const p = await page(b, 'http://127.0.0.1:' + port);
      await p.act('#startBtn');
      await p.advance(12);
      const result = await p.evaluate(async (port) => {
        const { G, advance, putDown, startDrop } = __bp;
        __bp.manual(true);
        if (port === 41712) lab.cfg.progress = true;
        for (const q of G.pieces) {
          const plan = port !== 41712 ? G.plan[q.block] : G.plan[Object.keys(G.plan)[G.pieces.indexOf(q)]];
          if (plan?.pos) {
            putDown(q, plan.pos, null, true);
            advance(0.45);
          }
        }
        advance(3);
        if (port === 41712) {
          for (const q of G.pieces.filter((p) => !p.pos)) {
            startDrop(q);
            advance(4);
          }
        } else {
          if (G.mode !== 'dispose') throw Error(G.mode);
          for (const q of G.pieces.filter((p) => !p.pos)) {
            startDrop(q);
            advance(7);
            await new Promise((r) => setTimeout(r, 150));
          }
          advance(4);
          if (!G.picture) throw Error('no picture');
          __bp.nextLevel();
          advance(15);
        }
        return [G.level, G.mode, window.lab?.data.dates];
      }, port);
      console.log(port, result);
      assert.equal(result[0], 2);
      await p.reload();
      await p.waitForFunction(() => !!window.__bp);
      await p.act('#startBtn');
      await p.advance(10);
      assert.equal(await p.evaluate(() => __bp.G.level), 2);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
