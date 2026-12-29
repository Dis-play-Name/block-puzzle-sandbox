const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712/', true);
    p.setDefaultTimeout(30000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.act('#titleDlg button:text-is("Choose level")');
    await p.act('[data-level="20"]');
    await p.act('#sheet [type=submit]');
    await p.waitForSelector('#binAsk.on');
    await p.shot('into-the-bin');
    await p.act('#binAsk');
    await p.waitForFunction(() => __bp.G.rescue?.phase === 'play');
    await p.shot('live-bin');
    await p.act('#pauseBtn');
    await p.act('#upBtn');
    await p.waitForFunction(() => !__bp.G.rescue && __bp.G.mode === 'play');
    assert(await p.isVisible('#belt'));
    await p.act('#levelLabel');
    await p.act('[data-level="19"]');
    await p.act('#sheet [type=submit]');
    await p.act('#pauseBtn');
    assert(!(await p.isVisible('#downBtn')));
    await p.act('#resumeBtn');
    const lid = await p.evaluate(() => {
      const { BIN, screenOf } = __bp;
      const pt = BIN.root.position.clone();
      pt.y = BIN.H * BIN.scale;
      return screenOf(pt);
    });
    await p.touchscreen.tap(lid.x, lid.y);
    await p.waitForTimeout(1400);
    assert.deepEqual(await p.evaluate(() => [__bp.G.level, __bp.G.mode, !!__bp.G.rescue]), [
      19,
      'play',
      false,
    ]);
    assert.deepEqual(errors, []);
    console.log('Live level 20 entry, return, level 19 lock passed');
  } finally {
    await b.close();
  }
})();
