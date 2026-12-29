const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict'),
  { pathToFileURL } = require('node:url'),
  path = require('node:path');
(async () => {
  const b = await launch();
  try {
    for (const mobile of [false, true]) {
      const reports = [];
      for (const dir of process.argv.slice(2)) {
        const p = await page(b, pathToFileURL(path.resolve(dir, 'index.html')).href, mobile);
        await p.act('#startBtn');
        const r = await p.evaluate(() => {
          __bp.manual(true);
          __bp.advance(12);
          const { G } = __bp;
          return [
            G.level,
            G.N,
            G.cutsTotal,
            G.cutsLeft,
            G.pieces.map((q) => [
              q.cells,
              q.color,
              q.w,
              q.h,
              q.hasFace,
              q.m.geo.attributes.position.count,
              q.m.capMat.map.image.width,
              q.m.root.visible,
            ]),
          ];
        });
        console.log(
          mobile,
          dir,
          p.startup,
          r.slice(0, 4),
          r[4].map((q) => q[5]),
          p.errors.map((e) => e.slice(-66)),
        );
        assert(await p.evaluate(() => !window.lab));
        await p.shot((mobile ? 'touch-' : 'desktop-') + (reports.length ? 'preview' : 'reference'));
        reports.push(r);
        await p.close();
      }
      assert.deepEqual(reports[1], reports[0]);
    }
  } finally {
    await b.close();
  }
})();
