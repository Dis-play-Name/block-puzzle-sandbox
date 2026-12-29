const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const mobile of [false, true]) {
      const p = await page(b, 'http://127.0.0.1:41712', mobile);
      p.setDefaultTimeout(4500);
      const click = (name) =>
        p.act((name === 'Character' ? '' : '#sheet ') + 'button:text-is("' + name + '"):visible');
      await p.act('#startBtn');
      await p.advance(0.5);
      if (mobile) await p.shot('mobile');
      await click('Character');
      await p.waitForTimeout(450);
      await p.shot(mobile ? 'editor-mobile' : 'creator');
      await p.act('[aria-label="Column 3 row 2"]');
      await click('Rotate');
      await click('Mirror');
      await click('Undo');
      await click('Redo');
      await click('Face');
      await p.selectOption('select[aria-label=Expression]', 'eager');
      await p.locator('input[aria-label=Horizontal]').press('ArrowLeft');
      await p.waitForTimeout(330);
      if (!mobile) await p.shot('face');
      await click('Limbs');
      await click('Remove');
      await click('Add');
      await p.selectOption('select[aria-label=Preview]', 'Run');
      await p.waitForTimeout(240);
      if (!mobile) await p.shot('limbs');
      await click('Save preset');
      const download = p.waitForEvent('download');
      await click('Export');
      const file = await download;
      await p.setInputFiles('#sheet input[type=file]', await file.path());
      await click('Spawn');
      assert.equal(await p.evaluate(() => __bp.G.pieces.length), 6);
      await p.advance(1);
      assert.equal(await p.evaluate(() => lab.data.presets.length), 1);
      if (!mobile) await p.shot('custom');
      console.log(mobile, await p.evaluate(() => [__bp.G.pieces.at(-1).cells.length, lab.data.dates]));
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
