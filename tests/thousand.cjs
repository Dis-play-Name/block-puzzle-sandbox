const { launch, page } = require('./browser.cjs');
(async () => {
  const b = await launch();
  try {
    const p = await page(b, 'http://127.0.0.1:41712/?qa');
    await p.act('#startBtn');
    await p.evaluate(() => {
      __bp.manual(true);
      if (__bp.SND.on) __bp.SND.toggle();
      lab.cfg.notify = false;
    });
    for (let j = 0; j < 20; j++) {
      const report = await p.evaluate((stepSeconds) => {
        const { G } = __bp;
        let n = 0;
        while (n < 50) {
          const first = G.pieces.find((q) => q.cells.length > 1);
          if (!first) {
            lab.reset();
            continue;
          }
          const area = G.pieces.reduce((a, p) => a + p.cells.length, 0);
          const last = lab.data.stats.cuts;
          lab.schedule([first]);
          let step = 0;
          while (lab.busy && step++ < 600) {
            lab.testTick(stepSeconds);
            lab.frame(0);
            if (
              G.pieces.reduce((a, p) => a + p.cells.length, 0) !== area ||
              new Set(G.pieces.map((p) => p.id)).size !== G.pieces.length ||
              G.pieces.some((q) => !q.cells.length || !q.m?.geo.attributes.position.count)
            )
              throw Error('integrity');
          }
          if (lab.busy || last === lab.data.stats.cuts) throw Error('stalled');
          n += lab.data.stats.cuts - last;
          G.selected = G.pieces.find((p) => p.record.root === first.record.root);
          lab.operation('Restore');
          if (G.pieces.length !== 5) throw Error('restore');
          G.selected = G.pieces.at(-1);
          lab.operation('Duplicate');
          lab.operation('Delete');
        }
        __bp.render();
        return [
          lab.data.stats.cuts,
          lab.data.stats.restored,
          lab.data.dates.cuts,
          performance.memory.usedJSHeapSize,
          lab.info.memory.geometries,
        ];
      }, process.argv.includes('--coarse') ? 0.5 : 0.15);
      console.log(report);
      require('fs').appendFileSync('../work/results/cycles.log', JSON.stringify(report) + '\n');
    }
  } finally {
    await b.close();
  }
})();
