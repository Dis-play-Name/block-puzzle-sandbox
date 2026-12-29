const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const browser = await launch();
  try {
    const p = await page(browser, 'http://127.0.0.1:41712/');
    const key = (k) => p.keyboard.press(k);
    const read = () =>
      p.evaluate(() => {
        const { G } = __bp;
        return {
          paused: G.paused,
          selected: !!G.selected,
          cut: !!G.cut,
          count: G.pieces.length,
          level: G.level,
        };
      });
    const clean = { paused: false, selected: false, cut: false, count: 5, level: 1 };
    const check = async (expected = {}) => assert.deepEqual(await read(), { ...clean, ...expected });
    p.setDefaultTimeout(10000);
    await p.act('#startBtn');
    await check();
    await key('p');
    await check({ selected: true });
    await key('Escape');
    await check();
    await key('s');
    await check({ cut: true });
    await key('Escape');
    await check();
    await p.act('#belt button:text-is("Select")');
    await key('Escape');
    await check();
    assert.equal(await p.getAttribute('#belt button:text-is("Select")', 'aria-pressed'), 'false');
    await key('Escape');
    await check({ paused: true });
    await p.act('#pauseDlg button:text-is("Settings")');
    await key('Escape');
    await p.waitForSelector('#sheet', { state: 'hidden' });
    await check({ paused: true });
    await key('Escape');
    await check();
    await key('c');
    await p.waitForSelector('#sheet[open]');
    await key('Escape');
    await p.waitForSelector('#sheet', { state: 'hidden' });
    await check();
    await p.act('#belt button:text-is("+ Block")');
    await p.fill('input[aria-label="Cells"]', '1');
    await p.act('#sheet button:text-is("Random shape")');
    await check({ count: 6, selected: true });
    await key('ArrowRight');
    await p.waitForFunction(() => __bp.G.selected?.state === 'board');
    await key('ArrowRight');
    await p.waitForFunction(() => __bp.G.selected?.state === 'board' && __bp.G.selected.pos.x === 1);
    await key('Delete');
    await check();
    await key('Control+z');
    await check({ count: 6 });
    await key('Control+y');
    await check();
    await p.act('#belt button:text-is("Split all")');
    await p.waitForFunction(() => lab.busy);
    await key('Escape');
    await p.waitForFunction(() => !lab.busy && !__bp.G.cut, null, { timeout: 30000 });
    assert(!(await read()).paused);
    assert.equal(await p.evaluate(() => __bp.G.pieces.reduce((s, q) => s + q.cells.length, 0)), 28);
    assert((await read()).count < 28);
    console.log(
      'Real-time cancellation, pause, modal, spawn, keyboard movement, deletion, history and split cancellation passed',
    );
  } finally {
    await browser.close();
  }
})();
