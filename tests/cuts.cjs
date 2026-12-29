const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41711');
    await p.act('#startBtn');
    await p.advance(10);
    await p.shot('unlimited');
    const result = await p.evaluate(() => {
      const { G, advance, enterCutMode, chooseCutTarget, startCutFx } = __bp;
      __bp.manual(true);
      let n = 0,
        area = () => G.pieces.reduce((v, p) => v + p.cells.length, 0),
        total = area();
      for (;;) {
        let q = G.pieces.find((q) => q.cells.length > 1);
        if (!q) break;
        window.__cutStyle = n % 2 ? 'tear' : 'scissors';
        enterCutMode();
        chooseCutTarget(q);
        advance(0.6, 25);
        const seam = { axis: q.w > 1 ? 'v' : 'h', k: 1, dir: 1 };
        startCutFx(q, seam);
        startCutFx(q, seam);
        advance(14, 20);
        if (
          ++n > 40 ||
          area() !== total ||
          G.cut ||
          new Set(G.pieces.map((q) => q.id)).size !== G.pieces.length ||
          G.pieces.some((q) => !q.m || !q.cells.length || !q.m.geo.attributes.position.count)
        )
          throw Error('Bad cut ' + n);
      }
      enterCutMode();
      chooseCutTarget(G.pieces[0]);
      return { n, total, size: G.pieces.length, rejected: !G.cut?.p && G.pieces.every((p) => !p.canCut) };
    });
    console.log(result);
    assert.equal(result.total, result.size);
    assert(result.rejected);
    await p.shot('atomic');
  } finally {
    await b.close();
  }
})();
