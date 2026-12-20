const { chromium } = require('playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/local/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: '/tmp/vid', size: { width: 1280, height: 720 } } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file:///agent/work/pendulum.html');
  await p.waitForTimeout(6000);
  const path = await p.video().path();
  await ctx.close(); await b.close();
  console.log('errors:', errs.length, path);
  require('fs').copyFileSync(path, '/opt/cursor/artifacts/pendulum_live_browser.webm');
})();
