const { launch, page } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41712, 41711]) {
      const p = await page(b, 'http://127.0.0.1:' + port + '/', port === 41712);
      p.setDefaultTimeout(10000);
      try {
        await p.act('#titleDlg button:text-is("Choose level")');
        await p.act('[data-level="20"]');
        await p.act('#sheet [type=submit]');
        await p.advance(12);
        await p.waitForSelector('#binAsk.on');
        const upstairs = () => p.evaluate(() => __bp.G.pieces.map((q) => [q.id, q.cells, q.pos]));
        const board = await upstairs();
        await p.act('#binAsk');
        await p.advance(12);
        const state = () =>
          p.evaluate(() => {
            const { G, rescue } = __bp,
              R = G.rescue;
            return [
              G.mode,
              !!G.paused,
              R?.phase,
              R?.T,
              G.cutsLeft,
              G.moves.length,
              rescue.TILES.list.length,
              !!R?.practice,
              G.pieces.length,
            ];
          });
        const check = async (n) => {
          const [cuts, count] = await p.evaluate((n) => {
            const v = __bp.rescue.rescuePuzzle(n);
            return [v.cuts, v.bodies.length];
          }, n);
          assert.deepEqual(await state(), ['play', false, 'play', n, cuts, 0, 0, n !== 1, count]);
          assert.equal(await p.innerText('#levelLabel'), 'Level ' + n);
        };
        await check(1);
        assert.equal(await p.getAttribute('#levelLabel', 'title'), 'Choose bin level');
        await p.act('#pauseBtn');
        await p.shot('bin-menu-' + port);
        await p.act('#binPickerBtn');
        await p.act('#sheet .top button');
        assert(await p.isVisible('#binPickerBtn'));
        await p.act('#binPickerBtn');
        for (const n of [20, 201, 1000, 2]) {
          if (n !== 20) await p.act('#levelLabel');
          await p.fill('#levelNumber', '1001');
          assert(await p.isDisabled('#sheet [type=submit]'));
          await p.fill('#levelNumber', String(n));
          assert.equal(await p.getAttribute('[data-level="' + n + '"]', 'aria-pressed'), 'true');
          if (n === 20) await p.shot('bin-picker-' + port);
          await p.act('#sheet [type=submit]');
          await p.advance(12);
          await check(n);
          if (n === 20) {
            await p.shot('bin-twenty-' + port);
            await p.act('#redoBtn');
            await p.act('#redoYes');
            await p.advance(3);
            await check(n);
          }
          console.log(port, n, await state());
        }
        await p.act('#levelLabel');
        await p.act('#resumeBin');
        await p.advance(12);
        await check(1);
        await p.act('#levelLabel');
        await p.act('[data-level="5"]');
        await p.act('#sheet [type=submit]');
        await p.advance(12);
        await check(5);
        await p.act('#pauseBtn');
        await p.act('#upBtn');
        await p.advance(5);
        assert.deepEqual(await upstairs(), board);
        assert.equal(await p.innerText('#levelLabel'), 'Level 20');
        await p.act('#pauseBtn');
        assert(!(await p.isVisible('#binPickerBtn')));
        await p.act('#downBtn');
        await p.advance(12);
        await check(1);
        assert.deepEqual(p.errors, []);
        console.log(port, 'Jump, reset, resume, return and re-entry OK');
      } catch (e) {
        console.log(
          await p.evaluate(() => [document.body.innerText.slice(-400), __bp.G.mode, __bp.G.rescue?.phase]),
        );
        await p.shot('bin-picker-fail');
        throw e;
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
