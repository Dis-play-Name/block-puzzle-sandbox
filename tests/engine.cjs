const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712');
    await p.act('#startBtn');
    await p.advance(1);
    await p.shot('early');
    p.on('console', (m) => {
      if (m.type() === 'log') console.log(m.text());
    });
    const r = await p.evaluate(() => {
      const { G, advance } = __bp;
      __bp.manual(true);
      const report = [];
      for (const rule of ['Inherit', 'Regenerate', 'Preserve', 'Original']) {
        lab.cfg.rule = rule;
        lab.reset();
        const first = G.pieces[0];
        lab.schedule([first]);
        let n = 0;
        while (lab.busy && n++ < 50) advance(1, 16);
        if (lab.busy) throw Error('stalled');
        console.log(
          rule,
          n,
          JSON.stringify(G.pieces.map((t) => [t.record.root, t.cells.length, t.state])),
          G.cutsLeft,
          G.mode,
        );
        report.push([rule, G.pieces.length, G.pieces[0].record]);
        G.selected = G.pieces[0];
        lab.operation('Restore');
        lab.historyStep(true);
        lab.historyStep(false);
        if (G.pieces.length !== 5) throw Error('restore');
      }
      return report;
    });
    console.log(JSON.stringify(r).slice(0, 650));
    await p.reload();
    await p.waitForFunction(() => !!window.__bp);
    await p.act('#startBtn');
    await p.advance(0.5);
    assert.equal(await p.evaluate(() => __bp.G.pieces.length), 5);
  } finally {
    await b.close();
  }
})();
