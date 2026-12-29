const { chromium } = require('playwright-core'),
  fs = require('fs');
fs.mkdirSync('../work/results', { recursive: true });
const launch = () =>
  chromium.launch({
    channel: 'chrome',
    args: ['--enable-precise-memory-info', '--enable-unsafe-swiftshader'],
  });
async function page(browser, url, mobile = false) {
  const p = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1200, height: 800 },
    isMobile: mobile,
    hasTouch: mobile,
    locale: 'en-US',
    timezoneId: 'Europe/London',
  });
  p.errors = [];
  p.on('console', (m) => {
    if (m.type() === 'error') p.errors.push(m.text().slice(0, 150));
  });
  p.on('pageerror', (e) => {
    console.error(e.stack);
    p.errors.push(e.message);
  });
  p.on('response', (r) => {
    if (!r.ok()) p.errors.push(r.url());
  });
  if (process.env.WORKSHOP_URL) {
    const parsed = new URL(url);
    const route = { 41710: 'index', 41711: 'unlimited', 41712: 'sandbox' }[parsed.port];
    if (route && parsed.hostname === '127.0.0.1')
      url = new URL(route + '.html' + parsed.search, process.env.WORKSHOP_URL).href;
  }
  await p.goto(url);
  await p.waitForFunction(() => !!window.__bp, null, { timeout: 30000 });
  p.startup = await p.evaluate(() => performance.now());
  p.shot = (name) => p.screenshot({ path: '../work/results/' + name + '.png' });
  p.advance = (s = 1) => p.evaluate((s) => __bp.advance(s, 30), s);
  p.act = (sel) => (mobile ? p.tap(sel) : p.click(sel));
  return p;
}
async function measure(p, n = 90) {
  return p.evaluate(async (n) => {
    let t = [],
      peak = 0,
      calls = 0,
      frames = 0;
    for (let i = 0; i <= n; i++) {
      await new Promise(requestAnimationFrame);
      t.push(performance.now());
      peak = Math.max(peak, performance.memory.usedJSHeapSize);
      if (window.lab) {
        calls += lab.info.render.calls;
        frames++;
      }
    }
    let dt = t
      .slice(1)
      .map((v, i) => v - t[i])
      .sort((a, b) => a - b);
    return {
      fps: Math.round((n * 10000) / (t.at(-1) - t[0])) / 10,
      ms: [0.5, 0.95, 0.99].map((q) => +dt[Math.floor(q * n)].toFixed(2)),
      heapMB: peak / 1e6,
      draws: frames ? Math.round(calls / frames) : null,
    };
  }, n);
}
module.exports = { launch, page, measure };
