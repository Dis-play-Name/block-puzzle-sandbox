const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const [port, mobile] of [
      [41712, true],
      [41711, false],
      [41712, false],
      [41711, true],
    ]) {
      const p = await page(b, 'http://127.0.0.1:' + port + '/?qa', mobile);
      p.setDefaultTimeout(3500);
      console.log(port, mobile);
      const check = async (n) => {
        const s = await p.evaluate(() => [
          __bp.G.level,
          __bp.G.spec.L,
          ...['levelLabel', 'pauseSub', 'redoSub', 'clearSub'].map(
            (id) => document.getElementById(id).textContent,
          ),
        ]);
        console.log(s);
        assert.deepEqual(s.slice(0, 2), [n, n]);
        assert(s.slice(2).every((t) => t.endsWith(String(n))));
      };
      await p.act('#titleDlg button:text-is("Choose level")');
      await p.act('[data-level="15"]');
      await p.shot('choose' + port + mobile);
      await p.act('#sheet [type=submit]');
      await p.advance(14);
      await check(15);
      await p.shot('playing' + port + mobile);
      await p.act('#levelLabel');
      await p.act('[aria-label="More levels"]');
      await p.act('[data-level="24"]');
      await p.act('#sheet button:text-is("Cancel")');
      await check(15);
      await p.act('#pauseBtn');
      await p.act('#pauseDlg button:text-is("Settings")');
      assert((await p.innerText('#sheet')).includes('Level 15'));
      await p.act('#sheet button:text-is("Choose level")');
      await p.fill('#levelNumber', '1001');
      assert(await p.isDisabled('#sheet [type=submit]'));
      await p.fill('#levelNumber', '32');
      await p.act('#sheet [type=submit]');
      await p.advance(12);
      await check(32);
      assert(!(await p.evaluate(() => __bp.G.paused)));
      await p.reload();
      await p.waitForFunction(() => !!window.__bp);
      await check(32);
      assert((await p.innerText('#startBtn')).includes('32'));
      await p.act('#startBtn');
      await p.advance(12);
      await check(32);
      await p.act('#levelLabel');
      await p.fill('#levelNumber', '2');
      await p.act('#sheet [type=submit]');
      await p.advance(12);
      await check(2);
      assert.deepEqual(
        p.errors.filter(
          (s) => !/(arcade.region.js|favicon.png|apple-touch-icon.png|status of 404)/.test(s),
        ),
        [],
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
