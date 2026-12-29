const fs = require('node:fs'),
  path = require('node:path'),
  http = require('node:http'),
  assert = require('node:assert/strict');
const { launch, measure } = require('./browser.cjs');
const root = path.resolve(process.argv[2]),
  out = path.resolve(process.argv[3]);
fs.mkdirSync(out, { recursive: true });
const fan = fs.existsSync(path.join(root, 'original.html'));
const routes = fan
  ? { index: 'original', sandbox: 'index', unlimited: 'unlimited' }
  : { index: 'index', sandbox: 'sandbox', unlimited: 'unlimited' };
const server = http.createServer((req, res) => {
  const u = req.url.split('?')[0];
  if (u === '/frame') {
    res.setHeader('Content-Type', 'text/html');
    return res.end(
      '<iframe width="950" height="690" src="/play/test/' +
        routes.sandbox +
        '.html" sandbox="allow-scripts allow-same-origin"></iframe>',
    );
  }
  if (!/^\/play\/test\/[\w.-]+$/.test(u) || !fs.existsSync(path.join(root, path.basename(u))))
    return res.writeHead(404).end();
  res.setHeader(
    'Content-Type',
    { '.js': 'application/javascript', '.png': 'image/png', '.html': 'text/html; charset=utf-8' }[
      path.extname(u)
    ] || 'text/plain',
  );
  res.end(fs.readFileSync(path.join(root, path.basename(u))));
});
(async () => {
  const b = await launch();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port,
    url = origin + '/play/test/';
  try {
    for (const mobile of [false, true]) {
      const p = await b.newPage({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 },
        deviceScaleFactor: mobile ? 2 : 1,
        timezoneId: 'Europe/London',
        locale: mobile ? 'ko-KR' : 'en-US',
        isMobile: mobile,
        hasTouch: mobile,
      });
      p.setDefaultTimeout(12000);
      const errors = [];
      p.on('pageerror', (e) => {
        console.error(e.message);
        errors.push(e.message);
      });
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url());
      });
      p.on('request', (r) => {
        if (r.url().startsWith('http') && !r.url().startsWith(origin + '/')) errors.push(r.url());
      });
      const act = (sel) => (mobile ? p.tap(sel) : p.click(sel));
      const shot = async (n) => {
        await p.waitForTimeout(380);
        await p.screenshot({ path: path.join(out, (mobile ? 'ko-' : 'en-') + n + '.png') });
      };
      const ready = () => p.waitForFunction(() => !!window.__bp);
      const advance = (n) => p.evaluate((s) => __bp.advance(s, 24), n);
      for (const mode of ['index', 'unlimited', 'sandbox']) {
        await p.goto(url + routes[mode] + '.html');
        await ready();
        const startup = await p.evaluate(() => performance.now());
        if (mode === 'index') {
          assert(await p.evaluate(() => !window.lab));
          await p.evaluate(() => localStorage.setItem('bp.level', '37'));
          await shot('menu');
        }
        assert.equal(await p.evaluate(() => __bp.G.level), 1);
        await act('#startBtn');
        await advance(12);
        await shot(mode);
        const report = await p.evaluate(() => {
          const { G } = __bp;
          return G.pieces.map((q) => {
            const m = q.m,
              t = m.capMat.map,
              uv = m.geo.attributes.uv;
            return [
              m.root.visible,
              t.image.width,
              t.image.height,
              !!t.image.data?.some((x) => x),
              uv.count,
              Array.from(uv.array).every(Number.isFinite),
            ];
          });
        });
        console.log(mode, mobile, Math.round(startup), report[0], mobile ? '' : await measure(p));
        assert(report.every((q) => q[0] && q[1] && q[2] && q[3] && q[4] && q[5]));
        if (mode === 'unlimited') {
          await p.evaluate(() => {
            const { G, enterCutMode, chooseCutTarget, advance, startCutFx } = __bp;
            for (let i = 0; i < 3; i++) {
              const q = G.pieces.filter((p) => p.cells.length > 1).sort((a, b) => +b.isPart - +a.isPart)[0];
              enterCutMode();
              chooseCutTarget(q);
              advance(1);
              startCutFx(q, { axis: q.w > 1 ? 'v' : 'h', k: 1, dir: 1 });
              advance(15, 15);
            }
          });
          assert.equal(await p.evaluate(() => lab.data.stats.cuts), 3);
        }
      }
      const click = (label) => act('#sheet button:text-is("' + label + '")');
      await act('footer button:text-is("' + (mobile ? '설정' : 'Settings') + '")');
      await shot('settings');
      await click(mobile ? '완료' : 'Done');
      await act('#belt button:text-is("' + (mobile ? '캐릭터' : 'Character') + '")');
      await shot('body');
      await click(mobile ? '얼굴' : 'Face');
      await p.selectOption('#sheet select[aria-label="' + (mobile ? '표정' : 'Expression') + '"]', 'eager');
      await p.locator('#sheet input[type=range]').first().press('ArrowLeft');
      await shot('face');
      await click(mobile ? '팔다리' : 'Limbs');
      await p.locator('#sheet input[type=range]').first().press('ArrowRight');
      await shot('limbs');
      await click(mobile ? '프리셋 저장' : 'Save preset');
      await click(mobile ? '꺼내기' : 'Spawn');
      assert.equal(await p.evaluate(() => __bp.G.pieces.length), 6);
      await p.reload();
      await ready();
      await act('#startBtn');
      await advance(0.5);
      assert.deepEqual(
        await p.evaluate(() => [
          __bp.G.pieces.length,
          lab.data.presets.length,
          lab.data.stats.cuts,
          localStorage.getItem('bp.level'),
        ]),
        [6, 1, 0, '37'],
      );
      await act('.medals');
      await shot('awards');
      assert.equal(
        await p
          .locator('.locked small')
          .evaluateAll((nodes) => nodes.every((n) => !/[0-9]/.test(n.innerText))),
        true,
      );
      assert.deepEqual(errors, []);
      if (!mobile) {
        await p.goto(origin + '/frame');
        const fr = p.frameLocator('iframe');
        await fr.locator('#startBtn').click();
        await fr.locator('#belt').waitFor();
        assert.equal(await fr.locator('#levelLabel').innerText(), 'Level 1');
        assert.deepEqual(errors, []);
      }
      await p.close();
    }
  } finally {
    server.close();
    await b.close();
  }
})();
