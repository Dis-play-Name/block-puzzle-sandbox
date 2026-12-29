const { launch, page } = require('./browser.cjs');
const assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41711, 41712]) {
      const sandbox = port === 41712;
      const p = await page(b, 'http://127.0.0.1:' + port, sandbox);
      p.setDefaultTimeout(12000);
      await p.act('#startBtn');
      await p.advance(12);
      await p.evaluate(() => {
        __bp.manual(true);
        const original = AudioBufferSourceNode.prototype.start;
        window.hits = [];
        const buffers = new Map();
        AudioBufferSourceNode.prototype.start = function (...args) {
          const buffer = this.buffer;
          if (buffer?.sampleRate === 24000 && this.context instanceof AudioContext) {
            if (!buffers.has(buffer)) buffers.set(buffer, buffers.size);
            const hit = {
              length: buffer.length,
              id: buffers.get(buffer),
              rate: this.playbackRate.value,
              done: false,
            };
            hits.push(hit);
            this.addEventListener('ended', () => (hit.done = true), { once: true });
          }
          return original.apply(this, args);
        };
      });
      const report = await p.evaluate(async (sandbox) => {
        const { G, SND, advance, putDown, nextLevel } = __bp;
        const delay = (ms) => new Promise((r) => setTimeout(r, ms));
        for (const [i, piece] of G.pieces.entries()) {
          const plan = G.plan[sandbox ? Object.keys(G.plan)[i] : piece.block];
          if (!plan?.pos) continue;
          putDown(piece, plan.pos, null, true);
          advance(0.55);
          await delay(200);
        }
        advance(3);
        return [G.pieces.filter((q) => q.pos).length, hits];
      }, sandbox);
      assert(report[0] > 0);
      assert.equal(report[0], report[1].length);
      assert(report[1].every((h) => h.length === 2904));
      for (let i = 1; i < report[1].length; i++) assert.notEqual(report[1][i].id, report[1][i - 1].id);
      for (let n = 1; n <= 2; n++) {
        const [from, to] = await p.evaluate(() => {
          const { G, BIN, screenOf } = __bp,
            q = G.pieces.find((t) => t.state === 'rack'),
            lid = BIN.root.position.clone();
          lid.y = BIN.scale * BIN.H;
          const [x, y] = q.cells[0];
          return [
            screenOf(q.m.root.localToWorld(new THREE.Vector3(x + 0.5 - q.w / 2, 0.34, y + 0.5 - q.h / 2))),
            screenOf(lid),
          ];
        });
        if (sandbox) {
          for (const pt of [from, to]) await p.touchscreen.tap(pt.x, pt.y);
        } else {
          await p.mouse.move(from.x, from.y);
          await p.mouse.down();
          await p.mouse.move(to.x, to.y, { steps: 12 });
          await p.advance(0.45);
          await p.mouse.up();
        }
        assert(await p.evaluate(() => !!__bp.G.dropping));
        await p.advance(0.08);
        assert.equal(await p.evaluate(() => hits.filter((h) => h.length === 8280).length), n - 1);
        await p.advance(3);
        await p.waitForTimeout(350);
        await p.advance(4);
        await p.waitForTimeout(470);
        assert.equal(await p.evaluate(() => hits.filter((h) => h.length === 8280).length), n);
      }
      if (!sandbox) {
        await p.act('#nextBtn');
        await p.advance(12);
        assert.equal(await p.evaluate(() => hits.filter((h) => h.length === 6815).length), 1);
      }
      await p.waitForTimeout(420);
      const record = await p.evaluate(() => hits);
      assert(record.every((h) => h.done));
      console.log(
        port,
        'placements, discards, plate',
        record.map((h) => h.length),
      );
      await p.evaluate(() => {
        hits.length = 0;
        const { G, SND } = __bp;
        const q = G.pieces[0];
        SND.lift(q);
        SND.thud();
        if (hits.length) throw Error('unrelated event replaced');
        SND.toggle();
        SND.place(q);
        SND.thud(q);
        SND.plate();
        if (hits.length) throw Error('muted');
        SND.toggle();
        for (let i = 0; i < 30; i++) SND.place(q);
        if (hits.length !== 4) throw Error('voice cap ' + hits.length);
        SND.stopImpacts();
      });
      await p.waitForFunction(() => hits.every((h) => h.done));
      await p.evaluate(() => __bp.manual(false));
      await p.act('#pauseBtn');
      await p.act('#pauseDlg button:text-is("Settings")');
      const field = 'select[aria-label="Impact sounds"]';
      assert.equal(await p.inputValue(field), 'Natural');
      await p.locator(field).scrollIntoViewIfNeeded();
      await p.shot('impact-settings-' + port);
      await p.selectOption(field, 'Classic');
      await p.reload();
      await p.waitForFunction(() => !!window.__bp);
      assert.equal(await p.evaluate(() => lab.cfg.natural), false);
      await p.act('#startBtn');
      await p.advance(12);
      const stats = await p.evaluate(async () => {
        __bp.manual(true);
        const result = [];
        for (const enabled of [false, true]) {
          lab.cfg.natural = enabled;
          for (const kind of ['place', 'thud', 'plate']) {
            const { err, rms, peak, len } = await __bp.SND._offline(
              kind,
              { cells: [[0, 0]], isPart: true },
              0.75,
            );
            if (err) throw Error(err);
            result.push([kind, peak, rms, len]);
          }
        }
        for (const [kind, arg] of [
          ['motor', true],
          ['motor', false],
          ['sensor', null],
          ['lidShut', 0.7],
        ]) {
          const { err, peak, len } = await __bp.SND._offline(kind, arg, 0.8);
          if (err || peak <= 0 || peak >= 0.99 || len <= 0.02) throw Error(kind + ' ' + [err, peak, len]);
        }
        return result;
      });
      assert(stats.every(([, peak, rms, len]) => peak < 0.99 && rms > 0.002 && len > 0.05));
      assert(stats[1][3] > 0.4 && stats[4][3] < 0.36);
      assert(stats[2][3] > 0.4 && stats[5][3] < 0.36);
      assert.deepEqual(p.errors, []);
      console.log(port, 'mute, voice cap, settings, reload, audio render OK');
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
