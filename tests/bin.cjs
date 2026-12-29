const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const [port, mobile] of [
      [41710, false],
      [41712, false],
      [41712, true],
      [41711, false],
    ]) {
      const p = await page(b, 'http://127.0.0.1:' + port, mobile),
        cd = await p.context().newCDPSession(p);
      await p.act('#startBtn');
      await p.advance(12);
      await p.evaluate((port) => {
        const { G, putDown, advance } = __bp;
        if (port === 41712) lab.cfg.progress = matchMedia('(pointer:coarse)').matches;
        for (const [i, q] of G.pieces.entries()) {
          const plan = G.plan[port === 41712 ? Object.keys(G.plan)[i] : q.block];
          if (plan?.pos) {
            putDown(q, plan.pos, null, true);
            advance(0.5);
          }
        }
        advance(3);
      }, port);
      for (let j = 0; j < 2; j++) {
        const [from, to, state] = await p.evaluate(() => {
          const { BIN, screenOf, G } = __bp,
            q = G.pieces.find((q) => q.state === 'rack');
          const [x, y] = q.cells[Math.floor(q.cells.length / 2)],
            b = BIN.root.position.clone();
          b.y = BIN.H * BIN.scale;
          return [
            screenOf(q.m.root.localToWorld(new THREE.Vector3(x + 0.5 - q.w / 2, 0.34, y + 0.5 - q.h / 2))),
            screenOf(b),
            G.mode,
          ];
        });
        const touch = (type, pt) =>
          cd.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
        if (mobile) {
          await touch('touchStart', from);
          await touch('touchMove', to);
        } else {
          await p.mouse.move(from.x, from.y);
          await p.mouse.down();
          await p.mouse.move(to.x, to.y, { steps: 12 });
        }
        await p.advance(0.45);
        if (mobile) await touch('touchEnd');
        else await p.mouse.up();
        await p.advance(2);
        await p.waitForTimeout(160);
        await p.advance(3);
        const result = await p.evaluate(() => [
          __bp.G.level,
          __bp.G.mode,
          __bp.G.pieces.filter((q) => q.state === 'rack').length,
        ]);
        console.log(port, mobile, state, result);
        if (j === 0) assert.equal(result[2], 1);
      }
      if (port !== 41712) await p.act('#nextBtn');
      else if (!mobile) await p.act('#nextPuzzle');
      await p.advance(14);
      assert.equal(await p.evaluate(() => __bp.G.level), 2);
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
