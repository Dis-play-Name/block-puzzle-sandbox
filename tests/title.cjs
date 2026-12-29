const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41712, 41711]) {
      const p = await page(b, 'http://127.0.0.1:' + port + '/', port === 41712);
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      const home = async (bin = false) => {
        await p.act('#pauseBtn');
        await p.waitForTimeout(450);
        await p.shot('pause-' + port + (bin ? '-bin' : ''));
        await p.act('#titleScreenBtn');
        await p.act('#sheet button:text-is("Cancel")');
        assert(await p.isVisible('#resumeBtn'));
        await p.act('#titleScreenBtn');
        await Promise.all([
          p.waitForEvent('framenavigated'),
          p.act('#sheet button:text-is("Return to title screen")'),
        ]);
        await p.waitForSelector('#titleDlg.open #startBtn:enabled');
        assert.equal(await p.evaluate(() => __bp.G.mode), 'title');
        assert(await p.isVisible('#titleDlg button:text-is("Change mode")'));
        await p.act('#startBtn');
        await p.advance(12);
        assert.equal(await p.evaluate(() => __bp.G.level), 20);
      };
      await p.act('#titleDlg button:text-is("Choose level")');
      await p.act('[data-level="20"]');
      await p.act('#sheet [type=submit]');
      await p.advance(12);
      if (port === 41712) {
        await p.act('#belt button:text-is("+ Block")');
        await p.fill('input[aria-label="Cells"]', '1');
        await p.act('#sheet button:text-is("Random shape")');
        await p.keyboard.press('ArrowRight');
        await p.advance(1);
      }
      const state = () => p.evaluate(() => __bp.G.pieces.map((q) => [q.cells, q.pos]));
      const before = await state();
      await home();
      assert.deepEqual(await state(), before);
      console.log(port, 'Main board and title passed');
      await p.waitForSelector('#binAsk.on');
      await p.act('#binAsk');
      await p.advance(12);
      assert.equal(await p.evaluate(() => __bp.G.rescue?.T), 1);
      await home(true);
      assert.deepEqual(await state(), before);
      assert.deepEqual(errors, []);
      console.log(port, 'Bin, title and continue passed');
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
