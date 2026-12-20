const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome' });
  const p = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  await p.goto('file:///agent/work/pendulum.html?frame=0');
  require('fs').mkdirSync('out', { recursive: true });
  for (let i = 0; i < 480; i++) {
    await p.evaluate(n => window.renderFrame(n), i);
    await p.locator('canvas').screenshot({ path: `out/${String(i + 1).padStart(3, '0')}.png` });
  }
  await b.close();
})();
