const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict'),
  fs = require('fs');
(async () => {
  const b = await launch();
  try {
    for (const mobile of [false, true]) {
      const p = await page(b, 'http://127.0.0.1:41712', mobile);
      const cd = await p.context().newCDPSession(p);
      await p.evaluate(() => {
        const m = (window.meter = { active: 0, peak: 0, total: 0 });
        for (const T of [AudioBufferSourceNode, OscillatorNode]) {
          const prev = T.prototype.start;
          T.prototype.start = function (...args) {
            const r = prev.apply(this, args);
            if (this.context instanceof AudioContext) {
              m.total++;
              m.peak = Math.max(m.peak, ++m.active);
              this.addEventListener('ended', () => m.active--, { once: true });
            }
            return r;
          };
        }
      });
      await p.act('#startBtn');
      await p.advance(0.5);
      const click = ({ x, y }) => (mobile ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
      const touch = (type, pt) =>
        cd.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });
      const coord = (i) =>
        p.evaluate((i) => {
          const q = __bp.G.pieces[i],
            x = q.cells[0][0] + 0.5 - q.w / 2,
            z = q.cells[0][1] + 0.5 - q.h / 2;
          return __bp.screenOf(q.m.root.localToWorld(new THREE.Vector3(x, 0.34, z)));
        }, i);
      await p.act('#cutBtn');
      await click(await coord(0));
      await p.advance(0.7);
      const [a, z] = await p.evaluate(() => {
        const { G, screenOf, cutPlaneY } = __bp,
          q = G.cut.p;
        return [-1, 1].map((s) => {
          const v = q.m.root.position.clone();
          v.y = cutPlaneY();
          v.z += (1 - q.h / 2) * q.sc;
          v.x += s * q.w * 0.55 * q.sc;
          return screenOf(v);
        });
      });
      if (mobile) {
        await touch('touchStart', a);
        await touch('touchMove', z);
        await touch('touchEnd');
      } else {
        await p.mouse.move(a.x, a.y);
        await p.mouse.down();
        await p.mouse.move(z.x, z.y, { steps: 8 });
        await p.mouse.up();
      }
      assert.equal(await p.evaluate(() => __bp.G.cut.mode), 'anim');
      await p.waitForFunction(() => !__bp.G.cut && __bp.G.pieces.every((q) => q.state === 'rack'));
      await p.waitForTimeout(500);
      assert.equal(await p.evaluate(() => lab.data.stats.cuts), 1);
      const audio = await p.evaluate(() => meter);
      console.log({ mobile, audio });
      fs.writeFileSync('../work/results/audio' + Number(mobile) + '.json', JSON.stringify(audio));
      await p.act('#belt button:text-is("Select")');
      await click(await coord(0));
      await click(await coord(1));
      await p.act('#belt button:text-is("Glue")');
      assert.equal(await p.evaluate(() => __bp.G.pieces.length), 5);
      await p.keyboard.press('r');
      await p.keyboard.press('Control+z');
      await p.act('footer button:text-is("Settings")');
      await p.fill('input[aria-label="Side length"]', '7');
      await p.act('#sheet button:text-is("Resize")');
      assert.equal(await p.evaluate(() => __bp.G.N), 7);
      await p.act('.medals');
      await p.selectOption('[aria-label=Filter]', 'Locked');
      await p.selectOption('[aria-label=Sort]', 'Name');
      assert.equal(await p.locator('.award:not(.locked)').count(), 0);
      assert.equal(
        await p.locator('#sheet').getByText('Reduce every block to single cells in one puzzle.').count(),
        0,
      );
      assert.equal(
        await p
          .locator('.locked small')
          .evaluateAll((nodes) => nodes.every((n) => n.textContent === 'Locked')),
        true,
      );
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
