const { launch, page } = require('./browser.cjs'),
  assert = require('node:assert/strict');
(async () => {
  const b = await launch();
  try {
    for (const port of [41712, 41710, 41711]) {
      const mobile = port === 41712;
      const p = await page(b, 'http://127.0.0.1:' + port + '/', mobile);
      p.setDefaultTimeout(8000);
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      const tap = (v) => (mobile ? p.touchscreen.tap(v.x, v.y) : p.mouse.click(v.x, v.y));
      const snap = () =>
        p.evaluate(() => {
          const { G } = __bp;
          return [
            G.level,
            G.mode,
            G.rescue?.T,
            G.rescue?.phase,
            G.cutsLeft,
            G.pieces.filter((q) => q.pos).length,
          ];
        });
      const bin = () =>
        p.evaluate(() => {
          const { BIN, screenOf } = __bp;
          const lid = BIN.root.position.clone();
          lid.y = BIN.H * BIN.scale;
          return screenOf(lid);
        });
      const top = () => p.evaluate(() => __bp.G.pieces.map((q) => [q.id, q.cells, q.pos, q.record?.id]));
      const choose = async (n) => {
        await p.act('#levelLabel');
        await p.fill('#levelNumber', String(n));
        await p.act('#sheet [type=submit]');
        await p.advance(12);
      };
      try {
        if (port === 41710) {
          // Fresh isolated Original profile at the unlock threshold.
          await p.evaluate(() =>
            localStorage.setItem(
              location.pathname.endsWith('/index.html')
                ? 'workshop.integrated.original.bp.level'
                : 'bp.level',
              '20',
            ),
          );
          await p.reload();
          await p.waitForFunction(() => !!window.__bp);
          await p.act('#startBtn');
          await p.advance(12);
        } else {
          await p.act('#startBtn');
          await p.advance(12);
          await choose(19);
          await tap(await bin());
          await p.advance(4);
          assert.equal((await snap())[1], 'play');
          assert.equal((await snap())[2], undefined);
          await choose(20);
        }
        await p.waitForFunction(() => typeof window.createBinStage === 'function');
        await p.waitForTimeout(600);
        await p.advance(4);
        await p.waitForSelector('#binAsk.on');
        if (port === 41712) {
          await p.act('#belt button:text-is("+ Block")');
          await p.fill('input[aria-label="Cells"]', '1');
          await p.act('#sheet button:text-is("Random shape")');
          await p.keyboard.press('ArrowRight');
          await p.advance(1);
          assert.equal((await snap())[5], 1);
        }
        const orig = await top();
        await p.shot('bin-entry-' + port);
        if (port === 41711) await p.act('#binAsk');
        else await tap(await bin());
        await p.advance(12);
        await p.waitForTimeout(600);
        console.log(port, await snap());
        assert.deepEqual(await snap(), [20, 'play', 1, 'play', 0, 0]);
        assert(await p.isVisible('#helpBtn'));
        assert(!(await p.isVisible('#belt')));
        assert(!(await p.isVisible('#cutBtn')));
        await p.shot('bin-play-' + port);
        const place = async () => {
          if (!(await p.evaluate(() => !!__bp.G.guide))) await p.act('#helpBtn');
          if (!(await p.evaluate(() => !!__bp.G.guide)))
            throw Error('Missing guide ' + (await p.evaluate(() => document.body.innerText.slice(-125))));
          if (await p.evaluate(() => __bp.G.guide?.kind === 'cut')) {
            assert.equal((await snap())[4], 1);
            // Hint continuously moves the scissors button. Aim at its visible center.
            const cut = p.locator('#cutBtn');
            assert((await cut.isVisible()) && (await cut.isEnabled()));
            const center = await cut.evaluate((button) => {
              const rect = button.getBoundingClientRect();
              const x = rect.x + rect.width / 2,
                y = rect.y + rect.height / 2;
              if (!button.contains(document.elementFromPoint(x, y))) throw Error('Scissors obscured');
              return { x, y };
            });
            await tap(center);
            await p.waitForFunction(() => !!__bp.G.cut);
            await p.advance(0.8);
            const [a, z] = await p.evaluate(() => {
              const { G, screenOf, cutPlaneY } = __bp;
              const q = G.cut.p,
                { axis, k } = G.cut.guideSeam.seam;
              const v = axis === 'v';
              return [-1, 1].map((s) => {
                const x = q.m.root.position.clone();
                x.y = cutPlaneY();
                x.x += (v ? k - q.w / 2 : s * q.w * 0.54) * q.sc;
                x.z += (v ? s * q.h * 0.54 : k - q.h / 2) * q.sc;
                return screenOf(x);
              });
            });
            if (mobile) {
              const cd = await p.context().newCDPSession(p);
              for (const [type, touchPoints] of [
                ['touchStart', [a]],
                ['touchMove', [z]],
                ['touchEnd', []],
              ])
                await cd.send('Input.dispatchTouchEvent', { type, touchPoints });
              await cd.detach();
            } else {
              await p.mouse.move(a.x, a.y);
              await p.mouse.down();
              await p.mouse.move(z.x, z.y, { steps: 8 });
              await p.mouse.up();
            }
            await p.advance(13);
            assert.equal((await snap())[4], 0);
            await p.waitForFunction(() => !__bp.G.cut, null, { timeout: 30000 });
            assert(await p.isDisabled('#cutBtn'));
            console.log('Native bin scissors used', port);
            return;
          }
          const [from, to] = await p.evaluate(() => {
            const { G, screenOf, gridWorld } = __bp;
            const { p: q, pos, kind } = G.guide;
            if (kind !== 'place') throw Error(kind);
            const [x, y] = q.cells[0];
            const a = q.m.root.localToWorld(new THREE.Vector3(x + 0.5 - q.w / 2, 0.34, y + 0.5 - q.h / 2));
            const z = gridWorld(q, pos).clone();
            z.x += (x + 0.5 - q.w / 2) * __bp.BOARD.cs;
            z.z += (y + 0.5 - q.h / 2) * __bp.BOARD.cs;
            return [screenOf(a), screenOf(z)];
          });
          await tap(from);
          await tap(to);
          await p.advance(0.6);
        };
        await place();
        assert.equal((await snap())[5], 1);
        await p.act('#undoBtn');
        await p.advance(0.8);
        assert.equal((await snap())[5], 0);
        await place();
        await p.act('#redoBtn');
        await p.act('#redoYes');
        await p.advance(3);
        assert.deepEqual(await snap(), [20, 'play', 1, 'play', 0, 0]);
        for (let i = 0; i < 12 && (await snap())[3] === 'play'; i++) {
          await place();
          console.log('placed', i + 1, await snap());
          if ((await snap())[3] === 'play') assert.equal((await snap())[5], i + 1);
        }
        assert.notEqual((await snap())[3], 'play');
        await p.advance(42);
        console.log('next', await snap());
        assert.equal((await snap())[2], 2);
        if (port !== 41710) {
          const tiles = () => p.evaluate(() => JSON.stringify(__bp.rescue.TILES.list));
          const earned = await tiles();
          await choose(1);
          assert.deepEqual(await snap(), [20, 'play', 1, 'play', 0, 0]);
          for (let i = 0; i < 12 && (await snap())[3] === 'play'; i++) await place();
          assert.notEqual((await snap())[3], 'play');
          await p.advance(42);
          assert.deepEqual(await snap(), [20, 'play', 2, 'play', 1, 0]);
          assert.equal(await tiles(), earned);
          assert.equal(await p.evaluate(() => __bp.G.rescue.practice), false);
          console.log('Practice replay and tile protection', port);
        }
        await p.act('#pauseBtn');
        await p.act('#upBtn');
        await p.advance(5);
        assert.equal((await snap())[1], 'play');
        assert.deepEqual(await top(), orig);
        assert.equal(await p.innerText('#levelLabel'), 'Level 20');
        await p.act('#pauseBtn');
        await p.act('#downBtn');
        await p.advance(12);
        assert.equal((await snap())[2], 2);
        await p.reload();
        await p.waitForFunction(() => !!window.__bp);
        await p.act('#startBtn');
        await p.advance(12);
        await p.waitForTimeout(650);
        await tap(await bin());
        await p.advance(12);
        assert.equal((await snap())[2], 2);
        assert.equal((await snap())[4], 1);
        for (let i = 0; i < 18 && (await snap())[3] === 'play'; i++) await place();
        assert.equal((await snap())[4], 0);
        assert.notEqual((await snap())[3], 'play');
        for (let i = 0; i < 20 && !(await p.isVisible('#skipKiln')); i++) await p.advance(1);
        await p.act('#skipKiln');
        await p.advance(12);
        assert.equal((await snap())[2], 3);
        console.log('Bin level 3', await snap());
        assert.deepEqual(errors, []);
        console.log('Return, revisit and reload passed', port);
      } catch (e) {
        console.log('FAIL', port, await snap(), errors);
        await p.shot('bin-failure');
        throw e;
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
