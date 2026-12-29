const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712');
    await p.act('#startBtn');
    await p.advance(0.6);
    await p.shot('sandbox');
    await p.act('button:text-is("Settings"):visible');
    await p.shot('settings');
    await p.act('#sheet button:text-is("Done")');
    await p.act('button:text-is("Split all")');
    const result = await p.evaluate(() => {
      __bp.manual(true);
      let n = 0;
      const { G, advance } = __bp;
      while (lab.busy && n++ < 240) {
        advance(1, 15);
        if (G.pieces.reduce((v, q) => v + q.cells.length, 0) !== 28) throw Error('Lost cells');
      }
      return [n, G.pieces.length, lab.data.dates];
    });
    console.log(result);
    assert.ok(result[2].atom && !result[2].one);
    await p.advance(2);
    await p.shot('cells');
    for (let i = 0; i < 16; i++) {
      const [a, z] = await p.evaluate((i) => {
        const { screenOf, gridWorld, G } = __bp,
          p = G.pieces.find((q) => !q.pos);
        return [
          screenOf(p.m.root.position.clone().add(new THREE.Vector3(0, 0.34 * p.sc, 0))),
          screenOf(gridWorld(p, { x: i % 4, y: i >> 2 })),
        ];
      }, i);
      await p.mouse.click(a.x, a.y);
      await p.mouse.click(z.x, z.y);
      await p.advance(0.5);
      assert.equal(await p.evaluate(() => __bp.G.pieces.filter((q) => q.pos).length), i + 1);
    }
    const done = await p.evaluate(() => [lab.data.dates, __bp.G.mode]);
    console.log(done);
    assert(done[0].one && done[1] === 'play');
    await p.shot('solved');
    await p.act('.medals');
    await p.shot('achievements');
    await p.reload();
    await p.waitForFunction(() => !!window.__bp);
    await p.act('#startBtn');
    await p.advance(0.5);
    assert.equal(await p.evaluate(() => __bp.G.pieces.filter((q) => q.pos).length), 16);
    for (let i = 12; i > 0; i--) {
      const [start, bin] = await p.evaluate(() => {
        const { screenOf, G, BIN } = __bp,
          q = G.pieces.find((p) => !p.pos);
        const lid = BIN.root.position.clone();
        lid.y = BIN.H * BIN.scale;
        return [screenOf(q.m.root.localToWorld(new THREE.Vector3(0, 0.34, 0))), screenOf(lid)];
      });
      await p.mouse.click(start.x, start.y);
      await p.mouse.click(bin.x, bin.y);
      await p.advance(2);
      assert.equal(await p.evaluate(() => __bp.G.pieces.filter((q) => !q.pos).length), i - 1);
    }
    await p.act('#nextPuzzle');
    await p.advance(1);
    assert.equal(await p.evaluate(() => __bp.G.level), 2);
    console.log('12 single-cell discards and next puzzle passed');
  } finally {
    await b.close();
  }
})();
