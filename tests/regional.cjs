const assert = require('node:assert/strict'),
  { launch } = require('./browser.cjs');
(async () => {
  const b = await launch();
  try {
    const p = await b.newPage({
      locale: 'ko-KR',
      timezoneId: 'Asia/Seoul',
      hasTouch: true,
      isMobile: true,
      viewport: { width: 844, height: 390 },
    });
    p.setDefaultTimeout(9000);
    const errors = [];
    p.on('pageerror', (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await p.goto(new URL('sandbox.html?qa', process.env.WORKSHOP_URL).href);
    await p.waitForFunction(() => !!window.__bp);
    assert(await p.evaluate(() => !!window.HG_MILD));
    await p.tap('#startBtn');
    await p.evaluate(() => __bp.advance(2));
    await p.tap('button:text-is("캐릭터")');
    const click = (s) => p.tap('#sheet button:text-is("' + s + '")');
    await click('얼굴');
    await p.tap('#sheet .grid .filled');
    await p.locator('#sheet input[type=range]').press('ArrowRight');
    await click('팔다리');
    await click('떼기');
    await click('꺼내기');
    await p.waitForTimeout(500);
    const count = () =>
      p.evaluate(() => {
        const q = __bp.G.selected;
        return [
          q.m.drawings?.length,
          q.m.arms.length,
          q.m.legs.length,
          q.m.drawings?.[0].scale.x,
          q.face.cellX,
          q.face.cellZ,
        ];
      });
    const before = await count();
    console.log('custom', before);
    assert.deepEqual(before.slice(0, 3), [1, 1, 2]);
    assert(before[3] > 0.9 && before[4] === 0 && before[5] === 0);
    await p.screenshot({ path: '../work/results/kr-drawing.png' });
    await p.tap('#belt button:text-is("선택 조각 나누기")');
    const split = await p.evaluate(() => {
      __bp.manual(true);
      for (let n = 0; lab.busy && n < 1200; n++) {
        lab.testTick(0.1);
        lab.frame(0.02);
      }
      const parts = __bp.G.pieces.filter((q) => q.custom);
      return [
        lab.busy,
        parts.length,
        parts.reduce((s, q) => s + (q.m.drawings?.length || 0), 0),
        parts.reduce((s, q) => s + q.m.arms.length + q.m.legs.length, 0),
      ];
    });
    console.log('split', split);
    assert.deepEqual(split, [false, 7, 1, 3]);
    await p.evaluate(() => {
      __bp.G.selected = __bp.G.pieces.find((q) => q.custom);
      __bp.manual(false);
    });
    await p.tap('#belt button:text-is("복원")');
    await p.waitForTimeout(400);
    assert.deepEqual(await count(), before);
    assert.deepEqual(errors, []);
    console.log('restored');
  } finally {
    await b.close();
  }
})();
