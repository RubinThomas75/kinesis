const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1280, height: 720 }, recordVideo: { dir: '/agent/work/vid', size: { width: 1280, height: 720 } } });
  const p = await c.newPage();
  await p.goto('file:///opt/cursor/artifacts/bouncing-ball.html');
  await p.waitForTimeout(9000);
  const path = await p.video().path();
  await c.close(); await b.close();
  require('fs').copyFileSync(path, '/opt/cursor/artifacts/bouncing-ball-live-browser.webm');
})();
