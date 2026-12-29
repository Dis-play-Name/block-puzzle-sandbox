const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41712, 41711]) {
      const p = await page(b, 'http://127.0.0.1:' + port + '/?qa');
      await p.act('#startBtn');
      await p.advance(11);
      const r = await p.evaluate(() => {
        const { G, enterCutMode, chooseCutTarget, startCutFx } = __bp;
        __bp.manual(true);
        const coords = new Map(
          G.pieces.map((p) => [
            p.block,
            p.cells.findIndex(([x, y]) => x === p.face.cellX && y === p.face.cellZ),
          ]),
        );
        let cuts = 0;
        while (true) {
          const q = G.pieces.find((t) => t.cells.length > 1);
          if (!q) break;
          window.__cutStyle = cuts % 2 ? 'tear' : 'scissors';
          enterCutMode();
          chooseCutTarget(q);
          __bp.advance(0.7, 12);
          startCutFx(q, { axis: q.w >= q.h ? 'v' : 'h', k: 1, dir: 1 });
          if (q.m.faceDecals) throw Error('torn face during animation');
          for (let j = 0; j < 150; j++) lab.testTick(0.1);
          for (const [id, k] of coords) {
            const owners = G.pieces.filter((t) => t.block === id && t.hasFace);
            if (owners.length !== 1 || owners[0].m.pupils.length !== 2 || owners[0].faceSpec)
              throw Error('face split ' + cuts);
            const t = owners[0];
            if (
              t.record &&
              t.record.keys[t.cells.findIndex(([x, y]) => x === t.face.cellX && y === t.face.cellZ)] !== k
            )
              throw Error('wrong anchor');
          }
          if (++cuts > 28) throw Error('stuck');
        }
        __bp.render();
        return [cuts, G.pieces.length, G.pieces.filter((q) => q.hasFace).length];
      });
      console.log(port, r);
      assert.deepEqual(r.slice(1), [28, 5]);
      if (port === 41712) {
        await p.shot('kept-faces');
        await p.reload();
        await p.waitForFunction(() => !!window.__bp);
        await p.act('#startBtn');
        await p.advance(1);
        assert.deepEqual(
          await p.evaluate(() => [__bp.G.pieces.length, __bp.G.pieces.filter((t) => t.hasFace).length]),
          [28, 5],
        );
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
