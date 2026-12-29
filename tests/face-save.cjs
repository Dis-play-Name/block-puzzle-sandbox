const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712/?qa');
    await p.act('#startBtn');
    await p.evaluate(() => {
      __bp.manual(true);
      lab.cfg.rule = 'Inherit';
      lab.schedule([__bp.G.pieces[0]]);
      for (let n = 0; lab.busy && n < 600; n++) {
        lab.testTick(0.15);
        lab.frame(0);
      }
      if (__bp.G.pieces.filter((p) => p.hasFace).length !== 9) throw Error('setup');
      delete lab.data.faceVersion;
      lab.persist();
    });
    await p.reload();
    await p.waitForFunction(() => !!window.__bp);
    await p.act('#startBtn');
    const r = await p.evaluate(() => [
      lab.cfg.rule,
      __bp.G.pieces.length,
      __bp.G.pieces.filter((t) => t.hasFace).length,
    ]);
    console.log(r);
    assert.deepEqual(r, ['Keep face', 9, 5]);
    const a = await p.evaluate(() => {
      __bp.manual(true);
      const d = lab.single(lab.makeBody(1), 0);
      d.c = [
        [0, 0],
        [1, 0],
      ];
      d.features[1].x = 1;
      lab.spawn(d, true);
      const root = __bp.G.selected.record.root;
      lab.schedule([__bp.G.selected]);
      for (let n = 0; lab.busy && n < 600; n++) {
        lab.testTick(0.15);
        lab.frame(0);
      }
      return __bp.G.pieces
        .filter((t) => t.record.root === root)
        .map((t) => t.m.bits.length)
        .sort();
    });
    console.log(a);
    assert.deepEqual(a, [0, 3]);
  } finally {
    await b.close();
  }
})();
