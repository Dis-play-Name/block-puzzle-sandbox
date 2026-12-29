const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712/?qa');
    const act = async () => {
      await p.waitForFunction(() => !!window.__bp);
      await p.act('#startBtn');
      await p.advance(0.5);
    };
    await act();
    const report = await p.evaluate(() => {
      const { G, advance, putDown, enterCutMode, chooseCutTarget, startCutFx } = __bp;
      const checks = [];
      function check(v, n) {
        if (!v) throw Error(n);
        checks.push(n);
      }
      function rejects(fn, n) {
        let thrown = false;
        try {
          fn();
        } catch {
          thrown = true;
        }
        check(thrown, n);
      }
      __bp.manual(true);
      const d = lab.makeBody(7);
      d.c = [
        [0, 0],
        [0, 1],
        [0, 2],
        [1, 2],
        [2, 2],
        [2, 1],
        [2, 0],
      ];
      d.color = '#2323aa';
      d.features = lab.single(lab.makeBody(1), 0).features;
      d.features[1].x = 2;
      d.features[2].y = 1;
      d.features[3].s = 1.85;
      lab.cfg.rule = 'Preserve';
      lab.spawn(d, true);
      const id = G.selected.record.root;
      check(G.selected.m.bits.length === 3, 'custom features');
      lab.operation('Rotate');
      lab.historyStep(true);
      lab.historyStep(false);
      lab.historyStep(true);
      let q = G.pieces.at(-1);
      check(JSON.stringify(q.record.d) === JSON.stringify(d), 'rotation history');
      putDown(q, { x: 0, y: 0 }, null, true);
      advance(1);
      check(q.state === 'board', 'placed');
      enterCutMode();
      chooseCutTarget(q);
      advance(0.65);
      startCutFx(q, { axis: 'h', k: 1, dir: 1 });
      advance(13, 25);
      const children = G.pieces.filter((p) => p.record.root === id);
      check(
        children.length === 3 && children.reduce((n, p) => n + p.cells.length, 0) === 7,
        'concave placed split',
      );
      check(children.every((q) => !q.pos) && __bp.fits(G.pieces.at(-1), 0, 0), 'occupancy cleared');
      check(children.flatMap((q) => q.record.d.features).length === 7, 'unique attachment inheritance');
      G.selected = children[0];
      lab.operation('Restore');
      check(JSON.stringify(G.selected.record.d) === JSON.stringify(d), 'custom restoration');
      lab.operation('Delete');
      lab.historyStep(true);
      lab.historyStep(false);
      check(G.pieces.length === 5, 'delete undo redo');
      for (const body of [
        { ...d, c: [] },
        { ...d, color: 'url(test)' },
        { ...d, features: [{ ...d.features[0], x: 5 }] },
        {
          ...d,
          c: [
            [0, 0],
            [3, 0],
          ],
        },
        { ...d, features: new Array(25).fill(d.features[0]) },
      ])
        rejects(() => lab.checkPreset({ v: 1, name: 'x', body }), 'invalid import');
      lab.spawn(lab.makeBody(100));
      check(G.selected.cells.length === 100, '100 cells');
      lab.operation('Delete');
      lab.spawn(lab.makeBody(1));
      check(!G.selected.canCut, 'one cell');
      lab.operation('Delete');
      lab.reset();
      lab.schedule(G.pieces);
      advance(1);
      rejects(() => lab.reset(), 'reset refused while busy');
      rejects(() => lab.operation('Rotate'), 'busy action');
      lab.cancel();
      advance(16, 20);
      check(!lab.busy && lab.data.stats.cuts === 2, 'end after current');
      lab.historyStep(true);
      lab.historyStep(false);
      lab.historyStep(true);
      check(lab.data.progress.undo === 1, 'no duplicate undo credit');
      lab.schedule(G.pieces);
      advance(1);
      check(!!G.cut, 'cut before reload');
      return checks;
    });
    console.log(report);
    await p.reload();
    await act();
    assert.deepEqual(await p.evaluate(() => [__bp.G.pieces.length, !!__bp.G.cut, lab.busy]), [
      5,
      false,
      false,
    ]);
    await p.evaluate(() => {
      lab.cfg.seed = 202;
      lab.persist();
      lab.cfg.seed = 303;
      lab.persist();
    });
    await p.addInitScript(() => {
      if (location.pathname.endsWith('/sandbox.html'))
        localStorage.setItem('workshop.integrated.sandbox.v1', 'broken');
      else if (location.port === '41712') localStorage.setItem('workshop.v1', 'broken');
    });
    await p.reload();
    await act();
    assert.equal(await p.evaluate(() => lab.cfg.seed), 202);
    await p.evaluate(() => {
      localStorage.setItem('bp.level', '7');
    });
    await p.goto(process.env.WORKSHOP_URL || 'http://127.0.0.1:41710');
    await p.waitForFunction(() => !!window.__bp);
    assert.equal(await p.evaluate(() => __bp.G.level), 1);
    console.log('reload, recovery, isolation OK');
  } finally {
    await b.close();
  }
})();
