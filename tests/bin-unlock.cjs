const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712/');
    p.setDefaultTimeout(6000);
    await p.act('#titleDlg button:text-is("Choose level")');
    await p.act('[data-level="19"]');
    await p.act('#sheet [type=submit]');
    const tap = (pt) => p.mouse.click(pt.x, pt.y);
    for (const n of [19, 20]) {
      assert.equal(await p.innerText('#levelLabel'), 'Level ' + n);
      await p.act('footer button:text-is("Settings")');
      await p.fill('input[aria-label="Side length"]', '2');
      await p.act('#sheet button:text-is("Resize")');
      for (let i = 0; i < 4; i++) {
        await p.act('#belt button:text-is("+ Block")');
        await p.fill('input[aria-label="Cells"]', '1');
        await p.act('#sheet button:text-is("Random shape")');
        await p.advance(0.45);
        await tap(
          await p.evaluate(
            (i) => __bp.screenOf(__bp.gridWorld(__bp.G.selected, { x: i % 2, y: i >> 1 })),
            i,
          ),
        );
        await p.advance(0.6);
        assert.equal(await p.evaluate(() => __bp.G.pieces.filter((q) => q.pos).length), i + 1);
      }
      assert.equal(
        await p.evaluate(() =>
          ['one', 'atom', 'minimal', 'wins', 'perfect'].some((k) => lab.data.dates[k]),
        ),
        false,
      );
      const count = await p.evaluate(() => __bp.G.pieces.length - 4);
      for (let i = count; i > 0; i--) {
        const [at, to] = await p.evaluate(() => {
          const { G, BIN, screenOf } = __bp;
          const q = G.pieces.find((q) => !q.pos),
            lid = BIN.root.position.clone();
          lid.y = BIN.H * BIN.scale;
          const [x, y] = q.cells[0];
          return [
            screenOf(q.m.root.localToWorld(new THREE.Vector3(x + 0.5 - q.w / 2, 0.34, y + 0.5 - q.h / 2))),
            screenOf(lid),
          ];
        });
        await tap(at);
        await tap(to);
        await p.advance(2);
        assert.equal(await p.evaluate(() => __bp.G.pieces.filter((q) => !q.pos).length), i - 1);
        assert.equal(await p.evaluate(() => __bp.G.mode), 'play');
      }
      console.log('Discarded', count, 'on level', n);
      await p.act('#nextPuzzle');
      await p.advance(3);
      assert.equal(await p.innerText('#levelLabel'), 'Level ' + (n + 1));
      if (n === 19) await p.waitForSelector('#binAsk.on');
      if (n === 19) {
        await p.act('#binAsk');
        await p.advance(12);
        assert.equal(await p.evaluate(() => __bp.G.rescue?.T), 1);
        await p.act('#pauseBtn');
        await p.act('#upBtn');
        await p.advance(5);
      }
    }
  } finally {
    await b.close();
  }
})();
