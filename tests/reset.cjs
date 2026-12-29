const { launch, page } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712/');
    await p.act('#startBtn');
    await p.advance(1);
    await p.evaluate(() => {
      const bp = __bp;
      lab.cfg.cleanup = false;
      window.__cutStyle = 'scissors';
      bp.enterCutMode();
      const q = bp.G.pieces[0];
      bp.chooseCutTarget(q);
      bp.advance(0.7);
      bp.startCutFx(q, { axis: 'h', k: 1, dir: 1 });
      bp.advance(12, 25);
      bp.addStain(0, 0, bp.BOARD.surf, 1, 0.35);
      bp.saveStains();
      bp.addSmear(1);
    });
    const marks = () =>
      p.evaluate(() => [
        __bp.STAIN.list.length,
        __bp.STAIN.group.children.length,
        __bp.SMEAR.list.length,
        ...['bp.stains', 'bp.sci'].map(
          (k) =>
            JSON.parse(
              localStorage.getItem(
                (location.pathname.endsWith('/sandbox.html') ? 'workshop.integrated.sandbox.' : '') + k,
              ),
            ).s.length,
        ),
        lab.data.stats.cuts,
      ]);
    console.log('before', await marks());
    assert((await marks()).every((n) => n > 0));
    await p.act('#redoBtn');
    await p.act('#sheet button:text-is("Reset sandbox")');
    const clean = [0, 0, 0, 0, 0, 1];
    assert.deepEqual(await marks(), clean);
    await p.advance(8);
    assert.deepEqual(await marks(), clean);
    await p.reload();
    await p.waitForFunction(() => !!window.__bp);
    await p.act('#startBtn');
    await p.advance(2);
    console.log('reload', await marks());
    assert.deepEqual(await marks(), clean);
    await p.shot('clean-reset');
  } finally {
    await b.close();
  }
})();
