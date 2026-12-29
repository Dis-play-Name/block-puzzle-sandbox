const { launch } = require('./browser.cjs');
const assert = require('node:assert/strict'),
  path = require('node:path'),
  { pathToFileURL } = require('node:url');
(async () => {
  const b = await launch();
  try {
    console.log(b.version());
    for (const profile of ['original', 'unlimited', 'integrated', 'fan']) {
      const p = await b.newPage({ locale: 'en-US', timezoneId: 'Europe/London' });
      p.setDefaultTimeout(10000);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('request', (r) => {
        if (r.url().startsWith('http')) errors.push(r.url());
      });
      const open = async () => {
        await p.goto(pathToFileURL(path.resolve(process.argv[2], profile, 'index.html')).href);
        await p.waitForFunction(() => !!window.__bp);
      };
      await open();
      const click = (s) => p.click('button:text-is("' + s + '"):visible');
      const check = async (mode) => {
        await p.waitForFunction(() => !!window.__bp);
        assert.equal(await p.evaluate(() => !!window.lab), mode !== 'Original');
        await p.click('#startBtn');
        await p.evaluate(() => __bp.advance(12));
        assert.deepEqual(await p.evaluate(() => [__bp.G.mode, __bp.G.pieces.length]), ['play', 5]);
        console.log(profile, mode, 'start');
      };
      if (profile === 'fan') {
        await click('Change mode');
        await click('Original');
      }
      await check('Original');
      if (profile !== 'original') {
        await p.reload();
        await p.waitForFunction(() => !!window.__bp);
        await click('Unlimited');
        await check('Unlimited');
        if (profile === 'unlimited') assert(!(await p.content()).includes('function editor()'));
        if (['fan', 'integrated'].includes(profile)) {
          await p.reload();
          await p.waitForFunction(() => !!window.__bp);
          await click('Change mode');
          await click('Sandbox');
          await check('Sandbox');
          await p.setViewportSize({ width: 844, height: 390 });
          await p.waitForTimeout(250);
          assert(await p.isVisible('#belt'));
        }
      }
      assert.deepEqual(errors, []);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
