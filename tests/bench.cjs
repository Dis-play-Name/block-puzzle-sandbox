const { launch, page, measure } = require('./browser.cjs'),
  fs = require('fs');
(async () => {
  const b = await launch(),
    rows = [];
  try {
    const p = await page(b, 'http://127.0.0.1:41712/?qa');
    const cd = await p.context().newCDPSession(p);
    await p.act('#startBtn');
    await p.advance(1);
    console.log(p.startup);
    rows.push({ startup: p.startup, ...(await measure(p)) });
    for (const n of [50, 100, 250, 500]) {
      const times = await p.evaluate((n) => {
        const { G } = __bp;
        const b = lab.board;
        lab.cfg.max = 500;
        b.items = [];
        b.roots = [];
        while (b.items.length < n) {
          const root = ++lab.data.serial,
            d = lab.makeBody(Math.min(100, n - b.items.length));
          b.roots.push({ id: root, d });
          for (const k of d.c.keys())
            b.items.push({
              id: ++lab.data.serial,
              root,
              keys: [k],
              pos: null,
              d: lab.single(d, k),
              turn: 0,
            });
        }
        const a = performance.now();
        lab.rebuild();
        const c = performance.now();
        lab.persist();
        const e = performance.now();
        lab.read();
        const f = performance.now();
        if (G.pieces.length !== n) throw Error('count');
        return { build: c - a, save: e - c, load: f - e };
      }, n);
      await p.advance(0.1);
      const results = await measure(p, 90);
      if (n === 100 || n === 500) await p.shot('crowd' + n);
      const memory = await p.evaluate(() => ({ ...lab.info.memory }));
      await p.evaluate(() => {
        lab.reset();
        __bp.advance(0.1);
      });
      await cd.send('HeapProfiler.collectGarbage');
      const cleanup = await p.evaluate(() => ({
        heapMB: performance.memory.usedJSHeapSize / 1e6,
        ...lab.info.memory,
      }));
      const row = { n, ...results, ...times, memory, cleanup };
      console.log(row);
      rows.push(row);
    }
  } finally {
    fs.writeFileSync('../work/results/bench.json', JSON.stringify(rows, null, 2));
    await b.close();
  }
})();
